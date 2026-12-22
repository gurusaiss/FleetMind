import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
  Upload,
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
import { RouteMap } from './components/RouteMap';
import type {
  BenchmarkResult,
  CostConfig,
  Depot,
  OptimizationResult,
  Shipment,
  Vehicle,
} from './types';

type Tab = 'home' | 'map' | 'changes' | 'drivers' | 'nearby' | 'savings' | 'setup' | 'files';

export default function App() {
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
  const [preferOsrm, setPreferOsrm] = useState(true);
  const [loading, setLoading] = useState(false);
  const [mapMode, setMapMode] = useState<'optimized' | 'baseline'>('optimized');
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [toast, setToast] = useState<string>('');
  const [backendError, setBackendError] = useState<string>('');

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

  // Files / Benchmarks
  const [benchResults, setBenchResults] = useState<BenchmarkResult[]>([]);
  const [benchLoading, setBenchLoading] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadState = async () => {
    try {
      const data = await apiGet<any>('/api/state');
      setDepots(data.depots || []);
      setVehicles(data.vehicles || []);
      setShipments(data.shipments || []);
      if (data.cost_config) setConfig(data.cost_config);
      if (data.latest_run) setLatest(data.latest_run);
      const mp = await apiGet<any>('/api/marketplace');
      setAgentsList(mp.agents || []);
      setListings(mp.listings || []);
      setBackendError('');
    } catch {
      setBackendError('Server is offline. Please start FleetMind backend to load live routes.');
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const handlePlanRoutes = async () => {
    setLoading(true);
    try {
      const res = await apiPost<OptimizationResult>('/api/optimize', {
        objective_mode: 'min_cost',
        time_limit_s: config.solver_time_limit_s || 5,
        prefer_osrm: preferOsrm,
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
        prefer_osrm: preferOsrm,
        time_limit_s: 5,
      });
      setSimResult(res);
      notify('New backup plan is ready!');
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
    if (!newShip.customer_name.trim()) return notify('Please enter shop name.');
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

  const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'map', label: 'Routes Map', icon: <MapPin className="w-5 h-5" /> },
    { id: 'drivers', label: 'Driver Sheets', icon: <MessageCircle className="w-5 h-5" /> },
    { id: 'nearby', label: 'Nearby Trucks', icon: <Truck className="w-5 h-5" /> },
    { id: 'changes', label: 'Quick Re-Plan', icon: <Zap className="w-5 h-5" /> },
    { id: 'savings', label: 'Cost & Savings', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'setup', label: 'Orders & Fleet', icon: <Warehouse className="w-5 h-5" /> },
    { id: 'files', label: 'Batch Files', icon: <FileSpreadsheet className="w-5 h-5" /> },
  ];

  const chartData = activePlan
    ? [
        { name: 'Distance (km)', 'Old Plan': activePlan.baseline.metrics.total_distance_km, 'Smart Plan': activePlan.optimized.metrics.total_distance_km },
        { name: 'Trucks Used', 'Old Plan': activePlan.baseline.metrics.vehicles_deployed, 'Smart Plan': activePlan.optimized.metrics.vehicles_deployed },
        { name: 'Truck Fullness %', 'Old Plan': activePlan.baseline.metrics.weight_utilization_pct, 'Smart Plan': activePlan.optimized.metrics.weight_utilization_pct },
      ]
    : [];

  return (
    <div className="min-h-screen flex bg-[#0b0f19] text-slate-50">
      {/* Clean Minimal Left Sidebar */}
      <aside className="w-60 shrink-0 bg-[#101624] border-r border-slate-800/80 hidden md:flex flex-col">
        <div className="px-5 py-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-[#071318] font-black text-lg shadow-lg">
            FM
          </div>
          <div>
            <div className="font-extrabold text-base tracking-tight text-white">FleetMind</div>
            <div className="text-xs text-emerald-400 font-medium">Delivery Planner</div>
          </div>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((n) => (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition ${
                tab === n.id
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-white border border-transparent'
              }`}
            >
              {n.icon}
              <span>{n.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/80">
          <button
            onClick={async () => {
              await apiPost('/api/demo/reset');
              await loadState();
              setSimResult(null);
              notify('Sample Vizag orders reloaded');
            }}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset Sample Data
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Action Bar */}
        <header className="sticky top-0 z-20 bg-[#0b0f19]/95 backdrop-blur border-b border-slate-800/80 px-5 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-bold text-lg text-white">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            {activePlan && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  activePlan.optimized.validation.passed
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-red-500/15 text-red-300'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                {activePlan.optimized.validation.passed ? 'All Limits Safe' : 'Check Needed'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {latest && (
              <button
                onClick={handleExportCsv}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Excel
              </button>
            )}
            <button
              onClick={handlePlanRoutes}
              disabled={loading}
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-[#071318] flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Play className="w-4 h-4 fill-current" />
              {loading ? 'Planning...' : 'Plan Today’s Routes'}
            </button>
          </div>
        </header>

        {/* Mobile Bottom-style Scroll Nav */}
        <div className="md:hidden flex overflow-x-auto gap-2 px-4 py-2.5 border-b border-slate-800 bg-[#101624]">
          {navItems.map((n) => (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 ${
                tab === n.id ? 'bg-emerald-500 text-[#071318]' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {n.icon} {n.label}
            </button>
          ))}
        </div>

        <main className="flex-1 px-5 sm:px-7 py-6 space-y-6 overflow-y-auto">
          {backendError && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-sm text-red-200 flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0" /> {backendError}
            </div>
          )}

          {/* 1. HOME — CLEAN VISUAL SUMMARY */}
          {tab === 'home' && (
            <div className="space-y-6">
              {/* Hero Strip */}
              <div className="rounded-3xl p-6 sm:p-7 bg-gradient-to-r from-[#132a27] via-[#10202e] to-[#111827] border border-emerald-500/20 flex flex-wrap items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Today’s Dispatch</div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                    {activePlan
                      ? `${activePlan.optimized.metrics.served_count} of ${shipments.length} shops ready with ${activePlan.optimized.metrics.vehicles_deployed} trucks`
                      : `${shipments.length} orders waiting across ${depots.filter((d) => d.active).length} hubs`}
                  </h2>
                  <p className="text-sm text-slate-300">
                    {activePlan
                      ? 'Every truck stays within its weight limit and finishes on time.'
                      : 'Tap “Plan Today’s Routes” to automatically assign trucks and send routes on WhatsApp.'}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setTab('map')} className="px-5 py-3 rounded-2xl text-sm font-bold bg-white/10 hover:bg-white/15 text-white flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-400" /> View Map
                  </button>
                  <button onClick={() => setTab('drivers')} className="px-5 py-3 rounded-2xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-[#071318] flex items-center gap-2">
                    <MessageCircle className="w-4 h-4" /> Send to Drivers
                  </button>
                </div>
              </div>

              {/* 4 Big Simple Numbers */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <BigTile icon={<Truck className="w-6 h-6 text-emerald-400" />} label="Trucks Needed" value={activePlan ? `${activePlan.optimized.metrics.vehicles_deployed}` : `${vehicles.filter((v) => v.available).length}`} hint={activePlan ? `Down from ${activePlan.baseline.metrics.vehicles_deployed} trucks` : 'Ready now'} />
                <BigTile icon={<MapPin className="w-6 h-6 text-sky-400" />} label="Total Distance" value={activePlan ? `${activePlan.optimized.metrics.total_distance_km} km` : '—'} hint={activePlan ? `${activePlan.comparison.pct_dist_saved}% shorter trip` : 'Tap Plan Routes'} />
                <BigTile icon={<Sparkles className="w-6 h-6 text-amber-400" />} label="Cost Per Shop" value={activePlan ? `₹${Math.round(activePlan.optimized.metrics.cost_per_delivery_inr)}` : '—'} hint={activePlan ? `Old plan: ₹${Math.round(activePlan.baseline.metrics.cost_per_delivery_inr)}` : 'Fuel + truck cost'} />
                <BigTile icon={<CheckCircle2 className="w-6 h-6 text-teal-400" />} label="Truck Fullness" value={activePlan ? `${activePlan.optimized.metrics.weight_utilization_pct}%` : '—'} hint={activePlan ? `Old plan: ${activePlan.baseline.metrics.weight_utilization_pct}%` : 'Less empty space'} />
              </div>

              {activePlan && (
                <div className="grid lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-3xl p-6">
                    <h3 className="font-bold text-base text-white mb-4">Old Plan vs. Smart Plan</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                          <YAxis stroke="#94a3b8" fontSize={12} />
                          <RechartsTooltip contentStyle={{ backgroundColor: '#0b0f19', borderColor: '#334155', borderRadius: '12px' }} />
                          <Legend />
                          <Bar dataKey="Old Plan" fill="#64748b" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="Smart Plan" fill="#10b981" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Simple Quick-Ask Helper */}
                  <div className="lg:col-span-5 bg-[#111827] border border-slate-800 rounded-3xl p-6 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-bold text-base text-white">Quick Help</h3>
                      <p className="text-xs text-slate-400 mt-1">Tap a question to see the exact answer for today’s plan.</p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {[
                          { label: 'How much saved?', q: 'How much money did optimization save?' },
                          { label: 'Least full truck?', q: 'Which vehicle is most underutilized?' },
                          { label: 'Busiest hub?', q: 'Which depot has the highest workload?' },
                        ].map((item) => (
                          <button
                            key={item.label}
                            onClick={() => handleAsk(item.q)}
                            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-300 text-slate-200 transition"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                      {copilotLog[0] && (
                        <div className="mt-4 bg-[#0b0f19] border border-slate-800 rounded-2xl p-4 text-sm text-slate-200 leading-relaxed">
                          {copilotLog[0].a}
                        </div>
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAsk(copilotQ);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={copilotQ}
                        onChange={(e) => setCopilotQ(e.target.value)}
                        placeholder="Ask about any shop or truck..."
                        className="flex-1 bg-[#0b0f19] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                      />
                      <button type="submit" className="px-4 rounded-xl text-sm font-bold bg-emerald-500 text-[#071318]">
                        Ask
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. ROUTES MAP — FULL FOCUS VISUAL */}
          {tab === 'map' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-[#101624] border border-slate-800 p-1">
                  <button
                    onClick={() => { setMapMode('optimized'); setSelectedVehicle(null); }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold ${mapMode === 'optimized' ? 'bg-emerald-500 text-[#071318]' : 'text-slate-400'}`}
                  >
                    Smart Plan
                  </button>
                  <button
                    onClick={() => { setMapMode('baseline'); setSelectedVehicle(null); }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold ${mapMode === 'baseline' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
                  >
                    Old Plan
                  </button>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto">
                  <button onClick={() => setSelectedVehicle(null)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${!selectedVehicle ? 'bg-white text-slate-900' : 'bg-slate-800 text-slate-300'}`}>
                    All Trucks
                  </button>
                  {shownRoutes.map((rt) => (
                    <button
                      key={rt.vehicle_id}
                      onClick={() => setSelectedVehicle(rt.vehicle_id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${selectedVehicle === rt.vehicle_id ? 'bg-emerald-500 text-[#071318]' : 'bg-slate-800 text-slate-200'}`}
                    >
                      {rt.vehicle_id} • {rt.stops.length} stops
                    </button>
                  ))}
                </div>
              </div>

              <RouteMap
                depots={depots}
                shipments={shipments}
                routes={shownRoutes}
                selectedVehicleId={selectedVehicle}
                unassignedIds={activePlan?.optimized.unassigned_ids || []}
                onSelectVehicle={setSelectedVehicle}
              />
            </div>
          )}

          {/* 3. DRIVER SHEETS — MOBILE PHONE CARD LAYOUT */}
          {tab === 'drivers' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-300">Send simple route cards straight to each driver’s WhatsApp with Google Maps links.</p>
                <div className="inline-flex rounded-xl bg-[#101624] border border-slate-800 p-1">
                  <button onClick={() => setSheetLang('te')} className={`px-4 py-2 rounded-lg text-xs font-bold ${sheetLang === 'te' ? 'bg-emerald-500 text-[#071318]' : 'text-slate-400'}`}>
                    తెలుగు (Telugu)
                  </button>
                  <button onClick={() => setSheetLang('en')} className={`px-4 py-2 rounded-lg text-xs font-bold ${sheetLang === 'en' ? 'bg-emerald-500 text-[#071318]' : 'text-slate-400'}`}>
                    English
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {(activePlan?.driver_sheets || []).map((sh) => (
                  <div key={sh.vehicle_id} className="rounded-[28px] bg-[#101624] border-2 border-slate-800 p-4 flex flex-col justify-between space-y-3 shadow-xl">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-base text-white">{sh.driver_name}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300">{sh.vehicle_id}</span>
                      </div>
                      <div className="text-xs text-slate-400">{sh.stops_count} stops • {sh.distance_km} km • {sh.depot_name}</div>
                      <pre className="bg-[#0b0f19] border border-slate-800 rounded-2xl p-3 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                        {sheetLang === 'te' ? sh.telugu_sheet : sh.english_sheet}
                      </pre>
                    </div>
                    <a
                      href={sh.whatsapp_url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-3 rounded-2xl text-sm font-bold bg-[#25D366] hover:brightness-105 text-[#06210f] flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4 fill-current" /> Send on WhatsApp
                    </a>
                  </div>
                ))}
                {!activePlan?.driver_sheets?.length && (
                  <div className="col-span-full bg-[#101624] border border-slate-800 rounded-3xl p-10 text-center text-sm text-slate-400">
                    Tap <b>Plan Today’s Routes</b> above to create driver route cards.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. NEARBY TRUCKS (RETURN-LOAD SHARE, BULK ORDERS, BREAKDOWN SOS) */}
          {tab === 'nearby' && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-3 gap-3">
                <button onClick={() => setHubView('share')} className={`p-4 rounded-2xl border text-left transition ${hubView === 'share' ? 'bg-amber-500/15 border-amber-400 text-white' : 'bg-[#101624] border-slate-800 text-slate-400'}`}>
                  <Truck className="w-6 h-6 text-amber-400 mb-1.5" />
                  <div className="font-bold text-sm text-white">Empty Return Trucks</div>
                  <div className="text-xs mt-0.5">Share loads (e.g. Odisha → Vizag)</div>
                </button>
                <button onClick={() => setHubView('bulk')} className={`p-4 rounded-2xl border text-left transition ${hubView === 'bulk' ? 'bg-sky-500/15 border-sky-400 text-white' : 'bg-[#101624] border-slate-800 text-slate-400'}`}>
                  <Warehouse className="w-6 h-6 text-sky-400 mb-1.5" />
                  <div className="font-bold text-sm text-white">Hotel &amp; Marriage Loads</div>
                  <div className="text-xs mt-0.5">Post or accept bulk deliveries</div>
                </button>
                <button onClick={() => setHubView('sos')} className={`p-4 rounded-2xl border text-left transition ${hubView === 'sos' ? 'bg-red-500/15 border-red-400 text-white' : 'bg-[#101624] border-slate-800 text-slate-400'}`}>
                  <Wrench className="w-6 h-6 text-red-400 mb-1.5" />
                  <div className="font-bold text-sm text-white">Breakdown Help (SOS)</div>
                  <div className="text-xs mt-0.5">Find nearest truck to move cargo</div>
                </button>
              </div>

              {hubView === 'share' && (
                <div className="grid lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-8 grid sm:grid-cols-2 gap-3.5">
                    {agentsList.map((a) => {
                      const num = String(a.phone || '').replace(/\D/g, '');
                      const fullNum = num.length === 10 ? `91${num}` : num;
                      return (
                        <div key={a.id} className="bg-[#101624] border border-slate-800 rounded-2xl p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-base text-white">{a.owner_name}</div>
                              <div className="text-xs text-slate-400">{a.city} • {a.corridor}</div>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${a.status === 'Return Empty' ? 'bg-amber-500/15 text-amber-300' : a.status === 'Idle' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-sky-500/15 text-sky-300'}`}>
                              {a.status}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs bg-[#0b0f19] rounded-xl px-3 py-2">
                            <span><b>{a.available_kg} kg</b> free ({a.vehicle_category})</span>
                            <span className="text-emerald-400 font-bold">₹{a.rate_per_km}/km</span>
                          </div>
                          <div className="flex gap-2">
                            <a href={`tel:${a.phone}`} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center gap-1.5">
                              <Phone className="w-3.5 h-3.5" /> Call
                            </a>
                            <a href={`https://wa.me/${fullNum}?text=${encodeURIComponent(`Hi ${a.owner_name}, I have a load for your ${a.corridor} truck (${a.available_kg}kg free).`)}`} target="_blank" rel="noreferrer" className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] text-[#06210f] flex items-center justify-center gap-1.5">
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </a>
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
                      setNewAgent({ ...newAgent, company_name: '', owner_name: '', phone: '' });
                      await loadState();
                      notify('Your truck is now listed!');
                    }}
                    className="lg:col-span-4 bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
                  >
                    <h3 className="font-bold text-base text-white">List Your Truck</h3>
                    <input value={newAgent.owner_name} onChange={(e) => setNewAgent({ ...newAgent, owner_name: e.target.value })} placeholder="Your Name *" className="w-full bg-[#0b0f19] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newAgent.phone} onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })} placeholder="Phone / WhatsApp *" className="w-full bg-[#0b0f19] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newAgent.corridor} onChange={(e) => setNewAgent({ ...newAgent, corridor: e.target.value })} placeholder="Route (e.g. Odisha → Vizag)" className="w-full bg-[#0b0f19] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" value={newAgent.available_kg} onChange={(e) => setNewAgent({ ...newAgent, available_kg: Number(e.target.value) })} placeholder="Free kg" className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white" />
                      <select value={newAgent.status} onChange={(e) => setNewAgent({ ...newAgent, status: e.target.value })} className="bg-[#0b0f19] border border-slate-700 rounded-xl px-2 py-2.5 text-sm text-white">
                        <option>Return Empty</option>
                        <option>Idle</option>
                        <option>On Route</option>
                      </select>
                    </div>
                    <button type="submit" className="w-full py-3 rounded-xl text-sm font-bold bg-amber-400 hover:bg-amber-300 text-[#111]">Post Free Truck</button>
                  </form>
                </div>
              )}

              {hubView === 'bulk' && (
                <div className="grid lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-8 space-y-3">
                    {listings.map((l) => {
                      const num = String(l.phone || '').replace(/\D/g, '');
                      const fullNum = num.length === 10 ? `91${num}` : num;
                      return (
                        <div key={l.id} className="bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="font-bold text-base text-white">{l.title}</div>
                            <div className="text-sm text-slate-300">{l.origin_city} → <b>{l.dest_city}</b> • <b>{l.weight_kg} kg</b></div>
                            <div className="text-xs text-emerald-400 font-bold">Budget: ₹{l.offered_inr}</div>
                          </div>
                          <div className="flex gap-2">
                            <a href={`tel:${l.phone}`} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-white flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5" /> Call
                            </a>
                            <a href={`https://wa.me/${fullNum}?text=${encodeURIComponent(`Hi, I can take your load "${l.title}" (${l.weight_kg}kg, ${l.origin_city} → ${l.dest_city}).`)}`} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] text-[#06210f] flex items-center gap-1.5">
                              <MessageCircle className="w-3.5 h-3.5" /> Accept
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newListing.title.trim() || !newListing.phone.trim()) return notify('Enter load name and phone.');
                      await apiPost('/api/marketplace/listings', newListing);
                      setNewListing({ ...newListing, title: '', requester_name: '', phone: '' });
                      await loadState();
                      notify('Load request posted!');
                    }}
                    className="lg:col-span-4 bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
                  >
                    <h3 className="font-bold text-base text-white">Need a Truck?</h3>
                    <input value={newListing.title} onChange={(e) => setNewListing({ ...newListing, title: e.target.value })} placeholder="What are you moving? *" className="w-full bg-[#0b0f19] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <input value={newListing.phone} onChange={(e) => setNewListing({ ...newListing, phone: e.target.value })} placeholder="Your Phone *" className="w-full bg-[#0b0f19] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={newListing.origin_city} onChange={(e) => setNewListing({ ...newListing, origin_city: e.target.value })} placeholder="Pickup" className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white" />
                      <input value={newListing.dest_city} onChange={(e) => setNewListing({ ...newListing, dest_city: e.target.value })} placeholder="Drop" className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" value={newListing.weight_kg} onChange={(e) => setNewListing({ ...newListing, weight_kg: Number(e.target.value) })} placeholder="Weight kg" className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white" />
                      <input type="number" value={newListing.offered_inr} onChange={(e) => setNewListing({ ...newListing, offered_inr: Number(e.target.value) })} placeholder="Budget ₹" className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white" />
                    </div>
                    <button type="submit" className="w-full py-3 rounded-xl text-sm font-bold bg-sky-500 hover:bg-sky-400 text-[#071318]">Find Truck</button>
                  </form>
                </div>
              )}

              {hubView === 'sos' && (
                <div className="space-y-4">
                  <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-5 flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-xs font-bold text-red-200 mb-1">Where did the truck stop?</label>
                      <input value={sosForm.location_note} onChange={(e) => setSosForm({ ...sosForm, location_note: e.target.value })} className="w-full bg-[#0b0f19] border border-red-500/40 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    </div>
                    <div className="w-36">
                      <label className="block text-xs font-bold text-red-200 mb-1">Load to move (kg)</label>
                      <input type="number" value={sosForm.load_kg} onChange={(e) => setSosForm({ ...sosForm, load_kg: Number(e.target.value) })} className="w-full bg-[#0b0f19] border border-red-500/40 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                    </div>
                    <button
                      onClick={async () => {
                        const res = await apiPost<{ matches: any[] }>('/api/marketplace/sos', sosForm);
                        setSosMatches(res.matches || []);
                        notify(`Found ${res.matches?.length || 0} nearby trucks!`);
                      }}
                      className="px-6 py-2.5 rounded-xl text-sm font-bold bg-red-500 hover:bg-red-400 text-white"
                    >
                      Find Help Now
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sosMatches.map((m) => (
                      <div key={`${m.source}-${m.id}`} className={`bg-[#101624] border-2 rounded-2xl p-5 space-y-3 ${m.can_carry_full_load ? 'border-emerald-500/50' : 'border-slate-800'}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-400">{m.distance_km} km away</span>
                          {m.can_carry_full_load ? (
                            <span className="text-xs font-bold text-emerald-400">Fits all cargo</span>
                          ) : (
                            <span className="text-xs font-bold text-slate-400">Partial space</span>
                          )}
                        </div>
                        <div className="font-bold text-base text-white">{m.name}</div>
                        <div className="text-xs text-slate-400">{m.category} • {m.capacity_kg} kg • {m.location}</div>
                        <div className="flex gap-2">
                          <a href={`tel:${m.phone}`} className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-white flex items-center justify-center gap-1.5">
                            <Phone className="w-3.5 h-3.5" /> Call
                          </a>
                          <a href={m.whatsapp_url} target="_blank" rel="noreferrer" className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] text-[#06210f] flex items-center justify-center gap-1.5">
                            <MessageCircle className="w-3.5 h-3.5" /> SOS Chat
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. QUICK RE-PLAN (SIMPLE VISUAL BUTTONS) */}
          {tab === 'changes' && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { id: 'breakdown', label: 'Truck Broke Down', icon: <Wrench className="w-5 h-5" /> },
                  { id: 'depot_closure', label: 'Hub Closed', icon: <Warehouse className="w-5 h-5" /> },
                  { id: 'urgent_order', label: 'Urgent New Order', icon: <Zap className="w-5 h-5" /> },
                  { id: 'demand_surge', label: 'Extra Load (+%)', icon: <Truck className="w-5 h-5" /> },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSimType(c.id as any);
                      if (c.id === 'breakdown') setSimTarget(vehicles[0]?.id || 'V-01');
                      if (c.id === 'depot_closure') setSimTarget(depots[0]?.id || 'DEP-AUTO');
                    }}
                    className={`p-4 rounded-2xl border flex items-center gap-3 text-left font-bold text-sm transition ${
                      simType === c.id ? 'bg-amber-500/15 border-amber-400 text-white' : 'bg-[#101624] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="text-amber-400">{c.icon}</span>
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center gap-4">
                {simType === 'breakdown' && (
                  <select value={simTarget} onChange={(e) => setSimTarget(e.target.value)} className="bg-[#0b0f19] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white">
                    {vehicles.map((v) => <option key={v.id} value={v.id}>{v.id} — {v.driver_name}</option>)}
                  </select>
                )}
                {simType === 'depot_closure' && (
                  <select value={simTarget} onChange={(e) => setSimTarget(e.target.value)} className="bg-[#0b0f19] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white">
                    {depots.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                )}
                {simType === 'demand_surge' && (
                  <input type="number" value={surgePct} onChange={(e) => setSurgePct(Number(e.target.value))} className="w-28 bg-[#0b0f19] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white" />
                )}
                <button onClick={handleSimulate} disabled={loading} className="px-6 py-2.5 rounded-xl text-sm font-bold bg-amber-400 hover:bg-amber-300 text-[#111]">
                  {loading ? 'Updating...' : 'Update Routes Now'}
                </button>
                {simResult && (
                  <button onClick={() => setSimResult(null)} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-200">
                    Back to Original
                  </button>
                )}
              </div>

              {simResult && (
                <div className="grid sm:grid-cols-3 gap-4">
                  <BigTile icon={<MapPin className="w-6 h-6 text-sky-400" />} label="New Distance" value={`${simResult.optimized.metrics.total_distance_km} km`} hint={latest ? `Was ${latest.optimized.metrics.total_distance_km} km` : ''} />
                  <BigTile icon={<Sparkles className="w-6 h-6 text-amber-400" />} label="New Cost" value={`₹${Math.round(simResult.optimized.metrics.total_cost_inr)}`} hint={latest ? `Was ₹${Math.round(latest.optimized.metrics.total_cost_inr)}` : ''} />
                  <BigTile icon={simResult.optimized.validation.passed ? <CheckCircle2 className="w-6 h-6 text-emerald-400" /> : <XCircle className="w-6 h-6 text-red-400" />} label="Pending Orders" value={`${simResult.optimized.metrics.unassigned_count}`} hint={simResult.optimized.validation.passed ? 'All remaining covered' : 'Add extra truck'} />
                </div>
              )}
            </div>
          )}

          {/* 6. COST & SAVINGS */}
          {tab === 'savings' && (
            <div className="space-y-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiPost('/api/config', config);
                  notify('Saved! Tap Plan Today’s Routes to update.');
                }}
                className="bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-end gap-4"
              >
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Fuel Price (₹/L)</label>
                  <input type="number" value={config.fuel_price_per_l} onChange={(e) => setConfig({ ...config, fuel_price_per_l: Number(e.target.value) })} className="w-32 bg-[#0b0f19] border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Work Days / Month</label>
                  <input type="number" value={config.operating_days_per_month} onChange={(e) => setConfig({ ...config, operating_days_per_month: Number(e.target.value) })} className="w-32 bg-[#0b0f19] border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white" />
                </div>
                <button type="submit" className="px-5 py-2 rounded-xl text-sm font-bold bg-emerald-500 text-[#071318]">Save</button>
                <button type="button" onClick={() => window.print()} className="ml-auto px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white flex items-center gap-1.5">
                  <Printer className="w-4 h-4" /> Print Report
                </button>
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
                        <RechartsTooltip contentStyle={{ backgroundColor: '#0b0f19', borderColor: '#334155', borderRadius: '12px' }} />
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

          {/* 7. ORDERS & FLEET */}
          {tab === 'setup' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-[#101624] border border-slate-800 p-1">
                  {(['orders', 'trucks', 'hubs'] as const).map((v) => (
                    <button key={v} onClick={() => setDataView(v)} className={`px-4 py-2 rounded-lg text-xs font-bold capitalize ${dataView === v ? 'bg-emerald-500 text-[#071318]' : 'text-slate-400'}`}>
                      {v}
                    </button>
                  ))}
                </div>
                {dataView === 'orders' && (
                  <label className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-4 h-4" /> Upload Excel / CSV
                    <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleUploadOrders} />
                  </label>
                )}
              </div>

              {csvReport && dataView === 'orders' && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2.5 text-xs text-emerald-200">
                  Added {csvReport.imported} orders. {csvReport.errors.length > 0 && `${csvReport.errors.length} rows skipped.`}
                </div>
              )}

              {dataView === 'orders' && (
                <form onSubmit={handleAddOrder} className="bg-[#101624] border border-slate-800 rounded-2xl p-4 grid sm:grid-cols-5 gap-2.5">
                  <input value={newShip.customer_name} onChange={(e) => setNewShip({ ...newShip, customer_name: e.target.value })} placeholder="Shop / Customer Name" className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                  <input value={newShip.area} onChange={(e) => setNewShip({ ...newShip, area: e.target.value })} placeholder="Area" className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                  <input type="number" value={newShip.weight_kg} onChange={(e) => setNewShip({ ...newShip, weight_kg: Number(e.target.value) })} placeholder="Weight (kg)" className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                  <select value={newShip.priority} onChange={(e) => setNewShip({ ...newShip, priority: e.target.value })} className="bg-[#0b0f19] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                    <option>High</option><option>Critical</option><option>Normal</option><option>Low</option>
                  </select>
                  <button type="submit" className="rounded-xl text-xs font-bold bg-emerald-500 text-[#071318] py-2">+ Add Order</button>
                </form>
              )}

              <div className="bg-[#101624] border border-slate-800 rounded-2xl overflow-x-auto">
                {dataView === 'orders' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#0b0f19] text-slate-400">
                      <tr><th className="p-3.5">Shop</th><th className="p-3.5">Area</th><th className="p-3.5">Weight</th><th className="p-3.5">Priority</th><th className="p-3.5"></th></tr>
                    </thead>
                    <tbody>
                      {shipments.map((s) => (
                        <tr key={s.id} className="border-t border-slate-800/80">
                          <td className="p-3.5 font-semibold text-white">{s.customer_name}</td>
                          <td className="p-3.5 text-slate-300">{s.area}</td>
                          <td className="p-3.5">{s.weight_kg} kg</td>
                          <td className="p-3.5">{s.priority}</td>
                          <td className="p-3.5 text-right">
                            <button onClick={async () => { await apiDelete(`/api/shipments/${s.id}`); loadState(); }} className="text-red-400 hover:underline">Remove</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {dataView === 'trucks' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#0b0f19] text-slate-400">
                      <tr><th className="p-3.5">Truck</th><th className="p-3.5">Driver</th><th className="p-3.5">Capacity</th><th className="p-3.5">Status</th></tr>
                    </thead>
                    <tbody>
                      {vehicles.map((v) => (
                        <tr key={v.id} className="border-t border-slate-800/80">
                          <td className="p-3.5 font-bold text-white">{v.id} • {v.category}</td>
                          <td className="p-3.5">{v.driver_name}</td>
                          <td className="p-3.5">{v.weight_capacity_kg} kg</td>
                          <td className="p-3.5">
                            <button onClick={async () => { await apiPost('/api/vehicles', { ...v, available: !v.available }); loadState(); }} className={`px-3 py-1 rounded-full font-bold ${v.available ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>
                              {v.available ? 'Ready' : 'Off Duty'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {dataView === 'hubs' && (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#0b0f19] text-slate-400">
                      <tr><th className="p-3.5">Hub Name</th><th className="p-3.5">Area</th><th className="p-3.5">Status</th></tr>
                    </thead>
                    <tbody>
                      {depots.map((d) => (
                        <tr key={d.id} className="border-t border-slate-800/80">
                          <td className="p-3.5 font-bold text-white">{d.name}</td>
                          <td className="p-3.5">{d.area}</td>
                          <td className="p-3.5">
                            <button onClick={async () => { await apiPost('/api/depots', { ...d, active: !d.active }); loadState(); }} className={`px-3 py-1 rounded-full font-bold ${d.active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>
                              {d.active ? 'Open' : 'Closed'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* 8. BATCH FILES (CLEAN, MINIMAL) */}
          {tab === 'files' && (
            <div className="space-y-4">
              <div className="bg-[#101624] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-base text-white">Batch Route Solver</h2>
                  <p className="text-xs text-slate-400">Upload standard `.vrp` or `.yaml` files and download solved route reports as ZIP.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      setBenchLoading(true);
                      const res = await apiPost<{ results: BenchmarkResult[] }>('/api/benchmark/samples');
                      setBenchResults(res.results || []);
                      setBenchLoading(false);
                    }}
                    disabled={benchLoading}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-[#071318]"
                  >
                    {benchLoading ? 'Running...' : 'Run Sample Files'}
                  </button>
                  <label className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white cursor-pointer">
                    Upload Files
                    <input
                      type="file"
                      multiple
                      accept=".vrp,.yaml,.yml,.txt"
                      className="hidden"
                      onChange={async (e) => {
                        const files = e.target.files;
                        if (!files?.length) return;
                        const fd = new FormData();
                        Array.from(files).forEach((f) => fd.append('files', f));
                        setBenchLoading(true);
                        const res = await apiUpload<{ results: BenchmarkResult[] }>('/api/benchmark/upload', fd);
                        setBenchResults(res.results || []);
                        setBenchLoading(false);
                      }}
                    />
                  </label>
                  {benchResults.length > 0 && (
                    <button
                      onClick={async () => {
                        const blob = await apiDownloadZip(benchResults);
                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(blob);
                        a.download = 'solved_routes.zip';
                        a.click();
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-[#071318]"
                    >
                      Download ZIP
                    </button>
                  )}
                </div>
              </div>

              {benchResults.length > 0 && (
                <div className="bg-[#101624] border border-slate-800 rounded-2xl overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#0b0f19] text-slate-400">
                      <tr><th className="p-3.5">File</th><th className="p-3.5">Status</th><th className="p-3.5">Old Dist</th><th className="p-3.5">Smart Dist</th><th className="p-3.5">Saved</th><th className="p-3.5">Trucks</th></tr>
                    </thead>
                    <tbody>
                      {benchResults.map((r) => (
                        <tr key={r.instance_id} className="border-t border-slate-800/80">
                          <td className="p-3.5 font-bold text-white">{r.instance_id}</td>
                          <td className="p-3.5 text-emerald-400">{r.status}</td>
                          <td className="p-3.5">{r.baseline_distance ?? '—'}</td>
                          <td className="p-3.5 font-bold">{r.total_distance ?? '—'}</td>
                          <td className="p-3.5 text-emerald-400">{r.improvement_pct ?? 0}%</td>
                          <td className="p-3.5">{r.vehicles_used ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-2xl bg-emerald-500 text-[#071318] font-bold text-sm shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function BigTile({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="bg-[#101624] border border-slate-800 rounded-2xl p-5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400">{label}</span>
        {icon}
      </div>
      <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-white">{value}</div>
      <div className="text-xs text-slate-400">{hint}</div>
    </div>
  );
}
