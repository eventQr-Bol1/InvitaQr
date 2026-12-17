import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  ImagePlus,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search
} from 'lucide-react';
import { parseQrPayload } from '../utils/storage.js';

export default function ScannerView({ event, onUpdateGuests, onGoToEvents }) {
  const scannerRef = useRef(null);
  const galleryInputRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [readingImage, setReadingImage] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [partialCount, setPartialCount] = useState(1);
  const [manualQuery, setManualQuery] = useState('');

  const guests = event?.guests || [];

  const manualMatches = useMemo(() => {
    const q = manualQuery.trim().toLowerCase();
    if (!q) return [];
    return guests.filter(
      (g) => g.name.toLowerCase().includes(q) || (g.table || '').toLowerCase().includes(q)
    );
  }, [guests, manualQuery]);

  const stopScanner = async () => {
    const instance = scannerRef.current;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        await instance.clear();
      } catch {
        // Ignorar errores al liberar cámara
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  const evaluateGuest = (guest) => {
    const remaining = Math.max(0, guest.passes - guest.checkedInCount);
    if (remaining === 0) {
      const lastEntry = guest.checkIns?.[guest.checkIns.length - 1];
      setScanResult({
        status: 'used',
        guest,
        message: lastEntry
          ? `Ya ingresó (${guest.checkedInCount}/${guest.passes}) a las ${lastEntry.time}.`
          : `Ya ingresó (${guest.checkedInCount}/${guest.passes}).`
      });
    } else {
      setPartialCount(remaining);
      setScanResult({
        status: 'valid',
        guest,
        remaining
      });
    }
  };

  const handleDecodedText = (decodedText) => {
    if (!event) return;
    const payload = parseQrPayload(decodedText);
    if (!payload || payload.eventId !== event.id) {
      setScanResult({
        status: 'invalid',
        message: 'Este código QR no pertenece al evento seleccionado.'
      });
      return;
    }
    const found = (event.guests || []).find((g) => g.id === payload.guestId);
    if (!found) {
      setScanResult({
        status: 'invalid',
        message: 'El invitado no existe en la lista de este evento.'
      });
      return;
    }
    evaluateGuest(found);
  };

  const startScanner = async () => {
    setCameraError('');
    setScanResult(null);
    await stopScanner();
    try {
      const html5QrCode = new Html5Qrcode('qr-reader');
      scannerRef.current = html5QrCode;
      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          handleDecodedText(decodedText);
          stopScanner();
        },
        () => {}
      );
      setScanning(true);
    } catch {
      setCameraError(
        'No se pudo iniciar la cámara. Verifica el permiso de cámara o usa "Desde galería".'
      );
      setScanning(false);
    }
  };

  const handleGalleryFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');
    setScanResult(null);
    setReadingImage(true);
    await stopScanner();

    let fileScanner = null;
    try {
      fileScanner = new Html5Qrcode('qr-reader-file');
      const decodedText = await fileScanner.scanFile(file, false);
      handleDecodedText(decodedText);
    } catch {
      setScanResult({
        status: 'invalid',
        message: 'No se detectó un código QR válido en la imagen seleccionada.'
      });
    } finally {
      if (fileScanner) {
        try {
          await fileScanner.clear();
        } catch {
          // Ignorar limpieza
        }
      }
      setReadingImage(false);
      e.target.value = '';
    }
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  if (!event) {
    return (
      <div className="text-center py-14 px-4 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Selecciona un evento activo antes de escanear pases QR.
        </p>
        <button
          onClick={onGoToEvents}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
        >
          Ir a Eventos
        </button>
      </div>
    );
  }

  const registerCheckIn = (guest, count) => {
    const qty = Math.max(1, Math.min(count, guest.passes - guest.checkedInCount));
    const timeLabel = new Date().toLocaleTimeString('es-BO', {
      hour: '2-digit',
      minute: '2-digit'
    });
    onUpdateGuests((prev) =>
      prev.map((g) => {
        if (g.id !== guest.id) return g;
        return {
          ...g,
          checkedInCount: g.checkedInCount + qty,
          checkIns: [...(g.checkIns || []), { count: qty, time: timeLabel }]
        };
      })
    );
    setScanResult({
      status: 'confirmed',
      message: `Ingreso registrado: ${qty} ${qty === 1 ? 'pase' : 'pases'} para ${guest.name} (${timeLabel}).`
    });
    setManualQuery('');
  };

  return (
    <div className="space-y-4">
      <div id="qr-reader-file" className="hidden" />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div
          id="qr-reader"
          className="w-full min-h-[220px] rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center"
        />
        {cameraError && <p className="text-xs text-rose-500 text-center">{cameraError}</p>}

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={scanning ? stopScanner : startScanner}
            className={`py-2.5 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-1.5 text-white ${
              scanning ? 'bg-rose-600' : 'bg-indigo-600'
            }`}
          >
            {scanning ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            {scanning ? 'Detener' : 'Cámara'}
          </button>

          <button
            onClick={() => galleryInputRef.current?.click()}
            disabled={readingImage}
            className="py-2.5 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 disabled:opacity-60"
          >
            <ImagePlus className="w-4 h-4" />
            {readingImage ? 'Leyendo...' : 'Desde galería'}
          </button>
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryFile}
            className="hidden"
          />
        </div>
      </div>

      {scanResult?.status === 'valid' && (
        <div className="rounded-2xl p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-400 text-emerald-900 dark:text-emerald-100 space-y-3">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <p className="font-bold text-base">Pase válido</p>
              <p className="text-sm font-semibold">{scanResult.guest.name}</p>
              <p className="text-xs opacity-90">
                {scanResult.guest.table ? `Mesa/Zona: ${scanResult.guest.table} · ` : ''}
                Disponibles: {scanResult.remaining} de {scanResult.guest.passes}
              </p>
            </div>
          </div>
          {scanResult.remaining > 1 && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium">Pases que ingresan ahora:</label>
              <input
                type="number"
                min="1"
                max={scanResult.remaining}
                value={partialCount}
                onChange={(e) => setPartialCount(Number(e.target.value) || 1)}
                className="w-16 px-2 py-1 rounded-lg border border-emerald-400 bg-white dark:bg-slate-900 text-sm text-center"
              />
            </div>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => registerCheckIn(scanResult.guest, partialCount)}
              className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium"
            >
              Registrar ingreso ({partialCount})
            </button>
            <button
              onClick={() => setScanResult(null)}
              className="px-3 py-2 rounded-xl border border-emerald-400 text-xs font-medium"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {scanResult?.status === 'used' && (
        <div className="rounded-2xl p-4 bg-amber-50 dark:bg-amber-950/50 border border-amber-400 text-amber-900 dark:text-amber-100 flex items-start gap-2.5">
          <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
          <div>
            <p className="font-bold text-base">QR ya ingresado</p>
            <p className="text-sm font-semibold">{scanResult.guest.name}</p>
            <p className="text-xs mt-0.5">{scanResult.message}</p>
          </div>
        </div>
      )}

      {scanResult?.status === 'invalid' && (
        <div className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/50 border border-rose-400 text-rose-900 dark:text-rose-100 flex items-start gap-2.5">
          <XCircle className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0" />
          <div>
            <p className="font-bold text-base">Código inválido</p>
            <p className="text-xs mt-0.5">{scanResult.message}</p>
          </div>
        </div>
      )}

      {scanResult?.status === 'confirmed' && (
        <div className="rounded-2xl p-4 bg-emerald-600 text-white text-sm font-medium text-center">
          {scanResult.message}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
        <h3 className="text-sm font-semibold">Búsqueda manual</h3>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Escribir nombre del invitado..."
            value={manualQuery}
            onChange={(e) => setManualQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
        </div>
        {manualMatches.length > 0 && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {manualMatches.map((guest) => (
              <div key={guest.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{guest.name}</p>
                  <p className="text-xs text-slate-500">
                    {guest.table ? `${guest.table} · ` : ''}
                    {guest.checkedInCount}/{guest.passes} ingresados
                  </p>
                </div>
                <button
                  onClick={() => evaluateGuest(guest)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium shrink-0"
                >
                  Verificar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
