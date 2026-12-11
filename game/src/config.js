// Every tuning number, name and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
//
// The mountain pass is a 76x34 tile map: a 3x3 grid of regions, each 24x10
// floor tiles, separated by one-tile walls and joined by gates. Regions are
// numbered 1 to 9, row by row, top-left to bottom-right.

export const VIEW = { width: 1280, height: 720 };
export const MAP = { cols: 76, rows: 34, tileW: 14, tileH: 18, x0: 8, y0: 30 };
export const HUD = { x: 1080, width: 192 };
export const LOG = { x: 8, y: 656, lines: 3 };

export const REGION_NAMES = [
  "Pine Gate", "Scree Slope", "Shepherd's Hut",
  "Frozen Tarn", "Old Shrine", "Windy Col",
  "Dark Hollow", "Eagle's Perch", "The Summit",
];

// Region floor rectangles: [x0, y0, x1, y1] inclusive, in tile coordinates.
export const REGIONS = [
  [1, 1, 24, 10], [26, 1, 49, 10], [51, 1, 74, 10],
  [1, 12, 24, 21], [26, 12, 49, 21], [51, 12, 74, 21],
  [1, 23, 24, 32], [26, 23, 49, 32], [51, 23, 74, 32],
];

export const QUESTS = [
  { id: 'relic', name: 'Recover the Sun Relic', target: 'the Sun Relic on the Summit', gear: 'rope', gearName: 'rope' },
  { id: 'curse', name: 'Break the Curse of the White Peak', target: 'the shrine in the Old Shrine', gear: 'torch', gearName: 'torch' },
  { id: 'beast', name: 'Drive out the Beast of the Pass', target: 'the Beast on the Summit', gear: 'rope', gearName: 'rope' },
];

export const GEAR = [
  { id: 'rope', glyph: 'r', name: 'Rope', note: 'cross the crevasse' },
  { id: 'torch', glyph: 't', name: 'Torch', note: 'light the Dark Hollow' },
  { id: 'crampons', glyph: 'c', name: 'Crampons', note: 'cross the ice' },
  { id: 'cloak', glyph: 'k', name: 'Warm Cloak', note: 'endure the Windy Col' },
];

export const PLAYER = { hp: 20, attack: 5 };

export const ENEMIES = {
  goat: { glyph: 'g', name: 'mountain goat', hp: 6, dmg: 1 },
  wolf: { glyph: 'w', name: 'wolf', hp: 10, dmg: 2 },
  bat: { glyph: 'b', name: 'cave bat', hp: 4, dmg: 1 },
  beast: { glyph: 'B', name: 'the Beast', hp: 20, dmg: 2 },
};

export const PALETTE = {
  backdrop: '#0d1420',
  panel: '#131e2e',
  wall: '#55627a',
  floor: '#22303f',
  scree: '#2b3a4d',
  gate: '#a8873f',
  ice: '#7dd3fc',
  chasm: '#0e7490',
  shrine: '#f2c94c',
  relic: '#fbbf24',
  player: '#4ade80',
  goat: '#d6c9a8',
  wolf: '#f87171',
  bat: '#c084fc',
  beast: '#ef4444',
  torch: '#fb923c',
  rope: '#d6a05a',
  crampons: '#93c5fd',
  cloak: '#a78bfa',
  herb: '#34d399',
  text: '#e2e8f0',
  muted: '#94a3b8',
  accent: '#f2c94c',
  danger: '#f87171',
  snow: '#cbd5e1',
};

export const FONT_MAP = '16px monospace';
export const FONT_HUD = '13px monospace';
export const FONT_TITLE = 'bold 44px monospace';
export const FONT_BIG = 'bold 28px monospace';
