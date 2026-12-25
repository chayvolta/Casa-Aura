import React, { useState, useMemo, useEffect } from 'react';
import {
  Receipt,
  Banknote,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  Printer,
  Flame,
  CupSoda,
  ArrowDownCircle,
  ArrowUpCircle,
  Trash2,
  Calculator,
  Wallet,
} from 'lucide-react';
import {
  useApp,
  calcularTotalLinea,
  calcularTotalComanda,
  formatMoney,
} from '../context/AppContext';
import { imprimirTicket, DEFAULT_PRINTER_CONFIG } from '../services/printService';
import PrinterSettingsPanel from './PrinterSettingsPanel';

const QUICK_BILLS = [100, 200, 500, 1000];
const GASTO_CATS = ['Insumo / Gasto', 'Hielo / Agua', 'Proveedor', 'Retiro parcial', 'Fondo / Cambio'];

export default function CashierModule() {
  const {
    state,
    confirmarPago,
    setFondoInicialCaja,
    registrarMovimientoCaja,
    eliminarMovimientoCaja,
    registrarCorteCaja,
    notify,
  } = useApp();

  const [subTab, setSubTab] = useState('COBRO'); // 'COBRO' | 'CORTE' | 'IMPRESORAS'

  // Mesas activas (POR_COBRAR primero para atención inmediata)
  const mesasActivas = useMemo(() => {
    return (state.mesas || [])
      .filter((m) => m.estado === 'OCUPADA' || m.estado === 'POR_COBRAR')
      .sort((a, b) => {
        if (a.estado === 'POR_COBRAR' && b.estado !== 'POR_COBRAR') return -1;
        if (b.estado === 'POR_COBRAR' && a.estado !== 'POR_COBRAR') return 1;
        return a.nombre.localeCompare(b.nombre);
      });
  }, [state.mesas]);

  const [selectedId, setSelectedId] = useState(null);
  const [metodo, setMetodo] = useState('EFECTIVO');
  const [efectivoRecibido, setEfectivoRecibido] = useState('');
  const [ultimoCobro, setUltimoCobro] = useState(null);

  // Estado para Movimientos y Corte de Caja
  const [movTipo, setMovTipo] = useState('SALIDA');
  const [movConcepto, setMovConcepto] = useState('');
  const [movMonto, setMovMonto] = useState('');
  const [movCat, setMovCat] = useState('Insumo / Gasto');
  const [fondoDraft, setFondoDraft] = useState(String(state.fondoInicialCaja ?? 1500));
  const [contadoInput, setContadoInput] = useState('');

  useEffect(() => {
    if (!selectedId && mesasActivas.length > 0) {
      setSelectedId(mesasActivas[0].id);
    } else if (selectedId && !mesasActivas.some((m) => m.id === selectedId)) {
      setSelectedId(mesasActivas[0]?.id || null);
    }
  }, [mesasActivas, selectedId]);

  const mesaSeleccionada = useMemo(
    () => mesasActivas.find((m) => m.id === selectedId) || null,
    [mesasActivas, selectedId]
  );

  useEffect(() => {
    setEfectivoRecibido('');
  }, [selectedId]);

  const printerCfg = state.configImpresoras || DEFAULT_PRINTER_CONFIG;

  const total = calcularTotalComanda(mesaSeleccionada?.items || []);
  const montoNum = Number(efectivoRecibido || 0);
  const cambio = metodo === 'EFECTIVO' ? montoNum - total : 0;
  const puedeConfirmar =
    Boolean(mesaSeleccionada) &&
    total > 0 &&
    (metodo === 'TARJETA' || montoNum >= total);

  // Totales de turno para Arqueo / Corte de Caja
  const ventasTurno = state.ventas || [];
  const ventasEfectivo = useMemo(
    () => ventasTurno.filter((v) => v.metodo === 'EFECTIVO').reduce((s, v) => s + Number(v.total || 0), 0),
    [ventasTurno]
  );
  const ventasTarjeta = useMemo(
    () => ventasTurno.filter((v) => v.metodo === 'TARJETA').reduce((s, v) => s + Number(v.total || 0), 0),
    [ventasTurno]
  );
  const ventasHoy = ventasEfectivo + ventasTarjeta;

  const movimientos = state.movimientosCaja || [];
  const entradas = useMemo(
    () => movimientos.filter((m) => m.tipo === 'ENTRADA').reduce((s, m) => s + Number(m.monto || 0), 0),
    [movimientos]
  );
  const salidas = useMemo(
    () => movimientos.filter((m) => m.tipo === 'SALIDA').reduce((s, m) => s + Number(m.monto || 0), 0),
    [movimientos]
  );
  const fondoInicial = Number(state.fondoInicialCaja ?? 1500);
  const efectivoEsperado = fondoInicial + ventasEfectivo + entradas - salidas;
  const contadoNum = contadoInput === '' ? null : Number(contadoInput);
  const diferenciaCorte = contadoNum === null ? 0 : contadoNum - efectivoEsperado;

  const handleConfirmar = () => {
    if (!puedeConfirmar || !mesaSeleccionada) return;
    const res = confirmarPago(mesaSeleccionada.id, {
      metodo,
      montoRecibido: metodo === 'EFECTIVO' ? montoNum : total,
      cambio: metodo === 'EFECTIVO' ? Math.max(0, cambio) : 0,
    });
    setUltimoCobro({
      folio: res?.folio,
      venta: res?.venta,
      mesa: mesaSeleccionada.nombre,
      metodo,
      total,
      cambio: metodo === 'EFECTIVO' ? Math.max(0, cambio) : 0,
    });
    setEfectivoRecibido('');
  };

  const handlePrintPrecuenta = async (forceBrowser = false) => {
    if (!mesaSeleccionada) return;
    const res = await imprimirTicket(
      'CAJA',
      {
        id: `PRE-${mesaSeleccionada.id}`,
        mesaId: mesaSeleccionada.id,
        mesaNombre: mesaSeleccionada.nombre,
        mesero: mesaSeleccionada.mesero,
        items: mesaSeleccionada.items,
        total,
        esPrecuenta: true,
        timestamp: new Date().toISOString(),
      },
      printerCfg,
      { forceBrowser, fallbackToBrowser: true }
    );
    notify(
      res.via === 'BRIDGE'
        ? 'Pre-cuenta enviada a impresora térmica LAN.'
        : 'Vista física 80mm abierta para imprimir pre-cuenta.',
      'info'
    );
  };

  const handleReprintUltimo = async () => {
    if (!ultimoCobro?.venta) return;
    const v = ultimoCobro.venta;
    await imprimirTicket('CAJA', v, printerCfg, { fallbackToBrowser: true });
    notify('Reimprimiendo ticket físico del cliente.', 'info');
  };

  const handleAddMovimiento = (e) => {
    e.preventDefault();
    if (!movConcepto.trim() || Number(movMonto) <= 0) return;
    registrarMovimientoCaja({
      tipo: movTipo,
      concepto: movConcepto,
      monto: Number(movMonto),
      categoria: movCat,
    });
    setMovConcepto('');
    setMovMonto('');
  };

  const handleGuardarCorte = async (imprimir = false) => {
    const contado = contadoNum === null ? efectivoEsperado : contadoNum;
    const corte = registrarCorteCaja({
      fondoInicial,
      ventasEfectivo,
      ventasTarjeta,
      entradas,
      salidas,
      esperado: efectivoEsperado,
      contado,
      diferencia: contado - efectivoEsperado,
      totalVentas: ventasHoy,
    });
    if (imprimir && corte) {
      await imprimirTicket('CAJA', corte, printerCfg, { fallbackToBrowser: true });
    }
    setContadoInput('');
  };

  return (
    <div className="h-full flex flex-col p-3 sm:p-5 gap-3 overflow-hidden">
      {/* Navegación interna de Caja */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h1
            className="text-xl sm:text-2xl font-semibold tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Caja y Cobro
          </h1>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2E7D5B]/12 text-[#2E7D5B] text-xs font-extrabold tabular-nums">
            Turno: {formatMoney(ventasHoy)}
          </span>
        </div>

        <div className="flex bg-[#E9E0D4] p-1 rounded-xl border border-[#DDD1C1]">
          {[
            { id: 'COBRO', label: `Cobro (${mesasActivas.length})`, icon: Receipt },
            { id: 'CORTE', label: 'Movimientos y Corte', icon: Calculator },
            { id: 'IMPRESORAS', label: 'Impresoras', icon: Printer },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`h-9 px-3 sm:px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                  subTab === tab.id
                    ? 'bg-[#1F1915] text-white shadow-sm'
                    : 'text-[#66594C] hover:text-[#1F1915]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= VISTA 1: COBRO DE MESAS ================= */}
      {subTab === 'COBRO' && (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 overflow-hidden">
          {/* Izquierda: Mesas activas */}
          <section className="lg:w-[320px] xl:w-[350px] shrink-0 flex flex-col min-h-0 max-h-[34vh] lg:max-h-none bg-white rounded-2xl border border-[#E5DCCF] shadow-sm overflow-hidden">
            <div className="shrink-0 px-4 py-3 border-b border-[#EFE6DA] flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#6E6052]">
                Mesas Activas ({mesasActivas.length})
              </span>
              <span className="text-xs font-bold text-[#2E7D5B] tabular-nums">
                {formatMoney(ventasHoy)}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto aura-scroll p-3 space-y-2.5">
              {mesasActivas.length === 0 ? (
                <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center text-[#8C7B6A] p-4">
                  <CheckCircle2 className="w-10 h-10 mb-2 text-[#2E7D5B]/50" />
                  <p className="text-sm font-bold text-[#4F4338]">Sin mesas pendientes</p>
                </div>
              ) : (
                mesasActivas.map((mesa) => {
                  const isSelected = mesa.id === selectedId;
                  const isUrgente = mesa.estado === 'POR_COBRAR';
                  const monto = calcularTotalComanda(mesa.items);
                  return (
                    <button
                      key={mesa.id}
                      type="button"
                      onClick={() => setSelectedId(mesa.id)}
                      className={`w-full text-left rounded-2xl p-3.5 border-2 transition-all active:scale-[0.98] ${
                        isSelected
                          ? isUrgente
                            ? 'border-[#C53030] bg-[#FDF0F0] shadow-md'
                            : 'border-[#1F1915] bg-[#FAF7F2] shadow-md'
                          : isUrgente
                          ? 'border-[#C53030]/70 bg-[#FFF5F5] animate-aura-pulse'
                          : 'border-[#E6DDD0] bg-white hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-base font-extrabold text-[#1F1915] flex items-center gap-2">
                            {mesa.nombre}
                            <span className="text-[11px] font-semibold text-[#7A6C5E]">
                              {mesa.zona}
                            </span>
                          </div>
                          <div className="text-xs text-[#6E6052] mt-0.5 flex items-center gap-1.5">
                            <Clock className="w-3 h-3" />
                            {mesa.mesero || 'Turno'} · {mesa.items.length} ítems
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-lg font-extrabold tabular-nums text-[#1F1915]">
                            {formatMoney(monto)}
                          </div>
                          <span
                            className={`inline-block mt-0.5 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              isUrgente
                                ? 'bg-[#C53030] text-white'
                                : 'bg-[#2B5B84]/15 text-[#2B5B84]'
                            }`}
                          >
                            {isUrgente ? 'Por Cobrar' : 'Ocupada'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Derecha: Ticket consolidado + Cobro */}
          <section className="flex-1 min-w-0 min-h-0 flex flex-col lg:flex-row gap-4 overflow-hidden">
            {!mesaSeleccionada ? (
              <div className="flex-1 bg-white rounded-2xl border border-[#E5DCCF] flex flex-col items-center justify-center p-8 text-center">
                {ultimoCobro ? (
                  <div className="max-w-sm animate-fade-up">
                    <div className="w-16 h-16 mx-auto rounded-full bg-[#2E7D5B]/15 text-[#2E7D5B] flex items-center justify-center mb-3">
                      <CheckCircle2 className="w-9 h-9" />
                    </div>
                    <h2 className="text-xl font-extrabold text-[#1F1915]">
                      ¡Pago Confirmado!
                    </h2>
                    <p className="text-sm text-[#6E6052] mt-1">
                      {ultimoCobro.mesa} · Folio {ultimoCobro.folio} · {ultimoCobro.metodo}
                    </p>
                    <div className="mt-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DCCF] space-y-1">
                      <div className="flex justify-between text-sm font-semibold">
                        <span>Total cobrado</span>
                        <span className="font-extrabold tabular-nums">
                          {formatMoney(ultimoCobro.total)}
                        </span>
                      </div>
                      {ultimoCobro.metodo === 'EFECTIVO' && (
                        <div className="flex justify-between text-sm font-bold text-[#2E7D5B]">
                          <span>Cambio entregado</span>
                          <span className="tabular-nums">
                            {formatMoney(ultimoCobro.cambio)}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleReprintUltimo}
                      className="mt-4 w-full h-11 rounded-xl bg-[#1F1915] hover:bg-[#352B24] text-white text-xs font-extrabold flex items-center justify-center gap-2"
                    >
                      <Printer className="w-4 h-4" />
                      Reimprimir Ticket Físico (80mm)
                    </button>
                  </div>
                ) : (
                  <>
                    <Receipt className="w-12 h-12 text-[#B8A99A] mb-3" />
                    <p className="text-base font-bold text-[#5E5042]">
                      Selecciona una mesa activa para ver su cuenta
                    </p>
                  </>
                )}
              </div>
            ) : (
              <>
                {/* Ticket consolidado */}
                <div className="flex-1 min-w-0 min-h-0 bg-white rounded-2xl border border-[#E5DCCF] shadow-sm flex flex-col overflow-hidden">
                  <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-dashed border-[#D8CEC0] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#B86B3B]">
                        Ticket Consolidado · Casa Aura Café
                      </span>
                      <h2 className="text-xl font-extrabold text-[#1F1915]">
                        {mesaSeleccionada.nombre}{' '}
                        <span className="text-sm font-semibold text-[#7A6C5E]">
                          ({mesaSeleccionada.zona})
                        </span>
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePrintPrecuenta(false)}
                        className="h-10 px-3 rounded-xl bg-[#1F1915] hover:bg-[#342A23] text-white text-xs font-bold flex items-center gap-1.5"
                      >
                        <Printer className="w-4 h-4" />
                        Imprimir Cuenta
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto aura-scroll p-4 sm:p-5 space-y-2.5">
                    {mesaSeleccionada.items.map((item) => (
                      <div
                        key={item.lineId}
                        className="flex items-start justify-between gap-3 pb-2.5 border-b border-[#F0E8DC] last:border-b-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-extrabold text-[#1F1915] tabular-nums">
                              {item.cantidad}×
                            </span>
                            <span className="text-sm font-bold text-[#1F1915]">
                              {item.nombre}
                            </span>
                            {item.area === 'BARRA' ? (
                              <CupSoda className="w-3.5 h-3.5 text-[#5B4B8A] shrink-0" />
                            ) : (
                              <Flame className="w-3.5 h-3.5 text-[#B86B3B] shrink-0" />
                            )}
                          </div>
                          {(item.modificadores || []).length > 0 && (
                            <div className="pl-6 mt-0.5 space-y-0.5">
                              {item.modificadores.map((mod) => (
                                <div
                                  key={mod.id}
                                  className="text-xs font-medium text-[#7D6E5F]"
                                >
                                  + {mod.nombre}{' '}
                                  {mod.precio > 0 ? `(+$${mod.precio} c/u)` : '(sin costo)'}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="text-sm font-extrabold tabular-nums text-[#1F1915] shrink-0">
                          {formatMoney(calcularTotalLinea(item))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="shrink-0 p-4 sm:p-5 bg-[#FAF7F2] border-t-2 border-dashed border-[#D8CEC0]">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#6E6052] mb-1">
                      <span>Alimentos y Bebidas ({mesaSeleccionada.items.length} líneas)</span>
                      <span className="tabular-nums">{formatMoney(total)}</span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-base font-extrabold uppercase tracking-wide text-[#1F1915]">
                        Total a Pagar
                      </span>
                      <span className="text-3xl font-black tabular-nums text-[#1F1915]">
                        {formatMoney(total)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Panel de cobro */}
                <div className="lg:w-[320px] xl:w-[340px] shrink-0 bg-white rounded-2xl border border-[#E5DCCF] shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-y-auto aura-scroll">
                  <div className="space-y-4">
                    <div>
                      <label className="text-[11px] font-extrabold uppercase tracking-widest text-[#7D6E5F]">
                        Método de Pago
                      </label>
                      <div className="grid grid-cols-2 gap-2.5 mt-2">
                        <button
                          type="button"
                          onClick={() => setMetodo('EFECTIVO')}
                          className={`h-14 rounded-2xl border-2 font-bold text-sm flex flex-col items-center justify-center gap-0.5 transition-all active:scale-[0.97] ${
                            metodo === 'EFECTIVO'
                              ? 'bg-[#2E7D5B] border-[#2E7D5B] text-white shadow-md'
                              : 'bg-[#FAF7F2] border-[#E2D8CA] text-[#4F4338]'
                          }`}
                        >
                          <Banknote className="w-5 h-5" />
                          Efectivo
                        </button>

                        <button
                          type="button"
                          onClick={() => setMetodo('TARJETA')}
                          className={`h-14 rounded-2xl border-2 font-bold text-sm flex flex-col items-center justify-center gap-0.5 transition-all active:scale-[0.97] ${
                            metodo === 'TARJETA'
                              ? 'bg-[#2B5B84] border-[#2B5B84] text-white shadow-md'
                              : 'bg-[#FAF7F2] border-[#E2D8CA] text-[#4F4338]'
                          }`}
                        >
                          <CreditCard className="w-5 h-5" />
                          Tarjeta
                        </button>
                      </div>
                    </div>

                    {metodo === 'EFECTIVO' ? (
                      <div className="space-y-3">
                        <div>
                          <label className="text-[11px] font-extrabold uppercase tracking-widest text-[#7D6E5F]">
                            Efectivo Recibido
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            inputMode="decimal"
                            value={efectivoRecibido}
                            onChange={(e) => setEfectivoRecibido(e.target.value)}
                            placeholder={`$${total}`}
                            className="mt-1.5 w-full h-14 px-4 rounded-2xl bg-[#FAF7F2] border-2 border-[#D9CFC2] focus:border-[#2E7D5B] outline-none text-2xl font-black tabular-nums text-[#1F1915]"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => setEfectivoRecibido(String(total))}
                            className="h-10 rounded-xl bg-[#1F1915] text-white text-xs font-bold active:scale-95 transition-all"
                          >
                            Exacto
                          </button>
                          {QUICK_BILLS.map((bill) => (
                            <button
                              key={bill}
                              type="button"
                              onClick={() => setEfectivoRecibido(String(bill))}
                              className="h-10 rounded-xl bg-[#EFE7DC] hover:bg-[#E5D8C7] text-[#1F1915] text-xs font-extrabold tabular-nums active:scale-95 transition-all"
                            >
                              ${bill}
                            </button>
                          ))}
                        </div>

                        <div
                          className={`p-3.5 rounded-2xl border-2 flex items-center justify-between ${
                            efectivoRecibido === ''
                              ? 'bg-[#FAF7F2] border-[#EAE1D5] text-[#7D6E5F]'
                              : cambio >= 0
                              ? 'bg-[#EEF7F2] border-[#2E7D5B]/50 text-[#2E7D5B]'
                              : 'bg-[#FDF0F0] border-[#C53030]/50 text-[#C53030]'
                          }`}
                        >
                          <span className="text-xs font-extrabold uppercase tracking-wider">
                            {cambio < 0 && efectivoRecibido !== '' ? 'Falta' : 'Cambio'}
                          </span>
                          <span className="text-2xl font-black tabular-nums">
                            {efectivoRecibido === '' ? '$0' : formatMoney(Math.abs(cambio))}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-[#EEF4FA] border border-[#ABC7DF] text-[#2B5B84] text-xs font-semibold flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          Confirma el voucher en la terminal bancaria por{' '}
                          <strong className="tabular-nums">{formatMoney(total)}</strong> antes
                          de finalizar el cobro.
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!puedeConfirmar}
                    onClick={handleConfirmar}
                    className="w-full h-14 rounded-2xl bg-[#B86B3B] hover:bg-[#9E592F] disabled:bg-[#D5CCC0] disabled:text-[#7D7063] text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#B86B3B]/20 active:scale-[0.98] transition-all"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    Confirmar Pago
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* ================= VISTA 2: MOVIMIENTOS Y CORTE DE CAJA ================= */}
      {subTab === 'CORTE' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto lg:overflow-hidden aura-scroll pb-2">
          {/* Izquierda: Registrar Entradas / Salidas y lista */}
          <section className="lg:col-span-7 flex flex-col gap-3 min-h-0">
            <form
              onSubmit={handleAddMovimiento}
              className="shrink-0 p-4 rounded-2xl bg-white border border-[#E5DCCF] shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#1F1915]">
                  Registrar Entrada o Salida de Efectivo
                </h2>
                <div className="flex bg-[#EFE7DC] p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setMovTipo('SALIDA');
                      setMovCat('Insumo / Gasto');
                    }}
                    className={`h-8 px-3 rounded-md text-xs font-extrabold flex items-center gap-1 ${
                      movTipo === 'SALIDA' ? 'bg-[#C53030] text-white' : 'text-[#66594C]'
                    }`}
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    Salida / Gasto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMovTipo('ENTRADA');
                      setMovCat('Fondo / Cambio');
                    }}
                    className={`h-8 px-3 rounded-md text-xs font-extrabold flex items-center gap-1 ${
                      movTipo === 'ENTRADA' ? 'bg-[#2E7D5B] text-white' : 'text-[#66594C]'
                    }`}
                  >
                    <ArrowDownCircle className="w-3.5 h-3.5" />
                    Entrada
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  required
                  value={movConcepto}
                  onChange={(e) => setMovConcepto(e.target.value)}
                  placeholder="Ej. Compra de hielo, leche o retiro a bóveda"
                  className="sm:col-span-5 h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-medium outline-none focus:border-[#B86B3B]"
                />
                <select
                  value={movCat}
                  onChange={(e) => setMovCat(e.target.value)}
                  className="sm:col-span-3 h-11 px-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-bold outline-none"
                >
                  {GASTO_CATS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  min="1"
                  step="1"
                  value={movMonto}
                  onChange={(e) => setMovMonto(e.target.value)}
                  placeholder="$ Monto"
                  className="sm:col-span-2 h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-extrabold tabular-nums outline-none focus:border-[#B86B3B]"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 h-11 rounded-xl bg-[#1F1915] hover:bg-[#342A23] text-white text-xs font-extrabold"
                >
                  Registrar
                </button>
              </div>
            </form>

            {/* Historial de movimientos */}
            <div className="flex-1 min-h-[200px] bg-white rounded-2xl border border-[#E5DCCF] shadow-sm flex flex-col overflow-hidden">
              <div className="shrink-0 px-4 py-3 border-b border-[#EFE6DA] flex items-center justify-between text-xs font-extrabold text-[#6E6052]">
                <span>MOVIMIENTOS DEL TURNO ({movimientos.length})</span>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="text-[#2E7D5B]">+{formatMoney(entradas)}</span>
                  <span className="text-[#C53030]">−{formatMoney(salidas)}</span>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto aura-scroll p-3 space-y-2">
                {movimientos.length === 0 ? (
                  <div className="h-full min-h-[120px] flex items-center justify-center text-xs font-semibold text-[#9A8B7C]">
                    Sin entradas ni salidas registradas en este turno.
                  </div>
                ) : (
                  movimientos.map((mov) => (
                    <div
                      key={mov.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D5]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {mov.tipo === 'ENTRADA' ? (
                          <ArrowDownCircle className="w-5 h-5 text-[#2E7D5B] shrink-0" />
                        ) : (
                          <ArrowUpCircle className="w-5 h-5 text-[#C53030] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#1F1915] truncate">
                            {mov.concepto}
                          </div>
                          <div className="text-[11px] text-[#7A6C5E]">
                            {mov.categoria} ·{' '}
                            {new Date(mov.timestamp).toLocaleTimeString('es-MX', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-sm font-black tabular-nums ${
                            mov.tipo === 'ENTRADA' ? 'text-[#2E7D5B]' : 'text-[#C53030]'
                          }`}
                        >
                          {mov.tipo === 'ENTRADA' ? '+' : '−'}
                          {formatMoney(mov.monto)}
                        </span>
                        <button
                          type="button"
                          onClick={() => eliminarMovimientoCaja(mov.id)}
                          className="w-8 h-8 rounded-lg text-[#9A8B7C] hover:text-[#C53030] hover:bg-[#FDF0F0] flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          {/* Derecha: Arqueo / Corte de Caja X/Z */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DCCF] shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-y-auto aura-scroll">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#1F1915] flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-[#B86B3B]" />
                  Arqueo y Corte de Caja
                </h2>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#EFE7DC] text-[#5E5042]">
                  Corte X / Z
                </span>
              </div>

              {/* Fondo inicial editable */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D5]">
                <span className="text-xs font-bold text-[#6E6052]">Fondo inicial</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    value={fondoDraft}
                    onChange={(e) => setFondoDraft(e.target.value)}
                    className="w-24 h-8 px-2 rounded-lg bg-white border border-[#DDD2C4] text-xs font-extrabold tabular-nums text-right outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setFondoInicialCaja(Number(fondoDraft))}
                    className="h-8 px-2.5 rounded-lg bg-[#1F1915] text-white text-[11px] font-bold"
                  >
                    Fijar
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between py-1 border-b border-[#F2EBE0]">
                  <span className="text-[#6E6052]">Ventas en efectivo</span>
                  <span className="font-bold tabular-nums text-[#1F1915]">
                    +{formatMoney(ventasEfectivo)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F2EBE0]">
                  <span className="text-[#6E6052]">Ventas con tarjeta (no entra a cajón)</span>
                  <span className="font-bold tabular-nums text-[#2B5B84]">
                    {formatMoney(ventasTarjeta)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F2EBE0]">
                  <span className="text-[#6E6052]">Entradas de efectivo</span>
                  <span className="font-bold tabular-nums text-[#2E7D5B]">
                    +{formatMoney(entradas)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F2EBE0]">
                  <span className="text-[#6E6052]">Salidas / gastos del turno</span>
                  <span className="font-bold tabular-nums text-[#C53030]">
                    −{formatMoney(salidas)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 text-base font-black text-[#1F1915]">
                  <span>Efectivo esperado en caja</span>
                  <span className="tabular-nums">{formatMoney(efectivoEsperado)}</span>
                </div>
              </div>

              {/* Conteo físico real */}
              <div className="pt-2 space-y-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E6052]">
                  Efectivo contado en cajón (Real)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={contadoInput}
                  onChange={(e) => setContadoInput(e.target.value)}
                  placeholder={`${efectivoEsperado}`}
                  className="w-full h-12 px-4 rounded-xl bg-[#FAF7F2] border-2 border-[#D9CFC2] focus:border-[#B86B3B] text-xl font-black tabular-nums outline-none"
                />

                {contadoNum !== null && (
                  <div
                    className={`p-3 rounded-xl border-2 flex items-center justify-between ${
                      diferenciaCorte < 0
                        ? 'bg-[#FDF0F0] border-[#C53030]/40 text-[#C53030]'
                        : 'bg-[#EEF7F2] border-[#2E7D5B]/40 text-[#2E7D5B]'
                    }`}
                  >
                    <span className="text-xs font-extrabold uppercase">
                      {diferenciaCorte < 0
                        ? 'Faltante'
                        : diferenciaCorte > 0
                        ? 'Sobrante'
                        : 'Caja cuadrada'}
                    </span>
                    <span className="text-xl font-black tabular-nums">
                      {diferenciaCorte > 0 ? '+' : ''}
                      {formatMoney(diferenciaCorte)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleGuardarCorte(true)}
                className="w-full h-12 rounded-xl bg-[#B86B3B] hover:bg-[#9E592F] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98]"
              >
                <Printer className="w-4 h-4" />
                Registrar e Imprimir Corte (80mm)
              </button>
              <button
                type="button"
                onClick={() => handleGuardarCorte(false)}
                className="w-full h-10 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE7DC] border border-[#DDD2C4] text-[#4A3F35] font-bold text-xs"
              >
                Solo Registrar Corte en Dashboard
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ================= VISTA 3: CONFIGURACIÓN DE IMPRESORAS ================= */}
      {subTab === 'IMPRESORAS' && <PrinterSettingsPanel />}
    </div>
  );
}
