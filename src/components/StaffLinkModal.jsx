import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { descargarQrPng, descargarTarjetaQrPng } from '../utils/qrImage';

export function generateStaffPin(length = 6) {
  let pin = '';
  for (let i = 0; i < length; i++) {
    pin += Math.floor(Math.random() * 10);
  }
  return pin;
}

export function buildStaffLinkPayload(event) {
  return JSON.stringify({
    app: 'invita-qr',
    type: 'staff-link',
    eventId: event?.id || '',
    venueId: event?.venueId || event?.venue_id || '',
    hallId: event?.hallId || event?.hall_id || '',
    eventName: event?.name || 'Evento',
    pin: String(event?.staffCode || event?.staff_code || ''),
  });
}

function buildStaffHttpsUrl(event, pin) {
  const origin = window.location.origin.replace(/^http:\/\//i, "https://");
  const url = new URL(origin);
  url.searchParams.set("staffLink", "1");
  if (event?.id) url.searchParams.set("eventId", String(event.id));
  if (pin) url.searchParams.set("pin", String(pin));
  return url.toString();
}

export default function StaffLinkModal({ open, event, onClose, onRegeneratePin }) {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const pin = String(event?.staffCode || event?.staff_code || '').trim();
  const payload = event ? buildStaffLinkPayload({ ...event, staffCode: pin }) : '';
  const staffHttpsUrl = event ? buildStaffHttpsUrl(event, pin) : '';

  useEffect(() => {
    if (!open || !event || !pin) return;
    let alive = true;
    QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', type: 'image/png', width: 512, margin: 2 })
      .then((url) => {
        if (alive) setQrUrl(url || '');
      })
      .catch(() => {
        if (alive) setQrUrl('');
      });
    return () => {
      alive = false;
    };
  }, [open, event, pin, payload]);

  if (!open || !event) return null;

  const handleCopyPin = async () => {
    try {
      await navigator.clipboard.writeText(pin);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (_) {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">Vincular trabajadores</h3>
            <p className="text-xs text-slate-400">{event.name || 'Evento'}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-300"
          >
            Cerrar
          </button>
        </div>

        <div className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-3 text-center space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-indigo-300">
            PIN / Código de acceso
          </div>
          <div className="font-mono text-3xl font-bold tracking-[0.2em] text-white">
            {pin || '------'}
          </div>
          <div className="flex justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleCopyPin}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              {copied ? 'PIN copiado' : 'Copiar PIN'}
            </button>
            {onRegeneratePin && (
              <button
                type="button"
                onClick={() => onRegeneratePin(event.id, generateStaffPin(6))}
                className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs text-slate-200"
              >
                Nuevo PIN
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-3 space-y-2">
        <div className="text-[11px] uppercase tracking-wider text-slate-400">Enlace HTTPS Staff QR</div>
        <div className="break-all font-mono text-xs text-slate-200">{staffHttpsUrl}</div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(staffHttpsUrl)}
            className="flex-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Copiar enlace HTTPS
          </button>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(pin)}
            className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs text-slate-200"
          >
            Copiar código
          </button>
        </div>
      </div>
      <div className="flex flex-col items-center rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2">
          <div className="text-xs text-slate-300">
            Que el trabajador escanee este QR desde la app:
          </div>
          {qrUrl ? (
            <img
              src={qrUrl}
              alt="QR para vincular staff"
              className="h-44 w-44 rounded-lg bg-white p-2"
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center rounded-lg border border-dashed border-slate-700 text-xs text-slate-400">
              Generando QR...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
