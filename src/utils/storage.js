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
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveEvents(events) {
  localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
}

export function loadActiveEventId() {
  return localStorage.getItem(ACTIVE_EVENT_KEY) || '';
}

export function saveActiveEventId(id) {
  if (id) localStorage.setItem(ACTIVE_EVENT_KEY, id);
  else localStorage.removeItem(ACTIVE_EVENT_KEY);
}

export function loadTheme() {
  return localStorage.getItem(THEME_KEY) || 'light';
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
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
