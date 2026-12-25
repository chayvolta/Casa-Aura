import React, { useState, useEffect } from 'react';
import {
  Users,
  Clock,
  Sparkles,
  Receipt,
  UtensilsCrossed,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useApp, calcularTotalComanda, formatMoney } from '../context/AppContext';

const ESTADO_CONFIG = {
  LIBRE: {
    label: 'Libre',
    card: 'bg-[#EEF7F2] border-[#2E7D5B]/45 hover:border-[#2E7D5B]',
    pill: 'bg-[#2E7D5B] text-white',
    dot: 'bg-[#2E7D5B]',
    amountText: 'text-[#2E7D5B]',
  },
  OCUPADA: {
    label: 'Ocupada',
    card: 'bg-[#EDF3F9] border-[#2B5B84]/55 hover:border-[#2B5B84]',
    pill: 'bg-[#2B5B84] text-white',
    dot: 'bg-[#2B5B84]',
    amountText: 'text-[#2B5B84]',
  },
  POR_COBRAR: {
    label: 'Por Cobrar',
    card: 'bg-[#FDF0F0] border-[#C53030] animate-aura-pulse',
    pill: 'bg-[#C53030] text-white',
    dot: 'bg-[#C53030]',
    amountText: 'text-[#C53030]',
  },
  SUCIA: {
    label: 'Sucia',
    card: 'bg-[#FEF6E8] border-[#D9822B]/65',
    pill: 'bg-[#D9822B] text-white',
    dot: 'bg-[#D9822B]',
    amountText: 'text-[#B46519]',
  },
};

function minutosDesde(iso) {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export default function TableMap() {
  const { state, openMesaTerminal, marcarMesaLimpia, marcarMesaPorCobrar } = useApp();
  const [zonaFiltro, setZonaFiltro] = useState('Todas');
  const [, setTick] = useState(0);

  // Actualizar contadores de minutos cada 30 segundos
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const mesas = state.mesas || [];
  const zonas = ['Todas', ...Array.from(new Set(mesas.map((m) => m.zona)))];

  const visibles =
    zonaFiltro === 'Todas' ? mesas : mesas.filter((m) => m.zona === zonaFiltro);

  const counts = mesas.reduce(
    (acc, m) => {
      acc[m.estado] = (acc[m.estado] || 0) + 1;
      return acc;
    },
    { LIBRE: 0, OCUPADA: 0, POR_COBRAR: 0, SUCIA: 0 }
  );

  return (
    <div className="h-full flex flex-col p-3 sm:p-5 overflow-hidden">
      {/* Encabezado + resumen rápido */}
      <div className="shrink-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div>
          <h1
            className="text-xl sm:text-2xl font-semibold tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Mapa de Mesas
          </h1>
          <p className="text-xs sm:text-sm text-[#76685A]">
            Toca cualquier mesa disponible u ocupada para abrir su comanda.
          </p>
        </div>

        {/* Leyenda interactiva / contadores */}
        <div className="flex flex-wrap items-center gap-2">
          {Object.entries(ESTADO_CONFIG).map(([key, cfg]) => (
            <div
              key={key}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E5DCCF] shadow-2xs text-xs font-bold"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${cfg.dot} ${
                  key === 'POR_COBRAR' && counts[key] > 0 ? 'animate-ping' : ''
                }`}
              />
              <span className="text-[#4F4338]">{cfg.label}:</span>
              <span className="tabular-nums text-[#1F1915]">{counts[key] || 0}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Filtros por zona */}
      <div className="shrink-0 flex items-center gap-2 overflow-x-auto no-scrollbar pb-3">
        {zonas.map((z) => (
          <button
            key={z}
            type="button"
            onClick={() => setZonaFiltro(z)}
            className={`shrink-0 h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold transition-all active:scale-[0.97] ${
              zonaFiltro === z
                ? 'bg-[#1F1915] text-[#FAF7F2] shadow-sm'
                : 'bg-white text-[#5B4E42] border border-[#E5DCCF] hover:bg-[#EFE7DC]'
            }`}
          >
            {z}
          </button>
        ))}
      </div>

      {/* Cuadrícula de mesas */}
      <div className="flex-1 min-h-0 overflow-y-auto aura-scroll pb-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {visibles.map((mesa) => {
            const cfg = ESTADO_CONFIG[mesa.estado] || ESTADO_CONFIG.LIBRE;
            const total = calcularTotalComanda(mesa.items);
            const mins = minutosDesde(mesa.abiertaEn);
            const unsentCount = (mesa.items || []).filter((it) => !it.enviado).length;

            return (
              <div
                key={mesa.id}
                onClick={() => {
                  if (mesa.estado !== 'SUCIA') openMesaTerminal(mesa.id);
                }}
                role={mesa.estado !== 'SUCIA' ? 'button' : undefined}
                tabIndex={mesa.estado !== 'SUCIA' ? 0 : undefined}
                onKeyDown={(e) => {
                  if (mesa.estado !== 'SUCIA' && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    openMesaTerminal(mesa.id);
                  }
                }}
                className={`relative rounded-2xl border-2 p-4 flex flex-col justify-between min-h-[168px] transition-all shadow-sm ${
                  cfg.card
                } ${
                  mesa.estado !== 'SUCIA'
                    ? 'cursor-pointer active:scale-[0.98]'
                    : 'cursor-default'
                }`}
              >
                {/* Parte superior: nombre + badge de estado */}
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1F1915]">
                        {mesa.nombre}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-[#6E6052] mt-0.5">
                        <span>{mesa.zona}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Users className="w-3 h-3" />
                          {mesa.capacidad}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${cfg.pill}`}
                    >
                      {cfg.label}
                    </span>
                  </div>

                  {/* Info dinámica según estado */}
                  <div className="mt-3">
                    {mesa.estado === 'LIBRE' && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2E7D5B]">
                        <CheckCircle2 className="w-4 h-4" />
                        Disponible para abrir comanda
                      </div>
                    )}

                    {mesa.estado === 'SUCIA' && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B46519]">
                        <AlertTriangle className="w-4 h-4" />
                        Requiere limpieza rápida
                      </div>
                    )}

                    {(mesa.estado === 'OCUPADA' || mesa.estado === 'POR_COBRAR') && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-[#594C40]">
                          <span className="font-semibold truncate">
                            Mesero: {mesa.mesero || 'Turno'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                            <Clock className="w-3 h-3" />
                            {mins}m
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between pt-1">
                          <span
                            className={`text-xl font-extrabold tabular-nums ${cfg.amountText}`}
                          >
                            {formatMoney(total)}
                          </span>
                          <span className="text-[11px] font-semibold text-[#6E6052]">
                            {mesa.items.length} ítem{mesa.items.length !== 1 ? 's' : ''}
                            {unsentCount > 0 && (
                              <span className="ml-1 text-[#B86B3B] font-bold">
                                ({unsentCount} nuevo{unsentCount > 1 ? 's' : ''})
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Acciones rápidas en la tarjeta */}
                <div className="mt-3 pt-2.5 border-t border-black/8 flex items-center gap-2">
                  {mesa.estado === 'SUCIA' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        marcarMesaLimpia(mesa.id);
                      }}
                      className="w-full h-11 rounded-xl bg-[#D9822B] hover:bg-[#BE6E1F] active:scale-[0.97] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <Sparkles className="w-4 h-4" />
                      Marcar Limpia
                    </button>
                  ) : mesa.estado === 'OCUPADA' ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openMesaTerminal(mesa.id);
                        }}
                        className="flex-1 h-10 rounded-xl bg-[#2B5B84] hover:bg-[#224A6C] text-white text-xs font-bold flex items-center justify-center gap-1 transition-all"
                      >
                        <UtensilsCrossed className="w-3.5 h-3.5" />
                        Pedido
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          marcarMesaPorCobrar(mesa.id);
                        }}
                        className="h-10 px-3 rounded-xl bg-white hover:bg-[#FDF0F0] text-[#C53030] border border-[#C53030]/40 text-xs font-bold flex items-center justify-center gap-1 transition-all"
                        title="Solicitar cuenta"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        Cuenta
                      </button>
                    </>
                  ) : mesa.estado === 'POR_COBRAR' ? (
                    <div className="w-full h-10 rounded-xl bg-[#C53030] text-white text-xs font-bold flex items-center justify-center gap-1.5">
                      <Receipt className="w-4 h-4" />
                      Esperando cobro en Caja
                    </div>
                  ) : (
                    <div className="w-full h-10 rounded-xl bg-white/85 text-[#2E7D5B] border border-[#2E7D5B]/30 text-xs font-bold flex items-center justify-center gap-1.5">
                      <UtensilsCrossed className="w-3.5 h-3.5" />
                      Abrir Mesa
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
