import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Home,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  Warehouse,
  X,
} from 'lucide-react';
import { apiPost } from '../api';

interface VoiceAgentBubbleProps {
  onNavigate: (tab: any) => void;
  onNotify: (msg: string) => void;
  role: 'admin' | 'driver' | 'agent' | 'customer';
}

/**
 * Floating bottom-right radial bubble menu shown on EVERY workspace page:
 * - Main glowing orb toggles circular action bubbles:
 *   1) AI Voice Agent (Web Speech API mic -> /api/copilot -> spoken reply)
 *   2) Essential quick-nav bubbles (Home, Map, Drivers, SOS, Fleet)
 */
export const VoiceAgentBubble: React.FC<VoiceAgentBubbleProps> = ({
  onNavigate,
  onNotify,
  role,
}) => {
  const [open, setOpen] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const recRef = useRef<any>(null);

  const speak = (text: string) => {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0;
      u.pitch = 1.0;
      window.speechSynthesis.speak(u);
    } catch {
      // Speech synthesis not supported
    }
  };

  const askCopilot = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setBusy(true);
    try {
      const res = await apiPost<{ answer: string }>('/api/copilot', { question: clean });
      const reply = res.answer || 'No data available yet — plan routes first.';
      setAnswer(reply);
      speak(reply);
    } catch {
      const fallback = 'Backend offline. Connect server to query live fleet data.';
      setAnswer(fallback);
      speak(fallback);
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      onNotify('Voice mic not supported in this browser — type below.');
      return;
    }
    const rec = new SR();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onerror = () => {
      setListening(false);
      onNotify('Could not hear clearly — try again.');
    };
    rec.onend = () => setListening(false);
    rec.onresult = (e: any) => {
      const heard = e.results?.[0]?.[0]?.transcript || '';
      if (heard) {
        setQuestion(heard);
        askCopilot(heard);
      }
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const quickTabs =
    role === 'driver'
      ? [
          { label: 'Route', tab: 'my_route', icon: <Home className="w-4 h-4" />, color: 'bg-sky-500' },
          { label: 'SOS', tab: 'nearby', icon: <AlertTriangle className="w-4 h-4" />, color: 'bg-rose-500' },
        ]
      : role === 'agent'
      ? [
          { label: 'Loads', tab: 'nearby', icon: <Warehouse className="w-4 h-4" />, color: 'bg-amber-500' },
          { label: 'Map', tab: 'map', icon: <MapPin className="w-4 h-4" />, color: 'bg-sky-500' },
        ]
      : role === 'customer'
      ? [
          { label: 'Book', tab: 'book_truck', icon: <Home className="w-4 h-4" />, color: 'bg-violet-500' },
          { label: 'Trucks', tab: 'find_trucks', icon: <MapPin className="w-4 h-4" />, color: 'bg-emerald-500' },
        ]
      : [
          { label: 'Home', tab: 'home', icon: <Home className="w-4 h-4" />, color: 'bg-emerald-500' },
          { label: 'Map', tab: 'map', icon: <MapPin className="w-4 h-4" />, color: 'bg-sky-500' },
          { label: 'Drivers', tab: 'drivers', icon: <MessageCircle className="w-4 h-4" />, color: 'bg-teal-500' },
          { label: 'SOS', tab: 'nearby', icon: <AlertTriangle className="w-4 h-4" />, color: 'bg-rose-500' },
          { label: 'Fleet', tab: 'setup', icon: <Warehouse className="w-4 h-4" />, color: 'bg-amber-500' },
        ];

  return (
    <>
      {/* Compact Voice AI Agent Panel */}
      {agentOpen && (
        <div className="fixed bottom-24 right-5 z-[9992] w-[min(360px,92vw)] rounded-3xl bg-[#0c1426]/95 border border-emerald-400/45 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.85)] p-5 space-y-4 animate-view">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-sky-500 flex items-center justify-center text-[#041d11] shadow-lg">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="font-extrabold text-sm text-white">Voice AI Agent</div>
                <div className="text-[11px] text-emerald-300">{listening ? 'Listening…' : 'Speak or tap below'}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                window.speechSynthesis?.cancel();
                setAgentOpen(false);
              }}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Money saved?', q: 'How much money did optimization save?' },
              { label: 'Busiest hub?', q: 'Which depot has the highest workload?' },
              { label: 'Underused truck?', q: 'Which vehicle is most underutilized?' },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setQuestion(p.q);
                  askCopilot(p.q);
                }}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-300 text-slate-200 border border-slate-700"
              >
                {p.label}
              </button>
            ))}
          </div>

          {answer && (
            <div className="rounded-2xl bg-[#070d19] border border-slate-800 p-3.5 text-sm text-slate-100 leading-relaxed flex items-start gap-2.5">
              <Volume2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{answer}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askCopilot(question);
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleMic}
              aria-label={listening ? 'Stop listening' : 'Start voice input'}
              className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center shadow-lg transition ${
                listening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-[#041d11]'
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask FleetMind..."
              className="flex-1 bg-[#070d19] border border-slate-700 focus:border-emerald-400 outline-none rounded-full px-4 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-10 h-10 shrink-0 rounded-full bg-sky-500 hover:bg-sky-400 text-[#041d11] flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Bottom-Right Floating Circular Bubble Stack */}
      <div className="fixed bottom-5 right-5 z-[9993] flex flex-col items-end gap-2.5">
        {open && (
          <div className="flex flex-col items-end gap-2.5 animate-view">
            {/* 1st Bubble: AI Voice Agent */}
            <button
              type="button"
              onClick={() => {
                setAgentOpen(true);
                setOpen(false);
              }}
              className="flex items-center gap-2.5 group"
            >
              <span className="px-3 py-1 rounded-full bg-[#0c1426]/95 border border-emerald-400/50 text-xs font-extrabold text-emerald-300 shadow-lg">
                AI Voice Agent
              </span>
              <span className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-sky-500 text-[#041d11] flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.6)] group-hover:scale-110 transition">
                <Mic className="w-5 h-5" />
              </span>
            </button>

            {/* Quick Navigation Circular Bubbles */}
            {quickTabs.map((item) => (
              <button
                key={item.tab}
                type="button"
                onClick={() => {
                  onNavigate(item.tab);
                  setOpen(false);
                }}
                className="flex items-center gap-2.5 group"
              >
                <span className="px-2.5 py-1 rounded-full bg-[#0c1426]/90 border border-slate-700 text-xs font-bold text-white shadow-lg">
                  {item.label}
                </span>
                <span
                  className={`w-11 h-11 rounded-full ${item.color} text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition`}
                >
                  {item.icon}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Primary Floating Trigger Orb */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Open quick bubbles and Voice AI Agent"
          className={`w-14 h-14 rounded-full flex items-center justify-center shadow-[0_12px_36px_rgba(16,185,129,0.5)] border-2 transition transform hover:scale-105 ${
            open
              ? 'bg-slate-900 border-slate-600 text-white rotate-90'
              : 'bg-gradient-to-br from-amber-400 via-emerald-400 to-sky-500 border-white/40 text-[#041d11]'
          }`}
        >
          {open ? <X className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
        </button>
      </div>
    </>
  );
};
