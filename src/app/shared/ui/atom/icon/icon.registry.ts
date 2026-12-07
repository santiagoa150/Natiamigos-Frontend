/**
 * IconNode describes one SVG primitive of an icon. Icons are drawn on a 24x24 grid with a stroke,
 * following the Lucide icon set (ISC license, https://lucide.dev).
 */
export type IconNode =
  | { tag: 'path'; d: string }
  | { tag: 'circle'; cx: number; cy: number; r: number }
  | { tag: 'rect'; x: number; y: number; width: number; height: number; rx: number }
  | { tag: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { tag: 'polyline'; points: string };

const path = (d: string): IconNode => ({ tag: 'path', d });
const circle = (cx: number, cy: number, r: number): IconNode => ({ tag: 'circle', cx, cy, r });
const rect = (x: number, y: number, width: number, height: number, rx: number): IconNode => ({
  tag: 'rect',
  x,
  y,
  width,
  height,
  rx,
});
const line = (x1: number, y1: number, x2: number, y2: number): IconNode => ({
  tag: 'line',
  x1,
  y1,
  x2,
  y2,
});

/**
 * ICONS maps a kebab-case icon key (the same keys the API returns for modules) to its SVG primitives.
 * Unknown keys fall back to FALLBACK_ICON.
 */
export const ICONS: Readonly<Record<string, readonly IconNode[]>> = {
  'log-out': [
    path('m16 17 5-5-5-5'),
    path('M21 12H9'),
    path('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'),
  ],
  menu: [line(4, 6, 20, 6), line(4, 12, 20, 12), line(4, 18, 20, 18)],
  x: [path('M18 6 6 18'), path('m6 6 12 12')],
  eye: [
    path(
      'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0',
    ),
    circle(12, 12, 3),
  ],
  'eye-off': [
    path(
      'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49',
    ),
    path('M14.084 14.158a3 3 0 0 1-4.242-4.242'),
    path(
      'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143',
    ),
    path('m2 2 20 20'),
  ],
  mail: [rect(2, 4, 20, 16, 2), path('m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7')],
  lock: [rect(3, 11, 18, 11, 2), path('M7 11V7a5 5 0 0 1 10 0v4')],
  'circle-alert': [circle(12, 12, 10), line(12, 8, 12, 12), line(12, 16, 12.01, 16)],
  info: [circle(12, 12, 10), path('M12 16v-4'), path('M12 8h.01')],
  'arrow-big-up': [path('M9 18v-6H5l7-7 7 7h-4v6H9z')],
  'arrow-right': [path('M5 12h14'), path('m12 5 7 7-7 7')],
  loader: [path('M21 12a9 9 0 1 1-6.219-8.56')],
  'panel-left': [rect(3, 3, 18, 18, 2), path('M9 3v18')],
  users: [
    path('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'),
    circle(9, 7, 4),
    path('M22 21v-2a4 4 0 0 0-3-3.87'),
    path('M16 3.13a4 4 0 0 1 0 7.75'),
  ],
  coins: [
    circle(8, 8, 6),
    path('M18.09 10.37A6 6 0 1 1 10.34 18'),
    path('M7 6h1v4'),
    path('m16.71 13.88.7.71-2.82 2.82'),
  ],
  calendar: [path('M8 2v4'), path('M16 2v4'), rect(3, 4, 18, 18, 2), path('M3 10h18')],
  'trending-up': [
    { tag: 'polyline', points: '22 7 13.5 15.5 8.5 10.5 2 17' },
    { tag: 'polyline', points: '16 7 22 7 22 13' },
  ],
  'layout-grid': [
    rect(3, 3, 7, 7, 1),
    rect(14, 3, 7, 7, 1),
    rect(14, 14, 7, 7, 1),
    rect(3, 14, 7, 7, 1),
  ],
  'chevron-down': [path('m6 9 6 6 6-6')],
  'chevron-left': [path('m15 18-6-6 6-6')],
  copy: [rect(8, 8, 14, 14, 2), path('M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2')],
  'file-plus': [
    path('M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z'),
    path('M14 2v4a2 2 0 0 0 2 2h4'),
    path('M9 15h6'),
    path('M12 18v-6'),
  ],
  plus: [path('M5 12h14'), path('M12 5v14')],
  check: [path('M20 6 9 17l-5-5')],
  'circle-check': [circle(12, 12, 10), path('m9 12 2 2 4-4')],
  'chevron-right': [path('m9 18 6-6-6-6')],
  search: [circle(11, 11, 8), path('m21 21-4.3-4.3')],
  'file-spreadsheet': [
    path('M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z'),
    path('M14 2v4a2 2 0 0 0 2 2h4'),
    path('M8 13h2'),
    path('M14 13h2'),
    path('M8 17h2'),
    path('M14 17h2'),
  ],
  'list-checks': [
    path('m3 17 2 2 4-4'),
    path('m3 7 2 2 4-4'),
    path('M13 6h8'),
    path('M13 12h8'),
    path('M13 18h8'),
  ],
  printer: [
    path('M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2'),
    path('M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6'),
    rect(6, 14, 12, 8, 1),
  ],
  pencil: [
    path(
      'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
    ),
    path('m15 5 4 4'),
  ],
  'user-plus': [
    path('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'),
    circle(9, 7, 4),
    line(19, 8, 19, 14),
    line(22, 11, 16, 11),
  ],
  wallet: [
    path(
      'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1',
    ),
    path('M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4'),
  ],
  history: [
    path('M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'),
    path('M3 3v5h5'),
    path('M12 7v5l4 2'),
  ],
  'refresh-cw': [
    path('M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8'),
    path('M21 3v5h-5'),
    path('M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16'),
    path('M8 16H3v5'),
  ],
  sheet: [
    rect(3, 3, 18, 18, 2),
    line(3, 9, 21, 9),
    line(3, 15, 21, 15),
    line(9, 9, 9, 21),
    line(15, 9, 15, 21),
  ],
  'piggy-bank': [
    path(
      'M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z',
    ),
    path('M16 10h.01'),
    path('M2 8v1a2 2 0 0 0 2 2h1'),
  ],
};

export const FALLBACK_ICON = 'layout-grid';
