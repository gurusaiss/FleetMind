import React from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Depot, Shipment, VehicleRoute } from '../types';

const ROUTE_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#A855F7', '#06B6D4',
  '#F97316', '#EC4899', '#22C55E', '#EAB308', '#6366F1',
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

export const RouteMap: React.FC<Props> = ({
  depots,
  shipments,
  routes,
  selectedVehicleId,
  unassignedIds,
  alerts = [],
  onSelectVehicle,
}) => {
  const center: [number, number] = depots.length
    ? [depots.reduce((a, d) => a + d.lat, 0) / depots.length, depots.reduce((a, d) => a + d.lon, 0) / depots.length]
    : [17.728, 83.275];

  return (
    <div className="h-[460px] w-full rounded-xl overflow-hidden border border-slate-800 bg-[#0d1424]">
      <MapContainer center={center} zoom={11} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {routes.map((rt, idx) => {
          const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
          const isSelected = !selectedVehicleId || selectedVehicleId === rt.vehicle_id;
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
                  weight: isSelected ? 4 : 2,
                  opacity: isSelected ? 0.92 : 0.18,
                }}
                eventHandlers={{
                  click: () => onSelectVehicle(selectedVehicleId === rt.vehicle_id ? null : rt.vehicle_id),
                }}
              />
              {rt.stops.map((st, sIdx) => (
                <CircleMarker
                  key={st.shipment_id}
                  center={[st.lat, st.lon]}
                  radius={isSelected ? 6 : 4}
                  pathOptions={{
                    color: '#0B1020',
                    weight: 1.5,
                    fillColor: color,
                    fillOpacity: isSelected ? 1 : 0.25,
                  }}
                >
                  <Tooltip direction="top" offset={[0, -4]}>
                    <span className="text-xs font-semibold">
                      {rt.vehicle_id} #{sIdx + 1}: {st.customer_name}
                    </span>
                  </Tooltip>
                  <Popup>
                    <div className="text-xs text-slate-900 space-y-0.5">
                      <div className="font-bold">{st.shipment_id} — {st.customer_name}</div>
                      <div>Vehicle: <b>{rt.vehicle_id}</b> | Stop #{sIdx + 1}</div>
                      <div>Weight: {st.weight_kg} kg | Vol: {st.volume_m3} m³</div>
                      <div>Priority: {st.priority} | Leg: {st.leg_km} km</div>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </React.Fragment>
          );
        })}

        {/* If no routes yet, still display pending shipments */}
        {routes.length === 0 &&
          shipments.map((s) => (
            <CircleMarker
              key={s.id}
              center={[s.lat, s.lon]}
              radius={5}
              pathOptions={{ color: '#0B1020', weight: 1, fillColor: '#94A3B8', fillOpacity: 0.9 }}
            >
              <Tooltip>{s.id}: {s.customer_name} ({s.weight_kg} kg)</Tooltip>
            </CircleMarker>
          ))}

        {/* Unassigned shipments highlighted red */}
        {shipments
          .filter((s) => unassignedIds.includes(s.id))
          .map((s) => (
            <CircleMarker
              key={`un-${s.id}`}
              center={[s.lat, s.lon]}
              radius={7}
              pathOptions={{ color: '#FFFFFF', weight: 2, fillColor: '#EF4444', fillOpacity: 1 }}
            >
              <Tooltip>UNASSIGNED: {s.id} ({s.customer_name})</Tooltip>
            </CircleMarker>
          ))}

        {/* Approved Road Alert markers */}
        {alerts
          .filter((a) => a.approved)
          .map((a) => (
            <CircleMarker
              key={`alr-${a.id}`}
              center={[a.lat, a.lon]}
              radius={8}
              pathOptions={{ color: '#FFFFFF', weight: 2, fillColor: '#F59E0B', fillOpacity: 0.95 }}
            >
              <Tooltip direction="top">⚠ {a.area}: {a.title}</Tooltip>
            </CircleMarker>
          ))}

        {/* Depot markers */}
        {depots.map((d) => (
          <CircleMarker
            key={d.id}
            center={[d.lat, d.lon]}
            radius={10}
            pathOptions={{
              color: '#F8FAFC',
              weight: 2.5,
              fillColor: d.active ? '#F59E0B' : '#64748B',
              fillOpacity: 1,
            }}
          >
            <Tooltip permanent direction="top" offset={[0, -8]}>
              <span className="text-[10px] font-bold">{d.id}</span>
            </Tooltip>
            <Popup>
              <div className="text-xs text-slate-900">
                <div className="font-bold">{d.name}</div>
                <div>{d.area} | Status: {d.active ? 'ACTIVE' : 'CLOSED'}</div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
};
