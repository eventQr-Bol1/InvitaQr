import React, { useRef, useState } from 'react';
import { X, Download, Share2, Calendar, Clock, MapPin } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { buildQrPayload } from '../utils/storage.js';

export default function InvitationModal({ event, guest, onClose }) {
  const cardRef = useRef(null);
  const [saving, setSaving] = useState(false);

  const qrValue = buildQrPayload(event.id, guest.id);

  const handleDownloadImage = async () => {
    if (!cardRef.current) return;
    setSaving(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        backgroundColor: null,
        useCORS: true
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `invitacion-${guest.name.replace(/\s+/g, '-').toLowerCase()}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      alert('No se pudo generar la imagen de la invitación.');
    } finally {
      setSaving(false);
    }
  };

  const handleWhatsAppShare = () => {
    const cleanPhone = (guest.phone || '').replace(/\D/g, '');
    const message = [
      `Hola ${guest.name}, te invitamos a *${event.name}* (${event.type}).`,
      event.date ? `Fecha: ${event.date}` : '',
      event.time ? `Hora: ${event.time}` : '',
      event.location ? `Lugar: ${event.location}` : '',
      guest.table ? `Mesa/Zona: ${guest.table}` : '',
      `Pases asignados: ${guest.passes}`,
      `Código de acceso: ${guest.id.slice(0, 8).toUpperCase()}`
    ]
      .filter(Boolean)
      .join('\n');

    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold">Pase digital</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4">
          <div
            ref={cardRef}
            className="rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 text-white p-5 text-center border border-indigo-400/30 shadow-lg"
          >
            <p className="text-[10px] uppercase tracking-[0.25em] text-indigo-300 font-semibold">
              {event.type}
            </p>
            <h4 className="text-xl font-bold mt-1 tracking-tight">{event.name}</h4>

            <div className="my-4 bg-white rounded-2xl p-3 inline-flex items-center justify-center shadow-inner">
              <QRCodeCanvas value={qrValue} size={170} level="H" includeMargin={false} />
            </div>

            <div className="space-y-1">
              <p className="text-base font-semibold">{guest.name}</p>
              <p className="text-xs text-indigo-200">
                {guest.passes} {guest.passes === 1 ? 'pase' : 'pases'}
                {guest.table ? ` · ${guest.table}` : ''}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-white/15 space-y-1 text-xs text-slate-200">
              {(event.date || event.time) && (
                <p className="flex items-center justify-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-indigo-300" />
                  <span>{event.date || 'Por confirmar'}</span>
                  {event.time && (
                    <>
                      <Clock className="w-3.5 h-3.5 text-indigo-300 ml-1" />
                      <span>{event.time}</span>
                    </>
                  )}
                </p>
              )}
              {event.location && (
                <p className="flex items-center justify-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                  <span>{event.location}</span>
                </p>
              )}
            </div>

            <p className="mt-3 text-[10px] font-mono text-indigo-300/80">
              ID: {guest.id.slice(0, 8).toUpperCase()}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <button
              onClick={handleDownloadImage}
              disabled={saving}
              className="py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar imagen'}
            </button>
            <button
              onClick={handleWhatsAppShare}
              className="py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-4 h-4" />
              WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
