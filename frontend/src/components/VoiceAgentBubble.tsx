import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  GitBranch,
  Home,
  ListChecks,
  MapPin,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Send,
  Sparkles,
  Table2,
  Volume2,
  VolumeX,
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

type OutputFormat = 'points' | 'table' | 'flowchart';
type FormatPref = 'auto' | OutputFormat;

interface TableRow {
  label: string;
  value: string;
}

interface ChatBubble {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  title?: string;
  format: OutputFormat;
  rows?: TableRow[];
  evidence?: Record<string, any>;
}

interface VoiceAgentBubbleProps {
  onNavigate: (tab: any) => void;
  onNotify: (msg: string) => void;
  role: 'admin' | 'driver' | 'agent' | 'customer';
  metrics?: AvatarMetrics;
}

function formatKeyLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\binr\b/gi, '(₹)')
    .replace(/\bkm\b/gi, '(km)')
    .replace(/\bpct\b/gi, '(%)')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatVal(key: string, val: any): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'number') {
    if (/inr|cost|fuel|saved/i.test(key)) return `₹${val.toLocaleString('en-IN')}`;
    if (/pct|util/i.test(key)) return `${val}%`;
    if (/km|dist/i.test(key)) return `${val} km`;
    return val.toLocaleString('en-IN');
  }
  if (Array.isArray(val)) return val.join(', ');
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function detectBestFormat(text: string, question?: string, evidence?: Record<string, any>): OutputFormat {
  const q = (question || '').toLowerCase();
  const t = text.toLowerCase();

  if (/(flow|step|how |process|sequence|route order|plan|replan|breakdown|sos|workflow|then)/.test(q) || t.includes('→') || t.includes('->')) {
    return 'flowchart';
  }
  const hasManyNumbers = (text.match(/₹[\d,]+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:km|%|stops|hubs|trucks|orders|kg|hr)/gi) || []).length >= 2;
  if (/(table|compare|money|cost|save|saving|metric|summary|stat|fuel|utiliz|busiest|underutil)/.test(q) || hasManyNumbers || (evidence && Object.keys(evidence).length >= 2)) {
    return 'table';
  }
  return 'points';
}

function extractPoints(text: string): string[] {
  const cleaned = text
    .replace(/\*\*/g, '')
    .replace(/`+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  const rawParts = cleaned
    .split(/(?:[\n•]+|(?<=[.!?])\s+(?=[A-Z₹0-9])|\s+[—–-]\s+(?=[a-zA-Z₹]))/)
    .map((s) => s.replace(/^[-*\d.)]+\s*/, '').trim())
    .filter((s) => s.length > 2);
  return rawParts.length > 0 ? rawParts : [cleaned];
}

function extractTableRows(text: string, customRows?: TableRow[], evidence?: Record<string, any>): TableRow[] {
  if (customRows && customRows.length > 0) return customRows;
  const rows: TableRow[] = [];
  const seen = new Set<string>();
  const push = (label: string, value: string) => {
    const k = label.toLowerCase();
    if (!seen.has(k) && value) {
      seen.add(k);
      rows.push({ label, value });
    }
  };

  if (evidence && typeof evidence === 'object') {
    Object.entries(evidence).forEach(([k, v]) => {
      push(formatKeyLabel(k), formatVal(k, v));
    });
  }

  // Pull structured highlights directly from the real reply text
  const rupees = text.match(/₹[\d,]+(?:\.\d+)?/g);
  if (rupees?.length) {
    if (rupees.length >= 3) {
      if (!seen.has('baseline cost')) push('Baseline Cost', rupees[0]);
      if (!seen.has('optimized cost')) push('Optimized Cost', rupees[1]);
      if (!seen.has('cost delta / saved')) push('Cost Delta / Saved', rupees[2]);
    } else if (!Array.from(seen).some((k) => k.includes('cost') || k.includes('₹'))) {
      push('Cost Figure', rupees[0]);
    }
  }

  const dists = text.match(/\d+(?:\.\d+)?\s*km\b/gi);
  if (dists?.length) {
    if (dists.length >= 3) {
      if (!seen.has('baseline distance')) push('Baseline Distance', dists[0]);
      if (!seen.has('optimized distance')) push('Optimized Distance', dists[1]);
      if (!seen.has('distance delta')) push('Distance Delta', dists[2]);
    } else if (!Array.from(seen).some((k) => k.includes('dist') || k.includes('km'))) {
      push('Distance', dists[0]);
    }
  }

  const pcts = text.match(/\d+(?:\.\d+)?\s*%/g);
  if (pcts?.length && !Array.from(seen).some((k) => k.includes('%') || k.includes('util'))) {
    pcts.slice(0, 2).forEach((p, idx) => push(idx === 0 ? 'Weight / Primary Fill' : 'Volume / Secondary Fill', p));
  }

  const vehicle = text.match(/\bV-\d+\b/i);
  if (vehicle && !seen.has('vehicle id')) push('Vehicle', vehicle[0].toUpperCase());

  const stops = text.match(/\b(\d+)\s+stops?\b/i);
  if (stops && !seen.has('stops')) push('Stops', stops[1]);

  if (rows.length === 0) {
    extractPoints(text).slice(0, 5).forEach((p, i) => {
      push(`Point ${i + 1}`, p);
    });
  }
  return rows;
}

function extractFlowSteps(text: string): string[] {
  const arrowSplit = text
    .split(/\s*(?:→|->|=>)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (arrowSplit.length >= 2) return arrowSplit;
  const pts = extractPoints(text);
  return pts.length > 0 ? pts.slice(0, 6) : [text];
}

function highlightMetrics(text: string): React.ReactNode {
  const tokens = text.split(/(₹[\d,]+(?:\.\d+)?|\b\d+(?:\.\d+)?\s*(?:km|%|stops?|hubs?|trucks?|orders?|kg|m³)\b|\bV-\d+\b)/gi);
  return tokens.map((tok, i) =>
    /^(₹[\d,]+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:km|%|stops?|hubs?|trucks?|orders?|kg|m³)|V-\d+)$/i.test(tok) ? (
      <span key={i} className="font-extrabold text-emerald-300 tabular-nums">
        {tok}
      </span>
    ) : (
      <React.Fragment key={i}>{tok}</React.Fragment>
    )
  );
}

/**
 * Floating bottom-right radial bubble menu + animated AI Avatar Voice Agent.
 * Takes voice (EN / TE) or text input and presents every answer cleanly as
 * Point-wise bullets, a structured Table, or a step-by-step Flowchart.
 */
export const VoiceAgentBubble: React.FC<VoiceAgentBubbleProps> = ({
  onNavigate,
  onNotify,
  role,
  metrics,
}) => {
  const [open, setOpen] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'te-IN'>('en-IN');
  const [formatPref, setFormatPref] = useState<FormatPref>('auto');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [busy, setBusy] = useState(false);
  const recRef = useRef<any>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    };
  }, []);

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
      const spoken = text
        .replace(/\*\*/g, '')
        .replace(/→|->/g, ', then ')
        .replace(/₹/g, 'rupees ')
        .replace(/\s+/g, ' ')
        .trim();
      const u = new SpeechSynthesisUtterance(spoken);
      u.lang = voiceLang;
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

  const buildBriefing = (): { text: string; rows: TableRow[]; speech: string } => {
    const h = metrics?.hubs ?? 0;
    const tr = metrics?.trucks ?? 0;
    const ord = metrics?.orders ?? 0;
    if (metrics?.distanceKm) {
      const saved = Math.round(metrics.costSavedInr || 0);
      return {
        text: `Live fleet summary: ${h} hubs, ${tr} trucks deployed, ${ord} orders. Distance is ${metrics.distanceKm} km, fill is ${metrics.fillPct ?? 0}%, and saved cost is ₹${saved}.`,
        rows: [
          { label: 'Active Hubs', value: String(h) },
          { label: 'Trucks Deployed', value: String(tr) },
          { label: 'Orders', value: String(ord) },
          { label: 'Optimized Distance', value: `${metrics.distanceKm} km` },
          { label: 'Truck Fill', value: `${metrics.fillPct ?? 0}%` },
          { label: 'Estimated Savings', value: `₹${saved.toLocaleString('en-IN')}` },
        ],
        speech: `Hi! FleetMind is live with ${h} hubs, ${tr} trucks, and ${ord} orders. Distance is ${metrics.distanceKm} kilometres, truck fill is ${metrics.fillPct ?? 0} percent, and savings are ${saved} rupees. Ask me anything!`,
      };
    }
    return {
      text: `FleetMind is ready with ${h} hubs, ${tr} trucks, and ${ord} orders. Tap Plan Routes to optimize → verify → dispatch.`,
      rows: [
        { label: 'Active Hubs', value: String(h) },
        { label: 'Ready Trucks', value: String(tr) },
        { label: 'Queued Orders', value: String(ord) },
        { label: 'Next Step', value: 'Tap Plan Routes' },
      ],
      speech: `Hi! FleetMind has ${h} hubs, ${tr} trucks, and ${ord} orders ready. Tap Plan Routes to optimize, or ask me any question!`,
    };
  };

  const openAvatar = () => {
    setOpen(false);
    setAgentOpen(true);
    const b = buildBriefing();
    setMessages([
      {
        id: `ai-init-${Date.now()}`,
        sender: 'ai',
        title: 'Live Fleet Briefing',
        text: b.text,
        rows: b.rows,
        format: formatPref === 'auto' ? 'table' : formatPref,
      },
    ]);
    speak(b.speech);
  };

  const setMessageFormat = (id: string, format: OutputFormat) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, format } : m)));
  };

  const askCopilot = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setQuestion('');
    setInterimText('');
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: clean, format: 'points' },
    ]);
    setBusy(true);
    try {
      const res = await apiPost<{ answer: string; evidence?: Record<string, any> }>('/api/copilot', {
        question: clean,
      });
      const reply = res.answer || 'No route data yet — tap Plan Routes first.';
      const chosen =
        formatPref === 'auto' ? detectBestFormat(reply, clean, res.evidence) : formatPref;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'ai',
          title: clean.length <= 36 ? clean : 'FleetMind Answer',
          text: reply,
          evidence: res.evidence,
          format: chosen,
        },
      ]);
      speak(reply);
    } catch {
      const fallback = 'Server offline → Showing cached fleet metrics only → Retry when connected.';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'ai',
          title: 'Offline Notice',
          text: fallback,
          format: formatPref === 'auto' ? 'flowchart' : formatPref,
        },
      ]);
      speak(fallback);
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      setInterimText('');
      return;
    }
    stopSpeech();
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      onNotify('Voice mic not supported here — type below.');
      return;
    }
    const rec = new SR();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onstart = () => {
      setListening(true);
      setInterimText('');
    };
    rec.onerror = () => {
      setListening(false);
      setInterimText('');
      onNotify('Could not hear clearly — try again.');
    };
    rec.onend = () => {
      setListening(false);
    };
    rec.onresult = (e: any) => {
      let interim = '';
      let finalText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const piece = e.results[i][0]?.transcript || '';
        if (e.results[i].isFinal) finalText += piece;
        else interim += piece;
      }
      setInterimText(interim.trim());
      if (finalText.trim()) {
        setInterimText('');
        askCopilot(finalText.trim());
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

  const renderStructuredBody = (m: ChatBubble) => {
    if (m.format === 'table') {
      const rows = extractTableRows(m.text, m.rows, m.evidence);
      return (
        <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-[#080f1f]">
          <table className="w-full text-[11px] text-left">
            <thead>
              <tr className="bg-emerald-500/15 text-emerald-300 border-b border-slate-700/80">
                <th className="px-2.5 py-1.5 font-extrabold">Metric</th>
                <th className="px-2.5 py-1.5 font-extrabold text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-slate-800/80 hover:bg-slate-800/40">
                  <td className="px-2.5 py-1.5 text-slate-300">{r.label}</td>
                  <td className="px-2.5 py-1.5 text-right font-bold text-white tabular-nums">
                    {highlightMetrics(r.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (m.format === 'flowchart') {
      const steps = extractFlowSteps(m.text);
      return (
        <div className="flex flex-col items-stretch gap-1 py-0.5">
          {steps.map((step, i) => (
            <React.Fragment key={i}>
              <div className="flex items-start gap-2 rounded-xl bg-[#080f1f] border border-sky-500/35 px-2.5 py-2">
                <span className="shrink-0 w-5 h-5 rounded-full bg-gradient-to-br from-emerald-400 to-sky-500 text-[#041d11] text-[10px] font-black flex items-center justify-center tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-[11px] leading-snug text-slate-100">
                  {highlightMetrics(step)}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className="flex justify-center text-sky-400/80 -my-0.5">
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      );
    }

    const pts = extractPoints(m.text);
    return (
      <ul className="space-y-1.5">
        {pts.map((pt, i) => (
          <li key={i} className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-100">
            <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5" />
            <span>{highlightMetrics(pt)}</span>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <>
      {/* Animated AI Avatar Popup */}
      {agentOpen && (
        <div
          className={`fixed bottom-24 right-3 sm:right-5 z-[9994] rounded-3xl bg-[#0b1326]/97 border border-emerald-400/50 backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.88)] overflow-hidden animate-view transition-all ${
            expanded ? 'w-[min(540px,95vw)]' : 'w-[min(420px,94vw)]'
          }`}
        >
          {/* Header with Avatar Stage */}
          <div className="px-4 py-3 bg-gradient-to-r from-[#0f2924] via-[#0d1c36] to-[#0b1326] border-b border-slate-800 flex items-center gap-3 relative">
            <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
              {(speaking || listening) && (
                <>
                  <span
                    className={`absolute inset-0 rounded-full animate-ping ${
                      listening ? 'bg-rose-500/40' : 'bg-emerald-400/45'
                    }`}
                  />
                  <span
                    className={`absolute -inset-1 rounded-full border-2 ${
                      listening ? 'border-rose-400/80' : 'border-emerald-400/80'
                    } animate-pulse`}
                  />
                </>
              )}
              <img
                src="/fleetmind-avatar.jpg"
                alt="FleetMind AI Voice Avatar"
                className={`relative w-12 h-12 rounded-full object-cover ring-2 shadow-[0_0_20px_rgba(16,185,129,0.45)] ${
                  speaking
                    ? 'ring-emerald-400'
                    : listening
                    ? 'ring-rose-400'
                    : 'ring-amber-400/60'
                }`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-black text-sm text-white flex items-center gap-1.5">
                FleetMind AI Assistant
                <span
                  className={`w-2 h-2 rounded-full ${
                    listening
                      ? 'bg-rose-400 animate-pulse'
                      : speaking
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-sky-400'
                  }`}
                />
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="flex items-end gap-0.5 h-3" aria-hidden="true">
                  {[0.4, 0.9, 0.6, 1.0, 0.7].map((h, idx) => (
                    <span
                      key={idx}
                      className={`w-0.5 rounded-full transition-all ${
                        listening
                          ? 'bg-rose-400 animate-pulse'
                          : speaking
                          ? 'bg-emerald-400 animate-pulse'
                          : 'bg-slate-600'
                      }`}
                      style={{
                        height: speaking || listening ? `${Math.round(h * 11)}px` : '3px',
                        animationDelay: `${idx * 90}ms`,
                      }}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-emerald-300 truncate">
                  {listening
                    ? `Listening (${voiceLang === 'te-IN' ? 'Telugu' : 'English'})…`
                    : speaking
                    ? 'Speaking live…'
                    : 'Structured Voice & Text AI'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {speaking && (
                <button
                  type="button"
                  onClick={stopSpeech}
                  title="Stop voice"
                  className="p-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-300"
                >
                  <VolumeX className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                title={expanded ? 'Compact view' : 'Expand view'}
                className="p-1.5 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-300"
              >
                {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setAgentOpen(false);
                }}
                title="Close"
                className="p-1.5 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Metric Snapshot Pills */}
          {metrics && (
            <div className="grid grid-cols-4 gap-1.5 px-3.5 pt-2.5 text-center">
              <div className="rounded-xl bg-[#070d19] border border-slate-800 py-1.5">
                <div className="text-xs font-black text-white tabular-nums">{metrics.hubs}</div>
                <div className="text-[9px] text-slate-400">Hubs</div>
              </div>
              <div className="rounded-xl bg-[#070d19] border border-slate-800 py-1.5">
                <div className="text-xs font-black text-emerald-400 tabular-nums">{metrics.trucks}</div>
                <div className="text-[9px] text-slate-400">Trucks</div>
              </div>
              <div className="rounded-xl bg-[#070d19] border border-slate-800 py-1.5">
                <div className="text-xs font-black text-sky-400 tabular-nums">
                  {metrics.distanceKm ? `${metrics.distanceKm}km` : metrics.orders}
                </div>
                <div className="text-[9px] text-slate-400">{metrics.distanceKm ? 'Dist' : 'Orders'}</div>
              </div>
              <div className="rounded-xl bg-[#070d19] border border-slate-800 py-1.5">
                <div className="text-xs font-black text-amber-300 tabular-nums">
                  {metrics.costSavedInr !== undefined
                    ? `₹${Math.round(metrics.costSavedInr)}`
                    : `${metrics.fillPct ?? 0}%`}
                </div>
                <div className="text-[9px] text-slate-400">
                  {metrics.costSavedInr !== undefined ? 'Saved' : 'Fill'}
                </div>
              </div>
            </div>
          )}

          {/* Structured Conversation Feed */}
          <div
            className={`px-3.5 py-2.5 overflow-y-auto fm-no-scrollbar space-y-2.5 ${
              expanded ? 'max-h-[420px]' : 'max-h-72'
            }`}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'} animate-view`}
              >
                {m.sender === 'user' ? (
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm px-3.5 py-2 text-xs font-bold bg-emerald-500 text-[#041d11] shadow">
                    {m.text}
                  </div>
                ) : (
                  <div className="w-full max-w-[97%] rounded-2xl rounded-bl-sm bg-[#111b31] border border-slate-700/80 p-2.5 space-y-2 shadow-md">
                    {/* Card Header: Title + Format Switcher + Speak */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-slate-800">
                      <span className="text-[11px] font-extrabold text-white truncate max-w-[145px]">
                        {m.title || 'AI Summary'}
                      </span>
                      <div className="flex items-center gap-1">
                        {([
                          { id: 'points', label: 'Points', icon: <ListChecks className="w-3 h-3" /> },
                          { id: 'table', label: 'Table', icon: <Table2 className="w-3 h-3" /> },
                          { id: 'flowchart', label: 'Flow', icon: <GitBranch className="w-3 h-3" /> },
                        ] as const).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setMessageFormat(m.id, f.id)}
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 transition ${
                              m.format === f.id
                                ? 'bg-emerald-500 text-[#041d11]'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {f.icon}
                            <span>{f.label}</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => speak(m.text)}
                          title="Read aloud"
                          className="p-1 rounded-md bg-slate-800 hover:bg-sky-500/20 text-sky-300"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Structured Body */}
                    {renderStructuredBody(m)}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#111b31] border border-slate-800 px-3 py-2 text-xs text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                Formatting answer…
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Live Voice Interim Transcript Bar */}
          {listening && (
            <div className="mx-3.5 mb-2 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse shrink-0" />
              <span className="truncate">
                {interimText || 'Speak clearly — auto-sends when you pause…'}
              </span>
            </div>
          )}

          {/* Quick Question Chips */}
          <div className="px-3.5 pb-1.5 flex flex-wrap gap-1.5">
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

          {/* Preferred Output Format + Voice Language Selector */}
          <div className="px-3.5 pb-2 flex items-center justify-between gap-2 text-[10px]">
            <div className="flex items-center gap-1">
              <span className="text-slate-400 font-semibold mr-0.5">Reply:</span>
              {(['auto', 'points', 'table', 'flowchart'] as const).map((pref) => (
                <button
                  key={pref}
                  type="button"
                  onClick={() => setFormatPref(pref)}
                  className={`px-2 py-0.5 rounded-full font-bold capitalize border transition ${
                    formatPref === pref
                      ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {pref === 'flowchart' ? 'Flow' : pref}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setVoiceLang((l) => (l === 'en-IN' ? 'te-IN' : 'en-IN'))}
              title="Switch voice language"
              className="px-2 py-0.5 rounded-full font-extrabold bg-slate-900 border border-amber-400/40 text-amber-300 hover:bg-amber-500/15"
            >
              {voiceLang === 'en-IN' ? 'EN' : 'TE'}
            </button>
          </div>

          {/* Voice Mic + Text Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askCopilot(question);
            }}
            className="p-3 bg-[#070d19]/95 border-t border-slate-800 flex items-center gap-2"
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
              placeholder={
                voiceLang === 'te-IN'
                  ? 'తెలుగులో మాట్లాడండి లేదా టైప్ చేయండి…'
                  : 'Ask by voice or type your question…'
              }
              className="flex-1 bg-[#10182a] border border-slate-700 focus:border-emerald-400 outline-none rounded-full px-3.5 py-2 text-xs text-white placeholder:text-slate-400"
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
                <span
                  className={`w-11 h-11 rounded-full ${item.color} text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition`}
                >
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
