import React, { useState, useEffect, useCallback } from 'react';
import {
  Printer,
  Wifi,
  WifiOff,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Monitor,
  Server,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_PRINTER_CONFIG,
  checkPrintBridgeHealth,
  sendTestPrint,
} from '../services/printService';

const STATION_KEYS = ['CAJA', 'COCINA', 'BARRA'];

export default function PrinterSettingsPanel() {
  const { state, updateConfigImpresoras, notify } = useApp();
  const cfg = state.configImpresoras || DEFAULT_PRINTER_CONFIG;

  const [bridgeStatus, setBridgeStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [testingKey, setTestingKey] = useState(null);
  const [draftUrl, setDraftUrl] = useState(cfg.bridgeUrl || DEFAULT_PRINTER_CONFIG.bridgeUrl);

  const checkBridge = useCallback(async () => {
    setBridgeStatus('checking');
    const res = await checkPrintBridgeHealth(cfg.bridgeUrl);
    setBridgeStatus(res.online ? 'online' : 'offline');
  }, [cfg.bridgeUrl]);

  useEffect(() => {
    checkBridge();
  }, [checkBridge]);

  const updateStation = (key, patch) => {
    updateConfigImpresoras({
      estaciones: {
        ...cfg.estaciones,
        [key]: {
          ...cfg.estaciones[key],
          ...patch,
        },
      },
    });
  };

  const handleTest = async (key) => {
    setTestingKey(key);
    const res = await sendTestPrint(key, cfg);
    setTestingKey(null);
    if (res.ok) {
      notify(
        res.via === 'BRIDGE'
          ? `Ticket de prueba enviado a ${key} vía ESC/POS LAN.`
          : `Vista de impresión 80mm abierta para ${key}.`
      );
    } else {
      notify(res.error || 'No se pudo imprimir la prueba.', 'error');
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto aura-scroll space-y-4 pb-4">
      {/* Estado general + Modo de impresión */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[#E5DCCF] shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#1F1915] flex items-center gap-2">
                <Server className="w-4 h-4 text-[#B86B3B]" />
                Estado del Puente Térmico LAN
              </h2>
              <p className="text-xs text-[#76685A] mt-0.5">
                Para imprimir directo por red TCP 9100 en EC Line EC-PM-80250 / 3nStar RPT006W.
              </p>
            </div>
            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                bridgeStatus === 'online'
                  ? 'bg-[#2E7D5B]/15 text-[#2E7D5B]'
                  : bridgeStatus === 'checking'
                  ? 'bg-[#EFE7DC] text-[#6E6052]'
                  : 'bg-[#FDF0F0] text-[#C53030]'
              }`}
            >
              {bridgeStatus === 'online' ? (
                <Wifi className="w-3.5 h-3.5" />
              ) : bridgeStatus === 'checking' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" />
              )}
              {bridgeStatus === 'online'
                ? 'En línea'
                : bridgeStatus === 'checking'
                ? 'Verificando...'
                : 'Desconectado'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="http://localhost:9101"
              className="flex-1 h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-mono font-bold outline-none focus:border-[#B86B3B]"
            />
            <button
              type="button"
              onClick={() => updateConfigImpresoras({ bridgeUrl: draftUrl.trim() })}
              className="h-10 px-3 rounded-xl bg-[#1F1915] text-white text-xs font-bold"
            >
              Guardar URL
            </button>
            <button
              type="button"
              onClick={checkBridge}
              className="h-10 w-10 rounded-xl bg-[#EFE7DC] hover:bg-[#E2D6C5] flex items-center justify-center text-[#4A3F35]"
              title="Reverificar conexión"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D5] text-[11px] text-[#5E5042]">
            Comando en la PC de Caja:{' '}
            <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-[#E0D6C7]">
              node print-bridge/server.js
            </code>
          </div>
        </div>

        {/* Selector de modo */}
        <div className="p-4 rounded-2xl bg-white border border-[#E5DCCF] shadow-sm space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#1F1915] flex items-center gap-2">
            <Monitor className="w-4 h-4 text-[#2B5B84]" />
            Modo de Impresión de Cuenta Física
          </h2>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'AUTO', label: 'Automático', desc: 'LAN o 80mm web' },
              { id: 'BRIDGE', label: 'Solo LAN', desc: 'ESC/POS directo' },
              { id: 'BROWSER', label: 'Navegador', desc: 'Ticket 80mm' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateConfigImpresoras({ modo: opt.id })}
                className={`p-2.5 rounded-xl border-2 text-left transition-all ${
                  cfg.modo === opt.id
                    ? 'bg-[#1F1915] border-[#1F1915] text-white'
                    : 'bg-[#FAF7F2] border-[#E2D8CA] text-[#4F4338] hover:bg-[#EFE7DC]'
                }`}
              >
                <div className="text-xs font-extrabold">{opt.label}</div>
                <div className="text-[10px] opacity-75">{opt.desc}</div>
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
            <span className="text-xs font-bold text-[#4A3F35]">
              Imprimir automáticamente ticket de cliente al confirmar pago
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={cfg.autoImprimirTicketCobro !== false}
              onClick={() =>
                updateConfigImpresoras({
                  autoImprimirTicketCobro: !(cfg.autoImprimirTicketCobro !== false),
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                cfg.autoImprimirTicketCobro !== false ? 'bg-[#2E7D5B]' : 'bg-[#C8BEB1]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  cfg.autoImprimirTicketCobro !== false ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </label>

          {bridgeStatus === 'offline' && cfg.modo === 'AUTO' && (
            <div className="flex items-start gap-2 text-[11px] font-semibold text-[#B46519] bg-[#FEF6E8] border border-[#D9822B]/30 rounded-xl p-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Puente LAN desconectado: las cuentas de Caja se abrirán en formato físico
                de 80mm del navegador para imprimir al instante.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tarjetas por estación (CAJA / COCINA / BARRA) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {STATION_KEYS.map((key) => {
          const st = cfg.estaciones?.[key];
          if (!st) return null;
          return (
            <div
              key={key}
              className="p-4 rounded-2xl bg-white border border-[#E5DCCF] shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#B86B3B]">
                      Estación {key}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#1F1915]">{st.nombre}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateStation(key, { habilitada: !st.habilitada })}
                    className={`h-7 px-2.5 rounded-lg text-[10px] font-extrabold ${
                      st.habilitada
                        ? 'bg-[#2E7D5B]/15 text-[#2E7D5B]'
                        : 'bg-[#E6DDD0] text-[#7D6E5F]'
                    }`}
                  >
                    {st.habilitada ? 'Activa' : 'Pausa'}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold text-[#7A6C5E]">IP LAN</label>
                    <input
                      type="text"
                      value={st.ip}
                      onChange={(e) => updateStation(key, { ip: e.target.value })}
                      className="mt-1 w-full h-9 px-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-mono font-bold outline-none focus:border-[#B86B3B]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[#7A6C5E]">Puerto</label>
                    <input
                      type="number"
                      value={st.puerto}
                      onChange={(e) =>
                        updateStation(key, { puerto: Number(e.target.value || 9100) })
                      }
                      className="mt-1 w-full h-9 px-2 rounded-lg bg-[#FAF7F2] border border-[#DDD2C4] text-xs font-mono font-bold text-center outline-none focus:border-[#B86B3B]"
                    />
                  </div>
                </div>

                {key === 'CAJA' && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#4A3F35] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(st.abrirCajon)}
                      onChange={(e) => updateStation(key, { abrirCajon: e.target.checked })}
                      className="w-4 h-4 accent-[#B86B3B]"
                    />
                    Abrir cajón de dinero RJ11 al cobrar
                  </label>
                )}
              </div>

              <button
                type="button"
                disabled={testingKey === key}
                onClick={() => handleTest(key)}
                className="w-full h-10 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE7DC] border border-[#DDD2C4] text-xs font-extrabold text-[#1F1915] flex items-center justify-center gap-1.5 transition-all active:scale-[0.97]"
              >
                {testingKey === key ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Printer className="w-4 h-4 text-[#B86B3B]" />
                )}
                Probar Impresión {key}
              </button>
            </div>
          );
        })}
      </div>

      {/* Nota breve de hardware verificado */}
      <div className="p-3.5 rounded-2xl bg-[#EEF7F2] border border-[#2E7D5B]/25 text-xs text-[#235F45] flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <strong>Hardware verificado compatible:</strong> Impresoras térmicas de 80mm{' '}
          <strong>EC Line EC-PM-80250</strong> (Ethernet LAN + RJ11) o{' '}
          <strong>3nStar RPT006W</strong> (Wi-Fi + LAN), cajón de dinero{' '}
          <strong>EC Line EC-CD-50M</strong> y router exclusivo{' '}
          <strong>TP-Link Archer C6</strong>.
        </div>
      </div>
    </div>
  );
}
