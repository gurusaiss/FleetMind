import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { FleetMindIntro } from './intro/FleetMindIntro';

interface OpeningStoryProps {
  onEnter: () => void;
}

/**
 * Strictly one-pass two-stage opening sequence.
 * Guarantees ALL video and Web Audio sound stops immediately on exit/skip.
 */
export const OpeningStory: React.FC<OpeningStoryProps> = ({ onEnter }) => {
  const [stage, setStage] = useState<'video' | 'cinematic'>('video');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [needsTap, setNeedsTap] = useState(false);

  const stopVideo = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    try {
      v.pause();
      v.muted = true;
      v.currentTime = 0;
    } catch {
      // ignore
    }
  }, []);

  const onEnterStable = useCallback(() => {
    stopVideo();
    onEnter();
  }, [onEnter, stopVideo]);

  const goToCinematic = useCallback(() => {
    stopVideo();
    setStage('cinematic');
  }, [stopVideo]);

  useEffect(() => {
    if (stage !== 'video') return;
    const v = videoRef.current;
    if (!v) return;
    let active = true;
    v.muted = false;

    const unlock = () => {
      if (!active) return;
      v.muted = false;
      setNeedsTap(false);
      v.play().catch(() => {});
    };

    v.play()
      .then(() => {
        if (active) setNeedsTap(false);
      })
      .catch(() => {
        if (!active) return;
        v.muted = true;
        setNeedsTap(true);
        v.play().catch(() => {});
        window.addEventListener('pointerdown', unlock, { once: true });
        window.addEventListener('keydown', unlock, { once: true });
      });

    return () => {
      active = false;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      try {
        v.pause();
        v.muted = true;
      } catch {
        // ignore
      }
    };
  }, [stage]);

  if (stage === 'cinematic') {
    return <FleetMindIntro onComplete={onEnterStable} initialMuted={false} />;
  }

  const replay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.muted = false;
    setVideoProgress(0);
    v.play().catch(() => {});
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration || Number.isNaN(v.duration)) return;
    setVideoProgress(Math.min(100, (v.currentTime / v.duration) * 100));
  };

  return (
    <div className="fixed inset-0 w-screen h-[100dvh] bg-black overflow-hidden z-50">
      <video
        ref={videoRef}
        src="/fleetmind-intro.mp4"
        autoPlay
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={goToCinematic}
        className="w-full h-full object-cover"
      />

      <div className="fixed top-4 right-4 z-[9999] flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={replay}
          aria-label="Replay intro video"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap bg-black/70 hover:bg-black/90 text-white border border-white/25 backdrop-blur-md shadow-xl transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
        </button>

        <button
          type="button"
          onClick={goToCinematic}
          className="fm-btn-shimmer inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-black whitespace-nowrap bg-emerald-500 hover:bg-emerald-400 text-[#041d11] shadow-[0_0_20px_rgba(16,185,129,0.55)] transition"
        >
          <span>Next</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onEnterStable}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap bg-black/70 hover:bg-black/90 text-slate-200 border border-white/20 backdrop-blur-md shadow-xl transition"
        >
          <span>Skip to Login</span>
        </button>
      </div>

      {/* Auto-vanishing subtle prompt ONLY if browser blocked unmuted autoplay */}
      {needsTap && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2 rounded-full bg-black/75 border border-amber-400/50 text-amber-200 text-xs font-bold backdrop-blur-md animate-pulse pointer-events-none">
          Tap anywhere for audio
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[4px] bg-white/15 z-[9998]">
        <div
          className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-blue-500 transition-all duration-100"
          style={{ width: `${videoProgress}%` }}
        />
      </div>
    </div>
  );
};
