import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Pause,
  Play,
  Phone,
  Radio,
  ShieldCheck,
  Sparkles,
  Truck,
  Wrench,
} from 'lucide-react';
import { FleetTruckSvg } from './FleetTruckSvg';

interface OpeningStoryProps {
  onEnter: () => void;
}

const SCENES = [
  {
    id: 0,
    badge: '01 • SMART ROUTING',
    title: '4 FleetMind Trucks • 7 Optimized Routes',
    subtitle: 'Every order matched to the nearest hub, best vehicle, and shortest safe path.',
  },
  {
    id: 1,
    badge: '02 • DRIVER PHONE VIEW',
    title: 'Zoom Right Into the Driver’s Phone',
    subtitle: 'Simple stop list in Telugu & English — zero clutter, one-tap Navigate & Done.',
  },
  {
    id: 2,
    badge: '03 • BREAKDOWN RESCUE',
    title: 'Mid-Route Breakdown? Nearby Rescue in Seconds',
    subtitle: 'One SOS tap scans nearby idle/moving trucks so urgent cargo never gets stuck.',
  },
];

export const OpeningStory: React.FC<OpeningStoryProps> = ({ onEnter }) => {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [phoneLang, setPhoneLang] = useState<'te' | 'en'>('en');

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setScene((s) => (s + 1) % SCENES.length);
    }, 5600);
    return () => clearInterval(id);
  }, [playing]);

  const active = SCENES[scene];

  return (
    <div
      className="min-h-screen bg-[#060a13] text-slate-50 flex flex-col justify-between overflow-hidden relative"
      style={{
        backgroundImage:
          'radial-gradient(65% 50% at 15% 15%, rgba(16,185,129,0.14), transparent 65%), radial-gradient(55% 45% at 85% 80%, rgba(14,165,233,0.13), transparent 65%)',
      }}
    >
      {/* Top Bar */}
      <header className="relative z-20 flex items-center justify-between px-5 sm:px-9 py-4 border-b border-slate-800/70 bg-[#060a13]/75 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-[#052214] font-black text-lg shadow-lg shadow-emerald-500/20">
            FM
          </div>
          <div>
            <div className="font-extrabold text-lg tracking-tight text-white leading-none">
              FLEET<span className="text-emerald-400">MIND</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Smart Fleet &amp; Delivery Platform</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700/70 transition"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            onClick={onEnter}
            className="fm-btn-shimmer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-emerald-500 hover:bg-emerald-400 text-[#052214] shadow-lg shadow-emerald-500/25 transition"
          >
            Sign In / Enter <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-6 flex flex-col justify-center gap-6">
        {/* Scene Heading */}
        <div key={`head-${scene}`} className="animate-view text-center max-w-3xl mx-auto space-y-2.5">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-extrabold tracking-widest bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" /> {active.badge}
          </span>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-[1.08]">
            {active.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300">{active.subtitle}</p>
        </div>

        {/* Animated Interactive Stage */}
        <div className="relative rounded-3xl border border-slate-800 bg-[#0b1222]/90 shadow-2xl overflow-hidden min-h-[370px] sm:min-h-[410px] flex items-center justify-center p-4 sm:p-6">
          {/* Background grid */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* SCENE 1: 4 Trucks across 7 Optimized Routes */}
          {scene === 0 && (
            <div className="relative w-full h-[330px] sm:h-[360px] animate-view">
              <svg viewBox="0 0 920 360" className="w-full h-full">
                {/* 7 Glowing Multi-Depot Route Paths */}
                <path id="r1" d="M110,95 C240,60 330,115 470,82 C610,50 715,92 835,70" fill="none" stroke="#10b981" strokeWidth="4" strokeDasharray="10 8" className="fm-route-flow" opacity="0.9" />
                <path id="r2" d="M110,95 C195,180 305,165 445,175 C570,185 690,145 810,165" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeDasharray="10 8" className="fm-route-flow" opacity="0.85" />
                <path id="r3" d="M125,265 C270,220 390,260 545,235 C685,212 750,255 845,235" fill="none" stroke="#f59e0b" strokeWidth="3.5" strokeDasharray="10 8" className="fm-route-flow" opacity="0.85" />
                <path id="r4" d="M125,265 C230,320 385,315 535,295 C675,276 740,320 825,298" fill="none" stroke="#a78bfa" strokeWidth="3.5" strokeDasharray="10 8" className="fm-route-flow" opacity="0.8" />
                {/* Secondary branch routes (5, 6, 7) */}
                <path d="M470,82 L515,135 L605,112" fill="none" stroke="#10b981" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.55" />
                <path d="M445,175 L485,235 L410,255" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.55" />
                <path d="M290,295 L350,210 L325,135" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.5" />

                {/* Hub Markers (3 Depots) */}
                {[
                  { x: 110, y: 95, label: 'HUB A • MVP', color: '#10b981' },
                  { x: 125, y: 265, label: 'HUB B • Gajuwaka', color: '#f59e0b' },
                  { x: 825, y: 165, label: 'HUB C • Madhurawada', color: '#38bdf8' },
                ].map((h) => (
                  <g key={h.label}>
                    <circle cx={h.x} cy={h.y} r="20" fill={h.color} opacity="0.16" className="animate-pulse" />
                    <circle cx={h.x} cy={h.y} r="9" fill={h.color} stroke="#060a13" strokeWidth="3" />
                    <rect x={h.x - 54} y={h.y + 15} width="108" height="20" rx="10" fill="#0f172a" stroke={h.color} strokeOpacity="0.6" />
                    <text x={h.x} y={h.y + 28.5} textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="800">
                      {h.label}
                    </text>
                  </g>
                ))}

                {/* Delivery Stop Pins */}
                {[
                  [285, 84], [470, 82], [660, 74], [835, 70],
                  [295, 169], [445, 175], [635, 158],
                  [345, 240], [545, 235], [725, 236],
                  [355, 310], [535, 295], [735, 305],
                ].map(([cx, cy], idx) => (
                  <g key={idx}>
                    <circle cx={cx} cy={cy} r="5.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                  </g>
                ))}
              </svg>

              {/* 4 Animated Real-World FLEETMIND Trucks gliding over the routes */}
              <div className="fm-stage-truck fm-stage-t1">
                <FleetTruckSvg color="emerald" label="FLEETMIND" className="w-28 sm:w-36 drop-shadow-[0_10px_22px_rgba(16,185,129,0.45)]" />
                <span className="fm-truck-pill border-emerald-400/50 text-emerald-300">V-01 • Route 1 &amp; 5</span>
              </div>
              <div className="fm-stage-truck fm-stage-t2">
                <FleetTruckSvg color="sky" label="FLEETMIND" className="w-28 sm:w-36 drop-shadow-[0_10px_22px_rgba(14,165,233,0.45)]" />
                <span className="fm-truck-pill border-sky-400/50 text-sky-300">V-02 • Route 2 &amp; 6</span>
              </div>
              <div className="fm-stage-truck fm-stage-t3">
                <FleetTruckSvg color="amber" label="FLEETMIND" className="w-28 sm:w-36 drop-shadow-[0_10px_22px_rgba(245,158,11,0.4)]" />
                <span className="fm-truck-pill border-amber-400/50 text-amber-300">V-03 • Route 3 &amp; 7</span>
              </div>
              <div className="fm-stage-truck fm-stage-t4">
                <FleetTruckSvg color="violet" label="FLEETMIND" className="w-24 sm:w-32 drop-shadow-[0_10px_22px_rgba(139,92,246,0.4)]" />
                <span className="fm-truck-pill border-violet-400/50 text-violet-300">V-04 • Route 4</span>
              </div>

              {/* Floating Live Summary Chips */}
              <div className="hidden md:flex absolute top-3 right-3 gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 7 Routes Ready
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/35 text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" /> Load Limits Checked
                </span>
              </div>
            </div>
          )}

          {/* SCENE 2: Zoom to Driver -> Live Phone Screen Format */}
          {scene === 1 && (
            <div className="relative w-full grid md:grid-cols-12 gap-6 items-center animate-view py-2">
              {/* Left: Zoomed-in Truck & Route Highlight */}
              <div className="md:col-span-6 flex flex-col items-center justify-center space-y-4">
                <div className="relative w-full max-w-sm rounded-3xl p-5 bg-gradient-to-br from-emerald-500/10 to-sky-500/5 border border-emerald-500/30 text-center">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold mb-3">
                    <Navigation className="w-3.5 h-3.5" /> ZOOMED: TRUCK V-01 • RAMESH NAIDU
                  </div>
                  <div className="fm-zoom-truck mx-auto w-56 sm:w-64">
                    <FleetTruckSvg color="emerald" label="FLEETMIND" className="w-full drop-shadow-[0_18px_32px_rgba(16,185,129,0.45)]" />
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                    <div className="bg-[#070d1a] rounded-xl py-2 px-1 border border-slate-800">
                      <div className="text-sm font-extrabold text-white">4</div>
                      <div className="text-[10px] text-slate-400">Stops</div>
                    </div>
                    <div className="bg-[#070d1a] rounded-xl py-2 px-1 border border-slate-800">
                      <div className="text-sm font-extrabold text-emerald-400">86%</div>
                      <div className="text-[10px] text-slate-400">Load Fill</div>
                    </div>
                    <div className="bg-[#070d1a] rounded-xl py-2 px-1 border border-slate-800">
                      <div className="text-sm font-extrabold text-sky-400">18 km</div>
                      <div className="text-[10px] text-slate-400">Total Trip</div>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-400 max-w-sm text-center">
                  Drivers don’t see complicated tables. They open one clean mobile screen sent on WhatsApp.
                </p>
              </div>

              {/* Right: Realistic Phone Frame showing FleetMind Driver Frontend */}
              <div className="md:col-span-6 flex justify-center">
                <div className="fm-phone-frame w-[285px] sm:w-[305px] rounded-[2.4rem] p-3 bg-[#090f1d] border-[3px] border-slate-700 shadow-[0_28px_60px_rgba(0,0,0,0.65)] relative">
                  {/* Phone Notch */}
                  <div className="w-24 h-4 rounded-b-xl bg-slate-900 mx-auto mb-2 flex items-center justify-center">
                    <div className="w-8 h-1 rounded-full bg-slate-700" />
                  </div>
                  {/* Phone Inner Screen */}
                  <div className="rounded-[1.7rem] bg-[#0e1526] border border-slate-800 p-3.5 space-y-2.5 text-left">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-bold text-emerald-400 tracking-wider">FLEETMIND DRIVER</div>
                        <div className="text-sm font-extrabold text-white">V-01 • {phoneLang === 'te' ? 'నేటి రూట్' : 'Today’s Stops'}</div>
                      </div>
                      <button
                        onClick={() => setPhoneLang((l) => (l === 'te' ? 'en' : 'te'))}
                        className="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold"
                      >
                        {phoneLang === 'te' ? 'EN' : 'తెలుగు'}
                      </button>
                    </div>

                    {[
                      { name: phoneLang === 'te' ? '1. MVP కాలనీ షాప్' : '1. MVP Colony Mart', kg: '180 kg', done: true },
                      { name: phoneLang === 'te' ? '2. సీతమ్మధార స్టోర్' : '2. Seethammadhara Store', kg: '140 kg', done: false, next: true },
                      { name: phoneLang === 'te' ? '3. ద్వారకా నగర్' : '3. Dwaraka Nagar Hub', kg: '220 kg', done: false },
                    ].map((s) => (
                      <div
                        key={s.name}
                        className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                          s.done
                            ? 'bg-emerald-500/10 border-emerald-500/40'
                            : s.next
                            ? 'bg-sky-500/10 border-sky-400/50'
                            : 'bg-[#080d19] border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{s.name}</div>
                          <div className="text-[10px] text-slate-400">{s.kg}</div>
                        </div>
                        {s.done ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-[#052214] text-[10px] font-black">✓</span>
                        ) : (
                          <span className="px-2 py-1 rounded-lg bg-sky-500/20 text-sky-300 text-[10px] font-bold flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> Go
                          </span>
                        )}
                      </div>
                    ))}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="py-2 rounded-xl bg-emerald-500 text-[#052214] text-[11px] font-extrabold flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {phoneLang === 'te' ? 'డెలివరీ అయింది' : 'Mark Done'}
                      </div>
                      <div className="py-2 rounded-xl bg-slate-800 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SCENE 3: Mid-Route Breakdown & Nearby SOS Rescue */}
          {scene === 2 && (
            <div className="relative w-full grid md:grid-cols-12 gap-6 items-center animate-view py-2">
              {/* Left: Live Radar Rescue Map */}
              <div className="md:col-span-7 relative h-[280px] sm:h-[310px] rounded-2xl bg-[#070d1a] border border-slate-800 overflow-hidden p-4">
                {/* Expanding Radar Rings around Broken Truck */}
                <div className="fm-sos-radar-wrap" style={{ left: '34%', top: '54%' }}>
                  <span className="fm-sos-ring" />
                  <span className="fm-sos-ring fm-sos-ring-2" />
                </div>

                {/* Rescue Arc SVG */}
                <svg viewBox="0 0 500 280" className="absolute inset-0 w-full h-full pointer-events-none">
                  <path
                    d="M 165 152 Q 270 65 390 105"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3.5"
                    strokeDasharray="8 6"
                    className="fm-route-flow"
                  />
                  <line x1="165" y1="152" x2="365" y2="215" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 7" opacity="0.55" />
                </svg>

                {/* Broken Truck */}
                <div className="absolute left-[10%] sm:left-[12%] top-[36%]">
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/50 text-rose-300 text-[10px] font-bold mb-1">
                    <AlertTriangle className="w-3 h-3" /> V-01 Breakdown • NAD Jn
                  </div>
                  <FleetTruckSvg color="rose" label="FLEETMIND" breakdown showBeam={false} className="w-32 sm:w-40" />
                </div>

                {/* Nearby Rescue Truck 1 */}
                <div className="absolute right-[5%] top-[18%] bg-[#0e172a]/95 border border-emerald-500/50 rounded-2xl p-2.5 shadow-xl">
                  <div className="text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                    <Radio className="w-3 h-3 animate-pulse" /> RESCUE MATCH • 2.4 km
                  </div>
                  <FleetTruckSvg color="emerald" label="FLEETMIND" direction="left" className="w-24 sm:w-28 mt-1" />
                  <div className="text-[10px] text-slate-300 font-semibold">V-04 • 850 kg free • 7 min</div>
                </div>

                {/* Nearby Partner Truck 2 */}
                <div className="absolute right-[7%] bottom-[8%] bg-[#0e172a]/90 border border-sky-500/40 rounded-xl px-3 py-2 shadow-lg">
                  <div className="text-[10px] font-bold text-sky-300 flex items-center gap-1">
                    <Truck className="w-3 h-3" /> Partner Agent • 4.1 km
                  </div>
                  <div className="text-[10px] text-slate-400">Mini Truck • 1000 kg free</div>
                </div>
              </div>

              {/* Right: SOS Recovery Card */}
              <div className="md:col-span-5 space-y-3 text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px] font-bold">
                  <Wrench className="w-3.5 h-3.5" /> SOS BREAKDOWN FLOW
                </div>
                <h3 className="text-xl font-extrabold text-white leading-snug">
                  Urgent cargo transferred before customers even notice a delay
                </h3>
                <div className="space-y-2 text-xs sm:text-sm text-slate-300">
                  <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#080e1c] border border-slate-800">
                    <span className="w-6 h-6 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center font-bold text-xs shrink-0">1</span>
                    <span>Driver taps <b>Breakdown SOS</b> from the phone screen with exact GPS &amp; load weight.</span>
                  </div>
                  <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#080e1c] border border-slate-800">
                    <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">2</span>
                    <span>FleetMind finds <b>nearby trucks &amp; verified mechanics</b> with enough space right away.</span>
                  </div>
                  <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#080e1c] border border-slate-800">
                    <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center font-bold text-xs shrink-0">3</span>
                    <span className="flex items-center gap-1.5">One-tap <Phone className="w-3.5 h-3.5 text-sky-300 inline" /> Call or WhatsApp dispatches help and re-plans remaining stops.</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scene Switcher Pills + Progress Bar */}
        <div className="grid sm:grid-cols-3 gap-3">
          {SCENES.map((s) => {
            const isAct = s.id === scene;
            return (
              <button
                key={s.id}
                onClick={() => {
                  setScene(s.id);
                  setPlaying(false);
                }}
                className={`text-left p-3.5 rounded-2xl border transition relative overflow-hidden ${
                  isAct
                    ? 'bg-emerald-500/12 border-emerald-500/50 text-white shadow-lg shadow-emerald-500/10'
                    : 'bg-[#0c1322]/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <div className="text-[10px] font-extrabold tracking-widest uppercase text-emerald-400">{s.badge}</div>
                <div className="text-xs sm:text-sm font-bold mt-1 leading-snug">{s.title}</div>
                {isAct && playing && <div className="fm-story-progress" />}
              </button>
            );
          })}
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="relative z-20 px-5 sm:px-9 py-3.5 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 bg-[#060a13]/75">
        <span>Built for Multi-Depot Distributors • Drivers • Agents • Customers</span>
        <button onClick={onEnter} className="text-emerald-400 hover:text-emerald-300 font-bold inline-flex items-center gap-1">
          Skip intro &amp; go to Login / Sign Up <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </footer>
    </div>
  );
};
