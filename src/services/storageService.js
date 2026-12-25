/**
 * Servicio híbrido de persistencia para Casa Aura Café:
 * 1. Intenta cargar/guardar en /api/sheets (Google Sheets vía Vercel Serverless Function).
 * 2. Si Google Sheets no está configurado o no responde (ej. dev local sin Vercel CLI),
 *    utiliza localStorage de forma transparente.
 * 3. Sincroniza en tiempo real entre todas las pestañas abiertas mediante BroadcastChannel
 *    y el evento `storage` como respaldo adicional.
 */

const STORAGE_KEY = 'casa_aura_cafe_state_v1';
const CHANNEL_NAME = 'casa_aura_cafe_sync_v1';
const TAB_ID = `tab_${Math.random().toString(36).slice(2, 10)}`;

export function getTabId() {
  return TAB_ID;
}

export function loadFromLocalStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('No se pudo leer localStorage:', err);
    return null;
  }
}

export function saveToLocalStorage(state) {
  try {
    const payload = { ...state, _meta: { updatedAt: new Date().toISOString(), tabId: TAB_ID } };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return payload;
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err);
    return state;
  }
}

export function clearLocalStorage() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // noop
  }
}

export function createSyncChannel(onRemoteState) {
  let channel = null;

  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      const msg = event.data;
      if (msg && msg.type === 'STATE_UPDATE' && msg.tabId !== TAB_ID && msg.payload) {
        onRemoteState(msg.payload);
      }
    };
  }

  const onStorage = (event) => {
    if (event.key === STORAGE_KEY && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed?._meta?.tabId !== TAB_ID) {
          onRemoteState(parsed);
        }
      } catch {
        // noop
      }
    }
  };

  window.addEventListener('storage', onStorage);

  return {
    broadcast(payload) {
      if (channel) {
        try {
          channel.postMessage({ type: 'STATE_UPDATE', tabId: TAB_ID, payload });
        } catch {
          // noop
        }
      }
    },
    destroy() {
      if (channel) {
        channel.close();
      }
      window.removeEventListener('storage', onStorage);
    },
  };
}

export async function fetchRemoteState(since = null) {
  try {
    const query = since ? `?since=${encodeURIComponent(since)}` : '';
    const res = await fetch(`/api/sheets${query}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return { mode: 'localStorage', configured: false, data: null };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // En Vite dev puro sin vercel dev, el rewrite devuelve index.html
      return { mode: 'localStorage', configured: false, data: null };
    }
    return await res.json();
  } catch {
    return { mode: 'localStorage', configured: false, data: null };
  }
}

export async function pushRemoteState(state, updatedAt = new Date().toISOString()) {
  try {
    const res = await fetch('/api/sheets', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: state, updatedAt }),
    });
    if (!res.ok) {
      return { ok: false, mode: 'localStorage' };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, mode: 'localStorage' };
    }
    return await res.json();
  } catch {
    return { ok: false, mode: 'localStorage' };
  }
}
