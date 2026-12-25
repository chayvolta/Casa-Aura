/**
 * Puente local ESC/POS para Casa Aura Café (cero dependencias externas).
 * Permite que la app web desplegada en Vercel (HTTPS) imprima en impresoras térmicas
 * de red LAN de 80mm (ej. EC Line EC-PM-80250 o 3nStar RPT006W en puerto TCP 9100)
 * y abra el cajón de dinero RJ11 (EC Line EC-CD-50M).
 *
 * Uso en la PC / Mini-PC / Raspberry Pi de Caja:
 *   node print-bridge/server.js
 *
 * Variables opcionales:
 *   PORT=9101 node print-bridge/server.js
 */

import http from 'node:http';
import net from 'node:net';

const PORT = Number(process.env.PORT || 9101);
const HOST = process.env.HOST || '0.0.0.0';
const SOCKET_TIMEOUT_MS = 4000;

// Comandos ESC/POS estándar
const ESC = 0x1b;
const GS = 0x1d;
const CMD = {
  INIT: Buffer.from([ESC, 0x40]),
  ALIGN_LEFT: Buffer.from([ESC, 0x61, 0x00]),
  ALIGN_CENTER: Buffer.from([ESC, 0x61, 0x01]),
  ALIGN_RIGHT: Buffer.from([ESC, 0x61, 0x02]),
  BOLD_ON: Buffer.from([ESC, 0x45, 0x01]),
  BOLD_OFF: Buffer.from([ESC, 0x45, 0x00]),
  DOUBLE_SIZE_ON: Buffer.from([GS, 0x21, 0x11]),
  NORMAL_SIZE: Buffer.from([GS, 0x21, 0x00]),
  FEED_3: Buffer.from([ESC, 0x64, 0x03]),
  CUT_PARTIAL: Buffer.from([GS, 0x56, 0x42, 0x00]),
  // Pulso RJ11 pin 2 para abrir cajón de dinero (EC Line EC-CD-50M)
  OPEN_DRAWER: Buffer.from([ESC, 0x70, 0x00, 0x19, 0xfa]),
};

/**
 * Reemplaza acentos/caracteres especiales por equivalentes ASCII limpios
 * para garantizar legibilidad en cualquier firmware ESC/POS sin depender de codepage.
 */
function sanitizeText(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'n')
    .replace(/Ñ/g, 'N')
    .replace(/[×]/g, 'x')
    .replace(/[–—]/g, '-')
    .replace(/[^\x20-\x7e\n]/g, '');
}

function buildEscPosBuffer({ area, comanda, ticketTexto, openDrawer = false, cutPaper = true }) {
  const chunks = [CMD.INIT];

  // Encabezado centrado
  chunks.push(CMD.ALIGN_CENTER, CMD.BOLD_ON, CMD.DOUBLE_SIZE_ON);
  chunks.push(Buffer.from('CASA AURA CAFE\n', 'ascii'));
  chunks.push(CMD.NORMAL_SIZE);
  chunks.push(Buffer.from(`AREA: ${sanitizeText(area || 'CAJA')}\n`, 'ascii'));
  chunks.push(CMD.BOLD_OFF, CMD.ALIGN_LEFT);

  // Cuerpo del ticket (texto ya formateado para 80mm / 42 columnas)
  const cleanBody = sanitizeText(ticketTexto || '');
  chunks.push(Buffer.from(cleanBody + '\n', 'ascii'));

  // Pie de página centrado para tickets de cliente (CAJA)
  if (area === 'CAJA' && comanda?.tipo !== 'CORTE') {
    chunks.push(CMD.ALIGN_CENTER);
    chunks.push(Buffer.from('Gracias por tu visita!\n', 'ascii'));
    chunks.push(Buffer.from('Te esperamos pronto.\n', 'ascii'));
    chunks.push(CMD.ALIGN_LEFT);
  }

  chunks.push(CMD.FEED_3);
  if (cutPaper) chunks.push(CMD.CUT_PARTIAL);
  if (openDrawer) chunks.push(CMD.OPEN_DRAWER);

  return Buffer.concat(chunks);
}

function sendTcp(ip, port, buffer) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let settled = false;

    const done = (err) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (err) reject(err);
      else resolve();
    };

    socket.setTimeout(SOCKET_TIMEOUT_MS);
    socket.on('timeout', () => done(new Error(`Tiempo agotado conectando a ${ip}:${port}`)));
    socket.on('error', (err) => done(err));

    socket.connect(port, ip, () => {
      socket.write(buffer, (writeErr) => {
        if (writeErr) return done(writeErr);
        socket.end(() => done(null));
      });
    });
  });
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  // Requerido por Chrome cuando un sitio HTTPS (Vercel) accede a localhost / LAN privada
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Content-Type', 'application/json');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Payload demasiado grande'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  setCors(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200);
    res.end(
      JSON.stringify({
        ok: true,
        service: 'casa-aura-print-bridge',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
      })
    );
    return;
  }

  if (req.method === 'POST' && (req.url === '/print' || req.url === '/test')) {
    try {
      const body = await readJsonBody(req);
      const ip = String(body.ip || '').trim();
      const port = Number(body.port || 9100);
      const area = body.area || 'CAJA';

      if (!ip) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'Falta la IP de la impresora.' }));
        return;
      }

      const ticketTexto =
        req.url === '/test'
          ? [
              '------------------------------------------',
              '       PRUEBA DE IMPRESION TERMICA',
              `Estacion: ${area}`,
              `IP destino: ${ip}:${port}`,
              `Fecha: ${new Date().toLocaleString('es-MX')}`,
              '------------------------------------------',
              'Si puedes leer este ticket, la conexion',
              'ESC/POS LAN de Casa Aura esta lista!',
              '------------------------------------------',
            ].join('\n')
          : body.ticketTexto || '';

      const buffer = buildEscPosBuffer({
        area,
        comanda: body.comanda,
        ticketTexto,
        openDrawer: Boolean(body.openDrawer),
        cutPaper: body.cutPaper !== false,
      });

      await sendTcp(ip, port, buffer);

      res.writeHead(200);
      res.end(
        JSON.stringify({
          ok: true,
          area,
          ip,
          port,
          bytes: buffer.length,
        })
      );
    } catch (err) {
      console.error('[Print Bridge Error]', err?.message || err);
      res.writeHead(502);
      res.end(
        JSON.stringify({
          ok: false,
          error: err?.message || 'Error enviando ticket a la impresora térmica.',
        })
      );
    }
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ ok: false, error: 'Ruta no encontrada' }));
});

server.listen(PORT, HOST, () => {
  console.log(`==================================================`);
  console.log(`  Casa Aura Café — Puente Térmico ESC/POS LAN`);
  console.log(`  Escuchando en: http://127.0.0.1:${PORT}`);
  console.log(`  Rutas: GET /health | POST /print | POST /test`);
  console.log(`==================================================`);
});
