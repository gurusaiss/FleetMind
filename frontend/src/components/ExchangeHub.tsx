import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck,
  Lock,
  Phone,
  ShieldCheck,
  Star,
  Truck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { Depot, Vehicle } from '../types';

interface ExchangeHubProps {
  depots: Depot[];
  vehicles: Vehicle[];
  role: 'admin' | 'driver' | 'agent' | 'customer';
  onNotify: (msg: string) => void;
}

type SubView = 'slots' | 'drivers' | 'lease';

interface DepotSlot {
  id: string;
  depotId: string;
  bay: number;
  vehicleId: string;
  start: string; // HH:MM
  end: string;
  status: 'Scheduled' | 'Running Late' | 'Loading' | 'Completed';
  waitMin: number;
  customerWindow?: string;
}

interface DemandDriver {
  id: string;
  name: string;
  licenceType: 'LMV' | 'HMV' | 'HCV';
  licenceMasked: string;
  licenceExpiry: string; // YYYY-MM-DD
  vehicles: string;
  expYears: number;
  area: string;
  languages: string;
  expectedPayInr: number;
  phone: string;
  verified: boolean;
  blocked: boolean;
  rating: number;
}

interface DriverJob {
  id: string;
  driverId: string;
  area: string;
  vehicleType: string;
  date: string;
  hours: number;
  payInr: number;
  status: 'Requested' | 'Confirmed' | 'Started' | 'Completed' | 'Cancelled';
  ownerApproved: boolean;
  driverAgreed: boolean;
  disputed?: boolean;
  ratingOwner?: number;
  ratingDriver?: number;
}

interface LeaseTruck {
  id: string;
  owner: string;
  type: string;
  weightKg: number;
  volumeM3: number;
  fuel: string;
  area: string;
  rateDayInr: number;
  depositInr: number;
  withDriver: boolean;
  phone: string;
  verified: boolean;
  blocked: boolean;
  docs: { rc: string; insurance: string; permit: string; fitness: string; puc: string };
}

interface LeaseBooking {
  id: string;
  truckId: string;
  date: string;
  status: 'Requested' | 'Approved' | 'Handed Over' | 'Returned';
  odometer?: string;
  fuelPct?: string;
  damageNote?: string;
  depositReturned?: boolean;
  agreementSigned?: boolean;
}

const todayIso = () => new Date().toISOString().slice(0, 10);
const isExpired = (iso: string) => iso < todayIso();
const allDocsValid = (d: LeaseTruck['docs']) =>
  !isExpired(d.rc) && !isExpired(d.insurance) && !isExpired(d.permit) && !isExpired(d.fitness) && !isExpired(d.puc);

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
const overlaps = (s1: string, e1: string, s2: string, e2: string) =>
  toMin(s1) < toMin(e2) && toMin(s2) < toMin(e1);

const INITIAL_SLOTS: DepotSlot[] = [
  { id: 'SL-1', depotId: 'D1', bay: 1, vehicleId: 'V-01', start: '07:00', end: '07:30', status: 'Scheduled', waitMin: 6, customerWindow: '08:00–12:00' },
  { id: 'SL-2', depotId: 'D1', bay: 2, vehicleId: 'V-02', start: '07:00', end: '07:30', status: 'Loading', waitMin: 4, customerWindow: '09:00–13:00' },
  { id: 'SL-3', depotId: 'D2', bay: 1, vehicleId: 'V-03', start: '07:30', end: '08:00', status: 'Scheduled', waitMin: 11, customerWindow: '09:30–14:00' },
];

const INITIAL_DRIVERS: DemandDriver[] = [
  {
    id: 'DR-1', name: 'Srinivas K', licenceType: 'HMV', licenceMasked: 'AP31 •••• 4421',
    licenceExpiry: '2028-09-15', vehicles: 'Mini Truck, LCV', expYears: 7,
    area: 'Gajuwaka', languages: 'Telugu, English', expectedPayInr: 1200,
    phone: '+91 98480 11223', verified: true, blocked: false, rating: 4.8,
  },
  {
    id: 'DR-2', name: 'Mahesh P', licenceType: 'LMV', licenceMasked: 'AP31 •••• 8890',
    licenceExpiry: '2024-03-10', vehicles: 'Van, Mini Truck', expYears: 3,
    area: 'MVP Colony', languages: 'Telugu', expectedPayInr: 950,
    phone: '+91 98480 55441', verified: false, blocked: false, rating: 4.1,
  },
  {
    id: 'DR-3', name: 'Prasad V', licenceType: 'HCV', licenceMasked: 'AP31 •••• 7710',
    licenceExpiry: '2029-01-20', vehicles: 'LCV, Heavy Truck', expYears: 10,
    area: 'Anakapalle', languages: 'Telugu, Hindi', expectedPayInr: 1500,
    phone: '+91 98480 99002', verified: true, blocked: false, rating: 4.9,
  },
];

const INITIAL_TRUCKS: LeaseTruck[] = [
  {
    id: 'LT-1', owner: 'Kiran Transports', type: 'LCV (14 ft)', weightKg: 2500, volumeM3: 14,
    fuel: 'Diesel', area: 'Autonagar', rateDayInr: 2400, depositInr: 5000, withDriver: true,
    phone: '+91 90001 22334', verified: true, blocked: false,
    docs: { rc: '2030-06-01', insurance: '2027-08-12', permit: '2028-04-20', fitness: '2027-11-30', puc: '2027-06-15' },
  },
  {
    id: 'LT-2', owner: 'Coastal Fleet Co.', type: 'Mini Truck (9 ft)', weightKg: 1200, volumeM3: 7,
    fuel: 'CNG', area: 'MVP Colony', rateDayInr: 1600, depositInr: 3000, withDriver: false,
    phone: '+91 90001 88776', verified: false, blocked: false,
    docs: { rc: '2029-01-01', insurance: '2025-01-10', permit: '2027-05-01', fitness: '2027-03-01', puc: '2027-04-01' },
  },
];

export const ExchangeHub: React.FC<ExchangeHubProps> = ({ depots, vehicles, role, onNotify }) => {
  const [sub, setSub] = useState<SubView>('slots');

  // 1) Depot Slot Booking state
  const [baysByDepot, setBaysByDepot] = useState<Record<string, number>>({ D1: 2, D2: 2, D3: 2 });
  const [slots, setSlots] = useState<DepotSlot[]>(INITIAL_SLOTS);
  const [newSlot, setNewSlot] = useState({ depotId: depots[0]?.id || 'D1', bay: 1, vehicleId: vehicles[0]?.id || 'V-01', start: '07:30', end: '08:00', customerWindow: '09:00–13:00' });

  // 2) Driver on Demand state
  const [drivers, setDrivers] = useState<DemandDriver[]>(INITIAL_DRIVERS);
  const [jobs, setJobs] = useState<DriverJob[]>([]);
  const [needForm, setNeedForm] = useState({ area: 'Gajuwaka', vehicleType: 'LCV', date: todayIso(), hours: 8, payInr: 1200 });

  // 3) Truck Lease state
  const [trucks, setTrucks] = useState<LeaseTruck[]>(INITIAL_TRUCKS);
  const [bookings, setBookings] = useState<LeaseBooking[]>([]);
  const [leaseFilter, setLeaseFilter] = useState({ minKg: 500, area: '', maxPrice: 3000, date: todayIso() });
  const [checklistId, setChecklistId] = useState<string | null>(null);
  const [checkForm, setCheckForm] = useState({ odometer: '42150', fuelPct: '80', damageNote: 'None', agreementSigned: true, depositReturned: false });

  const addSlot = () => {
    const maxBays = baysByDepot[newSlot.depotId] || 2;
    if (newSlot.bay < 1 || newSlot.bay > maxBays) return onNotify(`Bay must be 1–${maxBays}`);
    if (toMin(newSlot.end) <= toMin(newSlot.start)) return onNotify('End time must be after start time');
    const clash = slots.some(
      (s) => s.depotId === newSlot.depotId && s.bay === newSlot.bay && overlaps(s.start, s.end, newSlot.start, newSlot.end)
    );
    if (clash) return onNotify('Slot blocked — bay already booked at that time!');
    setSlots((p) => [{ id: `SL-${Date.now()}`, ...newSlot, status: 'Scheduled', waitMin: 0 }, ...p]);
    onNotify('Loading slot booked (no overlap).');
  };

  const requestDriver = (d: DemandDriver) => {
    if (isExpired(d.licenceExpiry)) return onNotify('Blocked — driver licence is expired!');
    if (d.blocked) return onNotify('Driver is blocked.');
    setJobs((p) => [
      {
        id: `JB-${Date.now()}`,
        driverId: d.id,
        area: needForm.area,
        vehicleType: needForm.vehicleType,
        date: needForm.date,
        hours: needForm.hours,
        payInr: needForm.payInr,
        status: 'Requested',
        ownerApproved: true,
        driverAgreed: false,
      },
      ...p,
    ]);
    onNotify(`Request sent to ${d.name} (phone stays hidden until both agree).`);
  };

  const advanceJob = (id: string, next: DriverJob['status']) => {
    setJobs((p) =>
      p.map((j) =>
        j.id === id
          ? { ...j, status: next, driverAgreed: next === 'Confirmed' ? true : j.driverAgreed }
          : j
      )
    );
    onNotify(`Job marked ${next}.`);
  };

  const requestLease = (t: LeaseTruck) => {
    if (!allDocsValid(t.docs)) return onNotify('Blocked — one or more vehicle documents expired!');
    if (t.blocked) return onNotify('Truck listing is blocked.');
    const clash = bookings.some((b) => b.truckId === t.id && b.date === leaseFilter.date && b.status !== 'Returned');
    if (clash) return onNotify('Double booking blocked — truck already reserved on that date!');
    setBookings((p) => [{ id: `LB-${Date.now()}`, truckId: t.id, date: leaseFilter.date, status: 'Requested' }, ...p]);
    onNotify(`Lease request sent for ${t.type} (no online payment in v1).`);
  };

  const filteredTrucks = useMemo(
    () =>
      trucks.filter(
        (t) =>
          !t.blocked &&
          t.weightKg >= leaseFilter.minKg &&
          t.rateDayInr <= leaseFilter.maxPrice &&
          (!leaseFilter.area || t.area.toLowerCase().includes(leaseFilter.area.toLowerCase()))
      ),
    [trucks, leaseFilter]
  );

  const verifiedDriversCount = drivers.filter((d) => d.verified && !d.blocked && !isExpired(d.licenceExpiry)).length;
  const verifiedTrucksCount = trucks.filter((t) => t.verified && !t.blocked && allDocsValid(t.docs)).length;

  return (
    <div className="space-y-5">
      {/* Planner Link + Safety Banner */}
      <div className="rounded-2xl bg-[#101624] border border-emerald-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <div className="text-xs sm:text-sm text-slate-200">
            <b>Planner Link:</b> {verifiedDriversCount} verified driver(s) &amp; {verifiedTrucksCount} verified lease truck(s) ready if fleet runs short. <span className="text-amber-300 font-semibold">Manual approval required · No online payment in v1 · Sample data</span>
          </div>
        </div>
        <div className="flex gap-2">
          {([
            ['slots', 'Depot Slots'],
            ['drivers', 'Driver On Demand'],
            ['lease', 'Truck Lease'],
          ] as [SubView, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSub(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                sub === id ? 'bg-emerald-500 text-[#041d11]' : 'bg-[#080d19] border border-slate-700 text-slate-300 hover:border-emerald-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. DEPOT SLOT BOOKING */}
      {sub === 'slots' && (
        <div className="space-y-4">
          <div className="bg-[#101624] border border-slate-800 rounded-2xl p-5 grid sm:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Depot</label>
              <select value={newSlot.depotId} onChange={(e) => setNewSlot({ ...newSlot, depotId: e.target.value })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                {(depots.length ? depots : [{ id: 'D1' }, { id: 'D2' }, { id: 'D3' }]).map((d) => (
                  <option key={d.id} value={d.id}>{d.id} ({baysByDepot[d.id] || 2} bays)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Bay #</label>
              <input type="number" min={1} max={6} value={newSlot.bay} onChange={(e) => setNewSlot({ ...newSlot, bay: Number(e.target.value) })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Truck</label>
              <input value={newSlot.vehicleId} onChange={(e) => setNewSlot({ ...newSlot, vehicleId: e.target.value })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Start</label>
              <input type="time" value={newSlot.start} onChange={(e) => setNewSlot({ ...newSlot, start: e.target.value })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">End</label>
              <input type="time" value={newSlot.end} onChange={(e) => setNewSlot({ ...newSlot, end: e.target.value })} className="w-full bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <button type="button" onClick={addSlot} className="px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-[#041d11]">
              Book Slot
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {slots.map((s) => (
              <div key={s.id} className="bg-[#101624] border border-slate-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-white">{s.depotId} · Bay {s.bay} · {s.vehicleId}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.status === 'Running Late' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                    {s.status}
                  </span>
                </div>
                <div className="text-xs text-slate-300 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-sky-400" /> {s.start} – {s.end} · Wait: <b>{s.waitMin}m</b>
                </div>
                <div className="text-[11px] text-slate-400">Customer Receiving: {s.customerWindow || 'Flexible'}</div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSlots((p) => p.map((x) => (x.id === s.id ? { ...x, status: 'Running Late', waitMin: x.waitMin + 10 } : x)));
                      onNotify(`${s.vehicleId} reported Running Late`);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  >
                    Running Late
                  </button>
                  {role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSlots((p) => p.map((x) => (x.id === s.id ? { ...x, bay: x.bay === 1 ? 2 : 1, status: 'Scheduled' } : x)));
                        onNotify(`${s.vehicleId} reassigned to new bay`);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30"
                    >
                      Reassign Bay
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {role === 'admin' && (
            <div className="flex flex-wrap gap-2 text-xs">
              {Object.entries(baysByDepot).map(([id, cnt]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBaysByDepot((p) => ({ ...p, [id]: cnt >= 4 ? 1 : cnt + 1 }))}
                  className="px-3 py-1.5 rounded-xl bg-[#0d1526] border border-slate-800 text-slate-300"
                >
                  {id}: <b>{cnt}</b> bays (tap to change)
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. DRIVER ON DEMAND */}
      {sub === 'drivers' && (
        <div className="space-y-4">
          <div className="bg-[#101624] border border-slate-800 rounded-2xl p-4 grid sm:grid-cols-5 gap-2.5">
            <input value={needForm.area} onChange={(e) => setNeedForm({ ...needForm, area: e.target.value })} placeholder="Route area" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <input value={needForm.vehicleType} onChange={(e) => setNeedForm({ ...needForm, vehicleType: e.target.value })} placeholder="Vehicle type" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <input type="date" value={needForm.date} onChange={(e) => setNeedForm({ ...needForm, date: e.target.value })} className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <input type="number" value={needForm.hours} onChange={(e) => setNeedForm({ ...needForm, hours: Number(e.target.value) })} placeholder="Hours" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <input type="number" value={needForm.payInr} onChange={(e) => setNeedForm({ ...needForm, payInr: Number(e.target.value) })} placeholder="Pay ₹" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {drivers.map((d) => {
              const expired = isExpired(d.licenceExpiry);
              const job = jobs.find((j) => j.driverId === d.id);
              const canSeePhone = job && job.ownerApproved && job.driverAgreed;
              return (
                <div key={d.id} className={`bg-[#101624] border rounded-2xl p-4 space-y-2.5 ${expired || d.blocked ? 'border-rose-500/45' : d.verified ? 'border-emerald-500/35' : 'border-slate-800'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-white flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-emerald-400" /> {d.name}
                      </div>
                      <div className="text-[11px] text-slate-400">{d.area} · {d.languages} · {d.expYears}y exp</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${expired ? 'bg-rose-500/20 text-rose-300' : d.verified ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                      {expired ? 'EXPIRED LICENCE' : d.verified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 flex items-center justify-between">
                    <span>{d.licenceType} · <span className="font-mono text-slate-400">{d.licenceMasked}</span></span>
                    <span className="font-bold text-amber-300 flex items-center gap-0.5"><Star className="w-3 h-3 fill-current" /> {d.rating}</span>
                  </div>
                  <div className="text-xs text-slate-400 flex items-center justify-between">
                    <span>₹{d.expectedPayInr}/shift · Exp: {d.licenceExpiry}</span>
                    {canSeePhone ? (
                      <a href={`tel:${d.phone}`} className="text-emerald-400 font-bold inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {d.phone}</a>
                    ) : (
                      <span className="text-slate-500 inline-flex items-center gap-1"><Lock className="w-3 h-3" /> Hidden until consent</span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {!job && (
                      <button
                        type="button"
                        disabled={expired || d.blocked}
                        onClick={() => requestDriver(d)}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 text-[#041d11]"
                      >
                        Request Driver
                      </button>
                    )}
                    {job?.status === 'Requested' && (
                      <button type="button" onClick={() => advanceJob(job.id, 'Confirmed')} className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-sky-500 text-[#041d11]">
                        Both Agree (Confirm)
                      </button>
                    )}
                    {job?.status === 'Confirmed' && (
                      <button type="button" onClick={() => advanceJob(job.id, 'Started')} className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-amber-400 text-[#041d11]">
                        Start Job
                      </button>
                    )}
                    {job?.status === 'Started' && (
                      <button type="button" onClick={() => advanceJob(job.id, 'Completed')} className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-500 text-[#041d11]">
                        Complete
                      </button>
                    )}
                    {job?.status === 'Completed' && (
                      <button type="button" onClick={() => { setJobs((p) => p.map((x) => (x.id === job.id ? { ...x, disputed: true } : x))); onNotify('Dispute flagged for admin review.'); }} className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/20 text-rose-300">
                        {job.disputed ? 'Disputed' : 'Rate / Dispute'}
                      </button>
                    )}
                    {role === 'admin' && !d.verified && !expired && (
                      <button type="button" onClick={() => { setDrivers((p) => p.map((x) => (x.id === d.id ? { ...x, verified: true } : x))); onNotify(`${d.name} marked Verified.`); }} className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                        Verify Docs
                      </button>
                    )}
                    <button type="button" onClick={() => { setDrivers((p) => p.map((x) => (x.id === d.id ? { ...x, blocked: !x.blocked } : x))); onNotify(d.blocked ? 'Unblocked.' : 'Reported & blocked.'); }} className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-800 text-rose-300 inline-flex items-center gap-1">
                      <Ban className="w-3 h-3" /> {d.blocked ? 'Unblock' : 'Block'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. TRUCK LEASE */}
      {sub === 'lease' && (
        <div className="space-y-4">
          <div className="bg-[#101624] border border-slate-800 rounded-2xl p-4 grid sm:grid-cols-4 gap-2.5">
            <input type="number" value={leaseFilter.minKg} onChange={(e) => setLeaseFilter({ ...leaseFilter, minKg: Number(e.target.value) })} placeholder="Min kg" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <input value={leaseFilter.area} onChange={(e) => setLeaseFilter({ ...leaseFilter, area: e.target.value })} placeholder="Area filter" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <input type="number" value={leaseFilter.maxPrice} onChange={(e) => setLeaseFilter({ ...leaseFilter, maxPrice: Number(e.target.value) })} placeholder="Max ₹/day" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <input type="date" value={leaseFilter.date} onChange={(e) => setLeaseFilter({ ...leaseFilter, date: e.target.value })} className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {filteredTrucks.map((t) => {
              const docsOk = allDocsValid(t.docs);
              const bk = bookings.find((b) => b.truckId === t.id && b.date === leaseFilter.date);
              return (
                <div key={t.id} className={`bg-[#101624] border rounded-2xl p-5 space-y-3 ${!docsOk ? 'border-rose-500/45' : 'border-slate-800'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-extrabold text-base text-white flex items-center gap-2"><Truck className="w-4 h-4 text-sky-400" /> {t.type}</div>
                      <div className="text-xs text-slate-400">{t.owner} · {t.area} · {t.weightKg} kg / {t.volumeM3} m³ · {t.fuel}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${!docsOk ? 'bg-rose-500/20 text-rose-300' : t.verified ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                      {!docsOk ? 'DOC EXPIRED' : t.verified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    {Object.entries(t.docs).map(([k, v]) => (
                      <span key={k} className={`px-2 py-0.5 rounded-md border font-mono ${isExpired(v) ? 'bg-rose-500/15 border-rose-500/40 text-rose-300' : 'bg-[#080c15] border-slate-800 text-slate-300'}`}>
                        {k.toUpperCase()}: {isExpired(v) ? 'EXP' : 'OK'}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-400">₹{t.rateDayInr}/day · Deposit ₹{t.depositInr}</span>
                    <span className="text-slate-400">{t.withDriver ? 'With Driver' : 'Self Drive'}</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!bk && (
                      <button type="button" disabled={!docsOk} onClick={() => requestLease(t)} className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 text-[#041d11] inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Request Lease
                      </button>
                    )}
                    {bk?.status === 'Requested' && (
                      <button type="button" onClick={() => { setBookings((p) => p.map((x) => (x.id === bk.id ? { ...x, status: 'Approved' } : x))); onNotify('Lease approved.'); }} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 text-[#041d11]">
                        Approve Booking
                      </button>
                    )}
                    {bk?.status === 'Approved' && (
                      <button type="button" onClick={() => setChecklistId(bk.id)} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-400 text-[#041d11] inline-flex items-center gap-1">
                        <FileCheck className="w-3.5 h-3.5" /> Handover Checklist
                      </button>
                    )}
                    {bk?.status === 'Handed Over' && (
                      <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Active · Signed
                      </span>
                    )}
                    {role === 'admin' && !t.verified && docsOk && (
                      <button type="button" onClick={() => { setTrucks((p) => p.map((x) => (x.id === t.id ? { ...x, verified: true } : x))); onNotify('Truck docs verified.'); }} className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                        Verify Docs
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {checklistId && (
            <div className="bg-[#0d1526] border border-amber-400/50 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-sm text-white">Handover &amp; Return Checklist</h4>
                <button type="button" onClick={() => setChecklistId(null)}><XCircle className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                <input value={checkForm.odometer} onChange={(e) => setCheckForm({ ...checkForm, odometer: e.target.value })} placeholder="Odometer km" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-white" />
                <input value={checkForm.fuelPct} onChange={(e) => setCheckForm({ ...checkForm, fuelPct: e.target.value })} placeholder="Fuel %" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-white" />
                <input value={checkForm.damageNote} onChange={(e) => setCheckForm({ ...checkForm, damageNote: e.target.value })} placeholder="Damage notes" className="bg-[#080c15] border border-slate-700 rounded-xl px-3 py-2 text-white" />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-200">
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={checkForm.agreementSigned} onChange={(e) => setCheckForm({ ...checkForm, agreementSigned: e.target.checked })} /> Agreement signed</label>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={checkForm.depositReturned} onChange={(e) => setCheckForm({ ...checkForm, depositReturned: e.target.checked })} /> Deposit returned</label>
                <button
                  type="button"
                  onClick={() => {
                    setBookings((p) => p.map((x) => (x.id === checklistId ? { ...x, status: 'Handed Over', ...checkForm } : x)));
                    setChecklistId(null);
                    onNotify('Handover checklist saved.');
                  }}
                  className="ml-auto px-4 py-2 rounded-xl font-extrabold bg-emerald-500 text-[#041d11]"
                >
                  Save Handover
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Safety reminder */}
      <div className="flex items-center gap-2 text-[11px] text-slate-400 px-1">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>Expired licences &amp; vehicle docs are automatically blocked. Licence numbers stay private. No online payment in v1.</span>
      </div>
    </div>
  );
};
