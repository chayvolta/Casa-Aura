/**
 * Servicio de impresión térmica para Casa Aura Café (80mm ESC/POS + fallback Navegador).
 *
 * Soporta 3 modos configurables desde el sistema:
 * - 'AUTO': Intenta enviar al Puente Local ESC/POS LAN (print-bridge/server.js) y,
 *           si no está encendido, abre automáticamente el formato físico 80mm del navegador
 *           para tickets de cliente / precuentas / cortes de caja.
 * - 'BRIDGE': Solo impresora térmica LAN vía puente local (EC Line EC-PM-80250 / 3nStar RPT006W).
 * - 'BROWSER': Abre siempre la vista previa imprimible de 80mm (window.print) para
 *              impresoras instaladas por USB/Bluetooth/Wi-Fi en Windows o Android.
 */

export const DEFAULT_PRINTER_CONFIG = {
  modo: 'AUTO', // 'AUTO' | 'BRIDGE' | 'BROWSER'
  bridgeUrl: 'http://localhost:9101',
  autoImprimirTicketCobro: true,
  estaciones: {
    CAJA: { nombre: 'Caja (Cuenta Cliente)', ip: '192.168.1.52', puerto: 9100, habilitada: true, abrirCajon: true },
    COCINA: { nombre: 'Cocina Caliente', ip: '192.168.1.50', puerto: 9100, habilitada: true, abrirCajon: false },
    BARRA: { nombre: 'Barra de Café', ip: '192.168.1.51', puerto: 9100, habilitada: true, abrirCajon: false },
  },
};

const WIDTH = 42;
const LINE = '-'.repeat(WIDTH);

function padRight(str, len) {
  const s = String(str ?? '');
  return s.length >= len ? s.slice(0, len) : s + ' '.repeat(len - s.length);
}

function padLeft(str, len) {
  const s = String(str ?? '');
  return s.length >= len ? s.slice(0, len) : ' '.repeat(len - s.length) + s;
}

function money(val) {
  const n = Number(val || 0);
  return `$${n.toLocaleString('es-MX', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export function formatTicketPreview(area, comanda) {
  const fecha = new Date(comanda.timestamp || Date.now()).toLocaleString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });

  if (comanda.tipo === 'CORTE') {
    const rows = [
      LINE,
      '           CORTE DE CAJA (X/Z)',
      LINE,
      `Fecha: ${fecha}`,
      `Responsable: ${comanda.responsable || 'Caja'}`,
      LINE,
      `${padRight('Fondo inicial:', 26)}${padLeft(money(comanda.fondoInicial), 16)}`,
      `${padRight('Ventas efectivo:', 26)}${padLeft(money(comanda.ventasEfectivo), 16)}`,
      `${padRight('Ventas tarjeta:', 26)}${padLeft(money(comanda.ventasTarjeta), 16)}`,
      `${padRight('Entradas efectivo:', 26)}${padLeft(money(comanda.entradas), 16)}`,
      `${padRight('Salidas / gastos:', 26)}${padLeft(`-${money(comanda.salidas)}`, 16)}`,
      LINE,
      `${padRight('EFECTIVO ESPERADO:', 26)}${padLeft(money(comanda.esperado), 16)}`,
      `${padRight('EFECTIVO CONTADO:', 26)}${padLeft(money(comanda.contado), 16)}`,
      `${padRight('DIFERENCIA:', 26)}${padLeft(`${comanda.diferencia > 0 ? '+' : ''}${money(comanda.diferencia)}`, 16)}`,
      LINE,
      `${padRight('TOTAL VENTAS TURNO:', 26)}${padLeft(money(comanda.totalVentas), 16)}`,
      LINE,
    ];
    return rows.join('\n');
  }

  const isCliente = area === 'CAJA';
  const rows = [];

  for (const item of comanda.items || []) {
    const qty = Number(item.cantidad || 1);
    const baseTotal =
      (Number(item.precioBase || 0) +
        (item.modificadores || []).reduce((s, m) => s + Number(m.precio || 0), 0)) *
      qty;

    if (isCliente) {
      const left = padRight(`${qty}x ${item.nombre}`, 31);
      const right = padLeft(money(baseTotal), 11);
      rows.push(`${left}${right}`);
    } else {
      rows.push(`${qty}x ${item.nombre}`);
    }

    for (const mod of item.modificadores || []) {
      const extra = Number(mod.precio || 0) > 0 ? ` (+$${mod.precio})` : '';
      rows.push(`   + ${mod.nombre}${extra}`);
    }

    if (item.nota) {
      rows.push(`   * ${item.nota}`);
    }
  }

  const header = [
    LINE,
    isCliente ? (comanda.esPrecuenta ? '        PRE-CUENTA / REVISION' : '          COMPROBANTE DE PAGO') : `          COMANDA DE ${area}`,
    LINE,
    `Mesa: ${comanda.mesaNombre || comanda.mesaId || '-'}`,
    `Mesero: ${comanda.mesero || 'Staff'}`,
    `Fecha: ${fecha}`,
    `Folio: ${comanda.id || '-'}`,
    LINE,
  ];

  const footer = [LINE];
  if (isCliente && comanda.total != null) {
    footer.push(`${padRight('TOTAL A PAGAR:', 26)}${padLeft(money(comanda.total), 16)}`);
    if (comanda.metodo) {
      footer.push(`${padRight('Metodo de pago:', 26)}${padLeft(comanda.metodo, 16)}`);
    }
    if (comanda.metodo === 'EFECTIVO' && comanda.montoRecibido != null) {
      footer.push(`${padRight('Recibido:', 26)}${padLeft(money(comanda.montoRecibido), 16)}`);
      footer.push(`${padRight('Cambio:', 26)}${padLeft(money(comanda.cambio || 0), 16)}`);
    }
    footer.push(LINE);
  }

  return [...header, ...rows, ...footer].join('\n');
}

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Abre una ventana limpia de ticket térmico de 80mm lista para impresión física
 * en cualquier navegador (Windows / Android / tablet).
 */
export function openBrowserThermalPrint(area, ticketTexto, comanda = {}) {
  if (typeof window === 'undefined') return false;
  const win = window.open('', '_blank', 'width=360,height=640');
  if (!win) return false;

  const isCliente = area === 'CAJA' && comanda?.tipo !== 'CORTE';
  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Ticket ${escapeHtml(comanda?.id || area)} - Casa Aura Café</title>
  <style>
    @page { size: 80mm auto; margin: 2mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 8px;
      width: 78mm;
      font-family: "Courier New", Courier, monospace;
      font-size: 11px;
      line-height: 1.35;
      color: #000;
      background: #fff;
    }
    .brand { text-align: center; font-size: 18px; font-weight: 900; letter-spacing: 0.5px; }
    .sub { text-align: center; font-size: 11px; font-weight: 700; margin-bottom: 4px; }
    pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-family: inherit; font-size: 11px; }
    .foot { text-align: center; margin-top: 10px; font-size: 11px; font-weight: 700; }
    .no-print { margin-top: 14px; text-align: center; }
    .btn { padding: 8px 14px; font-size: 12px; font-weight: 700; cursor: pointer; background: #1F1915; color: #fff; border: none; border-radius: 6px; }
    @media print { .no-print { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="brand">CASA AURA CAFÉ</div>
  <div class="sub">${escapeHtml(area)}</div>
  <pre>${escapeHtml(ticketTexto)}</pre>
  ${isCliente ? '<div class="foot">¡Gracias por tu visita!<br/>Propina no incluida.</div>' : ''}
  <div class="no-print">
    <button class="btn" onclick="window.print()">Imprimir Ticket 80mm</button>
  </div>
  <script>
    window.addEventListener('load', () => {
      setTimeout(() => { window.print(); }, 180);
    });
  </script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

export async function checkPrintBridgeHealth(bridgeUrl = DEFAULT_PRINTER_CONFIG.bridgeUrl) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);
    const res = await fetch(`${bridgeUrl.replace(/\/$/, '')}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { online: false };
    const data = await res.json();
    return { online: Boolean(data?.ok), info: data };
  } catch {
    return { online: false };
  }
}

export async function sendTestPrint(area, config = DEFAULT_PRINTER_CONFIG) {
  const station = config?.estaciones?.[area];
  const bridgeUrl = (config?.bridgeUrl || DEFAULT_PRINTER_CONFIG.bridgeUrl).replace(/\/$/, '');
  if (!station) return { ok: false, error: 'Estación desconocida.' };

  if (config.modo === 'BROWSER') {
    const sample = [
      LINE,
      '       PRUEBA DE IMPRESION 80mm',
      `Estacion: ${station.nombre}`,
      `Fecha: ${new Date().toLocaleString('es-MX')}`,
      LINE,
      'Impresion desde navegador configurada',
      'correctamente para Casa Aura Cafe.',
      LINE,
    ].join('\n');
    const opened = openBrowserThermalPrint(area, sample, { id: `TEST-${area}` });
    return { ok: opened, via: 'BROWSER', error: opened ? null : 'El navegador bloqueó la ventana emergente.' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${bridgeUrl}/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        area,
        ip: station.ip,
        port: Number(station.puerto || 9100),
        openDrawer: Boolean(station.abrirCajon),
      }),
    });
    clearTimeout(timer);
    const data = await res.json();
    return data.ok ? { ok: true, via: 'BRIDGE' } : { ok: false, error: data.error || 'Error en impresora.' };
  } catch {
    return {
      ok: false,
      error: 'No se pudo conectar al puente local (node print-bridge/server.js).',
    };
  }
}

/**
 * Envía una comanda, precuenta, ticket de cobro o corte a la impresora térmica del área.
 * - En modo AUTO/BRIDGE intenta imprimir directo por ESC/POS LAN en puerto 9100.
 * - Si el puente no está activo y es un ticket físico de Caja (o forceBrowser=true),
 *   abre automáticamente la vista imprimible 80mm del navegador.
 */
export async function imprimirTicket(area, comanda, config = DEFAULT_PRINTER_CONFIG, options = {}) {
  const effectiveConfig = config || DEFAULT_PRINTER_CONFIG;
  const station = effectiveConfig.estaciones?.[area];
  const ticketTexto = formatTicketPreview(area, comanda);

  if (typeof window !== 'undefined') {
    console.info(`[TICKET -> ${area}]\n${ticketTexto}`);
  }

  if (station && station.habilitada === false && !options.force) {
    return { ok: true, via: 'DISABLED', area, preview: ticketTexto };
  }

  if (options.forceBrowser || effectiveConfig.modo === 'BROWSER') {
    const opened = openBrowserThermalPrint(area, ticketTexto, comanda);
    return { ok: opened, via: 'BROWSER', area, preview: ticketTexto };
  }

  const bridgeUrl = (effectiveConfig.bridgeUrl || DEFAULT_PRINTER_CONFIG.bridgeUrl).replace(/\/$/, '');
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(`${bridgeUrl}/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        area,
        ip: station?.ip,
        port: Number(station?.puerto || 9100),
        openDrawer: Boolean(station?.abrirCajon && area === 'CAJA' && !comanda?.esPrecuenta && comanda?.tipo !== 'CORTE'),
        cutPaper: true,
        comanda,
        ticketTexto,
      }),
    });
    clearTimeout(timer);
    if (res.ok) {
      return { ok: true, via: 'BRIDGE', area, preview: ticketTexto };
    }
  } catch {
    // Puente local no disponible — cae al fallback de modo AUTO
  }

  if (effectiveConfig.modo === 'AUTO' && (area === 'CAJA' || options.fallbackToBrowser)) {
    const opened = openBrowserThermalPrint(area, ticketTexto, comanda);
    return { ok: opened, via: 'BROWSER_FALLBACK', area, preview: ticketTexto };
  }

  return { ok: false, via: 'CONSOLE', area, preview: ticketTexto };
}
