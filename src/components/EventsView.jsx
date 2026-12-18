import { isClientApp } from '../utils/appMode';
import React, { useState } from 'react';
import StaffLinkModal, { generateStaffPin } from './StaffLinkModal';
import StaffJoinModal from './StaffJoinModal';
import {
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Clock,
  CalendarDays,
  Users,
  FileSpreadsheet
} from 'lucide-react';
import { formatEventStats, generateId } from '../utils/storage.js';
import { exportEventAttendanceExcel } from '../utils/exportExcel.js';

const EVENT_TYPES = ['Matrimonio', 'Graduación', 'Cumpleaños', 'Otro'];

const EMPTY_FORM = {
  id: '',
  name: '',
  type: 'Matrimonio',
  date: '',
  time: '',
  location: '',
  staffCode: '',
};

export default function EventsView({
  events,
  activeEventId,
  onSelectEvent,
  onSaveEvent,
  onJoinEvent,
  onDeleteEvent
}) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [exportingId, setExportingId] = useState('');
  const [staffLinkEvent, setStaffLinkEvent] = useState(null);
  const canManageEvents = !isClientApp;
  const [joinModalOpen, setJoinModalOpen] = useState(false);

  const openNew = () => {
    setForm({ ...EMPTY_FORM, id: generateId() });
    setShowForm(true);
  };

  const openEdit = (ev) => {
    setForm({
      id: ev.id,
      name: ev.name,
      type: ev.type,
      date: ev.date,
      time: ev.time,
      location: ev.location
    });
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSaveEvent({
      ...form,
      name: form.name.trim(),
      location: form.location.trim()
    });
    setShowForm(false);
    setForm(EMPTY_FORM);
  };

  const handleDelete = (ev) => {
    if (confirm(`¿Eliminar el evento "${ev.name}" y todos sus invitados?`)) {
      onDeleteEvent(ev.id);
    }
  };

  const handleExport = async (ev) => {
    setExportingId(ev.id);
    try {
      await exportEventAttendanceExcel(ev);
    } catch (err) {
      if (!String(err).toLowerCase().includes('cancel')) {
        alert('No se pudo exportar el archivo Excel del evento.');
      }
    } finally {
      setExportingId('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Mis eventos</h2>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
              <button
                type="button"
                onClick={() => setJoinModalOpen(true)}
                className="rounded-xl border border-emerald-500/50 bg-emerald-600/20 px-3 py-2 text-xs font-semibold text-emerald-200"
              >
                Escanear / PIN
              </button>
          Nuevo evento
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm"
        >
          <h3 className="text-sm font-semibold">
            {events.some((e) => e.id === form.id) ? 'Editar evento' : 'Crear evento'}
          </h3>
          <input
            type="text"
            required
            placeholder="Nombre del evento (ej. Boda Ana y Luis)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
            <input
              type="time"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
          <input
            type="text"
            placeholder="Ubicación / Salón"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
            >
              Guardar
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {events.length === 0 ? (
        <div className="text-center py-14 px-4 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
          <CalendarDays className="w-10 h-10 mx-auto text-slate-400 mb-2" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Aún no tienes eventos creados. Toca "Nuevo evento" para empezar.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => {
            const stats = formatEventStats(ev);
            const isActive = ev.id === activeEventId;
            const isExporting = exportingId === ev.id;
            return (
              <div
                key={ev.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl p-4 border shadow-sm transition ${
                  isActive
                    ? 'border-indigo-500 ring-1 ring-indigo-500/30'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => onSelectEvent(ev.id)}
                    className="text-left flex-1 min-w-0"
                  >
                    <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mb-1">
                      {ev.type}
                    </span>
                    <h3 className="font-semibold text-base truncate">{ev.name}</h3>
                    <div className="mt-1 space-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {(ev.date || ev.time) && (
                        <p className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {ev.date || 'Sin fecha'} {ev.time ? `· ${ev.time}` : ''}
                          </span>
                        </p>
                      )}
                      {ev.location && (
                        <p className="flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{ev.location}</span>
                        </p>
                      )}
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(ev)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label="Editar evento"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(ev)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      aria-label="Eliminar evento"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                <button
                  type="button"
                  onClick={() => {
                    const ensuredCode = ev.staffCode || ev.staff_code || generateStaffPin(6);
                    const updatedEv = { ...ev, staffCode: ensuredCode, staff_code: ensuredCode };
                    if (!ev.staffCode && !ev.staff_code && typeof onSaveEvent === 'function') {
                      onSaveEvent(updatedEv);
                    }
                    setStaffLinkEvent(updatedEv);
                  }}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                  title="Vincular trabajadores por PIN o QR"
                >
                  Staff / QR
                </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
                  <div>
                    <p className="text-sm font-bold">{stats.totalGuests}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Invitados</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold">{stats.totalPasses}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Pases</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {stats.checkedInPasses}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Ingresados</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {stats.pendingPasses}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Pendientes</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3">
                  <button
                    onClick={() => onSelectEvent(ev.id)}
                    className="py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Invitados
                  </button>
                  <button
                    onClick={() => handleExport(ev)}
                    disabled={isExporting}
                    className="py-2 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {isExporting ? 'Generando...' : 'Excel ✅/🚫'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <StaffJoinModal
        open={joinModalOpen}
        events={events}
        onClose={() => setJoinModalOpen(false)}
        onJoinEvent={(matchedEv) => {
          setJoinModalOpen(false);
          if (typeof onJoinEvent === 'function') { onJoinEvent(matchedEv); } else if (typeof onSelectEvent === 'function') { onSelectEvent(matchedEv.id); }
        }}
      />
      <StaffLinkModal
        open={Boolean(staffLinkEvent)}
        event={staffLinkEvent}
        onClose={() => setStaffLinkEvent(null)}
        onRegeneratePin={(eventId, newPin) => {
          const currentEv = events.find((e) => e.id === eventId);
          if (currentEv && typeof onSaveEvent === 'function') {
            onSaveEvent({ ...currentEv, staffCode: newPin, staff_code: newPin });
          }
          setStaffLinkEvent((prev) => (prev && prev.id === eventId ? { ...prev, staffCode: newPin, staff_code: newPin } : prev));
        }}
      />
    </div>
  );
}
