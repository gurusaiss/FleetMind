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
    className="w-full h-[11px] rounded-full shrink-0"
    style={{
      background:
        'repeating-linear-gradient(90deg, rgba(224,242,254,0.92) 0 18px, transparent 18px 34px) left 50% / 100% 2px no-repeat, linear-gradient(180deg, #334155 0%, #1E293B 100%)',
      boxShadow: '0 6px 14px -8px rgba(15, 23, 42, 0.45)',
    }}
  />
);

const BlueCapWorkerSvg: React.FC = () => (
  <svg viewBox="0 0 38 46" className="w-7 h-auto fm-worker-load shrink-0" aria-hidden="true">
    <circle cx="15" cy="8" r="5" fill="#1E293B" />
    <path d="M9.5 7.5 Q15 1.5 20.5 7.5 Z" fill="#2563EB" />
    <rect x="8.5" y="7" width="13" height="2" rx="1" fill="#1E3A8A" />
    <rect x="10.5" y="14" width="9" height="15" rx="3" fill="#2563EB" />
    <rect x="11" y="29" width="3.5" height="13" rx="1.5" fill="#0F172A" />
    <rect x="15.5" y="29" width="3.5" height="13" rx="1.5" fill="#334155" />
    <path d="M18 18 L27 21" stroke="#1E3A8A" strokeWidth="3" strokeLinecap="round" />
    <rect x="21" y="15" width="14" height="10" rx="2" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
    <line x1="21" y1="20" x2="35" y2="20" stroke="#2563EB" strokeWidth="1.5" />
  </svg>
);

const HelicopterMiniSvg: React.FC = () => (
  <svg viewBox="0 0 210 86" className="w-40 sm:w-44 h-auto block drop-shadow-[0_10px_20px_rgba(15,23,42,0.22)]" aria-hidden="true">
    <ellipse cx="122" cy="14" rx="74" ry="3.5" fill="#475569" opacity="0.22" />
    <g className="fm-rotor-spin">
      <rect x="46" y="11" width="152" height="5" rx="2.5" fill="#1E293B" />
    </g>
    <rect x="118" y="14" width="8" height="14" rx="2" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
    <path d="M68 52 L18 40 L14 23 L23 23 L29 36 L72 42 Z" fill="#1D4ED8" stroke="#0F172A" strokeWidth="1.4" />
    <circle cx="17" cy="30" r="9" fill="#E2E8F0" fillOpacity="0.6" stroke="#1E293B" strokeWidth="1.4" />
    <path d="M96 68 L90 79 M144 68 L150 79 M78 79 H164" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    <path d="M62 52 C66 32, 92 28, 122 28 C154 28, 174 38, 182 52 C178 66, 156 70, 122 70 C92 70, 68 66, 62 52 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
    <path d="M66 54 H178 C172 64, 152 69, 122 69 C92 69, 72 64, 66 54 Z" fill="#1E3A8A" />
    <path d="M138 34 C156 34, 170 40, 176 50 H138 Z" fill="#60A5FA" stroke="#1E3A8A" strokeWidth="1" />
    <line x1="96" y1="74" x2="72" y2="86" stroke="#334155" strokeWidth="2" />
    <line x1="146" y1="74" x2="170" y2="86" stroke="#334155" strokeWidth="2" />
  </svg>
);

const MiniVanSvg: React.FC<{
  num: number;
  label: string;
  color: string;
  loaded?: boolean;
  active?: boolean;
  animateClass?: string;
  onClick?: () => void;
}> = ({ num, label, color, loaded = false, active = false, animateClass = '', onClick }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={!onClick}
    className={`flex flex-col items-center gap-0.5 ${onClick ? 'cursor-pointer hover:scale-105' : 'cursor-default'} transition ${animateClass}`}
  >
    <span
      className={`px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap shadow-sm ${
        loaded
          ? 'bg-emerald-600 text-white'
          : active
          ? 'bg-blue-600 text-white ring-2 ring-blue-300'
          : 'bg-white border border-slate-300 text-slate-700'
      }`}
    >
      Van {num} · {label}
    </span>
    <svg viewBox="0 0 92 40" className="w-[62px] sm:w-[86px] h-auto block drop-shadow-sm" aria-hidden="true">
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
  </button>
);

/**
 * White-and-blue animated Sign In (Helicopter Lift on submit!) and
 * 3-Van Convoy Sign Up (Blue-cap worker + straight road exit/entry)
 * with zero vertical scrollbar and all 4 Demo Login buttons always visible.
 */
export const ConvoyAuth: React.FC<ConvoyAuthProps> = ({ demoAccounts, onSignIn, onReplayIntro }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [done, setDone] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [loadingVan, setLoadingVan] = useState<number | null>(null);
  const [exitingVan, setExitingVan] = useState<number | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');

  // Helicopter Sign-In state (NO helicopter until user clicks Sign In!)
  const [heliState, setHeliState] = useState<'idle' | 'latch' | 'lift' | 'reject'>('idle');

  // Sign In fields
  const [email, setEmail] = useState('admin@fleetmind.in');
  const [password, setPassword] = useState('admin');

  // Pre-filled 3-Van Sign Up fields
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
    if (heliState !== 'idle') return;
    setErr('');
    setHeliState('latch');

    const match = demoAccounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password.trim()
    );

    window.setTimeout(() => {
      if (match) {
        setHeliState('lift');
        window.setTimeout(() => {
          onSignIn({ role: match.role, name: match.name, email: match.email, badge: match.badge, vehicleId: match.vehicleId });
        }, 850);
      } else {
        setHeliState('reject');
        setErr('Invalid email or password');
        window.setTimeout(() => setHeliState('idle'), 650);
      }
    }, 650);
  };

  const handleLoadVan = (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingVan !== null || exitingVan !== null) return;
    setErr('');

    if (step === 0 && !firstName.trim()) return setErr('Enter first name.');
    if (step === 1 && !company.trim()) return setErr('Enter company name.');
    if (step === 2 && (!suEmail.trim() || suPw.length < 3 || suPw !== suConfirm)) {
      return setErr('Check email and matching passwords.');
    }

    const current = step;
    setLoadingVan(current);

    window.setTimeout(() => {
      setLoadingVan(null);
      setExitingVan(current);
      window.setTimeout(() => {
        setExitingVan(null);
        const nextDone: [boolean, boolean, boolean] = [...done] as [boolean, boolean, boolean];
        nextDone[current] = true;
        setDone(nextDone);

        if (current < 2) {
          setStep((current + 1) as 0 | 1 | 2);
        } else {
          const badgeMap: Record<Role, string> = {
            admin: 'ADMIN',
            driver: 'DRIVER',
            agent: 'AGENT',
            customer: 'BUYER',
          };
          window.setTimeout(() => {
            onSignIn({
              role,
              name: `${firstName.trim()} ${lastName.trim()}`.trim() || company.trim(),
              email: suEmail.trim(),
              badge: badgeMap[role],
              vehicleId: role === 'driver' ? 'V-01' : undefined,
            });
          }, 650);
        }
      }, 520);
    }, 580);
  };

  const vanMeta = [
    { num: 1, label: 'Name', color: '#2563EB' },
    { num: 2, label: 'Company', color: '#0284C7' },
    { num: 3, label: 'Account', color: '#10B981' },
  ];

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] w-full bg-gradient-to-br from-[#F8FAFC] to-[#EFF6FF] text-slate-900 flex flex-col justify-between gap-3 px-3 sm:px-8 py-3 overflow-x-hidden overflow-y-auto lg:overflow-hidden">
      {/* Header */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between shrink-0 relative z-20 pb-1">
        <div className="flex items-center gap-2.5">
          <img src="/fleetmind-logo.png" alt="FleetMind" className="w-9 h-9 rounded-full object-cover shadow-md ring-1 ring-amber-400/50" />
          <span className="font-black text-xl tracking-tight text-[#0F172A]">
            Fleet<span className="text-blue-600">Mind</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onReplayIntro}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 shadow-sm"
        >
          <Play className="w-3.5 h-3.5 text-blue-600" /> Replay Intro
        </button>
      </header>

      {/* Main Zero-Scroll Stage */}
      <main className="w-full max-w-6xl mx-auto flex-1 flex flex-col justify-center gap-3 min-h-0">
        {/* TOP LANE (Sign Up): LOADING & STAGING LANE */}
        {mode === 'signup' && (
          <div className="space-y-1 shrink-0 pt-2">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
              <span>Loading &amp; Staging Lane</span>
              <span>{waitingCount} Waiting</span>
            </div>
            <div className="flex items-end justify-start gap-2 sm:gap-4 px-2 min-h-[60px] sm:min-h-[68px] overflow-x-auto fm-no-scrollbar">
              {[0, 1, 2].map((idx) => {
                const v = vanMeta[idx];
                if (done[idx]) return null;
                return (
                  <div
                    key={v.num}
                    className={`flex items-end gap-1 ${
                      exitingVan === idx ? 'fm-van-exit-right' : step === idx ? 'fm-van-idle' : 'opacity-70'
                    }`}
                  >
                    {loadingVan === idx && <BlueCapWorkerSvg />}
                    <MiniVanSvg num={v.num} label={v.label} color={v.color} active={step === idx} />
                  </div>
                );
              })}
              {waitingCount === 0 && <span className="text-xs font-bold text-emerald-700 pb-4">Convoy ready!</span>}
            </div>
            <AsphaltRoad />
          </div>
        )}

        {/* MIDDLE WIDE ROW */}
        <div className="grid lg:grid-cols-12 gap-5 items-center">
          {/* Form Card (with Helicopter attached strictly on Sign-In submit!) */}
          <div
            className={`lg:col-span-6 relative ${
              heliState === 'lift' ? 'fm-heli-lift' : heliState === 'reject' ? 'fm-card-shake' : ''
            }`}
          >
            {mode === 'signin' && (heliState === 'latch' || heliState === 'lift') && (
              <div className="pointer-events-none flex justify-center -mb-3 fm-heli-enter">
                <HelicopterMiniSvg />
              </div>
            )}

            <div
              className={`bg-white rounded-2xl border ${
                heliState === 'reject' ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-[#E2E8F0]'
              } shadow-[0_20px_50px_-12px_rgba(15,23,42,0.12),0_4px_12px_-4px_rgba(15,23,42,0.05)] p-5 sm:p-6 space-y-3 relative overflow-hidden`}
            >
              {mode === 'signup' && (
                <div className="absolute top-0 inset-x-0 h-1 bg-slate-100">
                  <div
                    className="h-full bg-gradient-to-r from-[#2563EB] to-[#10B981] transition-all duration-700"
                    style={{ width: `${(loadedCount / 3) * 100}%` }}
                  />
                </div>
              )}

              {mode === 'signin' ? (
                <>
                  <div className="flex items-end justify-between">
                    <div>
                      <h1 className="text-2xl font-extrabold text-[#0F172A] leading-none">Sign in</h1>
                      <p className="text-xs text-slate-500 mt-1">Your fleet is waiting</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signup');
                        setStep(0);
                        setDone([false, false, false]);
                        setErr('');
                      }}
                      className="text-xs font-bold text-[#2563EB] hover:underline"
                    >
                      Create an account
                    </button>
                  </div>

                  <form onSubmit={handleSignIn} className="space-y-2.5">
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email</label>
                        <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none px-3 py-2 text-sm text-[#0F172A]" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Password</label>
                        <div className="relative">
                          <input type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 outline-none px-3 py-2 pr-9 text-sm text-[#0F172A]" />
                          <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>
                    {err && <p className="text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-1.5">{err}</p>}
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white font-bold text-sm ring-2 ring-[#2563EB]/30 shadow-[0_12px_28px_-8px_rgba(37,99,235,0.65)] flex items-center justify-center gap-2 transition"
                    >
                      {heliState === 'latch' ? 'Latching…' : heliState === 'lift' ? 'Launching…' : 'Sign In'} <ArrowRight className="w-4 h-4" />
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
                    <button type="button" onClick={() => { setMode('signin'); setErr(''); }} className="text-xs font-bold text-slate-500 hover:text-[#2563EB] underline">
                      Back to sign in
                    </button>
                  </div>

                  <form key={step} onSubmit={handleLoadVan} className="space-y-2.5 animate-view">
                    {step === 0 && (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">First name</label><input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#2563EB] outline-none px-3 py-2 text-sm text-[#0F172A]" /></div>
                        <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Last name</label><input value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#2563EB] outline-none px-3 py-2 text-sm text-[#0F172A]" /></div>
                      </div>
                    )}
                    {step === 1 && (
                      <div className="space-y-2">
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Company</label><input value={company} onChange={(e) => setCompany(e.target.value)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#2563EB] outline-none px-3 py-2 text-sm text-[#0F172A]" /></div>
                          <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Role</label><select value={role} onChange={(e) => setRole(e.target.value as Role)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#2563EB] outline-none px-3 py-2 text-sm text-[#0F172A]"><option value="admin">Admin</option><option value="driver">Driver</option><option value="agent">Agent</option><option value="customer">Buyer</option></select></div>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {FLEET_SIZES.map((sz) => (
                            <button key={sz} type="button" onClick={() => setFleetSize(sz)} className={`py-1.5 rounded-xl text-xs font-bold border transition ${fleetSize === sz ? 'bg-[#2563EB] border-[#2563EB] text-white' : 'bg-[#F8FAFC] border-[#CBD5E1] text-slate-700'}`}>
                              {sz}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {step === 2 && (
                      <div className="grid sm:grid-cols-3 gap-2.5">
                        <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Email</label><input value={suEmail} onChange={(e) => setSuEmail(e.target.value)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#2563EB] outline-none px-3 py-2 text-sm text-[#0F172A]" /></div>
                        <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Password</label><input type="password" value={suPw} onChange={(e) => setSuPw(e.target.value)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#2563EB] outline-none px-3 py-2 text-sm text-[#0F172A]" /></div>
                        <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Confirm</label><input type="password" value={suConfirm} onChange={(e) => setSuConfirm(e.target.value)} className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#2563EB] outline-none px-3 py-2 text-sm text-[#0F172A]" /></div>
                      </div>
                    )}
                    {err && <p className="text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-1.5">{err}</p>}
                    <button
                      type="submit"
                      disabled={loadingVan !== null || exitingVan !== null}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white font-bold text-sm ring-2 ring-[#2563EB]/30 shadow-[0_12px_28px_-8px_rgba(37,99,235,0.6)] flex items-center justify-center gap-2 transition disabled:opacity-70"
                    >
                      {loadingVan !== null ? 'Loading van…' : step < 2 ? `Load Van ${step + 1} ↓` : 'Load Van 3 & Enter'} <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>

          {/* 4 Persistent Demo Login Cards */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-3">
            {demoAccounts.map((acct) => (
              <button
                key={acct.role}
                type="button"
                onClick={() => onSignIn({ role: acct.role, name: acct.name, email: acct.email, badge: acct.badge, vehicleId: acct.vehicleId })}
                className="group text-left p-4 rounded-2xl bg-white hover:bg-blue-50/70 border border-[#E2E8F0] hover:border-[#2563EB]/50 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider bg-[#0F172A] text-white group-hover:bg-[#2563EB] transition">
                    {acct.badge}
                  </span>
                  <User className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB]" />
                </div>
                <div className="font-extrabold text-sm text-[#0F172A] mt-2 truncate">{acct.name}</div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">{acct.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* BOTTOM LANE */}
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
            <div className="flex items-end justify-end gap-2 sm:gap-5 px-2 min-h-[60px] sm:min-h-[68px] overflow-x-auto fm-no-scrollbar">
              {vanMeta.map((v, idx) =>
                done[idx] ? (
                  <MiniVanSvg
                    key={v.num}
                    num={v.num}
                    label={v.label}
                    color={v.color}
                    loaded
                    animateClass="fm-van-enter-left"
                    onClick={() => setStep(idx as 0 | 1 | 2)}
                  />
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
