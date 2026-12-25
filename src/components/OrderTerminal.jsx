import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Sun,
  Sunset,
  Send,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Receipt,
  Flame,
  CupSoda,
  Sparkles,
  X,
} from 'lucide-react';
import {
  useApp,
  calcularTotalLinea,
  calcularTotalComanda,
  formatMoney,
} from '../context/AppContext';
import { getColorStyle } from '../data/seedData';

const UPSELL_PROMPTS = {
  Café: {
    texto: '¿Ofrecer leche vegetal o para llevar?',
    ids: ['mod-almendra', 'mod-coco', 'mod-deslac', 'mod-llevar'],
  },
  Especialidades: {
    texto: '¿Ofrecer leche vegetal?',
    ids: ['mod-almendra', 'mod-coco', 'mod-deslac'],
  },
  'Chocolates y Tés': {
    texto: '¿Ofrecer leche vegetal o para llevar?',
    ids: ['mod-deslac', 'mod-almendra', 'mod-llevar'],
  },
  'Fríos y Frappés': {
    texto: '¿Ofrecer topping extra o leche vegetal?',
    ids: ['mod-topping', 'mod-almendra', 'mod-llevar'],
  },
  "Pa' Que Amarre": {
    texto: '¿Ofrecer proteína extra (pollo, cecina o huevo)?',
    ids: ['mod-pollo', 'mod-cecina', 'mod-huevo', 'mod-sincebolla'],
  },
  Huevos: {
    texto: '¿Ofrecer extra huevo o cecina?',
    ids: ['mod-huevo', 'mod-cecina', 'mod-sincebolla'],
  },
  'Crepas Dulces': {
    texto: '¿Ofrecer bola de helado o topping extra?',
    ids: ['mod-helado', 'mod-topping', 'mod-llevar'],
  },
  Waffles: {
    texto: '¿Ofrecer bola de helado o topping extra?',
    ids: ['mod-helado', 'mod-topping'],
  },
  Postres: {
    texto: '¿Ofrecer bola de helado o para llevar?',
    ids: ['mod-helado', 'mod-topping', 'mod-llevar'],
  },
};

export default function OrderTerminal() {
  const {
    state,
    selectedMesaId,
    setSelectedMesaId,
    navigateTo,
    setHorarioActivo,
    addItemToMesa,
    updateItemCantidad,
    removeUnsentItem,
    toggleModifierOnItem,
    enviarOrden,
    marcarMesaPorCobrar,
  } = useApp();

  // Seleccionar una mesa activa automáticamente si el usuario entra directo a la pestaña Pedidos
  const mesa = useMemo(() => {
    if (selectedMesaId) {
      return state.mesas.find((m) => m.id === selectedMesaId) || null;
    }
    return state.mesas.find((m) => m.estado !== 'SUCIA') || state.mesas[0] || null;
  }, [state.mesas, selectedMesaId]);

  useEffect(() => {
    if (!selectedMesaId && mesa) {
      setSelectedMesaId(mesa.id);
    }
  }, [selectedMesaId, mesa, setSelectedMesaId]);

  const horario = state.horarioActivo || 'mañana';
  const [categoriaActiva, setCategoriaActiva] = useState('Todas');
  const [selectedLineId, setSelectedLineId] = useState(null);

  // Productos activos visibles según horario AM/PM (bebidas y postres con 'ambos' siempre salen)
  const productosPorHorario = useMemo(() => {
    return (state.menu || []).filter((prod) => {
      if (prod.activo === false) return false;
      return prod.horario === 'ambos' || prod.horario === horario;
    });
  }, [state.menu, horario]);

  const categorias = useMemo(() => {
    const unique = Array.from(new Set(productosPorHorario.map((p) => p.categoria)));
    return ['Todas', ...unique];
  }, [productosPorHorario]);

  // Resetear categoría si no existe en el horario actual
  useEffect(() => {
    if (categoriaActiva !== 'Todas' && !categorias.includes(categoriaActiva)) {
      setCategoriaActiva('Todas');
    }
  }, [categorias, categoriaActiva]);

  const productosVisibles = useMemo(() => {
    if (categoriaActiva === 'Todas') return productosPorHorario;
    return productosPorHorario.filter((p) => p.categoria === categoriaActiva);
  }, [productosPorHorario, categoriaActiva]);

  const modificadoresActivos = useMemo(() => {
    return (state.modificadores || []).filter((m) => m.activo !== false);
  }, [state.modificadores]);

  const selectedLineItem = useMemo(() => {
    if (!mesa || !selectedLineId) return null;
    return mesa.items.find((it) => it.lineId === selectedLineId) || null;
  }, [mesa, selectedLineId]);

  const upsellInfo = useMemo(() => {
    if (!selectedLineItem) return null;
    return UPSELL_PROMPTS[selectedLineItem.categoria] || null;
  }, [selectedLineItem]);

  const modificadoresOrdenados = useMemo(() => {
    if (!upsellInfo) return modificadoresActivos;
    const set = new Set(upsellInfo.ids);
    return [
      ...modificadoresActivos.filter((m) => set.has(m.id)),
      ...modificadoresActivos.filter((m) => !set.has(m.id)),
    ];
  }, [modificadoresActivos, upsellInfo]);

  const unsentItems = (mesa?.items || []).filter((it) => !it.enviado);
  const totalComanda = calcularTotalComanda(mesa?.items || []);
  const unsentCocina = unsentItems.filter((i) => i.area === 'COCINA').length;
  const unsentBarra = unsentItems.filter((i) => i.area === 'BARRA').length;

  const handleAddProduct = (prod) => {
    if (!mesa || mesa.estado === 'SUCIA') return;
    const newLineId = addItemToMesa(mesa.id, prod);
    // Pre-selecciona el ítem recién agregado para aplicar modificadores rápidos con un solo toque
    setSelectedLineId(newLineId);
  };

  const handleEnviar = () => {
    if (!mesa || unsentItems.length === 0) return;
    enviarOrden(mesa.id);
    setSelectedLineId(null);
  };

  if (!mesa) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-center">
        <p className="text-[#76685A] font-semibold">No hay mesas disponibles.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Área principal dividida: Catálogo (izq) + Comanda (der) */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* ================= IZQUIERDA: SWITCH AM/PM + CATEGORÍAS + PRODUCTOS ================= */}
        <section className="flex-1 min-w-0 min-h-0 flex flex-col p-3 sm:p-4 overflow-hidden">
          {/* Barra superior de terminal: volver + selector de mesa + Switch AM/PM */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTo('mesas')}
                className="h-11 px-3 rounded-xl bg-white border border-[#E2D8CA] hover:bg-[#EFE7DC] text-xs font-bold text-[#4A3F35] flex items-center gap-1.5 active:scale-[0.97] transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                Mesas
              </button>

              <select
                value={mesa.id}
                onChange={(e) => {
                  setSelectedMesaId(e.target.value);
                  setSelectedLineId(null);
                }}
                aria-label="Seleccionar mesa"
                className="h-11 px-3 rounded-xl bg-[#1F1915] text-[#FAF7F2] text-sm font-bold outline-none cursor-pointer"
              >
                {state.mesas
                  .filter((m) => m.estado !== 'SUCIA')
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre} ({m.estado.replace('_', ' ')})
                    </option>
                  ))}
              </select>
            </div>

            {/* Switch rápido Menú Mañana (AM) / Menú Tarde (PM) */}
            <div className="flex items-center bg-[#E9E0D4] p-1 rounded-xl border border-[#DDD1C1]">
              <button
                type="button"
                onClick={() => setHorarioActivo('mañana')}
                className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                  horario === 'mañana'
                    ? 'bg-[#B86B3B] text-white shadow-sm'
                    : 'text-[#66594C] hover:text-[#1F1915]'
                }`}
              >
                <Sun className="w-4 h-4" />
                Mañana (AM)
              </button>
              <button
                type="button"
                onClick={() => setHorarioActivo('tarde')}
                className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                  horario === 'tarde'
                    ? 'bg-[#5B4B8A] text-white shadow-sm'
                    : 'text-[#66594C] hover:text-[#1F1915]'
                }`}
              >
                <Sunset className="w-4 h-4" />
                Tarde (PM)
              </button>
            </div>
          </div>

          {/* Pills de categorías */}
          <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
            {categorias.map((cat) => {
              const active = categoriaActiva === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoriaActiva(cat)}
                  className={`shrink-0 h-10 px-3.5 rounded-xl text-xs font-bold transition-all active:scale-[0.97] ${
                    active
                      ? 'bg-[#1F1915] text-[#FAF7F2] shadow-sm'
                      : 'bg-white text-[#5B4E42] border border-[#E4DACC] hover:bg-[#EFE6DA]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Cuadrícula táctil de productos */}
          <div className="flex-1 min-h-0 overflow-y-auto aura-scroll pr-1 pb-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {productosVisibles.map((prod) => {
                const style = getColorStyle(prod.color);
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => handleAddProduct(prod)}
                    style={{
                      backgroundColor: style.bg,
                      borderColor: style.border,
                    }}
                    className="group relative text-left rounded-2xl border-2 p-3.5 min-h-[104px] flex flex-col justify-between shadow-2xs hover:shadow-md active:scale-[0.96] transition-all"
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="text-[13px] sm:text-sm font-bold leading-snug text-[#1F1915]">
                        {prod.nombre}
                      </span>
                      <span
                        className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center bg-white/80"
                        title={`Área: ${prod.area}`}
                      >
                        {prod.area === 'BARRA' ? (
                          <CupSoda className="w-3.5 h-3.5 text-[#5B4B8A]" />
                        ) : prod.area === 'COCINA' ? (
                          <Flame className="w-3.5 h-3.5 text-[#B86B3B]" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-[#6B5D50]" />
                        )}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-1">
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider truncate opacity-75"
                        style={{ color: style.accent }}
                      >
                        {prod.categoria}
                      </span>
                      <span className="text-base font-extrabold tabular-nums text-[#1F1915]">
                        {formatMoney(prod.precio)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= DERECHA: COMANDA EN VIVO ================= */}
        <aside className="shrink-0 lg:w-[360px] xl:w-[390px] bg-white border-t lg:border-t-0 lg:border-l border-[#E4DACC] flex flex-col max-h-[46vh] lg:max-h-none shadow-sm">
          {/* Header comanda */}
          <div className="shrink-0 px-4 py-3 border-b border-[#EFE6DA] flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#1F1915] flex items-center gap-2">
                {mesa.nombre}
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#EFE7DC] text-[#5E5042]">
                  {mesa.zona}
                </span>
              </h2>
              <p className="text-[11px] text-[#7D6E5F]">
                Toca un ítem para agregar modificadores abajo
              </p>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C7B6A]">
                Total
              </div>
              <div className="text-xl font-extrabold tabular-nums text-[#1F1915]">
                {formatMoney(totalComanda)}
              </div>
            </div>
          </div>

          {/* Lista de ítems */}
          <div className="flex-1 min-h-0 overflow-y-auto aura-scroll p-3 space-y-2">
            {mesa.items.length === 0 ? (
              <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center text-[#9A8B7C] px-4">
                <p className="text-sm font-semibold">Comanda vacía</p>
                <p className="text-xs mt-1">
                  Selecciona platillos o bebidas del menú para comenzar.
                </p>
              </div>
            ) : (
              mesa.items.map((item) => {
                const isSelected = selectedLineId === item.lineId;
                const lineTotal = calcularTotalLinea(item);
                return (
                  <div
                    key={item.lineId}
                    onClick={() =>
                      setSelectedLineId(isSelected ? null : item.lineId)
                    }
                    className={`rounded-xl p-2.5 border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[#B86B3B] bg-[#FDF5EC] shadow-xs'
                        : item.enviado
                        ? 'border-[#EAE1D5] bg-[#FAF7F2]'
                        : 'border-[#2B5B84]/35 bg-[#F2F7FB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-[#1F1915] leading-tight">
                            {item.cantidad}× {item.nombre}
                          </span>
                          {item.enviado ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#2E7D5B]/15 text-[#2E7D5B]">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              Enviado
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#2B5B84]/15 text-[#2B5B84]">
                              Nuevo · {item.area}
                            </span>
                          )}
                        </div>

                        {/* Modificadores aplicados */}
                        {(item.modificadores || []).length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {item.modificadores.map((mod) => (
                              <span
                                key={mod.id}
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#C53030]/10 text-[#B02828]"
                              >
                                + {mod.nombre}
                                {mod.precio > 0 ? ` (+$${mod.precio})` : ''}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold tabular-nums text-[#1F1915]">
                          {formatMoney(lineTotal)}
                        </div>
                      </div>
                    </div>

                    {/* Controles de cantidad (solo ítems nuevos no enviados) */}
                    {!item.enviado && (
                      <div
                        className="mt-2 pt-2 border-t border-black/6 flex items-center justify-between"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateItemCantidad(mesa.id, item.lineId, -1)}
                            className="w-8 h-8 rounded-lg bg-white border border-[#D8CEC0] flex items-center justify-center hover:bg-[#EFE7DC] active:scale-95"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold tabular-nums">
                            {item.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateItemCantidad(mesa.id, item.lineId, 1)}
                            className="w-8 h-8 rounded-lg bg-white border border-[#D8CEC0] flex items-center justify-center hover:bg-[#EFE7DC] active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            removeUnsentItem(mesa.id, item.lineId);
                            if (selectedLineId === item.lineId) setSelectedLineId(null);
                          }}
                          className="h-8 px-2 rounded-lg text-[#C53030] hover:bg-[#FEECEC] flex items-center gap-1 text-xs font-bold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Quitar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Botones de acción inferiores */}
          <div className="shrink-0 p-3 border-t border-[#EAE1D5] bg-[#FAF7F2] space-y-2">
            {unsentItems.length > 0 && (
              <div className="flex items-center justify-center gap-3 text-[11px] font-bold text-[#5E5042]">
                {unsentCocina > 0 && (
                  <span className="inline-flex items-center gap-1 text-[#B86B3B]">
                    <Flame className="w-3.5 h-3.5" />
                    {unsentCocina} a Cocina
                  </span>
                )}
                {unsentBarra > 0 && (
                  <span className="inline-flex items-center gap-1 text-[#5B4B8A]">
                    <CupSoda className="w-3.5 h-3.5" />
                    {unsentBarra} a Barra
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={unsentItems.length === 0}
                onClick={handleEnviar}
                className="flex-1 h-12 rounded-xl bg-[#2E7D5B] hover:bg-[#256649] disabled:bg-[#D5CCC0] disabled:text-[#7D7063] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all"
              >
                <Send className="w-4 h-4" />
                Enviar Orden {unsentItems.length > 0 ? `(${unsentItems.length})` : ''}
              </button>

              {mesa.items.length > 0 && mesa.estado !== 'POR_COBRAR' && (
                <button
                  type="button"
                  onClick={() => marcarMesaPorCobrar(mesa.id)}
                  className="h-12 px-3.5 rounded-xl bg-[#C53030] hover:bg-[#A62424] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-[0.98] transition-all"
                  title="Enviar cuenta a Caja"
                >
                  <Receipt className="w-4 h-4" />
                  Cuenta
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* ================= BARRA INFERIOR DE MODIFICADORES RÁPIDOS (SIN MODALES) ================= */}
      {selectedLineItem && (
        <div className="shrink-0 bg-[#1F1915] text-[#FAF7F2] px-3 sm:px-4 py-2.5 border-t-2 border-[#C47B46] shadow-2xl animate-fade-up">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-[#C47B46] text-[#1F1915]">
                Modificadores
              </span>
              <span className="text-xs sm:text-sm font-bold truncate">
                {selectedLineItem.nombre}
              </span>
              <span className="text-xs text-[#E5AA74] font-bold tabular-nums">
                ({formatMoney(calcularTotalLinea(selectedLineItem))})
              </span>
              {upsellInfo && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-[#F5C56B]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Venta sugerida: {upsellInfo.texto}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedLineId(null)}
              className="shrink-0 w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
              aria-label="Cerrar barra de modificadores"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {modificadoresOrdenados.map((mod) => {
              const isApplied = (selectedLineItem.modificadores || []).some(
                (m) => m.id === mod.id
              );
              const isSuggested = Boolean(upsellInfo?.ids?.includes(mod.id)) && !isApplied;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => toggleModifierOnItem(mesa.id, selectedLineItem.lineId, mod)}
                  className={`shrink-0 h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all active:scale-[0.95] ${
                    isApplied
                      ? 'bg-[#C53030] border-[#F08080] text-white shadow-sm'
                      : isSuggested
                      ? 'bg-[#C47B46]/25 border-[#F0BE8E] text-[#FAF7F2] hover:bg-[#C47B46]/40'
                      : 'bg-white/10 border-white/15 text-[#F6F1EA] hover:bg-white/20'
                  }`}
                >
                  {isSuggested && <Sparkles className="w-3 h-3 text-[#F5C56B]" />}
                  <span>{mod.nombre}</span>
                  {Number(mod.precio) > 0 && (
                    <span
                      className={`text-[11px] tabular-nums ${
                        isApplied ? 'text-white/95' : 'text-[#F0BE8E]'
                      }`}
                    >
                      +${mod.precio}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
