const EVENTS_KEY = 'invitaqr_events_v1';
const ACTIVE_EVENT_KEY = 'invitaqr_active_event_v1';
const THEME_KEY = 'invitaqr_theme_v1';

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function loadEvents() {
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEvents(events) {
  try {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(Array.isArray(events) ? events : []));
  } catch {
    // Ignorar errores de cuota o almacenamiento restringido
  }
}

export function loadActiveEventId() {
  try {
    return localStorage.getItem(ACTIVE_EVENT_KEY) || '';
  } catch {
    return '';
  }
}

export function saveActiveEventId(eventId) {
  try {
    if (eventId) {
      localStorage.setItem(ACTIVE_EVENT_KEY, String(eventId));
    } else {
      localStorage.removeItem(ACTIVE_EVENT_KEY);
    }
  } catch {
    // Ignorar errores de cuota o almacenamiento restringido
  }
}

export function loadTheme() {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (!raw) return 'light';
    if (raw === 'dark' || raw === 'light') return raw;
    const parsed = JSON.parse(raw);
    return parsed === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme) {
  try {
    const value = theme === 'dark' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, JSON.stringify(value));
  } catch {
    // Ignorar errores de cuota o almacenamiento restringido
  }
}

export function formatEventStats(event) {
  const guests = event?.guests || [];
  const totalGuests = guests.length;
  const totalPasses = guests.reduce((sum, g) => sum + Number(g.passes || 1), 0);
  const checkedInPasses = guests.reduce((sum, g) => sum + Number(g.checkedInCount || 0), 0);
  const pendingPasses = Math.max(0, totalPasses - checkedInPasses);
  return { totalGuests, totalPasses, checkedInPasses, pendingPasses };
}

export function buildQrPayload(eventId, guestId) {
  return JSON.stringify({ app: 'InvitaQR', eventId, guestId });
}

export function parseQrPayload(text) {
  try {
    const data = JSON.parse(text);
    if (data && data.app === 'InvitaQR' && data.eventId && data.guestId) {
      return { eventId: data.eventId, guestId: data.guestId };
    }
    return null;
  } catch {
    return null;
  }
}
