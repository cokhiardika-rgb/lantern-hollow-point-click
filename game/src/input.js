// Pointer and keyboard input for a point-and-click game. Clicks are queued as logical
// points and taken once by the loop, so a click between two frames is never lost and
// never counted twice; the hovered point is always the latest one, for the hotspot
// highlight and the pointer cursor. Keys 1/2/3 activate the three hotspots, R restarts.

import { HOTSPOTS } from './config.js';

export const ACTION_START = 1;

export function createInput(canvas, toLogical) {
  const clicks = [];
  let hover = null;
  let actions = 0;
  let keyHotspot = -1;

  function updateHover(clientX, clientY) {
    const p = toLogical(clientX, clientY);
    hover = { x: p.x, y: p.y };
  }

  canvas.addEventListener('pointermove', (event) => updateHover(event.clientX, event.clientY));
  canvas.addEventListener('pointerdown', (event) => {
    updateHover(event.clientX, event.clientY);
    const p = toLogical(event.clientX, event.clientY);
    clicks.push(p);
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_START;
      event.preventDefault();
    } else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      if (!event.repeat) keyHotspot = Number(event.code.slice(-1)) - 1;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_START;
    }
  });

  return {
    /** The latest hovered point in logical coordinates, or null before any pointer move. */
    hover() {
      return hover;
    },
    /** The clicked points since the last call, in logical coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** The index of a hotspot a number key asked for since the last call, or -1. */
    takeKeyHotspot() {
      const taken = keyHotspot;
      keyHotspot = -1;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The hotspot at a logical point, or null. */
    hotspotAt(x, y) {
      for (const h of HOTSPOTS) if (Math.hypot(x - h.x, y - h.y) <= h.r) return h;
      return null;
    },
  };
}
