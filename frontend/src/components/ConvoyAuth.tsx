import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Play, User } from 'lucide-react';
import { FleetTruckSvg } from './FleetTruckSvg';

type Role = 'admin' | 'driver' | 'agent' | 'customer';

export interface ConvoyDemoAccount {
  role: Role;
  name: string;
  email: string;
  password: string;
  badge: string;
  desc: string;
  vehicleId?: string;
  color: string;
}

interface ConvoyAuthProps {
  demoAccounts: ConvoyDemoAccount[];
  onSignIn: (acct: { role: Role; name: string; email: string; badge: string; vehicleId?: string }) => void;
  onReplayIntro: () => void;
}

const FLEET_SIZES = ['1-5', '6-20', '21-50', '50+'];

const AsphaltRoad: React.FC = () => (
  <div
    aria-hidden="true"
    className="w-full h-[10px] rounded-full shrink-0"
    style={{
      background:
        'repeating-linear-gradient(90deg, rgba(224,242,254,0.9) 0 18px, transparent 18px 34px) left 50% / 100% 2px no-repeat, linear-gradient(180deg, #334155 0%, #0f172a 100%)',
      boxShadow: '0 6px 14px -8px rgba(15, 23, 42, 0.45)',
    }}
  />
);

const MiniVanSvg: React.FC<{ num: number; label: string; color: string; loaded?: boolean; animateClass?: string }> = ({
  num,
  label,
  color,
  loaded = false,
  animateClass = '',
}) => (
  <div className={`flex flex-col items-center gap-0.5 ${animateClass}`}>
    <span
      className={`px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap shadow-sm transition-colors duration-300 ${
        loaded ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
      }`}
    >
      Van {num} · {label}
    </span>
    <svg viewBox="0 0 92 40" className="w-[78px] sm:w-[88px] h-auto block drop-shadow-sm" aria-hidden="true">
      <rect x="4" y="5" width="52" height="25" rx="4" fill="#FFFFFF" stroke={color} strokeWidth="2" />
      <rect x="4" y="21" width="52" height="5" fill={color} />
      <text x="30" y="18" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F172A">
        {num}
      </text>
      <path d="M56 11 H72 Q82 11 86 21 V30 H56 Z" fill="#FFFFFF" stroke={color} strokeWidth="2" />
      <path d="M62 14 H72 Q77 14 80 20 H62 Z" fill="#93C5FD" />
      <rect x="56" y="21" width="30" height="5" fill={color} />
      <circle cx="22" cy="31" r="5.5" fill="#0F172A" />
      <circle cx="22" cy="31" r="2.2" fill="#CBD5E1" />
      <circle cx="70" cy="31" r="5.5" fill="#0F172A" />
      <circle cx="70" cy="31" r="2.2" fill="#CBD5E1" />
    </svg>
  </div>
);

/**
 * Wide zero-scroll Sign In + 3-Van Convoy Sign Up experience:
 * - TOP LANE:    LOADING & STAGING LANE (waiting vans)
 * - MIDDLE:      Wide side-by-side Form Card + 4 Persistent Demo Login buttons
 * - BOTTOM LANE: READY CONVOY LANE (each van glides DOWN smoothly when you click Load!)
 * All 3 Sign Up steps come pre-filled for instant 1-click demo walkthroughs.
 */
export const ConvoyAuth: React.FC<ConvoyAuthProps> = ({ demoAccounts, onSignIn, onReplayIntro }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [done, setDone] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');

  // Sign In defaults
  const [email, setEmail] = useState('admin@fleetmind.in');
  const [password, setPassword] = useState('admin');

  // 3-Van Sign Up defaults (pre-filled — zero typing required!)
  const [firstName, setFirstName] = useState('Suresh');
  const [lastName, setLastName] = useState('Rao');
  const [company, setCompany] = useState('Harbor Logistics');
  const [fleetSize, setFleetSize] = useState('6-20');
  const [role, setRole] = useState<Role>('admin');
  const [suEmail, setSuEmail] = useState('suresh@harbor.in');
  const [suPw, setSuPw] = useState('demo123');
  const [suConfirm, setSuConfirm] = useState('demo123');

  const loadedCount = done.filter(Boolean).length;
  const waitingCount = 3 - loadedCount;

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const match = demoAccounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password.trim()
    );
    if (!match) {
      setErr('Invalid login — tap any Demo button on the right.');
      return;
    }
    setErr('');
    onSignIn({ role: match.role, name: match.name, email: match.email, badge: match.badge, vehicleId: match.vehicleId });
  };

  const handleNextVan = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (step === 0) {
      if (!firstName.trim()) {
        setErr('Enter first name.');
        return;
      }
      setDone([true, false, false]);
      setStep(1);
    } else if (step === 1) {
      if (!company.trim()) {
        setErr('Enter company name.');
        return;
      }
      setDone([true, true, false]);
      setStep(2);
    } else {
      if (!suEmail.trim() || suPw.length < 3 || suPw !== suConfirm) {
        setErr('Enter valid email and matching passwords.');
        return;
      }
      setDone([true, true, true]);
      const badgeMap: Record<Role, string> = {
        admin: 'ADMIN',
        driver: 'DRIVER',
        agent: 'AGENT',
        customer: 'BUYER',
      };
      // Brief soft glide pause so user sees Van 3 land on the bottom convoy lane
      window.setTimeout(() => {
        onSignIn({
          role,
          name: `${firstName.trim()} ${lastName.trim()}`.trim() || company.trim(),
          email: suEmail.trim(),
          badge: badgeMap[role],
          vehicleId: role === 'driver' ? 'V-01' : undefined,
        });
      }, 450);
    }
  };

  const switchToSignup = () => {
    setMode('signup');
    setStep(0);
    setDone([false, false, false]);
    setErr('');
  };

  const vanMeta = [
    { num: 1, label: 'Name', color: '#2563EB' },
    { num: 2, label: 'Company', color: '#0284C7' },
    { num: 3, label: 'Account', color: '#10B981' },
  ];

  return (
    <div className="h-[100dvh] w-full bg-gradient-to-br from-[#F0FDF4] via-[#F8FAFC] to-[#EFF6FF] text-slate-900 flex flex-col justify-between px-4 sm:px-8 py-3 overflow-hidden">
      {/* Compact Header */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src="/fleetmind-logo.png"
            alt="FleetMind logo"
            className="w-9 h-9 rounded-full object-cover shadow-md ring-1 ring-amber-400/50"
          />
          <span className="font-black text-xl tracking-tight text-[#0F172A]">
            Fleet<span className="text-blue-600">Mind</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onReplayIntro}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 shadow-sm transition"
        >
          <Play className="w-3.5 h-3.5 text-emerald-600" /> Replay Intro
        </button>
      </header>

      {/* Main Zero-Scroll Stage */}
      <main className="w-full max-w-6xl mx-auto flex-1 flex flex-col justify-center gap-3 min-h-0">
        {/* TOP LANE (Sign Up): LOADING & STAGING LANE — vans wait here BEFORE dropping DOWN */}
        {mode === 'signup' && (
          <div className="space-y-1 shrink-0">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
              <span>Loading &amp; Staging Lane</span>
              <span>{waitingCount} Waiting</span>
            </div>
            <div className="flex items-end justify-start gap-4 px-3 h-[64px]">
              {[0, 1, 2].map((idx) => {
                const v = vanMeta[idx];
                return !done[idx] ? (
                  <div
                    key={v.num}
                    className={`transition-all duration-500 ease-out ${
                      step === idx ? 'scale-105 opacity-100 fm-van-idle' : 'opacity-65'
                    }`}
                  >
                    <MiniVanSvg num={v.num} label={v.label} color={v.color} loaded={false} />
                  </div>
                ) : null;
              })}
              {waitingCount === 0 && (
                <span className="text-xs font-bold text-emerald-700 pb-4">All 3 vans loaded into convoy!</span>
              )}
            </div>
            <AsphaltRoad />
          </div>
        )}

        {/* MIDDLE WIDE ROW: Form Card (Left) + 4 Persistent Demo Login Cards (Right) */}
        <div className="grid lg:grid-cols-12 gap-5 items-center">
          {/* Form Card */}
          <div className="lg:col-span-6 bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 shadow-[0_18px_46px_-16px_rgba(15,23,42,0.14)] p-5 sm:p-6 space-y-3 relative overflow-hidden">
            {/* Soft progress indicator bar across top of card in Sign Up mode */}
            {mode === 'signup' && (
              <div className="absolute top-0 inset-x-0 h-1 bg-slate-100">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 via-sky-400 to-emerald-500 transition-all duration-700 ease-out"
                  style={{ width: `${(loadedCount / 3) * 100}%` }}
                />
              </div>
            )}

            {mode === 'signin' ? (
              <>
                <div className="flex items-end justify-between">
                  <div>
                    <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight leading-none">Sign in</h1>
                    <p className="text-xs text-slate-500 mt-1">Your fleet is waiting</p>
                  </div>
                  <button
                    type="button"
                    onClick={switchToSignup}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 underline underline-offset-2"
                  >
                    Create account
                  </button>
                </div>

                <form onSubmit={handleSignIn} className="space-y-2.5">
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email</label>
                      <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white outline-none px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Password</label>
                      <div className="relative">
                        <input
                          type={showPw ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white outline-none px-3 py-2 pr-9 text-sm text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw((s) => !s)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                  {err && <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5">{err}</p>}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 transition"
                  >
                    Sign in <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="flex items-end justify-between">
                  <div>
                    <h1 className="text-lg font-extrabold text-[#0F172A] leading-none">
                      {step === 0 ? 'Van 1 · Your name' : step === 1 ? 'Van 2 · Your fleet' : 'Van 3 · Your login'}
                    </h1>
                    <p className="text-[11px] text-slate-500 mt-1">Pre-filled · click Load to move down</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setErr('');
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-blue-600 underline underline-offset-2"
                  >
                    Back to sign in
                  </button>
                </div>

                <form key={step} onSubmit={handleNextVan} className="space-y-2.5 animate-view">
                  {step === 0 && (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">First name</label>
                        <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3 py-2 text-sm text-slate-900" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Last name</label>
                        <input value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3 py-2 text-sm text-slate-900" />
                      </div>
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-2.5">
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Company</label>
                          <input value={company} onChange={(e) => setCompany(e.target.value)} className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3 py-2 text-sm text-slate-900" />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Role</label>
                          <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3 py-2 text-sm text-slate-900">
                            <option value="admin">Admin</option>
                            <option value="driver">Driver</option>
                            <option value="agent">Agent</option>
                            <option value="customer">Buyer</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {FLEET_SIZES.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setFleetSize(sz)}
                            className={`py-1.5 rounded-xl text-xs font-bold border transition ${
                              fleetSize === sz
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-blue-400'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="grid sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email</label>
                        <input value={suEmail} onChange={(e) => setSuEmail(e.target.value)} className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3 py-2 text-sm text-slate-900" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Password</label>
                        <input type="password" value={suPw} onChange={(e) => setSuPw(e.target.value)} className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3 py-2 text-sm text-slate-900" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Confirm</label>
                        <input type="password" value={suConfirm} onChange={(e) => setSuConfirm(e.target.value)} className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3 py-2 text-sm text-slate-900" />
                      </div>
                    </div>
                  )}

                  {err && <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5">{err}</p>}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition"
                  >
                    {step < 2 ? `Load Van ${step + 1} ↓` : 'Load Van 3 & Enter'} <CheckCircle2 className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>

          {/* 4 Persistent Demo Login Buttons (Right side — visible during Sign In AND all 3 Sign Up steps!) */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-3">
            {demoAccounts.map((acct) => (
              <button
                key={acct.role}
                type="button"
                onClick={() => onSignIn({ role: acct.role, name: acct.name, email: acct.email, badge: acct.badge, vehicleId: acct.vehicleId })}
                className="group text-left p-4 rounded-2xl bg-white/95 hover:bg-blue-50/80 border border-slate-200 hover:border-blue-400 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider bg-slate-900 text-white group-hover:bg-blue-600 transition">
                    {acct.badge}
                  </span>
                  <User className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                </div>
                <div className="font-extrabold text-sm text-slate-900 mt-2 truncate">{acct.name}</div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">{acct.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* BOTTOM LANE: Sign In shows smooth rolling truck; Sign Up shows READY CONVOY LANE (vans glide DOWN here!) */}
        {mode === 'signin' ? (
          <div className="space-y-1 overflow-hidden shrink-0">
            <div className="fm-convoy-runner flex justify-center">
              <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-36 sm:w-44 h-auto drop-shadow-md fm-lead-soft" />
            </div>
            <AsphaltRoad />
          </div>
        ) : (
          <div className="space-y-1 shrink-0">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
              <span className="text-emerald-700">Ready Convoy Lane</span>
              <span>{loadedCount}/3 Loaded</span>
            </div>
            <div className="flex items-end justify-end gap-3 sm:gap-5 px-3 h-[68px]">
              {vanMeta.map((v, idx) =>
                done[idx] ? (
                  <div key={v.num} className="shrink-0">
                    <MiniVanSvg
                      num={v.num}
                      label={v.label}
                      color={v.color}
                      loaded
                      animateClass="fm-van-drop-in"
                    />
                  </div>
                ) : null
              )}
              <div className="shrink-0 fm-lead-soft">
                <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-28 sm:w-32 h-auto drop-shadow-md" />
              </div>
            </div>
            <AsphaltRoad />
          </div>
        )}
      </main>
    </div>
  );
};
