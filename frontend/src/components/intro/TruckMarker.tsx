import React from 'react';

interface TruckMarkerProps {
  x: number;
  y: number;
  angleDeg: number;
  label: string;
  accent: string;
  isDisrupted?: boolean;
  braking?: boolean;
  showLabel?: boolean;
  jitter?: number;
  scale?: number;
}

/**
 * Enhanced realistic top-down commercial logistics truck with finer mechanical detail:
 * - Beveled cab roofline, grille slats, brushed-metal bumper, dual side mirrors
 * - Corrugated/ribbed trailer panels with DOT reflective safety tape strips
 * - Glowing amber side marker LEDs & recessed multi-wheel axles
 * - Cold xenon headlight beams sweeping ahead & red brake bloom on emergency stop
 */
export const TruckMarker: React.FC<TruckMarkerProps> = ({
  x,
  y,
  angleDeg,
  label,
  accent,
  isDisrupted = false,
  braking = false,
  showLabel = true,
  jitter = 0,
  scale = 1,
}) => {
  const glow = isDisrupted ? '#EF4444' : accent;

  return (
    <g transform={`translate(${x}, ${y + jitter})`}>
      {/* Pulsing Hotspot / Post-Impact Hazard Halo */}
      <circle
        r={isDisrupted ? 34 : 20}
        fill={isDisrupted ? '#f59e0b' : glow}
        opacity={isDisrupted ? 0.24 : 0.14}
        className={isDisrupted ? 'animate-ping' : ''}
      />

      {/* Oriented Truck Chassis */}
      <g transform={`rotate(${angleDeg}) scale(${scale})`}>
        {/* Soft grounded contact shadow */}
        <rect x="-26" y="-10" width="52" height="22" rx="5" fill="rgba(0,0,0,0.72)" />

        {/* Cold Xenon Headlight Beam Cones */}
        <polygon
          points="23,-6 112,-28 112,-2 23,-2"
          fill="rgba(224,242,254,0.22)"
        />
        <polygon
          points="23,6 112,28 112,2 23,2"
          fill="rgba(224,242,254,0.22)"
        />

        {/* Emergency Red Brake Bloom */}
        {(braking || isDisrupted) && (
          <>
            <circle cx="-26" cy="-7" r="11" fill="#EF4444" opacity="0.55" />
            <circle cx="-26" cy="7" r="11" fill="#EF4444" opacity="0.55" />
          </>
        )}

        {/* Dual Wheels / Axles (recessed tread silhouettes) */}
        {[-19, -11, 10].map((wx) => (
          <g key={wx}>
            <rect x={wx} y="-11.5" width="6.5" height="3.2" rx="1" fill="#090d16" stroke="#334155" strokeWidth="0.6" />
            <rect x={wx} y="8.3" width="6.5" height="3.2" rx="1" fill="#090d16" stroke="#334155" strokeWidth="0.6" />
          </g>
        ))}

        {/* Corrugated / Ribbed Pearl-White Trailer */}
        <rect
          x="-25"
          y="-9.5"
          width="36"
          height="19"
          rx="2.2"
          fill="#E2E8F0"
          stroke="#64748b"
          strokeWidth="1"
        />
        {/* Panel seams / ribs catching moonlight */}
        {[-20, -15, -10, -5, 0, 5].map((rx) => (
          <line key={rx} x1={rx} y1="-9" x2={rx} y2="9" stroke="#94a3b8" strokeWidth="0.75" opacity="0.75" />
        ))}
        {/* Subtle lower grime / DOT reflective safety tape strips */}
        <rect x="-24" y="-9.5" width="34" height="1.2" fill="#f8fafc" opacity="0.7" />
        <rect x="-24" y="8.3" width="34" height="1.2" fill="#ef4444" opacity="0.65" />
        {/* Roof accent spine */}
        <rect x="-23" y="-2" width="32" height="4" rx="1" fill={glow} />

        {/* Amber side marker LEDs */}
        <circle cx="-18" cy="-9.2" r="0.9" fill="#fbbf24" />
        <circle cx="-2" cy="-9.2" r="0.9" fill="#fbbf24" />
        <circle cx="-18" cy="9.2" r="0.9" fill="#fbbf24" />
        <circle cx="-2" cy="9.2" r="0.9" fill="#fbbf24" />

        {/* Trailer-to-cab hitch / fifth wheel */}
        <rect x="10.5" y="-4" width="3" height="8" rx="1" fill="#1e293b" />

        {/* Beveled Cab + Air Deflector */}
        <path
          d="M 12.5 -8.8 L 19 -8.8 Q 24 -8 24.5 -4 L 24.5 4 Q 24 8 19 8.8 L 12.5 8.8 Z"
          fill={isDisrupted ? '#451a1a' : '#1e293b'}
          stroke={glow}
          strokeWidth="1"
        />
        {/* Dual Side Mirrors */}
        <rect x="18" y="-11.2" width="2.4" height="2.4" rx="0.5" fill="#94a3b8" />
        <rect x="18" y="8.8" width="2.4" height="2.4" rx="0.5" fill="#94a3b8" />

        {/* Windshield + Wipers */}
        <path d="M 17 -6.6 L 21.8 -5.4 L 21.8 5.4 L 17 6.6 Z" fill="#38bdf8" opacity="0.7" />
        <line x1="20.5" y1="-4.5" x2="22" y2="-1" stroke="#0f172a" strokeWidth="0.6" />
        <line x1="20.5" y1="4.5" x2="22" y2="1" stroke="#0f172a" strokeWidth="0.6" />

        {/* Brushed-metal front bumper & grille slats */}
        <rect x="23.6" y="-6.8" width="1.6" height="13.6" rx="0.8" fill="#cbd5e1" />
        {/* Headlights / post-impact amber hazards */}
        <rect x="22.8" y="-6.6" width="1.9" height="2.8" rx="0.6" fill={isDisrupted ? '#f59e0b' : '#fef9c3'} />
        <rect x="22.8" y="3.8" width="1.9" height="2.8" rx="0.6" fill={isDisrupted ? '#f59e0b' : '#fef9c3'} />

        {/* Rear taillights */}
        <rect x="-25.6" y="-7.6" width="1.8" height="3.2" rx="0.6" fill="#ef4444" />
        <rect x="-25.6" y="4.4" width="1.8" height="3.2" rx="0.6" fill="#ef4444" />
      </g>

      {/* Upright readable label */}
      {showLabel && (
        <g transform="translate(0, -25)">
          <rect
            x="-34"
            y="-10"
            width="68"
            height="16"
            rx="8"
            fill="rgba(8,11,18,0.9)"
            stroke={glow}
            strokeOpacity="0.85"
            strokeWidth="1"
          />
          <text
            textAnchor="middle"
            y="1.5"
            fill={isDisrupted ? '#FCA5A5' : '#F8FAFC'}
            fontSize="8.2"
            fontWeight="800"
            fontFamily="ui-monospace, monospace"
            letterSpacing="0.8"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};
