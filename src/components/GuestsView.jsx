import React, { useMemo, useState } from 'react';
import {
  Plus,
  ListPlus,
  QrCode,
  Trash2,
  Search,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  FileSpreadsheet
} from 'lucide-react';
import { formatEventStats, generateId } from '../utils/storage.js';
import { exportEventAttendanceExcel } from '../utils/exportExcel.js';
import InvitationModal from './InvitationModal.jsx';
import ExcelDirectView from './ExcelDirectView.jsx';
import { buildAttendanceSheetData } from '../utils/excelRows.js';
import ImportGuestsModal from './ImportGuestsModal.jsx';
import { extractTextFromImageWithTesseract } from '../utils/ocrGuests.js';

export default function GuestsView({ event, onUpdateGuests, onGoToEvents }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [openDirectExcel, setOpenDirectExcel] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [copiedId, setCopiedId] = useState('');
  const [exporting, setExporting] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', passes: 1, table: '' });
  const [bulkText, setBulkText] = useState('');

  const guests = event?.guests || [];
  const stats = useMemo(() => formatEventStats(event), [event]);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.table || '').toLowerCase().includes(q) ||
        (g.phone || '').toLowerCase().includes(q)
    );
  }, [guests, search]);

  if (!event) {
    return (
      <div className="text-center py-14 px-4 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Primero crea o selecciona un evento para gestionar invitados.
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

  const handleCopyPhone = async (guest) => {
    const phone = (guest.phone || '').trim();
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(guest.id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      alert(`Número: ${phone}`);
    }
  };

  const handleExportExcel = () => {
    setOpenDirectExcel(true);
  };

  const handleAddGuest = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const newGuest = {
      id: generateId(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      passes: Math.max(1, Number(form.passes) || 1),
      table: form.table.trim(),
      checkedInCount: 0,
      checkIns: []
    };
    onUpdateGuests((prev) => [newGuest, ...prev]);
    setForm({ name: '', phone: '', passes: 1, table: '' });
    setShowAddForm(false);
  };

  const handleBulkImport = (e) => {
    e.preventDefault();
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const imported = lines.map((line) => {
      const parts = line.split(/[,;\t]/).map((p) => p.trim());
      return {
        id: generateId(),
        name: parts[0] || 'Invitado',
        phone: parts[1] || '',
        passes: Math.max(1, parseInt(parts[2], 10) || 1),
        table: parts[3] || '',
        checkedInCount: 0,
        checkIns: []
      };
    });

    onUpdateGuests((prev) => [...imported, ...prev]);
    setBulkText('');
    setShowBulkForm(false);
  };

  const handleDeleteGuest = (guest) => {
    if (confirm(`¿Eliminar a "${guest.name}" de la lista?`)) {
      onUpdateGuests((prev) => prev.filter((g) => g.id !== guest.id));
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-center">
        <div>
          <p className="text-sm font-bold">{stats.totalGuests}</p>
          <p className="text-[11px] text-slate-500">Invitados</p>
        </div>
        <div>
          <p className="text-sm font-bold">{stats.totalPasses}</p>
          <p className="text-[11px] text-slate-500">Pases</p>
        </div>
        <div>
          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
            {stats.checkedInPasses}
          </p>
          <p className="text-[11px] text-slate-500">Ingresados</p>
        </div>
        <div>
          <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
            {stats.pendingPasses}
          </p>
          <p className="text-[11px] text-slate-500">Pendientes</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          onClick={() => {
            setShowAddForm((v) => !v);
            setShowBulkForm(false);
          }}
          className="inline-flex items-center justify-center gap-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-medium"
        >
          <Plus className="w-4 h-4" />
          Agregar
        </button>
        <button
          onClick={() => {
            setShowBulkForm((v) => !v);
            setShowAddForm(false);
          }}
          className="inline-flex items-center justify-center gap-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
        >
          <ListPlus className="w-4 h-4" />
          Masiva
            </button>
            <button
              type="button"
              onClick={() => {
                setShowImportModal(true);
                setShowAddForm(false);
                setShowBulkForm(false);
              }}
              className="inline-flex items-center justify-center gap-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-medium"
            >
              Foto
            </button>
            <button
              type="button"
              onClick={() => {
                setShowImportModal(true);
                setShowAddForm(false);
                setShowBulkForm(false);
              }}
              className="inline-flex items-center justify-center gap-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-medium"
            >
              Foto
        </button>
        <button
          onClick={handleExportExcel}
          disabled={exporting}
          className="inline-flex items-center justify-center gap-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-medium disabled:opacity-60"
        >
          <FileSpreadsheet className="w-4 h-4" />
          {exporting ? '...' : 'Excel'}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddGuest}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5"
        >
          <input
            type="text"
            required
            placeholder="Nombre completo o familia"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="tel"
              placeholder="Teléfono (WhatsApp)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
            <input
              type="number"
              min="1"
              max="50"
              placeholder="Pases"
              value={form.passes}
              onChange={(e) => setForm({ ...form, passes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <input
            type="text"
            placeholder="Mesa / Zona (ej. Mesa 4)"
            value={form.table}
            onChange={(e) => setForm({ ...form, table: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
          >
            Guardar invitado
          </button>
        </form>
      )}

      {showBulkForm && (
        <form
          onSubmit={handleBulkImport}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Un invitado por línea con el formato: <b>Nombre, Teléfono, Pases, Mesa</b>
          </p>
          <textarea
            rows={4}
            placeholder={'Familia Pérez, 70012345, 4, Mesa 1\nMaría Gómez, 71122334, 2, VIP'}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
          >
            Importar lista
          </button>
        </form>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Buscar por nombre, mesa o teléfono..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm"
        />
      </div>

      {filteredGuests.length === 0 ? (
        <p className="text-center text-sm text-slate-500 py-8">No hay invitados para mostrar.</p>
      ) : (
        <div className="space-y-2.5">
          {filteredGuests.map((guest) => {
            const done = guest.checkedInCount >= guest.passes;
            const partial = guest.checkedInCount > 0 && !done;
            const isCopied = copiedId === guest.id;
            return (
              <div
                key={guest.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-semibold text-sm truncate">{guest.name}</p>
                    {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                    {partial && <Clock className="w-4 h-4 text-amber-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {guest.table ? `${guest.table} · ` : ''}
                    Pases: {guest.checkedInCount}/{guest.passes}
                    {guest.phone ? ` · ${guest.phone}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {guest.phone && (
                    <button
                      onClick={() => handleCopyPhone(guest)}
                      title="Copiar número"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedGuest(guest)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-xs font-medium"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    Pase
                  </button>
                  <button
                    onClick={() => handleDeleteGuest(guest)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    aria-label="Eliminar invitado"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

{showImportModal && (
        <ImportGuestsModal
          event={event}
          onClose={() => setShowImportModal(false)}
          extractGuestsByImage={extractTextFromImageWithTesseract}
          onImportGuests={async (newGuests) => {
            const created = newGuests.map((g) => ({
              id: generateId(),
              name: g.name,
              phone: g.phone || '',
              passes: Math.max(1, Number(g.passes) || 1),
              table: String(g.table ?? '').trim(),
              checkedInCount: 0,
              checkIns: [],
            }));
            onUpdateGuests((prev) => [...created, ...prev]);
          }}
        />
      )}


{openDirectExcel && (
        <ExcelDirectView
          title={`Asistencia — ${event?.name || 'Evento'}`}
          excelUrl={event?.excelUrl}
          fallbackData={!event?.excelUrl ? buildAttendanceSheetData(event) : undefined}
          onDownload={() => exportEventAttendanceExcel(event)}
          onBack={() => setOpenDirectExcel(false)}
        />
      )}

                        {selectedGuest && (
        <InvitationModal
          event={event}
          guest={selectedGuest}
          onClose={() => setSelectedGuest(null)}
        />
      )}
    </div>
  );
}
