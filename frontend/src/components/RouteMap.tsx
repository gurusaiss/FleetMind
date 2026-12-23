import React, { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, Maximize2 } from 'lucide-react';
import type { Depot, Shipment, VehicleRoute } from '../types';

// Clean, high-contrast 6-color palette (easy to tell routes apart!)
const ROUTE_COLORS = [
  '#2563EB', // Royal Blue
  '#059669', // Emerald
  '#7C3AED', // Purple
  '#0891B2', // Cyan
  '#E11D48', // Rose
  '#D97706', // Amber
];

interface Props {
  depots: Depot[];
  shipments: Shipment[];
  routes: VehicleRoute[];
  selectedVehicleId: string | null;
  unassignedIds: string[];
  alerts?: { id: string; title: string; area: string; lat: number; lon: number; severity: string; approved: boolean }[];
  onSelectVehicle: (vid: string | null) => void;
}

const MapController: React.FC<{ points: [number, number][] }> = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    ro.observe(container);
    const t = window.setTimeout(() => map.invalidateSize({ animate: false }), 120);
    return () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, [map]);

  const handleFit = () => {
    if (!points.length) return;
    const bounds = L.latLngBounds(points.map(([lat, lon]) => L.latLng(lat, lon)));
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
  };

  return (
    <button
      type="button"
      onClick={handleFit}
      title="Fit all stops"
      className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1222]/92 px-3 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-md hover:bg-slate-800"
      style={{ zIndex: 450, position: 'absolute', top: 12, right: 12 }}
    >
      <Maximize2 className="h-3.5 w-3.5 text-emerald-400" />
      <span>Fit</span>
    </button>
  );
};

function makeStopIcon(num: number, color: string, focused: boolean, dimmed: boolean) {
  const size = focused ? 26 : 21;
  return L.divIcon({
    className: 'fm-pin-icon',
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:999px;
      background:${color};color:#fff;
      border:2px solid #ffffff;
      font-family:'JetBrains Mono',monospace;font-size:${focused ? 11 : 10}px;font-weight:800;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 3px 10px rgba(0,0,0,0.4);
      opacity:${dimmed ? 0.16 : 1};
    ">${num}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function makeDepotIcon(label: string, active: boolean) {
  const bg = active ? '#0F172A' : '#475569';
  const ring = active ? '#F59E0B' : '#94A3B8';
  return L.divIcon({
    className: 'fm-pin-icon',
    html: `<div style="
      padding:3px 8px;border-radius:8px;
      background:${bg};color:#FFFFFF;
      border:2.5px solid ${ring};
      font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:900;
      box-shadow:0 4px 14px rgba(0,0,0,0.55);
      white-space:nowrap;letter-spacing:0.5px;
    ">HUB ${label.replace(/^D-?/i, '')}</div>`,
    iconSize: [58, 24],
    iconAnchor: [29, 12],
  });
}

function makeDotIcon(bg: string, size = 14) {
  return L.divIcon({
    className: 'fm-pin-icon',
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:999px;
      background:${bg};border:2.5px solid #fff;
      box-shadow:0 2px 10px rgba(0,0,0,0.45);
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function makeAlertIcon() {
  return L.divIcon({
    className: 'fm-pin-icon',
    html: `<div style="
      width:20px;height:20px;transform:rotate(45deg);
      background:#F59E0B;border:2px solid #0F172A;border-radius:3px;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 3px 10px rgba(0,0,0,0.5);
    "><span style="transform:rotate(-45deg);font-size:11px;font-weight:900;color:#0F172A;">!</span></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

export const RouteMap: React.FC<Props> = ({
  depots,
  shipments,
  routes,
  selectedVehicleId,
  unassignedIds,
  alerts = [],
  onSelectVehicle,
}) => {
  // Default to crisp Street Map so road names & coastal geography are crystal clear!
  const [mapStyle, setMapStyle] = useState<'street' | 'dark'>('street');

  const center: [number, number] = depots.length
    ? [
        depots.reduce((a, d) => a + d.lat, 0) / depots.length,
        depots.reduce((a, d) => a + d.lon, 0) / depots.length,
      ]
    : [17.728, 83.275];

  const allPoints = useMemo<[number, number][]>(() => {
    const pts: [number, number][] = [];
    depots.forEach((d) => pts.push([d.lat, d.lon]));
    shipments.forEach((s) => pts.push([s.lat, s.lon]));
    routes.forEach((r) => r.stops.forEach((st) => pts.push([st.lat, st.lon])));
    return pts;
  }, [depots, shipments, routes]);

  const activeRoutePoints = useMemo<[number, number][]>(() => {
    if (!selectedVehicleId) return allPoints;
    const rt = routes.find((r) => r.vehicle_id === selectedVehicleId);
    if (!rt) return allPoints;
    return [
      [rt.depot_lat, rt.depot_lon],
      ...rt.stops.map((s) => [s.lat, s.lon] as [number, number]),
    ];
  }, [selectedVehicleId, routes, allPoints]);

  return (
    <div className="space-y-3 w-full">
      {/* Truck Selection Bar — placed cleanly OUTSIDE the map so it's always visible! */}
      {routes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-[#0d1526] p-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5">
            Trucks:
          </span>
          <button
            type="button"
            onClick={() => onSelectVehicle(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
              !selectedVehicleId
                ? 'bg-emerald-500 text-[#041d11] shadow'
                : 'bg-[#080d19] border border-slate-700 text-slate-200 hover:border-emerald-400'
            }`}
          >
            All ({routes.length})
          </button>
          {routes.map((rt, idx) => {
            const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
            const active = selectedVehicleId === rt.vehicle_id;
            return (
              <button
                key={rt.vehicle_id}
                type="button"
                onClick={() => onSelectVehicle(active ? null : rt.vehicle_id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap border transition ${
                  active
                    ? 'bg-white text-slate-900 border-white shadow'
                    : 'bg-[#080d19] text-slate-200 border-slate-700 hover:border-slate-500'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                {rt.vehicle_id}
              </button>
            );
          })}
        </div>
      )}

      {/* Clean Map Canvas (zero cluttered filter overlays inside) */}
      <div className="relative h-[480px] sm:h-[520px] w-full rounded-2xl overflow-hidden border border-slate-800 bg-[#0d1424]">
        <MapContainer center={center} zoom={11} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          key={mapStyle}
          attribution='&copy; OpenStreetMap contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          className={mapStyle === 'dark' ? 'fm-osm-tiles-dark' : ''}
        />

        <MapController points={activeRoutePoints} />

        {/* Map style toggle */}
        <button
          type="button"
          onClick={() => setMapStyle((s) => (s === 'dark' ? 'street' : 'dark'))}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1222]/92 px-3 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-md hover:bg-slate-800"
          style={{ zIndex: 450, position: 'absolute', top: 12, right: 78 }}
        >
          <Layers className="h-3.5 w-3.5 text-sky-400" />
          <span>{mapStyle === 'street' ? 'Dark' : 'Street'}</span>
        </button>

        {/* Routes: 'All' shows every truck; clicking a specific truck shows ONLY that truck */}
        {routes.map((rt, idx) => {
          const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
          const isAll = !selectedVehicleId;
          const isFocused = selectedVehicleId === rt.vehicle_id;
          if (!isAll && !isFocused) return null;
          const positions =
            rt.polyline && rt.polyline.length > 1
              ? rt.polyline
              : ([
                  [rt.depot_lat, rt.depot_lon],
                  ...rt.stops.map((s) => [s.lat, s.lon] as [number, number]),
                  [rt.depot_lat, rt.depot_lon],
                ] as [number, number][]);

          return (
            <React.Fragment key={rt.vehicle_id}>
              <Polyline
                positions={positions}
                pathOptions={{
                  color,
                  weight: isFocused ? 5.5 : 3.5,
                  opacity: isFocused ? 0.96 : 0.82,
                }}
                eventHandlers={{
                  click: () => onSelectVehicle(isFocused ? null : rt.vehicle_id),
                }}
              />

              {/* Show animated white flow ONLY on a focused single truck to keep map noise-free! */}
              {isFocused && (
                <Polyline
                  positions={positions}
                  pathOptions={{
                    color: '#FFFFFF',
                    weight: 2,
                    opacity: 0.9,
                    dashArray: '8 14',
                    className: 'fm-route-flow',
                  }}
                />
              )}

              {rt.stops.map((st, sIdx) => (
                <Marker
                  key={st.shipment_id}
                  position={[st.lat, st.lon]}
                  icon={makeStopIcon(sIdx + 1, color, isFocused, false)}
                  zIndexOffset={isFocused ? 500 : 100}
                >
                  <Tooltip direction="top" offset={[0, -10]}>
                    <span className="text-xs font-semibold">
                      {rt.vehicle_id} #{sIdx + 1}: {st.customer_name}
                    </span>
                  </Tooltip>
                  <Popup>
                    <div className="text-xs text-slate-900 space-y-0.5">
                      <div className="font-bold">{st.shipment_id} — {st.customer_name}</div>
                      <div>Truck: <b>{rt.vehicle_id}</b> | Stop #{sIdx + 1}</div>
                      <div>Load: {st.weight_kg} kg | {st.volume_m3} m³</div>
                      <div>Priority: {st.priority} | Leg: {st.leg_km} km</div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </React.Fragment>
          );
        })}

        {/* Pending orders before optimization */}
        {routes.length === 0 &&
          shipments.map((s) => (
            <Marker key={s.id} position={[s.lat, s.lon]} icon={makeDotIcon('#2563EB', 11)}>
              <Tooltip>{s.id}: {s.customer_name} ({s.weight_kg} kg)</Tooltip>
            </Marker>
          ))}

        {/* Unassigned orders (clear red dot) */}
        {shipments
          .filter((s) => unassignedIds.includes(s.id))
          .map((s) => (
            <Marker key={`un-${s.id}`} position={[s.lat, s.lon]} icon={makeDotIcon('#EF4444', 15)} zIndexOffset={600}>
              <Tooltip>UNASSIGNED: {s.id} ({s.customer_name})</Tooltip>
            </Marker>
          ))}

        {/* Approved Road Alerts (distinct amber diamond !) */}
        {alerts
          .filter((a) => a.approved)
          .map((a) => (
            <Marker key={`alr-${a.id}`} position={[a.lat, a.lon]} icon={makeAlertIcon()} zIndexOffset={700}>
              <Tooltip direction="top">Alert · {a.area}: {a.title}</Tooltip>
            </Marker>
          ))}

        {/* Depots / Hubs (distinct navy-and-amber pill) */}
        {depots.map((d) => (
          <Marker key={d.id} position={[d.lat, d.lon]} icon={makeDepotIcon(d.id, d.active)} zIndexOffset={800}>
            <Popup>
              <div className="text-xs text-slate-900">
                <div className="font-bold">{d.name}</div>
                <div>{d.area} · {d.active ? 'OPEN' : 'CLOSED'}</div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Clear Shape-Coded Bottom Legend */}
      <div
        className="pointer-events-none flex flex-wrap items-center gap-3.5 rounded-xl border border-slate-700/80 bg-[#0b1222]/92 px-3 py-1.5 text-[11px] font-semibold text-slate-200 shadow-lg backdrop-blur-md"
        style={{ position: 'absolute', left: 12, bottom: 12, zIndex: 450 }}
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] bg-[#0F172A] border-2 border-[#F59E0B]" /> Hub
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-[#2563EB] border-2 border-white" /> Stop #
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-[#EF4444] border-2 border-white" /> Unassigned
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rotate-45 bg-[#F59E0B] border border-[#0F172A]" /> Alert
        </span>
      </div>
      </div>
    </div>
  );
};
