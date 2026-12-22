import React, { useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { FleetMindIntro } from './intro/FleetMindIntro';

interface OpeningStoryProps {
  onEnter: () => void;
}

/**
 * Two-stage opening experience before Login / Sign Up:
 * 1) Real-world watermark-free highway intro video (/fleetmind-intro.mp4)
 *    -> click "Next" to proceed
 * 2) 32-second procedural cinematic FleetMindIntro (8 routes -> 4 trucks ->
 *    breakdown -> volumetric smoke -> 3D FLEETMIND AI reveal)
 *    -> automatically (or on "Skip Intro") proceeds to Login / Sign Up.
 */
export const OpeningStory: React.FC<OpeningStoryProps> = ({ onEnter }) => {
  const [stage, setStage] = useState<'video' | 'cinematic'>('video');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);

  if (stage === 'cinematic') {
    return <FleetMindIntro onComplete={onEnter} />;
  }

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    const next = !muted;
    v.muted = next;
    setMuted(next);
    if (!next) {
      v.play().catch(() => {});
    }
  };

  const replay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  };

  return (
    <div className="fixed inset-0 w-screen h-[100dvh] bg-black overflow-hidden z-50">
      <video
        ref={videoRef}
        src="/fleetmind-intro.mp4"
        autoPlay
        muted={muted}
        loop
        playsInline
        preload="auto"
        className="w-full h-full object-cover"
      />

      {/* Subtle bottom gradient for dock contrast */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent z-[900]" />

      {/* Top-right shortcut to jump directly to Login / Sign Up */}
      <button
        type="button"
        onClick={onEnter}
        className="fixed top-4 right-4 z-[9999] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-black/65 hover:bg-black/85 text-white border border-white/25 backdrop-blur-md shadow-xl transition"
      >
        Skip to Login <ArrowRight className="w-3.5 h-3.5" />
      </button>

      {/* Always-visible centered bottom glass control dock */}
      <div className="fixed left-1/2 -translate-x-1/2 bottom-5 sm:bottom-7 z-[9999] flex items-center gap-2 p-2 rounded-full bg-[#070d19]/85 border border-white/20 backdrop-blur-xl shadow-[0_16px_48px_rgba(0,0,0,0.75)] max-w-[94vw]">
        <button
          type="button"
          onClick={toggleSound}
          aria-label={muted ? 'Turn sound on' : 'Mute video'}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold whitespace-nowrap border transition ${
            muted
              ? 'bg-white/10 hover:bg-white/20 text-amber-300 border-amber-300/40'
              : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-400/50'
          }`}
        >
          {muted ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
          <span>{muted ? 'Sound On' : 'Mute'}</span>
        </button>

        <button
          type="button"
          onClick={replay}
          aria-label="Replay intro video"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold whitespace-nowrap bg-white/10 hover:bg-white/20 text-white border border-white/20 transition"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>Replay</span>
        </button>

        <button
          type="button"
          onClick={() => setStage('cinematic')}
          className="fm-btn-shimmer inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-black whitespace-nowrap bg-emerald-500 hover:bg-emerald-400 text-[#041d11] shadow-[0_0_24px_rgba(16,185,129,0.55)] transition"
        >
          <span>Next</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
};
