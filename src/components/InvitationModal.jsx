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
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'invitado';
    return `Invitacion_${cleanName}_${guest.id.slice(0, 6)}.png`;
  };

  const buildInviteMessage = () => {
    return [
      `Hola *${guest.name}*, te invitamos a *${event.name}* (${event.type}).`,
      event.date ? `Fecha: ${event.date}${event.time ? ` · ${event.time}` : ''}` : null,
      event.location ? `Lugar: ${event.location}` : null,
      `Codigo de acceso: *${guest.id}*`,
      `Presenta este QR en la entrada para registrar tu asistencia.`
    ]
      .filter(Boolean)
      .join('\n');
  };

  const captureCard = async () => {
    const rootEl = cardRef.current;
    if (!rootEl) throw new Error("No se encontró la tarjeta del QR");

    const fileName = makeFilename ? makeFilename() : "invitacion-qr.png";
    const replacements = [];

    const buildCanvasFallback = () => {
      const out = document.createElement("canvas");
      out.width = 900;
      out.height = 1220;
      const ctx = out.getContext("2d");

      ctx.fillStyle = "#0e1226";
      ctx.fillRect(0, 0, out.width, out.height);

      ctx.strokeStyle = "#4f46e5";
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, out.width - 56, out.height - 56);

      ctx.fillStyle = "#818cf8";
      ctx.font = "700 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText((event?.type || "INVITACIÓN").toUpperCase(), out.width / 2, 115);

      ctx.fillStyle = "#f3f4ff";
      ctx.font = "700 54px sans-serif";
      ctx.fillText(String(event?.name || "Evento"), out.width / 2, 185);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "500 32px sans-serif";
      ctx.fillText(`Invitado especial: ${guest?.name || "Invitado"}`, out.width / 2, 250);

      const qrCanvas = rootEl.querySelector("canvas");
      const boxSize = 540;
      const boxX = (out.width - boxSize) / 2;
      const boxY = 305;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(boxX, boxY, boxSize, boxSize);

      if (qrCanvas) {
        ctx.drawImage(qrCanvas, boxX + 28, boxY + 28, boxSize - 56, boxSize - 56);
      }

      ctx.fillStyle = "#9aa3c7";
      ctx.font = "600 24px monospace";
      const idText = String(guest?.id || guest?.qr_code || "");
      if (idText) {
        ctx.fillText(`ID: ${idText.slice(0, 24)}`, out.width / 2, 920);
        if (idText.length > 24) {
          ctx.fillText(idText.slice(24), out.width / 2, 956);
        }
      }

      if (event?.date) {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "500 28px sans-serif";
        ctx.fillText(String(event.date), out.width / 2, 1055);
      }

      const dataUrl = out.toDataURL("image/png");
      return {
        dataUrl,
        base64Data: dataUrl.split(",")[1],
        fileName,
      };
    };

    try {
      rootEl.querySelectorAll("canvas").forEach((c) => {
        const img = document.createElement("img");
        img.src = c.toDataURL("image/png");
        img.style.width = (c.clientWidth || c.width) + "px";
        img.style.height = (c.clientHeight || c.height) + "px";
        img.style.display = "block";
        c.parentNode.insertBefore(img, c);
        const prevDisplay = c.style.display;
        c.style.display = "none";
        replacements.push({ img, orig: c, prevDisplay });
      });

      const canvas = await html2canvas(rootEl, {
        scale: 2,
        backgroundColor: "#0e1226",
        useCORS: true,
        logging: false,
        onclone: (clonedDoc) => {
          const badFn = /(?:oklch|oklab|color-mix|lab|lch)\([^)]*\)/gi;
          clonedDoc.querySelectorAll("style").forEach((st) => {
            if (st.textContent && badFn.test(st.textContent)) {
              st.textContent = st.textContent.replace(badFn, "#4f46e5");
            }
          });
          clonedDoc.querySelectorAll("*").forEach((el) => {
            const styleAttr = el.getAttribute("style");
            if (styleAttr && badFn.test(styleAttr)) {
              el.setAttribute("style", styleAttr.replace(badFn, "#4f46e5"));
            }
          });
        },
      });

      const dataUrl = canvas.toDataURL("image/png");
      return {
        dataUrl,
        base64Data: dataUrl.split(",")[1],
        fileName,
      };
    } catch (err) {
      const msg = String(err?.message || err || "");
      if (/oklch|oklab|color-mix|unsupported color/i.test(msg)) {
        return buildCanvasFallback();
      }
      throw err;
    } finally {
      replacements.forEach(({ img, orig, prevDisplay }) => {
        orig.style.display = prevDisplay;
        if (img.parentNode) img.parentNode.removeChild(img);
      });
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current || busy) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const { dataUrl, base64Data, fileName } = await captureCard();
      const cleanBase64 = (base64Data || '').includes(',')
        ? base64Data.split(',')[1]
        : base64Data;
      const safeName = (fileName || 'invitacion-qr.png').replace(/[^a-zA-Z0-9._-]/g, '_');

      if (Capacitor.isNativePlatform()) {
        try {
          if (Filesystem.requestPermissions) {
            await Filesystem.requestPermissions();
          }
          await Filesystem.writeFile({
            path: safeName,
            data: cleanBase64,
            directory: Directory.Documents,
          });
          setStatusMsg(`Guardada en Documentos/${safeName}`);
        } catch (fsErr) {
          const cachePath = `InvitaQR_${safeName}`;
          await Filesystem.writeFile({
            path: cachePath,
            data: cleanBase64,
            directory: Directory.Cache,
          });
          const { uri } = await Filesystem.getUri({
            directory: Directory.Cache,
            path: cachePath,
          });
          await Share.share({
            title: safeName,
            files: [uri],
            dialogTitle: 'Guardar imagen QR',
          });
          setStatusMsg(`Enviada a selector de archivos (${fsErr?.message || 'Cache'})`);
        }
      } else {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = safeName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setStatusMsg(`Descargada ${safeName}`);
      }
    } catch (err) {
      setStatusMsg(err?.message || String(err) || 'No se pudo guardar la imagen');
    } finally {
      setBusy(false);
    }
  };

  const handleShareImage = async () => {
    if (!cardRef.current || busy) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const { dataUrl, base64Data, fileName } = await captureCard();
      const relPath = `InvitaQR/${fileName}`;
      if (Capacitor.isNativePlatform()) {
        await Filesystem.writeFile({
          path: relPath,
          data: base64Data,
          directory: Directory.Cache,
          recursive: true,
        });
        const { uri } = await Filesystem.getUri({
          directory: Directory.Cache,
          path: relPath,
        });
        await Share.share({
          title: event.name,
          text: buildInviteMessage(),
          files: [uri],
          dialogTitle: 'Compartir invitacion',
        });
      } else if (navigator.share && navigator.canShare) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: event.name,
            text: buildInviteMessage(),
            files: [file],
          });
        } else {
          await navigator.share({
            title: event.name,
            text: buildInviteMessage(),
          });
        }
      } else {
        await handleDownload();
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setStatusMsg(err?.message || 'No se pudo compartir');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleWhatsAppText = async () => {
    const text = encodeURIComponent(buildInviteMessage());
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Invitacion digital</h2>
            <p className="text-xs text-slate-400">Listo para enviar o guardar en PNG</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          ref={cardRef}
          className="rounded-2xl border border-slate-700/80 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-6 text-center"
        >
          <p className="text-xs font-medium uppercase tracking-widest text-indigo-400">
            {event.type || 'Evento'}
          </p>
          <h3 className="mt-1 text-xl font-bold text-white">{event.name}</h3>
          <p className="mt-3 text-sm text-slate-300">
            Invitado especial: <span className="font-semibold text-white">{guest.name}</span>
          </p>

          <div className="my-5 flex justify-center">
            <div className="rounded-2xl bg-white p-4 shadow-lg">
              <QRCodeCanvas
                value={qrValue}
                size={184}
                bgColor="#ffffff"
                fgColor="#0f172a"
                level="M"
              />
            </div>
          </div>

          <p className="font-mono text-xs text-slate-400">ID: {guest.id}</p>

          <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-4 text-left text-xs text-slate-300">
            {event.date && (
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span>
                  {event.date}
                  {event.time ? ` · ${event.time}` : ''}
                </span>
              </div>
            )}
            {!event.date && event.time && (
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span>{event.time}</span>
              </div>
            )}
            {event.location && (
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span>{event.location}</span>
              </div>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <Check className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleDownload}
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>Guardar</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleShareImage}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            <span>Imagen</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleWhatsAppText}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
}
