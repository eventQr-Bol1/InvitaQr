import React, { useEffect, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { parseXlsxFileToTable } from '../utils/readXlsxFile.js';

export default function ExcelDirectView({
  excelUrl,
  fallbackData,
  title = 'Excel',
  onDownload,
  onBack,
}) {
  const [columns, setColumns] = useState(fallbackData?.columns || []);
  const [rows, setRows] = useState(fallbackData?.rows || []);
  const [loading, setLoading] = useState(Boolean(excelUrl));
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!excelUrl) return;
      setLoading(true);
      setError('');
      try {
        const res = await fetch(excelUrl);
        if (!res.ok) throw new Error('No se pudo cargar el Excel');
        const blob = await res.blob();
        const file = new File([blob], 'archivo.xlsx');
        const parsed = await parseXlsxFileToTable(file);
        if (active) {
          setColumns(parsed.columns);
          setRows(parsed.rows);
        }
      } catch (e) {
        if (active) setError(e?.message || 'Error al abrir el Excel');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [excelUrl]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver</span>
        </button>
        <span className="truncate px-2 text-sm font-semibold">{title}</span>
        {onDownload ? (
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
          >
            <Download className="h-4 w-4" />
            <span>.xlsx</span>
          </button>
        ) : (
          <span className="w-12" />
        )}
      </div>

      {loading && (
        <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
          Abriendo Excel...
        </div>
      )}

      {!loading && error && (
        <div className="p-4 text-sm text-rose-300">{error}</div>
      )}

      {!loading && !error && (
        <div className="flex-1 overflow-auto p-2">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-slate-800">
              <tr>
                {columns.map((col, i) => (
                  <th key={i} className="whitespace-nowrap border border-slate-700 px-3 py-2">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="odd:bg-slate-900 even:bg-slate-950">
                  {r.map((cell, ci) => (
                    <td key={ci} className="whitespace-nowrap border border-slate-800 px-3 py-1.5">
                      {cell ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

