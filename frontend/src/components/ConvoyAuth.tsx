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
    className="w-full h-[12px] rounded-full shrink-0"
    style={{
      background:
        'repeating-linear-gradient(90deg, rgba(224,242,254,0.92) 0 18px, transparent 18px 34px) left 50% / 100% 2px no-repeat, linear-gradient(180deg, #334155 0%, #0f172a 100%)',
      boxShadow: '0 6px 14px -8px rgba(15, 23, 42, 0.45)',
    }}
  />
);

const MiniVanSvg: React.FC<{ num: number; label: string; color: string; loaded?: boolean }> = ({
  num,
  label,
  color,
  loaded = false,
}) => (
  <div className="flex flex-col items-center gap-1 transition-all duration-500">
    <span
      className={`px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap shadow-sm ${
        loaded ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
      }`}
    >
      Van {num} · {label}
    </span>
    <svg viewBox="0 0 92 42" className="w-20 sm:w-24 h-auto block drop-shadow-sm" aria-hidden="true">
      <rect x="4" y="6" width="52" height="26" rx="4" fill="#FFFFFF" stroke={color} strokeWidth="2" />
      <rect x="4" y="23" width="52" height="5" fill={color} />
      <text x="30" y="19" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F172A">
        {num}
      </text>
      <path d="M56 12 H72 Q82 12 86 22 V32 H56 Z" fill="#FFFFFF" stroke={color} strokeWidth="2" />
      <path d="M62 15 H72 Q77 15 80 21 H62 Z" fill="#93C5FD" />
      <rect x="56" y="23" width="30" height="5" fill={color} />
      <circle cx="22" cy="33" r="6" fill="#0F172A" />
      <circle cx="22" cy="33" r="2.5" fill="#CBD5E1" />
      <circle cx="70" cy="33" r="6" fill="#0F172A" />
      <circle cx="70" cy="33" r="2.5" fill="#CBD5E1" />
    </svg>
  </div>
);

/**
 * Recreates the exact animated Sign In + 3-Van Convoy Sign Up experience
 * from fleetmind-full-ui.zip (READY CONVOY LANE + LOADING & STAGING LANE),
 * with all 4 Demo Login buttons persistently available in every step.
 */
export const ConvoyAuth: React.FC<ConvoyAuthProps> = ({ demoAccounts, onSignIn, onReplayIntro }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [done, setDone] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');

  // Sign In fields
  const [email, setEmail] = useState('admin@fleetmind.in');
  const [password, setPassword] = useState('admin');

  // 3-Van Sign Up fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [company, setCompany] = useState('');
  const [fleetSize, setFleetSize] = useState('6-20');
  const [role, setRole] = useState<Role>('admin');
  const [suEmail, setSuEmail] = useState('');
  const [suPw, setSuPw] = useState('');
  const [suConfirm, setSuConfirm] = useState('');

  const loadedCount = done.filter(Boolean).length;
  const waitingCount = 3 - loadedCount;

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const match = demoAccounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password.trim()
    );
    if (!match) {
      setErr('Invalid login — tap any of the 4 Demo buttons below.');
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
        setErr('Enter your first name to load Van 1.');
        return;
      }
      setDone([true, false, false]);
      setStep(1);
    } else if (step === 1) {
      if (!company.trim()) {
        setErr('Enter your company name to load Van 2.');
        return;
      }
      setDone([true, true, false]);
      setStep(2);
    } else {
      if (!suEmail.trim() || suPw.length < 3 || suPw !== suConfirm) {
        setErr('Enter a valid email and matching passwords (3+ chars).');
        return;
      }
      setDone([true, true, true]);
      const badgeMap: Record<Role, string> = {
        admin: 'ADMIN',
        driver: 'DRIVER',
        agent: 'AGENT',
        customer: 'BUYER',
      };
      onSignIn({
        role,
        name: `${firstName.trim()} ${lastName.trim()}`.trim() || company.trim(),
        email: suEmail.trim(),
        badge: badgeMap[role],
        vehicleId: role === 'driver' ? 'V-01' : undefined,
      });
    }
  };

  const switchToSignup = () => {
    setMode('signup');
    setStep(0);
    setDone([false, false, false]);
    setErr('');
  };

  const switchToSignin = () => {
    setMode('signin');
    setErr('');
  };

  const vanMeta = [
    { num: 1, label: 'Name', color: '#2563EB' },
    { num: 2, label: 'Company', color: '#0284C7' },
    { num: 3, label: 'Account', color: '#10B981' },
  ];

  return (
    <div className="min-h-[100dvh] w-full bg-gradient-to-br from-[#F0FDF4] via-[#F8FAFC] to-[#EFF6FF] text-slate-900 flex flex-col justify-between p-4 sm:p-6 overflow-x-hidden">
      {/* Header Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between">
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
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 shadow-sm transition"
        >
          <Play className="w-3.5 h-3.5 text-emerald-600" /> Replay Intro
        </button>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-4xl mx-auto flex-1 flex flex-col justify-center gap-5 py-4">
        {/* TOP LANE: READY CONVOY LANE (Shown in Sign Up) */}
        {mode === 'signup' && (
          <div className="space-y-1.5 animate-view">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
              <span className="text-blue-700">Ready Convoy Lane</span>
              <span>{loadedCount}/3 Loaded</span>
            </div>
            <div className="flex items-end justify-end gap-3 sm:gap-5 px-2 min-h-[76px] overflow-x-auto">
              {vanMeta.map((v, idx) =>
                done[idx] ? (
                  <div key={v.num} className="animate-view shrink-0">
                    <MiniVanSvg num={v.num} label={v.label} color={v.color} loaded />
                  </div>
                ) : null
              )}
              <div className="shrink-0">
                <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-28 sm:w-32 h-auto drop-shadow-md" />
              </div>
            </div>
            <AsphaltRoad />
          </div>
        )}

        {/* Center Card: Sign In OR 3-Van Sign Up */}
        <div className="w-full max-w-md mx-auto bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.14)] p-6 sm:p-7 space-y-4 animate-view">
          {mode === 'signin' ? (
            <>
              <div>
                <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">Sign in</h1>
                <p className="text-xs text-slate-500 mt-0.5">Your fleet is waiting</p>
              </div>

              <form onSubmit={handleSignIn} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none px-3.5 py-2.5 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none px-3.5 py-2.5 pr-12 text-sm text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                {err && <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{err}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition"
                >
                  Sign in <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="text-center">
                <button type="button" onClick={switchToSignup} className="text-xs font-bold text-blue-600 hover:text-blue-700 underline underline-offset-2">
                  Create an account
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <h1 className="text-xl font-extrabold text-[#0F172A]">
                  {step === 0 ? 'Van 1 · Your name' : step === 1 ? 'Van 2 · Your fleet' : 'Van 3 · Your login'}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">Step {step + 1} of 3</p>
              </div>

              <form onSubmit={handleNextVan} className="space-y-3">
                {step === 0 && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">First name</label>
                      <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="e.g. Suresh" className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3.5 py-2.5 text-sm text-slate-900" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Last name</label>
                      <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="e.g. Rao" className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3.5 py-2.5 text-sm text-slate-900" />
                    </div>
                  </>
                )}

                {step === 1 && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Company name</label>
                      <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Harbor Logistics" className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3.5 py-2.5 text-sm text-slate-900" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Fleet size</label>
                      <div className="grid grid-cols-4 gap-2">
                        {FLEET_SIZES.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setFleetSize(sz)}
                            className={`py-2 rounded-xl text-xs font-bold border transition ${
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
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
                      <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3.5 py-2.5 text-sm text-slate-900">
                        <option value="admin">Admin / Fleet Owner</option>
                        <option value="driver">Driver</option>
                        <option value="agent">Agent</option>
                        <option value="customer">Buyer</option>
                      </select>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
                      <input value={suEmail} onChange={(e) => setSuEmail(e.target.value)} placeholder="name@company.com" className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3.5 py-2.5 text-sm text-slate-900" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
                      <input type="password" value={suPw} onChange={(e) => setSuPw(e.target.value)} placeholder="3+ characters" className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3.5 py-2.5 text-sm text-slate-900" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Confirm password</label>
                      <input type="password" value={suConfirm} onChange={(e) => setSuConfirm(e.target.value)} placeholder="Re-enter password" className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-blue-600 outline-none px-3.5 py-2.5 text-sm text-slate-900" />
                    </div>
                  </>
                )}

                {err && <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{err}</p>}
                <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition">
                  {step < 2 ? `Load Van ${step + 1}` : 'Launch FleetMind'} <CheckCircle2 className="w-4 h-4" />
                </button>
              </form>

              <div className="text-center">
                <button type="button" onClick={switchToSignin} className="text-xs font-bold text-slate-500 hover:text-blue-600 underline underline-offset-2">
                  Back to sign in
                </button>
              </div>
            </>
          )}
        </div>

        {/* 4 PERSISTENT DEMO LOGIN BUTTONS — visible in BOTH Sign In AND every Sign Up step! */}
        <div className="w-full max-w-3xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {demoAccounts.map((acct) => (
              <button
                key={acct.role}
                type="button"
                onClick={() => onSignIn({ role: acct.role, name: acct.name, email: acct.email, badge: acct.badge, vehicleId: acct.vehicleId })}
                className="group text-left p-3 rounded-2xl bg-white hover:bg-blue-50/70 border border-slate-200 hover:border-blue-400 shadow-sm hover:shadow-md transition"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider bg-slate-900 text-white group-hover:bg-blue-600 transition">
                    {acct.badge}
                  </span>
                  <User className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                </div>
                <div className="font-extrabold text-xs text-slate-900 mt-2 truncate">{acct.name}</div>
                <div className="text-[10px] text-slate-500 truncate">{acct.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* BOTTOM ROAD: Sign In shows rolling FleetMind truck; Sign Up shows LOADING & STAGING LANE */}
        {mode === 'signin' ? (
          <div className="space-y-1.5 overflow-hidden">
            <div className="fm-convoy-runner flex justify-center">
              <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam={false} className="w-36 sm:w-44 h-auto drop-shadow-md" />
            </div>
            <AsphaltRoad />
          </div>
        ) : (
          <div className="space-y-1.5 animate-view">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
              <span>Loading &amp; Staging Lane</span>
              <span>{waitingCount} Waiting</span>
            </div>
            <div className="flex items-end justify-start gap-3 sm:gap-5 px-2 min-h-[76px] overflow-x-auto">
              {[2, 1, 0].map((idx) => {
                const v = vanMeta[idx];
                return !done[idx] ? (
                  <div key={v.num} className={step === idx ? 'scale-105 transition' : 'opacity-70 transition'}>
                    <MiniVanSvg num={v.num} label={v.label} color={v.color} loaded={false} />
                  </div>
                ) : null;
              })}
            </div>
            <AsphaltRoad />
          </div>
        )}
      </main>
    </div>
  );
};
