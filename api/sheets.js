import { google } from 'googleapis';

/**
 * Vercel Serverless Function: /api/sheets.js
 * Persistencia en Google Sheets para Casa Aura Café.
 *
 * Variables de entorno requeridas en Vercel:
 * - GOOGLE_SERVICE_ACCOUNT_EMAIL
 * - GOOGLE_PRIVATE_KEY
 * - GOOGLE_SHEET_ID
 *
 * Si no están configuradas, responde con { configured: false, mode: 'localStorage' }
 * para que el frontend utilice automáticamente su modo fallback localStorage + BroadcastChannel.
 */

const SHEET_STATE_TAB = 'CasaAuraState';
const CHUNK_SIZE = 45000; // Límite seguro por celda en Google Sheets (máx 50,000 caracteres)

function isConfigured() {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY &&
      process.env.GOOGLE_SHEET_ID
  );
}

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
  const exists = (meta.data.sheets || []).some(
    (s) => s.properties?.title === title
  );
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            addSheet: {
              properties: { title },
            },
          },
        ],
      },
    });
  }
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Fallback limpio cuando no hay credenciales de Google Sheets configuradas
  if (!isConfigured()) {
    return res.status(200).json({
      ok: true,
      configured: false,
      mode: 'localStorage',
      message:
        'Variables de Google Sheets no configuradas. Operando en modo fallback localStorage.',
      data: null,
    });
  }

  const spreadsheetId = process.env.GOOGLE_SHEET_ID;

  try {
    const sheets = createSheetsClient();
    await ensureSheetExists(sheets, spreadsheetId, SHEET_STATE_TAB);

    if (req.method === 'GET') {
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

      // Row 0 puede contener metadata [updatedAt], rows siguientes son chunks JSON en columna B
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

      const rawJson = chunks.join('');
      const parsed = JSON.parse(rawJson);

      return res.status(200).json({
        ok: true,
        configured: true,
        mode: 'sheets',
        data: parsed,
        updatedAt,
      });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      const body =
        typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const statePayload = body.data ?? body;
      const updatedAt = new Date().toISOString();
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
