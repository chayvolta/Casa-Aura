import React, { useState, useMemo } from 'react';
import {
  Package,
  Plus,
  Minus,
  AlertTriangle,
  CheckCircle2,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp, formatMoney } from '../context/AppContext';

const UNIDADES = ['Kg', 'L', 'un', 'Botellas'];

export default function InventoryModule() {
  const { state, ajustarStock, agregarInsumo, eliminarInsumo } = useApp();
  const [busqueda, setBusqueda] = useState('');
  const [soloCriticos, setSoloCriticos] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [nuevo, setNuevo] = useState({
    insumo: '',
    stock: '10',
    unidad: 'Kg',
    minimo: '5',
    costoUnitario: '0',
  });

  const items = state.inventario || [];

  const criticosCount = useMemo(
    () => items.filter((i) => Number(i.stock) < Number(i.minimo)).length,
    [items]
  );

  const filtrados = useMemo(() => {
    return items.filter((item) => {
      const matchTexto = item.insumo.toLowerCase().includes(busqueda.toLowerCase());
      const esCritico = Number(item.stock) < Number(item.minimo);
      return matchTexto && (!soloCriticos || esCritico);
    });
  }, [items, busqueda, soloCriticos]);

  const handleAgregar = (e) => {
    e.preventDefault();
    if (!nuevo.insumo.trim()) return;
    agregarInsumo(nuevo);
    setNuevo({ insumo: '', stock: '10', unidad: 'Kg', minimo: '5', costoUnitario: '0' });
    setShowForm(false);
  };

  return (
    <div className="h-full flex flex-col p-3 sm:p-5 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h1
            className="text-xl sm:text-2xl font-semibold tracking-tight flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Control de Inventario
          </h1>
          <p className="text-xs sm:text-sm text-[#76685A]">
            Todo insumo bajo su stock mínimo aparece al instante en Inventario Crítico del Dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoloCriticos((v) => !v)}
            className={`h-11 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all active:scale-[0.97] ${
              soloCriticos
                ? 'bg-[#C53030] border-[#C53030] text-white'
                : 'bg-white border-[#E5DCCF] text-[#C53030] hover:bg-[#FDF0F0]'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            Críticos ({criticosCount})
          </button>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="h-11 px-4 rounded-xl bg-[#1F1915] hover:bg-[#342A23] text-white text-xs font-bold flex items-center gap-1.5 active:scale-[0.97] transition-all"
          >
            <Plus className="w-4 h-4" />
            Nuevo Insumo
          </button>
        </div>
      </div>

      {/* Formulario colapsable para añadir insumo */}
      {showForm && (
        <form
          onSubmit={handleAgregar}
          className="shrink-0 mb-4 p-4 rounded-2xl bg-white border border-[#E5DCCF] shadow-sm grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end animate-fade-up"
        >
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-[#6E6052]">Nombre del insumo</label>
            <input
              type="text"
              required
              value={nuevo.insumo}
              onChange={(e) => setNuevo({ ...nuevo, insumo: e.target.value })}
              placeholder="Ej. Jarabe de Avellana"
              className="mt-1 w-full h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-medium outline-none focus:border-[#B86B3B]"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#6E6052]">Stock inicial</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={nuevo.stock}
              onChange={(e) => setNuevo({ ...nuevo, stock: e.target.value })}
              className="mt-1 w-full h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-bold outline-none focus:border-[#B86B3B]"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#6E6052]">Unidad</label>
            <select
              value={nuevo.unidad}
              onChange={(e) => setNuevo({ ...nuevo, unidad: e.target.value })}
              className="mt-1 w-full h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-bold outline-none"
            >
              {UNIDADES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#6E6052]">Mínimo ideal</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={nuevo.minimo}
              onChange={(e) => setNuevo({ ...nuevo, minimo: e.target.value })}
              className="mt-1 w-full h-11 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-bold outline-none focus:border-[#B86B3B]"
            />
          </div>

          <button
            type="submit"
            className="h-11 rounded-xl bg-[#2E7D5B] hover:bg-[#256649] text-white text-sm font-bold active:scale-[0.97] transition-all"
          >
            Guardar
          </button>
        </form>
      )}

      {/* Barra de búsqueda */}
      <div className="shrink-0 relative mb-3">
        <Search className="w-4 h-4 text-[#8C7B6A] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar insumo (ej. leche, café, cecina, huevo...)"
          className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#E5DCCF] text-sm font-medium outline-none focus:border-[#B86B3B]"
        />
      </div>

      {/* Tabla interactiva */}
      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-[#E5DCCF] shadow-sm overflow-hidden flex flex-col">
        <div className="flex-1 min-h-0 overflow-auto aura-scroll">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead className="sticky top-0 z-10 bg-[#FAF7F2] border-b border-[#E5DCCF] text-[11px] font-extrabold uppercase tracking-wider text-[#6E6052]">
              <tr>
                <th className="py-3 px-4">Insumo</th>
                <th className="py-3 px-3 text-center">Stock Actual</th>
                <th className="py-3 px-3 text-center">Unidad</th>
                <th className="py-3 px-3 text-center">Mínimo Ideal</th>
                <th className="py-3 px-3 text-center">Estado</th>
                <th className="py-3 px-4 text-right">Ajuste Rápido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC] text-sm">
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#8C7B6A] font-semibold">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No se encontraron insumos.
                  </td>
                </tr>
              ) : (
                filtrados.map((item) => {
                  const esCritico = Number(item.stock) < Number(item.minimo);
                  const step = item.unidad === 'un' ? 5 : item.stock < 5 ? 0.5 : 1;
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        esCritico ? 'bg-[#FFF5F5]' : 'hover:bg-[#FAF7F2]/60'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#1F1915]">{item.insumo}</div>
                        {item.costoUnitario > 0 && (
                          <div className="text-[11px] text-[#8C7B6A]">
                            Costo ref: {formatMoney(item.costoUnitario)} / {item.unidad}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`text-lg font-black tabular-nums ${
                            esCritico ? 'text-[#C53030]' : 'text-[#1F1915]'
                          }`}
                        >
                          {item.stock}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className="px-2.5 py-1 rounded-lg bg-[#EFE7DC] text-[#594C40] text-xs font-bold">
                          {item.unidad}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center font-bold text-[#6E6052] tabular-nums">
                        {item.minimo} {item.unidad}
                      </td>

                      <td className="py-3 px-3 text-center">
                        {esCritico ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C53030] text-white text-[11px] font-extrabold">
                            <AlertTriangle className="w-3 h-3" />
                            Crítico
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2E7D5B]/15 text-[#2E7D5B] text-[11px] font-extrabold">
                            <CheckCircle2 className="w-3 h-3" />
                            Óptimo
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => ajustarStock(item.id, -step)}
                            className="w-11 h-11 rounded-xl bg-[#FDF0F0] hover:bg-[#F9DADA] active:scale-95 text-[#C53030] border border-[#C53030]/25 flex items-center justify-center font-bold transition-all"
                            title={`Descontar ${step} ${item.unidad}`}
                          >
                            <Minus className="w-5 h-5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => ajustarStock(item.id, step)}
                            className="w-11 h-11 rounded-xl bg-[#EEF7F2] hover:bg-[#D8EFE2] active:scale-95 text-[#2E7D5B] border border-[#2E7D5B]/30 flex items-center justify-center font-bold transition-all"
                            title={`Sumar ${step} ${item.unidad}`}
                          >
                            <Plus className="w-5 h-5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => eliminarInsumo(item.id)}
                            className="w-9 h-9 rounded-xl text-[#9A8B7C] hover:text-[#C53030] hover:bg-[#FDF0F0] flex items-center justify-center transition-all ml-1"
                            title="Eliminar insumo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
