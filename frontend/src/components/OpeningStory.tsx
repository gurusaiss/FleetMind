import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import { FleetMindIntro } from './intro/FleetMindIntro';

interface OpeningStoryProps {
  onEnter: () => void;
}

/**
 * Strictly one-pass two-stage opening sequence with GUARANTEED audio:
 * Browsers block unmuted autoplay before the first click, so we show a
 * crisp "Start with Sound" button over the live first frame. One click
 * unlocks 100% volume for Stage 1 video -> Stage 2 cinematic SFX ->
 * stops every audio source instantly when entering Login / Sign Up.
 */
export const OpeningStory: React.FC<OpeningStoryProps> = ({ onEnter }) => {
  const [started, setStarted] = useState(false);
  const [stage, setStage] = useState<'video' | 'cinematic'>('video');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);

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

  const startWithAudio = () => {
    const v = videoRef.current;
    setStarted(true);
    if (v) {
      v.muted = false;
      v.volume = 1;
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      stopVideo();
    };
  }, [stopVideo]);

  if (stage === 'cinematic') {
    return <FleetMindIntro onComplete={onEnterStable} initialMuted={false} />;
  }

  const replay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.muted = false;
    v.volume = 1;
    setVideoProgress(0);
    setStarted(true);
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
        poster="/intro-scene-1.jpg"
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={goToCinematic}
        className="w-full h-full object-contain sm:object-cover bg-black"
      />

      {/* Guaranteed Audio Unlock Curtain (one click unlocks Stage 1 + Stage 2 audio!) */}
      {!started && (
        <div
          onClick={startWithAudio}
          className="fixed inset-0 z-[9995] bg-black/45 backdrop-blur-[2px] flex flex-col items-center justify-center gap-5 cursor-pointer"
        >
          <img
            src="/fleetmind-logo.png"
            alt="FleetMind"
            className="w-20 h-20 rounded-full object-cover shadow-[0_0_40px_rgba(245,158,11,0.55)] ring-2 ring-amber-400/50"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              startWithAudio();
            }}
            className="fm-btn-shimmer inline-flex items-center gap-3 px-8 py-4 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#041d11] font-black text-base shadow-[0_0_36px_rgba(16,185,129,0.65)] transition transform hover:scale-105"
          >
            <Play className="w-5 h-5 fill-current" /> Start FleetMind
          </button>
        </div>
      )}

      {/* Top-right compact controls */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-[9999] flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-w-[92vw]">
        {started && (
          <>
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
          </>
        )}

        <button
          type="button"
          onClick={onEnterStable}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap bg-black/70 hover:bg-black/90 text-slate-200 border border-white/20 backdrop-blur-md shadow-xl transition"
        >
          <span>Skip to Login</span>
        </button>
      </div>

      {/* Live Video Progress Bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[4px] bg-white/15 z-[9998]">
        <div
          className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-blue-500 transition-all duration-100"
          style={{ width: `${videoProgress}%` }}
        />
      </div>
    </div>
  );
};
