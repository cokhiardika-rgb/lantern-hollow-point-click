// The game's rules and state, with no drawing and no browser in it: Wren, the three
// hotspots, the two inventory objects, the dialogue line and the win. click() takes a point
// in logical coordinates and returns what happened as bit flags, so the caller can react
// (sounds, announcements) without the world knowing about screens or sound.

import { BANDS, FIELD, HOTSPOTS, SLOTS, WREN } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_WIN = 2;
export const EVENT_CLICK = 4;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WON = 'won';

export const DIALOGUE = {
  intro: 'The hollow is dark tonight. The old lantern has gone out, and the path home is black.',
  keyFound: 'Something glints at the bottom of the well… a brass key, cold and heavy!',
  wellAgain: 'Just cold water down there now. The key is safe in my satchel.',
  jarCaught: 'Fireflies! My jar glows like a little star caught in glass.',
  bushAgain: 'The fireflies are safe in my jar, humming their warm light.',
  lanternDark: 'The lantern is dark. It needs a light of its own to burn again.',
  lanternReady: 'My fireflies could light this lantern. One more click to let them go.',
  lanternLit: 'The hollow glows again — I did it! The path home is lit.',
  lanternBurning: 'It burns bright and warm. The hollow feels like home again.',
  keyLook: 'Brass Key — cold, heavy, and it smells of well water.',
  jarLook: 'Firefly Jar — warm light hums inside the glass.',
};

function dist(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2);
}

export function createWorld(random) {
  // Fixed scenery dressing, drawn from the seed: stars, fireflies, grass tufts.
  const stars = [];
  for (let i = 0; i < 70; i += 1) stars.push({ x: random() * FIELD.width, y: random() * 150, r: 0.6 + random() * 1.4, tw: random() * Math.PI * 2 });
  const fireflies = [];
  for (let i = 0; i < 14; i += 1) {
    fireflies.push({
      bx: 985 + (random() - 0.5) * 130,
      by: 200 + (random() - 0.5) * 70,
      amp: 8 + random() * 16,
      speed: 0.5 + random() * 1.1,
      phase: random() * Math.PI * 2,
    });
  }
  const tufts = [];
  for (let i = 0; i < 26; i += 1) tufts.push({ x: random() * FIELD.width, y: 296 + random() * 26, s: 0.7 + random() * 0.8 });

  const state = {
    screen: SCREEN_TITLE,
    time: 0,
    wren: { x: 640, targetX: 640, facing: 1, bob: 0 },
    hasKey: false,
    hasJar: false,
    lanternReady: false,
    lanternLit: false,
    selected: null,
    hover: null,
    dialogue: { speaker: 'Wren', text: DIALOGUE.intro },
    stars,
    fireflies,
    tufts,
  };

  function reset() {
    state.screen = SCREEN_TITLE;
    state.time = 0;
    state.wren.x = 640;
    state.wren.targetX = 640;
    state.wren.facing = 1;
    state.hasKey = false;
    state.hasJar = false;
    state.lanternReady = false;
    state.lanternLit = false;
    state.selected = null;
    state.hover = null;
    state.dialogue = { speaker: 'Wren', text: DIALOGUE.intro };
  }

  function start() {
    state.screen = SCREEN_PLAY;
    state.dialogue = { speaker: 'Wren', text: DIALOGUE.intro };
  }

  function hotspotAt(x, y) {
    for (const h of HOTSPOTS) if (dist(x, y, h.x, h.y) <= h.r) return h;
    return null;
  }

  function slotAt(x, y) {
    for (const s of SLOTS) {
      if (x >= s.x - s.size / 2 && x <= s.x + s.size / 2 && y >= s.y - s.size / 2 && y <= s.y + s.size / 2) return s;
    }
    return null;
  }

  function useHotspot(h) {
    // Wren walks to a step beside the hotspot, so she stays visible next to it
    // instead of standing behind its label.
    state.wren.targetX = h.x - 70;
    state.wren.facing = state.wren.targetX >= state.wren.x ? 1 : -1;
    if (h.id === 'well') {
      if (!state.hasKey) {
        state.hasKey = true;
        state.dialogue = { speaker: 'Wren', text: DIALOGUE.keyFound };
        return EVENT_PICKUP;
      }
      state.dialogue = { speaker: 'Wren', text: DIALOGUE.wellAgain };
      return EVENT_CLICK;
    }
    if (h.id === 'bush') {
      if (!state.hasJar) {
        state.hasJar = true;
        state.dialogue = { speaker: 'Wren', text: DIALOGUE.jarCaught };
        return EVENT_PICKUP;
      }
      state.dialogue = { speaker: 'Wren', text: DIALOGUE.bushAgain };
      return EVENT_CLICK;
    }
    // Lantern Post.
    if (state.lanternLit) {
      state.dialogue = { speaker: 'Wren', text: DIALOGUE.lanternBurning };
      return EVENT_CLICK;
    }
    if (!state.hasJar) {
      state.dialogue = { speaker: 'Wren', text: DIALOGUE.lanternDark };
      return EVENT_CLICK;
    }
    if (!state.lanternReady) {
      state.lanternReady = true;
      state.dialogue = { speaker: 'Wren', text: DIALOGUE.lanternReady };
      return EVENT_CLICK;
    }
    state.lanternLit = true;
    state.screen = SCREEN_WON;
    state.dialogue = { speaker: 'Wren', text: DIALOGUE.lanternLit };
    return EVENT_WIN;
  }

  /**
   * One click in logical coordinates. On the title screen any click starts the game; on
   * the win screen any click restarts it. In play, inventory slots describe their object,
   * hotspots act, and bare ground just walks Wren over.
   */
  function click(x, y) {
    if (state.screen === SCREEN_TITLE) {
      start();
      return EVENT_CLICK;
    }
    if (state.screen === SCREEN_WON) {
      reset();
      start();
      return EVENT_CLICK;
    }
    if (y >= BANDS.dialogue) {
      const slot = slotAt(x, y);
      if (slot) {
        if (slot.id === 'key' && state.hasKey) {
          state.selected = 'key';
          state.dialogue = { speaker: 'Brass Key', text: DIALOGUE.keyLook };
        } else if (slot.id === 'jar' && state.hasJar) {
          state.selected = 'jar';
          state.dialogue = { speaker: 'Firefly Jar', text: DIALOGUE.jarLook };
        } else {
          state.selected = null;
        }
        return EVENT_CLICK;
      }
      state.selected = null;
      return 0;
    }
    const hotspot = hotspotAt(x, y);
    if (hotspot) return useHotspot(hotspot);
    state.wren.targetX = Math.min(FIELD.width - 40, Math.max(40, x));
    state.wren.facing = state.wren.targetX >= state.wren.x ? 1 : -1;
    state.selected = null;
    return 0;
  }

  /** One fixed step: the clock runs, Wren walks toward her target, nothing else moves. */
  function step(dt) {
    state.time += dt;
    const wren = state.wren;
    const dx = wren.targetX - wren.x;
    if (Math.abs(dx) > 2) {
      const move = Math.sign(dx) * Math.min(Math.abs(dx), WREN.walkSpeed * dt);
      wren.x += move;
      wren.facing = Math.sign(dx);
      wren.bob = (wren.bob + dt * 10) % (Math.PI * 2);
    } else {
      wren.bob = 0;
    }
  }

  reset();
  return { state, reset, start, step, click, hotspotAt, slotAt };
}
