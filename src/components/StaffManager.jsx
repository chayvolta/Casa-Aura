import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  Users,
  Sun,
  Sunset,
  KeyRound,
  Trash2,
  Check,
  AlertCircle,
  Camera,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLES, INITIAL_USERS } from '../data/seedData';
import Avatar, { compressAvatarFile } from './Avatar';

const ROLE_OPTIONS = Object.values(ROLES);
const TURNO_OPTIONS = [
  { id: 'mañana', label: 'Mañana (AM)' },
  { id: 'tarde', label: 'Tarde (PM)' },
  { id: 'ambos', label: 'Todo el día' },
];

export default function StaffManager() {
  const { state, addUsuario, updateUsuario, deleteUsuario, notify } = useApp();
  const usuarios = state.usuarios || INITIAL_USERS;

  const [filtroTurno, setFiltroTurno] = useState('todos');
  const [form, setForm] = useState({
    nombre: '',
    rol: 'MESERO',
    turno: 'mañana',
    pin: '',
    foto: '',
  });
  const [formError, setFormError] = useState('');
  const [pinDrafts, setPinDrafts] = useState({});

  const handlePhotoUpload = async (file, onDone) => {
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file, 128, 0.78);
      onDone(dataUrl);
    } catch (err) {
      notify(err?.message || 'No se pudo procesar la foto.', 'error');
    }
  };

  const meserosAM = useMemo(
    () => usuarios.filter((u) => u.rol === 'MESERO' && u.turno === 'mañana' && u.activo !== false).length,
    [usuarios]
  );
  const meserosPM = useMemo(
    () => usuarios.filter((u) => u.rol === 'MESERO' && u.turno === 'tarde' && u.activo !== false).length,
    [usuarios]
  );

  const filtrados = useMemo(() => {
    if (filtroTurno === 'todos') return usuarios;
    return usuarios.filter((u) => u.turno === filtroTurno);
  }, [usuarios, filtroTurno]);

  const handleCreate = (e) => {
    e.preventDefault();
    setFormError('');
    const res = addUsuario(form);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setForm({ nombre: '', rol: 'MESERO', turno: 'mañana', pin: '', foto: '' });
  };

  const handleSavePin = (u) => {
    const val = pinDrafts[u.id];
    if (val === undefined || val === u.pin) return;
    const res = updateUsuario(u.id, { pin: val });
    if (res?.ok) {
      notify(`PIN actualizado para ${u.nombre} → ${val}`);
      setPinDrafts((prev) => {
        const copy = { ...prev };
        delete copy[u.id];
        return copy;
      });
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto aura-scroll pb-4">
      {/* Resumen de equipo */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-white border border-[#E5DCCF] text-xs font-bold flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#1F1915]" />
            Total equipo: <span className="tabular-nums">{usuarios.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-amber-600" />
            Meseros AM: <span className="tabular-nums">{meserosAM}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-900 flex items-center gap-1.5">
            <Sunset className="w-3.5 h-3.5 text-indigo-600" />
            Meseros PM: <span className="tabular-nums">{meserosPM}</span>
          </div>
        </div>

        <div className="flex bg-[#E9E0D4] p-1 rounded-xl border border-[#DDD1C1]">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'mañana', label: 'Mañana' },
            { id: 'tarde', label: 'Tarde' },
            { id: 'ambos', label: 'Todo el día' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroTurno(f.id)}
              className={`h-8 px-3 rounded-lg text-xs font-extrabold transition-all ${
                filtroTurno === f.id
                  ? 'bg-[#1F1915] text-white'
                  : 'text-[#66594C] hover:text-[#1F1915]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Formulario para crear nuevo perfil */}
      <form
        onSubmit={handleCreate}
        className="shrink-0 p-4 rounded-2xl bg-white border border-[#E5DCCF] shadow-sm space-y-2.5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-4 flex items-end gap-2.5">
            <label
              className="relative shrink-0 cursor-pointer group"
              title="Subir foto de perfil"
            >
              <Avatar nombre={form.nombre || '?'} foto={form.foto} rol={form.rol} size="lg" />
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#1F1915] text-white flex items-center justify-center border-2 border-white shadow-xs group-hover:bg-[#B86B3B] transition-colors">
                <Camera className="w-2.5 h-2.5" />
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  handlePhotoUpload(file, (foto) => setForm((prev) => ({ ...prev, foto })));
                }}
              />
            </label>
            <div className="flex-1 min-w-0">
              <label className="text-[11px] font-bold text-[#6E6052]">Nombre del colaborador</label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => {
                  setForm({ ...form, nombre: e.target.value });
                  setFormError('');
                }}
                placeholder="Ej. Andrea López"
                className="mt-1 w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-sm font-medium outline-none focus:border-[#B86B3B]"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-[#6E6052]">Rol</label>
            <select
              value={form.rol}
              onChange={(e) => setForm({ ...form, rol: e.target.value })}
              className="mt-1 w-full h-10 px-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-bold outline-none"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-[#6E6052]">Turno</label>
            <select
              value={form.turno}
              onChange={(e) => setForm({ ...form, turno: e.target.value })}
              className="mt-1 w-full h-10 px-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-bold outline-none"
            >
              {TURNO_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-[#6E6052]">PIN (4 dígitos)</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              required
              value={form.pin}
              onChange={(e) => {
                setForm({ ...form, pin: e.target.value.replace(/\D/g, '').slice(0, 4) });
                setFormError('');
              }}
              placeholder="Ej. 1120"
              className="mt-1 w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] font-mono text-sm font-black tracking-widest text-center outline-none focus:border-[#B86B3B]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#B86B3B] hover:bg-[#9E592F] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.97]"
            >
              <UserPlus className="w-4 h-4" />
              Crear Perfil
            </button>
          </div>
        </div>

        {formError && (
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#C53030]">
            <AlertCircle className="w-3.5 h-3.5" />
            {formError}
          </div>
        )}
      </form>

      {/* Tabla de colaboradores */}
      <div className="bg-white rounded-2xl border border-[#E5DCCF] shadow-sm overflow-hidden">
        <div className="overflow-x-auto aura-scroll">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead className="bg-[#FAF7F2] border-b border-[#E5DCCF] text-[11px] font-extrabold uppercase tracking-wider text-[#6E6052]">
              <tr>
                <th className="py-3 px-4">Nombre (aparece en comandas y KDS)</th>
                <th className="py-3 px-3">Rol</th>
                <th className="py-3 px-3">Turno</th>
                <th className="py-3 px-3 text-center">PIN Único</th>
                <th className="py-3 px-3 text-center">Estado</th>
                <th className="py-3 px-4 text-right">Eliminar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DC] text-sm">
              {filtrados.map((u) => {
                const roleCfg = ROLES[u.rol] || ROLES.MESERO;
                const isActive = u.activo !== false;
                const draftPin = pinDrafts[u.id] !== undefined ? pinDrafts[u.id] : u.pin;
                const pinDirty = pinDrafts[u.id] !== undefined && pinDrafts[u.id] !== u.pin;
                return (
                  <tr
                    key={u.id}
                    className={`transition-colors ${
                      isActive ? 'hover:bg-[#FAF7F2]/60' : 'bg-[#F5F1EC] opacity-65'
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="relative shrink-0 group">
                          <label className="cursor-pointer block" title="Cambiar foto">
                            <Avatar nombre={u.nombre} foto={u.foto} rol={u.rol} size="md" />
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#1F1915] text-white flex items-center justify-center border border-white group-hover:bg-[#B86B3B] transition-colors">
                              <Camera className="w-2.5 h-2.5" />
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                handlePhotoUpload(file, (foto) => {
                                  updateUsuario(u.id, { foto });
                                  notify(`Foto actualizada para ${u.nombre}.`);
                                });
                              }}
                            />
                          </label>
                          {u.foto && (
                            <button
                              type="button"
                              onClick={() => {
                                updateUsuario(u.id, { foto: '' });
                                notify('Foto eliminada.', 'info');
                              }}
                              title="Quitar foto"
                              className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C53030] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={u.nombre}
                          onChange={(e) => updateUsuario(u.id, { nombre: e.target.value })}
                          className="w-full max-w-[230px] h-9 px-2.5 rounded-lg bg-[#FAF7F2] border border-[#E0D6C7] focus:border-[#B86B3B] text-sm font-bold text-[#1F1915] outline-none"
                        />
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <select
                        value={u.rol}
                        onChange={(e) => updateUsuario(u.id, { rol: e.target.value })}
                        className={`h-8 px-2 rounded-lg text-[11px] font-extrabold outline-none border border-black/10 ${roleCfg.badge}`}
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.nombre}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-2.5 px-3">
                      <select
                        value={u.turno || 'ambos'}
                        onChange={(e) => updateUsuario(u.id, { turno: e.target.value })}
                        className="h-8 px-2 rounded-lg bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-bold text-[#4F4338] outline-none"
                      >
                        {TURNO_OPTIONS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-center gap-1">
                        <KeyRound className="w-3.5 h-3.5 text-[#8C7B6A]" />
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          value={draftPin}
                          onChange={(e) =>
                            setPinDrafts((prev) => ({
                              ...prev,
                              [u.id]: e.target.value.replace(/\D/g, '').slice(0, 4),
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSavePin(u);
                          }}
                          className="w-16 h-9 rounded-lg bg-[#FAF7F2] border border-[#DDD2C4] focus:border-[#B86B3B] font-mono text-sm font-black tracking-widest text-center outline-none"
                        />
                        <button
                          type="button"
                          disabled={!pinDirty || draftPin.length !== 4}
                          onClick={() => handleSavePin(u)}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                            pinDirty && draftPin.length === 4
                              ? 'bg-[#B86B3B] text-white'
                              : 'bg-[#EFE7DC] text-[#A89A8B]'
                          }`}
                          title="Guardar nuevo PIN"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => updateUsuario(u.id, { activo: !isActive })}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-extrabold ${
                          isActive
                            ? 'bg-[#2E7D5B]/15 text-[#2E7D5B]'
                            : 'bg-[#E0D6C7] text-[#6E6052]'
                        }`}
                      >
                        {isActive ? 'Activo' : 'Pausa'}
                      </button>
                    </td>

                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar el perfil de "${u.nombre}"?`)) {
                            deleteUsuario(u.id);
                          }
                        }}
                        className="w-9 h-9 rounded-xl text-[#9A8B7C] hover:text-[#C53030] hover:bg-[#FDF0F0] inline-flex items-center justify-center"
                        title="Eliminar perfil"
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
  );
}
