/**
 * Offline / No-Network SOS Protocol adapted from p2p-vois-main:
 * - Coded preset distress categories (small payload for weak links)
 * - 30-minute TTL store-and-forward queue (persisted in localStorage)
 * - Vois-compatible binary framing: [0x06][2B LE len][payload]
 * - WebCrypto AES-256-CBC envelope for public distress beacons
 * - Battery-aware duty-cycle threshold (<= 20% low power)
 */

export type SosCode =
  | 'breakdown'
  | 'medical'
  | 'trapped'
  | 'flood'
  | 'needWater'
  | 'safe';

export interface SosMeta {
  code: SosCode;
  labelEn: string;
  labelTe: string;
  severity: 'High' | 'Medium' | 'Low';
}

export const SOS_CODES: SosMeta[] = [
  { code: 'breakdown', labelEn: 'Breakdown', labelTe: 'వాహనం ఆగిపోయింది', severity: 'High' },
  { code: 'medical', labelEn: 'Medical', labelTe: 'వైద్య సహాయం', severity: 'High' },
  { code: 'trapped', labelEn: 'Trapped / Stuck', labelTe: 'చిక్కుకున్నాము', severity: 'High' },
  { code: 'flood', labelEn: 'Flood / Block', labelTe: 'వరద / రోడ్డు బ్లాక్', severity: 'High' },
  { code: 'needWater', labelEn: 'Fuel / Water', labelTe: 'ఇంధనం / నీరు', severity: 'Medium' },
  { code: 'safe', labelEn: 'I am Safe', labelTe: 'నేను సురక్షితంగా ఉన్నాను', severity: 'Low' },
];

export interface SosPayload {
  id: string;
  code: SosCode;
  lat: number;
  lng: number;
  vehicleId?: string;
  note?: string;
  sentAt: number;
  ttlMs: number;
  synced: boolean;
  frameHex?: string;
}

const QUEUE_KEY = 'fm_offline_sos_queue_v1';
const TTL_MS = 30 * 60 * 1000; // 30 minutes (matches Vois SosRelayQueue)
export const FRAME_TYPE_SOS = 0x06;
export const LOW_BATTERY_THRESHOLD = 20;

export function wrapVoisFrame(type: number, payload: Uint8Array): Uint8Array {
  const len = payload.length;
  const out = new Uint8Array(3 + len);
  out[0] = type;
  out[1] = len & 0xff;
  out[2] = (len >> 8) & 0xff;
  out.set(payload, 3);
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function getBroadcastKey(): Promise<CryptoKey | null> {
  if (!window.crypto?.subtle) return null;
  const seed = new TextEncoder().encode('vois-sos-broadcast-v1');
  const hash = await window.crypto.subtle.digest('SHA-256', seed);
  return window.crypto.subtle.importKey('raw', hash, { name: 'AES-CBC' }, false, ['encrypt']);
}

/**
 * Encrypts the compact SOS JSON with AES-256-CBC (random 16B IV prepended)
 * and wraps it in a Vois 0x06 length-prefixed binary frame.
 */
export async function encodeSosFrameHex(payload: Omit<SosPayload, 'id' | 'ttlMs' | 'synced' | 'frameHex'>): Promise<string> {
  const plainBytes = new TextEncoder().encode(
    JSON.stringify({
      code: payload.code,
      lat: Number(payload.lat.toFixed(5)),
      lng: Number(payload.lng.toFixed(5)),
      v: payload.vehicleId || 'V-01',
      sentAt: payload.sentAt,
    })
  );

  try {
    const key = await getBroadcastKey();
    if (!key) return bytesToHex(wrapVoisFrame(FRAME_TYPE_SOS, plainBytes));
    const iv = window.crypto.getRandomValues(new Uint8Array(16));
    const cipherBuf = await window.crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, plainBytes);
    const body = new Uint8Array(16 + cipherBuf.byteLength);
    body.set(iv, 0);
    body.set(new Uint8Array(cipherBuf), 16);
    return bytesToHex(wrapVoisFrame(FRAME_TYPE_SOS, body));
  } catch {
    return bytesToHex(wrapVoisFrame(FRAME_TYPE_SOS, plainBytes));
  }
}

export function loadSosQueue(): SosPayload[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed: SosPayload[] = JSON.parse(raw);
    const now = Date.now();
    // Prune expired items (30-min TTL)
    const alive = parsed.filter((item) => now - item.sentAt <= (item.ttlMs || TTL_MS));
    if (alive.length !== parsed.length) {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(alive));
    }
    return alive;
  } catch {
    return [];
  }
}

export function saveSosQueue(items: SosPayload[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Storage quota exceeded — ignore safely
  }
}

export function enqueueSos(item: SosPayload): SosPayload[] {
  const current = loadSosQueue();
  const next = [item, ...current].slice(0, 20);
  saveSosQueue(next);
  return next;
}

export function markSosSynced(id: string): SosPayload[] {
  const next = loadSosQueue().map((item) => (item.id === id ? { ...item, synced: true } : item));
  saveSosQueue(next);
  return next;
}

export function clearSosQueue(): void {
  localStorage.removeItem(QUEUE_KEY);
}

export function buildSmsHref(payload: SosPayload): string {
  const meta = SOS_CODES.find((c) => c.code === payload.code);
  const mapsUrl = `https://maps.google.com/?q=${payload.lat.toFixed(5)},${payload.lng.toFixed(5)}`;
  const body = `FLEETMIND SOS [${meta?.labelEn || payload.code.toUpperCase()}] Truck: ${
    payload.vehicleId || 'V-01'
  } GPS: ${payload.lat.toFixed(5)}, ${payload.lng.toFixed(5)} Map: ${mapsUrl}`;
  return `sms:?body=${encodeURIComponent(body)}`;
}

export function buildPlainSosText(payload: SosPayload): string {
  const meta = SOS_CODES.find((c) => c.code === payload.code);
  const mapsUrl = `https://maps.google.com/?q=${payload.lat.toFixed(5)},${payload.lng.toFixed(5)}`;
  return `FLEETMIND SOS: ${meta?.labelEn || payload.code} | Truck: ${
    payload.vehicleId || 'V-01'
  } | Location: ${mapsUrl}${payload.note ? ` | Note: ${payload.note}` : ''}`;
}
