// Every tuning number and colour in one place. The playfield is a fixed 1280x480 logical
// area — the same size as the screenshots — so the frame a screenshot takes is the frame
// the player sees, with no letterboxing. The renderer scales it to the window.

export const FIELD = { width: 1280, height: 480 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The three bands of the frame: painted scene, dialogue bar, inventory strip. */
export const BANDS = { scene: 330, dialogue: 396, inventory: 480 };

/** Where Wren's feet stand, and how fast she walks toward a clicked spot. */
export const WREN = { groundY: 322, height: 78, walkSpeed: 170 };

/** The three hotspots: id, label, centre and click radius, in logical coordinates. */
export const HOTSPOTS = [
  { id: 'well', label: 'Old Well', x: 285, y: 225, r: 82 },
  { id: 'lantern', label: 'Lantern Post', x: 650, y: 175, r: 84 },
  { id: 'bush', label: 'Firefly Bush', x: 985, y: 220, r: 86 },
];

/** Inventory slots, in logical coordinates (drawn in the strip at the frame's bottom). */
export const SLOTS = [
  { id: 'key', label: 'Brass Key', x: 152, y: 430, size: 60 },
  { id: 'jar', label: 'Firefly Jar', x: 262, y: 430, size: 60 },
];

export const PALETTE = {
  backdrop: '#14101f',
  skyTop: '#241d4d',
  skyMid: '#6e3f66',
  skyLow: '#d97e4a',
  moon: '#f6eac6',
  hillFar: '#3a2f52',
  hillNear: '#2c4632',
  ground: '#243b2a',
  path: '#8a6b4a',
  panel: '#1d1830',
  panelEdge: '#c9a86a',
  text: '#f2ead8',
  muted: '#b9aec4',
  gold: '#e8b64c',
  teal: '#2e6f6a',
  wellStone: '#8d8578',
  wellWood: '#6b4a2f',
  bush: '#2f5d33',
  bushLight: '#4a7d46',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
