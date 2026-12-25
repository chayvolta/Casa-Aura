import React, { useState, useEffect } from 'react';
import {
  Flame,
  CupSoda,
  Clock,
  CheckCircle2,
  ChefHat,
  Play,
  Archive,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

function elapsedMinutes(iso) {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

function formatHour(iso) {
  if (!iso) return '--:--';
  return new Date(iso).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function KdsMonitor({ area }) {
  const { state, avanzarTicketKds, archivarTicketKds } = useApp();
  const [filtro, setFiltro] = useState('ACTIVOS'); // 'ACTIVOS' | 'LISTOS'
  const [, setTick] = useState(0);

  // Refrescar temporizadores cada 15 segundos
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 15000);
    return () => clearInterval(id);
  }, []);

  const isCocina = area === 'COCINA';
  const ticketsArea = (state.kdsTickets || []).filter((t) => t.area === area);

  const pendientes = ticketsArea.filter((t) => t.estado === 'PENDIENTE');
  const enProceso = ticketsArea.filter((t) => t.estado === 'EN_PROCESO');
  const listos = ticketsArea.filter((t) => t.estado === 'LISTO');

  const visibles =
    filtro === 'ACTIVOS'
      ? [...pendientes, ...enProceso].sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
      : [...listos].sort(
          (a, b) =>
            new Date(b.actualizadoEn || b.timestamp).getTime() -
            new Date(a.actualizadoEn || a.timestamp).getTime()
        );

  return (
    <div className="h-full flex flex-col bg-[#141210] text-[#F6F1EA] p-3 sm:p-5 overflow-hidden">
      {/* Encabezado KDS */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${
              isCocina
                ? 'bg-[#C53030] text-white'
                : 'bg-[#5B4B8A] text-white'
            }`}
          >
            {isCocina ? <Flame className="w-6 h-6" /> : <CupSoda className="w-6 h-6" />}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Monitor KDS · {isCocina ? 'Cocina' : 'Barra'}
            </h1>
            <p className="text-xs sm:text-sm text-[#CFC4B7]/75">
              Alerta automática en rojo después de 15 minutos de espera
            </p>
          </div>
        </div>

        {/* Contadores y selector Activos / Listos */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-2 rounded-xl bg-white/8 border border-white/10 text-xs font-bold flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            Pendientes: <span className="tabular-nums text-amber-300">{pendientes.length}</span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/8 border border-white/10 text-xs font-bold flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            En Proceso: <span className="tabular-nums text-sky-300">{enProceso.length}</span>
          </div>

          <div className="flex bg-white/10 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setFiltro('ACTIVOS')}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-all ${
                filtro === 'ACTIVOS'
                  ? 'bg-[#C47B46] text-[#141210]'
                  : 'text-[#CFC4B7] hover:text-white'
              }`}
            >
              Activos ({pendientes.length + enProceso.length})
            </button>
            <button
              type="button"
              onClick={() => setFiltro('LISTOS')}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-all ${
                filtro === 'LISTOS'
                  ? 'bg-emerald-500 text-[#141210]'
                  : 'text-[#CFC4B7] hover:text-white'
              }`}
            >
              Listos ({listos.length})
            </button>
          </div>
        </div>
      </div>

      {/* Grid de comandas KDS */}
      <div className="flex-1 min-h-0 overflow-y-auto aura-scroll aura-scroll-dark pb-4">
        {visibles.length === 0 ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center text-[#CFC4B7]/60">
            <ChefHat className="w-14 h-14 mb-3 opacity-40" />
            <p className="text-lg font-bold text-[#F6F1EA]/80">
              {filtro === 'ACTIVOS'
                ? `Sin comandas pendientes en ${isCocina ? 'Cocina' : 'Barra'}`
                : 'No hay comandas marcadas como listas'}
            </p>
            <p className="text-sm mt-1">
              Los nuevos pedidos enviados desde Mesas aparecerán aquí al instante.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-start">
            {visibles.map((ticket) => {
              const mins = elapsedMinutes(ticket.timestamp);
              const atrasado = ticket.estado !== 'LISTO' && mins >= 15;

              const headerClass = atrasado
                ? 'bg-[#C53030] text-white'
                : ticket.estado === 'LISTO'
                ? 'bg-[#2E7D5B] text-white'
                : ticket.estado === 'EN_PROCESO'
                ? 'bg-[#2B5B84] text-white'
                : 'bg-[#D9822B] text-[#141210]';

              return (
                <article
                  key={ticket.id}
                  className={`rounded-2xl bg-[#1F1B18] border-2 overflow-hidden shadow-xl flex flex-col ${
                    atrasado
                      ? 'border-[#C53030] animate-aura-pulse'
                      : ticket.estado === 'EN_PROCESO'
                      ? 'border-[#2B5B84]'
                      : ticket.estado === 'LISTO'
                      ? 'border-[#2E7D5B]'
                      : 'border-white/15'
                  }`}
                >
                  {/* Encabezado de ticket */}
                  <div className={`px-4 py-3 flex items-start justify-between gap-2 ${headerClass}`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black tracking-tight">
                          {ticket.mesaNombre || ticket.mesaId}
                        </span>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-black/20">
                          {ticket.id}
                        </span>
                      </div>
                      <div className="text-xs font-semibold opacity-90 mt-0.5">
                        Mesero: {ticket.mesero || 'Turno'} · {formatHour(ticket.timestamp)}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="flex items-center justify-end gap-1 text-base font-black tabular-nums">
                        {atrasado && <AlertTriangle className="w-4 h-4" />}
                        <Clock className="w-4 h-4" />
                        {mins}m
                      </div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-90">
                        {atrasado
                          ? 'RETRASADO'
                          : ticket.estado.replace('_', ' ')}
                      </div>
                    </div>
                  </div>

                  {/* Lista de productos del ticket */}
                  <div className="p-4 space-y-3 flex-1">
                    {(ticket.items || []).map((item, idx) => (
                      <div
                        key={item.lineId || idx}
                        className="pb-2.5 border-b border-white/10 last:border-b-0 last:pb-0"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="shrink-0 w-7 h-7 rounded-lg bg-[#C47B46]/25 text-[#F0BE8E] font-black text-sm flex items-center justify-center tabular-nums">
                            {item.cantidad}
                          </span>
                          <div className="min-w-0">
                            <div className="text-base font-bold text-white leading-snug">
                              {item.nombre}
                            </div>

                            {/* Modificadores destacados en rojo */}
                            {(item.modificadores || []).length > 0 && (
                              <div className="mt-1.5 flex flex-col gap-1">
                                {item.modificadores.map((mod) => (
                                  <span
                                    key={mod.id}
                                    className="inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-md bg-[#C53030] text-white text-xs font-extrabold uppercase tracking-wide"
                                  >
                                    ★ {mod.nombre}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Botón grande táctil para avanzar estado */}
                  <div className="p-3 bg-black/25 border-t border-white/10">
                    {ticket.estado === 'PENDIENTE' && (
                      <button
                        type="button"
                        onClick={() => avanzarTicketKds(ticket.id, 'EN_PROCESO')}
                        className="w-full h-12 rounded-xl bg-[#2B5B84] hover:bg-[#346E9E] active:scale-[0.98] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Iniciar Preparación
                      </button>
                    )}

                    {ticket.estado === 'EN_PROCESO' && (
                      <button
                        type="button"
                        onClick={() => avanzarTicketKds(ticket.id, 'LISTO')}
                        className="w-full h-12 rounded-xl bg-[#2E7D5B] hover:bg-[#35936B] active:scale-[0.98] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        Marcar LISTO
                      </button>
                    )}

                    {ticket.estado === 'LISTO' && (
                      <button
                        type="button"
                        onClick={() => archivarTicketKds(ticket.id)}
                        className="w-full h-11 rounded-xl bg-white/10 hover:bg-white/20 active:scale-[0.98] text-[#F6F1EA] font-bold text-xs flex items-center justify-center gap-2 transition-all"
                      >
                        <Archive className="w-4 h-4" />
                        Limpiar de pantalla
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
