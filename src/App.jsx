import { supabase } from './utils/supabaseClient';
import { isClientApp, CLIENT_EVENT_STORAGE_KEY } from './utils/appMode';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Users, ScanLine, Sun, Moon, Download, Upload } from 'lucide-react';
import EventsView from './components/EventsView.jsx';
import GuestsView from './components/GuestsView.jsx';
import ScannerView from './components/ScannerView.jsx';
import {
  loadActiveEventId,
  loadEvents,
  loadTheme,
  saveActiveEventId,
  saveEvents,
  saveTheme
} from './utils/storage.js';
import StaffCodeGate from './components/StaffCodeGate.jsx';
import { findEventByStaffCode, normalizeStaffCode } from './utils/staffAccess.js';


export default function App() {
  const [events, setEvents] = useState(() => loadEvents());
  const [activeEventId, setActiveEventId] = useState(() => {
    const savedId = loadActiveEventId();
    const initialEvents = loadEvents();
    if (savedId && initialEvents.some((e) => e.id === savedId)) return savedId;
    return initialEvents[0]?.id || '';
  });
  const [tab, setTab] = useState('events');
  const [theme, setTheme] = useState(() => loadTheme());
  const [staffSession, setStaffSession] = useState(null);
  const [staffGateOpen, setStaffGateOpen] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    saveEvents(events);
  }, [events]);

  useEffect(() => {
    saveActiveEventId(activeEventId);
  }, [activeEventId]);

  useEffect(() => {
    saveTheme(theme);
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  const handleExitStaffSession = () => {
    setStaffSession(null);
    setStaffGateOpen(false);
  };
  const handleUnlockStaffCode = (rawCode) => {
    const match = findEventByStaffCode(events, rawCode);
    if (!match) return false;
    setStaffSession({
      code: normalizeStaffCode(match.codeEntry.code),
      label: match.codeEntry.label || match.codeEntry.code,
      eventId: match.event.id,
    });
    setActiveEventId(match.event.id);
    setStaffGateOpen(false);
    setTab('scanner');
    return true;
  };

  const activeEvent = useMemo(
    () => events.find((e) => e.id === activeEventId) || events[0] || null,
    [events, activeEventId]
  );

  const lockedEvent = useMemo(() => {
    if (!staffSession) return activeEvent;
    return events.find((e) => e.id === staffSession.eventId) || activeEvent;
  }, [staffSession, events, activeEvent]);

  const handleSaveEvent = (eventData) => {
    const staffCodeVal = eventData.staff_code ?? eventData.staffCode ?? null;
    const normalizedEvent = { ...eventData, staffCode: staffCodeVal || '', staff_code: staffCodeVal };
    setEvents((prev) => {
      const exists = prev.some((e) => e.id === normalizedEvent.id);
      if (exists) return prev.map((e) => (e.id === normalizedEvent.id ? { ...e, ...normalizedEvent } : e));
      return [{ ...normalizedEvent, guests: [] }, ...prev];
    });
    setActiveEventId(normalizedEvent.id);
    if (supabase && normalizedEvent.id) {
      supabase.from('events').upsert({
        id: normalizedEvent.id,
        name: normalizedEvent.name ?? '',
        type: normalizedEvent.type ?? null,
        date: normalizedEvent.date ?? null,
        time: normalizedEvent.time ?? null,
        location: normalizedEvent.location ?? null,
        venue_id: normalizedEvent.venue_id ?? normalizedEvent.venueId ?? null,
        hall_id: normalizedEvent.hall_id ?? normalizedEvent.hallId ?? null,
        staff_code: staffCodeVal,
      }, { onConflict: 'id' }).then(({ error }) => { if (error) console.warn('Sync event upsert warning:', error.message); });
    }
  };
  const handleJoinEvent = (matchedEv) => {
    if (!matchedEv?.id) return;
    handleSaveEvent(matchedEv);
    setTab('guests');
  };

  const handleDeleteEvent = (id) => {
    setEvents((prev) => {
      const next = prev.filter((e) => e.id !== id);
      if (activeEventId === id) setActiveEventId(next[0]?.id || '');
      return next;
    });
  };

  const handleUpdateGuests = (eventId, updater) => {
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const currentGuests = ev.guests || [];
        const nextGuests = typeof updater === 'function' ? updater(currentGuests) : updater;
        return { ...ev, guests: nextGuests };
      })
    );
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      events
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invitaqr-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.events)) {
          alert('El archivo JSON no tiene un formato válido.');
          return;
        }
        setEvents(parsed.events);
        setActiveEventId(parsed.events[0]?.id || '');
        alert('Respaldo importado correctamente.');
      } catch {
        alert('Error al leer el archivo de respaldo.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
            InvitaQR
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[190px]">
            {activeEvent ? activeEvent.name : 'Sin evento seleccionado'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleExportBackup}
            title="Exportar respaldo JSON"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Importar respaldo JSON"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="w-4 h-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportBackup}
            className="hidden"
          />
          <button
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title="Cambiar tema"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 pt-4 pb-24 max-w-2xl w-full mx-auto">
        {tab === 'events' && (
          <EventsView
            events={events}
            activeEventId={activeEvent?.id || ''}
            onSelectEvent={(id) => {
              setActiveEventId(id);
              setTab('guests');
            }}
            onSaveEvent={handleSaveEvent}
            onJoinEvent={handleJoinEvent}
            onDeleteEvent={handleDeleteEvent}
          />
        )}

        {tab === 'guests' && (
          <GuestsView
            event={activeEvent}
            onUpdateGuests={(updater) => activeEvent && handleUpdateGuests(activeEvent.id, updater)}
            onGoToEvents={() => setTab('events')}
          />
        )}

        {tab === 'scanner' && (
          <ScannerView
            event={activeEvent}
            onUpdateGuests={(updater) => activeEvent && handleUpdateGuests(activeEvent.id, updater)}
            onGoToEvents={() => setTab('events')}
          />
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-2xl mx-auto grid grid-cols-3">
          <button
            onClick={() => setTab('events')}
            className={`py-2.5 flex flex-col items-center gap-1 text-xs font-medium ${
              tab === 'events'
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span>Eventos</span>
          </button>
          <button
            onClick={() => setTab('guests')}
            className={`py-2.5 flex flex-col items-center gap-1 text-xs font-medium ${
              tab === 'guests'
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Users className="w-5 h-5" />
            <span>Invitados</span>
          </button>
          <button
            onClick={() => setTab('scanner')}
            className={`py-2.5 flex flex-col items-center gap-1 text-xs font-medium ${
              tab === 'scanner'
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ScanLine className="w-5 h-5" />
            <span>Escáner</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
