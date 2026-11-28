import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";

function getPinColor(matchCategory) {
  if (matchCategory === "compatible") {
    return { bg: "#0284C7", label: "Recommended" };
  }
  if (matchCategory === "needs_verification") {
    return { bg: "#D97706", label: "Verify Locally" };
  }
  return { bg: "#DC2626", label: "Incompatible" };
}

function createPinIcon(item, isSelected) {
  const { bg } = getPinColor(item.matchCategory);
  const size = isSelected ? 34 : 26;
  const shortName = (item.destinationName || "").split(" ")[0];

  const html = `
    <div style="position: relative; width: ${size}px; height: ${size}px; display: flex; align-items: center; justify-content: center;">
      ${
        isSelected
          ? `<div style="position: absolute; inset: -5px; border-radius: 9999px; background: ${bg}33; animation: pulse 2s infinite;"></div>`
          : ""
      }
      <div style="
        width: ${size}px;
        height: ${size}px;
        border-radius: 9999px;
        background: ${bg};
        border: 2.5px solid #FFFFFF;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #FFFFFF;
        font-weight: 700;
        font-size: ${isSelected ? 11 : 9}px;
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      ">
        ${item.score ?? "•"}
      </div>
      ${
        isSelected
          ? `<div style="
              position: absolute;
              bottom: 100%;
              left: 50%;
              transform: translateX(-50%) translateY(-6px);
              background: #1E293B;
              color: #FFFFFF;
              font-size: 11px;
              font-weight: 600;
              padding: 2px 8px;
              border-radius: 4px;
              white-space: nowrap;
              box-shadow: 0 2px 6px rgba(0,0,0,0.25);
              pointer-events: none;
            ">
              ${shortName}
            </div>`
          : ""
      }
    </div>
  `;

  return L.divIcon({
    className: "custom-leaflet-pin",
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 4],
  });
}

export function SriLankaMap({
  items = [],
  selectedId,
  onSelectPin,
  onResetSelection,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});

  const selectedItem =
    items.find((item) => item.destinationId === selectedId) || items[0] || null;

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Sri Lanka central coordinates
    const map = L.map(mapContainerRef.current, {
      center: [7.8731, 80.7718],
      zoom: 7,
      minZoom: 6,
      maxZoom: 14,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous markers
    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    items.forEach((item) => {
      if (!item.coordinates || !item.coordinates.lat || !item.coordinates.lng) return;

      const isSelected = selectedId === item.destinationId;
      const icon = createPinIcon(item, isSelected);

      const marker = L.marker([item.coordinates.lat, item.coordinates.lng], {
        icon,
        title: item.destinationName,
      }).addTo(map);

      // Popup Content
      const popupHtml = `
        <div style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 2px; min-width: 150px;">
          <div style="font-size: 11px; font-weight: 700; color: #0284C7; text-transform: uppercase;">
            Match Score: ${item.score}/100
          </div>
          <div style="font-size: 13px; font-weight: 700; color: #1E293B; margin: 2px 0;">
            ${item.destinationName}
          </div>
          <div style="font-size: 11px; color: #64748B; margin-bottom: 6px;">
            ${item.region || ""}${item.district ? ` · ${item.district}` : ""}
          </div>
          <a href="/destinations/${item.destinationId}" style="
            display: inline-block;
            font-size: 11px;
            font-weight: 600;
            color: #FFFFFF;
            background: #0284C7;
            padding: 3px 8px;
            border-radius: 4px;
            text-decoration: none;
          ">
            View Details &rarr;
          </a>
        </div>
      `;
      marker.bindPopup(popupHtml);

      marker.on("click", () => {
        onSelectPin?.(item.destinationId);
      });

      markersRef.current[item.destinationId] = marker;
    });

    // If a marker is selected, pan to it smoothly and open popup
    if (selectedId && markersRef.current[selectedId]) {
      const selectedMarker = markersRef.current[selectedId];
      const targetItem = items.find((i) => i.destinationId === selectedId);
      if (targetItem?.coordinates) {
        map.panTo([targetItem.coordinates.lat, targetItem.coordinates.lng], {
          animate: true,
          duration: 0.6,
        });
        selectedMarker.openPopup();
      }
    }
  }, [items, selectedId, onSelectPin]);

  const handleReset = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([7.8731, 80.7718], 7, { animate: true });
    }
    onResetSelection?.();
  };

  return (
    <div className="bg-surface-container-lowest p-4 rounded-xl border border-primary/12 flex flex-col gap-3 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" strokeWidth={2} aria-hidden="true" />
          <h3 className="font-serif text-[18px] font-semibold text-primary">
            Interactive Sri Lanka Map
          </h3>
        </div>
        <span className="text-label-caps uppercase tracking-wider text-on-surface-variant bg-surface-container px-2 py-0.5 rounded tabular-nums font-semibold">
          {items.length} plotted
        </span>
      </div>

      {/* Real Interactive Leaflet OpenStreetMap Container */}
      <div className="relative w-full h-[460px] rounded-lg overflow-hidden border border-primary/10 shadow-inner">
        <div
          ref={mapContainerRef}
          className="w-full h-full z-10"
          style={{ minHeight: "460px" }}
        />

        {/* Legend */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-white/95 backdrop-blur-md p-2.5 rounded-md text-[11px] space-y-1.5 border border-primary/15 shadow-md">
          <div className="text-label-caps uppercase font-bold text-on-surface-variant">
            Pin Key (Score)
          </div>
          <div className="flex items-center gap-2 text-on-surface">
            <span className="w-3 h-3 rounded-full bg-[#0284C7] shrink-0 border border-white shadow-sm" aria-hidden="true" />
            <span>Recommended Match</span>
          </div>
          <div className="flex items-center gap-2 text-on-surface">
            <span className="w-3 h-3 rounded-full bg-[#D97706] shrink-0 border border-white shadow-sm" aria-hidden="true" />
            <span>Verify Locally</span>
          </div>
          <div className="flex items-center gap-2 text-on-surface">
            <span className="w-3 h-3 rounded-full bg-[#DC2626] shrink-0 border border-white shadow-sm" aria-hidden="true" />
            <span>Incompatible</span>
          </div>
        </div>

        {/* Reset View Button */}
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset map view"
          title="Reset map view"
          className="absolute top-3 right-3 z-[1000] w-9 h-9 rounded-md bg-white border border-primary/15 flex items-center justify-center text-primary hover:bg-surface-container shadow-md transition-colors"
        >
          <RotateCcw className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      {/* Selected Pin Summary */}
      {selectedItem && (
        <div className="p-3 bg-surface-container-low rounded-md border border-primary/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-primary tabular-nums">
              Focused Destination · {selectedItem.score}/100 Match
            </div>
            <div className="font-serif text-[16px] font-semibold text-primary truncate">
              {selectedItem.destinationName}
            </div>
            <div className="text-label-md text-on-surface-variant truncate">
              {selectedItem.region} · {selectedItem.district}
            </div>
          </div>
          <Link
            to={`/destinations/${selectedItem.destinationId}`}
            className="shrink-0 text-label-md bg-primary text-white hover:bg-primary/90 px-3 py-1.5 rounded-md font-semibold text-xs transition-colors"
          >
            View Details &rarr;
          </Link>
        </div>
      )}
    </div>
  );
}
