import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Check,
  SlidersHorizontal,
  UtensilsCrossed,
  Sparkles,
  RotateCcw,
  Printer,
  Users,
} from 'lucide-react';
import { useApp, formatMoney } from '../context/AppContext';
import { BUTTON_COLOR_PRESETS, getColorStyle, INITIAL_USERS } from '../data/seedData';
import PrinterSettingsPanel from './PrinterSettingsPanel';
import StaffManager from './StaffManager';

export default function MenuManager() {
  const {
    state,
    updateProducto,
    addProducto,
    deleteProducto,
    updateModificador,
    addModificador,
    deleteModificador,
    resetDemoData,
    notify,
  } = useApp();

  const [subTab, setSubTab] = useState('PRODUCTOS'); // 'PRODUCTOS' | 'MODIFICADORES'
  const [busqueda, setBusqueda] = useState('');
  const [filtroCat, setFiltroCat] = useState('Todas');
  const [filtroHorario, setFiltroHorario] = useState('todos');
  const [filtroArea, setFiltroArea] = useState('todas');
  const [showNewForm, setShowNewForm] = useState(false);

  // Estado temporal para edición rápida de precios
  const [priceDrafts, setPriceDrafts] = useState({});
  const [savedFlashId, setSavedFlashId] = useState(null);

  const [nuevoProd, setNuevoProd] = useState({
    nombre: '',
    precio: '',
    categoria: 'Café',
    horario: 'ambos',
    area: 'BARRA',
    color: 'espresso',
  });

  const [nuevoMod, setNuevoMod] = useState({
    nombre: '',
    precio: '15',
    tipo: 'AMBOS',
  });

  const categorias = useMemo(() => {
    return ['Todas', ...Array.from(new Set((state.menu || []).map((p) => p.categoria)))];
  }, [state.menu]);

  const productosFiltrados = useMemo(() => {
    return (state.menu || []).filter((p) => {
      const okNombre =
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.categoria.toLowerCase().includes(busqueda.toLowerCase());
      const okCat = filtroCat === 'Todas' || p.categoria === filtroCat;
      const okHor = filtroHorario === 'todos' || p.horario === filtroHorario;
      const okArea = filtroArea === 'todas' || p.area === filtroArea;
      return okNombre && okCat && okHor && okArea;
    });
  }, [state.menu, busqueda, filtroCat, filtroHorario, filtroArea]);

  const handleSavePrice = (prod) => {
    const raw = priceDrafts[prod.id];
    if (raw === undefined) return;
    const parsed = Number(raw);
    if (Number.isNaN(parsed) || parsed < 0) return;
    updateProducto(prod.id, { precio: parsed });
    setPriceDrafts((prev) => {
      const copy = { ...prev };
      delete copy[prod.id];
      return copy;
    });
    setSavedFlashId(prod.id);
    notify(`Precio actualizado: ${prod.nombre} → ${formatMoney(parsed)}`);
    setTimeout(() => setSavedFlashId(null), 1200);
  };

  const handleCreateProduct = (e) => {
    e.preventDefault();
    if (!nuevoProd.nombre.trim() || !nuevoProd.precio) return;
    addProducto(nuevoProd);
    setNuevoProd({
      nombre: '',
      precio: '',
      categoria: 'Café',
      horario: 'ambos',
      area: 'BARRA',
      color: 'espresso',
    });
    setShowNewForm(false);
  };

  const handleCreateModifier = (e) => {
    e.preventDefault();
    if (!nuevoMod.nombre.trim()) return;
    addModificador(nuevoMod);
    setNuevoMod({ nombre: '', precio: '15', tipo: 'AMBOS' });
  };

  return (
    <div className="h-full flex flex-col p-3 sm:p-5 overflow-hidden">
      {/* Encabezado */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h1
            className="text-xl sm:text-2xl font-semibold tracking-tight flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <SlidersHorizontal className="w-5 h-5 text-[#B86B3B]" />
            Menú y Precios
          </h1>
          <p className="text-xs sm:text-sm text-[#76685A]">
            Exclusivo Administrador / Master · Los cambios se reflejan al instante en Meseros.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-[#E9E0D4] p-1 rounded-xl border border-[#DDD1C1]">
            <button
              type="button"
              onClick={() => setSubTab('PRODUCTOS')}
              className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                subTab === 'PRODUCTOS'
                  ? 'bg-[#1F1915] text-white shadow-sm'
                  : 'text-[#66594C]'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Catálogo ({state.menu.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('MODIFICADORES')}
              className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                subTab === 'MODIFICADORES'
                  ? 'bg-[#1F1915] text-white shadow-sm'
                  : 'text-[#66594C]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Modificadores ({state.modificadores.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('IMPRESORAS')}
              className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                subTab === 'IMPRESORAS'
                  ? 'bg-[#1F1915] text-white shadow-sm'
                  : 'text-[#66594C]'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              Impresoras
            </button>
            <button
              type="button"
              onClick={() => setSubTab('EQUIPO')}
              className={`h-9 px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                subTab === 'EQUIPO'
                  ? 'bg-[#1F1915] text-white shadow-sm'
                  : 'text-[#66594C]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Equipo / PINs ({(state.usuarios || INITIAL_USERS).length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Restablecer menú, mesas, inventario y KPIs a los datos iniciales de Casa Aura Café?')) {
                resetDemoData();
              }
            }}
            className="h-10 px-3 rounded-xl bg-white border border-[#E2D8CA] hover:bg-[#EFE6DA] text-xs font-bold text-[#6E6052] flex items-center gap-1.5"
            title="Restablecer datos demo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Restablecer Demo</span>
          </button>
        </div>
      </div>

      {/* ================= SUB-SECCIÓN 1: PRODUCTOS ================= */}
      {subTab === 'PRODUCTOS' ? (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Filtros + botón Nuevo Producto */}
          <div className="shrink-0 flex flex-wrap items-center gap-2 mb-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#8C7B6A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar platillo o bebida..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#E5DCCF] text-sm outline-none focus:border-[#B86B3B]"
              />
            </div>

            <select
              value={filtroCat}
              onChange={(e) => setFiltroCat(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white border border-[#E5DCCF] text-xs font-bold text-[#4A3F35] outline-none"
            >
              {categorias.map((c) => (
                <option key={c} value={c}>
                  {c === 'Todas' ? 'Todas las categorías' : c}
                </option>
              ))}
            </select>

            <select
              value={filtroHorario}
              onChange={(e) => setFiltroHorario(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white border border-[#E5DCCF] text-xs font-bold text-[#4A3F35] outline-none"
            >
              <option value="todos">Todos los horarios</option>
              <option value="mañana">Solo Mañana (AM)</option>
              <option value="tarde">Solo Tarde (PM)</option>
              <option value="ambos">Todo el día (Ambos)</option>
            </select>

            <select
              value={filtroArea}
              onChange={(e) => setFiltroArea(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white border border-[#E5DCCF] text-xs font-bold text-[#4A3F35] outline-none"
            >
              <option value="todas">Todas las áreas</option>
              <option value="COCINA">COCINA</option>
              <option value="BARRA">BARRA</option>
              <option value="SIN_IMPRESION">SIN IMPRESIÓN</option>
            </select>

            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="h-10 px-4 rounded-xl bg-[#B86B3B] hover:bg-[#9E592F] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm active:scale-[0.97] transition-all"
            >
              <Plus className="w-4 h-4" />
              Nuevo Producto
            </button>
          </div>

          {/* Formulario de creación */}
          {showNewForm && (
            <form
              onSubmit={handleCreateProduct}
              className="shrink-0 mb-3 p-4 rounded-2xl bg-white border-2 border-[#B86B3B]/40 shadow-sm space-y-3 animate-fade-up"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                <div className="lg:col-span-2">
                  <label className="text-[11px] font-bold text-[#6E6052]">Nombre del producto</label>
                  <input
                    type="text"
                    required
                    value={nuevoProd.nombre}
                    onChange={(e) => setNuevoProd({ ...nuevoProd, nombre: e.target.value })}
                    placeholder="Ej. Chilaquiles con Cecina"
                    className="mt-1 w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-medium outline-none focus:border-[#B86B3B]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#6E6052]">Precio ($)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={nuevoProd.precio}
                    onChange={(e) => setNuevoProd({ ...nuevoProd, precio: e.target.value })}
                    placeholder="95"
                    className="mt-1 w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-bold outline-none focus:border-[#B86B3B]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#6E6052]">Categoría</label>
                  <input
                    type="text"
                    list="categorias-list"
                    required
                    value={nuevoProd.categoria}
                    onChange={(e) => setNuevoProd({ ...nuevoProd, categoria: e.target.value })}
                    className="mt-1 w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-medium outline-none focus:border-[#B86B3B]"
                  />
                  <datalist id="categorias-list">
                    {categorias
                      .filter((c) => c !== 'Todas')
                      .map((c) => (
                        <option key={c} value={c} />
                      ))}
                  </datalist>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-[#6E6052]">Horario</label>
                    <select
                      value={nuevoProd.horario}
                      onChange={(e) => setNuevoProd({ ...nuevoProd, horario: e.target.value })}
                      className="mt-1 w-full h-10 px-2 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-bold outline-none"
                    >
                      <option value="mañana">Mañana</option>
                      <option value="tarde">Tarde</option>
                      <option value="ambos">Ambos</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#6E6052]">Área</label>
                    <select
                      value={nuevoProd.area}
                      onChange={(e) => setNuevoProd({ ...nuevoProd, area: e.target.value })}
                      className="mt-1 w-full h-10 px-2 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-bold outline-none"
                    >
                      <option value="COCINA">COCINA</option>
                      <option value="BARRA">BARRA</option>
                      <option value="SIN_IMPRESION">SIN IMP.</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold text-[#6E6052] mr-1">Color de botón:</span>
                  {BUTTON_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setNuevoProd({ ...nuevoProd, color: c.id })}
                      style={{ backgroundColor: c.bg, borderColor: c.accent }}
                      title={c.label}
                      className={`w-7 h-7 rounded-lg border-2 transition-all ${
                        nuevoProd.color === c.id ? 'scale-115 ring-2 ring-[#1F1915]' : ''
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewForm(false)}
                    className="h-10 px-4 rounded-xl bg-[#EFE7DC] text-xs font-bold text-[#5E5042]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-[#2E7D5B] hover:bg-[#256649] text-white text-xs font-extrabold"
                  >
                    Crear Producto
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Tabla de productos */}
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-[#E5DCCF] shadow-sm overflow-hidden flex flex-col">
            <div className="flex-1 min-h-0 overflow-auto aura-scroll">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead className="sticky top-0 z-10 bg-[#FAF7F2] border-b border-[#E5DCCF] text-[11px] font-extrabold uppercase tracking-wider text-[#6E6052]">
                  <tr>
                    <th className="py-3 px-4">Producto</th>
                    <th className="py-3 px-3">Categoría</th>
                    <th className="py-3 px-3 text-center">Horario</th>
                    <th className="py-3 px-3 text-center">Área</th>
                    <th className="py-3 px-3 text-center">Precio</th>
                    <th className="py-3 px-3 text-center">Disponible</th>
                    <th className="py-3 px-4 text-right">Eliminar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8DC] text-sm">
                  {productosFiltrados.map((prod) => {
                    const colorStyle = getColorStyle(prod.color);
                    const draftVal =
                      priceDrafts[prod.id] !== undefined
                        ? priceDrafts[prod.id]
                        : String(prod.precio);
                    const isDirty =
                      priceDrafts[prod.id] !== undefined &&
                      Number(priceDrafts[prod.id]) !== Number(prod.precio);
                    const isActive = prod.activo !== false;

                    return (
                      <tr
                        key={prod.id}
                        className={`transition-colors ${
                          isActive ? 'hover:bg-[#FAF7F2]/60' : 'bg-[#F5F1EC] opacity-65'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-3.5 h-3.5 rounded-md border shrink-0"
                              style={{
                                backgroundColor: colorStyle.bg,
                                borderColor: colorStyle.accent,
                              }}
                            />
                            <span className="font-bold text-[#1F1915]">{prod.nombre}</span>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-xs font-semibold text-[#6E6052]">
                          {prod.categoria}
                        </td>

                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              prod.horario === 'mañana'
                                ? 'bg-amber-100 text-amber-800'
                                : prod.horario === 'tarde'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {prod.horario}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              prod.area === 'BARRA'
                                ? 'bg-[#5B4B8A]/12 text-[#5B4B8A]'
                                : prod.area === 'COCINA'
                                ? 'bg-[#B86B3B]/15 text-[#9E592F]'
                                : 'bg-[#EFE7DC] text-[#6E6052]'
                            }`}
                          >
                            {prod.area}
                          </span>
                        </td>

                        {/* Edición rápida de precio */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center justify-center gap-1">
                            <span className="text-xs font-bold text-[#8C7B6A]">$</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={draftVal}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [prod.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSavePrice(prod);
                              }}
                              className="w-20 h-9 px-2 rounded-lg bg-[#FAF7F2] border border-[#DDD2C4] focus:border-[#B86B3B] text-sm font-extrabold tabular-nums text-center outline-none"
                            />
                            <button
                              type="button"
                              disabled={!isDirty}
                              onClick={() => handleSavePrice(prod)}
                              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
                                savedFlashId === prod.id
                                  ? 'bg-[#2E7D5B] text-white'
                                  : isDirty
                                  ? 'bg-[#B86B3B] hover:bg-[#9E592F] text-white shadow-xs'
                                  : 'bg-[#EFE7DC] text-[#A89A8B]'
                              }`}
                              title="Guardar precio"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        </td>

                        {/* Toggle disponibilidad */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isActive}
                            onClick={() => {
                              updateProducto(prod.id, { activo: !isActive });
                              notify(
                                `${prod.nombre} ${!isActive ? 'activado' : 'pausado'} en menú.`,
                                'info'
                              );
                            }}
                            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                              isActive ? 'bg-[#2E7D5B]' : 'bg-[#C8BEB1]'
                            }`}
                          >
                            <span
                              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                                isActive ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </td>

                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Eliminar "${prod.nombre}" del menú?`)) {
                                deleteProducto(prod.id);
                              }
                            }}
                            className="w-9 h-9 rounded-xl text-[#9A8B7C] hover:text-[#C53030] hover:bg-[#FDF0F0] inline-flex items-center justify-center transition-all"
                            title="Eliminar producto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : subTab === 'MODIFICADORES' ? (
        /* ================= SUB-SECCIÓN 2: GESTIÓN DE MODIFICADORES ================= */
        <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-y-auto aura-scroll pb-4">
          <form
            onSubmit={handleCreateModifier}
            className="p-4 rounded-2xl bg-white border border-[#E5DCCF] shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-[#6E6052]">
                Nuevo modificador rápido
              </label>
              <input
                type="text"
                required
                value={nuevoMod.nombre}
                onChange={(e) => setNuevoMod({ ...nuevoMod, nombre: e.target.value })}
                placeholder="Ej. Shot Extra Espresso"
                className="mt-1 w-full h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-medium outline-none focus:border-[#B86B3B]"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#6E6052]">Precio extra ($)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={nuevoMod.precio}
                onChange={(e) => setNuevoMod({ ...nuevoMod, precio: e.target.value })}
                className="mt-1 w-full h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-bold outline-none focus:border-[#B86B3B]"
              />
            </div>

            <button
              type="submit"
              className="h-11 rounded-xl bg-[#B86B3B] hover:bg-[#9E592F] text-white text-sm font-extrabold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Añadir
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(state.modificadores || []).map((mod) => (
              <div
                key={mod.id}
                className="p-3.5 rounded-2xl bg-white border border-[#E5DCCF] shadow-2xs flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={mod.nombre}
                  onChange={(e) => updateModificador(mod.id, { nombre: e.target.value })}
                  className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E0D6C7] text-sm font-bold text-[#1F1915] outline-none focus:border-[#B86B3B]"
                />
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs font-bold text-[#8C7B6A]">+$</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={mod.precio}
                    onChange={(e) =>
                      updateModificador(mod.id, { precio: Number(e.target.value || 0) })
                    }
                    className="w-16 h-10 px-2 rounded-xl bg-[#FAF7F2] border border-[#E0D6C7] text-sm font-extrabold tabular-nums text-center outline-none focus:border-[#B86B3B]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => updateModificador(mod.id, { activo: !mod.activo })}
                  className={`h-10 px-2.5 rounded-xl text-[11px] font-extrabold shrink-0 transition-all ${
                    mod.activo !== false
                      ? 'bg-[#2E7D5B]/15 text-[#2E7D5B]'
                      : 'bg-[#E6DDD0] text-[#7D6E5F]'
                  }`}
                >
                  {mod.activo !== false ? 'Activo' : 'Pausa'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteModificador(mod.id)}
                  className="w-9 h-9 rounded-xl text-[#9A8B7C] hover:text-[#C53030] hover:bg-[#FDF0F0] flex items-center justify-center shrink-0"
                  title="Eliminar modificador"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : subTab === 'IMPRESORAS' ? (
        <PrinterSettingsPanel />
      ) : (
        <StaffManager />
      )}
    </div>
  );
}
