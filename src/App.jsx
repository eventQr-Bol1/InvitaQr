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

  const handleUnlockStaffCode = (rawCode) => {
    if (!match) return false;
    setStaffSession({
      label: match.codeEntry.label || match.codeEntry.code,
      eventId: match.event.id,
    });
    setActiveEventId(match.event.id);
    setStaffGateOpen(false);
    setTab('scanner');
    return true;
  };
  const handleExitStaffSession = () => {
    setStaffSession(null);
    setStaffGateOpen(false);
  };
  const activeEvent = useMemo(
    () => events.find((e) => e.id === activeEventId) || events[0] || null,
    [events, activeEventId]
  );

  const lockedEvent = useMemo(() => {
    if (!staffSession) return activeEvent;
    return events.find((e) => e.id === staffSession.eventId) || activeEvent;
  }, [staffSession, events, activeEvent]);
