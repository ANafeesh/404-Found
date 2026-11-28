import { MapPin, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";

/**
 * Projects Sri Lanka lat/lng coordinates into the bespoke Stitch SVG viewBox (0 0 400 620).
 * Sri Lanka geographic bounds approx: lat 5.92 (south) to 9.85 (north), lng 79.65 (west) to 81.90 (east).
 */
function projectCoordinate(lat, lng) {
  const minLat = 5.92;
  const maxLat = 9.85;
  const minLng = 79.65;
  const maxLng = 81.92;

  const x = 96 + ((lng - minLng) / (maxLng - minLng)) * 195;
  const y = 572 - ((lat - minLat) / (maxLat - minLat)) * 520;
  return {
    x: Math.max(70, Math.min(315, Math.round(x))),
    y: Math.max(55, Math.min(575, Math.round(y))),
  };
}

function getPinStyle(matchCategory) {
  if (matchCategory === "compatible") {
    return { fill: "#1F6F50", halo: "#1F6F50", label: "Recommended" };
  }
  if (matchCategory === "needs_verification") {
    return { fill: "#B86B14", halo: "#B86B14", label: "Needs Verification" };
  }
  return { fill: "#ba1a1a", halo: "#ba1a1a", label: "Incompatible" };
}

export function SriLankaMap({
  items = [],
  selectedId,
  onSelectPin,
  onResetSelection,
}) {
  const selectedItem =
    items.find((item) => item.destinationId === selectedId) || items[0] || null;

  return (
    <div className="bg-surface-container-lowest p-4 rounded-xl shadow-editorial-sm border border-primary/10 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-secondary" strokeWidth={1.75} />
          <h3 className="font-serif text-headline-sm text-primary">
            Audited Island Pins
          </h3>
        </div>
        <span className="text-label-caps uppercase tracking-wider text-outline bg-surface-container px-2.5 py-1 rounded">
          {items.length} Plotted
        </span>
      </div>

      {/* Bespoke Topological SVG Map from Stitch Screen 2 */}
      <div className="relative w-full h-[480px] bg-ivory rounded-lg overflow-hidden flex items-center justify-center p-2 border border-primary/5">
        <svg
          className="absolute inset-0 w-full h-full text-secondary-container/35 pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern
              height="28"
              id="ceylon-water-grid"
              patternUnits="userSpaceOnUse"
              width="28"
            >
              <circle cx="14" cy="14" fill="currentColor" r="0.9" />
            </pattern>
          </defs>
          <rect fill="url(#ceylon-water-grid)" height="100%" width="100%" />
        </svg>

        <svg
          className="w-full h-full max-h-[460px] select-none relative z-10"
          viewBox="0 0 400 620"
          role="img"
          aria-label="Topological map of Sri Lanka showing evaluated CeylonCompass destinations"
        >
          {/* Sri Lanka Landmass */}
          <path
            d="M 175,35 C 200,45 220,70 230,95 C 240,120 260,150 270,190 C 282,235 295,280 290,340 C 285,395 270,440 250,490 C 230,535 200,570 170,580 C 145,585 130,565 115,530 C 95,490 90,430 95,380 C 100,330 95,270 100,210 C 105,160 120,110 145,65 Z"
            fill="#E3F1ED"
            stroke="#81A6A3"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />

          {/* Central Highlands Contour */}
          <path
            d="M 160,280 C 180,270 220,280 225,320 C 230,360 215,410 180,420 C 150,425 140,380 145,340 Z"
            fill="#D8E5E2"
            opacity="0.85"
            stroke="#406562"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* Reference Cities */}
          <g transform="translate(110, 420)">
            <circle fill="#717977" r="3" />
            <text fill="#717977" fontFamily="Manrope" fontSize="10" x="-48" y="4">
              Colombo
            </text>
          </g>
          <g transform="translate(152, 62)">
            <circle fill="#717977" r="3" />
            <text fill="#717977" fontFamily="Manrope" fontSize="10" x="8" y="4">
              Jaffna
            </text>
          </g>

          {/* Dynamic Destination Pins */}
          {items.map((item) => {
            if (!item.coordinates) return null;
            const { x, y } = projectCoordinate(
              item.coordinates.lat,
              item.coordinates.lng
            );
            const style = getPinStyle(item.matchCategory);
            const isSelected = selectedItem?.destinationId === item.destinationId;
            const shortName = item.destinationName.split(" ")[0];
            const labelLeft = x > 240;

            return (
              <g
                key={item.destinationId}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => onSelectPin?.(item.destinationId)}
                role="button"
                tabIndex={0}
                aria-label={`${item.destinationName}, ${style.label}, ${item.score}% score`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectPin?.(item.destinationId);
                  }
                }}
              >
                {isSelected && (
                  <circle
                    fill={style.halo}
                    fillOpacity="0.22"
                    r="18"
                  />
                )}
                <circle
                  fill={style.fill}
                  r={isSelected ? "9.5" : "7.5"}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                {item.matchCategory === "incompatible" && (
                  <path
                    d="M -3 -3 L 3 3 M 3 -3 L -3 3"
                    stroke="#FFFFFF"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                )}
                {item.matchCategory !== "incompatible" && (
                  <circle fill="#FFFFFF" r="2.8" />
                )}

                {isSelected && (
                  <g transform={`translate(${labelLeft ? -118 : 13}, -12)`}>
                    <rect
                      fill="#FFFFFF"
                      height="24"
                      rx="5"
                      stroke="#163C3A"
                      strokeWidth="0.8"
                      width="106"
                    />
                    <text
                      fill="#121E1C"
                      fontFamily="Manrope"
                      fontSize="10"
                      fontWeight="700"
                      x="8"
                      y="15"
                    >
                      {shortName} ({item.score}%)
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="absolute bottom-3 left-3 z-20 bg-surface-container-lowest/95 backdrop-blur-md p-2.5 rounded-lg text-[11px] space-y-1.5 border border-primary/10 shadow-sm">
          <div className="text-label-caps uppercase text-outline">Match Legend</div>
          <div className="flex items-center gap-1.5 text-on-surface">
            <span className="w-2.5 h-2.5 rounded-full bg-verified" />
            <span>Recommended Match</span>
          </div>
          <div className="flex items-center gap-1.5 text-on-surface">
            <span className="w-2.5 h-2.5 rounded-full bg-caution" />
            <span>Needs Verification</span>
          </div>
          <div className="flex items-center gap-1.5 text-on-surface">
            <span className="w-2.5 h-2.5 rounded-full bg-error" />
            <span>Incompatible (Blocked)</span>
          </div>
        </div>

        {onResetSelection && selectedId && (
          <button
            type="button"
            onClick={onResetSelection}
            aria-label="Reset map selection"
            className="absolute top-3 right-3 z-20 w-9 h-9 rounded-lg bg-surface-container-lowest/95 border border-primary/10 flex items-center justify-center text-primary shadow-sm hover:bg-surface-container transition-colors"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Selected Pin Snapshot */}
      {selectedItem && (
        <div className="p-3.5 bg-ivory rounded-lg border border-primary/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-label-caps uppercase text-secondary">
              Selected Pin • {selectedItem.score}%
            </div>
            <div className="font-serif text-[16px] font-semibold text-primary truncate">
              {selectedItem.destinationName}
            </div>
            <div className="text-label-md text-on-surface-variant truncate">
              {selectedItem.region} • {selectedItem.district}
            </div>
          </div>
          <Link
            to={`/destinations/${selectedItem.destinationId}`}
            className="shrink-0 text-label-md text-secondary hover:text-primary font-semibold underline"
          >
            Open Dossier
          </Link>
        </div>
      )}
    </div>
  );
}
