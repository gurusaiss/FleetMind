import React, { useEffect, useRef, useState } from 'react';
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

export interface AvatarMetrics {
  hubs: number;
  trucks: number;
  orders: number;
  distanceKm?: number;
  costSavedInr?: number;
  fillPct?: number;
  servedCount?: number;
}

interface ChatBubble {
  id: string;
  sender: 'ai' | 'user';
  text: string;
}

interface VoiceAgentBubbleProps {
  onNavigate: (tab: any) => void;
  onNotify: (msg: string) => void;
  role: 'admin' | 'driver' | 'agent' | 'customer';
  metrics?: AvatarMetrics;
}

/**
 * Floating bottom-right radial bubble menu + animated AI Avatar Voice Agent.
 * Opening the AI Avatar automatically greets with live fleet metrics inside
 * pop-up bubbles, speaks them aloud, and answers any spoken/typed question.
 */
export const VoiceAgentBubble: React.FC<VoiceAgentBubbleProps> = ({
  onNavigate,
  onNotify,
  role,
  metrics,
}) => {
  const [open, setOpen] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [busy, setBusy] = useState(false);
  const recRef = useRef<any>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const stopSpeech = () => {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
    setSpeaking(false);
  };

  const speak = (text: string) => {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0;
      u.pitch = 1.02;
      u.onstart = () => setSpeaking(true);
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    } catch {
      setSpeaking(false);
    }
  };

  const buildBriefing = () => {
    const h = metrics?.hubs ?? 0;
    const tr = metrics?.trucks ?? 0;
    const ord = metrics?.orders ?? 0;
    if (metrics?.distanceKm) {
      const saved = Math.round(metrics.costSavedInr || 0);
      return `Hi! FleetMind is live with ${h} hubs, ${tr} trucks, and ${ord} orders. Total optimized distance is ${metrics.distanceKm} km, truck fill is ${metrics.fillPct ?? 0}%, and estimated savings are ₹${saved}. Ask me anything!`;
    }
    return `Hi! FleetMind has ${h} hubs, ${tr} trucks, and ${ord} orders ready. Tap Plan Routes to optimize, or ask me any question!`;
  };

  const openAvatar = () => {
    setOpen(false);
    setAgentOpen(true);
    const greeting = buildBriefing();
    setMessages([{ id: `ai-init-${Date.now()}`, sender: 'ai', text: greeting }]);
    speak(greeting);
  };

  const askCopilot = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setQuestion('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text: clean }]);
    setBusy(true);
    try {
      const res = await apiPost<{ answer: string }>('/api/copilot', { question: clean });
      const reply = res.answer || 'No route data yet — tap Plan Routes first.';
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, sender: 'ai', text: reply }]);
      speak(reply);
    } catch {
      const fallback = 'Server offline — showing cached metrics only.';
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, sender: 'ai', text: fallback }]);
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
    stopSpeech();
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      onNotify('Voice mic not supported here — type below.');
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
      if (heard) askCopilot(heard);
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
      {/* Animated AI Avatar Popup */}
      {agentOpen && (
        <div className="fixed bottom-24 right-4 sm:right-5 z-[9994] w-[min(390px,93vw)] rounded-3xl bg-[#0b1326]/96 border border-emerald-400/50 backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.88)] overflow-hidden animate-view">
          {/* Human AI Avatar Stage with Live Speaking Soundwave Ring & Equalizer */}
          <div className="p-4 bg-gradient-to-b from-[#0f2924] via-[#0d1c36] to-[#0b1326] border-b border-slate-800 flex flex-col items-center text-center relative">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setAgentOpen(false);
              }}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative w-20 h-20 flex items-center justify-center">
              {(speaking || listening) && (
                <>
                  <span className={`absolute inset-0 rounded-full animate-ping ${listening ? 'bg-rose-500/40' : 'bg-emerald-400/45'}`} />
                  <span className={`absolute -inset-1.5 rounded-full border-2 ${listening ? 'border-rose-400/80' : 'border-emerald-400/80'} animate-pulse`} />
                </>
              )}
              <img
                src="/fleetmind-avatar.jpg"
                alt="FleetMind AI Voice Avatar"
                className={`relative w-20 h-20 rounded-full object-cover ring-2 shadow-[0_0_28px_rgba(16,185,129,0.45)] transition-transform duration-300 ${
                  speaking ? 'ring-emerald-400 scale-[1.04]' : listening ? 'ring-rose-400 scale-[1.03]' : 'ring-amber-400/60'
                }`}
              />
            </div>

            <div className="font-black text-sm text-white mt-2.5 flex items-center gap-1.5">
              FleetMind AI Assistant
              <span className={`w-2 h-2 rounded-full ${listening ? 'bg-rose-400 animate-pulse' : speaking ? 'bg-emerald-400 animate-pulse' : 'bg-sky-400'}`} />
            </div>

            {/* Live animated voice equalizer bars */}
            <div className="flex items-end justify-center gap-1 h-4 mt-1.5" aria-hidden="true">
              {[0.4, 0.9, 0.6, 1.0, 0.7, 0.95, 0.45].map((h, idx) => (
                <span
                  key={idx}
                  className={`w-1 rounded-full transition-all ${
                    listening
                      ? 'bg-rose-400 animate-pulse'
                      : speaking
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-slate-600'
                  }`}
                  style={{
                    height: speaking || listening ? `${Math.round(h * 15)}px` : '4px',
                    animationDelay: `${idx * 90}ms`,
                  }}
                />
              ))}
            </div>
            <div className="text-[11px] font-semibold text-emerald-300 mt-1">
              {listening ? 'Listening to you…' : speaking ? 'Speaking live…' : 'Ask by voice or tap below'}
            </div>
          </div>

          {/* Live Metric Snapshot Pills */}
          {metrics && (
            <div className="grid grid-cols-4 gap-1.5 px-4 pt-3 text-center">
              <div className="rounded-xl bg-[#070d19] border border-slate-800 py-1.5">
                <div className="text-xs font-black text-white">{metrics.hubs}</div>
                <div className="text-[9px] text-slate-400">Hubs</div>
              </div>
              <div className="rounded-xl bg-[#070d19] border border-slate-800 py-1.5">
                <div className="text-xs font-black text-emerald-400">{metrics.trucks}</div>
                <div className="text-[9px] text-slate-400">Trucks</div>
              </div>
              <div className="rounded-xl bg-[#070d19] border border-slate-800 py-1.5">
                <div className="text-xs font-black text-sky-400">{metrics.distanceKm ? `${metrics.distanceKm}km` : metrics.orders}</div>
                <div className="text-[9px] text-slate-400">{metrics.distanceKm ? 'Dist' : 'Orders'}</div>
              </div>
              <div className="rounded-xl bg-[#070d19] border border-slate-800 py-1.5">
                <div className="text-xs font-black text-amber-300">
                  {metrics.costSavedInr !== undefined ? `₹${Math.round(metrics.costSavedInr)}` : `${metrics.fillPct ?? 0}%`}
                </div>
                <div className="text-[9px] text-slate-400">{metrics.costSavedInr !== undefined ? 'Saved' : 'Fill'}</div>
              </div>
            </div>
          )}

          {/* Pop-up Bubble Conversation Feed */}
          <div className="px-4 py-3 max-h-48 overflow-y-auto fm-no-scrollbar space-y-2.5">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'} animate-view`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2 ${
                    m.sender === 'user'
                      ? 'bg-emerald-500 text-[#041d11] font-bold rounded-br-sm'
                      : 'bg-[#121c33] border border-slate-700/80 text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {m.sender === 'ai' && <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />}
                  <span>{m.text}</span>
                </div>
              </div>
            ))}
            {busy && (
              <div className="text-xs text-slate-400 italic px-2">Thinking…</div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Question Bubbles */}
          <div className="px-4 pb-2 flex flex-wrap gap-1.5">
            {[
              { label: 'Money saved?', q: 'How much money did optimization save?' },
              { label: 'Busiest hub?', q: 'Which depot has the highest workload?' },
              { label: 'Underused truck?', q: 'Which vehicle is most underutilized?' },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => askCopilot(p.q)}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-300 text-slate-200 border border-slate-700 transition"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Voice Mic + Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askCopilot(question);
            }}
            className="p-3 bg-[#070d19]/90 border-t border-slate-800 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleMic}
              aria-label={listening ? 'Stop listening' : 'Speak question'}
              className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center shadow-lg transition ${
                listening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-[#041d11]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask anything…"
              className="flex-1 bg-[#10182a] border border-slate-700 focus:border-emerald-400 outline-none rounded-full px-3.5 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-9 h-9 shrink-0 rounded-full bg-sky-500 hover:bg-sky-400 text-[#041d11] flex items-center justify-center disabled:opacity-50"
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
            <button type="button" onClick={openAvatar} className="flex items-center gap-2.5 group">
              <span className="px-3 py-1 rounded-full bg-[#0c1426]/95 border border-emerald-400/50 text-xs font-extrabold text-emerald-300 shadow-lg">
                AI Voice Agent
              </span>
              <span className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-sky-500 text-[#041d11] flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.6)] group-hover:scale-110 transition">
                <Mic className="w-5 h-5" />
              </span>
            </button>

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
                <span className={`w-11 h-11 rounded-full ${item.color} text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition`}>
                  {item.icon}
                </span>
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Open quick bubbles and AI Voice Agent"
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
