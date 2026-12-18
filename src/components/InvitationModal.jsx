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
