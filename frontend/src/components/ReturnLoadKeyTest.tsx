import React, { useMemo, useState } from 'react';
import { CheckCircle2, FlaskConical, XCircle } from 'lucide-react';

interface StopTrace {
  label: string;
  before: number;
  delivered: number;
  returned: number;
  after: number;
  ok: boolean;
}

function runSequence(
  capacity: number,
  startLoad: number,
  stops: { label: string; delivered: number; returned: number }[]
): { passed: boolean; trace: StopTrace[] } {
  let load = startLoad;
  let passed = startLoad <= capacity && startLoad >= 0;
  const trace: StopTrace[] = [];

  for (const s of stops) {
    const before = load;
    const after = before - s.delivered + s.returned;
    const ok = after >= 0 && after <= capacity;
    if (!ok) passed = false;
    trace.push({ label: s.label, before, delivered: s.delivered, returned: s.returned, after, ok });
    load = after;
  }
  return { passed, trace };
}

/**
 * Interactive Return-Load Constraint Proof (from PS-TRANS-03 / Fleet-Mind-main):
 * Capacity 10, Start 9:
 * - S1 (del 4, ret 6) -> S2 (del 5, ret 2): after S1 = 11 > 10 -> REJECTED (FAIL)
 * - S2 (del 5, ret 2) -> S1 (del 4, ret 6): after S2 = 6, after S1 = 8 <= 10 -> ACCEPTED (PASS)
 */
export const ReturnLoadKeyTest: React.FC = () => {
  const [order, setOrder] = useState<'fail' | 'pass'>('fail');
  const [cap, setCap] = useState(10);
  const [start, setStart] = useState(9);

  const stops = useMemo(
    () =>
      order === 'fail'
        ? [
            { label: 'S1', delivered: 4, returned: 6 },
            { label: 'S2', delivered: 5, returned: 2 },
          ]
        : [
            { label: 'S2', delivered: 5, returned: 2 },
            { label: 'S1', delivered: 4, returned: 6 },
          ],
    [order]
  );

  const res = useMemo(() => runSequence(cap, start, stops), [cap, start, stops]);

  return (
    <div className="bg-[#101624] border border-slate-800 rounded-3xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center text-sky-300">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-white">Return-Load Proof</h3>
            <p className="text-[11px] text-slate-400">Load = prev − delivered + returned</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOrder('fail')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              order === 'fail'
                ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                : 'bg-[#080c15] border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            S1 → S2
          </button>
          <button
            type="button"
            onClick={() => setOrder('pass')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              order === 'pass'
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-[#080c15] border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            S2 → S1
          </button>
          <span
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-black border ${
              res.passed
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                : 'bg-rose-500/15 border-rose-400/50 text-rose-300'
            }`}
          >
            {res.passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
            {res.passed ? 'PASS' : 'FAIL'}
          </span>
        </div>
      </div>

      {/* Compact Editable Inputs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <label className="bg-[#080c15] border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-400">Cap</span>
          <input
            type="number"
            value={cap}
            onChange={(e) => setCap(Math.max(1, Number(e.target.value) || 10))}
            className="w-12 bg-transparent text-right font-mono font-bold text-white outline-none"
          />
        </label>
        <label className="bg-[#080c15] border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-400">Start</span>
          <input
            type="number"
            value={start}
            onChange={(e) => setStart(Math.max(0, Number(e.target.value) || 0))}
            className="w-12 bg-transparent text-right font-mono font-bold text-white outline-none"
          />
        </label>

        {res.trace.map((st) => (
          <div
            key={st.label}
            className={`rounded-xl px-3 py-2 border flex items-center justify-between text-xs font-mono ${
              st.ok
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/50 text-rose-200'
            }`}
          >
            <span className="font-bold">{st.label}</span>
            <span>
              {st.before}−{st.delivered}+{st.returned}=<b>{st.after}</b>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
