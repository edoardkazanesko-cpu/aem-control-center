"use client";

import { useEffect } from "react";

const OFFLINE_KEY = "aem_pending_clock_ins";

export interface PendingClockIn {
  id: string;
  workerName: string;
  action: "in" | "out";
  lat: number;
  lng: number;
  timestamp: string;
}

export function getPendingClockIns(): PendingClockIn[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFLINE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addPendingClockIn(entry: PendingClockIn) {
  const pending = getPendingClockIns();
  pending.push(entry);
  localStorage.setItem(OFFLINE_KEY, JSON.stringify(pending));
  if ("serviceWorker" in navigator && "SyncManager" in window) {
    navigator.serviceWorker.ready.then((reg: any) => {
      reg.sync?.register("sync-clock-ins")?.catch(() => {});
    });
  }
}

export function clearPendingClockIns() {
  localStorage.removeItem(OFFLINE_KEY);
}

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          console.log("SW registered:", reg.scope);
          navigator.serviceWorker.addEventListener("message", (event) => {
            if (event.data?.type === "SYNC_CLOCK_INS") {
              window.dispatchEvent(new CustomEvent("sync-clock-ins"));
            }
          });
        })
        .catch((err) => console.error("SW registration failed:", err));
    }

    const handleOnline = () => {
      const pending = getPendingClockIns();
      if (pending.length > 0) {
        window.dispatchEvent(new CustomEvent("sync-clock-ins"));
      }
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, []);

  return null;
}
