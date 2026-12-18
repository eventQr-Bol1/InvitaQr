export const APP_MODE =
  import.meta.env.VITE_APP_MODE === 'client' ? 'client' : 'admin';

export const isClientApp = APP_MODE === 'client';
export const CLIENT_EVENT_STORAGE_KEY = 'invitaqr_client_event_id';

export function getSavedClientEventId() {
  try {
    return localStorage.getItem(CLIENT_EVENT_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedClientEventId(eventId) {
  try {
    if (eventId) {
      localStorage.setItem(CLIENT_EVENT_STORAGE_KEY, String(eventId));
    } else {
      localStorage.removeItem(CLIENT_EVENT_STORAGE_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento en entornos restringidos
  }
}
