import { isClientApp, CLIENT_EVENT_STORAGE_KEY } from '../utils/appMode';
import { supabase } from '../utils/supabaseClient';
import React, { useEffect, useRef, useState } from 'react';

export default function StaffJoinModal({ open, events = [], onClose, onJoinEvent }) {
  const [pinInput, setPinInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setError('');
      setStatus('');
      return;
    }
    return () => stopCamera();
  }, [open]);

  if (!open) return null;

  const resolveAndJoin = (rawValue) => {
    const clean = String(rawValue || '').trim();
    if (!clean) {
      setError('Ingresa un PIN o escanea un QR.');
      return;
    }

    let parsed = null;
    try {
      parsed = JSON.parse(clean);
    } catch (_) {
      parsed = null;
    }

    if (parsed && parsed.app === 'invita-qr' && parsed.type === 'staff-link') {
      const match = events.find(
        (ev) =>
          String(ev.id) === String(parsed.eventId) ||
          (parsed.pin &&
            String(ev.staffCode || ev.staff_code || '').trim() === String(parsed.pin).trim())
      );
      if (match) {
        stopCamera();
        setError('');
        setStatus(`Vinculado a: ${match.name || 'Evento'}`);
        onJoinEvent?.(match, String(parsed.pin || match.staffCode || ''));
        return;
      }
      setError('El QR no coincide con un evento cargado en este dispositivo.');
      return;
    }

    const pinOnly = clean.replace(/\D/g, '');
    const matchByPin = events.find(
      (ev) => String(ev.staffCode || ev.staff_code || '').trim() === pinOnly
    );
    if (matchByPin) {
      stopCamera();
      setError('');
      setStatus(`Vinculado a: ${matchByPin.name || 'Evento'}`);
      onJoinEvent?.(matchByPin, pinOnly);
      return;
    }

    if (supabase) {
      setStatus('Buscando evento en la nube...');
      (async () => {
        try {
          let query = supabase.from('events').select('*');
          if (parsed && parsed.app === 'invita-qr' && parsed.eventId) query = query.eq('id', parsed.eventId);
          else if (pinOnly) query = query.eq('staff_code', pinOnly);
          const { data, error: dbErr } = await query.limit(1);
          const remoteEv = Array.isArray(data) ? data[0] : null;
          if (!dbErr && remoteEv) {
            const normalized = { ...remoteEv, staffCode: remoteEv.staff_code || remoteEv.staffCode || pinOnly };
            stopCamera(); setError(''); setStatus(`Vinculado a: ${normalized.name || 'Evento'}`);
            onJoinEvent?.(normalized, normalized.staffCode); return;
          }
        } catch (_) {}
        setStatus(''); setError('PIN no encontrado. Verifica que el evento exista o sincroniza primero.');
      })(); return;
    }
    setError('PIN no encontrado. Verifica que el evento exista o sincroniza primero.');
  };

  const startCameraScan = async () => {
    setError('');
    setStatus('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('La cámara no está disponible en este entorno. Usa el PIN.');
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setScanning(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const Detector = window.BarcodeDetector;
      if (!Detector) {
        setStatus('Cámara activa: si no detecta el QR automáticamente, pega el código o usa el PIN.');
        return;
      }

      const detector = new Detector({ formats: ['qr_code'] });
      const tick = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            resolveAndJoin(codes[0].rawValue);
            return;
          }
        } catch (_) {}
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setScanning(false);
      setError('No se pudo abrir la cámara. Revisa permisos o ingresa el PIN.');
    }
  };

  const handlePinSubmit = (e) => {
    e.preventDefault();
    resolveAndJoin(pinInput);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">Unirse a evento (Staff)</h3>
            <p className="text-xs text-slate-400">Escanea el QR del evento o escribe su PIN.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose?.();
            }}
            className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-300"
          >
            Cerrar
          </button>
        </div>

        <form onSubmit={handlePinSubmit} className="space-y-2">
          <label className="block text-xs text-slate-300">PIN de 6 dígitos</label>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-lg tracking-[0.25em] text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shrink-0"
            >
              Vincular
            </button>
          </div>
        </form>

        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-300">Cámara QR</span>
            {!scanning ? (
              <button
                type="button"
                onClick={startCameraScan}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Abrir cámara
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Detener
              </button>
            )}
          </div>

          {scanning && (
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-48 w-full rounded-lg bg-black object-cover"
            />
          )}
        </div>

        {error && <div className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-300">{error}</div>}
        {status && <div className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">{status}</div>}
      </div>
    </div>
  );
}
