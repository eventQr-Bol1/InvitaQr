import React, { useState } from 'react';
import { isCloudConfigured } from '../utils/supabaseClient';
import { signInWithEmail, signOutAccount } from '../utils/realtimeSync';

export default function AccountHubPanel({ session, onSessionChange }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  if (!isCloudConfigured) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
        Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tus secretos de GitHub Actions / .env para activar el centro en tiempo real.
      </div>
    );
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const data = await signInWithEmail(email.trim(), password);
      onSessionChange?.(data.session);
      setMsg('Conectado en tiempo real.');
    } catch (err) {
      setMsg(err?.message || 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  };

  if (session?.user) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
        <div>
          <div className="font-semibold text-emerald-300">Sincronización en vivo activa</div>
          <div className="text-slate-300">{session.user.email}</div>
        </div>
        <button
          type="button"
          onClick={async () => { await signOutAccount(); onSessionChange?.(null); }}
          className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 font-medium text-slate-200"
        >
          Cerrar sesión
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleLogin} className="space-y-2 rounded-xl border border-slate-700 bg-slate-900 p-4">
      <div className="text-sm font-semibold text-white">Centro de cuentas (Tiempo real)</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo de admin o staff" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
      </div>
      <button type="submit" disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
        {busy ? 'Conectando...' : 'Conectar dispositivo'}
      </button>
      {msg && <div className="text-xs text-amber-300">{msg}</div>}
    </form>
  );
}
