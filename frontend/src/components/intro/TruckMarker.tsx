import React from 'react';

interface TruckMarkerProps {
  x: number;
  y: number;
  angleDeg: number;
  label: string;
  accent: string;
  isDisrupted?: boolean;
  showLabel?: boolean;
  jitter?: number;
  scale?: number;
}

/**
 * Sleek realistic top-down Indian commercial logistics box truck aligned
 * to the exact tangent of its assigned SVG road path.
 */
export const TruckMarker: React.FC<TruckMarkerProps> = ({
  x,
  y,
  angleDeg,
  label,
  accent,
  isDisrupted = false,
  showLabel = true,
  jitter = 0,
  scale = 1,
}) => {
  const glow = isDisrupted ? '#EF4444' : accent;

  return (
    <g transform={`translate(${x}, ${y + jitter})`}>
      {/* Pulsing Hotspot / Warning halo */}
      <circle
        r={isDisrupted ? 28 : 20}
        fill={glow}
        opacity={isDisrupted ? 0.28 : 0.16}
        className={isDisrupted ? 'animate-ping' : ''}
      />

      {/* Oriented realistic top-down commercial truck */}
      <g transform={`rotate(${angleDeg}) scale(${scale})`}>
        {/* Soft ground contact shadow */}
        <rect x="-24" y="-9" width="48" height="20" rx="5" fill="rgba(0,0,0,0.65)" />

        {/* Headlight light cones leading forward (+X) */}
        {!isDisrupted && (
          <>
            <polygon points="22,-6 52,-14 52,-1 22,-2" fill="rgba(248,250,252,0.22)" />
            <polygon points="22,6 52,14 52,1 22,2" fill="rgba(248,250,252,0.22)" />
          </>
        )}

        {/* Wheels */}
        <rect x="-17" y="-11" width="7" height="3" rx="1" fill="#0f172a" />
        <rect x="-17" y="8" width="7" height="3" rx="1" fill="#0f172a" />
        <rect x="9" y="-11" width="7" height="3" rx="1" fill="#0f172a" />
        <rect x="9" y="8" width="7" height="3" rx="1" fill="#0f172a" />

        {/* Pearl-white ribbed cargo trailer */}
        <rect
          x="-23"
          y="-9"
          width="33"
          height="18"
          rx="2.5"
          fill="#E2E8F0"
          stroke={glow}
          strokeWidth="1.2"
        />
        <line x1="-15" y1="-8.5" x2="-15" y2="8.5" stroke="#94a3b8" strokeWidth="0.8" />
        <line x1="-6" y1="-8.5" x2="-6" y2="8.5" stroke="#94a3b8" strokeWidth="0.8" />
        <line x1="2" y1="-8.5" x2="2" y2="8.5" stroke="#94a3b8" strokeWidth="0.8" />

        {/* Colored aerodynamic stripe along roof */}
        <rect x="-22" y="-1.8" width="31" height="3.6" rx="1" fill={glow} />

        {/* Truck Cab */}
        <path
          d="M 10 -8.5 L 18 -8.5 Q 23 -8 23 -4 L 23 4 Q 23 8 18 8.5 L 10 8.5 Z"
          fill={isDisrupted ? '#7f1d1d' : '#1e293b'}
          stroke={glow}
          strokeWidth="1.1"
        />
        {/* Windshield */}
        <path d="M 15 -6.2 L 20 -5 L 20 5 L 15 6.2 Z" fill="#38bdf8" opacity="0.65" />

        {/* Headlights / Hazard blinkers */}
        <rect x="21.5" y="-6.2" width="2" height="3" rx="0.6" fill={isDisrupted ? '#f59e0b' : '#fef9c3'} />
        <rect x="21.5" y="3.2" width="2" height="3" rx="0.6" fill={isDisrupted ? '#f59e0b' : '#fef9c3'} />

        {/* Rear taillights */}
        <rect x="-23.5" y="-7.5" width="1.8" height="3.2" rx="0.6" fill="#ef4444" />
        <rect x="-23.5" y="4.3" width="1.8" height="3.2" rx="0.6" fill="#ef4444" />
      </g>

      {/* Upright readable label */}
      {showLabel && (
        <g transform="translate(0, -24)">
          <rect
            x="-31"
            y="-10"
            width="62"
            height="16"
            rx="8"
            fill="rgba(8,11,18,0.88)"
            stroke={glow}
            strokeOpacity="0.85"
            strokeWidth="1"
          />
          <text
            textAnchor="middle"
            y="1.5"
            fill={isDisrupted ? '#FCA5A5' : '#F8FAFC'}
            fontSize="8.5"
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
