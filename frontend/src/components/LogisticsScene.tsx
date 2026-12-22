import React from 'react';

type Props = { variant?: 'hero' | 'compact' | 'login'; className?: string };

/** Lightweight isometric logistics artwork built entirely from SVG. */
export const LogisticsScene: React.FC<Props> = ({ variant = 'hero', className = '' }) => (
  <div className={`fm-logistics-scene fm-scene-${variant} ${className}`} aria-label="Animated isometric fleet, cargo and logistics depot illustration" role="img">
    <div className="fm-scene-glow" />
    <svg viewBox="0 0 900 470" className="fm-scene-svg" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="fmRoad" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#202A39"/><stop offset="1" stopColor="#0B111C"/></linearGradient>
        <linearGradient id="fmTruckSide" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#F8FAFC"/><stop offset="1" stopColor="#AAB8C8"/></linearGradient>
        <linearGradient id="fmTruckTop" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FFFFFF"/><stop offset="1" stopColor="#D7E0E9"/></linearGradient>
        <linearGradient id="fmBlue" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#60A5FA"/><stop offset="1" stopColor="#1D4ED8"/></linearGradient>
        <linearGradient id="fmContainer" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#64748B"/><stop offset="1" stopColor="#273449"/></linearGradient>
        <linearGradient id="fmCargo" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#F8FAFC"/><stop offset="1" stopColor="#CBD5E1"/></linearGradient>
        <filter id="fmShadow" x="-30%" y="-40%" width="160%" height="190%"><feGaussianBlur stdDeviation="12"/></filter>
        <pattern id="fmGrid" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0H0V44" stroke="#64748B" strokeOpacity=".16" strokeWidth="1"/></pattern>
      </defs>
      <path d="M0 350 510 60 900 270 390 465Z" fill="url(#fmGrid)" opacity=".7"/>
      <path d="M45 344 500 83 850 276 395 439Z" fill="url(#fmRoad)" stroke="#64748B" strokeOpacity=".25"/>
      <path d="m100 344 454-260M176 385l454-260M254 426l454-260" stroke="#94A3B8" strokeOpacity=".16" strokeWidth="2" strokeDasharray="18 18"/>
      <path d="M66 335C200 260 260 220 372 245S570 330 790 190" stroke="#60A5FA" strokeOpacity=".65" strokeWidth="3" strokeDasharray="9 12" className="fm-scene-route"/>
      <circle cx="66" cy="335" r="7" fill="#60A5FA"/><circle cx="790" cy="190" r="7" fill="#34D399"/>
      {/* depot block */}
      <g className="fm-scene-depot">
        <path d="m622 80 106-60 126 69-107 62Z" fill="#334155"/>
        <path d="m622 80 125 71v112l-125-72Z" fill="#1E293B"/>
        <path d="m747 151 107-62v112l-107 62Z" fill="#0F172A"/>
        <path d="m646 87 82-47 94 52-82 48Z" fill="#475569"/>
        <path d="m662 100 65-37 74 41-65 38Z" fill="#0B1220"/>
        <path d="m662 100 74 42v63l-74-43Z" fill="#1D4ED8" opacity=".8"/>
        <path d="m736 142 65-38v63l-65 38Z" fill="#1E40AF"/>
        <path d="M674 111v42m14-34v42m14-34v42m14-34v42" stroke="#93C5FD" strokeOpacity=".55" strokeWidth="2"/>
      </g>
      {/* shipping container */}
      <g className="fm-scene-container">
        <path d="m95 194 111-63 137 76-111 64Z" fill="#94A3B8"/>
        <path d="m95 194 137 77v91L95 283Z" fill="url(#fmContainer)"/>
        <path d="m232 271 111-64v91l-111 64Z" fill="#1E293B"/>
        <path d="m108 201 111 63v72l-111-63Z" fill="#475569"/>
        <path d="m122 210 0 71m15-63v72m15-64v72m15-64v72m15-64v72m15-64v72" stroke="#CBD5E1" strokeOpacity=".35" strokeWidth="3"/>
        <path d="m245 278 87-50" stroke="#94A3B8" strokeOpacity=".45" strokeWidth="3"/>
      </g>
      {/* floating cargo parcels */}
      <g className="fm-scene-parcel fm-parcel-one">
        <path d="m440 76 38-22 43 24-38 22Z" fill="#F8FAFC"/><path d="m440 76 43 24v40l-43-24Z" fill="#CBD5E1"/><path d="m483 100 38-22v40l-38 22Z" fill="#94A3B8"/><path d="m483 100 0 40" stroke="#64748B" strokeWidth="3"/><path d="m460 64 43 24" stroke="#60A5FA" strokeWidth="5"/>
      </g>
      <g className="fm-scene-parcel fm-parcel-two">
        <path d="m532 132 24-14 27 15-24 14Z" fill="#F8FAFC"/><path d="m532 132 27 15v26l-27-15Z" fill="#CBD5E1"/><path d="m559 147 24-14v26l-24 14Z" fill="#94A3B8"/><path d="m559 147 0 26" stroke="#64748B" strokeWidth="2"/>
      </g>
      {/* aerodynamic delivery truck, isometric 3D vector */}
      <g className="fm-scene-truck">
        <ellipse cx="466" cy="344" rx="184" ry="34" fill="#020617" opacity=".48" filter="url(#fmShadow)"/>
        <path d="m284 245 172-99 179 101-174 100Z" fill="#E2E8F0"/>
        <path d="m284 245 177 102v40L284 284Z" fill="#64748B"/>
        <path d="m461 347 174-100v40l-174 100Z" fill="#334155"/>
        <path d="m302 247 154-89 158 90-155 90Z" fill="url(#fmTruckTop)"/>
        <path d="m302 247 157 91v18l-157-91Z" fill="#CBD5E1"/>
        <path d="m459 338 155-90v18l-155 90Z" fill="#94A3B8"/>
        <path d="m325 248 131-76 135 77-132 77Z" fill="#F8FAFC"/>
        <path d="m459 326 132-77v30l-132 77Z" fill="#2563EB"/>
        <path d="m325 248 134 78v31l-134-78Z" fill="#1D4ED8"/>
        <path d="m345 248 111-64 114 65-111 64Z" fill="#DBEAFE"/>
        <path d="m459 313 111-64v26l-111 64Z" fill="url(#fmBlue)"/>
        <path d="m345 248 114 65v26l-114-65Z" fill="#60A5FA"/>
        <path d="m372 232 84-48 87 49-84 49Z" fill="#F8FAFC"/>
        <path d="m456 281 87-48v29l-87 50Z" fill="#93C5FD"/>
        <path d="m372 232 84 49v31l-84-49Z" fill="#BFDBFE"/>
        <path d="m399 217 57-33 59 34-58 33Z" fill="#0F172A"/>
        <path d="m456 251 59-33v34l-59 34Z" fill="#1E40AF"/>
        <path d="m399 217 57 34v34l-57-34Z" fill="#1D4ED8"/>
        <path d="m409 219 46-26 48 27-47 27Z" fill="#BAE6FD"/>
        <path d="m456 247 47-27v28l-47 27Z" fill="#0F172A"/>
        <path d="m409 219 47 28v28l-47-28Z" fill="#1E3A8A"/>
        <path d="m477 314 78-45" stroke="#DBEAFE" strokeWidth="3" strokeOpacity=".8"/>
        <path d="m480 326 77-44" stroke="#DBEAFE" strokeWidth="2" strokeOpacity=".55"/>
        {/* wheels */}
        <g className="fm-wheel"><ellipse cx="350" cy="332" rx="20" ry="12" fill="#020617"/><ellipse cx="350" cy="329" rx="10" ry="7" fill="#94A3B8"/><ellipse cx="350" cy="329" rx="4" ry="3" fill="#334155"/></g>
        <g className="fm-wheel fm-wheel-two"><ellipse cx="475" cy="389" rx="22" ry="13" fill="#020617"/><ellipse cx="475" cy="386" rx="11" ry="7" fill="#94A3B8"/><ellipse cx="475" cy="386" rx="4" ry="3" fill="#334155"/></g>
        <g className="fm-wheel fm-wheel-three"><ellipse cx="592" cy="320" rx="20" ry="12" fill="#020617"/><ellipse cx="592" cy="317" rx="10" ry="7" fill="#94A3B8"/><ellipse cx="592" cy="317" rx="4" ry="3" fill="#334155"/></g>
        <path d="m614 271 14 8v13l-14-8Z" fill="#FDE68A"/><path d="m296 257 12 7v10l-12-7Z" fill="#FDE68A"/>
      </g>
      {/* small van in motion */}
      <g className="fm-scene-van">
        <ellipse cx="710" cy="379" rx="82" ry="17" fill="#020617" opacity=".35" filter="url(#fmShadow)"/>
        <path d="m653 328 68-39 81 46-68 39Z" fill="#DBEAFE"/>
        <path d="m653 328 81 46v28l-81-46Z" fill="#1D4ED8"/>
        <path d="m734 374 68-39v28l-68 39Z" fill="#1E40AF"/>
        <path d="m672 327 49-28 59 34-49 28Z" fill="#F8FAFC"/>
        <path d="m721 361 59-34v26l-59 34Z" fill="#60A5FA"/>
        <path d="m672 327 49 34v26l-49-34Z" fill="#93C5FD"/>
        <path d="m730 305 24-14 29 16-24 14Z" fill="#BAE6FD"/><path d="m754 321 29-17v26l-29 17Z" fill="#1E3A8A"/>
        <ellipse cx="683" cy="390" rx="12" ry="8" fill="#020617"/><ellipse cx="683" cy="388" rx="6" ry="4" fill="#94A3B8"/>
        <ellipse cx="757" cy="431" rx="13" ry="8" fill="#020617"/><ellipse cx="757" cy="429" rx="6" ry="4" fill="#94A3B8"/>
      </g>
      <g className="fm-scene-signal"><circle cx="790" cy="190" r="17" stroke="#34D399" strokeOpacity=".35" strokeWidth="2"/><circle cx="790" cy="190" r="10" fill="#34D399" fillOpacity=".16"/><circle cx="790" cy="190" r="4" fill="#34D399"/></g>
    </svg>
    {variant !== 'compact' && <div className="fm-scene-caption"><span className="fm-scene-caption-dot"/> NETWORK IN MOTION <span>·</span> VIZAG OPERATIONS</div>}
  </div>
);
