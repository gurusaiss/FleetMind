import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Pause,
  Phone,
  Play,
  Radio,
} from 'lucide-react';
import { FleetTruckSvg } from './FleetTruckSvg';

interface OpeningStoryProps {
  onEnter: () => void;
}

const SCENES = [
  { id: 0, label: 'Routes' },
  { id: 1, label: 'Driver Phone' },
  { id: 2, label: 'Breakdown SOS' },
];

/**
 * Full-screen animated real-world showcase combining real highway photography
 * with genuinely moving FLEETMIND trucks across 7 routes, a zoom into the
 * driver's live phone screen, and a mid-route breakdown rescue animation.
 */
export const OpeningStory: React.FC<OpeningStoryProps> = ({ onEnter }) => {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [phoneLang, setPhoneLang] = useState<'te' | 'en'>('en');

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setScene((s) => (s + 1) % SCENES.length);
    }, 6000);
    return () => clearInterval(t);
  }, [playing]);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#050911] text-white overflow-hidden z-50">
      {/* Real-world highway photographic background synced to each scene with slow Ken Burns motion */}
      <img
        src={scene === 2 ? '/intro-scene-3.jpg' : scene === 1 ? '/intro-scene-2.jpg' : '/intro-scene-1.jpg'}
        alt=""
        className="absolute inset-0 w-full h-full object-cover fm-kenburns opacity-65 transition-opacity duration-700"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050911]/90 via-[#050911]/35 to-[#050911]/65 pointer-events-none" />

      {/* Minimal Top Bar */}
      <div className="absolute top-5 left-5 right-5 z-30 flex items-center justify-between">
        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#070d19]/75 border border-white/15 backdrop-blur-md">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-[#052214] font-black text-sm">
            FM
          </div>
          <span className="font-black tracking-tight text-white text-sm sm:text-base">
            FLEET<span className="text-emerald-400">MIND</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="w-10 h-10 rounded-full bg-[#070d19]/75 hover:bg-[#0d182d] border border-white/15 backdrop-blur-md flex items-center justify-center text-white transition"
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            onClick={onEnter}
            className="fm-btn-shimmer inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-extrabold bg-emerald-500 hover:bg-emerald-400 text-[#052214] shadow-xl transition"
          >
            Enter <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* SCENE 0: Real aerial highway + 4 moving FLEETMIND trucks across 7 glowing routes */}
      {scene === 0 && (
        <div className="relative z-10 w-full h-full animate-view">
          <svg viewBox="0 0 1200 680" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
            {/* 7 glowing routes laid over the real coastal highway */}
            <path d="M 80 180 C 310 110, 520 260, 790 150 S 1060 220, 1140 130" fill="none" stroke="#10b981" strokeWidth="5" strokeDasharray="14 10" className="fm-route-flow" opacity="0.95" />
            <path d="M 90 360 C 290 280, 510 420, 770 300 S 1020 380, 1130 290" fill="none" stroke="#38bdf8" strokeWidth="4.5" strokeDasharray="14 10" className="fm-route-flow" opacity="0.9" />
            <path d="M 110 520 C 340 460, 560 560, 820 460 S 1040 500, 1130 430" fill="none" stroke="#f59e0b" strokeWidth="4.5" strokeDasharray="14 10" className="fm-route-flow" opacity="0.9" />
            <path d="M 120 600 C 370 530, 590 610, 840 550 S 1030 580, 1120 530" fill="none" stroke="#a78bfa" strokeWidth="4" strokeDasharray="12 9" className="fm-route-flow" opacity="0.85" />
            <path d="M 430 200 L 560 350 L 720 320" fill="none" stroke="#10b981" strokeWidth="3" strokeDasharray="8 8" opacity="0.65" />
            <path d="M 520 360 L 620 495 L 790 475" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="8 8" opacity="0.6" />
            <path d="M 270 490 L 380 310 L 560 190" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="8 8" opacity="0.6" />

            {/* 3 Hubs */}
            {[
              { x: 95, y: 180, c: '#10b981', n: 'HUB 1' },
              { x: 105, y: 520, c: '#f59e0b', n: 'HUB 2' },
              { x: 1110, y: 290, c: '#38bdf8', n: 'HUB 3' },
            ].map((h) => (
              <g key={h.n}>
                <circle cx={h.x} cy={h.y} r="28" fill={h.c} opacity="0.24" className="animate-pulse" />
                <circle cx={h.x} cy={h.y} r="11" fill={h.c} stroke="#050911" strokeWidth="3.5" />
                <text x={h.x} y={h.y + 32} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="900">{h.n}</text>
              </g>
            ))}
          </svg>

          {/* 4 Actually Moving Trucks driving along the real-world route corridors */}
          <div className="fm-road-truck fm-rt-1">
            <FleetTruckSvg color="emerald" label="FLEETMIND" className="w-36 sm:w-44 drop-shadow-[0_14px_26px_rgba(16,185,129,0.55)]" />
          </div>
          <div className="fm-road-truck fm-rt-2">
            <FleetTruckSvg color="sky" label="FLEETMIND" className="w-32 sm:w-40 drop-shadow-[0_14px_26px_rgba(14,165,233,0.55)]" />
          </div>
          <div className="fm-road-truck fm-rt-3">
            <FleetTruckSvg color="amber" label="FLEETMIND" className="w-32 sm:w-40 drop-shadow-[0_14px_26px_rgba(245,158,11,0.5)]" />
          </div>
          <div className="fm-road-truck fm-rt-4">
            <FleetTruckSvg color="violet" label="FLEETMIND" direction="left" className="w-28 sm:w-36 drop-shadow-[0_14px_26px_rgba(139,92,246,0.5)]" />
          </div>
        </div>
      )}

      {/* SCENE 1: Zoom straight into Driver's Phone showing real FleetMind Driver Frontend */}
      {scene === 1 && (
        <div className="relative z-10 w-full h-full flex items-center justify-center px-6 animate-view">
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            {/* Zoomed Moving Truck on Real Highway */}
            <div className="hidden sm:block fm-zoom-truck">
              <FleetTruckSvg color="emerald" label="FLEETMIND" className="w-72 lg:w-96 drop-shadow-[0_24px_48px_rgba(0,0,0,0.8)]" />
            </div>

            {/* Realistic Floating Phone Frame */}
            <div className="fm-phone-frame w-[290px] sm:w-[320px] rounded-[2.6rem] p-3 bg-[#090f1d]/95 border-[3px] border-slate-600/80 shadow-[0_32px_70px_rgba(0,0,0,0.8)] backdrop-blur-xl">
              <div className="w-24 h-4 rounded-b-xl bg-slate-950 mx-auto mb-2 flex items-center justify-center">
                <div className="w-8 h-1 rounded-full bg-slate-700" />
              </div>
              <div className="rounded-[1.9rem] bg-[#0d1526] border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-black text-emerald-400 tracking-widest">FLEETMIND</div>
                    <div className="text-sm font-extrabold text-white">V-01 • {phoneLang === 'te' ? 'నేటి రూట్' : 'Today'}</div>
                  </div>
                  <button
                    onClick={() => setPhoneLang((l) => (l === 'te' ? 'en' : 'te'))}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold"
                  >
                    {phoneLang === 'te' ? 'EN' : 'తెలుగు'}
                  </button>
                </div>

                {[
                  { name: phoneLang === 'te' ? '1. MVP కాలనీ షాప్' : '1. MVP Colony', kg: '180 kg', done: true },
                  { name: phoneLang === 'te' ? '2. సీతమ్మధార' : '2. Seethammadhara', kg: '140 kg', next: true },
                  { name: phoneLang === 'te' ? '3. ద్వారకా నగర్' : '3. Dwaraka Nagar', kg: '220 kg' },
                ].map((st) => (
                  <div
                    key={st.name}
                    className={`rounded-xl p-2.5 border flex items-center justify-between ${
                      st.done
                        ? 'bg-emerald-500/12 border-emerald-500/45'
                        : st.next
                        ? 'bg-sky-500/15 border-sky-400/60'
                        : 'bg-[#080d19] border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{st.name}</div>
                      <div className="text-[10px] text-slate-400">{st.kg}</div>
                    </div>
                    {st.done ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-[#052214] text-[10px] font-black">✓</span>
                    ) : (
                      <MapPin className="w-4 h-4 text-sky-300" />
                    )}
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="py-2 rounded-xl bg-emerald-500 text-[#052214] text-[11px] font-extrabold flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {phoneLang === 'te' ? 'డన్' : 'Done'}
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

      {/* SCENE 2: Mid-Route Breakdown & Live Moving Rescue Truck */}
      {scene === 2 && (
        <div className="relative z-10 w-full h-full flex items-center justify-center animate-view">
          <div className="relative w-full max-w-5xl h-[420px] px-4">
            {/* Radar pulse around breakdown point */}
            <div className="fm-sos-radar-wrap" style={{ left: '24%', top: '62%' }}>
              <span className="fm-sos-ring" />
              <span className="fm-sos-ring fm-sos-ring-2" />
            </div>

            {/* Rescue arc */}
            <svg viewBox="0 0 1000 420" className="absolute inset-0 w-full h-full pointer-events-none">
              <path d="M 250 265 Q 520 75 790 235" fill="none" stroke="#10b981" strokeWidth="5" strokeDasharray="12 8" className="fm-route-flow" />
            </svg>

            {/* Broken down truck */}
            <div className="absolute left-[8%] sm:left-[10%] top-[46%]">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/25 border border-rose-400/60 text-rose-200 text-xs font-extrabold mb-1.5 backdrop-blur-md">
                <AlertTriangle className="w-3.5 h-3.5 animate-pulse" /> SOS
              </div>
              <FleetTruckSvg color="rose" label="FLEETMIND" breakdown showBeam={false} className="w-40 sm:w-52 drop-shadow-[0_18px_36px_rgba(244,63,94,0.45)]" />
            </div>

            {/* Nearby Rescue Truck moving toward breakdown */}
            <div className="fm-rescue-move absolute right-[6%] top-[34%]">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 text-xs font-extrabold mb-1.5 backdrop-blur-md">
                <Radio className="w-3.5 h-3.5 animate-pulse" /> V-04 • 7 min
              </div>
              <FleetTruckSvg color="emerald" label="FLEETMIND" direction="left" className="w-36 sm:w-48 drop-shadow-[0_18px_36px_rgba(16,185,129,0.5)]" />
            </div>

            {/* Floating mini Call pill */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-5 py-2.5 rounded-full bg-[#070e1c]/85 border border-emerald-400/45 backdrop-blur-md shadow-2xl">
              <Phone className="w-4 h-4 text-emerald-400" />
              <span className="text-xs sm:text-sm font-bold text-white">Nearby Truck Connected</span>
            </div>
          </div>
        </div>
      )}

      {/* Minimal Scene Switcher Dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 p-1.5 rounded-full bg-[#070d19]/75 border border-white/15 backdrop-blur-md">
        {SCENES.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setScene(s.id);
              setPlaying(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
              scene === s.id
                ? 'bg-emerald-500 text-[#052214]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
};
