import React, { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { CalendarPlus, UserPlus, QrCode, ScanLine, KeyRound, Copy, Check, Trash2 } from "lucide-react";

const STORAGE_KEY = "invitaqr_admin_suite_v1";
const genPin = () => String(Math.floor(100000 + Math.random() * 900000));
const makeUrl = (eventId, pin) => {
  const u = new URL(import.meta.env.VITE_STAFF_APP_URL || `${window.location.origin}/staff`, window.location.origin);
  u.searchParams.set("eventId", eventId);
  u.searchParams.set("pin", pin);
  return u.toString();
};

export default function AdminSuite({ supabaseClient = null }) {
  const [tab, setTab] = useState("eventos");
  const [events, setEvents] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch (_) { return []; }
  });
  const [evId, setEvId] = useState(() => events[0]?.id || "");
  const [evName, setEvName] = useState("");
  const [evDate, setEvDate] = useState("");
  const [gName, setGName] = useState("");
  const [gPhone, setGPhone] = useState("");
  const [passes, setPasses] = useState(1);
  const [scan, setScan] = useState(null);
  const [copied, setCopied] = useState("");
  const scannerRef = useRef(null);

  useEffect(() => {
    if (!events.length) {
      const init = [{ id: "evt-1", name: "Evento Principal", date: "2026-12-31", staffPin: genPin(), guests: [] }];
      setEvents(init); setEvId(init[0].id);
    } else if (!evId) setEvId(events[0].id);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(events)); } catch (_) {}
  }, [events, evId]);

  const active = useMemo(() => events.find((e) => e.id === evId) || events[0], [events, evId]);
  const staffUrl = active ? makeUrl(active.id, active.staffPin) : "";

  useEffect(() => {
    if (tab !== "escanear") return;
    const s = new Html5QrcodeScanner("invitaqr-reader", { fps: 10, qrbox: { width: 240, height: 240 } }, false);
    scannerRef.current = s;
    s.render((txt) => {
      let data = { raw: txt };
      try { data = JSON.parse(txt); } catch (_) {}
      setScan({ data, time: new Date().toLocaleTimeString() });
      if (data?.eventId && data?.guestId) {
        setEvents((prev) => prev.map((e) => e.id !== data.eventId ? e : {
          ...e, guests: e.guests.map((g) => g.id === data.guestId ? { ...g, checkedIn: true } : g)
        }));
      }
    }, () => {});
    return () => { s.clear().catch(() => {}); };
  }, [tab]);

  const copy = async (val, k) => {
    try { await navigator.clipboard.writeText(val); setCopied(k); setTimeout(() => setCopied(""), 1500); } catch (_) {}
  };

  const addEvent = async (e) => {
    e.preventDefault();
    if (!evName.trim()) return;
    const item = { id: `evt-${Date.now()}`, name: evName.trim(), date: evDate || "2026-12-31", staffPin: genPin(), guests: [] };
    setEvents((p) => [item, ...p]); setEvId(item.id); setEvName(""); setEvDate("");
    if (supabaseClient) await supabaseClient.from("events").insert({ id: item.id, name: item.name, event_date: item.date, staff_pin: item.staffPin });
  };

  const addGuest = async (e) => {
    e.preventDefault();
    if (!active || !gName.trim()) return;
    const id = `gst-${Date.now()}`, qty = Math.max(1, Number(passes) || 1);
    const guest = { id, name: gName.trim(), phone: gPhone.trim(), passes: qty, checkedIn: false, qr: JSON.stringify({ eventId: active.id, guestId: id, passes: qty }) };
    setEvents((p) => p.map((ev) => ev.id === active.id ? { ...ev, guests: [guest, ...ev.guests] } : ev));
    setGName(""); setGPhone(""); setPasses(1);
    if (supabaseClient) await supabaseClient.from("guests").insert({ id, event_id: active.id, name: guest.name, phone: guest.phone, passes: qty, checked_in: false });
  };

  const rotatePin = async () => {
    if (!active) return;
    const pin = genPin();
    setEvents((p) => p.map((ev) => ev.id === active.id ? { ...ev, staffPin: pin } : ev));
    if (supabaseClient) await supabaseClient.from("events").update({ staff_pin: pin }).eq("id", active.id);
  };

  const dlQr = (id, name) => {
    const c = document.getElementById(`qr-${id}`);
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png"); a.download = `qr-${name.replace(/\s+/g, "_")}.png`; a.click();
  };
  return (
    <div className="p-4 max-w-4xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">InvitaQr · Admin</h1>
        <select value={active?.id || ""} onChange={(e) => setEvId(e.target.value)} className="border rounded px-3 py-2 text-sm bg-white text-black">
          {events.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.date})</option>)}
        </select>
      </div>
      <div className="grid grid-cols-4 gap-2">
        <button type="button" onClick={() => setTab("eventos")} className="border rounded py-2 text-sm flex items-center justify-center gap-1"><CalendarPlus size={16} />Eventos</button>
        <button type="button" onClick={() => setTab("invitados")} className="border rounded py-2 text-sm flex items-center justify-center gap-1"><UserPlus size={16} />Invitados</button>
        <button type="button" onClick={() => setTab("escanear")} className="border rounded py-2 text-sm flex items-center justify-center gap-1"><ScanLine size={16} />Escanear</button>
        <button type="button" onClick={() => setTab("staff")} className="border rounded py-2 text-sm flex items-center justify-center gap-1"><KeyRound size={16} />Staff QR</button>
      </div>
      {tab === "eventos" && (
        <form onSubmit={addEvent} className="border rounded p-4 space-y-3">
          <input value={evName} onChange={(e) => setEvName(e.target.value)} placeholder="Nombre del evento" className="w-full border rounded px-3 py-2 text-black" required />
          <input type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} className="w-full border rounded px-3 py-2 text-black" />
          <button type="submit" className="px-4 py-2 rounded bg-black text-white text-sm">Crear evento</button>
        </form>
      )}
      {tab === "invitados" && active && (
        <div className="space-y-4">
          <form onSubmit={addGuest} className="border rounded p-4 grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input value={gName} onChange={(e) => setGName(e.target.value)} placeholder="Invitado" className="border rounded px-3 py-2 text-black" required />
            <input value={gPhone} onChange={(e) => setGPhone(e.target.value)} placeholder="Teléfono" className="border rounded px-3 py-2 text-black" />
            <input type="number" min={1} max={50} value={passes} onChange={(e) => setPasses(e.target.value)} className="border rounded px-3 py-2 text-black" />
            <button type="submit" className="rounded bg-black text-white text-sm py-2">Añadir QR</button>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {active.guests.map((g) => (
              <div key={g.id} className="border rounded p-3 flex gap-3 items-center">
                <QRCodeCanvas id={`qr-${g.id}`} value={g.qr} size={92} includeMargin />
                <div className="text-sm space-y-1 flex-1">
                  <div className="font-semibold">{g.name}</div>
                  <div>Pases: {g.passes} · {g.checkedIn ? "Ingresó" : "Pendiente"}</div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => dlQr(g.id, g.name)} className="px-2 py-1 border rounded text-xs flex items-center gap-1"><QrCode size={14} />QR</button>
                    <button type="button" onClick={() => setEvents((p) => p.map((ev) => ev.id === active.id ? { ...ev, guests: ev.guests.filter((x) => x.id !== g.id) } : ev))} className="px-2 py-1 border rounded text-xs flex items-center gap-1"><Trash2 size={14} />Quitar</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === "escanear" && (
        <div className="border rounded p-4 space-y-3">
          <div id="invitaqr-reader" />
          {scan && <div className="border rounded p-3 text-sm">Hora: {scan.time} · Invitado: {scan.data?.guestId || "N/A"} · Pases: {scan.data?.passes || "N/A"}</div>}
        </div>
      )}
      {tab === "staff" && active && (
        <div className="border rounded p-4 space-y-3 text-sm">
          <div className="flex gap-2">
            <input readOnly value={staffUrl} className="flex-1 border rounded px-3 py-2 text-xs bg-neutral-100 text-black" />
            <button type="button" onClick={() => copy(staffUrl, "u")} className="px-3 py-2 border rounded text-xs flex items-center gap-1">{copied === "u" ? <Check size={14} /> : <Copy size={14} />}Link</button>
          </div>
          <div className="flex gap-2 items-center">
            <span className="px-3 py-2 border rounded font-mono tracking-widest">{active.staffPin}</span>
            <button type="button" onClick={() => copy(active.staffPin, "p")} className="px-3 py-2 border rounded text-xs flex items-center gap-1">{copied === "p" ? <Check size={14} /> : <Copy size={14} />}PIN</button>
            <button type="button" onClick={rotatePin} className="px-3 py-2 border rounded text-xs">Nuevo PIN</button>
          </div>
        </div>
      )}
    </div>
  );
}
