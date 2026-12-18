import React, { useState } from 'react';
import { KeyRound, LogIn } from 'lucide-react';

export default function StaffCodeGate({ onUnlock, onAdminLogin }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Escribe el código que te asignaron.');
      return;
    }
    const ok = onUnlock(trimmed);
    if (!ok) {
      setError('Código inválido o inactivo para este evento.');
    } else {
      setError('');
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 text-white"
      >
        <div className="flex items-center gap-2 text-emerald-400">
          <KeyRound className="h-5 w-5" />
          <h2 className="text-base font-semibold">Acceso de trabajador</h2>
        </div>
        <p className="text-xs text-slate-400">
          Ingresa tu código para abrir únicamente el salón o evento asignado.
        </p>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Ej. SALON1-4829"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm tracking-wider text-white uppercase"
        />
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <LogIn className="h-4 w-4" />
          Entrar al evento
        </button>
        {onAdminLogin && (
          <button
            type="button"
            onClick={onAdminLogin}
            className="w-full text-center text-xs text-slate-400 underline"
          >
            Soy administrador
          </button>
        )}
      </form>
    </div>
  );
}
