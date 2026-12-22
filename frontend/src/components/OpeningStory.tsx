import React, { useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface OpeningStoryProps {
  onEnter: () => void;
}

/**
 * Full-screen edge-to-edge real-world intro video compiled from the
 * 7 unique Google Flow clips (coastal road -> highway -> driver cabin & phone
 * -> SOS request -> call -> dispatch coordinator).
 * Zero clutter or text overlays — only minimal floating playback controls
 * and the Enter button.
 */
export const OpeningStory: React.FC<OpeningStoryProps> = ({ onEnter }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);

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
    <div className="fixed inset-0 w-screen h-screen bg-black overflow-hidden z-50">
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

      {/* Minimal floating controls in bottom-left */}
      <div className="fixed bottom-6 left-6 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleSound}
          aria-label={muted ? 'Unmute video' : 'Mute video'}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-black/60 hover:bg-black/80 text-white border border-white/20 backdrop-blur-md shadow-xl transition"
        >
          {muted ? <VolumeX className="w-4 h-4 text-amber-300" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          {muted ? 'Sound On' : 'Mute'}
        </button>
        <button
          type="button"
          onClick={replay}
          aria-label="Replay intro video"
          className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 backdrop-blur-md flex items-center justify-center shadow-xl transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Minimal floating Enter button in bottom-right */}
      <button
        type="button"
        onClick={onEnter}
        className="fm-btn-shimmer fixed bottom-6 right-6 z-10 inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-extrabold bg-emerald-500/95 hover:bg-emerald-400 text-[#041d11] shadow-[0_12px_36px_rgba(0,0,0,0.6)] backdrop-blur-md transition transform hover:scale-105"
      >
        Enter <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};
