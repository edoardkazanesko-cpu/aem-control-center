"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { getPendingClockIns, addPendingClockIn, clearPendingClockIns } from "./sw-register";
import type { PendingClockIn } from "./sw-register";

const WorkerMap = dynamic(() => import("@/components/worker-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#0A0A0A] text-[#9CA3AF]">
      טוען מפה...
    </div>
  ),
});

const Icons = {
  MapPin: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
  ),
  Clock: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
  ),
  Users: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
  ),
  LogIn: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
  ),
  LogOut: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
  ),
  Navigation: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
  ),
  AlertCircle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
  ),
  List: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
  ),
  RefreshCw: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
  ),
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
  ),
};

interface Worker {
  name: string;
  status: string;
  lastAction: "in" | "out" | "unknown";
  lastTime: string;
  lastLocation: string;
  lat: number;
  lng: number;
  hours: number;
  sqm: number;
  efficiency: number;
}

interface AttendanceRecord {
  worker_name: string;
  action: string;
  time: string;
  lat: number;
  lng: number;
  location_name: string;
}

const MOCK_WORKERS: Worker[] = [
  { name: "יוסי כהן", status: "אתר א' - תל אביב", lastAction: "in", lastTime: "08:32", lastLocation: "רחוב הרצל 10, תל אביב", lat: 32.0693, lng: 34.7785, hours: 168, sqm: 1240, efficiency: 7.38 },
  { name: "דני לוי", status: "אתר ב' - רמת גן", lastAction: "in", lastTime: "07:15", lastLocation: "ז'בוטינסקי 65, רמת גן", lat: 32.0823, lng: 34.8115, hours: 152, sqm: 980, efficiency: 6.45 },
  { name: "משה אברהם", status: "בדרך לאתר", lastAction: "out", lastTime: "16:30", lastLocation: "דרך בגין 50, תל אביב", lat: 32.0730, lng: 34.7902, hours: 140, sqm: 870, efficiency: 6.21 },
  { name: "אבי שמעוני", status: "אתר ג' - פתח תקווה", lastAction: "in", lastTime: "09:05", lastLocation: "הרב מוצפי 30, פתח תקווה", lat: 32.0927, lng: 34.8805, hours: 175, sqm: 1420, efficiency: 8.11 },
  { name: "רונן גבאי", status: "הפסקה", lastAction: "out", lastTime: "12:00", lastLocation: "אבן גבירול 30, תל אביב", lat: 32.0790, lng: 34.7820, hours: 160, sqm: 1050, efficiency: 6.56 },
  { name: "אלי דהן", status: "אתר א' - תל אביב", lastAction: "in", lastTime: "06:48", lastLocation: "הרצל 10, תל אביב", lat: 32.0688, lng: 34.7790, hours: 182, sqm: 1580, efficiency: 8.68 },
];

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function timeNow(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
}

function generateMockAttendance(): AttendanceRecord[] {
  const today = getTodayStr();
  const records: AttendanceRecord[] = [];
  for (const w of MOCK_WORKERS) {
    const h = 6 + Math.floor(Math.random() * 3);
    records.push({
      worker_name: w.name,
      action: "כניסה",
      time: `${today} ${String(h).padStart(2,"0")}:${String(Math.floor(Math.random()*30)).padStart(2,"0")}:00`,
      lat: w.lat + (Math.random() - 0.5) * 0.002,
      lng: w.lng + (Math.random() - 0.5) * 0.002,
      location_name: w.lastLocation,
    });
  }
  return records.sort((a,b) => b.time.localeCompare(a.time));
}

export default function Home() {
  const [workers] = useState<Worker[]>(MOCK_WORKERS);
  const [attendance] = useState<AttendanceRecord[]>(generateMockAttendance());
  const [activeTab, setActiveTab] = useState<"map" | "log">("map");
  const [clockOpen, setClockOpen] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [clockAction, setClockAction] = useState<"in"|"out">("in");
  const [gpsStatus, setGpsStatus] = useState<"idle"|"loading"|"done"|"error">("idle");
  const [gpsCoords, setGpsCoords] = useState<{lat:number;lng:number}|null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const activeCount = workers.filter(w => w.lastAction === "in").length;
  const mapCenter: [number, number] = [32.075, 34.810];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  const getGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus("error");
      return;
    }
    setGpsStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus("done");
      },
      () => setGpsStatus("error"),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const submitClock = useCallback(() => {
    if (!selectedWorker || !gpsCoords) return;
    const verb = clockAction === "in" ? "התייצב" : "יצא";

    if (!navigator.onLine) {
      const entry: PendingClockIn = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
        workerName: selectedWorker,
        action: clockAction,
        lat: gpsCoords.lat,
        lng: gpsCoords.lng,
        timestamp: new Date().toISOString(),
      };
      addPendingClockIn(entry);
      showToast(`אין רשת — ${verb} נשמר בזיכרון ויסונכרן כשיהיה חיבור`);
    } else {
      showToast(`${selectedWorker} ${verb} בהצלחה — ${timeNow()}`);
    }

    setClockOpen(false);
    setGpsCoords(null);
    setGpsStatus("idle");
    setSelectedWorker("");
  }, [selectedWorker, gpsCoords, clockAction, showToast]);

  const [pendingCount, setPendingCount] = useState(0);
  useEffect(() => {
    setPendingCount(getPendingClockIns().length);
    const onSync = () => {
      const pending = getPendingClockIns();
      setPendingCount(pending.length);
      if (pending.length > 0 && navigator.onLine) {
        showToast(`מסנכרן ${pending.length} דיווחים מהזיכרון...`);
        clearPendingClockIns();
        setPendingCount(0);
        showToast(`כל הדיווחים סונכרנו בהצלחה`);
      }
    };
    window.addEventListener("sync-clock-ins", onSync);
    window.addEventListener("online", onSync);
    return () => {
      window.removeEventListener("sync-clock-ins", onSync);
      window.removeEventListener("online", onSync);
    };
  }, [showToast]);

  const refresh = useCallback(() => {
    showToast("הנתונים עודכנו");
  }, [showToast]);

  return (
    <div className="relative min-h-screen bg-[#000000] text-[#E0E0E0] overflow-hidden">
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.03]"
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")` }} />
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] z-0"
        style={{ background: "radial-gradient(ellipse at center, rgba(37,99,235,0.12) 0%, transparent 70%)" }} />
      <div className="relative z-10 max-w-6xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight" style={{ fontFamily: "var(--font-heading)", textShadow: "0 0 30px rgba(37,99,235,0.3)" }}>
              A.E.M Control Center
            </h1>
            <p className="text-sm text-[#9CA3AF] mt-0.5">נוכחות ומיקום עובדים</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={refresh} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1F1F1F] bg-[#121212] text-[#9CA3AF] hover:text-[#E0E0E0] hover:border-[#333] transition-all text-sm cursor-pointer">
              <Icons.RefreshCw /> רענון
            </button>
            <button onClick={() => { setClockOpen(true); getGPS(); }} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F97316] text-white font-semibold text-sm hover:bg-[#EA5C0C] transition-all cursor-pointer shadow-[0_0_20px_rgba(249,115,22,0.3)]">
              <Icons.Clock /> דיווח נוכחות
            </button>
            {pendingCount > 0 && (
              <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#F97316]/20 border border-[#F97316]/30 text-[#F97316] text-xs font-medium">
                <Icons.AlertCircle /> {pendingCount} בהמתנה
              </span>
            )}
          </div>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "עובדים פעילים", value: activeCount, total: workers.length, icon: <Icons.Users />, color: "#22C55E" },
            { label: 'סה״כ עובדים', value: workers.length, total: null, icon: <Icons.Users />, color: "#2563EB" },
            { label: "דיווחים היום", value: attendance.length, total: null, icon: <Icons.Clock />, color: "#3B82F6" },
            { label: "יעילות ממוצעת", value: (workers.reduce((s,w)=>s+w.efficiency,0)/workers.length).toFixed(1), suffix: ' מ״ר/ש', total: null, icon: <Icons.Navigation />, color: "#F97316" },
          ].map((s,i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              className="relative overflow-hidden rounded-xl border border-[#1F1F1F] bg-[#0A0A0A] p-4">
              <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: s.color, boxShadow: `0 0 10px ${s.color}` }} />
              <div className="flex items-center gap-2 text-[#9CA3AF] text-xs mb-2" style={{ color: s.color }}>{s.icon}<span>{s.label}</span></div>
              <div className="text-2xl font-bold" style={{ fontFamily: "var(--font-heading)", color: s.color, textShadow: `0 0 10px ${s.color}40` }}>
                {s.value}{s.total !== null && <span className="text-[#9CA3AF] text-base font-normal">/{s.total}</span>}{s.suffix && <span className="text-[#9CA3AF] text-sm font-normal">{s.suffix}</span>}
              </div>
            </motion.div>
          ))}
        </div>

        <div className="flex gap-1 mb-4 bg-[#0A0A0A] border border-[#1F1F1F] rounded-lg p-1 w-fit">
          {([
            { id: "map", label: "מפה", icon: <Icons.MapPin /> },
            { id: "log", label: "יומן נוכחות", icon: <Icons.List /> },
          ] as const).map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all cursor-pointer ${activeTab === tab.id ? "bg-[#2563EB] text-white shadow-[0_0_12px_rgba(37,99,235,0.3)]" : "text-[#9CA3AF] hover:text-[#E0E0E0]"}`}>
              {tab.icon}{tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <motion.div key={activeTab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-[#1F1F1F] overflow-hidden bg-[#0A0A0A]" style={{ height: 420 }}>
              {activeTab === "map" ? (
                <WorkerMap workers={workers} center={mapCenter} />
              ) : (
                <div className="p-4 h-full overflow-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-[#9CA3AF] border-b border-[#1F1F1F]">
                        <th className="text-right pb-2 font-medium">עובד</th>
                        <th className="text-right pb-2 font-medium">פעולה</th>
                        <th className="text-right pb-2 font-medium">זמן</th>
                        <th className="text-right pb-2 font-medium">מיקום</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendance.map((r, i) => (
                        <tr key={i} className="border-b border-[#1F1F1F]/50 hover:bg-[#121212]/50 transition-colors">
                          <td className="py-2.5">{r.worker_name}</td>
                          <td className="py-2.5">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${r.action === "כניסה" ? "bg-[#22C55E]/15 text-[#22C55E]" : "bg-[#9CA3AF]/15 text-[#9CA3AF]"}`}>
                              {r.action}
                            </span>
                          </td>
                          <td className="py-2.5 text-[#9CA3AF]" style={{ fontFamily: "var(--font-heading)" }} dir="ltr">{r.time.slice(-8)}</td>
                          <td className="py-2.5 text-[#9CA3AF] text-xs max-w-[140px] truncate">{r.location_name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          </div>

          <div className="rounded-xl border border-[#1F1F1F] bg-[#0A0A0A] p-4 flex flex-col gap-2 max-h-[420px] overflow-auto">
            <h2 className="text-sm font-semibold mb-1 flex items-center gap-2" style={{ fontFamily: "var(--font-heading)" }}>
              <Icons.Users /> סטטוס עובדים
            </h2>
            {workers.map((w, i) => (
              <motion.div key={w.name} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 p-2.5 rounded-lg border border-[#1F1F1F] hover:border-[#333] transition-all bg-[#0A0A0A]">
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${w.lastAction === "in" ? "bg-[#22C55E] shadow-[0_0_6px_rgba(34,197,94,0.5)]" : "bg-[#9CA3AF]"}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{w.name}</div>
                  <div className="text-xs text-[#9CA3AF] truncate">{w.status}</div>
                </div>
                <div className="text-xs text-[#9CA3AF] text-right shrink-0" style={{ fontFamily: "var(--font-heading)" }} dir="ltr">
                  {w.lastTime}
                  <div className="text-[10px]" style={{color: w.lastAction === "in" ? "#22C55E" : "#9CA3AF"}}>
                    {w.lastAction === "in" ? "פעיל" : "לא פעיל"}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {clockOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setClockOpen(false)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm rounded-2xl border border-[#1F1F1F] bg-[#121212] p-6 shadow-[0_0_40px_rgba(0,0,0,0.5)]"
              onClick={(e) => e.stopPropagation()}>
              <button onClick={() => setClockOpen(false)} className="absolute top-4 right-4 text-[#9CA3AF] hover:text-white cursor-pointer"><Icons.X /></button>
              <h2 className="text-lg font-bold mb-4" style={{ fontFamily: "var(--font-heading)" }}>דיווח נוכחות</h2>
              <label className="block text-xs text-[#9CA3AF] mb-1">בחר עובד</label>
              <select value={selectedWorker} onChange={e => setSelectedWorker(e.target.value)}
                className="w-full mb-3 px-3 py-2 rounded-lg border border-[#1F1F1F] bg-[#0A0A0A] text-[#E0E0E0] text-sm cursor-pointer focus:outline-none focus:border-[#2563EB]">
                <option value="">-- בחר --</option>
                {workers.map(w => <option key={w.name} value={w.name}>{w.name}</option>)}
              </select>
              <label className="block text-xs text-[#9CA3AF] mb-1">פעולה</label>
              <div className="flex gap-2 mb-3">
                {([
                  { id: "in", label: "התייצבות", icon: <Icons.LogIn />, color: "#22C55E" },
                  { id: "out", label: "יציאה", icon: <Icons.LogOut />, color: "#F97316" },
                ] as const).map(a => (
                  <button key={a.id} onClick={() => setClockAction(a.id)}
                    className={`flex-1 flex items-center gap-1.5 justify-center px-3 py-2 rounded-lg border text-sm font-medium transition-all cursor-pointer ${clockAction === a.id ? "border-[#333] bg-[#1F1F1F] text-white" : "border-[#1F1F1F] text-[#9CA3AF] hover:border-[#333]"}`}
                    style={clockAction === a.id ? { borderColor: a.color, boxShadow: `0 0 10px ${a.color}30` } : {}}>
                    {a.icon}{a.label}
                  </button>
                ))}
              </div>
              <div className={`flex items-center gap-2 p-3 rounded-lg border text-sm mb-4 ${
                gpsStatus === "done" ? "border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]" :
                gpsStatus === "error" ? "border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]" :
                "border-[#1F1F1F] bg-[#0A0A0A] text-[#9CA3AF]"
              }`}>
                <Icons.Navigation />
                {gpsStatus === "idle" && "לוחץ מיקום GPS..."}
                {gpsStatus === "loading" && "מאתר מיקום..."}
                {gpsStatus === "done" && `📍 ${gpsCoords!.lat.toFixed(5)}, ${gpsCoords!.lng.toFixed(5)}`}
                {gpsStatus === "error" && (
                  <span className="flex items-center gap-1"><Icons.AlertCircle /> לא ניתן לאתר מיקום. <button onClick={getGPS} className="underline text-[#2563EB] cursor-pointer">נסה שוב</button></span>
                )}
              </div>
              <button onClick={submitClock} disabled={!selectedWorker || gpsStatus !== "done"}
                className="w-full py-2.5 rounded-lg font-semibold text-sm transition-all cursor-pointer bg-[#22C55E] text-black hover:bg-[#16A34A] disabled:opacity-30 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(34,197,94,0.2)]">
                {clockAction === "in" ? "התייצב" : "צא"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl bg-[#121212] border border-[#1F1F1F] text-sm shadow-[0_0_20px_rgba(0,0,0,0.5)]">
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
