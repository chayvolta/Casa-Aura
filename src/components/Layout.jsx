import React from 'react';
import {
  Coffee,
  LayoutGrid,
  UtensilsCrossed,
  Flame,
  CupSoda,
  Receipt,
  BarChart3,
  Package,
  SlidersHorizontal,
  LogOut,
  Wifi,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import Avatar from './Avatar';

const ALL_TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'mesas', label: 'Mesas', icon: LayoutGrid },
  { id: 'pedidos', label: 'Pedidos', icon: UtensilsCrossed },
  { id: 'cocina', label: 'Cocina KDS', icon: Flame },
  { id: 'barra', label: 'Barra KDS', icon: CupSoda },
  { id: 'caja', label: 'Caja', icon: Receipt },
  { id: 'inventario', label: 'Inventario', icon: Package },
  { id: 'menu', label: 'Menú y Precios', icon: SlidersHorizontal },
];

export default function Layout({ children }) {
  const { role, activeTab, navigateTo, logout, state, syncMode, toast } = useApp();

  const isDarkKds = activeTab === 'cocina' || activeTab === 'barra';
  const visibleTabs = ALL_TABS.filter((tab) => role?.permisos?.includes(tab.id));

  // Badges dinámicos en pestañas
  const cocinaPendientes = (state.kdsTickets || []).filter(
    (t) => t.area === 'COCINA' && t.estado !== 'LISTO'
  ).length;
  const barraPendientes = (state.kdsTickets || []).filter(
    (t) => t.area === 'BARRA' && t.estado !== 'LISTO'
  ).length;
  const porCobrar = (state.mesas || []).filter(
    (m) => m.estado === 'POR_COBRAR'
  ).length;
  const criticos = (state.inventario || []).filter(
    (i) => Number(i.stock) < Number(i.minimo)
  ).length;

  const getBadge = (tabId) => {
    if (tabId === 'cocina' && cocinaPendientes > 0) return cocinaPendientes;
    if (tabId === 'barra' && barraPendientes > 0) return barraPendientes;
    if (tabId === 'caja' && porCobrar > 0) return porCobrar;
    if (tabId === 'inventario' && criticos > 0) return criticos;
    return 0;
  };

  return (
    <div
      className={`h-dvh w-full flex flex-col overflow-hidden transition-colors ${
        isDarkKds ? 'bg-[#141210] text-[#F6F1EA]' : 'bg-[#F6F1EA] text-[#1F1915]'
      }`}
    >
      {/* Topbar táctil compacta */}
      <header
        className={`shrink-0 h-16 px-3 sm:px-5 flex items-center justify-between gap-3 border-b ${
          isDarkKds
            ? 'bg-[#1D1916] border-white/10'
            : 'bg-white border-[#E6DDD0]'
        }`}
      >
        {/* Marca */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#B86B3B] flex items-center justify-center text-white shadow-sm">
            <Coffee className="w-5 h-5" strokeWidth={2.3} />
          </div>
          <div className="hidden sm:block leading-tight">
            <div
              className="text-base font-semibold tracking-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Casa Aura
            </div>
            <div
              className={`text-[10px] font-bold uppercase tracking-wider truncate max-w-[140px] ${
                isDarkKds ? 'text-[#E5AA74]' : 'text-[#8C7B6A]'
              }`}
              title={`${role?.usuario || role?.nombre} · ${role?.nombre}`}
            >
              {role?.usuario || role?.nombre}
            </div>
          </div>
        </div>

        {/* Navegación por pestañas según rol */}
        {visibleTabs.length > 1 && (
          <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1 max-w-full">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const badge = getBadge(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateTo(tab.id)}
                  className={`relative shrink-0 h-10 px-3 sm:px-3.5 rounded-xl text-xs sm:text-[13px] font-semibold flex items-center gap-1.5 transition-all active:scale-[0.97] ${
                    isActive
                      ? isDarkKds
                        ? 'bg-[#C47B46] text-[#141210] shadow-sm'
                        : 'bg-[#1F1915] text-[#FAF7F2] shadow-sm'
                      : isDarkKds
                      ? 'text-[#D8CFC3]/80 hover:bg-white/10'
                      : 'text-[#66594C] hover:bg-[#F2EBE0]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="hidden md:inline">{tab.label}</span>
                  {badge > 0 && (
                    <span
                      className={`ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                        tab.id === 'caja' || tab.id === 'inventario'
                          ? 'bg-[#C53030] text-white'
                          : isActive
                          ? 'bg-white text-[#1F1915]'
                          : 'bg-[#B86B3B] text-white'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Estado de sync + Cerrar turno */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            title={
              syncMode === 'redis'
                ? 'Sincronizado en tiempo real con Redis / Vercel KV'
                : syncMode === 'sheets'
                ? 'Sincronizado en línea con Google Sheets'
                : syncMode === 'memory'
                ? 'En línea (memoria temporal en Vercel). Conecta Upstash Redis o Google Sheets para persistencia permanente.'
                : syncMode === 'syncing'
                ? 'Enviando cambios en línea...'
                : 'Modo fallback localStorage (solo este navegador)'
            }
            className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold ${
              syncMode === 'redis' || syncMode === 'sheets'
                ? isDarkKds
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-emerald-50 text-emerald-700'
                : syncMode === 'memory'
                ? isDarkKds
                  ? 'bg-sky-500/15 text-sky-300'
                  : 'bg-sky-50 text-sky-700'
                : isDarkKds
                ? 'bg-amber-500/15 text-amber-300'
                : 'bg-amber-50 text-amber-800'
            }`}
          >
            {syncMode === 'syncing' ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : syncMode === 'redis' || syncMode === 'sheets' || syncMode === 'memory' ? (
              <Wifi className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <HardDrive className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {syncMode === 'syncing'
                ? 'Enviando...'
                : syncMode === 'redis'
                ? 'En Línea (Redis)'
                : syncMode === 'sheets'
                ? 'Google Sheets'
                : syncMode === 'memory'
                ? 'En Línea (Temp)'
                : 'Solo Local'}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            title={`Cerrar sesión de ${role?.usuario || role?.nombre}`}
            className={`h-10 pl-1.5 pr-3 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-[0.96] border ${
              isDarkKds
                ? 'border-white/15 bg-white/5 hover:bg-white/15 text-[#F6F1EA]'
                : 'border-[#E0D6C7] bg-[#FAF7F2] hover:bg-[#EFE6DA] text-[#4A3F35]'
            }`}
          >
            <Avatar
              nombre={role?.usuario || role?.nombre}
              foto={role?.foto}
              rol={role?.id}
              size="sm"
              className="!w-7 !h-7 !text-[10px]"
            />
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 min-h-0 overflow-hidden relative">{children}</main>

      {/* Toast flotante no intrusivo */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 animate-fade-up pointer-events-none">
          <div
            className={`px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold flex items-center gap-2.5 border ${
              toast.type === 'error'
                ? 'bg-[#C53030] text-white border-[#9B2C2C]'
                : toast.type === 'info'
                ? 'bg-[#1F1915] text-[#FAF7F2] border-white/15'
                : 'bg-[#2E7D5B] text-white border-[#24664A]'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
