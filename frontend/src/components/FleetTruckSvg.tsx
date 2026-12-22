import React from 'react';

type TruckColor = 'emerald' | 'sky' | 'amber' | 'violet' | 'rose';

const PALETTES: Record<
  TruckColor,
  { body: string; bodyDark: string; stripe: string; cab: string; cabDark: string; text: string; glow: string }
> = {
  emerald: {
    body: '#f8fafc',
    bodyDark: '#cbd5e1',
    stripe: '#10b981',
    cab: '#059669',
    cabDark: '#065f46',
    text: '#064e3b',
    glow: 'rgba(16,185,129,0.55)',
  },
  sky: {
    body: '#f8fafc',
    bodyDark: '#cbd5e1',
    stripe: '#0ea5e9',
    cab: '#0284c7',
    cabDark: '#075985',
    text: '#0c4a6e',
    glow: 'rgba(14,165,233,0.55)',
  },
  amber: {
    body: '#f8fafc',
    bodyDark: '#cbd5e1',
    stripe: '#f59e0b',
    cab: '#d97706',
    cabDark: '#92400e',
    text: '#78350f',
    glow: 'rgba(245,158,11,0.55)',
  },
  violet: {
    body: '#f8fafc',
    bodyDark: '#cbd5e1',
    stripe: '#8b5cf6',
    cab: '#7c3aed',
    cabDark: '#4c1d95',
    text: '#4c1d95',
    glow: 'rgba(139,92,246,0.55)',
  },
  rose: {
    body: '#f8fafc',
    bodyDark: '#cbd5e1',
    stripe: '#f43f5e',
    cab: '#e11d48',
    cabDark: '#9f1239',
    text: '#881337',
    glow: 'rgba(244,63,94,0.55)',
  },
};

export interface FleetTruckSvgProps {
  color?: TruckColor;
  label?: string;
  direction?: 'right' | 'left';
  breakdown?: boolean;
  className?: string;
  showBeam?: boolean;
}

/**
 * Detailed real-world style box-truck SVG with bold "FLEETMIND" branding
 * printed directly on the middle of the cargo body.
 */
export const FleetTruckSvg: React.FC<FleetTruckSvgProps> = ({
  color = 'emerald',
  label = 'FLEETMIND',
  direction = 'right',
  breakdown = false,
  className = '',
  showBeam = true,
}) => {
  const p = PALETTES[color];
  const uid = React.useId().replace(/:/g, '');
  const isLeft = direction === 'left';

  return (
    <svg
      viewBox="0 0 220 96"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${label} delivery truck`}
    >
      <defs>
        <linearGradient id={`body-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="68%" stopColor={p.body} />
          <stop offset="100%" stopColor={p.bodyDark} />
        </linearGradient>
        <linearGradient id={`cab-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.cab} />
          <stop offset="100%" stopColor={p.cabDark} />
        </linearGradient>
        <linearGradient id={`glass-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`beam-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Flip truck chassis only when moving left, keeping FLEETMIND text readable! */}
      <g transform={isLeft ? 'translate(220,0) scale(-1,1)' : undefined}>
        {/* Ground shadow */}
        <ellipse cx="104" cy="84" rx="88" ry="6" fill="rgba(2,6,23,0.55)" />

        {/* Headlight beam */}
        {showBeam && !breakdown && (
          <polygon points="196,55 220,44 220,76 196,65" fill={`url(#beam-${uid})`} />
        )}

        {/* Rear taillight glow */}
        <rect x="11" y="54" width="4" height="10" rx="1.5" fill={breakdown ? '#f59e0b' : '#ef4444'} />
        {breakdown && (
          <circle cx="13" cy="59" r="9" fill="#f59e0b" opacity="0.35" className="animate-ping" />
        )}

        {/* Chassis underframe */}
        <rect x="14" y="64" width="174" height="7" rx="2" fill="#1e293b" />
        <rect x="128" y="62" width="14" height="10" rx="2" fill="#334155" />

        {/* Cargo box body */}
        <rect
          x="13"
          y="16"
          width="126"
          height="50"
          rx="4"
          fill={`url(#body-${uid})`}
          stroke="#94a3b8"
          strokeWidth="1.2"
        />
        {/* Cargo roof highlight & vertical ribs */}
        <rect x="14" y="16" width="124" height="5" rx="2" fill="#ffffff" opacity="0.9" />
        {[34, 58, 82, 106, 126].map((x) => (
          <line key={x} x1={x} y1="22" x2={x} y2="63" stroke="#cbd5e1" strokeWidth="0.9" opacity="0.55" />
        ))}
        {/* Brand accent stripe along lower cargo box */}
        <rect x="13" y="53" width="126" height="6" fill={p.stripe} />
        <rect x="13" y="21" width="126" height="3.5" fill={p.stripe} opacity="0.85" />

        {/* Side reflector strips */}
        <rect x="26" y="65" width="9" height="2" rx="1" fill="#fbbf24" />
        <rect x="70" y="65" width="9" height="2" rx="1" fill="#fbbf24" />
        <rect x="114" y="65" width="9" height="2" rx="1" fill="#fbbf24" />

        {/* Aerodynamic connector fairing */}
        <path d="M139 24 L154 29 L154 64 L139 64 Z" fill={p.cabDark} />

        {/* Truck Cab */}
        <path
          d="M141 29 L169 29 Q176 29 180 36 L192 50 Q196 53 196 59 L196 67 Q196 71 191 71 L141 71 Z"
          fill={`url(#cab-${uid})`}
          stroke="#0f172a"
          strokeWidth="1"
          strokeOpacity="0.35"
        />
        {/* Windshield & side window */}
        <path
          d="M161 33 L169 33 Q174 33 177 38 L186 49 L161 49 Z"
          fill={`url(#glass-${uid})`}
        />
        <rect x="145" y="34" width="12" height="15" rx="2" fill={`url(#glass-${uid})`} opacity="0.85" />
        {/* Side mirror */}
        <rect x="187" y="42" width="4" height="8" rx="1" fill="#0f172a" />
        {/* Door handle */}
        <rect x="152" y="54" width="6" height="1.8" rx="0.9" fill="#e2e8f0" />
        {/* Grille */}
        <rect x="190" y="55" width="5" height="9" rx="1" fill="#0f172a" opacity="0.7" />
        <line x1="191" y1="58" x2="194" y2="58" stroke="#94a3b8" strokeWidth="0.9" />
        <line x1="191" y1="61" x2="194" y2="61" stroke="#94a3b8" strokeWidth="0.9" />
        {/* Front headlight */}
        <rect x="192" y="52" width="4" height="4.5" rx="1" fill="#fef08a" />
        {/* Front bumper */}
        <rect x="185" y="66" width="13" height="5" rx="2" fill="#334155" />

        {/* Wheels (rear twin + front steer) */}
        {[40, 66, 169].map((cx, i) => (
          <g key={cx} className={breakdown ? '' : `fm-wheel ${i === 1 ? 'fm-wheel-two' : i === 2 ? 'fm-wheel-three' : ''}`}>
            <circle cx={cx} cy="73" r="10.5" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <circle cx={cx} cy="73" r="5.5" fill="#cbd5e1" />
            <circle cx={cx} cy="73" r="2.2" fill="#1e293b" />
            <line x1={cx - 4.5} y1="73" x2={cx + 4.5} y2="73" stroke="#475569" strokeWidth="1" />
            <line x1={cx} y1="68.5" x2={cx} y2="77.5" stroke="#475569" strokeWidth="1" />
          </g>
        ))}

        {/* Breakdown smoke + hazard triangle */}
        {breakdown && (
          <g>
            <circle cx="182" cy="24" r="7" fill="#94a3b8" opacity="0.55" className="fm-smoke-puff" />
            <circle cx="192" cy="14" r="9" fill="#cbd5e1" opacity="0.4" className="fm-smoke-puff-delayed" />
            <g transform="translate(152,4)">
              <polygon points="10,2 19,17 1,17" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
              <text x="10" y="14.5" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="900">
                !
              </text>
            </g>
          </g>
        )}
      </g>

      {/* Readable FLEETMIND branding painted dead-center on the cargo body */}
      <g transform={isLeft ? 'translate(80, 0)' : 'translate(0, 0)'}>
        <text
          x="76"
          y="42.5"
          textAnchor="middle"
          fill={p.text}
          fontFamily="Inter, system-ui, sans-serif"
          fontSize="14.5"
          fontWeight="900"
          letterSpacing="1.6"
        >
          {label}
        </text>
        <text
          x="76"
          y="50.5"
          textAnchor="middle"
          fill={p.cab}
          fontFamily="ui-monospace, monospace"
          fontSize="5.6"
          fontWeight="700"
          letterSpacing="1.3"
        >
          SMART FLEET LOGISTICS
        </text>
      </g>
    </svg>
  );
};
