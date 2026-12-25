import { google } from 'googleapis';

/**
 * Vercel Serverless Function: /api/sheets.js
 * Sincronización en línea multi-dispositivo para Casa Aura Café.
 *
 * Orden de prioridad de almacenamiento:
 * 1. Upstash Redis / Vercel KV (REST) — Si existen KV_REST_API_URL / UPSTASH_REDIS_REST_URL.
 *    Ideal para sincronización en tiempo real (<100ms) entre celulares, tablets, Cocina y Caja.
 * 2. Google Sheets — Si existen GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY y GOOGLE_SHEET_ID.
 * 3. Memoria temporal en servidor (globalThis) — Fallback para pruebas rápidas entre dispositivos
 *    en la misma instancia antes de configurar Sheets o Redis.
 */

const SHEET_STATE_TAB = 'CasaAuraState';
const CHUNK_SIZE = 45000;
const REDIS_KEY = 'casa_aura_cafe_state_v1';

// Almacén en memoria del proceso (solo respaldo temporal mientras no haya DB configurada)
function getMemoryStore() {
  if (!globalThis.__casaAuraMemoryStore) {
    globalThis.__casaAuraMemoryStore = {
      data: null,
      updatedAt: null,
      revision: 0,
    };
  }
  return globalThis.__casaAuraMemoryStore;
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

function isSheetsConfigured() {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY &&
      process.env.GOOGLE_SHEET_ID
  );
}

// ================= CLIENTE REDIS REST (SIN DEPENDENCIAS) =================
async function redisGet(cfg, key) {
  const res = await fetch(`${cfg.url}/get/${encodeURIComponent(key)}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${cfg.token}` },
  });
  if (!res.ok) throw new Error(`Redis GET HTTP ${res.status}`);
  const json = await res.json();
  return json?.result ? JSON.parse(json.result) : null;
}

async function redisSet(cfg, key, valueObj) {
  const payload = JSON.stringify(valueObj);
  const res = await fetch(`${cfg.url}/set/${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'text/plain',
    },
    body: payload,
  });
  if (!res.ok) throw new Error(`Redis SET HTTP ${res.status}`);
}

// ================= CLIENTE GOOGLE SHEETS =================
function createSheetsClient() {
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth });
}

async function ensureSheetExists(sheets, spreadsheetId, title) {
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: 'sheets.properties.title',
  });
  const exists = (meta.data.sheets || []).some((s) => s.properties?.title === title);
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title } } }],
      },
    });
  }
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const since =
    typeof req.query?.since === 'string' && req.query.since.length > 0
      ? req.query.since
      : null;

  const redisCfg = getRedisConfig();
  const sheetsEnabled = isSheetsConfigured();

  // ================= 1. UPSTASH REDIS / VERCEL KV =================
  if (redisCfg) {
    try {
      if (req.method === 'GET') {
        const record = await redisGet(redisCfg, REDIS_KEY);
        if (!record || !record.data) {
          return res.status(200).json({
            ok: true,
            configured: true,
            mode: 'redis',
            data: null,
            updatedAt: null,
          });
        }
        if (since && record.updatedAt === since) {
          return res.status(200).json({
            ok: true,
            configured: true,
            mode: 'redis',
            unchanged: true,
            updatedAt: record.updatedAt,
          });
        }
        return res.status(200).json({
          ok: true,
          configured: true,
          mode: 'redis',
          data: record.data,
          updatedAt: record.updatedAt,
        });
      }

      if (req.method === 'POST' || req.method === 'PUT') {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
        const statePayload = body.data ?? body;
        const updatedAt = body.updatedAt || new Date().toISOString();
        await redisSet(redisCfg, REDIS_KEY, { data: statePayload, updatedAt });
        return res.status(200).json({
          ok: true,
          configured: true,
          mode: 'redis',
          updatedAt,
        });
      }

      return res.status(405).json({ ok: false, error: 'Método no permitido' });
    } catch (error) {
      console.error('[Casa Aura Redis API Error]', error);
      return res.status(500).json({
        ok: false,
        configured: true,
        mode: 'redis-error',
        error: error?.message || 'Error conectando con Redis / Vercel KV',
      });
    }
  }

  // ================= 2. GOOGLE SHEETS =================
  if (sheetsEnabled) {
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;
    try {
      const sheets = createSheetsClient();
      await ensureSheetExists(sheets, spreadsheetId, SHEET_STATE_TAB);

      if (req.method === 'GET') {
        // Primero leemos solo A1 para comprobar versión y ahorrar transferencia
        const head = await sheets.spreadsheets.values.get({
          spreadsheetId,
          range: `${SHEET_STATE_TAB}!A1:A1`,
        });
        const headUpdatedAt = head.data.values?.[0]?.[0] || null;
        if (since && headUpdatedAt && headUpdatedAt === since) {
          return res.status(200).json({
            ok: true,
            configured: true,
            mode: 'sheets',
            unchanged: true,
            updatedAt: headUpdatedAt,
          });
        }

        const response = await sheets.spreadsheets.values.get({
          spreadsheetId,
          range: `${SHEET_STATE_TAB}!A1:B200`,
        });

        const rows = response.data.values || [];
        if (rows.length === 0) {
          return res.status(200).json({
            ok: true,
            configured: true,
            mode: 'sheets',
            data: null,
            updatedAt: null,
          });
        }

        const updatedAt = rows[0]?.[0] || null;
        const chunks = rows
          .filter((row) => row[0] && row[0].startsWith('chunk_'))
          .map((row) => row[1] || '');

        if (chunks.length === 0) {
          return res.status(200).json({
            ok: true,
            configured: true,
            mode: 'sheets',
            data: null,
            updatedAt,
          });
        }

        const parsed = JSON.parse(chunks.join(''));
        return res.status(200).json({
          ok: true,
          configured: true,
          mode: 'sheets',
          data: parsed,
          updatedAt,
        });
      }

      if (req.method === 'POST' || req.method === 'PUT') {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
        const statePayload = body.data ?? body;
        const updatedAt = body.updatedAt || new Date().toISOString();
        const serialized = JSON.stringify(statePayload);

        const values = [[updatedAt, `bytes:${serialized.length}`]];
        for (let i = 0; i < serialized.length; i += CHUNK_SIZE) {
          const idx = Math.floor(i / CHUNK_SIZE);
          values.push([`chunk_${idx}`, serialized.slice(i, i + CHUNK_SIZE)]);
        }

        await sheets.spreadsheets.values.clear({
          spreadsheetId,
          range: `${SHEET_STATE_TAB}!A1:B200`,
        });

        await sheets.spreadsheets.values.update({
          spreadsheetId,
          range: `${SHEET_STATE_TAB}!A1:B${values.length}`,
          valueInputOption: 'RAW',
          requestBody: { values },
        });

        return res.status(200).json({
          ok: true,
          configured: true,
          mode: 'sheets',
          updatedAt,
        });
      }

      return res.status(405).json({ ok: false, error: 'Método no permitido' });
    } catch (error) {
      console.error('[Casa Aura Sheets API Error]', error);
      return res.status(500).json({
        ok: false,
        configured: true,
        mode: 'sheets-error',
        error: error?.message || 'Error conectando con Google Sheets',
      });
    }
  }

  // ================= 3. FALLBACK TEMPORAL EN MEMORIA DEL SERVIDOR =================
  // Permite pruebas rápidas entre celular y laptop sin configurar variables de entorno aún.
  // Para persistencia permanente en producción, conecta Upstash Redis (Vercel Storage) o Google Sheets.
  const store = getMemoryStore();

  if (req.method === 'GET') {
    if (!store.data) {
      return res.status(200).json({
        ok: true,
        configured: true,
        mode: 'memory',
        data: null,
        updatedAt: null,
        warning: 'Memoria temporal en Vercel. Configura Upstash Redis o Google Sheets para persistencia permanente.',
      });
    }
    if (since && store.updatedAt === since) {
      return res.status(200).json({
        ok: true,
        configured: true,
        mode: 'memory',
        unchanged: true,
        updatedAt: store.updatedAt,
      });
    }
    return res.status(200).json({
      ok: true,
      configured: true,
      mode: 'memory',
      data: store.data,
      updatedAt: store.updatedAt,
      warning: 'Memoria temporal en Vercel. Configura Upstash Redis o Google Sheets para persistencia permanente.',
    });
  }

  if (req.method === 'POST' || req.method === 'PUT') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const statePayload = body.data ?? body;
      const updatedAt = body.updatedAt || new Date().toISOString();
      store.data = statePayload;
      store.updatedAt = updatedAt;
      store.revision += 1;
      return res.status(200).json({
        ok: true,
        configured: true,
        mode: 'memory',
        updatedAt,
        revision: store.revision,
      });
    } catch (error) {
      return res.status(400).json({ ok: false, error: error?.message || 'JSON inválido' });
    }
  }

  return res.status(405).json({ ok: false, error: 'Método no permitido' });
}
