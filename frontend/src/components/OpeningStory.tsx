import React from 'react';
import { ArrowRight } from 'lucide-react';

interface OpeningStoryProps {
  onEnter: () => void;
}

/**
 * Full-screen edge-to-edge real-world video intro.
 * Zero clutter or text overlays — only the cinematic highway video
 * and a minimal floating Enter button.
 */
export const OpeningStory: React.FC<OpeningStoryProps> = ({ onEnter }) => {
  return (
    <div className="fixed inset-0 w-screen h-screen bg-black overflow-hidden z-50">
      <video
        src="/fleetmind-intro.mp4"
        poster="/intro-scene-1.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="w-full h-full object-cover"
      />

      {/* Minimal floating Enter button in bottom-right corner only */}
      <button
        type="button"
        onClick={onEnter}
        className="fm-btn-shimmer fixed bottom-6 right-6 z-10 inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-extrabold bg-emerald-500/95 hover:bg-emerald-400 text-[#041d11] shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-md transition transform hover:scale-105"
      >
        Enter <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};
