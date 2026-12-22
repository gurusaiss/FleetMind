/**
 * Single source of truth for the 8 distinct road geometries and 4
 * illustrative truck-to-route cinematic assignments in FleetMindIntro.
 * ViewBox coordinates: 1280 x 720 (16:9).
 */

export interface RouteDef {
  id: string;
  label: string;
  styleName: string;
  d: string;
  labelX: number;
  labelY: number;
  selected: boolean;
  truckId?: string;
  truckLabel?: string;
  color: string; // Electric Blue or Emerald when selected
  hotspotX: number;
  hotspotY: number;
}

export const ROUTES: RouteDef[] = [
  {
    id: 'R01',
    label: 'ROUTE 01',
    styleName: 'Long Straight Road',
    d: 'M 70 112 L 1210 112',
    labelX: 640,
    labelY: 96,
    selected: false,
    color: '#64748b',
    hotspotX: 70,
    hotspotY: 112,
  },
  {
    id: 'R02',
    label: 'ROUTE 02',
    styleName: 'Zigzag Road',
    d: 'M 105 215 L 300 165 L 445 255 L 620 168 L 795 258 L 975 172 L 1175 218',
    labelX: 445,
    labelY: 280,
    selected: true,
    truckId: 'T1',
    truckLabel: 'TRUCK 01',
    color: '#10B981', // Emerald
    hotspotX: 105,
    hotspotY: 215,
  },
  {
    id: 'R03',
    label: 'ROUTE 03',
    styleName: 'Circular Curved Road',
    d: 'M 250 355 C 250 185, 560 185, 560 355 C 560 525, 250 525, 250 355',
    labelX: 405,
    labelY: 218,
    selected: false,
    color: '#64748b',
    hotspotX: 250,
    hotspotY: 355,
  },
  {
    id: 'R04',
    label: 'ROUTE 04',
    styleName: 'S-Shaped Road',
    d: 'M 110 385 C 320 260, 480 510, 690 365 C 885 230, 1020 430, 1185 335',
    labelX: 690,
    labelY: 332,
    selected: true,
    truckId: 'T2',
    truckLabel: 'TRUCK 02',
    color: '#3B82F6', // Electric Blue (this one encounters the breakdown)
    hotspotX: 110,
    hotspotY: 385,
  },
  {
    id: 'R05',
    label: 'ROUTE 05',
    styleName: 'Multiple-Turn Road',
    d: 'M 170 500 L 170 430 L 380 430 L 380 520 L 610 520 L 610 445 L 860 445 L 860 530 L 1140 530',
    labelX: 380,
    labelY: 545,
    selected: false,
    color: '#64748b',
    hotspotX: 170,
    hotspotY: 500,
  },
  {
    id: 'R06',
    label: 'ROUTE 06',
    styleName: 'Branching Road',
    d: 'M 120 585 L 340 585 Q 420 585 480 535 L 650 470 Q 740 435 840 475 L 1160 565',
    labelX: 745,
    labelY: 446,
    selected: true,
    truckId: 'T3',
    truckLabel: 'TRUCK 03',
    color: '#10B981', // Emerald
    hotspotX: 120,
    hotspotY: 585,
  },
  {
    id: 'R07',
    label: 'ROUTE 07',
    styleName: 'Long Detour Road',
    d: 'M 80 645 Q 240 695 450 655 T 890 660 Q 1080 680 1200 600',
    labelX: 640,
    labelY: 682,
    selected: false,
    color: '#64748b',
    hotspotX: 80,
    hotspotY: 645,
  },
  {
    id: 'R08',
    label: 'ROUTE 08',
    styleName: 'Mixed Straight & Curved Road',
    d: 'M 1170 615 L 920 615 C 790 615, 760 515, 620 555 C 500 590, 410 645, 250 630 L 115 620',
    labelX: 930,
    labelY: 598,
    selected: true,
    truckId: 'T4',
    truckLabel: 'TRUCK 04',
    color: '#3B82F6', // Electric Blue
    hotspotX: 1170,
    hotspotY: 615,
  },
];

export const SELECTED_ROUTES = ROUTES.filter((r) => r.selected);

export interface SceneTiming {
  networkAwakens: [number, number]; // 0 - 4s
  trucksWaiting: [number, number];  // 4 - 8s
  routeSelection: [number, number]; // 8 - 12s
  breakdown: [number, number];      // 12 - 17s
  smokeFill: [number, number];      // 17 - 22s
  brandReveal: [number, number];    // 22 - 27s
  tagline: [number, number];        // 27 - 30s
  transitionOut: [number, number];  // 30 - 32s
  total: number;
}

export const TIMELINE: SceneTiming = {
  networkAwakens: [0, 4],
  trucksWaiting: [4, 8],
  routeSelection: [8, 12],
  breakdown: [12, 17],
  smokeFill: [17, 22],
  brandReveal: [22, 27],
  tagline: [27, 30],
  transitionOut: [30, 32],
  total: 32,
};

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function rangeProgress(t: number, start: number, end: number): number {
  return clamp01((t - start) / (end - start));
}

export function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - clamp01(x), 3);
}

export function easeInOutCubic(x: number): number {
  const c = clamp01(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}
