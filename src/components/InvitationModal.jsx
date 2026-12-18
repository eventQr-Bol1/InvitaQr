import React, { useRef, useState } from 'react';
import { X, Download, Share2, MessageCircle, Calendar, Clock, MapPin, Check } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { buildQrPayload } from '../utils/storage.js';

export default function InvitationModal({ event, guest, onClose }) {
  const cardRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const qrValue = buildQrPayload(event.id, guest.id);

  const makeFilename = () => {
    const cleanName = guest.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    return `invitacion-${cleanName || 'pase'}-${guest.id.slice(0, 4)}.png`;
  };

  const buildInviteMessage = () => {
    return [
      `Hola *${guest.name}*, te invitamos a *${event.name}* (${event.type}).`,
      event.date ? `Fecha: ${event.date}` : '',
      event.time ? `Hora: ${event.time}` : '',
      event.location ? `Lugar: ${event.location}` : '',
      guest.table ? `Mesa/Zona: ${guest.table}` : '',
      `Pases asignados: ${guest.passes}`,
      `Código de acceso: ${guest.id.slice(0, 8).toUpperCase()}`,
      '',
      'Presenta el código QR adjunto al ingresar.'
    ]
      .filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '')
      .join('\n');
  };

const captureCard = async () => {
  const rootEl = cardRef.current;
  const replacements = [];
  try {
    if (rootEl) {
      rootEl.querySelectorAll('canvas').forEach((c) => {
        if (!c.width || !c.height) return;
        const img = document.createElement('img');
        img.src = c.toDataURL('image/png');
        img.style.width = (c.clientWidth || c.width) + 'px';
        img.style.height = (c.clientHeight || c.height) + 'px';
        img.style.display = 'block';
        c.parentNode.insertBefore(img, c);
        const prevDisplay = c.style.display;
        c.style.display = 'none';
        replacements.push({ img, orig: c, prevDisplay });
      });
    }
    const canvas = await html2canvas(rootEl, {
      scale: 2,
      backgroundColor: '#0f172a',
      useCORS: true,
      logging: false
    });
    const dataUrl = canvas.toDataURL('image/png');
    return {
      dataUrl,
      base64Data: dataUrl.split(',')[1],
      fileName: makeFilename()
    };
  } finally {
    replacements.forEach(({ img, orig, prevDisplay }) => {
      orig.style.display = prevDisplay;
      if (img.parentNode) img.parentNode.removeChild(img);
    });
  }
};
import React, { useRef, useState } from 'react';
import { X, Download, Share2, MessageCircle, Calendar, Clock, MapPin, Check } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { buildQrPayload } from '../utils/storage.js';

export default function InvitationModal({ event, guest, onClose }) {
  const cardRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const qrValue = buildQrPayload(event.id, guest.id);

  const makeFilename = () => {
    const cleanName = guest.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    return `invitacion-${cleanName || 'pase'}-${guest.id.slice(0, 4)}.png`;
  };

  const buildInviteMessage = () => {
    return [
      `Hola *${guest.name}*, te invitamos a *${event.name}* (${event.type}).`,
      event.date ? `Fecha: ${event.date}` : '',
      event.time ? `Hora: ${event.time}` : '',
      event.location ? `Lugar: ${event.location}` : '',
      guest.table ? `Mesa/Zona: ${guest.table}` : '',
      `Pases asignados: ${guest.passes}`,
      `Código de acceso: ${guest.id.slice(0, 8).toUpperCase()}`,
      '',
      'Presenta el código QR adjunto al ingresar.'
    ]
      .filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '')
      .join('\n');
  };

const captureCard = async () => {
  const rootEl = cardRef.current;
  const canvas = await html2canvas(rootEl, {
    scale: 2,
    backgroundColor: '#0f172a',
    useCORS: true,
    logging: false
  });
  const ctx = canvas.getContext('2d');
  const rootRect = rootEl.getBoundingClientRect();
  const ratioX = canvas.width / Math.max(rootRect.width, 1);
  const ratioY = canvas.height / Math.max(rootRect.height, 1);
  const qrCanvases = rootEl.querySelectorAll('canvas');
  qrCanvases.forEach((qrEl) => {
    if (qrEl === canvas || !qrEl.width || !qrEl.height) return;
    const qrRect = qrEl.getBoundingClientRect();
    if (!qrRect.width || !qrRect.height) return;
    const dx = (qrRect.left - rootRect.left) * ratioX;
    const dy = (qrRect.top - rootRect.top) * ratioY;
    const dw = qrRect.width * ratioX;
    const dh = qrRect.height * ratioY;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.drawImage(qrEl, 0, 0, qrEl.width, qrEl.height, dx, dy, dw, dh);
    ctx.restore();
  });
  const dataUrl = canvas.toDataURL('image/png');
  return {
    dataUrl,
    base64Data: dataUrl.split(',')[1],
    fileName: makeFilename()
  };

  const handleShareImageWithText = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const message = buildInviteMessage();
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(message);
        }
      } catch {
        // Ignorar si el portapapeles no está disponible
      }

      const { dataUrl, base64Data, fileName } = await captureCard();

      if (Capacitor.isNativePlatform()) {
        try {
          await Filesystem.writeFile({
            path: `InvitaQR/${fileName}`,
            data: base64Data,
            directory: Directory.Documents,
            recursive: true
          });
        } catch {
          // Si falla Documentos, igual se comparte desde Cache
        }

        const cached = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache
        });

        await Share.share({
          text: message,
          files: [cached.uri],
          dialogTitle: 'Elige WhatsApp para enviar QR + texto'
        });
        setStatusMsg('Texto copiado también al portapapeles por si deseas pegarlo.');
      } else {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: message });
        } else {
          const link = document.createElement('a');
          link.download = fileName;
          link.href = dataUrl;
          link.click();
        }
      }
    } catch (err) {
      if (!String(err).toLowerCase().includes('cancel')) {
        alert('No se pudo preparar la invitación para compartir.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveOnly = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const { dataUrl, base64Data, fileName } = await captureCard();
      if (Capacitor.isNativePlatform()) {
        await Filesystem.writeFile({
          path: `InvitaQR/${fileName}`,
          data: base64Data,
          directory: Directory.Documents,
          recursive: true
        });
        setStatusMsg(`Guardado en Documentos/InvitaQR/${fileName}`);
      } else {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
        setStatusMsg('Imagen descargada.');
      }
    } catch {
      alert('No se pudo guardar la imagen en el dispositivo.');
    } finally {
      setBusy(false);
    }
  };

  const handleDirectWhatsAppChat = () => {
    const cleanPhone = (guest.phone || '').replace(/\D/g, '');
    const message = buildInviteMessage();
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold">Pase digital (guardado en la app)</h3>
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
              <QRCodeCanvas value={qrValue} size={170} level="H" includeMargin={false} style={{ width: 170, height: 170, display: "block" }} />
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

          <div className="space-y-2 mt-4">
            <button
              onClick={handleShareImageWithText}
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Share2 className="w-4 h-4" />
              {busy ? 'Preparando invitación...' : 'Enviar QR + texto (WhatsApp)'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleSaveOnly}
                disabled={busy}
                className="py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                Guardar PNG
              </button>
              <button
                onClick={handleDirectWhatsAppChat}
                className="py-2 rounded-xl border border-emerald-500 text-emerald-700 dark:text-emerald-300 text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Chat directo (texto)
              </button>
            </div>
          </div>

          {statusMsg && (
            <p className="mt-2.5 text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 rounded-xl px-3 py-1.5 flex items-center justify-center gap-1.5 text-center">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{statusMsg}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
}
