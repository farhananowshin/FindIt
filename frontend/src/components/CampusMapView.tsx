"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Map as LeafletMap, LayerGroup as LeafletLayerGroup, PopupEvent } from "leaflet";
import { StoredItemReport, CAMPUS_LOCATIONS, resolveCampusLocation, formatItemCategory } from "../types/item";
import { resolveImageUrl } from "../services/api";
import { attachStreetMapLayer } from "../lib/streetMapLayer";
import { MapPin, Layers, Info } from "lucide-react";

interface CampusMapViewProps {
  items: StoredItemReport[];
  onFindMatches?: (item: StoredItemReport) => void;
  onClaimItem?: (item: StoredItemReport) => void;
}

const SYLHET_METRO_CENTER: [number, number] = [24.8949, 91.8687];
const emptySubscribe = () => () => {};

export default function CampusMapView({
  items,
  onFindMatches,
  onClaimItem,
}: CampusMapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersLayerRef = useRef<LeafletLayerGroup | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);

  const itemsRef = useRef(items);
  const onFindMatchesRef = useRef(onFindMatches);
  const onClaimItemRef = useRef(onClaimItem);

  useEffect(() => {
    itemsRef.current = items;
    onFindMatchesRef.current = onFindMatches;
    onClaimItemRef.current = onClaimItem;
  }, [items, onFindMatches, onClaimItem]);

  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [mapReady, setMapReady] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  // 1. Initialize Leaflet map ONCE on mount
  useEffect(() => {
    if (!mounted || !mapContainerRef.current) return;

    let isSubscribed = true;

    import("leaflet").then((L) => {
      if (!isSubscribed || !mapContainerRef.current) return;

      const container = mapContainerRef.current as HTMLElement & { _leaflet_id?: number };
      if (container._leaflet_id) {
        delete container._leaflet_id;
      }

      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.stop();
          mapInstanceRef.current.closePopup();
          mapInstanceRef.current.remove();
        } catch (e) {
          // ignore cleanup errors
        }
        mapInstanceRef.current = null;
      }

      const map = L.map(container, {
        center: SYLHET_METRO_CENTER,
        zoom: 13,
        scrollWheelZoom: true,
      });

      mapInstanceRef.current = map;
      leafletRef.current = L;

      void attachStreetMapLayer(
        L,
        map,
        () => isSubscribed && mapInstanceRef.current === map,
        "FindIt Sylhet"
      );

      CAMPUS_LOCATIONS.forEach((loc) => {
        if (!loc.lat || !loc.lng || loc.id === "other") return;

        const hubCircle = L.circle([loc.lat, loc.lng], {
          color: "#45B58A",
          fillColor: "#45B58A",
          fillOpacity: 0.08,
          radius: 120,
          weight: 1.5,
          dashArray: "3, 3",
        }).addTo(map);

        hubCircle.bindTooltip(
          `<div style="font-family: inherit; font-size: 11px;">
             <b>${loc.name.split(" (")[0]}</b><br/>
             <span style="font-size: 10px; color: #45B58A;">${loc.zone}</span>
           </div>`,
          { permanent: false, direction: "top", className: "custom-leaflet-tooltip" }
        );

        hubCircle.on("click", () => {
          setSelectedBuilding(loc.id);
          try {
            map.flyTo([loc.lat!, loc.lng!], 15, { duration: 0.8 });
          } catch (e) {
            // ignore
          }
        });
      });

      markersLayerRef.current = L.layerGroup().addTo(map);
      leafletRef.current = L;
      mapInstanceRef.current = map;

      map.on("popupopen", (e: PopupEvent) => {
        const popupEl = e.popup.getElement();
        if (!popupEl) return;

        const matchBtn = popupEl.querySelector(".btn-find-matches");
        if (matchBtn) {
          matchBtn.addEventListener("click", () => {
            const itemId = matchBtn.getAttribute("data-item-id");
            const target = itemsRef.current.find((i) => (i._id || i.id) === itemId);
            if (target && onFindMatchesRef.current) onFindMatchesRef.current(target);
          });
        }

        const claimBtn = popupEl.querySelector(".btn-claim-item");
        if (claimBtn) {
          claimBtn.addEventListener("click", () => {
            const itemId = claimBtn.getAttribute("data-item-id");
            const target = itemsRef.current.find((i) => (i._id || i.id) === itemId);
            if (target && onClaimItemRef.current) onClaimItemRef.current(target);
          });
        }
      });

      setMapReady(true);
    });

    return () => {
      isSubscribed = false;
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
      leafletRef.current = null;
    };
  }, [mounted]);

  // 2. Update markers cleanly without destroying the map
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markersLayerRef.current || !leafletRef.current) return;

    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;

    try {
      markersLayer.clearLayers();
    } catch (e) {
      // ignore
    }

    const locationCounts: { [key: string]: number } = {};
    const validPoints: [number, number][] = [];

    items.forEach((item) => {
      const itemType = (item.type || item.reportType || "lost").toLowerCase();
      const isLost = itemType === "lost";
      const campusLoc = resolveCampusLocation(
        item.campusLocation || item.location?.campusZone,
        item.specificLocation || item.location?.specificLocation
      );

      const baseLat = campusLoc.lat || SYLHET_METRO_CENTER[0];
      const baseLng = campusLoc.lng || SYLHET_METRO_CENTER[1];

      const count = locationCounts[campusLoc.id] || 0;
      locationCounts[campusLoc.id] = count + 1;
      const angle = count * 1.35;
      const radius = count > 0 ? 0.00022 * Math.sqrt(count) : 0;
      const itemLat = baseLat + radius * Math.cos(angle);
      const itemLng = baseLng + radius * Math.sin(angle);
      validPoints.push([itemLat, itemLng]);

      const markerShadow = isLost ? "rgba(245, 158, 11, 0.45)" : "rgba(69,181,138, 0.45)";
      const typeLabel = isLost ? "LOST" : "FOUND";

      const customIcon = L.divIcon({
        className: "custom-map-pin",
        html: `
          <div style="position: relative; cursor: pointer;">
            <div style="
              background: ${isLost ? "linear-gradient(135deg, #F59E0B, #D97706)" : "linear-gradient(135deg, #45B58A, #2E8A66)"};
              width: 30px;
              height: 30px;
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 12px ${markerShadow}, 0 2px 6px rgba(0,0,0,0.4);
              border: 2px solid rgba(255, 255, 255, 0.9);
            ">
              <span style="
                display: block;
                width: 9px;
                height: 9px;
                border-radius: 50%;
                background: #111714;
                border: 2px solid #FFFFFF;
                transform: rotate(45deg);
              "></span>
            </div>
          </div>
        `,
        iconSize: [30, 34],
        iconAnchor: [15, 34],
        popupAnchor: [0, -34],
      });

      const rawUrl =
        (item.imageUrls && item.imageUrls[0]) ||
        (item.images && item.images[0]?.previewUrl) ||
        null;
      const imageUrl = resolveImageUrl(rawUrl);

      const imageHtml = imageUrl
        ? `<div style="width: 100%; height: 105px; overflow: hidden; border-radius: 10px; margin-bottom: 8px; background: #151C19;">
             <img src="${imageUrl}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'" />
           </div>`
        : "";

      const actionBtnHtml = isLost
        ? `<button class="btn-find-matches" data-item-id="${item._id || item.id}" style="
             width: 100%; padding: 8px 12px; margin-top: 8px; border-radius: 10px;
             background: #1C241E; color: #45B58A; border: 1px solid #36443A;
             font-weight: 700; font-size: 11px; cursor: pointer;
           ">View Matches</button>`
        : `<button class="btn-claim-item" data-item-id="${item._id || item.id}" style="
             width: 100%; padding: 8px 12px; margin-top: 8px; border-radius: 10px;
             background: #45B58A; color: #111714; border: none;
             font-weight: 800; font-size: 11px; cursor: pointer;
           ">Claim Item</button>`;

      const specificSpot = item.location?.specificLocation || item.specificLocation;
      const popupContent = `
        <div style="font-family: inherit; min-width: 190px; max-width: 230px; background: #1D2622; color: #F3F4EF; padding: 4px; border-radius: 12px;">
          ${imageHtml}
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
            <span style="
              background: ${isLost ? "rgba(245, 158, 11, 0.15)" : "rgba(69,181,138, 0.15)"};
              color: ${isLost ? "#F59E0B" : "#45B58A"};
              border: 1px solid ${isLost ? "rgba(245, 158, 11, 0.3)" : "rgba(69,181,138, 0.3)"};
              font-size: 9px; font-weight: 800; padding: 2px 7px; border-radius: 9999px;
            ">${typeLabel}</span>
            <span style="font-size: 10px; color: #8F9E96; font-weight: 600;">${formatItemCategory(item.category)}</span>
          </div>
          <h4 style="font-size: 13px; font-weight: 700; color: #F3F4EF; margin: 4px 0; line-height: 1.35;">
            ${item.title.replace(/^(Found|Lost)\s*[:-]?\s*/i, "").trim()}
          </h4>
          <div style="font-size: 10px; color: #A9B0AA; border-top: 1px solid #2B3731; padding-top: 5px; margin-top: 4px; line-height: 1.4;">
            <b style="color: #F3F4EF;">${campusLoc.name.split(" (")[0]}</b>
            ${specificSpot ? `<br/><span style="color: #7A857C;">${specificSpot}</span>` : ""}
          </div>
          ${actionBtnHtml}
        </div>
      `;

      L.marker([itemLat, itemLng], { icon: customIcon })
        .bindPopup(popupContent, { maxWidth: 240, className: "custom-dark-popup" })
        .addTo(markersLayer);
    });

    if (validPoints.length > 0) {
      try {
        map.fitBounds(L.latLngBounds(validPoints), { padding: [40, 40], maxZoom: 14 });
      } catch (e) {
        // ignore
      }
    }
  }, [items, mapReady]);

  const handlePanToBuilding = (buildingId: string) => {
    setSelectedBuilding(buildingId);
    if (!mapInstanceRef.current) return;

    try {
      if (buildingId === "all") {
        mapInstanceRef.current.flyTo(SYLHET_METRO_CENTER, 13, { duration: 0.9 });
      } else {
        const loc = CAMPUS_LOCATIONS.find((l) => l.id === buildingId);
        if (loc && loc.lat && loc.lng) {
          mapInstanceRef.current.flyTo([loc.lat, loc.lng], 15, { duration: 0.9 });
        }
      }
    } catch (e) {
      // ignore
    }
  };

  const lostCount = items.filter((i) => (i.type || i.reportType) === "lost").length;
  const foundCount = items.filter((i) => (i.type || i.reportType) === "found").length;

  return (
    <div className="w-full bg-[#1D2622] rounded-2xl border border-[#2B3731] shadow-xl overflow-hidden flex flex-col">
      {/* Map Control Bar */}
      <div className="p-4 bg-[#141916] border-b border-[#263029] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#45B58A]/15 text-[#45B58A] border border-[#45B58A]/30">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F3F4EF]">
              Sylhet Lost &amp; Found Map
            </h3>
            <p className="text-xs text-[#8F9E96]">
              Explore lost and found reports across Sylhet neighborhoods
            </p>
          </div>
        </div>

        {/* Quick Hub Selector */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#8F9E96] font-medium hidden sm:inline">Jump to Area:</span>
          <select
            value={selectedBuilding}
            onChange={(e) => handlePanToBuilding(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-[#2D3A31] bg-[#1C231E] text-[#F3F4EF] font-medium text-xs focus:border-[#45B58A] focus:outline-none cursor-pointer"
          >
            <option value="all">All Sylhet Areas</option>
            {CAMPUS_LOCATIONS.filter((l) => l.id !== "other").map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name.split(" (")[0]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative w-full h-[480px] sm:h-[540px] bg-[#111714]">
        {!mounted ? (
          <div className="w-full h-full flex items-center justify-center text-[#8F9E96] text-sm">
            Loading Sylhet map...
          </div>
        ) : (
          <div ref={mapContainerRef} className="w-full h-full z-0" />
        )}

        {/* Floating Legend Overlay */}
        <div className="absolute bottom-4 left-4 z-[400] bg-[#151C19]/95 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-[#2B3731] shadow-lg flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-[#F3F4EF] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#45B58A]" /> Legend
          </span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white/80 inline-block" />
            <span className="font-medium text-[#C5D0C8]">Lost ({lostCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#45B58A] border border-white/80 inline-block" />
            <span className="font-medium text-[#C5D0C8]">Found ({foundCount})</span>
          </div>
        </div>

        {/* Tip Badge */}
        <div className="absolute top-4 right-4 z-[400] bg-[#151C19]/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#2B3731] shadow-sm text-[11px] text-[#A9B0AA] hidden md:flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#45B58A]" />
          Click any pin or hub circle to inspect items
        </div>
      </div>

      {/* Footer Info */}
      <div className="px-4 py-2.5 bg-[#141916] border-t border-[#263029] flex items-center justify-between text-xs text-[#8F9E96]">
        <span>Sylhet Metropolitan Coverage (Zindabazar, Amberkhana, Bandarbazar, Upashahar, Bateshwar)</span>
        <span className="font-semibold text-[#F3F4EF]">
          {items.length} Reports Mapped
        </span>
      </div>
    </div>
  );
}
