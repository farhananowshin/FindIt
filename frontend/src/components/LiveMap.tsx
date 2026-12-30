"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { MapPin, Plus, Minus } from "lucide-react";
import "leaflet/dist/leaflet.css";
import type { LiveMapReport } from "../lib/sylhetZoneCoords";

export interface LiveMapProps {
  reports: LiveMapReport[];
}

const SYLHET_CENTER: [number, number] = [24.897, 91.872];

// High-contrast balanced palette over satellite imagery (matches FindIt theme)
const LOST_COLOR = "#F59E0B";
const LOST_RING = "rgba(245, 158, 11, 0.38)";
const FOUND_COLOR = "#22A06B";
const FOUND_RING = "rgba(34, 160, 107, 0.38)";

function createPinIcon(kind: "lost" | "found", isLatest = false): L.DivIcon {
  const isLost = kind === "lost";
  const color = isLost ? LOST_COLOR : FOUND_COLOR;
  const ringColor = isLost ? LOST_RING : FOUND_RING;
  const size = isLatest ? 38 : 24;
  const dot = isLatest ? 15 : 12;

  return L.divIcon({
    className: "findit-live-pin",
    html: `<span style="
      position:relative;
      display:flex;
      align-items:center;
      justify-content:center;
      width:${size}px;
      height:${size}px;
    ">
      ${
        isLatest
          ? `<span class="hero-match-ring" style="
              position:absolute;
              inset:0;
              border-radius:9999px;
              background:${ringColor};
            "></span>`
          : ""
      }
      <span style="
        position:relative;
        display:flex;
        align-items:center;
        justify-content:center;
        width:${isLatest ? 26 : 20}px;
        height:${isLatest ? 26 : 20}px;
        border-radius:9999px;
        background:${ringColor};
        box-shadow:0 3px 10px rgba(0,0,0,0.65);
      ">
        <span style="
          width:${dot}px;
          height:${dot}px;
          border-radius:9999px;
          background:${color};
          border:2.5px solid #FAF8F4;
        "></span>
      </span>
    </span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -14],
  });
}

function formatRelativeDate(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "Recently";
  const diffHours = Math.max(0, (Date.now() - time) / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${Math.floor(diffHours)}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function FlyToTarget({
  target,
  onArrived,
}: {
  target: [number, number] | null;
  onArrived: () => void;
}) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    map.flyTo(target, 16, { duration: 0.85 });
    const timer = window.setTimeout(onArrived, 900);
    return () => window.clearTimeout(timer);
  }, [map, target, onArrived]);
  return null;
}

function ZoomControls() {
  const map = useMap();
  return (
    <div className="absolute top-3 right-3 z-[400] flex flex-col rounded-xl overflow-hidden bg-[#14201A]/85 backdrop-blur-md border border-white/15 shadow-md">
      <button
        type="button"
        aria-label="Zoom in"
        onClick={(e) => {
          e.stopPropagation();
          map.zoomIn();
        }}
        className="w-8 h-8 flex items-center justify-center text-[#F5F2EB] hover:bg-white/15 transition-colors cursor-pointer border-b border-white/10"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Zoom out"
        onClick={(e) => {
          e.stopPropagation();
          map.zoomOut();
        }}
        className="w-8 h-8 flex items-center justify-center text-[#F5F2EB] hover:bg-white/15 transition-colors cursor-pointer"
      >
        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export default function LiveMap({ reports }: LiveMapProps) {
  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);
  const latestMarkerRef = useRef<L.Marker | null>(null);

  const lostIcon = useMemo(() => createPinIcon("lost", false), []);
  const foundIcon = useMemo(() => createPinIcon("found", false), []);
  const lostLatestIcon = useMemo(() => createPinIcon("lost", true), []);
  const foundLatestIcon = useMemo(() => createPinIcon("found", true), []);

  const latestReport = useMemo<LiveMapReport | null>(() => {
    if (reports.length === 0) return null;
    return [...reports].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  }, [reports]);

  const lostCount = useMemo(
    () => reports.filter((r) => r.kind === "lost").length,
    [reports]
  );
  const foundCount = useMemo(
    () => reports.filter((r) => r.kind === "found").length,
    [reports]
  );

  const handleOpenLatest = () => {
    if (!latestReport) return;
    setFlyTarget([latestReport.lat, latestReport.lng]);
  };

  return (
    <div
      aria-label="Live Sylhet lost and found map"
      className="findit-hero-map relative w-full h-[460px] lg:h-[480px] rounded-2xl bg-[#16221C] border border-white/15 shadow-[0_24px_48px_-12px_rgba(10,16,13,0.58)] overflow-hidden"
    >
      <style>{`
        .findit-hero-map .leaflet-tile-pane {
          filter: saturate(0.82) contrast(1.05) brightness(0.9);
        }
        .findit-hero-map .leaflet-control-attribution {
          background: rgba(18, 28, 23, 0.78) !important;
          color: rgba(215, 224, 218, 0.78) !important;
          font-size: 9px !important;
          padding: 2px 6px !important;
          border-top-left-radius: 6px;
        }
        .findit-hero-map .leaflet-control-attribution a {
          color: rgba(210, 232, 214, 0.92) !important;
        }
      `}</style>

      <MapContainer
        center={SYLHET_CENTER}
        zoom={13}
        minZoom={11}
        maxZoom={18}
        zoomControl={false}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
        style={{ background: "#16221C" }}
      >
        <FlyToTarget
          target={flyTarget}
          onArrived={() => latestMarkerRef.current?.openPopup()}
        />
        <ZoomControls />

        <TileLayer
          attribution="Tiles &copy; Esri"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        />
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
          minZoom={15}
          opacity={0.55}
        />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
        />

        {reports.map((report) => {
          const isLatest = latestReport?.id === report.id;
          const icon =
            report.kind === "lost"
              ? isLatest
                ? lostLatestIcon
                : lostIcon
              : isLatest
              ? foundLatestIcon
              : foundIcon;

          return (
            <Marker
              key={report.id}
              ref={isLatest ? latestMarkerRef : undefined}
              position={[report.lat, report.lng]}
              icon={icon}
              zIndexOffset={isLatest ? 500 : 0}
            >
              <Popup className="custom-dark-popup">
                <div className="min-w-[195px] space-y-1.5 text-[#1E2420]">
                  {report.imageUrl && (
                    <img
                      src={report.imageUrl}
                      alt={report.title}
                      className="w-full h-24 object-cover rounded-lg mb-1"
                    />
                  )}
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                      report.kind === "lost"
                        ? "bg-[#FEF3C7] text-[#78350F]"
                        : "bg-[#E2F0E4] text-[#0B2B1D]"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        report.kind === "lost" ? "bg-[#F59E0B]" : "bg-[#22A06B]"
                      }`}
                    />
                    {report.kind}
                  </span>
                  <p className="font-semibold text-[13px] leading-snug text-[#1E2420] capitalize m-0">
                    {report.title}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-[#3F4742] m-0">
                    <MapPin className="w-3 h-3 text-[#245B45] shrink-0" />
                    <span>
                      {report.area} · {formatRelativeDate(report.createdAt)}
                    </span>
                  </p>
                  <p className="text-[10px] text-[#545D57] m-0">
                    Approx. area (~110m rounded)
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Subtle forest vignette to balance map into hero theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[200] rounded-2xl shadow-[inset_0_0_52px_rgba(14,24,19,0.55)]"
      />

      {/* Compact Floating Legend Pill (Top Left) */}
      <div className="pointer-events-none absolute top-3 left-3 z-[400] inline-flex items-center gap-3 px-3 py-1.5 rounded-full bg-[#14201A]/85 backdrop-blur-md border border-white/15 shadow-md text-[11px] font-medium text-[#F5F2EB] tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#FAF8F4]/70" aria-hidden="true" />
          <span>{lostCount} Lost</span>
        </span>
        <span className="w-px h-3 bg-white/20" aria-hidden="true" />
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#22A06B] ring-2 ring-[#FAF8F4]/70" aria-hidden="true" />
          <span>{foundCount} Found</span>
        </span>
      </div>

      {/* Animated Floating Latest Report Card (Bottom Left) */}
      {latestReport && (
        <button
          type="button"
          onClick={handleOpenLatest}
          className={`animate-hero-float absolute left-3 bottom-3 z-[400] max-w-[255px] flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FAF8F4]/95 backdrop-blur-md border border-[#DDD7CB] border-l-[3px] shadow-[0_14px_30px_rgba(0,0,0,0.45)] text-left transition-transform hover:scale-[1.02] cursor-pointer ${
            latestReport.kind === "lost"
              ? "border-l-[#F59E0B]"
              : "border-l-[#22A06B]"
          }`}
        >
          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-[#ECE8DE] shrink-0 border border-[#DDD7CB]">
            {latestReport.imageUrl ? (
              <img
                src={latestReport.imageUrl}
                alt={latestReport.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#245B45]">
                <MapPin className="w-5 h-5" aria-hidden="true" />
              </div>
            )}
            <span
              className={`absolute top-1 left-1 w-2 h-2 rounded-full ring-2 ring-[#FAF8F4] animate-pulse ${
                latestReport.kind === "lost" ? "bg-[#F59E0B]" : "bg-[#22A06B]"
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-semibold uppercase tracking-wider text-[#545D57]">
                Latest Report
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide ${
                  latestReport.kind === "lost"
                    ? "bg-[#FEF3C7] text-[#92400E]"
                    : "bg-[#E2F0E4] text-[#14532D]"
                }`}
              >
                {latestReport.kind}
              </span>
            </div>
            <p className="text-[13px] font-semibold text-[#1E2420] capitalize truncate leading-tight">
              {latestReport.title}
            </p>
            <p className="text-[10px] font-medium text-[#3F4742] truncate">
              {latestReport.area} · {formatRelativeDate(latestReport.createdAt)}
            </p>
          </div>
        </button>
      )}
    </div>
  );
}
