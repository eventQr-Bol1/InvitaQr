import { supabase, isCloudConfigured } from './supabaseClient';

export async function signInWithEmail(email, password) {
  if (!isCloudConfigured) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOutAccount() {
  if (!isCloudConfigured) return;
  await supabase.auth.signOut();
}

export async function fetchHubState() {
  if (!isCloudConfigured) return null;
  const [venuesRes, hallsRes, eventsRes, guestsRes, checkinsRes] = await Promise.all([
    supabase.from('venues').select('*').order('name'),
    supabase.from('halls').select('*').order('name'),
    supabase.from('events').select('*').order('created_at', { ascending: false }),
    supabase.from('guests').select('*'),
    supabase.from('checkins').select('*').order('created_at', { ascending: false }),
  ]);
  for (const r of [venuesRes, hallsRes, eventsRes, guestsRes, checkinsRes]) {
    if (r.error) throw r.error;
  }
  return {
    venues: venuesRes.data || [],
    halls: hallsRes.data || [],
    events: eventsRes.data || [],
    guests: guestsRes.data || [],
    checkins: checkinsRes.data || [],
  };
}

export async function registerCheckin({ eventId, guestId, passesUsed = 1, staffId = '', deviceId = '' }) {
  if (!isCloudConfigured) throw new Error('Sin conexión al centro en la nube.');
  const { data, error } = await supabase
    .from('checkins')
    .insert({
      event_id: eventId,
      guest_id: guestId,
      passes_used: Math.max(1, Number(passesUsed) || 1),
      staff_id: staffId || null,
      device_id: deviceId || 'android',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export function subscribeHubChanges(onChange) {
  if (!isCloudConfigured) return () => {};
  const channel = supabase
    .channel('invita-qr-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'checkins' }, (payload) => onChange?.({ table: 'checkins', payload }))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'guests' }, (payload) => onChange?.({ table: 'guests', payload }))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, (payload) => onChange?.({ table: 'events', payload }))
    .subscribe();
  return () => supabase.removeChannel(channel);
}
