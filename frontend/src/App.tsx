import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Home,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  Play,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
  Upload,
  User,
  Warehouse,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiDelete, apiDownloadZip, apiGet, apiPost, apiUpload } from './api';
import { CardBoundaryTrucks } from './components/CardBoundaryTrucks';
import { FleetTruckSvg } from './components/FleetTruckSvg';
import { playLoginTruckHorn } from './components/intro/IntroAudio';
import { LogisticsScene } from './components/LogisticsScene';
import { OfflineSosPanel } from './components/OfflineSosPanel';
import { OpeningStory } from './components/OpeningStory';
import { ReturnLoadKeyTest } from './components/ReturnLoadKeyTest';
import { RouteMap } from './components/RouteMap';
import type {
  BenchmarkResult,
  CostConfig,
  Depot,
  OptimizationResult,
  Shipment,
  Vehicle,
} from './types';

type Role = 'admin' | 'driver' | 'agent' | 'customer';
type Tab =
  | 'home'
  | 'map'
  | 'drivers'
  | 'nearby'
  | 'changes'
  | 'savings'
  | 'setup'
  | 'files'
  | 'my_route'
  | 'book_truck'
  | 'find_trucks'
  | 'ops';

interface AuthUser {
  role: Role;
  name: string;
  email: string;
  badge: string;
  vehicleId?: string;
}

const DEMO_ACCOUNTS: (AuthUser & { password: string; desc: string; color: string })[] = [
  {
    role: 'admin',
    name: 'Fleet Owner',
    email: 'admin@fleetmind.in',
    password: 'admin',
    badge: 'ADMIN',
    desc: 'Routes • Map • Cost',
    color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/40',
  },
  {
    role: 'driver',
    name: 'Ramesh Naidu',
    email: 'driver@fleetmind.in',
    password: 'driver',
    badge: 'DRIVER',
    vehicleId: 'V-01',
    desc: 'Stops • Telugu • SOS',
    color: 'from-sky-500/20 to-blue-500/10 border-sky-500/40',
  },
  {
    role: 'agent',
    name: 'B. Mohanty',
    email: 'agent@fleetmind.in',
    password: 'agent',
    badge: 'AGENT',
    desc: 'Return Loads • SOS',
    color: 'from-amber-500/20 to-orange-500/10 border-amber-500/40',
  },
  {
    role: 'customer',
    name: 'Lakshmi Catering',
    email: 'customer@fleetmind.in',
    password: 'user',
    badge: 'BUYER',
    desc: 'Book Trucks • Bulk',
    color: 'from-violet-500/20 to-purple-500/10 border-violet-500/40',
  },
];

const DEFAULT_TAB_BY_ROLE: Record<Role, Tab> = {
  admin: 'home',
  driver: 'my_route',
  agent: 'nearby',
  customer: 'book_truck',
};

function fmtTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('fm_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loginEmail, setLoginEmail] = useState('admin@fleetmind.in');
  const [loginPassword, setLoginPassword] = useState('admin');
  const [loginErr, setLoginErr] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [signupName, setSignupName] = useState('');
  const [signupRole, setSignupRole] = useState<Role>('admin');
  const [showIntro, setShowIntro] = useState<boolean>(true);

  const [tab, setTab] = useState<Tab>('home');
  const [depots, setDepots] = useState<Depot[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [config, setConfig] = useState<CostConfig>({
    fuel_price_per_l: 98,
    operating_days_per_month: 26,
    avg_speed_kmph: 28,
    unassigned_penalty: 50000,
    solver_time_limit_s: 5,
  });
  const [latest, setLatest] = useState<OptimizationResult | null>(null);
  const [simResult, setSimResult] = useState<OptimizationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [mapMode, setMapMode] = useState<'optimized' | 'baseline'>('optimized');
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [toast, setToast] = useState<string>('');
  const [backendError, setBackendError] = useState<string>('');
  const [clock, setClock] = useState<string>(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  // Delivered stops tracking (persisted in localStorage for live Driver -> Admin feel)
  const [deliveredIds, setDeliveredIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('fm_delivered_ids') || '[]');
    } catch {
      return [];
    }
  });

  // Changes / What-if
  const [simType, setSimType] = useState<'breakdown' | 'depot_closure' | 'demand_surge' | 'urgent_order'>('breakdown');
  const [simTarget, setSimTarget] = useState<string>('V-01');
  const [surgePct, setSurgePct] = useState<number>(25);

  // Driver sheets
  const [sheetLang, setSheetLang] = useState<'te' | 'en'>('te');

  // Nearby trucks (Agent Hub + SOS)
  const [agentsList, setAgentsList] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [hubView, setHubView] = useState<'share' | 'bulk' | 'sos'>('share');
  const [sosMatches, setSosMatches] = useState<any[]>([]);
  const [sosForm, setSosForm] = useState({ breakdown_lat: 17.7475, breakdown_lon: 83.2351, load_kg: 450, location_note: 'Near NAD Junction, Vizag' });
  const [newAgent, setNewAgent] = useState({ company_name: '', owner_name: '', phone: '', city: 'Vizag', office_address: '', vehicle_category: 'Mini Truck', available_kg: 1000, rate_per_km: 15, status: 'Return Empty', corridor: 'Odisha → Vizag' });
  const [newListing, setNewListing] = useState({ listing_type: 'buyer_bulk', title: '', requester_name: '', phone: '', origin_city: 'Dwaraka Nagar', dest_city: 'Rushikonda', weight_kg: 500, offered_inr: 2000, notes: '' });

  // Setup tab
  const [dataView, setDataView] = useState<'orders' | 'trucks' | 'hubs'>('orders');
  const [csvReport, setCsvReport] = useState<{ imported: number; errors: string[] } | null>(null);
  const [newShip, setNewShip] = useState({ id: '', customer_name: '', area: 'MVP Colony', lat: 17.7416, lon: 83.3385, weight_kg: 120, volume_m3: 0.8, priority: 'High' });

  // Ask question
  const [copilotQ, setCopilotQ] = useState('');
  const [copilotLog, setCopilotLog] = useState<{ q: string; a: string }[]>([]);

  // Batch files
  const [benchResults, setBenchResults] = useState<BenchmarkResult[]>([]);
  const [benchLoading, setBenchLoading] = useState(false);

  // Phase 2 & 3 Ops: Settlements, Road Alerts & Mechanics
  const [settlements, setSettlements] = useState<any[]>([]);
  const [roadAlerts, setRoadAlerts] = useState<any[]>([]);
  const [mechanics, setMechanics] = useState<any[]>([]);
  const [opsView, setOpsView] = useState<'settlement' | 'alerts' | 'mechanics'>('settlement');
  const [newSettle, setNewSettle] = useState({ vehicle_id: 'V-01', driver_name: 'Ramesh Naidu', delivered_count: 6, returned_count: 1, cash_due_inr: 4500, cash_collected_inr: 4500, note: '' });
  const [newAlert, setNewAlert] = useState({ title: '', area: 'NAD Junction', severity: 'Medium' });
  const [newMech, setNewMech] = useState({ name: '', area: 'Autonagar', specialty: 'Engine / Tyre / Breakdown', phone: '' });

  const [dropTruckKey, setDropTruckKey] = useState(0);
  const [navOpen, setNavOpen] = useState(false);

  // Global Ctrl+K / Cmd+K shortcut to open the Command Palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNavOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    // Trigger a crisp top-to-bottom FLEETMIND truck animation on every action/input!
    setDropTruckKey((k) => k + 1);
    setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    const t = setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (user) {
      setTab(DEFAULT_TAB_BY_ROLE[user.role]);
    }
  }, [user?.role]);

  const loadState = async () => {
    // 1) Instant 0ms hydration from localStorage cache so UI never stalls
    try {
      const cached = localStorage.getItem('fm_cached_state_v1');
      if (cached) {
        const c = JSON.parse(cached);
        if (c.depots?.length) setDepots(c.depots);
        if (c.vehicles?.length) setVehicles(c.vehicles);
        if (c.shipments?.length) setShipments(c.shipments);
        if (c.cost_config) setConfig(c.cost_config);
        if (c.latest_run) setLatest(c.latest_run);
        if (c.agents?.length) setAgentsList(c.agents);
        if (c.listings?.length) setListings(c.listings);
      }
    } catch {
      // ignore bad cache
    }

    // 2) Parallel live fetch across all 3 endpoints simultaneously (no waterfall!)
    const [stateRes, mpRes, opsRes] = await Promise.allSettled([
      apiGet<any>('/api/state'),
      apiGet<any>('/api/marketplace'),
      apiGet<any>('/api/ops'),
    ]);

    if (stateRes.status === 'fulfilled') {
      const data = stateRes.value;
      setDepots(data.depots || []);
      setVehicles(data.vehicles || []);
      setShipments(data.shipments || []);
      if (data.cost_config) setConfig(data.cost_config);
      if (data.latest_run) setLatest(data.latest_run);
      setBackendError('');
      try {
        localStorage.setItem(
          'fm_cached_state_v1',
          JSON.stringify({
            depots: data.depots || [],
            vehicles: data.vehicles || [],
            shipments: data.shipments || [],
            cost_config: data.cost_config,
            latest_run: data.latest_run,
            agents: mpRes.status === 'fulfilled' ? mpRes.value.agents || [] : agentsList,
            listings: mpRes.status === 'fulfilled' ? mpRes.value.listings || [] : listings,
          })
        );
      } catch {
        // quota safe
      }
    } else {
      setBackendError('Server is offline. Showing cached data — start backend to sync.');
    }

    if (mpRes.status === 'fulfilled') {
      setAgentsList(mpRes.value.agents || []);
      setListings(mpRes.value.listings || []);
    }

    if (opsRes.status === 'fulfilled') {
      setSettlements(opsRes.value.settlements || []);
      setRoadAlerts(opsRes.value.alerts || []);
      setMechanics(opsRes.value.mechanics || []);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  // Play a short friendly truck horn chime once when arriving at Login / Sign Up
  const playedHornRef = React.useRef(false);
  useEffect(() => {
    if (!user && !showIntro && !playedHornRef.current) {
      playedHornRef.current = true;
      playLoginTruckHorn();
    } else if (showIntro || user) {
      playedHornRef.current = false;
    }
  }, [user, showIntro]);

  const signInAs = (acct: AuthUser) => {
    localStorage.setItem('fm_auth_user', JSON.stringify(acct));
    setUser(acct);
    setTab(DEFAULT_TAB_BY_ROLE[acct.role]);
    setLoginErr('');
    notify(`Signed in as ${acct.badge} (${acct.name})`);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const match = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === loginEmail.trim().toLowerCase() && a.password === loginPassword.trim()
    );
    if (!match) {
      setLoginErr('Use one of the 1-click Demo Role cards on the right, or switch to Sign Up.');
      return;
    }
    signInAs({ role: match.role, name: match.name, email: match.email, badge: match.badge, vehicleId: match.vehicleId });
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = signupName.trim();
    const cleanEmail = loginEmail.trim();
    if (!cleanName || !cleanEmail || loginPassword.trim().length < 3) {
      setLoginErr('Please enter your name, email, and a password (3+ characters).');
      return;
    }
    const badgeMap: Record<Role, string> = {
      admin: 'ADMIN',
      driver: 'DRIVER',
      agent: 'AGENT',
      customer: 'BUYER',
    };
    signInAs({
      role: signupRole,
      name: cleanName,
      email: cleanEmail,
      badge: badgeMap[signupRole],
      vehicleId: signupRole === 'driver' ? 'V-01' : undefined,
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('fm_auth_user');
    setShowIntro(false); // Jump directly to Login / Sign Up — never replay intro on Switch Role
    setUser(null);
  };

  const toggleDelivered = (sid: string) => {
    setDeliveredIds((prev) => {
      const next = prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid];
      localStorage.setItem('fm_delivered_ids', JSON.stringify(next));
      return next;
    });
  };

  const handlePlanRoutes = async () => {
    setLoading(true);
    try {
      const res = await apiPost<OptimizationResult>('/api/optimize', {
        objective_mode: 'min_cost',
        time_limit_s: config.solver_time_limit_s || 5,
        prefer_osrm: true,
        enforce_time_windows: true,
        label: 'Daily Route Plan',
      });
      setLatest(res);
      setSimResult(null);
      setSelectedVehicle(null);
      notify(res.optimized.validation.passed ? 'Routes ready! All safety checks passed.' : 'Routes ready — check warnings.');
    } catch (e: any) {
      notify(`Could not plan routes: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulate = async () => {
    setLoading(true);
    try {
      const res = await apiPost<OptimizationResult>('/api/simulate', {
        scenario_type: simType,
        target_id: simTarget,
        surge_pct: surgePct,
        objective_mode: 'min_cost',
        prefer_osrm: true,
        time_limit_s: 5,
      });
      setSimResult(res);
      notify('New backup plan ready!');
    } catch (e: any) {
      notify(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadOrders = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiUpload<any>('/api/shipments/upload', fd);
      setCsvReport({ imported: res.imported || 0, errors: res.errors || [] });
      await loadState();
      notify(`Added ${res.imported} orders.`);
    } catch (err: any) {
      notify(err.message);
    }
  };

  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShip.customer_name.trim()) return notify('Enter shop name.');
    const sid = (newShip.id || `SH-${Math.floor(200 + Math.random() * 799)}`).trim();
    await apiPost('/api/shipments', {
      ...newShip,
      id: sid,
      address: newShip.area,
      packages: Math.max(1, Math.round(newShip.weight_kg / 25)),
      tw_start_min: 450,
      tw_end_min: 1080,
      service_min: 12,
    });
    setNewShip({ ...newShip, id: '', customer_name: '' });
    await loadState();
    notify(`Order added (${sid})`);
  };

  const handleExportCsv = () => {
    if (!latest) return;
    const rows = [['Truck', 'Driver', 'Hub', 'Stop', 'Shop', 'Area', 'Weight(kg)', 'Km']];
    latest.optimized.routes.forEach((r) =>
      r.stops.forEach((st, i) =>
        rows.push([r.vehicle_id, r.driver_name, r.depot_name, String(i + 1), st.customer_name, st.area, String(st.weight_kg), String(st.leg_km)])
      )
    );
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'today_delivery_plan.csv';
    a.click();
  };

  const handleAsk = async (qText: string) => {
    const q = qText.trim();
    if (!q) return;
    try {
      const res = await apiPost<{ answer: string }>('/api/copilot', { question: q });
      setCopilotLog((prev) => [{ q, a: res.answer }, ...prev]);
      setCopilotQ('');
    } catch (e: any) {
      notify(e.message);
    }
  };

  const activePlan = simResult || latest;
  const shownRoutes =
    activePlan && mapMode === 'optimized'
      ? activePlan.optimized.routes
      : activePlan && mapMode === 'baseline'
      ? activePlan.baseline.routes
      : [];

  // Role-specific simplified 1-word navigation
  const navItems = useMemo<{ id: Tab; label: string; icon: React.ReactNode }[]>(() => {
    if (!user) return [];
    if (user.role === 'driver') {
      return [
        { id: 'my_route', label: 'Route', icon: <Navigation className="w-5 h-5" /> },
        { id: 'nearby', label: 'SOS', icon: <Wrench className="w-5 h-5" /> },
        { id: 'ops', label: 'Alerts', icon: <AlertTriangle className="w-5 h-5" /> },
      ];
    }
    if (user.role === 'agent') {
      return [
        { id: 'nearby', label: 'Loads', icon: <Truck className="w-5 h-5" /> },
        { id: 'map', label: 'Map', icon: <MapPin className="w-5 h-5" /> },
        { id: 'ops', label: 'Alerts', icon: <AlertTriangle className="w-5 h-5" /> },
      ];
    }
    if (user.role === 'customer') {
      return [
        { id: 'book_truck', label: 'Book', icon: <Package className="w-5 h-5" /> },
        { id: 'find_trucks', label: 'Trucks', icon: <Truck className="w-5 h-5" /> },
      ];
    }
    return [
      { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
      { id: 'setup', label: 'Fleet', icon: <Warehouse className="w-5 h-5" /> },
      { id: 'map', label: 'Map', icon: <MapPin className="w-5 h-5" /> },
      { id: 'drivers', label: 'Drivers', icon: <MessageCircle className="w-5 h-5" /> },
      { id: 'nearby', label: 'SOS', icon: <Truck className="w-5 h-5" /> },
      { id: 'ops', label: 'Ops', icon: <AlertTriangle className="w-5 h-5" /> },
      { id: 'changes', label: 'Re-Plan', icon: <Zap className="w-5 h-5" /> },
      { id: 'savings', label: 'Savings', icon: <BarChart3 className="w-5 h-5" /> },
      { id: 'files', label: 'Files', icon: <FileSpreadsheet className="w-5 h-5" /> },
    ];
  }, [user]);

  const chartData = activePlan
    ? [
        { name: 'Distance (km)', 'Old Plan': activePlan.baseline.metrics.total_distance_km, 'Smart Plan': activePlan.optimized.metrics.total_distance_km },
        { name: 'Trucks Used', 'Old Plan': activePlan.baseline.metrics.vehicles_deployed, 'Smart Plan': activePlan.optimized.metrics.vehicles_deployed },
        { name: 'Fullness %', 'Old Plan': activePlan.baseline.metrics.weight_utilization_pct, 'Smart Plan': activePlan.optimized.metrics.weight_utilization_pct },
      ]
    : [];

  const driverRoute = activePlan?.optimized.routes.find((r) => r.vehicle_id === (user?.vehicleId || 'V-01')) || activePlan?.optimized.routes[0];

  // OPENING ANIMATED STORY (WHEN USER FIRST OPENS THE LINK)
  if (!user && showIntro) {
    return <OpeningStory onEnter={() => setShowIntro(false)} />;
  }

  // LOGIN & SIGN UP SCREEN (FULL-BLEED AMBIENT NETWORK + OUTER BOUNDARY TRUCKS + ROLE CARDS)
  if (!user) {
    return (
      <div
        className="min-h-[100dvh] w-full relative flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-[#070b14] text-slate-50 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(60% 50% at 10% 10%, rgba(16,185,129,0.16), transparent 65%), radial-gradient(60% 50% at 90% 90%, rgba(14,165,233,0.15), transparent 65%), linear-gradient(to right, rgba(56,189,248,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.04) 1px, transparent 1px)',
          backgroundSize: 'auto, auto, 48px 48px, 48px 48px',
        }}
      >
        <div className="w-full max-w-[1440px] grid lg:grid-cols-12 gap-6 lg:gap-10 items-center animate-view">
          {/* Left: Login / Sign Up Card WITH rotating wheel Start/End hubs & FLEETMIND trucks strictly on the OUTER boundary */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-[500px]">
              <CardBoundaryTrucks>
                <div className="relative rounded-3xl border border-slate-700/80 bg-[#0d1424]/95 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.75)] p-6 sm:p-7 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <img
                        src="/fleetmind-logo.png"
                        alt="FleetMind logo"
                        className="w-11 h-11 rounded-full object-cover shadow-[0_0_20px_rgba(245,158,11,0.45)] ring-1 ring-amber-400/40"
                      />
                      <div>
                        <h1 className="text-lg font-black tracking-tight text-white leading-none">
                          FLEET<span className="text-amber-400">MIND</span>
                        </h1>
                        <p className="text-[11px] text-emerald-300/90 font-medium mt-0.5">Smart Fleet Platform</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowIntro(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-slate-700/80 text-[11px] font-bold text-slate-200 transition"
                    >
                      <Play className="w-3 h-3 text-emerald-400" /> Intro
                    </button>
                  </div>

                  {/* Sign In / Sign Up Switcher */}
                  <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#070c17] border border-slate-800">
                    <button
                      type="button"
                      onClick={() => { setAuthMode('signin'); setLoginErr(''); }}
                      className={`py-2 rounded-xl text-xs font-extrabold transition ${
                        authMode === 'signin'
                          ? 'bg-emerald-500 text-[#052214] shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => { setAuthMode('signup'); setLoginErr(''); }}
                      className={`py-2 rounded-xl text-xs font-extrabold transition ${
                        authMode === 'signup'
                          ? 'bg-emerald-500 text-[#052214] shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  <form onSubmit={authMode === 'signin' ? handleLoginSubmit : handleSignupSubmit} className="space-y-3">
                    {authMode === 'signup' && (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                          <input
                            value={signupName}
                            onChange={(e) => setSignupName(e.target.value)}
                            placeholder="e.g. Suresh Rao"
                            className="w-full bg-[#070c17] border border-slate-700 focus:border-emerald-400 outline-none rounded-xl px-4 py-2.5 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Role</label>
                          <select
                            value={signupRole}
                            onChange={(e) => setSignupRole(e.target.value as Role)}
                            className="w-full bg-[#070c17] border border-slate-700 focus:border-emerald-400 outline-none rounded-xl px-4 py-2.5 text-sm text-white"
                          >
                            <option value="admin">Fleet Owner / Admin</option>
                            <option value="driver">Truck Driver</option>
                            <option value="agent">Transport Agent</option>
                            <option value="customer">Buyer / Customer</option>
                          </select>
                        </div>
                      </>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Email</label>
                      <input
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="you@company.in"
                        className="w-full bg-[#070c17] border border-slate-700 focus:border-emerald-400 outline-none rounded-xl px-4 py-2.5 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
                      <input
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full bg-[#070c17] border border-slate-700 focus:border-emerald-400 outline-none rounded-xl px-4 py-2.5 text-sm text-white"
                      />
                    </div>
                    {loginErr && (
                      <div className="text-xs text-red-300 bg-red-500/15 border border-red-500/35 rounded-lg px-3 py-2">
                        {loginErr}
                      </div>
                    )}
                    <button
                      type="submit"
                      className="fm-btn-shimmer w-full py-3 rounded-xl font-extrabold text-sm bg-emerald-500 hover:bg-emerald-400 text-[#052214] shadow-lg shadow-emerald-500/25 transition"
                    >
                      {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                    </button>
                  </form>

                  <div className="pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-center">
                    <div className="bg-[#070c17]/90 rounded-xl py-2 border border-slate-800/70">
                      <div className="text-base font-extrabold text-white">{depots.length || 3}</div>
                      <div className="text-[10px] text-slate-400">Hubs</div>
                    </div>
                    <div className="bg-[#070c17]/90 rounded-xl py-2 border border-slate-800/70">
                      <div className="text-base font-extrabold text-white">{vehicles.length || 9}</div>
                      <div className="text-[10px] text-slate-400">Trucks</div>
                    </div>
                    <div className="bg-[#070c17]/90 rounded-xl py-2 border border-slate-800/70">
                      <div className="text-base font-extrabold text-white">{shipments.length || 28}</div>
                      <div className="text-[10px] text-slate-400">Orders</div>
                    </div>
                  </div>
                </div>
              </CardBoundaryTrucks>
            </div>
          </div>

          {/* Right: Clean Role Cards + Animated Logistics Scene */}
          <div className="lg:col-span-6 space-y-4 flex flex-col justify-center">
            <div className="grid sm:grid-cols-2 gap-3.5">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.role}
                  type="button"
                  onClick={() => signInAs({ role: acct.role, name: acct.name, email: acct.email, badge: acct.badge, vehicleId: acct.vehicleId })}
                  className={`card-3d text-left p-4 rounded-2xl border bg-gradient-to-br ${acct.color} flex flex-col justify-between space-y-2 shadow-xl`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/35 text-white tracking-wider">
                        {acct.badge}
                      </span>
                      <User className="w-4 h-4 text-white/85" />
                    </div>
                    <div className="font-extrabold text-sm sm:text-base text-white mt-2">{acct.name}</div>
                    <p className="text-[11px] font-medium text-slate-300 mt-0.5">{acct.desc}</p>
                  </div>
                  <div className="text-[10px] font-mono text-slate-300/80 pt-1.5 border-t border-white/10">
                    {acct.email} / {acct.password}
                  </div>
                </button>
              ))}
            </div>

            {/* Clean Convoy Road Strip (from fleetmind-full-ui.zip, replaces old isometric image) */}
            <div className="relative pt-4 pb-1 overflow-hidden rounded-2xl bg-[#080f1d]/75 border border-slate-800/80 px-4">
              <div className="fm-convoy-runner flex items-center gap-6">
                <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" showBeam className="w-28 h-auto shrink-0 drop-shadow-[0_6px_14px_rgba(16,185,129,0.45)]" />
                <FleetTruckSvg color="sky" label="FLEETMIND" direction="right" showBeam className="w-24 h-auto shrink-0 drop-shadow-[0_6px_14px_rgba(14,165,233,0.4)]" />
                <FleetTruckSvg color="amber" label="FLEETMIND" direction="right" showBeam className="w-24 h-auto shrink-0 drop-shadow-[0_6px_14px_rgba(245,158,11,0.35)]" />
              </div>
              <div
                aria-hidden="true"
                className="w-full h-[10px] rounded-full mt-1"
                style={{
                  background:
                    'repeating-linear-gradient(90deg, rgba(224,242,254,0.85) 0 18px, transparent 18px 34px) left 50% / 100% 2px no-repeat, linear-gradient(180deg, #334155 0%, #0f172a 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col bg-[#080c15] text-slate-50 relative">
      {/* Ultra-minimal Corner Header (NO left sidebar, NO bulky top navbar!) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="shrink-0 z-30 px-4 sm:px-6 lg:px-8 py-3 bg-[#080c15]/85 backdrop-blur-md border-b border-slate-800/50">
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            {/* Brand + Single Clean Command Palette Trigger */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTab(DEFAULT_TAB_BY_ROLE[user.role])}
                className="flex items-center gap-2.5 group"
              >
                <img
                  src="/fleetmind-logo.png"
                  alt="FleetMind logo"
                  className="w-9 h-9 rounded-full object-cover shadow-[0_0_16px_rgba(245,158,11,0.4)] ring-1 ring-amber-400/35 group-hover:scale-105 transition"
                />
                <div className="text-left">
                  <div className="font-black text-base tracking-tight text-white leading-none">
                    FLEET<span className="text-amber-400">MIND</span>
                  </div>
                  <div className="text-[10px] font-bold text-emerald-300/90 tracking-widest mt-0.5">{user.badge}</div>
                </div>
              </button>

              {/* Single-row always-visible clean 1-word tabs (no Ctrl+K needed, no double bars!) */}
              <nav className="hidden xl:flex items-center gap-1 ml-2 bg-[#0d1526]/90 border border-slate-800 rounded-full p-1">
                {navItems.map((n) => {
                  const active = tab === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setTab(n.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition ${
                        active
                          ? 'bg-emerald-500 text-[#041d11] shadow-[0_0_16px_rgba(16,185,129,0.4)]'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {n.label}
                    </button>
                  );
                })}
              </nav>

              {/* Compact menu trigger only on smaller screens */}
              <button
                type="button"
                onClick={() => setNavOpen(true)}
                className="xl:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#101829] hover:bg-[#17233b] border border-slate-700/80 text-xs font-bold text-white"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{navItems.find((n) => n.id === tab)?.label || 'Menu'}</span>
              </button>

              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900/90 border border-slate-800 text-slate-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {clock}
              </span>

              {user.role === 'admin' && activePlan && (
                <span className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${activePlan.optimized.validation.passed ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-red-500/15 border-red-500/35 text-red-300'}`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {activePlan.optimized.validation.passed ? 'All Limits Safe' : 'Check Needed'}
                </span>
              )}
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              {user.role === 'admin' && latest && (
                <button
                  onClick={handleExportCsv}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800/90 hover:bg-slate-700 hover:border-emerald-500/40 border border-slate-700/70 text-slate-200 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Excel</span>
                </button>
              )}
              {user.role === 'admin' && (
                <button
                  onClick={handlePlanRoutes}
                  disabled={loading}
                  className="fm-btn-shimmer px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-[#052214] flex items-center gap-2 shadow-lg shadow-emerald-500/25"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {loading ? 'Planning...' : 'Plan Routes'}
                </button>
              )}
              {user.role === 'admin' && (
                <button
                  onClick={async () => {
                    await apiPost('/api/demo/reset');
                    await loadState();
                    setSimResult(null);
                    localStorage.removeItem('fm_delivered_ids');
                    setDeliveredIds([]);
                    notify('Sample data reset');
                  }}
                  title="Reset sample data"
                  className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700/70 text-slate-300"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={handleLogout}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Switch Role</span>
              </button>
            </div>
          </div>
        </header>

        <main key={tab} className="fm-no-scrollbar flex-1 w-full px-4 sm:px-6 lg:px-8 pt-5 pb-28 space-y-6 overflow-y-auto animate-view">
          {backendError && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-sm text-red-200 flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0" /> {backendError}
            </div>
          )}

          {/* DRIVER: MY ROUTE (SIMPLE MOBILE-FIRST CHECKLIST) */}
          {tab === 'my_route' && (
            <div className="space-y-5 max-w-3xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-white">
                    {driverRoute ? `${driverRoute.vehicle_id} — ${driverRoute.stops.length} Stops Today` : 'No route assigned yet'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {driverRoute ? `Start at ${driverRoute.depot_name} • ${driverRoute.distance_km} km • ${deliveredIds.filter((id) => driverRoute.stops.some((s) => s.shipment_id === id)).length}/${driverRoute.stops.length} done` : 'Ask Fleet Owner to tap Plan Today’s Routes.'}
                  </p>
                </div>
                <div className="inline-flex rounded-xl bg-[#101624] border border-slate-800 p-1">
                  <button onClick={() => setSheetLang('te')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${sheetLang === 'te' ? 'bg-emerald-500 text-[#06210f]' : 'text-slate-400'}`}>తెలుగు</button>
                  <button onClick={() => setSheetLang('en')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${sheetLang === 'en' ? 'bg-emerald-500 text-[#06210f]' : 'text-slate-400'}`}>English</button>
                </div>
              </div>

              {driverRoute ? (
                <div className="space-y-3">
                  {driverRoute.stops.map((st, idx) => {
                    const done = deliveredIds.includes(st.shipment_id);
                    return (
                      <div key={st.shipment_id} className={`card-hover rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${done ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-[#101624] border-slate-800'}`}>
                        <div className="flex items-center gap-3.5">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm ${done ? 'bg-emerald-500 text-[#06210f]' : 'bg-slate-800 text-white'}`}>
                            {done ? '✓' : idx + 1}
                          </div>
                          <div>
                            <div className={`font-bold text-base ${done ? 'line-through text-emerald-200' : 'text-white'}`}>{st.customer_name}</div>
                            <div className="text-xs text-slate-400">
                              {st.area} • {sheetLang === 'te' ? `బరువు: ${st.weight_kg} kg • సమయం: ${fmtTime(st.arrival_min)}` : `${st.weight_kg} kg • ETA ${fmtTime(st.arrival_min)}`}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <a href={`https://maps.google.com/?q=${st.lat},${st.lon}`} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30 flex items-center gap-1.5">
                            <Navigation className="w-3.5 h-3.5" /> {sheetLang === 'te' ? 'మ్యాప్' : 'Navigate'}
                          </a>
                          <button onClick={() => toggleDelivered(st.shipment_id)} className={`px-4 py-2.5 rounded-xl text-xs font-bold ${done ? 'bg-slate-800 text-slate-300' : 'bg-emerald-500 text-[#06210f]'}`}>
                            {done ? (sheetLang === 'te' ? 'వెనక్కి' : 'Undo') : (sheetLang === 'te' ? 'అయింది' : 'Mark Delivered')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-[#101624] border border-slate-800 rounded-3xl p-8 text-center text-sm text-slate-400">
                  Switch to <b>Admin</b> and tap <b>Plan Today’s Routes</b> to assign stops to this driver.
                </div>
              )}
            </div>
          )}

          {/* CUSTOMER: BOOK A TRUCK */}
          {tab === 'book_truck' && (
            <div className="grid lg:grid-cols-12 gap-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newListing.title.trim() || !newListing.phone.trim()) return notify('Enter load details and phone.');
                  await apiPost('/api/marketplace/listings', { ...newListing, requester_name: user.name });
                  setNewListing({ ...newListing, title: '', phone: '' });
                  await loadState();
                  notify('Booking posted! Nearby truck agents can call you now.');
                }}
                className="lg:col-span-5 bg-[#101624] border border-slate-800 rounded-3xl p-6 space-y-3.5 h-fit"
              >
                <h2 className="text-xl font-extrabold text-white">Book a Truck for Bulk Load</h2>
                <p className="text-xs text-slate-400">For hotels, marriage catering, events, shops &amp; shifting.</p>
                <input value={newListing.title} onChange={(e) => setNewListing({ ...newListing, title: e.target.value })} placeholder="What are you moving? (e.g. Marriage vessels)" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white" />
                <input value={newListing.phone} onChange={(e) => setNewListing({ ...newListing, phone: e.target.value })} placeholder="Your Mobile / WhatsApp Number *" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={newListing.origin_city} onChange={(e) => setNewListing({ ...newListing, origin_city: e.target.value })} placeholder="Pickup Area" className="bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                  <input value={newListing.dest_city} onChange={(e) => setNewListing({ ...newListing, dest_city: e.target.value })} placeholder="Drop Area" className="bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" value={newListing.weight_kg} onChange={(e) => setNewListing({ ...newListing, weight_kg: Number(e.target.value) })} placeholder="Weight (kg)" className="bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                  <input type="number" value={newListing.offered_inr} onChange={(e) => setNewListing({ ...newListing, offered_inr: Number(e.target.value) })} placeholder="Budget (₹)" className="bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                </div>
                <button type="submit" className="w-full py-3 rounded-xl text-sm font-bold bg-violet-500 hover:bg-violet-400 text-white">Post Truck Request</button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h3 className="font-bold text-sm text-slate-300">Open Booking Requests</h3>
                {listings.map((l) => (
                  <div key={l.id} className="card-hover bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-base text-white">{l.title}</div>
                      <div className="text-sm text-slate-300">{l.origin_city} → <b>{l.dest_city}</b> • {l.weight_kg} kg</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-extrabold text-emerald-400">₹{l.offered_inr}</div>
                      <div className="text-[11px] text-slate-400">{l.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CUSTOMER: FIND NEARBY TRUCKS */}
          {tab === 'find_trucks' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {agentsList.map((a) => {
                const num = String(a.phone || '').replace(/\D/g, '');
                const fullNum = num.length === 10 ? `91${num}` : num;
                return (
                  <div key={a.id} className="card-hover bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-base text-white">{a.owner_name}</div>
                        <div className="text-xs text-slate-400">{a.city} • {a.corridor}</div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300">{a.status}</span>
                    </div>
                    <div className="text-xs bg-[#080c15] rounded-xl px-3 py-2 flex justify-between">
                      <span><b>{a.available_kg} kg</b> ({a.vehicle_category})</span>
                      <span className="text-emerald-400 font-bold">₹{a.rate_per_km}/km</span>
                    </div>
                    <div className="flex gap-2">
                      <a href={`tel:${a.phone}`} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-white flex items-center justify-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Call</a>
                      <a href={`https://wa.me/${fullNum}?text=${encodeURIComponent(`Hi ${a.owner_name}, I want to book your truck via FleetMind.`)}`} target="_blank" rel="noreferrer" className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] text-[#06210f] flex items-center justify-center gap-1.5"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ADMIN: HOME */}
          {tab === 'home' && (
            <div className="space-y-6">
              <div className="relative overflow-hidden rounded-3xl p-6 sm:p-7 bg-gradient-to-r from-[#102b27] via-[#0f1f30] to-[#111827] border border-emerald-500/20 flex flex-wrap items-center justify-between gap-5">
                <LogisticsScene variant="hero" />
                <div className="relative z-10 space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Today’s Fleet Overview</div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                    {activePlan
                      ? `${activePlan.optimized.metrics.served_count} of ${shipments.length} orders ready with ${activePlan.optimized.metrics.vehicles_deployed} trucks`
                      : `${shipments.length} orders waiting across ${depots.filter((d) => d.active).length} hubs`}
                  </h2>
                  <p className="text-xs font-semibold text-emerald-300">
                    {deliveredIds.length > 0 ? `${deliveredIds.length} delivered` : 'Ready to optimize'}
                  </p>
                </div>
                <div className="relative z-10 flex gap-3">
                  <button onClick={() => setTab('map')} className="px-5 py-3 rounded-2xl text-sm font-bold bg-white/10 hover:bg-white/15 text-white flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-400" /> Map</button>
                  <button onClick={() => setTab('drivers')} className="px-5 py-3 rounded-2xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-[#06210f] flex items-center gap-2"><MessageCircle className="w-4 h-4" /> Drivers</button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <BigTile icon={<Truck className="w-6 h-6 text-emerald-400" />} label="Trucks" value={activePlan ? `${activePlan.optimized.metrics.vehicles_deployed}` : `${vehicles.filter((v) => v.available).length}`} hint={activePlan ? `was ${activePlan.baseline.metrics.vehicles_deployed}` : 'Ready'} />
                <BigTile icon={<MapPin className="w-6 h-6 text-sky-400" />} label="Distance" value={activePlan ? `${activePlan.optimized.metrics.total_distance_km} km` : '—'} hint={activePlan ? `-${activePlan.comparison.pct_dist_saved}%` : 'Plan first'} />
                <BigTile icon={<Sparkles className="w-6 h-6 text-amber-400" />} label="Cost / Shop" value={activePlan ? `₹${Math.round(activePlan.optimized.metrics.cost_per_delivery_inr)}` : '—'} hint={activePlan ? `was ₹${Math.round(activePlan.baseline.metrics.cost_per_delivery_inr)}` : 'Fuel + fleet'} />
                <BigTile icon={<CheckCircle2 className="w-6 h-6 text-teal-400" />} label="Fill %" value={activePlan ? `${activePlan.optimized.metrics.weight_utilization_pct}%` : '—'} hint={activePlan ? `was ${activePlan.baseline.metrics.weight_utilization_pct}%` : 'Capacity'} />
              </div>

              {/* 4-Step Flow Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <button
                  onClick={() => setTab('setup')}
                  className="card-3d text-left p-4 rounded-2xl bg-[#101624] border border-slate-800 hover:border-emerald-500/50 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-black">01</span>
                    <Warehouse className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="font-extrabold text-sm text-white">Inputs</div>
                  <p className="text-[11px] text-slate-400">{depots.length} Hubs • {vehicles.length} Trucks • {shipments.length} Orders</p>
                </button>

                <button
                  onClick={() => setTab('map')}
                  className="card-3d text-left p-4 rounded-2xl bg-[#101624] border border-slate-800 hover:border-sky-500/50 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-[10px] font-black">02</span>
                    <MapPin className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="font-extrabold text-sm text-white">Routes &amp; Map</div>
                  <p className="text-[11px] text-slate-400">Map • Compare</p>
                </button>

                <button
                  onClick={() => setTab('drivers')}
                  className="card-3d text-left p-4 rounded-2xl bg-[#101624] border border-slate-800 hover:border-amber-500/50 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-black">03</span>
                    <MessageCircle className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="font-extrabold text-sm text-white">Dispatch</div>
                  <p className="text-[11px] text-slate-400">Telugu • WhatsApp</p>
                </button>

                <button
                  onClick={() => setTab('nearby')}
                  className="card-3d text-left p-4 rounded-2xl bg-[#101624] border border-slate-800 hover:border-rose-500/50 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 text-[10px] font-black">04</span>
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="font-extrabold text-sm text-white">SOS &amp; Agents</div>
                  <p className="text-[11px] text-slate-400">Offline SOS • Rescue</p>
                </button>
              </div>

              {/* Interactive Return-Load Constraint Proof (S1->S2 FAIL vs S2->S1 PASS) */}
              <ReturnLoadKeyTest />

              {/* ALWAYS-VISIBLE Home Metrics Chart & Quick Help (never blank!) */}
              <div className="grid lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-[#101624] border border-slate-800 rounded-3xl p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-base text-white">
                      {activePlan ? 'Old Plan vs. Smart Plan' : 'Fleet Overview'}
                    </h3>
                    {activePlan && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                        Saved ₹{Math.round(activePlan.comparison.cost_saved_inr || 0)}
                      </span>
                    )}
                  </div>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={
                          activePlan
                            ? chartData
                            : ([
                                { name: 'Hubs', Current: depots.length || 3 },
                                { name: 'Trucks', Current: vehicles.length || 9 },
                                { name: 'Orders', Current: shipments.length || 28 },
                              ] as any)
                        }
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={12} />
                        <RechartsTooltip contentStyle={{ backgroundColor: '#080c15', borderColor: '#334155', borderRadius: '12px' }} />
                        <Legend />
                        {activePlan ? (
                          <>
                            <Bar dataKey="Old Plan" fill="#64748b" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="Smart Plan" fill="#10b981" radius={[6, 6, 0, 0]} />
                          </>
                        ) : (
                          <Bar dataKey="Current" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="lg:col-span-5 bg-[#101624] border border-slate-800 rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="font-bold text-base text-white">Quick Help</h3>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {[
                        { label: 'How much saved?', q: 'How much money did optimization save?' },
                        { label: 'Least full truck?', q: 'Which vehicle is most underutilized?' },
                        { label: 'Busiest hub?', q: 'Which depot has the highest workload?' },
                      ].map((i) => (
                        <button key={i.label} onClick={() => handleAsk(i.q)} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-300 text-slate-200">{i.label}</button>
                      ))}
                    </div>
                    {copilotLog[0] && <div className="mt-4 bg-[#080c15] border border-slate-800 rounded-2xl p-4 text-sm text-slate-200">{copilotLog[0].a}</div>}
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); handleAsk(copilotQ); }} className="flex gap-2">
                    <input value={copilotQ} onChange={(e) => setCopilotQ(e.target.value)} placeholder="Ask about any shop or truck..." className="flex-1 bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400" />
                    <button type="submit" className="px-4 rounded-xl text-sm font-bold bg-emerald-500 text-[#06210f]">Ask</button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ROUTES MAP */}
          {tab === 'map' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-[#101624] border border-slate-800 p-1">
                  <button onClick={() => { setMapMode('optimized'); setSelectedVehicle(null); }} className={`px-4 py-2 rounded-lg text-xs font-bold ${mapMode === 'optimized' ? 'bg-emerald-500 text-[#06210f]' : 'text-slate-400'}`}>Smart Plan</button>
                  <button onClick={() => { setMapMode('baseline'); setSelectedVehicle(null); }} className={`px-4 py-2 rounded-lg text-xs font-bold ${mapMode === 'baseline' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}>Old Plan</button>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto">
                  <button onClick={() => setSelectedVehicle(null)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${!selectedVehicle ? 'bg-white text-slate-900' : 'bg-slate-800 text-slate-300'}`}>All Trucks</button>
                  {shownRoutes.map((rt) => (
                    <button key={rt.vehicle_id} onClick={() => setSelectedVehicle(rt.vehicle_id)} className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${selectedVehicle === rt.vehicle_id ? 'bg-emerald-500 text-[#06210f]' : 'bg-slate-800 text-slate-200'}`}>
                      {rt.vehicle_id} • {rt.stops.length} stops
                    </button>
                  ))}
                </div>
              </div>
              <RouteMap depots={depots} shipments={shipments} routes={shownRoutes} selectedVehicleId={selectedVehicle} unassignedIds={activePlan?.optimized.unassigned_ids || []} alerts={roadAlerts} onSelectVehicle={setSelectedVehicle} />
            </div>
          )}

          {/* ADMIN: DRIVER SHEETS */}
          {tab === 'drivers' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-300">Send route cards straight to each driver’s WhatsApp with Google Maps links.</p>
                <div className="inline-flex rounded-xl bg-[#101624] border border-slate-800 p-1">
                  <button onClick={() => setSheetLang('te')} className={`px-4 py-2 rounded-lg text-xs font-bold ${sheetLang === 'te' ? 'bg-emerald-500 text-[#06210f]' : 'text-slate-400'}`}>తెలుగు</button>
                  <button onClick={() => setSheetLang('en')} className={`px-4 py-2 rounded-lg text-xs font-bold ${sheetLang === 'en' ? 'bg-emerald-500 text-[#06210f]' : 'text-slate-400'}`}>English</button>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {(activePlan?.driver_sheets || []).map((sh) => (
                  <div key={sh.vehicle_id} className="card-hover rounded-[26px] bg-[#101624] border-2 border-slate-800 p-4 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-base text-white">{sh.driver_name}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300">{sh.vehicle_id}</span>
                      </div>
                      <div className="text-xs text-slate-400">{sh.stops_count} stops • {sh.distance_km} km • {sh.depot_name}</div>
                      <pre className="bg-[#080c15] border border-slate-800 rounded-2xl p-3 text-xs text-slate-200 whitespace-pre-wrap max-h-56 overflow-y-auto">
                        {sheetLang === 'te' ? sh.telugu_sheet : sh.english_sheet}
                      </pre>
                    </div>
                    <a href={sh.whatsapp_url} target="_blank" rel="noreferrer" className="w-full py-3 rounded-2xl text-sm font-bold bg-[#25D366] text-[#06210f] flex items-center justify-center gap-2">
                      <MessageCircle className="w-4 h-4 fill-current" /> Send on WhatsApp
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NEARBY TRUCKS (SHARED FOR ADMIN, AGENT & DRIVER SOS) */}
          {tab === 'nearby' && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-3 gap-3">
                {user.role !== 'driver' && (
                  <>
                    <button onClick={() => setHubView('share')} className={`card-hover p-4 rounded-2xl border text-left ${hubView === 'share' ? 'bg-amber-500/15 border-amber-400' : 'bg-[#101624] border-slate-800'}`}>
                      <Truck className="w-6 h-6 text-amber-400 mb-1" />
                      <div className="font-bold text-sm text-white">Empty Return Trucks</div>
                      <div className="text-xs text-slate-400">Share loads (e.g. Odisha → Vizag)</div>
                    </button>
                    <button onClick={() => setHubView('bulk')} className={`card-hover p-4 rounded-2xl border text-left ${hubView === 'bulk' ? 'bg-sky-500/15 border-sky-400' : 'bg-[#101624] border-slate-800'}`}>
                      <Warehouse className="w-6 h-6 text-sky-400 mb-1" />
                      <div className="font-bold text-sm text-white">Hotel &amp; Marriage Loads</div>
                      <div className="text-xs text-slate-400">Accept bulk transport requests</div>
                    </button>
                  </>
                )}
                <button onClick={() => setHubView('sos')} className={`card-hover p-4 rounded-2xl border text-left ${hubView === 'sos' || user.role === 'driver' ? 'bg-red-500/15 border-red-400' : 'bg-[#101624] border-slate-800'}`}>
                  <Wrench className="w-6 h-6 text-red-400 mb-1" />
                  <div className="font-bold text-sm text-white">Breakdown Help (SOS)</div>
                  <div className="text-xs text-slate-400">Find nearest truck to move cargo</div>
                </button>
              </div>

              {user.role !== 'driver' && hubView === 'share' && (
                <div className="grid lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-8 grid sm:grid-cols-2 gap-3.5">
                    {agentsList.map((a) => {
                      const num = String(a.phone || '').replace(/\D/g, '');
                      const fullNum = num.length === 10 ? `91${num}` : num;
                      return (
                        <div key={a.id} className="card-hover bg-[#101624] border border-slate-800 rounded-2xl p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-base text-white">{a.owner_name}</div>
                              <div className="text-xs text-slate-400">{a.city} • {a.corridor}</div>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${a.status === 'Return Empty' ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}`}>{a.status}</span>
                          </div>
                          <div className="flex justify-between text-xs bg-[#080c15] rounded-xl px-3 py-2">
                            <span><b>{a.available_kg} kg</b> free</span>
                            <span className="text-emerald-400 font-bold">₹{a.rate_per_km}/km</span>
                          </div>
                          <div className="flex gap-2">
                            <a href={`tel:${a.phone}`} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-white flex items-center justify-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Call</a>
                            <a href={`https://wa.me/${fullNum}`} target="_blank" rel="noreferrer" className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] text-[#06210f] flex items-center justify-center gap-1.5"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newAgent.owner_name.trim() || !newAgent.phone.trim()) return notify('Enter name and phone.');
                      await apiPost('/api/marketplace/agents', { ...newAgent, company_name: newAgent.company_name || newAgent.owner_name });
                      setNewAgent({ ...newAgent, owner_name: '', phone: '' });
                      await loadState();
                      notify('Truck listed!');
                    }}
                    className="lg:col-span-4 bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
                  >
                    <h3 className="font-bold text-base text-white">List Your Truck</h3>
                    <input value={newAgent.owner_name} onChange={(e) => setNewAgent({ ...newAgent, owner_name: e.target.value })} placeholder="Your Name *" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newAgent.phone} onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })} placeholder="Phone / WhatsApp *" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newAgent.corridor} onChange={(e) => setNewAgent({ ...newAgent, corridor: e.target.value })} placeholder="Route (Odisha → Vizag)" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input type="number" value={newAgent.available_kg} onChange={(e) => setNewAgent({ ...newAgent, available_kg: Number(e.target.value) })} placeholder="Free kg" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <button type="submit" className="w-full py-3 rounded-xl text-sm font-bold bg-amber-400 text-[#111]">Post Truck</button>
                  </form>
                </div>
              )}

              {user.role !== 'driver' && hubView === 'bulk' && (
                <div className="space-y-3">
                  {listings.map((l) => {
                    const num = String(l.phone || '').replace(/\D/g, '');
                    const fullNum = num.length === 10 ? `91${num}` : num;
                    return (
                      <div key={l.id} className="card-hover bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="font-bold text-base text-white">{l.title}</div>
                          <div className="text-sm text-slate-300">{l.origin_city} → <b>{l.dest_city}</b> • {l.weight_kg} kg • <span className="text-emerald-400 font-bold">₹{l.offered_inr}</span></div>
                        </div>
                        <div className="flex gap-2">
                          <a href={`tel:${l.phone}`} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-white">Call</a>
                          <a href={`https://wa.me/${fullNum}`} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] text-[#06210f]">Accept</a>
                          {user.role === 'admin' && l.status !== 'Converted' && (
                            <button onClick={async () => { await apiPost(`/api/marketplace/listings/${l.id}/convert`); await loadState(); notify('Added to Today’s Orders!'); }} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-500 text-[#06210f]">
                              + Add to Routes
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(hubView === 'sos' || user.role === 'driver') && (
                <div className="space-y-4">
                  <OfflineSosPanel
                    vehicleId={user.vehicleId || 'V-01'}
                    defaultLat={sosForm.breakdown_lat}
                    defaultLon={sosForm.breakdown_lon}
                    defaultNote={sosForm.location_note}
                    onNotify={notify}
                  />
                  <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-5 flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-xs font-bold text-red-200 mb-1">Where did the truck stop?</label>
                      <input value={sosForm.location_note} onChange={(e) => setSosForm({ ...sosForm, location_note: e.target.value })} className="w-full bg-[#080c15] border border-red-500/40 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    </div>
                    <div className="w-36">
                      <label className="block text-xs font-bold text-red-200 mb-1">Load (kg)</label>
                      <input type="number" value={sosForm.load_kg} onChange={(e) => setSosForm({ ...sosForm, load_kg: Number(e.target.value) })} className="w-full bg-[#080c15] border border-red-500/40 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    </div>
                    <button onClick={async () => { const res = await apiPost<{ matches: any[] }>('/api/marketplace/sos', sosForm); setSosMatches(res.matches || []); notify(`Found ${res.matches?.length || 0} nearby trucks!`); }} className="px-6 py-2.5 rounded-xl text-sm font-bold bg-red-500 text-white">Find Help Now</button>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sosMatches.map((m) => (
                      <div key={`${m.source}-${m.id}`} className={`card-hover bg-[#101624] border-2 rounded-2xl p-5 space-y-3 ${m.can_carry_full_load ? 'border-emerald-500/50' : 'border-slate-800'}`}>
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-amber-400">{m.distance_km} km away</span>
                          <span className={m.can_carry_full_load ? 'text-emerald-400' : 'text-slate-400'}>{m.can_carry_full_load ? 'Fits all' : 'Partial'}</span>
                        </div>
                        <div className="font-bold text-base text-white">{m.name}</div>
                        <div className="flex gap-2">
                          <a href={`tel:${m.phone}`} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-white text-center">Call</a>
                          <a href={m.whatsapp_url} target="_blank" rel="noreferrer" className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] text-[#06210f] text-center">SOS Chat</a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* OPS: TRIP SETTLEMENT, ROAD ALERTS & MECHANIC DIRECTORY */}
          {tab === 'ops' && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-3 gap-3">
                {user.role === 'admin' && (
                  <button onClick={() => setOpsView('settlement')} className={`card-hover p-4 rounded-2xl border text-left ${opsView === 'settlement' ? 'bg-emerald-500/15 border-emerald-400' : 'bg-[#101624] border-slate-800'}`}>
                    <Sparkles className="w-5 h-5 text-emerald-400 mb-1" />
                    <div className="font-bold text-sm text-white">Trip Settlement</div>
                    <div className="text-xs text-slate-400">Cash due, collected &amp; returns</div>
                  </button>
                )}
                <button onClick={() => setOpsView('alerts')} className={`card-hover p-4 rounded-2xl border text-left ${opsView === 'alerts' ? 'bg-amber-500/15 border-amber-400' : 'bg-[#101624] border-slate-800'}`}>
                  <AlertTriangle className="w-5 h-5 text-amber-400 mb-1" />
                  <div className="font-bold text-sm text-white">Road Alerts</div>
                  <div className="text-xs text-slate-400">Report blocks, confirm &amp; approve</div>
                </button>
                <button onClick={() => setOpsView('mechanics')} className={`card-hover p-4 rounded-2xl border text-left ${opsView === 'mechanics' ? 'bg-sky-500/15 border-sky-400' : 'bg-[#101624] border-slate-800'}`}>
                  <Wrench className="w-5 h-5 text-sky-400 mb-1" />
                  <div className="font-bold text-sm text-white">Repair Mechanics</div>
                  <div className="text-xs text-slate-400">Verified breakdown contacts</div>
                </button>
              </div>

              {user.role === 'admin' && opsView === 'settlement' && (
                <div className="grid lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await apiPost<any>('/api/ops/settlements', newSettle);
                      await loadState();
                      notify(`Saved! Shortage: ₹${res.shortage_inr}`);
                    }}
                    className="lg:col-span-4 bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
                  >
                    <h3 className="font-bold text-base text-white">Record Trip Settlement</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <select value={newSettle.vehicle_id} onChange={(e) => { const v = vehicles.find((x) => x.id === e.target.value); setNewSettle({ ...newSettle, vehicle_id: e.target.value, driver_name: v?.driver_name || newSettle.driver_name }); }} className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white">
                        {vehicles.map((v) => <option key={v.id} value={v.id}>{v.id}</option>)}
                      </select>
                      <input value={newSettle.driver_name} onChange={(e) => setNewSettle({ ...newSettle, driver_name: e.target.value })} placeholder="Driver" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[11px] text-slate-400">Delivered</label><input type="number" value={newSettle.delivered_count} onChange={(e) => setNewSettle({ ...newSettle, delivered_count: Number(e.target.value) })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white" /></div>
                      <div><label className="text-[11px] text-slate-400">Returned</label><input type="number" value={newSettle.returned_count} onChange={(e) => setNewSettle({ ...newSettle, returned_count: Number(e.target.value) })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white" /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[11px] text-slate-400">Cash Due (₹)</label><input type="number" value={newSettle.cash_due_inr} onChange={(e) => setNewSettle({ ...newSettle, cash_due_inr: Number(e.target.value) })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white" /></div>
                      <div><label className="text-[11px] text-slate-400">Collected (₹)</label><input type="number" value={newSettle.cash_collected_inr} onChange={(e) => setNewSettle({ ...newSettle, cash_collected_inr: Number(e.target.value) })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white" /></div>
                    </div>
                    <button type="submit" className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-500 text-[#06210f]">Save Settlement</button>
                  </form>

                  <div className="lg:col-span-8 bg-[#101624] border border-slate-800 rounded-2xl overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#080c15] text-slate-400"><tr><th className="p-3.5">Truck</th><th className="p-3.5">Delivered</th><th className="p-3.5">Returned</th><th className="p-3.5">Cash Due</th><th className="p-3.5">Collected</th><th className="p-3.5">Shortage</th></tr></thead>
                      <tbody>
                        {settlements.map((s) => (
                          <tr key={s.id} className="border-t border-slate-800/80">
                            <td className="p-3.5 font-bold text-white">{s.vehicle_id} • {s.driver_name}</td>
                            <td className="p-3.5">{s.delivered_count}</td>
                            <td className="p-3.5">{s.returned_count}</td>
                            <td className="p-3.5">₹{s.cash_due_inr}</td>
                            <td className="p-3.5 text-emerald-400 font-bold">₹{s.cash_collected_inr}</td>
                            <td className={`p-3.5 font-bold ${s.shortage_inr > 0 ? 'text-red-400' : 'text-emerald-400'}`}>₹{s.shortage_inr}</td>
                          </tr>
                        ))}
                        {!settlements.length && <tr><td colSpan={6} className="p-6 text-center text-slate-400">No settlements recorded yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(opsView === 'alerts' || (user.role !== 'admin' && opsView === 'settlement')) && (
                <div className="grid lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newAlert.title.trim()) return notify('Describe the road issue.');
                      await apiPost('/api/ops/alerts', { ...newAlert, reported_by: user.name });
                      setNewAlert({ ...newAlert, title: '' });
                      await loadState();
                      notify('Road alert reported!');
                    }}
                    className="lg:col-span-4 bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
                  >
                    <h3 className="font-bold text-base text-white">Report Road Issue</h3>
                    <input value={newAlert.title} onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })} placeholder="Issue (e.g. Traffic jam / Waterlogging)" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newAlert.area} onChange={(e) => setNewAlert({ ...newAlert, area: e.target.value })} placeholder="Area (e.g. NAD Junction)" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <select value={newAlert.severity} onChange={(e) => setNewAlert({ ...newAlert, severity: e.target.value })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white">
                      <option>High</option><option>Medium</option><option>Low</option>
                    </select>
                    <button type="submit" className="w-full py-3 rounded-xl text-sm font-bold bg-amber-400 text-[#111]">Post Alert</button>
                  </form>

                  <div className="lg:col-span-8 space-y-3">
                    {roadAlerts.map((a) => (
                      <div key={a.id} className="card-hover bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-white">{a.title}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${a.approved ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                              {a.approved ? 'Approved' : 'Pending'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">{a.area} • {a.severity} • Reported by {a.reported_by} • <b>{a.confirmations} confirm(s)</b></div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={async () => { await apiPost(`/api/ops/alerts/${a.id}/confirm`); loadState(); }} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white">Confirm</button>
                          {user.role === 'admin' && (
                            <button onClick={async () => { await apiPost(`/api/ops/alerts/${a.id}/approve`); loadState(); }} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-[#06210f]">
                              {a.approved ? 'Unapprove' : 'Approve'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {opsView === 'mechanics' && (
                <div className="grid lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-8 grid sm:grid-cols-2 gap-3.5">
                    {mechanics.map((m) => (
                      <div key={m.id} className="card-hover bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-2.5">
                        <div className="font-bold text-base text-white">{m.name}</div>
                        <div className="text-xs text-slate-400">{m.area} • {m.specialty}</div>
                        <div className="flex gap-2 pt-1">
                          <a href={`tel:${m.phone}`} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-white flex items-center justify-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Call</a>
                          <a href={`https://wa.me/91${String(m.phone).replace(/\D/g, '').slice(-10)}`} target="_blank" rel="noreferrer" className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] text-[#06210f] flex items-center justify-center gap-1.5"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</a>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newMech.name.trim() || !newMech.phone.trim()) return notify('Enter name and phone.');
                      await apiPost('/api/ops/mechanics', { ...newMech, consent_shared: true });
                      setNewMech({ ...newMech, name: '', phone: '' });
                      await loadState();
                      notify('Mechanic added!');
                    }}
                    className="lg:col-span-4 bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
                  >
                    <h3 className="font-bold text-base text-white">Add Mechanic</h3>
                    <input value={newMech.name} onChange={(e) => setNewMech({ ...newMech, name: e.target.value })} placeholder="Shop / Mechanic Name *" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newMech.area} onChange={(e) => setNewMech({ ...newMech, area: e.target.value })} placeholder="Area" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newMech.specialty} onChange={(e) => setNewMech({ ...newMech, specialty: e.target.value })} placeholder="Specialty (Tyre, Engine, EV)" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newMech.phone} onChange={(e) => setNewMech({ ...newMech, phone: e.target.value })} placeholder="Phone (with consent) *" className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <button type="submit" className="w-full py-3 rounded-xl text-sm font-bold bg-sky-500 text-[#06210f]">+ Add Mechanic</button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* QUICK RE-PLAN */}
          {tab === 'changes' && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { id: 'breakdown', label: 'Truck Broke Down', icon: <Wrench className="w-5 h-5" /> },
                  { id: 'depot_closure', label: 'Hub Closed', icon: <Warehouse className="w-5 h-5" /> },
                  { id: 'urgent_order', label: 'Urgent New Order', icon: <Zap className="w-5 h-5" /> },
                  { id: 'demand_surge', label: 'Extra Load (+%)', icon: <Truck className="w-5 h-5" /> },
                ].map((c) => (
                  <button key={c.id} onClick={() => setSimType(c.id as any)} className={`card-hover p-4 rounded-2xl border flex items-center gap-3 font-bold text-sm ${simType === c.id ? 'bg-amber-500/15 border-amber-400 text-white' : 'bg-[#101624] border-slate-800 text-slate-400'}`}>
                    <span className="text-amber-400">{c.icon}</span>{c.label}
                  </button>
                ))}
              </div>
              <div className="bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center gap-4">
                {simType === 'breakdown' && (
                  <select value={simTarget} onChange={(e) => setSimTarget(e.target.value)} className="bg-[#080c15] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white">
                    {vehicles.map((v) => <option key={v.id} value={v.id}>{v.id} — {v.driver_name}</option>)}
                  </select>
                )}
                {simType === 'depot_closure' && (
                  <select value={simTarget} onChange={(e) => setSimTarget(e.target.value)} className="bg-[#080c15] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white">
                    {depots.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                )}
                {simType === 'demand_surge' && (
                  <input type="number" value={surgePct} onChange={(e) => setSurgePct(Number(e.target.value))} className="w-28 bg-[#080c15] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white" />
                )}
                <button onClick={handleSimulate} disabled={loading} className="px-6 py-2.5 rounded-xl text-sm font-bold bg-amber-400 text-[#111]">{loading ? 'Updating...' : 'Update Routes Now'}</button>
                {simResult && <button onClick={() => setSimResult(null)} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-200">Back to Original</button>}
              </div>
              {simResult && (
                <div className="grid sm:grid-cols-3 gap-4">
                  <BigTile icon={<MapPin className="w-6 h-6 text-sky-400" />} label="New Distance" value={`${simResult.optimized.metrics.total_distance_km} km`} hint={latest ? `Was ${latest.optimized.metrics.total_distance_km} km` : ''} />
                  <BigTile icon={<Sparkles className="w-6 h-6 text-amber-400" />} label="New Cost" value={`₹${Math.round(simResult.optimized.metrics.total_cost_inr)}`} hint={latest ? `Was ₹${Math.round(latest.optimized.metrics.total_cost_inr)}` : ''} />
                  <BigTile icon={simResult.optimized.validation.passed ? <CheckCircle2 className="w-6 h-6 text-emerald-400" /> : <XCircle className="w-6 h-6 text-red-400" />} label="Pending Orders" value={`${simResult.optimized.metrics.unassigned_count}`} hint="Re-planned cleanly" />
                </div>
              )}
            </div>
          )}

          {/* COST & SAVINGS */}
          {tab === 'savings' && (
            <div className="space-y-5">
              <form onSubmit={async (e) => { e.preventDefault(); await apiPost('/api/config', config); notify('Saved!'); }} className="bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-end gap-4">
                <div><label className="block text-xs text-slate-400 mb-1">Fuel Price (₹/L)</label><input type="number" value={config.fuel_price_per_l} onChange={(e) => setConfig({ ...config, fuel_price_per_l: Number(e.target.value) })} className="w-32 bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white" /></div>
                <div><label className="block text-xs text-slate-400 mb-1">Work Days / Mo</label><input type="number" value={config.operating_days_per_month} onChange={(e) => setConfig({ ...config, operating_days_per_month: Number(e.target.value) })} className="w-32 bg-[#080c15] border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white" /></div>
                <button type="submit" className="px-5 py-2 rounded-xl text-sm font-bold bg-emerald-500 text-[#06210f]">Save</button>
                <button type="button" onClick={() => window.print()} className="ml-auto px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white flex items-center gap-1.5"><Printer className="w-4 h-4" /> Print</button>
              </form>
              {activePlan && (
                <div className="bg-[#101624] border border-slate-800 rounded-3xl p-6">
                  <h3 className="font-bold text-base text-white mb-4">How Full Each Truck Is (%)</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activePlan.optimized.routes.map((r) => ({ truck: r.vehicle_id, Weight: r.weight_util_pct, Space: r.volume_util_pct }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="truck" stroke="#94a3b8" />
                        <YAxis domain={[0, 100]} stroke="#94a3b8" />
                        <RechartsTooltip contentStyle={{ backgroundColor: '#080c15', borderColor: '#334155', borderRadius: '12px' }} />
                        <Legend />
                        <Bar dataKey="Weight" fill="#10b981" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="Space" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ORDERS & FLEET */}
          {tab === 'setup' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-[#101624] border border-slate-800 p-1">
                  {(['orders', 'trucks', 'hubs'] as const).map((v) => (
                    <button key={v} onClick={() => setDataView(v)} className={`px-4 py-2 rounded-lg text-xs font-bold capitalize ${dataView === v ? 'bg-emerald-500 text-[#06210f]' : 'text-slate-400'}`}>{v}</button>
                  ))}
                </div>
                {dataView === 'orders' && (
                  <label className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-4 h-4" /> Upload Excel / CSV
                    <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleUploadOrders} />
                  </label>
                )}
              </div>
              {csvReport && dataView === 'orders' && <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2 text-xs text-emerald-200">Added {csvReport.imported} orders.</div>}
              {dataView === 'orders' && (
                <form onSubmit={handleAddOrder} className="bg-[#101624] border border-slate-800 rounded-2xl p-4 grid sm:grid-cols-5 gap-2.5">
                  <input value={newShip.customer_name} onChange={(e) => setNewShip({ ...newShip, customer_name: e.target.value })} placeholder="Shop Name" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                  <input value={newShip.area} onChange={(e) => setNewShip({ ...newShip, area: e.target.value })} placeholder="Area" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                  <input type="number" value={newShip.weight_kg} onChange={(e) => setNewShip({ ...newShip, weight_kg: Number(e.target.value) })} placeholder="Weight kg" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                  <select value={newShip.priority} onChange={(e) => setNewShip({ ...newShip, priority: e.target.value })} className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"><option>High</option><option>Critical</option><option>Normal</option><option>Low</option></select>
                  <button type="submit" className="rounded-xl text-xs font-bold bg-emerald-500 text-[#06210f] py-2">+ Add</button>
                </form>
              )}
              <div className="bg-[#101624] border border-slate-800 rounded-2xl overflow-x-auto">
                {dataView === 'orders' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#080c15] text-slate-400"><tr><th className="p-3.5">Shop</th><th className="p-3.5">Area</th><th className="p-3.5">Weight</th><th className="p-3.5">Priority</th><th className="p-3.5">Lock</th><th className="p-3.5"></th></tr></thead>
                    <tbody>{shipments.map((s) => (<tr key={s.id} className="border-t border-slate-800/80"><td className="p-3.5 font-semibold text-white">{s.customer_name}</td><td className="p-3.5">{s.area}</td><td className="p-3.5">{s.weight_kg} kg</td><td className="p-3.5">{s.priority}</td><td className="p-3.5"><button onClick={async () => { await apiPost(`/api/shipments/${s.id}/lock`); loadState(); }} className={`px-2.5 py-1 rounded-full font-bold ${s.locked ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'}`}>{s.locked ? 'Locked' : 'Free'}</button></td><td className="p-3.5 text-right"><button onClick={async () => { await apiDelete(`/api/shipments/${s.id}`); loadState(); }} className="text-red-400 hover:underline">Remove</button></td></tr>))}</tbody>
                  </table>
                )}
                {dataView === 'trucks' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#080c15] text-slate-400"><tr><th className="p-3.5">Truck</th><th className="p-3.5">Driver</th><th className="p-3.5">Capacity</th><th className="p-3.5">Status</th></tr></thead>
                    <tbody>{vehicles.map((v) => (<tr key={v.id} className="border-t border-slate-800/80"><td className="p-3.5 font-bold text-white">{v.id} • {v.category}</td><td className="p-3.5">{v.driver_name}</td><td className="p-3.5">{v.weight_capacity_kg} kg</td><td className="p-3.5"><button onClick={async () => { await apiPost('/api/vehicles', { ...v, available: !v.available }); loadState(); }} className={`px-3 py-1 rounded-full font-bold ${v.available ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>{v.available ? 'Ready' : 'Off Duty'}</button></td></tr>))}</tbody>
                  </table>
                )}
                {dataView === 'hubs' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#080c15] text-slate-400"><tr><th className="p-3.5">Hub</th><th className="p-3.5">Area</th><th className="p-3.5">Stock</th><th className="p-3.5">Status</th></tr></thead>
                    <tbody>{depots.map((d) => (<tr key={d.id} className="border-t border-slate-800/80"><td className="p-3.5 font-bold text-white">{d.name}</td><td className="p-3.5">{d.area}</td><td className="p-3.5 font-mono">{(d.stock_kg ?? 25000).toLocaleString()} kg</td><td className="p-3.5"><button onClick={async () => { await apiPost('/api/depots', { ...d, active: !d.active }); loadState(); }} className={`px-3 py-1 rounded-full font-bold ${d.active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>{d.active ? 'Open' : 'Closed'}</button></td></tr>))}</tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* BATCH FILES */}
          {tab === 'files' && (
            <div className="space-y-4">
              <div className="bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="font-bold text-base text-white">Batch Route Solver</h2><p className="text-xs text-slate-400">Run `.vrp` / `.yaml` files and download ZIP report.</p></div>
                <div className="flex gap-2">
                  <button onClick={async () => { setBenchLoading(true); const res = await apiPost<{ results: BenchmarkResult[] }>('/api/benchmark/samples'); setBenchResults(res.results || []); setBenchLoading(false); }} disabled={benchLoading} className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-[#06210f]">{benchLoading ? 'Running...' : 'Run Sample Files'}</button>
                  <label className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white cursor-pointer">Upload Files<input type="file" multiple accept=".vrp,.yaml,.yml,.txt" className="hidden" onChange={async (e) => { const files = e.target.files; if (!files?.length) return; const fd = new FormData(); Array.from(files).forEach((f) => fd.append('files', f)); setBenchLoading(true); const res = await apiUpload<{ results: BenchmarkResult[] }>('/api/benchmark/upload', fd); setBenchResults(res.results || []); setBenchLoading(false); }} /></label>
                  {benchResults.length > 0 && <button onClick={async () => { const blob = await apiDownloadZip(benchResults); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'solved_routes.zip'; a.click(); }} className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-[#06210f]">Download ZIP</button>}
                </div>
              </div>
              {benchResults.length > 0 && (
                <div className="bg-[#101624] border border-slate-800 rounded-2xl overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#080c15] text-slate-400"><tr><th className="p-3.5">File</th><th className="p-3.5">Status</th><th className="p-3.5">Old Dist</th><th className="p-3.5">Smart Dist</th><th className="p-3.5">Saved</th><th className="p-3.5">Trucks</th></tr></thead>
                    <tbody>{benchResults.map((r) => (<tr key={r.instance_id} className="border-t border-slate-800/80"><td className="p-3.5 font-bold text-white">{r.instance_id}</td><td className="p-3.5 text-emerald-400">{r.status}</td><td className="p-3.5">{r.baseline_distance ?? '—'}</td><td className="p-3.5 font-bold">{r.total_distance ?? '—'}</td><td className="p-3.5 text-emerald-400">{r.improvement_pct ?? 0}%</td><td className="p-3.5">{r.vehicles_used ?? '—'}</td></tr>))}</tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* UNIQUE SPOTLIGHT COMMAND PALETTE OVERLAY (Opens via Menu button or Ctrl+K) */}
      {navOpen && (
        <div
          className="fixed inset-0 z-[9995] bg-black/65 backdrop-blur-md flex items-center justify-center p-4 animate-view"
          onClick={() => setNavOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-3xl bg-[#0c1426]/95 border border-slate-700/80 shadow-[0_32px_90px_rgba(0,0,0,0.85)] p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src="/fleetmind-logo.png" alt="" className="w-7 h-7 rounded-full object-cover" />
                <span className="font-extrabold text-sm text-white tracking-wide">Jump to</span>
              </div>
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300"
              >
                ESC
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {navItems.map((n) => {
                const active = tab === n.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setTab(n.id);
                      setNavOpen(false);
                    }}
                    className={`card-3d p-4 rounded-2xl border flex flex-col items-center justify-center gap-2 transition ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                        : 'bg-[#080e1c] border-slate-800 hover:border-amber-400/50 text-slate-200 hover:text-white'
                    }`}
                  >
                    <div className={active ? 'text-emerald-300' : 'text-amber-400'}>{n.icon}</div>
                    <span className="text-xs font-extrabold">{n.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Top-to-Bottom FLEETMIND Truck Drop Animation triggered after every action / input */}
      {dropTruckKey > 0 && (
        <div
          key={dropTruckKey}
          aria-hidden="true"
          className="pointer-events-none fixed right-2 sm:right-4 top-0 z-[9990] fm-drop-truck"
        >
          <div className="rotate-90 origin-center">
            <FleetTruckSvg color="emerald" label="FLEETMIND" direction="right" showBeam={false} className="w-20 h-auto drop-shadow-[0_0_16px_rgba(16,185,129,0.75)]" />
          </div>
        </div>
      )}

      {toast && (
        <div className="fm-toast-pop fixed top-16 right-5 z-50 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 text-[#041d11] font-extrabold text-sm shadow-[0_12px_36px_rgba(16,185,129,0.45)] flex items-center gap-2 border border-emerald-200/60">
          <Sparkles className="w-4 h-4 shrink-0" /> {toast}
        </div>
      )}
    </div>
  );
}

function BigTile({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="card-3d relative overflow-hidden bg-gradient-to-b from-[#131c30] to-[#0d1424] border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 space-y-2">
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-emerald-400/45 to-transparent" />
      <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-400">{label}</span>{icon}</div>
      <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-white">{value}</div>
      <div className="text-xs text-slate-400">{hint}</div>
    </div>
  );
}
