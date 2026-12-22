import React, { useEffect, useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  Copy,
  MapPin,
  MessageSquare,
  Phone,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { apiPost } from '../api';
import {
  buildPlainSosText,
  buildSmsHref,
  clearSosQueue,
  encodeSosFrameHex,
  enqueueSos,
  loadSosQueue,
  LOW_BATTERY_THRESHOLD,
  markSosSynced,
  SOS_CODES,
  type SosCode,
  type SosPayload,
} from '../lib/offlineSos';

interface OfflineSosPanelProps {
  vehicleId?: string;
  defaultLat: number;
  defaultLon: number;
  defaultNote?: string;
  onNotify: (msg: string) => void;
}

/**
 * Browser-ready No-Network / Weak-Signal SOS Panel adapted from p2p-vois-main.
 * Supports:
 * - Coded one-tap distress beacons (English & Telugu)
 * - 30-min TTL store-and-forward queue that auto-syncs when online
 * - Encrypted Vois 0x06 binary frame encoding (WebCrypto AES-256-CBC)
 * - Cellular SMS fallback with GPS Maps link (works with 0 internet!)
 * - Battery-saver awareness
 */
export const OfflineSosPanel: React.FC<OfflineSosPanelProps> = ({
  vehicleId = 'V-01',
  defaultLat,
  defaultLon,
  defaultNote = '',
  onNotify,
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [code, setCode] = useState<SosCode>('breakdown');
  const [coords, setCoords] = useState({ lat: defaultLat, lng: defaultLon });
  const [queue, setQueue] = useState<SosPayload[]>(() => loadSosQueue());
  const [batteryPct, setBatteryPct] = useState<number | null>(null);
  const [sending, setSending] = useState(false);

  const lowPower = batteryPct !== null && batteryPct <= LOW_BATTERY_THRESHOLD;

  const syncPending = async () => {
    const current = loadSosQueue();
    const pending = current.filter((item) => !item.synced);
    if (!navigator.onLine || pending.length === 0) return;

    let syncedCount = 0;
    for (const item of pending) {
      const meta = SOS_CODES.find((c) => c.code === item.code);
      try {
        await apiPost('/api/ops/alerts', {
          title: `SOS: ${meta?.labelEn || item.code} (${item.vehicleId || vehicleId})`,
          area: `${item.lat.toFixed(4)}, ${item.lng.toFixed(4)}`,
          severity: meta?.severity || 'High',
        });
        setQueue(markSosSynced(item.id));
        syncedCount += 1;
      } catch {
        // Keep queued for next retry
      }
    }
    if (syncedCount > 0) {
      onNotify(`${syncedCount} queued SOS alert(s) synced live.`);
    }
  };

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      syncPending();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Optional Battery Status API (matches Vois BatterySaver)
    const nav = navigator as any;
    if (typeof nav.getBattery === 'function') {
      nav.getBattery().then((b: any) => {
        const update = () => setBatteryPct(Math.round(b.level * 100));
        update();
        b.addEventListener?.('levelchange', update);
      }).catch(() => {});
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const refreshGps = () => {
    if (!navigator.geolocation) {
      onNotify('GPS not available on this device — using last known point.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        onNotify('Live GPS location locked.');
      },
      () => onNotify('Could not lock GPS — using last known coordinates.'),
      { enableHighAccuracy: !lowPower, timeout: 6000 }
    );
  };

  const handleSendSos = async () => {
    setSending(true);
    try {
      const sentAt = Date.now();
      const frameHex = await encodeSosFrameHex({
        code,
        lat: coords.lat,
        lng: coords.lng,
        vehicleId,
        note: defaultNote,
        sentAt,
      });

      const payload: SosPayload = {
        id: `sos-${sentAt}`,
        code,
        lat: coords.lat,
        lng: coords.lng,
        vehicleId,
        note: defaultNote,
        sentAt,
        ttlMs: 30 * 60 * 1000,
        synced: false,
        frameHex,
      };

      const nextQueue = enqueueSos(payload);
      setQueue(nextQueue);

      if (navigator.onLine) {
        const meta = SOS_CODES.find((c) => c.code === code);
        try {
          await apiPost('/api/ops/alerts', {
            title: `SOS: ${meta?.labelEn || code} (${vehicleId})`,
            area: defaultNote || `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
            severity: meta?.severity || 'High',
          });
          setQueue(markSosSynced(payload.id));
          onNotify('SOS sent live and saved to relay queue.');
        } catch {
          onNotify('Server unreachable — SOS saved locally for auto-send.');
        }
      } else {
        onNotify('No internet — SOS saved locally (30 min TTL). Use SMS fallback below.');
      }
    } finally {
      setSending(false);
    }
  };

  const latest = queue[0];
  const pendingCount = queue.filter((q) => !q.synced).length;

  const copyPacket = async (item: SosPayload) => {
    const text = buildPlainSosText(item);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('SOS message + GPS link copied.');
    } catch {
      onNotify('Copy blocked by browser.');
    }
  };

  return (
    <div className="bg-[#101624] border border-amber-500/35 rounded-3xl p-5 sm:p-6 space-y-5">
      {/* Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-white">Offline / Weak-Signal SOS Beacon</h3>
            <p className="text-xs text-slate-400">Works with zero internet via local queue, encrypted packet &amp; SMS fallback.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              isOnline
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? 'Online' : 'Offline Mode'}
          </span>

          {batteryPct !== null && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                lowPower
                  ? 'bg-amber-500/20 border-amber-500/45 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              <BatteryCharging className="w-3.5 h-3.5" /> {batteryPct}%{lowPower ? ' Saver' : ''}
            </span>
          )}

          {pendingCount > 0 && isOnline && (
            <button
              onClick={syncPending}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-sky-500/20 border border-sky-500/40 text-sky-300"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync ({pendingCount})
            </button>
          )}
        </div>
      </div>

      {/* Coded Preset Distress Buttons (big, driver-friendly Telugu + English) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {SOS_CODES.map((c) => {
          const active = code === c.code;
          return (
            <button
              key={c.code}
              type="button"
              onClick={() => setCode(c.code)}
              className={`p-3 rounded-2xl border text-left transition ${
                active
                  ? c.code === 'safe'
                    ? 'bg-emerald-500/20 border-emerald-400 text-white'
                    : 'bg-rose-500/20 border-rose-400 text-white shadow-lg shadow-rose-500/15'
                  : 'bg-[#080c15] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="text-xs sm:text-sm font-extrabold">{c.labelEn}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{c.labelTe}</div>
            </button>
          );
        })}
      </div>

      {/* GPS Coordinates + Primary Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#080c15] border border-slate-800 rounded-2xl p-3.5">
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-mono">
            {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          </span>
          <button
            type="button"
            onClick={refreshGps}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200"
          >
            Lock GPS
          </button>
        </div>

        <button
          type="button"
          onClick={handleSendSos}
          disabled={sending}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-white font-extrabold text-sm shadow-lg shadow-rose-500/25 transition"
        >
          <Send className="w-4 h-4" /> {sending ? 'Encoding...' : 'Queue & Send SOS'}
        </button>
      </div>

      {/* Instant Zero-Internet Fallbacks (Cellular SMS + Direct Call + Copy) */}
      {latest && (
        <div className="rounded-2xl bg-[#0a1222] border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Radio className="w-4 h-4 text-amber-400" />
              Latest SOS Packet •{' '}
              {latest.synced ? (
                <span className="text-emerald-400 inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Synced</span>
              ) : (
                <span className="text-amber-300">Queued (30 min TTL)</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                clearSosQueue();
                setQueue([]);
              }}
              className="text-[11px] text-slate-400 hover:text-rose-300 inline-flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={buildSmsHref(latest)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#052214] text-xs font-extrabold"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Send SMS (No Data Needed)
            </a>
            <a
              href="tel:112"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-400" /> Call Emergency (112)
            </a>
            <button
              type="button"
              onClick={() => copyPacket(latest)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
            >
              <Copy className="w-3.5 h-3.5" /> Copy GPS Alert
            </button>
          </div>

          {latest.frameHex && (
            <div className="text-[10px] font-mono text-slate-400 bg-[#060a13] rounded-lg px-3 py-2 break-all border border-slate-800/80">
              Vois AES-256 Frame (0x06): {latest.frameHex.slice(0, 64)}…
            </div>
          )}
        </div>
      )}

      {/* Honest Platform Note for Native Bluetooth / Wi-Fi Direct */}
      <div className="text-[11px] text-slate-400 leading-relaxed bg-[#080c15]/70 border border-slate-800/70 rounded-xl px-3.5 py-2.5">
        <strong className="text-slate-200">Offline radio note:</strong> This web app runs the encrypted <span className="font-mono">0x06</span> SOS queue, 30-min auto-sync, GPS capture, and no-data SMS fallback directly in any browser. Direct offline <strong>Bluetooth RFCOMM &amp; Wi-Fi Direct voice calls</strong> (from <span className="font-mono">p2p-vois</span>) require pairing with the Android native app.
      </div>
    </div>
  );
};
