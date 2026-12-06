// Drawing only: the world's state and the current screen in, pixels out. The 1280x480
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is painted in code — gradients, layered silhouettes and shapes —
// no image files, no network. Text is canvas text for the dialogue bar and the panels.

import { BANDS, FIELD, FONT, HOTSPOTS, PALETTE, SLOTS, WREN } from './config.js';
import { SCREEN_TITLE, SCREEN_WON } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Window (client) coordinates to logical playfield coordinates. */
  function toLogical(clientX, clientY) {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) * ratio - view.x) / view.scale,
      y: ((clientY - rect.top) * ratio - view.y) / view.scale,
    };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${bold ? 'bold ' : ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const sky = context.createLinearGradient(0, 0, 0, BANDS.scene);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, BANDS.scene);
    // Moon, upper right, with a soft halo.
    const halo = context.createRadialGradient(1120, 66, 8, 1120, 66, 90);
    halo.addColorStop(0, 'rgba(246, 234, 198, 0.55)');
    halo.addColorStop(1, 'rgba(246, 234, 198, 0)');
    context.fillStyle = halo;
    context.fillRect(1020, -34, 200, 200);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(1120, 66, 30, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(203, 186, 140, 0.7)';
    context.beginPath();
    context.arc(1110, 58, 6, 0, Math.PI * 2);
    context.arc(1130, 74, 4, 0, Math.PI * 2);
    context.fill();
    // Stars, twinkling with the clock so a staged shot is still deterministic.
    for (const s of state.stars) {
      context.fillStyle = `rgba(242, 234, 216, ${0.35 + 0.45 * (0.5 + 0.5 * Math.sin(state.time * 1.6 + s.tw))})`;
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHills() {
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, 268);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.quadraticCurveTo(x + 40, 218 + 18 * Math.sin(x / 160), x + 80, 268);
    }
    context.lineTo(FIELD.width, BANDS.scene);
    context.lineTo(0, BANDS.scene);
    context.closePath();
    context.fill();
    // Near hill and ground.
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.ellipse(400, 352, 520, 62, 0, Math.PI, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(980, 356, 480, 56, 0, Math.PI, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, 296, FIELD.width, BANDS.scene - 296);
    // Dirt path from the frame's bottom to the lantern post.
    context.fillStyle = PALETTE.path;
    context.beginPath();
    context.moveTo(596, BANDS.scene);
    context.quadraticCurveTo(620, 300, 646, 288);
    context.lineTo(668, 288);
    context.quadraticCurveTo(690, 302, 706, BANDS.scene);
    context.closePath();
    context.fill();
  }

  function drawWell() {
    const cx = 285;
    // Wooden A-frame posts and roof.
    context.fillStyle = PALETTE.wellWood;
    context.fillRect(cx - 62, 168, 12, 96);
    context.fillRect(cx + 50, 168, 12, 96);
    context.beginPath();
    context.moveTo(cx - 84, 176);
    context.lineTo(cx, 128);
    context.lineTo(cx + 84, 176);
    context.closePath();
    context.fillStyle = '#7d5a38';
    context.beginPath();
    context.moveTo(cx - 92, 180);
    context.lineTo(cx, 124);
    context.lineTo(cx + 92, 180);
    context.lineTo(cx + 76, 180);
    context.lineTo(cx, 140);
    context.lineTo(cx - 76, 180);
    context.closePath();
    context.fill();
    // Rope and bucket.
    context.strokeStyle = '#d8c9a3';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(cx, 172);
    context.lineTo(cx, 216);
    context.stroke();
    context.fillStyle = '#5a4632';
    context.fillRect(cx - 14, 216, 28, 20);
    // Stone cylinder.
    context.fillStyle = PALETTE.wellStone;
    roundRect(context, cx - 58, 238, 116, 62, 10);
    context.fill();
    context.strokeStyle = 'rgba(40, 32, 24, 0.55)';
    context.lineWidth = 2;
    for (const y of [258, 278]) {
      context.beginPath();
      context.moveTo(cx - 56, y);
      context.lineTo(cx + 56, y);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(cx - 18, 240);
    context.lineTo(cx - 18, 298);
    context.moveTo(cx + 20, 240);
    context.lineTo(cx + 20, 298);
    context.stroke();
    // Dark mouth of the well.
    context.fillStyle = '#171226';
    context.beginPath();
    context.ellipse(cx, 242, 48, 10, 0, 0, Math.PI * 2);
    context.fill();
  }

  function drawBush(state) {
    const cx = 985;
    const cy = 228;
    context.fillStyle = PALETTE.bush;
    const blobs = [[-52, 18, 40], [-18, -6, 46], [22, -2, 44], [54, 16, 38], [0, 22, 42], [-38, 34, 30], [36, 34, 30]];
    for (const [dx, dy, r] of blobs) {
      context.beginPath();
      context.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.bushLight;
    for (const [dx, dy, r] of [[-24, -14, 14], [18, -10, 12], [44, 8, 10], [-48, 8, 9]]) {
      context.beginPath();
      context.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      context.fill();
    }
    // Fireflies, drifting on the clock; fewer once some are caught in the jar.
    const shown = state.hasJar ? state.fireflies.slice(0, 5) : state.fireflies;
    for (const f of shown) {
      const x = f.bx + Math.sin(state.time * f.speed + f.phase) * f.amp;
      const y = f.by + Math.cos(state.time * f.speed * 0.8 + f.phase) * f.amp * 0.5;
      const glow = context.createRadialGradient(x, y, 1, x, y, 14);
      glow.addColorStop(0, 'rgba(255, 224, 130, 0.9)');
      glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
      context.fillStyle = glow;
      context.fillRect(x - 14, y - 14, 28, 28);
      context.fillStyle = '#ffe082';
      context.beginPath();
      context.arc(x, y, 2.6, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawLanternPost(state) {
    const cx = 650;
    // Post and crossbar.
    context.fillStyle = '#3a2c22';
    context.fillRect(cx - 6, 96, 12, 206);
    context.fillRect(cx - 34, 96, 68, 10);
    context.fillStyle = '#54402c';
    context.fillRect(cx - 40, 92, 80, 6);
    // Hanging lantern.
    const gy = 138;
    context.strokeStyle = '#d8c9a3';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx, 106);
    context.lineTo(cx, 118);
    context.stroke();
    const lit = state.lanternLit;
    const ready = state.lanternReady;
    if (lit) {
      const glow = context.createRadialGradient(cx, gy, 4, cx, gy, 150);
      glow.addColorStop(0, 'rgba(255, 196, 90, 0.75)');
      glow.addColorStop(1, 'rgba(255, 196, 90, 0)');
      context.fillStyle = glow;
      context.fillRect(cx - 150, gy - 150, 300, 300);
    } else if (ready) {
      const glow = context.createRadialGradient(cx, gy, 2, cx, gy, 46);
      glow.addColorStop(0, 'rgba(255, 224, 130, 0.5)');
      glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
      context.fillStyle = glow;
      context.fillRect(cx - 46, gy - 46, 92, 92);
    }
    context.fillStyle = '#2a2118';
    roundRect(context, cx - 18, gy - 18, 36, 44, 6);
    context.fill();
    context.fillStyle = lit ? '#ffd97a' : ready ? '#8a7a4a' : '#2a2438';
    roundRect(context, cx - 12, gy - 12, 24, 30, 4);
    context.fill();
    context.fillStyle = '#c9a86a';
    context.fillRect(cx - 20, gy - 22, 40, 5);
    context.fillRect(cx - 16, gy + 26, 32, 4);
    if (lit) {
      // Warm pool of light on the ground.
      const pool = context.createRadialGradient(cx, 306, 4, cx, 306, 130);
      pool.addColorStop(0, 'rgba(255, 196, 90, 0.4)');
      pool.addColorStop(1, 'rgba(255, 196, 90, 0)');
      context.fillStyle = pool;
      context.beginPath();
      context.ellipse(cx, 308, 130, 22, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawWren(state) {
    const w = state.wren;
    const x = w.x;
    const bobY = w.bob === 0 ? 0 : -Math.abs(Math.sin(w.bob)) * 2.5;
    const feetY = WREN.groundY + bobY;
    const dir = w.facing;
    // Cloak.
    context.fillStyle = PALETTE.teal;
    context.beginPath();
    context.moveTo(x - 13, feetY - 56);
    context.quadraticCurveTo(x - 22, feetY - 20, x - 19, feetY - 2);
    context.quadraticCurveTo(x, feetY + 3, x + 19, feetY - 2);
    context.quadraticCurveTo(x + 22, feetY - 20, x + 13, feetY - 56);
    context.closePath();
    context.fill();
    context.fillStyle = '#25605b';
    context.beginPath();
    context.moveTo(x - 13, feetY - 56);
    context.quadraticCurveTo(x - 22, feetY - 20, x - 19, feetY - 2);
    context.lineTo(x - 8, feetY - 2);
    context.quadraticCurveTo(x - 12, feetY - 26, x - 7, feetY - 54);
    context.closePath();
    context.fill();
    // Boots.
    context.fillStyle = '#2a2118';
    context.fillRect(x - 14, feetY - 6, 11, 6);
    context.fillRect(x + 3, feetY - 6, 11, 6);
    // Hood and face.
    context.fillStyle = '#25605b';
    context.beginPath();
    context.arc(x, feetY - 64, 14, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8c39a';
    context.beginPath();
    context.arc(x + dir * 4, feetY - 63, 8.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#25605b';
    context.beginPath();
    context.arc(x + dir * 2, feetY - 67, 9, Math.PI * 0.9, Math.PI * 2.05);
    context.fill();
    context.fillStyle = '#241d33';
    context.beginPath();
    context.arc(x + dir * 6, feetY - 64, 1.4, 0, Math.PI * 2);
    context.fill();
    // Satchel.
    context.fillStyle = '#6b4a2f';
    context.fillRect(x - dir * 16 - 5, feetY - 34, 10, 12);
    // Hand lantern: it glows amber once the fireflies are caught.
    const hx = x + dir * 17;
    const hy = feetY - 30;
    context.strokeStyle = '#e8c39a';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x + dir * 8, feetY - 44);
    context.lineTo(hx, hy - 6);
    context.stroke();
    if (state.hasJar) {
      const glow = context.createRadialGradient(hx, hy, 1, hx, hy, 20);
      glow.addColorStop(0, 'rgba(255, 224, 130, 0.8)');
      glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
      context.fillStyle = glow;
      context.fillRect(hx - 20, hy - 20, 40, 40);
    }
    context.fillStyle = '#2a2118';
    roundRect(context, hx - 5, hy - 6, 10, 14, 2);
    context.fill();
    context.fillStyle = state.hasJar ? '#ffe082' : '#3a3348';
    context.fillRect(hx - 3, hy - 3, 6, 8);
  }

  function drawHotspotMarkers(state) {
    const pulse = 0.55 + 0.35 * Math.sin(state.time * 2.4);
    for (const h of HOTSPOTS) {
      const hovered = state.hover === h.id;
      context.strokeStyle = hovered ? '#ffe082' : `rgba(232, 182, 76, ${pulse})`;
      context.lineWidth = hovered ? 3 : 2;
      context.setLineDash([8, 7]);
      context.beginPath();
      context.ellipse(h.x, h.y, h.r * 0.82, h.r * 0.62, 0, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      // Sparkles on the ring.
      for (let i = 0; i < 3; i += 1) {
        const a = state.time * 0.7 + (i * Math.PI * 2) / 3;
        const sx = h.x + Math.cos(a) * h.r * 0.82;
        const sy = h.y + Math.sin(a) * h.r * 0.62;
        context.fillStyle = `rgba(255, 224, 130, ${0.5 + 0.5 * Math.sin(state.time * 3 + i)})`;
        context.beginPath();
        context.arc(sx, sy, 2.4, 0, Math.PI * 2);
        context.fill();
      }
      // Label tag under the hotspot.
      const label = h.label;
      context.font = `bold 15px ${FONT}`;
      const w = context.measureText(label).width + 20;
      const lx = h.x - w / 2;
      const ly = h.y + h.r * 0.62 + 6;
      context.fillStyle = 'rgba(23, 18, 38, 0.88)';
      roundRect(context, lx, ly, w, 24, 12);
      context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = 1;
      roundRect(context, lx, ly, w, 24, 12);
      context.stroke();
      text(label, h.x, ly + 17, 15, PALETTE.text, 'center', true);
    }
  }

  function drawGrass(state) {
    context.strokeStyle = '#3d6b3a';
    context.lineWidth = 2;
    for (const t of state.tufts) {
      context.beginPath();
      context.moveTo(t.x, t.y);
      context.lineTo(t.x - 3 * t.s, t.y - 9 * t.s);
      context.moveTo(t.x + 3, t.y);
      context.lineTo(t.x + 3 * t.s, t.y - 8 * t.s);
      context.moveTo(t.x + 6, t.y);
      context.lineTo(t.x + 8 * t.s, t.y - 6 * t.s);
      context.stroke();
    }
  }

  function drawKeyIcon(x, y, s) {
    context.save();
    context.translate(x, y);
    context.strokeStyle = '#e8b64c';
    context.lineWidth = s * 0.09;
    context.fillStyle = '#e8b64c';
    context.beginPath();
    context.arc(-s * 0.22, 0, s * 0.2, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(-s * 0.05, 0);
    context.lineTo(s * 0.38, 0);
    context.lineTo(s * 0.38, s * 0.16);
    context.lineTo(s * 0.26, s * 0.16);
    context.lineTo(s * 0.26, s * 0.08);
    context.lineTo(s * 0.14, s * 0.08);
    context.lineTo(s * 0.14, s * 0.18);
    context.lineTo(s * 0.02, s * 0.18);
    context.lineTo(s * 0.02, 0);
    context.stroke();
    context.restore();
  }

  function drawJarIcon(x, y, s, lit) {
    context.save();
    context.translate(x, y);
    if (lit) {
      const glow = context.createRadialGradient(0, 0, 1, 0, 0, s * 0.55);
      glow.addColorStop(0, 'rgba(255, 224, 130, 0.7)');
      glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
      context.fillStyle = glow;
      context.fillRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1);
    }
    context.fillStyle = lit ? 'rgba(255, 232, 150, 0.85)' : 'rgba(180, 200, 220, 0.35)';
    roundRect(context, -s * 0.26, -s * 0.24, s * 0.52, s * 0.48, s * 0.08);
    context.fill();
    context.strokeStyle = '#d8c9a3';
    context.lineWidth = 2;
    roundRect(context, -s * 0.26, -s * 0.24, s * 0.52, s * 0.48, s * 0.08);
    context.stroke();
    context.fillStyle = '#8a6b4a';
    context.fillRect(-s * 0.2, -s * 0.34, s * 0.4, s * 0.1);
    if (lit) {
      context.fillStyle = '#ffe082';
      for (const [dx, dy] of [[-0.12, 0.08], [0.1, -0.02], [0.02, 0.14]]) {
        context.beginPath();
        context.arc(dx * s, dy * s, 2.6, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();
  }

  function drawDialogue(state) {
    const x = 16;
    const y = BANDS.scene + 6;
    const w = FIELD.width - 32;
    const h = BANDS.dialogue - BANDS.scene - 12;
    context.fillStyle = 'rgba(29, 24, 48, 0.94)';
    roundRect(context, x, y, w, h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    roundRect(context, x, y, w, h, 10);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(`${state.dialogue.speaker}:`, x + 20, y + 24, 16, PALETTE.gold, 'left', true);
    text(state.dialogue.text, x + 20, y + 48, 20, PALETTE.text, 'left');
  }

  function drawInventory(state) {
    context.fillStyle = '#171226';
    context.fillRect(0, BANDS.dialogue, FIELD.width, FIELD.height - BANDS.dialogue);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, BANDS.dialogue, FIELD.width, 2);
    context.textBaseline = 'alphabetic';
    text('Satchel', 24, BANDS.dialogue + 46, 16, PALETTE.muted, 'left', true);
    for (const slot of SLOTS) {
      const owned = slot.id === 'key' ? state.hasKey : state.hasJar;
      const selected = state.selected === slot.id;
      const half = slot.size / 2;
      context.fillStyle = owned ? '#241d3d' : '#1d1830';
      roundRect(context, slot.x - half, slot.y - half, slot.size, slot.size, 8);
      context.fill();
      context.strokeStyle = selected ? '#ffe082' : owned ? PALETTE.panelEdge : 'rgba(185, 174, 196, 0.5)';
      context.lineWidth = selected ? 3 : 1.5;
      if (!owned) context.setLineDash([5, 4]);
      roundRect(context, slot.x - half, slot.y - half, slot.size, slot.size, 8);
      context.stroke();
      context.setLineDash([]);
      if (owned) {
        if (slot.id === 'key') drawKeyIcon(slot.x, slot.y - 6, 44);
        else drawJarIcon(slot.x, slot.y - 6, 44, true);
      } else {
        text('· · ·', slot.x, slot.y - 2, 18, PALETTE.muted, 'center');
      }
      text(slot.label, slot.x, slot.y + half + 14, 12, owned ? PALETTE.text : PALETTE.muted, 'center');
    }
    const goal = state.lanternLit
      ? 'The hollow glows again!'
      : state.hasJar
        ? 'Light the lantern post with the fireflies.'
        : state.hasKey
          ? 'Something glows in the bush — catch the fireflies.'
          : 'Find a light for the dark lantern.';
    text(goal, FIELD.width - 24, BANDS.dialogue + 30, 16, PALETTE.gold, 'right');
    text('Click a hotspot · keys 1 / 2 / 3 work too · R restarts', FIELD.width - 24, BANDS.dialogue + 56, 14, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const w = 640;
    const h = 150 + lines.length * 30;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2 - 20;
    context.fillStyle = 'rgba(23, 18, 38, 0.92)';
    roundRect(context, x, y, w, h, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(context, x, y, w, h, 14);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) text(lines[i], FIELD.width / 2, y + 104 + i * 30, 19, PALETTE.muted, 'center');
    text(prompt, FIELD.width / 2, y + h - 28, 20, PALETTE.gold, 'center');
  }

  /** Paint one frame: the painted scene, then the dialogue bar, the inventory strip, and a panel for title/win. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'alphabetic';
    drawSky(state);
    drawHills();
    drawWell();
    drawBush(state);
    drawLanternPost(state);
    drawGrass(state);
    if (screen !== SCREEN_TITLE) drawWren(state);
    if (screen !== SCREEN_TITLE) drawHotspotMarkers(state);
    if (state.lanternLit) {
      // The lit lantern warms the whole hollow.
      context.fillStyle = 'rgba(255, 180, 80, 0.10)';
      context.fillRect(0, 0, FIELD.width, BANDS.scene);
    }
    drawDialogue(state);
    drawInventory(state);
    if (screen === SCREEN_TITLE) {
      context.fillStyle = 'rgba(20, 16, 31, 0.45)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel('Lantern Hollow', ['One small keeper. One dark hollow. One lantern to light.'], 'Click to begin');
    } else if (screen === SCREEN_WON) {
      drawPanel('The Hollow Glows Again', ['Wren lit the lantern. The path home is lit.'], 'Click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
