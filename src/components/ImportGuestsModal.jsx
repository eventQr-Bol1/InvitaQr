import { fetchGuestsFromExcelUrl } from '../utils/importExcelFromUrl.js';
import React, { useState, useRef } from 'react';
import { X, Camera, Plus, Trash2, Check } from 'lucide-react';
import { imageFileToCompressedDataUrl } from '../utils/imageCompressor.js';
import { parseOcrLines, normalizePhone } from '../utils/guestListParser.js';

async function defaultExtractGuests(dataUrl) {
  throw new Error(
    'Conecta defaultExtractGuests a tu endpoint de visión/OCR o pasa extractGuestsByImage por prop.'
  );
}

export default function ImportGuestsModal({
  event,
  onClose,
  onImportGuests,
  extractGuestsByImage = defaultExtractGuests,
}) {
  const docInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [rows, setRows] = useState([]);
  const [showExcelUrl, setShowExcelUrl] = useState(false);
  const [excelUrl, setExcelUrl] = useState('');
  const [loadingExcelUrl, setLoadingExcelUrl] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setLoading(true);
    try {
      const compressed = await imageFileToCompressedDataUrl(file);
      setPreviewUrl(compressed);

      const extracted = await extractGuestsByImage(compressed);
      if (typeof extracted === 'string') {
        setRawText(extracted);
        setRows(parseOcrLines(extracted));
      } else if (Array.isArray(extracted)) {
        setRows(
          extracted.map((item, idx) => ({
            tempId: `row-${Date.now()}-${idx}`,
            name: String(item.name || '').trim(),
            passes: Math.max(1, Number(item.passes) || 1),
            phone: normalizePhone(item.phone || ''),
            selected: Boolean(item.name),
          }))
        );
      }
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo procesar la foto');
    } finally {
      setLoading(false);
    }
  };

  const parseCsvRows = (text) => {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return lines.slice(1).map((line, idx) => {
      const sep = line.includes(';') ? ';' : ',';
      const cols = line.split(sep).map((c) => c.replace(/^"|"$/g, '').trim());
      const name = cols[0] || '';
      if (!name) return null;
      return {
        tempId: `csv-${Date.now()}-${idx}`,
        name,
        passes: Math.max(1, Number((cols[3] || '1').replace(/[^\d]/g, '')) || 1),
        phone: normalizePhone(cols[1] || ''),
        table: cols[2] || '',
        selected: true,
      };
    }).filter(Boolean);
  };

  const handleDocChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.csv')) {
        const text = await file.text();
        const parsed = parseCsvRows(text);
        if (!parsed.length) throw new Error('El CSV no tiene invitados válidos.');
        setRows((prev) => [...prev, ...parsed]);
        return;
      }
      const { parseXlsxFileToTable } = await import('../utils/readXlsxFile.js');
      if (typeof parseXlsxFileToTable !== 'function') {
        throw new Error('No se encontró lector de Excel.');
      }
      const { columns = [], rows: rawMatrix = [] } = await parseXlsxFileToTable(file);
      const normCols = columns.map((c) => String(c || '').trim().toLowerCase());
      const findCol = (names, fallbackIdx) => {
        const i = normCols.findIndex((c) => names.includes(c));
        return i >= 0 ? i : fallbackIdx;
      };
      const idxName = findCol(['name', 'nombre', 'invitado'], 0);
      const idxPhone = findCol(['phone', 'telefono', 'teléfono', 'celular'], 1);
      const idxTable = findCol(['table', 'mesa', 'zona'], 2);
      const idxPasses = findCol(['passes', 'pases', 'boletos'], 3);
      const mapped = rawMatrix.map((r, idx) => {
        const name = String(r?.[idxName] ?? '').trim();
        if (!name) return null;
        const rawPasses = String(r?.[idxPasses] ?? '1').replace(/[^\d]/g, '');
        return {
          tempId: `doc-${Date.now()}-${idx}`,
          name,
          passes: Math.max(1, Number(rawPasses) || 1),
          phone: normalizePhone(String(r?.[idxPhone] ?? '').trim()),
          table: String(r?.[idxTable] ?? '').trim(),
          selected: true,
        };
      }).filter(Boolean);
      if (!mapped.length) throw new Error('No se encontraron invitados en el archivo.');
      setRows((prev) => [...prev, ...mapped]);
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo leer el documento.');
    } finally {
      setLoading(false);
    }
  };

  const handleReparseRawText = () => {
    setRows(parseOcrLines(rawText));
  };

  const updateRow = (tempId, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r.tempId === tempId ? { ...r, [field]: value } : r))
    );
  };

  const addEmptyRow = () => {
    setRows((prev) => [
      ...prev,
      {
        tempId: `row-${Date.now()}-${prev.length}`,
        name: '',
        passes: 1,
        phone: '',
        selected: true,
      },
    ]);
  };

  const removeRow = (tempId) => {
    setRows((prev) => prev.filter((r) => r.tempId !== tempId));
  };

  const handleOpenExcelPaste = async () => {
    setShowExcelUrl(true);
    setErrorMsg('');
    try {
      if (navigator?.clipboard?.readText) {
        const clip = (await navigator.clipboard.readText() || '').trim();
        if (clip) setExcelUrl(clip);
      }
    } catch (_) {}
  };

  const handleFetchExcelUrl = async () => {
    if (!excelUrl.trim()) {
      setErrorMsg('Pega primero el enlace del Excel.');
      return;
    }
    setLoadingExcelUrl(true);
    setErrorMsg('');
    try {
      const imported = await fetchGuestsFromExcelUrl(excelUrl.trim());
      setRows(imported.map((item, idx) => ({
        tempId: `url-${Date.now()}-${idx}`,
        name: item.name,
        passes: Math.max(1, Number(item.passes) || 1),
        phone: normalizePhone(item.phone || ''),
        table: String(item.table || '').trim(),
        selected: true,
      })));
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo leer el enlace de Excel.');
    } finally {
      setLoadingExcelUrl(false);
    }
  };

  const handleConfirmImport = async () => {
    const validGuests = rows
      .filter((r) => r.selected && r.name.trim())
      .map((r) => ({
        name: r.name.trim(),
        passes: Math.max(1, Number(r.passes) || 1),
        phone: normalizePhone(r.phone),
          table: String(r.table ?? '').trim(),
      }));

    if (validGuests.length === 0) {
      setErrorMsg('Selecciona al menos un invitado con nombre válido.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      await onImportGuests(validGuests);
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudieron guardar los invitados');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Importar lista física — {event?.name || 'Evento'}
            </h2>
            <p className="text-xs text-slate-400">
              Sube o toma una foto de la lista y revisa nombre, pases y teléfono
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-5 text-center transition hover:border-indigo-500">
          <Camera className="mb-2 h-6 w-6 text-indigo-400" />
          <span className="text-sm font-medium text-white">
            Tomar foto o elegir imagen de la lista
          </span>
          <span className="mt-1 text-xs text-slate-400">
            Asegúrate de que nombres, pases y números se lean con claridad
          </span>
          <input
            type="file"
            accept="image/*,.xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
        <input
          ref={docInputRef}
          type="file"
          accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
          onChange={handleDocChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {previewUrl && (
          <div className="mt-4">
            <p className="mb-1.5 text-xs text-slate-400">Vista previa:</p>
            <img
              src={previewUrl}
              alt="Lista física"
              className="max-h-48 w-full rounded-xl border border-slate-800 object-contain bg-slate-950"
            />
          </div>
        )}

        {rawText && (
          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs text-slate-400">Texto detectado (opcional ajustar):</label>
              <button
                type="button"
                onClick={handleReparseRawText}
                className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                Reprocesar líneas
              </button>
            </div>
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-200"
            />
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Invitados detectados ({rows.filter((r) => r.selected).length} seleccionados)
            </span>
            <button
              type="button"
              onClick={addEmptyRow}
              className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-white hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Agregar fila</span>
            </button>
          </div>

      <div className="mb-3 space-y-2">
        <button
          type="button"
          onClick={handleOpenExcelPaste}
          className="w-full rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300"
        >
          Pegar enlace Excel
        </button>
        {showExcelUrl && (
          <div className="flex gap-2">
            <input
              type="url"
              value={excelUrl}
              onChange={(e) => setExcelUrl(e.target.value)}
              placeholder="Pega aquí el enlace de Excel o Google Sheets"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              disabled={loadingExcelUrl}
              onClick={handleFetchExcelUrl}
              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {loadingExcelUrl ? 'Jalando...' : 'Jalar'}
            </button>
          </div>
        )}
      </div>
          {rows.map((row) => (
            <div
              key={row.tempId}
              className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
            >
              <input
                type="checkbox"
                checked={row.selected}
                onChange={(e) => updateRow(row.tempId, 'selected', e.target.checked)}
                className="col-span-1 h-4 w-4 accent-indigo-500"
              />
              <input
                type="text"
                placeholder="Nombre completo"
                value={row.name}
                onChange={(e) => updateRow(row.tempId, 'name', e.target.value)}
                className="col-span-5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                min={1}
                placeholder="Pases"
                value={row.passes}
                onChange={(e) => updateRow(row.tempId, 'passes', Number(e.target.value) || 1)}
                className="col-span-2 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-white"
              />
              <input
                type="tel"
                placeholder="Teléfono"
                value={row.phone}
                onChange={(e) => updateRow(row.tempId, 'phone', e.target.value)}
                className="col-span-3 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => removeRow(row.tempId)}
                className="col-span-1 flex justify-center text-slate-400 hover:text-rose-400"
                aria-label="Eliminar fila"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => docInputRef.current?.click()}
          className="mr-auto rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200"
        >
          Subir documento
        </button>
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200"
        >
          Cámara
        </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleConfirmImport}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            <span>{loading ? 'Procesando...' : 'Guardar invitados'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
