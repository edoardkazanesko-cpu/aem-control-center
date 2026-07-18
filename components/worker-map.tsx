"use client";

import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";
import type { LatLngTuple } from "leaflet";
import "leaflet/dist/leaflet.css";

function createMarkerIcon(status: "in" | "out" | "unknown") {
  const color = status === "in" ? "#22C55E" : "#9CA3AF";
  const glow = status === "in" ? "rgba(34,197,94,0.5)" : "rgba(156,163,175,0.3)";
  const svg = `
    <svg width="32" height="44" viewBox="0 0 32 44" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <circle cx="16" cy="14" r="12" fill="${color}" opacity="0.9" filter="url(#glow)"/>
      <path d="M16 44 C8 30 0 24 0 14 A16 16 0 0 1 32 14 C32 24 24 30 16 44Z" fill="${color}" opacity="0.85"/>
      <circle cx="16" cy="14" r="6" fill="white" opacity="0.9"/>
    </svg>`;

  return L.divIcon({
    html: `<div style="filter: drop-shadow(0 0 6px ${glow})">${svg}</div>`,
    className: "",
    iconSize: [32, 44],
    iconAnchor: [16, 44],
    popupAnchor: [0, -44],
  });
}

function FitBounds({ workers, center }: { workers: { lat: number; lng: number }[]; center: LatLngTuple }) {
  const map = useMap();
  useEffect(() => {
    if (workers.length === 0) return;
    const bounds = L.latLngBounds(workers.map(w => [w.lat, w.lng] as LatLngTuple));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    } else {
      map.setView(center, 13);
    }
  }, [map, workers, center]);
  return null;
}

function DarkTileLayer() {
  return (
    <TileLayer
      attribution='&copy; <a href="https://carto.com/">CARTO</a>'
      url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    />
  );
}

interface Worker {
  name: string;
  lastAction: "in" | "out" | "unknown";
  lastTime: string;
  lastLocation: string;
  lat: number;
  lng: number;
}

interface WorkerMapProps {
  workers: Worker[];
  center: LatLngTuple;
}

export default function WorkerMap({ workers, center }: WorkerMapProps) {
  if (typeof window === "undefined") {
    return (
      <div className="flex h-full items-center justify-center bg-[#0A0A0A] text-[#9CA3AF]">
        טוען מפה...
      </div>
    );
  }

  return (
    <MapContainer
      center={center}
      zoom={13}
      style={{ height: "100%", width: "100%" }}
      zoomControl={true}
      attributionControl={false}
    >
      <DarkTileLayer />
      <FitBounds workers={workers} center={center} />
      {workers.map(w => (
        <Marker
          key={w.name}
          position={[w.lat, w.lng] as LatLngTuple}
          icon={createMarkerIcon(w.lastAction)}
        >
          <Popup>
            <div style={{ fontFamily: "var(--font-body)", textAlign: "right", direction: "rtl" }}>
              <strong style={{ fontSize: 14 }}>{w.name}</strong>
              <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 2 }}>
                {w.lastAction === "in" ? (
                  <span style={{ color: "#22C55E" }}>פעיל</span>
                ) : (
                  <span style={{ color: "#9CA3AF" }}>לא פעיל</span>
                )}
              </div>
              <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 1 }}>{w.lastLocation}</div>
              <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 1, fontFamily: "var(--font-heading)" }} dir="ltr">{w.lastTime}</div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
