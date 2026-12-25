import React, { useState, useEffect, useCallback } from 'react';
import { Coffee, Delete, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLES, INITIAL_USERS } from '../data/seedData';
import Avatar from './Avatar';

export default function PinPadLogin() {
  const { loginWithPin, syncMode, state } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const usuariosActivos = (state.usuarios || INITIAL_USERS).filter((u) => u.activo !== false);

  const attemptLogin = useCallback(
    (code) => {
      const res = loginWithPin(code);
      if (!res.ok) {
        setError(res.error);
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setPin('');
        }, 420);
      }
    },
    [loginWithPin]
  );

  const handleDigit = useCallback(
    (digit) => {
      setError('');
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          setTimeout(() => attemptLogin(next), 120);
        }
        return next;
      });
    },
    [attemptLogin]
  );

  const handleBackspace = useCallback(() => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setError('');
    setPin('');
  }, []);

  // Soporte opcional para teclado físico en escritorio
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        handleClear();
      } else if (e.key === 'Enter' && pin.length === 4) {
        attemptLogin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, handleClear, attemptLogin, pin]);

  return (
    <div className="min-h-dvh w-full bg-[#1F1915] text-[#F6F1EA] flex flex-col lg:flex-row overflow-y-auto">
      {/* Panel izquierdo: identidad Casa Aura Café + accesos rápidos */}
      <div className="relative lg:w-[46%] flex flex-col justify-between p-6 sm:p-10 lg:p-12 overflow-hidden">
        {/* Glow cálido sutil de fondo */}
        <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#C47B46]/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 w-72 h-72 rounded-full bg-[#2E7D5B]/15 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#C47B46] flex items-center justify-center shadow-lg shadow-[#C47B46]/25">
              <Coffee className="w-6 h-6 text-[#1F1915]" strokeWidth={2.3} />
            </div>
            <div>
              <h1
                className="text-2xl sm:text-3xl font-semibold tracking-tight leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Casa Aura Café
              </h1>
              <p className="text-xs sm:text-sm text-[#D8CFC3]/75 mt-1">
                Sistema POS · KDS · Gestión Operativa
              </p>
            </div>
          </div>

          <div className="mt-8 lg:mt-14 max-w-md">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E5AA74]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Control de Acceso por Rol
            </span>
            <h2 className="text-xl sm:text-2xl font-bold mt-2 leading-snug text-[#FAF7F2]">
              Ingresa tu PIN de 4 dígitos para iniciar turno
            </h2>
            <p className="text-sm text-[#D8CFC3]/70 mt-2">
              Cada estación accede únicamente a los módulos autorizados para su operación.
            </p>
          </div>
        </div>

        {/* Guía rápida de perfiles y PINs individuales */}
        <div className="relative z-10 mt-8 space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto aura-scroll aura-scroll-dark pr-1">
            {usuariosActivos.map((u) => {
              const roleMeta = ROLES[u.rol] || ROLES.MESERO;
              const turnoLabel =
                u.turno === 'mañana' ? 'AM' : u.turno === 'tarde' ? 'PM' : 'All';
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setError('');
                    setPin(u.pin);
                    setTimeout(() => attemptLogin(u.pin), 140);
                  }}
                  className="group text-left rounded-xl bg-white/[0.06] hover:bg-white/[0.11] active:scale-[0.98] border border-white/10 px-3 py-2 transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      nombre={u.nombre}
                      foto={u.foto}
                      rol={u.rol}
                      size="sm"
                      className="ring-1 ring-white/20"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-[#FAF7F2] truncate">
                          {u.nombre}
                        </span>
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#C47B46]/25 text-[#F0BE8E] tabular-nums shrink-0">
                          {u.pin}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#D8CFC3]/65 mt-0.5 truncate">
                        {roleMeta.nombre} · Turno {turnoLabel}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mt-6 flex items-center justify-between text-[11px] text-[#D8CFC3]/55">
          <span className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                syncMode === 'sheets' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {syncMode === 'redis'
              ? 'En Línea · Redis'
              : syncMode === 'sheets'
              ? 'Conectado a Google Sheets'
              : syncMode === 'memory'
              ? 'En Línea (Temp)'
              : 'Modo Local + Sync entre pestañas'}
          </span>
          <span>v1.0 Touch Ready</span>
        </div>
      </div>

      {/* Panel derecho: PinPad táctil grande */}
      <div className="flex-1 bg-[#F6F1EA] text-[#1F1915] rounded-t-[2rem] lg:rounded-t-none lg:rounded-l-[2.25rem] flex items-center justify-center p-6 sm:p-10 shadow-2xl">
        <div className="w-full max-w-[340px]">
          {/* Indicadores de dígitos */}
          <div className="text-center mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-[#7C6E60]">
              PIN de Empleado
            </p>
            <div
              className={`mt-4 flex items-center justify-center gap-4 ${
                shake ? 'translate-x-1.5 transition-transform' : ''
              }`}
            >
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pin.length;
                return (
                  <div
                    key={idx}
                    className={`w-14 h-16 rounded-2xl border-2 flex items-center justify-center text-3xl font-bold transition-all tabular-nums ${
                      error
                        ? 'border-[#C53030] bg-[#FEECEC] text-[#C53030]'
                        : filled
                        ? 'border-[#B86B3B] bg-[#1F1915] text-[#FAF7F2] scale-105 shadow-md'
                        : 'border-[#D9CFC2] bg-white text-transparent'
                    }`}
                  >
                    {filled ? '•' : '0'}
                  </div>
                );
              })}
            </div>

            <div className="h-6 mt-3 flex items-center justify-center">
              {error ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C53030]">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {error}
                </span>
              ) : (
                <span className="text-xs text-[#7C6E60]">
                  Toca los 4 números de tu acceso
                </span>
              )}
            </div>
          </div>

          {/* Teclado numérico táctil */}
          <div className="grid grid-cols-3 gap-3">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-[68px] rounded-2xl bg-white hover:bg-[#EFE7DC] active:scale-[0.95] active:bg-[#E7DAC9] border border-[#E5DCCF] shadow-sm text-2xl font-bold text-[#1F1915] transition-all tabular-nums"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={handleClear}
              className="h-[68px] rounded-2xl bg-[#EFE7DC]/70 hover:bg-[#E7DAC9] active:scale-[0.95] border border-[#E2D6C5] text-sm font-bold text-[#6B5D50] transition-all"
            >
              Limpiar
            </button>

            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-[68px] rounded-2xl bg-white hover:bg-[#EFE7DC] active:scale-[0.95] active:bg-[#E7DAC9] border border-[#E5DCCF] shadow-sm text-2xl font-bold text-[#1F1915] transition-all tabular-nums"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Borrar último dígito"
              className="h-[68px] rounded-2xl bg-[#EFE7DC]/70 hover:bg-[#E7DAC9] active:scale-[0.95] border border-[#E2D6C5] text-[#6B5D50] flex items-center justify-center transition-all"
            >
              <Delete className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            disabled={pin.length !== 4}
            onClick={() => attemptLogin(pin)}
            className="mt-4 w-full h-14 rounded-2xl bg-[#B86B3B] hover:bg-[#A35C31] disabled:bg-[#D8CFC3] disabled:text-[#8E8173] text-white font-bold text-base flex items-center justify-center gap-2 shadow-md shadow-[#B86B3B]/20 active:scale-[0.98] transition-all"
          >
            Entrar al Sistema
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
