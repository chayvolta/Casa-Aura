import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Receipt,
  Trophy,
  Trash2,
  AlertTriangle,
  Wallet,
  Star,
  ExternalLink,
  Clock,
  Users,
  Percent,
  Package,
  Plus,
} from 'lucide-react';
import { useApp, formatMoney } from '../context/AppContext';

// TODO: Reemplazar con el enlace oficial de Google Business Profile de Casa Aura Café
const GOOGLE_MAPS_URL = 'https://maps.google.com/?q=Casa+Aura+Cafe';

export default function ManagerDashboard() {
  const { state, navigateTo, registrarMerma, ajustarDiferenciaCaja } = useApp();
  const [hoverHora, setHoverHora] = useState(null);
  const [showMermaInput, setShowMermaInput] = useState(false);
  const [mermaInput, setMermaInput] = useState('');
  const [editCaja, setEditCaja] = useState(false);
  const [cajaInput, setCajaInput] = useState('');

  const m = state.metrics;
  const ventasTurno = state.ventas || [];
  const totalVentasTurno = ventasTurno.reduce((s, v) => s + Number(v.total || 0), 0);

  // KPI 1: Ventas ayer + comparativa porcentual
  const ventasAyer = Number(m.ventasAyer || 0);
  const ventasAntier = Number(m.ventasAntier || 1);
  const variacionPct = Math.round(((ventasAyer - ventasAntier) / ventasAntier) * 1000) / 10;

  // KPI 2: Ticket promedio (combina base de ayer + ventas nuevas registradas)
  const ticketsTotales = Number(m.ticketsAyer || 0) + ventasTurno.length;
  const ticketPromedio =
    ticketsTotales > 0 ? Math.round((ventasAyer + totalVentasTurno) / ticketsTotales) : 0;

  // KPI 3: Top 10 productos (suma ventas nuevas al histórico base)
  const top10 = useMemo(() => {
    const map = new Map();
    (m.topProductosBase || []).forEach((p) => {
      map.set(p.nombre, { nombre: p.nombre, cantidad: p.cantidad, monto: p.monto });
    });
    ventasTurno.forEach((v) => {
      (v.items || []).forEach((it) => {
        const prev = map.get(it.nombre) || { nombre: it.nombre, cantidad: 0, monto: 0 };
        prev.cantidad += Number(it.cantidad || 1);
        prev.monto += Number(it.precioBase || 0) * Number(it.cantidad || 1);
        map.set(it.nombre, prev);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 10);
  }, [m.topProductosBase, ventasTurno]);

  // KPI 4: Merma ($ y % sobre ventas)
  const baseVentasReferencia = ventasAyer + totalVentasTurno;
  const mermaPct =
    baseVentasReferencia > 0
      ? Math.round((Number(m.mermaPesos || 0) / baseVentasReferencia) * 1000) / 10
      : 0;

  // KPI 5: Inventario crítico (conectado dinámicamente al módulo Inventario)
  const inventarioCritico = useMemo(
    () => (state.inventario || []).filter((it) => Number(it.stock) < Number(it.minimo)),
    [state.inventario]
  );

  // KPI 6: Diferencia de caja
  const difCaja = Number(m.diferenciaCaja || 0);

  // KPI 8: Ventas por hora + pico de demanda
  const ventasPorHora = useMemo(() => {
    const list = (m.ventasPorHoraBase || []).map((b) => ({ ...b }));
    ventasTurno.forEach((v) => {
      const hh = new Date(v.timestamp).getHours();
      const label = `${String(hh).padStart(2, '0')}:00`;
      const found = list.find((item) => item.hora === label);
      if (found) {
        found.ventas += Number(v.total || 0);
        found.tickets += 1;
      }
    });
    return list;
  }, [m.ventasPorHoraBase, ventasTurno]);

  const maxVentaHora = Math.max(...ventasPorHora.map((h) => h.ventas), 1);
  const picoHora = ventasPorHora.reduce(
    (best, cur) => (cur.ventas > best.ventas ? cur : best),
    ventasPorHora[0] || { hora: '—', ventas: 0, tickets: 0 }
  );

  // KPI 9: Horas hombre y productividad por hora
  const horasHombre = Number(m.horasHombreDia || 38);
  const productividadPorHora =
    horasHombre > 0 ? Math.round((ventasAyer + totalVentasTurno) / horasHombre) : 0;

  const horaDestacada = hoverHora || picoHora;

  return (
    <div className="h-full flex flex-col p-2.5 sm:p-4 gap-2.5 overflow-y-auto lg:overflow-hidden aura-scroll">
      {/* Encabezado compacto */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1
            className="text-lg sm:text-xl font-semibold tracking-tight leading-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Dashboard Gerencial Matutino
          </h1>
          <p className="text-[11px] text-[#7A6C5E]">
            10 KPIs clave en tiempo real · Ventas cobradas hoy:{' '}
            <strong className="text-[#2E7D5B] tabular-nums">
              {formatMoney(totalVentasTurno)}
            </strong>{' '}
            ({ventasTurno.length} ticket{ventasTurno.length !== 1 ? 's' : ''})
          </p>
        </div>

        {/* KPI 7 compacto en header o tarjeta abajo: también se muestra completo en su card */}
        <a
          href={GOOGLE_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 px-3 rounded-xl bg-[#1F1915] hover:bg-[#352B24] text-[#FAF7F2] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-all"
        >
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          {m.calificacionPromedio} · {m.resenasNuevas} reseñas nuevas
          <ExternalLink className="w-3.5 h-3.5 opacity-80" />
        </a>
      </div>

      {/* FILA 1: 6 KPI cards principales (compactas para caber en una sola pantalla) */}
      <div className="shrink-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {/* 1. Ventas ayer */}
        <div className="rounded-2xl bg-white border border-[#E5DCCF] p-3 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#7A6C5E]">
            <span>1. Ventas Ayer</span>
            <TrendingUp className="w-3.5 h-3.5 text-[#2E7D5B]" />
          </div>
          <div className="text-xl font-black tabular-nums text-[#1F1915] mt-1">
            {formatMoney(ventasAyer)}
          </div>
          <div
            className={`text-[11px] font-bold flex items-center gap-1 ${
              variacionPct >= 0 ? 'text-[#2E7D5B]' : 'text-[#C53030]'
            }`}
          >
            {variacionPct >= 0 ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            {variacionPct >= 0 ? '+' : ''}
            {variacionPct}% vs antier
          </div>
        </div>

        {/* 2. Ticket promedio */}
        <div className="rounded-2xl bg-white border border-[#E5DCCF] p-3 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#7A6C5E]">
            <span>2. Ticket Prom.</span>
            <Receipt className="w-3.5 h-3.5 text-[#2B5B84]" />
          </div>
          <div className="text-xl font-black tabular-nums text-[#1F1915] mt-1">
            {formatMoney(ticketPromedio)}
          </div>
          <div className="text-[11px] font-semibold text-[#7A6C5E] tabular-nums">
            Ref: ${m.ticketPromedioAM || 500} AM · ${m.ticketPromedioPM || 300} PM
          </div>
        </div>

        {/* 4. Merma */}
        <div className="rounded-2xl bg-white border border-[#E5DCCF] p-3 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#7A6C5E]">
            <span>4. Merma</span>
            <button
              type="button"
              onClick={() => setShowMermaInput((v) => !v)}
              className="w-5 h-5 rounded-md bg-[#EFE7DC] hover:bg-[#E2D6C5] flex items-center justify-center text-[#4A3F35]"
              title="Registrar merma"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          {showMermaInput ? (
            <div className="flex items-center gap-1 mt-1">
              <input
                type="number"
                min="1"
                value={mermaInput}
                onChange={(e) => setMermaInput(e.target.value)}
                placeholder="$"
                className="w-full h-7 px-2 rounded-lg border border-[#D8CEC0] text-xs font-bold outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  registrarMerma(Number(mermaInput));
                  setMermaInput('');
                  setShowMermaInput(false);
                }}
                className="h-7 px-2 rounded-lg bg-[#C53030] text-white text-[10px] font-bold"
              >
                OK
              </button>
            </div>
          ) : (
            <>
              <div className="text-xl font-black tabular-nums text-[#B46519] mt-1">
                {formatMoney(m.mermaPesos)}
              </div>
              <div className="text-[11px] font-bold text-[#B46519] tabular-nums flex items-center gap-1">
                <Trash2 className="w-3 h-3" />
                {mermaPct}% sobre ventas
              </div>
            </>
          )}
        </div>

        {/* 6. Diferencia de caja */}
        <div
          className={`rounded-2xl border p-3 shadow-2xs flex flex-col justify-between ${
            difCaja < 0
              ? 'bg-[#FDF0F0] border-[#C53030]/45'
              : difCaja > 0
              ? 'bg-[#EEF7F2] border-[#2E7D5B]/45'
              : 'bg-white border-[#E5DCCF]'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#6A5C4E]">
            <span>6. Dif. Caja</span>
            <button
              type="button"
              onClick={() => {
                setCajaInput(String(difCaja));
                setEditCaja((v) => !v);
              }}
              className="text-[#4A3F35] hover:opacity-70"
              title="Ajustar diferencia"
            >
              <Wallet className="w-3.5 h-3.5" />
            </button>
          </div>
          {editCaja ? (
            <div className="flex items-center gap-1 mt-1">
              <input
                type="number"
                value={cajaInput}
                onChange={(e) => setCajaInput(e.target.value)}
                className="w-full h-7 px-2 rounded-lg border border-[#D8CEC0] bg-white text-xs font-bold outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  ajustarDiferenciaCaja(Number(cajaInput));
                  setEditCaja(false);
                }}
                className="h-7 px-2 rounded-lg bg-[#1F1915] text-white text-[10px] font-bold"
              >
                OK
              </button>
            </div>
          ) : (
            <>
              <div
                className={`text-xl font-black tabular-nums mt-1 ${
                  difCaja < 0
                    ? 'text-[#C53030]'
                    : difCaja > 0
                    ? 'text-[#2E7D5B]'
                    : 'text-[#1F1915]'
                }`}
              >
                {difCaja > 0 ? '+' : ''}
                {formatMoney(difCaja)}
              </div>
              <div
                className={`text-[11px] font-bold ${
                  difCaja < 0 ? 'text-[#C53030]' : 'text-[#2E7D5B]'
                }`}
              >
                {difCaja < 0 ? 'Faltante detectado' : difCaja > 0 ? 'Sobrante' : 'Caja cuadrada'}
              </div>
            </>
          )}
        </div>

        {/* 7. Reseñas / Reputación */}
        <div className="rounded-2xl bg-white border border-[#E5DCCF] p-3 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#7A6C5E]">
            <span>7. Reputación</span>
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-black tabular-nums text-[#1F1915]">
              {m.calificacionPromedio}
            </span>
            <span className="text-[11px] font-bold text-[#B86B3B]">
              +{m.resenasNuevas} nuevas
            </span>
          </div>
          <a
            href={GOOGLE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] font-extrabold text-[#2B5B84] hover:underline inline-flex items-center gap-1 truncate"
          >
            Ver Perfil en Google Maps
            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
          </a>
        </div>

        {/* 9. Horas hombre y productividad */}
        <div className="rounded-2xl bg-white border border-[#E5DCCF] p-3 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#7A6C5E]">
            <span>9. Hrs. Hombre</span>
            <Users className="w-3.5 h-3.5 text-[#5B4B8A]" />
          </div>
          <div className="text-xl font-black tabular-nums text-[#1F1915] mt-1">
            {horasHombre} h
          </div>
          <div className="text-[11px] font-bold text-[#5B4B8A] tabular-nums">
            {formatMoney(productividadPorHora)} / hr prod.
          </div>
        </div>
      </div>

      {/* FILA 2: Panel principal en grid de 3 columnas (KPIs 8, 3, 5 y 10) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        {/* Columna izquierda: 8. Ventas por hora (gráfica interactiva) */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DCCF] p-3.5 shadow-2xs flex flex-col min-h-[240px] lg:min-h-0 overflow-hidden">
          <div className="shrink-0 flex items-start justify-between gap-2 mb-2">
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1F1915] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#B86B3B]" />
                8. Ventas por Hora
              </h2>
              <p className="text-[11px] text-[#7A6C5E]">
                Pico de demanda:{' '}
                <strong className="text-[#B86B3B] tabular-nums">
                  {picoHora.hora} ({formatMoney(picoHora.ventas)})
                </strong>
              </p>
            </div>
            <div className="text-right px-2.5 py-1 rounded-xl bg-[#FAF7F2] border border-[#EAE1D5]">
              <div className="text-[10px] font-bold text-[#7A6C5E] tabular-nums">
                {horaDestacada.hora} · {horaDestacada.tickets} tk
              </div>
              <div className="text-xs font-black text-[#1F1915] tabular-nums">
                {formatMoney(horaDestacada.ventas)}
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 flex items-end gap-1.5 pt-3 pb-1">
            {ventasPorHora.map((item) => {
              const pct = Math.max(8, Math.round((item.ventas / maxVentaHora) * 100));
              const isPico = item.hora === picoHora.hora;
              const isHover = hoverHora?.hora === item.hora;
              return (
                <button
                  key={item.hora}
                  type="button"
                  onMouseEnter={() => setHoverHora(item)}
                  onMouseLeave={() => setHoverHora(null)}
                  onClick={() => setHoverHora(item)}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-1 group focus:outline-none"
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-lg transition-all duration-200 ${
                        isHover
                          ? 'bg-[#1F1915]'
                          : isPico
                          ? 'bg-[#B86B3B]'
                          : 'bg-[#DCCBB7] group-hover:bg-[#C47B46]'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[9px] font-bold tabular-nums leading-none ${
                      isPico || isHover ? 'text-[#1F1915]' : 'text-[#8C7B6A]'
                    }`}
                  >
                    {item.hora.slice(0, 2)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Columna central: 3. Top 10 productos más vendidos */}
        <section className="lg:col-span-4 bg-white rounded-2xl border border-[#E5DCCF] p-3.5 shadow-2xs flex flex-col min-h-[240px] lg:min-h-0 overflow-hidden">
          <div className="shrink-0 flex items-center justify-between mb-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1F1915] flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              3. Top 10 Productos
            </h2>
            <span className="text-[10px] font-bold text-[#8C7B6A]">Unidades / $</span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto aura-scroll pr-1 space-y-1.5">
            {top10.map((prod, idx) => {
              const barPct = Math.round(
                (prod.cantidad / Math.max(top10[0]?.cantidad || 1, 1)) * 100
              );
              return (
                <div
                  key={prod.nombre}
                  className="relative rounded-lg px-2 py-1.5 bg-[#FAF7F2] overflow-hidden"
                >
                  <div
                    style={{ width: `${barPct}%` }}
                    className="absolute inset-y-0 left-0 bg-[#EBD9C4]/55 pointer-events-none"
                  />
                  <div className="relative flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`shrink-0 w-4 h-4 rounded text-[9px] font-black flex items-center justify-center tabular-nums ${
                          idx < 3
                            ? 'bg-[#B86B3B] text-white'
                            : 'bg-white text-[#6A5C4E]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-bold text-[#1F1915] truncate">
                        {prod.nombre}
                      </span>
                    </div>
                    <div className="shrink-0 flex items-center gap-2 tabular-nums">
                      <span className="font-extrabold text-[#1F1915]">
                        {prod.cantidad}u
                      </span>
                      <span className="text-[#6E6052] font-semibold w-12 text-right">
                        {formatMoney(prod.monto)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Columna derecha apilada: 5. Inventario crítico + 10. Alertas de margen bajo */}
        <div className="lg:col-span-3 flex flex-col gap-2.5 min-h-0">
          {/* 5. Inventario Crítico */}
          <section className="flex-1 min-h-[140px] lg:min-h-0 bg-white rounded-2xl border border-[#E5DCCF] p-3 shadow-2xs flex flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between mb-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#C53030] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                5. Inv. Crítico ({inventarioCritico.length})
              </h2>
              <button
                type="button"
                onClick={() => navigateTo('inventario')}
                className="text-[10px] font-bold text-[#2B5B84] hover:underline flex items-center gap-0.5"
              >
                <Package className="w-3 h-3" />
                Ir
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto aura-scroll space-y-1.5 pr-0.5">
              {inventarioCritico.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs font-bold text-[#2E7D5B]">
                  Todo el stock está Óptimo ✓
                </div>
              ) : (
                inventarioCritico.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FDF0F0] border border-[#C53030]/20 text-[11px]"
                  >
                    <span className="font-bold text-[#1F1915] truncate">
                      {item.insumo}
                    </span>
                    <span className="shrink-0 font-black text-[#C53030] tabular-nums">
                      {item.stock}/{item.minimo} {item.unidad}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* 10. Alertas de margen bajo */}
          <section className="flex-1 min-h-[140px] lg:min-h-0 bg-white rounded-2xl border border-[#E5DCCF] p-3 shadow-2xs flex flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between mb-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#B46519] flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5" />
                10. Margen Bajo
              </h2>
              <span className="text-[10px] font-bold text-[#8C7B6A]">Obj. ≥65%</span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto aura-scroll space-y-1.5 pr-0.5">
              {(m.alertasMargen || []).map((al) => (
                <div
                  key={al.id}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FEF6E8] border border-[#D9822B]/25 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[#1F1915] truncate">
                      {al.producto}
                    </span>
                    <span className="shrink-0 font-black text-[#B46519] tabular-nums">
                      {al.margenActual}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#7A6C5E]">
                    <span className="truncate">{al.insumo}</span>
                    <span className="font-bold text-[#C53030]">{al.variacionCosto} costo</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
