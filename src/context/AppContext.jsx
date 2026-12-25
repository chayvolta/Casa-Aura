import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { buildInitialState, PIN_TO_ROLE, ROLES, INITIAL_USERS } from '../data/seedData';
import {
  loadFromLocalStorage,
  saveToLocalStorage,
  createSyncChannel,
  fetchRemoteState,
  pushRemoteState,
} from '../services/storageService';
import { imprimirTicket, DEFAULT_PRINTER_CONFIG } from '../services/printService';

const AppContext = createContext(null);

export function calcularTotalLinea(item) {
  const modsTotal = (item.modificadores || []).reduce(
    (sum, m) => sum + Number(m.precio || 0),
    0
  );
  return (Number(item.precioBase || 0) + modsTotal) * Number(item.cantidad || 1);
}

export function calcularTotalComanda(items = []) {
  return items.reduce((sum, item) => sum + calcularTotalLinea(item), 0);
}

export function formatMoney(value) {
  const num = Number(value || 0);
  return num.toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function AppProvider({ children }) {
  const [state, setState] = useState(() => {
    const saved = loadFromLocalStorage();
    if (saved && Array.isArray(saved.menu) && Array.isArray(saved.mesas)) {
      const defaults = buildInitialState();
      return {
        ...defaults,
        ...saved,
        usuarios: Array.isArray(saved.usuarios) && saved.usuarios.length > 0 ? saved.usuarios : INITIAL_USERS,
        metrics: { ...defaults.metrics, ...(saved.metrics || {}) },
      };
    }
    return buildInitialState();
  });

  const [role, setRole] = useState(null);
  const [activeTab, setActiveTab] = useState(null);
  const [selectedMesaId, setSelectedMesaId] = useState(null);
  const [syncMode, setSyncMode] = useState('localStorage'); // 'localStorage' | 'sheets' | 'syncing'
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [toast, setToast] = useState(null);

  const syncChannelRef = useRef(null);
  const pushTimeoutRef = useRef(null);
  const remoteEnabledRef = useRef(false);
  const lastServerUpdatedAtRef = useRef(null);
  const pendingPushRef = useRef(false);
  const backendModeRef = useRef('localStorage'); // 'redis' | 'sheets' | 'memory' | 'localStorage'
  const toastTimerRef = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const notify = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // Persistencia + broadcast a otras pestañas + push inmediato a /api/sheets (Redis/Sheets/Memory)
  const persistState = useCallback((nextState) => {
    const nowIso = new Date().toISOString();
    const saved = saveToLocalStorage(nextState);
    if (syncChannelRef.current) {
      syncChannelRef.current.broadcast(saved);
    }

    if (remoteEnabledRef.current) {
      pendingPushRef.current = true;
      lastServerUpdatedAtRef.current = nowIso;
      setSyncMode('syncing');
      if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current);
      pushTimeoutRef.current = setTimeout(async () => {
        const res = await pushRemoteState(nextState, nowIso);
        if (res?.ok && res?.mode && res.mode !== 'localStorage') {
          backendModeRef.current = res.mode;
          lastServerUpdatedAtRef.current = res.updatedAt || nowIso;
          setSyncMode(res.mode);
          setLastSyncedAt(res.updatedAt || nowIso);
        } else {
          setSyncMode(backendModeRef.current || 'localStorage');
        }
        pendingPushRef.current = false;
      }, 180);
    }
  }, []);

  const updateState = useCallback(
    (updater) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        persistState(next);
        return next;
      });
    },
    [persistState]
  );

  // Carga inicial desde /api/sheets + polling en vivo multi-dispositivo (celular <-> laptop)
  useEffect(() => {
    let mounted = true;
    let pollTimer = null;

    syncChannelRef.current = createSyncChannel((remotePayload) => {
      if (!mounted || !remotePayload) return;
      setState((prev) => ({
        ...prev,
        ...remotePayload,
      }));
      setLastSyncedAt(remotePayload?._meta?.updatedAt || new Date().toISOString());
    });

    const applyRemoteIfNewer = (res) => {
      if (!mounted || !res) return;
      if (res.configured && res.mode && res.mode !== 'localStorage') {
        remoteEnabledRef.current = true;
        backendModeRef.current = res.mode;

        if (pendingPushRef.current) return;

        setSyncMode(res.mode);

        if (res.unchanged) return;

        if (res.data && Array.isArray(res.data.menu)) {
          if (res.updatedAt && res.updatedAt === lastServerUpdatedAtRef.current) {
            return;
          }
          lastServerUpdatedAtRef.current = res.updatedAt || null;
          setState((prev) => ({
            ...prev,
            ...res.data,
            usuarios:
              Array.isArray(res.data.usuarios) && res.data.usuarios.length > 0
                ? res.data.usuarios
                : prev.usuarios || INITIAL_USERS,
          }));
          saveToLocalStorage(res.data);
          setLastSyncedAt(res.updatedAt || new Date().toISOString());
        } else if (!res.data && !pendingPushRef.current) {
          // Primer dispositivo en conectarse cuando el servidor está vacío: sembramos estado inicial
          const seedTs = new Date().toISOString();
          lastServerUpdatedAtRef.current = seedTs;
          pushRemoteState(stateRef.current, seedTs);
        }
      } else {
        remoteEnabledRef.current = false;
        backendModeRef.current = 'localStorage';
        setSyncMode('localStorage');
      }
    };

    const pollOnce = async () => {
      if (!mounted) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (pendingPushRef.current) return;
      const res = await fetchRemoteState(lastServerUpdatedAtRef.current);
      applyRemoteIfNewer(res);
    };

    const scheduleNextPoll = () => {
      if (!mounted) return;
      const interval =
        backendModeRef.current === 'sheets'
          ? 3500
          : remoteEnabledRef.current
          ? 2000
          : 6000;
      pollTimer = setTimeout(async () => {
        await pollOnce();
        scheduleNextPoll();
      }, interval);
    };

    // Primer sync inmediato + arranque del loop
    (async () => {
      await pollOnce();
      scheduleNextPoll();
    })();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        pollOnce();
      }
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);

    return () => {
      mounted = false;
      if (pollTimer) clearTimeout(pollTimer);
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
      if (syncChannelRef.current) syncChannelRef.current.destroy();
      if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Autenticación estricta con PIN individual de 4 dígitos (perfiles personalizados)
  const loginWithPin = useCallback((pin) => {
    const usuarios = stateRef.current?.usuarios || INITIAL_USERS;
    const matchedUser = usuarios.find((u) => u.pin === pin && u.activo !== false);

    if (matchedUser && ROLES[matchedUser.rol]) {
      const baseRole = ROLES[matchedUser.rol];
      const sessionRole = {
        ...baseRole,
        usuarioId: matchedUser.id,
        usuario: matchedUser.nombre,
        turno: matchedUser.turno || 'ambos',
        pin: matchedUser.pin,
        foto: matchedUser.foto || '',
      };
      setRole(sessionRole);
      setActiveTab(baseRole.defaultTab);
      setSelectedMesaId(null);
      return { ok: true, role: sessionRole };
    }

    // Si existe un usuario con ese PIN pero está pausado/inactivo
    const pausedUser = usuarios.find((u) => u.pin === pin && u.activo === false);
    if (pausedUser) {
      return { ok: false, error: `Usuario "${pausedUser.nombre}" está desactivado.` };
    }

    // Fallback de compatibilidad si no hubiera usuarios cargados
    const fallback = !usuarios.length ? PIN_TO_ROLE[pin] : null;
    if (fallback) {
      setRole(fallback);
      setActiveTab(fallback.defaultTab);
      setSelectedMesaId(null);
      return { ok: true, role: fallback };
    }

    return { ok: false, error: 'PIN inválido. Verifica tu código de 4 dígitos.' };
  }, []);

  const logout = useCallback(() => {
    setRole(null);
    setActiveTab(null);
    setSelectedMesaId(null);
  }, []);

  const navigateTo = useCallback(
    (tab) => {
      if (!role || !role.permisos.includes(tab)) return;
      setActiveTab(tab);
    },
    [role]
  );

  // ================= ACCIONES DE MESAS Y PEDIDOS =================
  const openMesaTerminal = useCallback(
    (mesaId) => {
      setSelectedMesaId(mesaId);
      setActiveTab('pedidos');
    },
    []
  );

  const setHorarioActivo = useCallback(
    (horario) => {
      updateState((prev) => ({ ...prev, horarioActivo: horario }));
    },
    [updateState]
  );

  const marcarMesaLimpia = useCallback(
    (mesaId) => {
      updateState((prev) => ({
        ...prev,
        mesas: prev.mesas.map((m) =>
          m.id === mesaId
            ? { ...m, estado: 'LIBRE', mesero: '', abiertaEn: null, items: [] }
            : m
        ),
      }));
      notify('Mesa marcada como limpia y disponible.');
    },
    [updateState, notify]
  );

  const marcarMesaPorCobrar = useCallback(
    (mesaId) => {
      updateState((prev) => ({
        ...prev,
        mesas: prev.mesas.map((m) =>
          m.id === mesaId ? { ...m, estado: 'POR_COBRAR' } : m
        ),
      }));
      notify('Cuenta solicitada. Mesa enviada a Caja.', 'info');
    },
    [updateState, notify]
  );

  const addItemToMesa = useCallback(
    (mesaId, producto) => {
      const lineId = `ln_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      updateState((prev) => ({
        ...prev,
        mesas: prev.mesas.map((m) => {
          if (m.id !== mesaId) return m;
          const nextEstado = m.estado === 'LIBRE' ? 'OCUPADA' : m.estado;
          const newItem = {
            lineId,
            productoId: producto.id,
            nombre: producto.nombre,
            precioBase: Number(producto.precio),
            cantidad: 1,
            area: producto.area,
            categoria: producto.categoria,
            modificadores: [],
            enviado: false,
          };
          return {
            ...m,
            estado: nextEstado,
            mesero: m.mesero || role?.usuario || role?.nombre || 'Mesero',
            abiertaEn: m.abiertaEn || new Date().toISOString(),
            items: [...m.items, newItem],
          };
        }),
      }));
      return lineId;
    },
    [updateState, role]
  );

  const updateItemCantidad = useCallback(
    (mesaId, lineId, delta) => {
      updateState((prev) => ({
        ...prev,
        mesas: prev.mesas.map((m) => {
          if (m.id !== mesaId) return m;
          const items = m.items
            .map((it) => {
              if (it.lineId !== lineId || it.enviado) return it;
              return { ...it, cantidad: it.cantidad + delta };
            })
            .filter((it) => it.cantidad > 0);
          return { ...m, items };
        }),
      }));
    },
    [updateState]
  );

  const removeUnsentItem = useCallback(
    (mesaId, lineId) => {
      updateState((prev) => ({
        ...prev,
        mesas: prev.mesas.map((m) => {
          if (m.id !== mesaId) return m;
          const items = m.items.filter((it) => !(it.lineId === lineId && !it.enviado));
          return {
            ...m,
            items,
            estado: items.length === 0 ? 'LIBRE' : m.estado,
            abiertaEn: items.length === 0 ? null : m.abiertaEn,
          };
        }),
      }));
    },
    [updateState]
  );

  const toggleModifierOnItem = useCallback(
    (mesaId, lineId, modifier) => {
      updateState((prev) => ({
        ...prev,
        mesas: prev.mesas.map((m) => {
          if (m.id !== mesaId) return m;
          return {
            ...m,
            items: m.items.map((it) => {
              if (it.lineId !== lineId) return it;
              const exists = (it.modificadores || []).some((mod) => mod.id === modifier.id);
              const nextMods = exists
                ? it.modificadores.filter((mod) => mod.id !== modifier.id)
                : [
                    ...(it.modificadores || []),
                    { id: modifier.id, nombre: modifier.nombre, precio: Number(modifier.precio) },
                  ];
              return { ...it, modificadores: nextMods };
            }),
          };
        }),
      }));
    },
    [updateState]
  );

  // Enrutamiento inteligente: solo envía ítems nuevos y separa por COCINA / BARRA
  const enviarOrden = useCallback(
    (mesaId) => {
      const current = stateRef.current;
      const mesa = current.mesas.find((m) => m.id === mesaId);
      if (!mesa) return { ok: false };

      const nuevos = mesa.items.filter((it) => !it.enviado);
      if (nuevos.length === 0) {
        notify('No hay productos nuevos por enviar.', 'info');
        return { ok: false };
      }

      const cocinaItems = nuevos.filter((it) => it.area === 'COCINA');
      const barraItems = nuevos.filter((it) => it.area === 'BARRA');

      let counter = current.ticketCounter || 105;
      const nowIso = new Date().toISOString();
      const newTickets = [];

      if (cocinaItems.length > 0) {
        const tkCocina = {
          id: `TK-${counter++}`,
          area: 'COCINA',
          mesaId: mesa.id,
          mesaNombre: mesa.nombre,
          mesero: mesa.mesero || role?.usuario || role?.nombre || 'Mesero',
          estado: 'PENDIENTE',
          timestamp: nowIso,
          items: cocinaItems.map((it) => ({
            lineId: it.lineId,
            nombre: it.nombre,
            cantidad: it.cantidad,
            modificadores: it.modificadores || [],
          })),
        };
        newTickets.push(tkCocina);
        imprimirTicket('COCINA', tkCocina, current.configImpresoras || DEFAULT_PRINTER_CONFIG);
      }

      if (barraItems.length > 0) {
        const tkBarra = {
          id: `TK-${counter++}`,
          area: 'BARRA',
          mesaId: mesa.id,
          mesaNombre: mesa.nombre,
          mesero: mesa.mesero || role?.usuario || role?.nombre || 'Mesero',
          estado: 'PENDIENTE',
          timestamp: nowIso,
          items: barraItems.map((it) => ({
            lineId: it.lineId,
            nombre: it.nombre,
            cantidad: it.cantidad,
            modificadores: it.modificadores || [],
          })),
        };
        newTickets.push(tkBarra);
        imprimirTicket('BARRA', tkBarra, current.configImpresoras || DEFAULT_PRINTER_CONFIG);
      }

      const sentIds = new Set(nuevos.map((it) => it.lineId));

      updateState((prev) => ({
        ...prev,
        ticketCounter: counter,
        kdsTickets: [...prev.kdsTickets, ...newTickets],
        mesas: prev.mesas.map((m) =>
          m.id === mesaId
            ? {
                ...m,
                estado: 'OCUPADA',
                abiertaEn: m.abiertaEn || nowIso,
                items: m.items.map((it) =>
                  sentIds.has(it.lineId) ? { ...it, enviado: true } : it
                ),
              }
            : m
        ),
      }));

      const parts = [];
      if (cocinaItems.length > 0) parts.push(`${cocinaItems.length} a Cocina`);
      if (barraItems.length > 0) parts.push(`${barraItems.length} a Barra`);
      notify(
        parts.length > 0
          ? `Orden enviada: ${parts.join(' · ')}.`
          : `Orden registrada (${nuevos.length} ítem${nuevos.length > 1 ? 's' : ''}).`
      );
      return { ok: true, sentCocina: cocinaItems.length, sentBarra: barraItems.length };
    },
    [updateState, role, notify]
  );

  // ================= ACCIONES KDS =================
  const avanzarTicketKds = useCallback(
    (ticketId, nextEstado) => {
      updateState((prev) => ({
        ...prev,
        kdsTickets: prev.kdsTickets.map((tk) =>
          tk.id === ticketId
            ? {
                ...tk,
                estado: nextEstado,
                actualizadoEn: new Date().toISOString(),
              }
            : tk
        ),
      }));
    },
    [updateState]
  );

  const archivarTicketKds = useCallback(
    (ticketId) => {
      updateState((prev) => ({
        ...prev,
        kdsTickets: prev.kdsTickets.filter((tk) => tk.id !== ticketId),
      }));
    },
    [updateState]
  );

  // ================= ACCIONES DE CAJA =================
  const confirmarPago = useCallback(
    (mesaId, { metodo, montoRecibido, cambio, ajusteDiferencia = 0 }) => {
      const current = stateRef.current;
      const mesa = current.mesas.find((m) => m.id === mesaId);
      if (!mesa) return null;

      const total = calcularTotalComanda(mesa.items);
      const folio = `V-${Date.now().toString().slice(-5)}`;
      const nowIso = new Date().toISOString();
      const venta = {
        id: folio,
        mesaId: mesa.id,
        mesaNombre: mesa.nombre,
        mesero: mesa.mesero || 'Staff',
        metodo,
        total,
        montoRecibido: metodo === 'EFECTIVO' ? Number(montoRecibido || total) : total,
        cambio: metodo === 'EFECTIVO' ? Math.max(0, Number(cambio || 0)) : 0,
        timestamp: nowIso,
        items: mesa.items,
      };

      const printerCfg = current.configImpresoras || DEFAULT_PRINTER_CONFIG;
      if (printerCfg.autoImprimirTicketCobro !== false) {
        imprimirTicket(
          'CAJA',
          {
            id: folio,
            mesaId: mesa.id,
            mesaNombre: mesa.nombre,
            mesero: mesa.mesero,
            items: mesa.items,
            total,
            metodo,
            montoRecibido: venta.montoRecibido,
            cambio: venta.cambio,
            timestamp: nowIso,
          },
          printerCfg
        );
      }

      updateState((prev) => ({
        ...prev,
        ventas: [venta, ...(prev.ventas || [])],
        metrics: {
          ...prev.metrics,
          diferenciaCaja: Number(prev.metrics.diferenciaCaja || 0) + Number(ajusteDiferencia || 0),
        },
        mesas: prev.mesas.map((m) =>
          m.id === mesaId
            ? { ...m, estado: 'SUCIA', mesero: '', abiertaEn: null, items: [] }
            : m
        ),
      }));

      notify(`Pago registrado (${metodo}) · Mesa marcada como sucia.`);
      return { folio, venta };
    },
    [updateState, notify]
  );

  const setFondoInicialCaja = useCallback(
    (monto) => {
      updateState((prev) => ({
        ...prev,
        fondoInicialCaja: Math.max(0, Number(monto || 0)),
      }));
      notify('Fondo inicial de caja actualizado.');
    },
    [updateState, notify]
  );

  const registrarMovimientoCaja = useCallback(
    ({ tipo, concepto, monto, categoria }) => {
      const val = Number(monto || 0);
      if (!concepto?.trim() || val <= 0) return;
      const mov = {
        id: `MOV-${Date.now().toString().slice(-5)}`,
        tipo, // 'ENTRADA' | 'SALIDA'
        concepto: concepto.trim(),
        categoria: categoria || (tipo === 'SALIDA' ? 'Insumo / Gasto' : 'Fondo / Cambio'),
        monto: val,
        usuario: role?.usuario || role?.nombre || 'Caja',
        timestamp: new Date().toISOString(),
      };
      updateState((prev) => ({
        ...prev,
        movimientosCaja: [mov, ...(prev.movimientosCaja || [])],
      }));
      notify(
        `${tipo === 'ENTRADA' ? 'Entrada' : 'Salida / gasto'} de ${formatMoney(val)} registrada.`
      );
    },
    [updateState, role, notify]
  );

  const eliminarMovimientoCaja = useCallback(
    (id) => {
      updateState((prev) => ({
        ...prev,
        movimientosCaja: (prev.movimientosCaja || []).filter((m) => m.id !== id),
      }));
      notify('Movimiento eliminado.', 'info');
    },
    [updateState, notify]
  );

  const registrarCorteCaja = useCallback(
    ({ fondoInicial, ventasEfectivo, ventasTarjeta, entradas, salidas, esperado, contado, diferencia, totalVentas }) => {
      const corte = {
        id: `CORTE-${Date.now().toString().slice(-5)}`,
        tipo: 'CORTE',
        responsable: role?.usuario || role?.nombre || 'Caja',
        fondoInicial,
        ventasEfectivo,
        ventasTarjeta,
        entradas,
        salidas,
        esperado,
        contado,
        diferencia,
        totalVentas,
        timestamp: new Date().toISOString(),
      };

      updateState((prev) => ({
        ...prev,
        cortesCaja: [corte, ...(prev.cortesCaja || [])],
        metrics: {
          ...prev.metrics,
          diferenciaCaja: diferencia,
        },
      }));

      notify(
        diferencia === 0
          ? 'Corte registrado · Caja cuadrada.'
          : `Corte registrado · Diferencia: ${diferencia > 0 ? '+' : ''}${formatMoney(diferencia)}.`,
        diferencia < 0 ? 'error' : 'success'
      );
      return corte;
    },
    [updateState, role, notify]
  );

  const updateConfigImpresoras = useCallback(
    (patch) => {
      updateState((prev) => ({
        ...prev,
        configImpresoras: {
          ...(prev.configImpresoras || DEFAULT_PRINTER_CONFIG),
          ...patch,
        },
      }));
      notify('Configuración de impresoras guardada.');
    },
    [updateState, notify]
  );

  // ================= ACCIONES DE DASHBOARD / MERMA =================
  const registrarMerma = useCallback(
    (monto) => {
      const num = Number(monto || 0);
      if (num <= 0) return;
      updateState((prev) => ({
        ...prev,
        metrics: {
          ...prev.metrics,
          mermaPesos: Number(prev.metrics.mermaPesos || 0) + num,
        },
      }));
      notify(`Merma de ${formatMoney(num)} registrada.`);
    },
    [updateState, notify]
  );

  const ajustarDiferenciaCaja = useCallback(
    (monto) => {
      updateState((prev) => ({
        ...prev,
        metrics: {
          ...prev.metrics,
          diferenciaCaja: Number(monto || 0),
        },
      }));
      notify('Diferencia de caja actualizada.');
    },
    [updateState, notify]
  );

  // ================= ACCIONES DE INVENTARIO =================
  const ajustarStock = useCallback(
    (id, delta) => {
      updateState((prev) => ({
        ...prev,
        inventario: prev.inventario.map((item) => {
          if (item.id !== id) return item;
          const next = Math.max(0, Math.round((Number(item.stock) + delta) * 10) / 10);
          return { ...item, stock: next };
        }),
      }));
    },
    [updateState]
  );

  const agregarInsumo = useCallback(
    (insumo) => {
      const nuevo = {
        id: `inv_${Date.now()}`,
        insumo: insumo.insumo.trim(),
        stock: Number(insumo.stock || 0),
        unidad: insumo.unidad || 'un',
        minimo: Number(insumo.minimo || 1),
        costoUnitario: Number(insumo.costoUnitario || 0),
      };
      updateState((prev) => ({
        ...prev,
        inventario: [...prev.inventario, nuevo],
      }));
      notify(`Insumo "${nuevo.insumo}" agregado al inventario.`);
    },
    [updateState, notify]
  );

  const eliminarInsumo = useCallback(
    (id) => {
      updateState((prev) => ({
        ...prev,
        inventario: prev.inventario.filter((item) => item.id !== id),
      }));
      notify('Insumo eliminado.', 'info');
    },
    [updateState, notify]
  );

  // ================= ACCIONES DE MENÚ Y PRECIOS (MASTER) =================
  const updateProducto = useCallback(
    (id, patch) => {
      updateState((prev) => ({
        ...prev,
        menu: prev.menu.map((prod) => (prod.id === id ? { ...prod, ...patch } : prod)),
      }));
    },
    [updateState]
  );

  const addProducto = useCallback(
    (producto) => {
      const nuevo = {
        id: `prod_${Date.now()}`,
        nombre: producto.nombre.trim(),
        precio: Number(producto.precio),
        categoria: producto.categoria.trim(),
        horario: producto.horario || 'ambos',
        area: producto.area || 'COCINA',
        color: producto.color || 'amber',
        activo: true,
        costoEstimado: Number(producto.costoEstimado ?? Math.round(Number(producto.precio) * 0.34)),
      };
      updateState((prev) => ({
        ...prev,
        menu: [nuevo, ...prev.menu],
      }));
      notify(`"${nuevo.nombre}" agregado al menú.`);
    },
    [updateState, notify]
  );

  const deleteProducto = useCallback(
    (id) => {
      updateState((prev) => ({
        ...prev,
        menu: prev.menu.filter((p) => p.id !== id),
      }));
      notify('Producto eliminado del catálogo.', 'info');
    },
    [updateState, notify]
  );

  const updateModificador = useCallback(
    (id, patch) => {
      updateState((prev) => ({
        ...prev,
        modificadores: prev.modificadores.map((m) =>
          m.id === id ? { ...m, ...patch } : m
        ),
      }));
    },
    [updateState]
  );

  const addModificador = useCallback(
    (mod) => {
      const nuevo = {
        id: `mod_${Date.now()}`,
        nombre: mod.nombre.trim(),
        precio: Number(mod.precio || 0),
        tipo: mod.tipo || 'AMBOS',
        activo: true,
      };
      updateState((prev) => ({
        ...prev,
        modificadores: [...prev.modificadores, nuevo],
      }));
      notify(`Modificador "${nuevo.nombre}" creado.`);
    },
    [updateState, notify]
  );

  const deleteModificador = useCallback(
    (id) => {
      updateState((prev) => ({
        ...prev,
        modificadores: prev.modificadores.filter((m) => m.id !== id),
      }));
      notify('Modificador eliminado.', 'info');
    },
    [updateState, notify]
  );

  // ================= ACCIONES DE EQUIPO / USUARIOS Y PINS (MASTER) =================
  const addUsuario = useCallback(
    ({ nombre, rol, turno, pin, foto = '' }) => {
      const cleanName = String(nombre || '').trim();
      const cleanPin = String(pin || '').replace(/\D/g, '').slice(0, 4);
      if (!cleanName) return { ok: false, error: 'Escribe el nombre del colaborador.' };
      if (cleanPin.length !== 4) return { ok: false, error: 'El PIN debe tener exactamente 4 dígitos.' };

      const exists = (stateRef.current.usuarios || []).some((u) => u.pin === cleanPin);
      if (exists) return { ok: false, error: `El PIN ${cleanPin} ya está asignado a otra persona.` };

      const nuevo = {
        id: `u_${Date.now()}`,
        nombre: cleanName,
        rol: ROLES[rol] ? rol : 'MESERO',
        turno: turno || 'mañana',
        pin: cleanPin,
        foto: foto || '',
        activo: true,
      };
      updateState((prev) => ({
        ...prev,
        usuarios: [...(prev.usuarios || INITIAL_USERS), nuevo],
      }));
      notify(`Perfil "${nuevo.nombre}" creado con PIN ${nuevo.pin}.`);
      return { ok: true, usuario: nuevo };
    },
    [updateState, notify]
  );

  const updateUsuario = useCallback(
    (id, patch) => {
      const list = stateRef.current.usuarios || INITIAL_USERS;
      if (patch.pin !== undefined) {
        const cleanPin = String(patch.pin).replace(/\D/g, '').slice(0, 4);
        if (cleanPin.length !== 4) {
          notify('El PIN debe tener exactamente 4 dígitos.', 'error');
          return { ok: false, error: 'El PIN debe tener 4 dígitos.' };
        }
        const conflict = list.find((u) => u.id !== id && u.pin === cleanPin);
        if (conflict) {
          notify(`El PIN ${cleanPin} ya pertenece a ${conflict.nombre}.`, 'error');
          return { ok: false, error: `PIN duplicado con ${conflict.nombre}.` };
        }
        patch = { ...patch, pin: cleanPin };
      }

      // Evitar desactivar el último MASTER activo
      if (patch.activo === false) {
        const target = list.find((u) => u.id === id);
        if (target?.rol === 'MASTER') {
          const activeMasters = list.filter((u) => u.rol === 'MASTER' && u.activo !== false);
          if (activeMasters.length <= 1) {
            notify('No puedes desactivar el único Administrador Master activo.', 'error');
            return { ok: false };
          }
        }
      }

      updateState((prev) => ({
        ...prev,
        usuarios: (prev.usuarios || INITIAL_USERS).map((u) =>
          u.id === id ? { ...u, ...patch } : u
        ),
      }));
      return { ok: true };
    },
    [updateState, notify]
  );

  const deleteUsuario = useCallback(
    (id) => {
      const list = stateRef.current.usuarios || INITIAL_USERS;
      const target = list.find((u) => u.id === id);
      if (target?.rol === 'MASTER') {
        const activeMasters = list.filter((u) => u.rol === 'MASTER' && u.activo !== false);
        if (activeMasters.length <= 1) {
          notify('No puedes eliminar el único Administrador Master activo.', 'error');
          return { ok: false };
        }
      }
      updateState((prev) => ({
        ...prev,
        usuarios: (prev.usuarios || INITIAL_USERS).filter((u) => u.id !== id),
      }));
      notify('Perfil eliminado.', 'info');
      return { ok: true };
    },
    [updateState, notify]
  );

  const resetDemoData = useCallback(() => {
    const fresh = buildInitialState();
    updateState(fresh);
    notify('Datos de demostración restablecidos.', 'info');
  }, [updateState, notify]);

  const value = {
    state,
    role,
    activeTab,
    selectedMesaId,
    setSelectedMesaId,
    syncMode,
    lastSyncedAt,
    toast,
    notify,
    loginWithPin,
    logout,
    navigateTo,
    openMesaTerminal,
    setHorarioActivo,
    marcarMesaLimpia,
    marcarMesaPorCobrar,
    addItemToMesa,
    updateItemCantidad,
    removeUnsentItem,
    toggleModifierOnItem,
    enviarOrden,
    avanzarTicketKds,
    archivarTicketKds,
    confirmarPago,
    setFondoInicialCaja,
    registrarMovimientoCaja,
    eliminarMovimientoCaja,
    registrarCorteCaja,
    updateConfigImpresoras,
    registrarMerma,
    ajustarDiferenciaCaja,
    ajustarStock,
    agregarInsumo,
    eliminarInsumo,
    updateProducto,
    addProducto,
    deleteProducto,
    updateModificador,
    addModificador,
    deleteModificador,
    addUsuario,
    updateUsuario,
    deleteUsuario,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
