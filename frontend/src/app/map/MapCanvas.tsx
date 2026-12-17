"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker, LayerGroup as LeafletLayerGroup, PopupEvent, CircleMarker as LeafletCircleMarker } from "leaflet";
import { Crosshair, RotateCcw, X } from "lucide-react";
import { StoredItemReport, CAMPUS_LOCATIONS, resolveCampusLocation, formatItemCategory } from "../../types/item";
import { resolveImageUrl } from "../../services/api";
import { attachStreetMapLayer } from "../../lib/streetMapLayer";

interface MapCanvasProps {
  items: StoredItemReport[];
  focusedItemId?: string | null;
  onFindMatches?: (item: StoredItemReport) => void;
  onClaimItem?: (item: StoredItemReport) => void;
  selectedZone?: string;
  onSelectZone?: (zoneId: string) => void;
}

// Sylhet City Center coordinates (Zindabazar / Surma Bridge hub)
const SYLHET_METRO_CENTER: [number, number] = [24.8949, 91.8687];

export default function MapCanvas({
  items,
  focusedItemId,
  onFindMatches,
  onClaimItem,
  selectedZone = "all",
  onSelectZone,
}: MapCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersLayerRef = useRef<LeafletLayerGroup | null>(null);
  const leafletModuleRef = useRef<typeof import("leaflet") | null>(null);
  const markersMapRef = useRef<{ [key: string]: { marker: LeafletMarker; latLng: [number, number] } }>({});
  const userMarkerRef = useRef<LeafletCircleMarker | null>(null);
  const flyToTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Keep references to latest callbacks and items to avoid rebuilding map
  const itemsRef = useRef(items);
  const onFindMatchesRef = useRef(onFindMatches);
  const onClaimItemRef = useRef(onClaimItem);
  const onSelectZoneRef = useRef(onSelectZone);

  useEffect(() => {
    itemsRef.current = items;
    onFindMatchesRef.current = onFindMatches;
    onClaimItemRef.current = onClaimItem;
    onSelectZoneRef.current = onSelectZone;
  }, [items, onFindMatches, onClaimItem, onSelectZone]);

  const [mapReady, setMapReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  // Helper to strip redundant "Found" or "Lost" prefix from item titles
  const cleanTitle = (title?: string) => {
    if (!title) return "Item";
    return title.replace(/^(Found|Lost)\s*[:-]?\s*/i, "").trim();
  };

  // 1. Initialize Map ONCE on mount
  useEffect(() => {
    let isSubscribed = true;

    import("leaflet").then((L) => {
      if (!isSubscribed || !mapContainerRef.current) return;

      // Clean up previous instance or stale container _leaflet_id
      const container = mapContainerRef.current as HTMLElement & { _leaflet_id?: number };
      if (container._leaflet_id) {
        delete container._leaflet_id;
      }

      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.stop();
          mapInstanceRef.current.remove();
        } catch (e) {
          // ignore cleanup errors
        }
        mapInstanceRef.current = null;
      }

      // Initialize Leaflet map
      const map = L.map(container, {
        center: SYLHET_METRO_CENTER,
        zoom: 13,
        scrollWheelZoom: true,
        zoomControl: false,
      });

      // Add Zoom control at bottom-right
      L.control.zoom({ position: "bottomright" }).addTo(map);

      mapInstanceRef.current = map;
      leafletModuleRef.current = L;

      // Attach curated MapLibre street layer with automatic OSM fallback
      void attachStreetMapLayer(
        L,
        map,
        () => isSubscribed && mapInstanceRef.current === map,
        "FindIt Sylhet"
      );

      // Add campus & hub zone reference circles
      CAMPUS_LOCATIONS.forEach((loc) => {
        if (!loc.lat || !loc.lng) return;

        const zoneCircle = L.circle([loc.lat, loc.lng], {
          color: "#45B58A",
          fillColor: "#45B58A",
          fillOpacity: 0.05,
          radius: 120,
          weight: 1,
          dashArray: "3, 3",
        }).addTo(map);

        zoneCircle.bindTooltip(
          `<div style="font-family: inherit; font-size: 11px;">
             <b style="color: #F3F4EF;">${loc.name.split(" (")[0]}</b><br/>
             <span style="font-size: 10px; color: #45B58A;">${loc.zone} · Click to filter</span>
           </div>`,
          {
            permanent: false,
            direction: "top",
            className: "custom-leaflet-tooltip",
          }
        );

        zoneCircle.on("click", () => {
          if (onSelectZoneRef.current) {
            onSelectZoneRef.current(loc.id);
          }
          try {
            map.flyTo([loc.lat!, loc.lng!], 15, { duration: 0.7 });
          } catch (e) {
            // ignore
          }
        });
      });

      // Dedicated layer group for dynamic markers
      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;
      leafletModuleRef.current = L;
      mapInstanceRef.current = map;

      // Delegate popup clicks safely
      map.on("popupopen", (e: PopupEvent) => {
        try {
          const popupEl = e.popup.getElement();
          if (!popupEl) return;

          const matchBtn = popupEl.querySelector(".btn-map-matches");
          if (matchBtn) {
            matchBtn.addEventListener("click", () => {
              const id = matchBtn.getAttribute("data-item-id");
              const target = itemsRef.current.find((i) => (i._id || i.id) === id);
              if (target && onFindMatchesRef.current) onFindMatchesRef.current(target);
            });
          }

          const claimBtn = popupEl.querySelector(".btn-map-claim");
          if (claimBtn) {
            claimBtn.addEventListener("click", () => {
              const id = claimBtn.getAttribute("data-item-id");
              const target = itemsRef.current.find((i) => (i._id || i.id) === id);
              if (target && onClaimItemRef.current) onClaimItemRef.current(target);
            });
          }
        } catch (err) {
          // ignore
        }
      });

      setMapReady(true);
    });

    return () => {
      isSubscribed = false;
      if (flyToTimerRef.current) {
        clearTimeout(flyToTimerRef.current);
        flyToTimerRef.current = null;
      }
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.stop();
          mapInstanceRef.current.closePopup();
          mapInstanceRef.current.remove();
        } catch (e) {
          // ignore
        }
        mapInstanceRef.current = null;
      }
      markersLayerRef.current = null;
      leafletModuleRef.current = null;
    };
  }, []);

  // 2. Update Markers when items change WITHOUT destroying the map
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markersLayerRef.current || !leafletModuleRef.current) return;

    const L = leafletModuleRef.current;
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;

    try {
      markersLayer.clearLayers();
    } catch (e) {
      // ignore
    }

    const markersObj: { [key: string]: { marker: LeafletMarker; latLng: [number, number] } } = {};
    const validPoints: [number, number][] = [];
    const locationCounts: { [key: string]: number } = {};

    const itemsPerLocation: { [key: string]: number } = {};
    items.forEach((item) => {
      const resolved = resolveCampusLocation(
        item.campusLocation || item.location?.campusZone,
        item.specificLocation || item.location?.specificLocation
      );
      itemsPerLocation[resolved.id] = (itemsPerLocation[resolved.id] || 0) + 1;
    });

    items.forEach((item) => {
      const itemType = (item.type || item.reportType || "lost").toLowerCase();
      const isLost = itemType === "lost";
      const campusLoc = resolveCampusLocation(
        item.campusLocation || item.location?.campusZone,
        item.specificLocation || item.location?.specificLocation
      );

      const baseLat = campusLoc.lat || SYLHET_METRO_CENTER[0];
      const baseLng = campusLoc.lng || SYLHET_METRO_CENTER[1];

      // Smooth golden-angle spread for items sharing the same zone
      const count = locationCounts[campusLoc.id] || 0;
      locationCounts[campusLoc.id] = count + 1;
      const angle = count * 2.2;
      const radius = count > 0 ? 0.00042 * Math.sqrt(count) : 0;
      const itemLat = baseLat + radius * Math.cos(angle);
      const itemLng = baseLng + radius * Math.sin(angle);
      validPoints.push([itemLat, itemLng]);

      const markerShadow = isLost ? "rgba(245, 158, 11, 0.45)" : "rgba(69,181,138, 0.45)";
      const typeLabel = isLost ? "LOST" : "FOUND";

      const locTotal = itemsPerLocation[campusLoc.id] || 1;
      const clusterBadgeHtml =
        locTotal > 1 && count === 0
          ? `<div style="
              position: absolute;
              top: -7px;
              right: -7px;
              background: #111714;
              color: #45B58A;
              border: 1.5px solid #45B58A;
              font-size: 9px;
              font-weight: 800;
              min-width: 18px;
              height: 18px;
              padding: 0 3px;
              border-radius: 9999px;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 2px 6px rgba(0,0,0,0.55);
              z-index: 3;
            ">${locTotal}</div>`
          : "";

      const customIcon = L.divIcon({
        className: "custom-map-pin",
        html: `
          <div style="position: relative; width: 32px; height: 36px; cursor: pointer; transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);">
            <div style="
              background: ${isLost ? "linear-gradient(135deg, #F59E0B, #D97706)" : "linear-gradient(135deg, #45B58A, #2E8A66)"};
              width: 32px;
              height: 32px;
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 14px ${markerShadow}, 0 2px 6px rgba(0,0,0,0.4);
              border: 2px solid rgba(255, 255, 255, 0.92);
            ">
              <span style="
                display: block;
                width: 10px;
                height: 10px;
                border-radius: 50%;
                background: #111714;
                border: 2px solid #FFFFFF;
                transform: rotate(45deg);
              "></span>
            </div>
            ${clusterBadgeHtml}
          </div>
        `,
        iconSize: [34, 40],
        iconAnchor: [16, 36],
        popupAnchor: [0, -36],
      });

      const rawUrl =
        (item.imageUrls && item.imageUrls[0]) ||
        (item.images && item.images[0]?.previewUrl) ||
        null;
      const imageUrl = resolveImageUrl(rawUrl);

      const imageHtml = imageUrl
        ? `<div style="width: 100%; height: 110px; overflow: hidden; border-radius: 10px; margin-bottom: 8px; background: #151C19;">
             <img src="${imageUrl}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'" />
           </div>`
        : "";

      const actionBtnHtml = isLost
        ? `<button class="btn-map-matches" data-item-id="${item._id || item.id}" style="
             display: flex;
             align-items: center;
             justify-content: center;
             gap: 6px;
             width: 100%;
             padding: 8px 12px;
             margin-top: 8px;
             border-radius: 10px;
             background: #1C241E;
             color: #45B58A;
             border: 1px solid #36443A;
             font-weight: 700;
             font-size: 11px;
             cursor: pointer;
             transition: all 0.2s;
           ">
             View Matches
           </button>`
        : `<button class="btn-map-claim" data-item-id="${item._id || item.id}" style="
             display: flex;
             align-items: center;
             justify-content: center;
             gap: 6px;
             width: 100%;
             padding: 8px 12px;
             margin-top: 8px;
             border-radius: 10px;
             background: #45B58A;
             color: #111714;
             font-weight: 800;
             font-size: 11px;
             border: none;
             cursor: pointer;
             transition: all 0.2s;
           ">
             Claim Item
           </button>`;

      const popupContent = `
        <div style="
          font-family: inherit;
          min-width: 190px;
          max-width: 230px;
          background: #1D2622;
          color: #F3F4EF;
          padding: 4px;
          border-radius: 12px;
        ">
          ${imageHtml}
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
            <span style="
              background: ${isLost ? "rgba(245, 158, 11, 0.15)" : "rgba(69,181,138, 0.15)"};
              color: ${isLost ? "#F59E0B" : "#45B58A"};
              border: 1px solid ${isLost ? "rgba(245, 158, 11, 0.3)" : "rgba(69,181,138, 0.3)"};
              font-size: 9px;
              font-weight: 800;
              padding: 2px 7px;
              border-radius: 9999px;
              letter-spacing: 0.05em;
            ">
              ${typeLabel}
            </span>
            <span style="font-size: 10px; color: #8F9E96; font-weight: 600;">
              ${formatItemCategory(item.category)}
            </span>
          </div>
          <h4 style="font-size: 13px; font-weight: 700; color: #F3F4EF; margin: 4px 0 4px 0; line-height: 1.35;">
            ${cleanTitle(item.title)}
          </h4>
          <div style="font-size: 10px; color: #A9B0AA; border-top: 1px solid #2B3731; padding-top: 5px; margin-top: 4px; line-height: 1.4;">
            <b style="color: #F3F4EF;">${campusLoc.name.split(" (")[0]}</b>
            ${(item.location?.specificLocation || item.specificLocation) ? `<br/><span style="color: #7A857C;">${item.location?.specificLocation || item.specificLocation}</span>` : ""}
          </div>
          ${actionBtnHtml}
        </div>
      `;

      const marker = L.marker([itemLat, itemLng], {
        icon: customIcon,
        riseOnHover: true,
        riseOffset: 300,
      });
      marker.bindPopup(popupContent, {
        maxWidth: 240,
        className: "custom-dark-popup",
      });

      marker.addTo(markersLayer);

      const itemId = item._id || item.id;
      markersObj[itemId] = { marker, latLng: [itemLat, itemLng] };
    });

    markersMapRef.current = markersObj;

    // Fit map bounds safely
    if (validPoints.length > 0) {
      try {
        const bounds = L.latLngBounds(validPoints);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      } catch (e) {
        // ignore
      }
    }
  }, [items, mapReady]);

  // 3. Focus and pan to specific item when selected from list
  useEffect(() => {
    if (flyToTimerRef.current) {
      clearTimeout(flyToTimerRef.current);
      flyToTimerRef.current = null;
    }

    if (!focusedItemId || !mapInstanceRef.current) return;
    const itemData = markersMapRef.current[focusedItemId];
    if (itemData && mapInstanceRef.current) {
      const map = mapInstanceRef.current;
      try {
        map.flyTo(itemData.latLng, 16, { duration: 0.8 });
        flyToTimerRef.current = setTimeout(() => {
          if (mapInstanceRef.current && itemData.marker) {
            try {
              itemData.marker.openPopup();
            } catch (e) {
              // ignore
            }
          }
        }, 850);
      } catch (e) {
        // ignore
      }
    }

    return () => {
      if (flyToTimerRef.current) {
        clearTimeout(flyToTimerRef.current);
        flyToTimerRef.current = null;
      }
    };
  }, [focusedItemId]);

  // 4. Pan when zone is changed
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedZone || selectedZone === "all") return;
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === selectedZone);
    if (loc && loc.lat && loc.lng) {
      try {
        mapInstanceRef.current.flyTo([loc.lat, loc.lng], 15, { duration: 0.8 });
      } catch (e) {
        // ignore
      }
    }
  }, [selectedZone]);

  const handleResetView = () => {
    setLocationNotice(null);
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.flyTo(SYLHET_METRO_CENTER, 13, { duration: 0.8 });
      } catch (e) {
        // ignore
      }
      if (onSelectZone) onSelectZone("all");
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setLocationNotice("Location is not supported by your browser.");
      return;
    }
    setLocating(true);
    setLocationNotice(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        const map = mapInstanceRef.current;
        const L = leafletModuleRef.current;
        if (!map || !L) return;

        try {
          if (userMarkerRef.current) {
            userMarkerRef.current.remove();
          }
          userMarkerRef.current = L.circleMarker([latitude, longitude], {
            radius: 8,
            color: "#FFFFFF",
            weight: 2.5,
            fillColor: "#3B82F6",
            fillOpacity: 0.95,
          })
            .bindTooltip("Your Location", { direction: "top" })
            .addTo(map);
          map.flyTo([latitude, longitude], 15, { duration: 0.8 });
        } catch (e) {
          // ignore
        }
      },
      () => {
        setLocating(false);
        setLocationNotice("Could not access your location. Allow location permission in browser.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    if (!locationNotice) return;
    const timer = setTimeout(() => setLocationNotice(null), 4500);
    return () => clearTimeout(timer);
  }, [locationNotice]);

  const lostCount = items.filter((i) => (i.type || i.reportType) === "lost").length;
  const foundCount = items.length - lostCount;

  const hotspotZones = [
    { id: "all", label: "All Sylhet" },
    { id: "syl_zinda", label: "Zindabazar" },
    { id: "syl_sust", label: "Kumargaon" },
    { id: "syl_upashahar", label: "Upashahar" },
    { id: "syl_shibganj", label: "Tilagarh" },
    { id: "syl_mu", label: "Bateshwar" },
  ];

  const handleHotspotSelect = (zoneId: string) => {
    if (onSelectZone) onSelectZone(zoneId);
    if (!mapInstanceRef.current) return;
    if (zoneId === "all") {
      try {
        mapInstanceRef.current.flyTo(SYLHET_METRO_CENTER, 13, { duration: 0.7 });
      } catch (e) {
        // ignore
      }
      return;
    }
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === zoneId);
    if (loc && loc.lat && loc.lng) {
      try {
        mapInstanceRef.current.flyTo([loc.lat, loc.lng], 15, { duration: 0.7 });
      } catch (e) {
        // ignore
      }
    }
  };

  return (
    <div className="w-full h-full relative">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top-Left Floating Legend & Quick Zone Chips (Desktop) */}
      <div className="hidden lg:flex absolute top-4 left-6 z-20 items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#151C19]/88 border border-[#2B3731] backdrop-blur-md shadow-xl max-w-[calc(100%-170px)] overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2.5 pr-2.5 border-r border-[#2B3731] text-[11px] font-semibold shrink-0">
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Lost ({lostCount})
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#45B58A]">
            <span className="w-2 h-2 rounded-full bg-[#45B58A]" />
            Found ({foundCount})
          </span>
        </div>

        <div className="flex items-center gap-1">
          {hotspotZones.map((zone) => {
            const isActive = selectedZone === zone.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => handleHotspotSelect(zone.id)}
                className={`interactive-pill px-2.5 py-1 rounded-xl text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-[#45B58A] text-[#111714] font-semibold shadow-xs"
                    : "text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.06]"
                }`}
              >
                {zone.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating map controls (bottom-left on desktop to stay clear of popups & sidebar toggle) */}
      <div className="absolute top-4 left-4 md:top-auto md:bottom-8 md:left-6 z-20 flex flex-col gap-2 items-start">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetView}
            className="interactive-pill px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#151C19]/90 hover:bg-[#1D2622] text-[#45B58A] border border-[#2B3731] backdrop-blur-md shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sylhet Center</span>
          </button>

          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            className="interactive-pill px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#151C19]/90 hover:bg-[#1D2622] text-[#F3F4EF] border border-[#2B3731] backdrop-blur-md shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Crosshair className={`w-3.5 h-3.5 text-[#45B58A] ${locating ? "animate-spin" : ""}`} />
            <span>{locating ? "Locating..." : "Near Me"}</span>
          </button>
        </div>

        {locationNotice && (
          <div className="animate-slide-up flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] bg-[#151C19]/95 text-amber-300 border border-amber-500/30 shadow-lg backdrop-blur-md max-w-xs">
            <span>{locationNotice}</span>
            <button
              type="button"
              onClick={() => setLocationNotice(null)}
              className="p-0.5 text-amber-300/70 hover:text-amber-200 rounded cursor-pointer shrink-0"
              aria-label="Dismiss location notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
