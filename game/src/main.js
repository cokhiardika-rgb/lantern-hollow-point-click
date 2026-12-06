// Boot and the one loop: clicks are read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between three screens:
// title, play and won.
//
// ?seed=N fixes the stars and fireflies. ?shot=start|play|catch|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_PICKUP, EVENT_WIN, SCREEN_PLAY } from './world.js';
import { ACTION_START, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// Debug/test handle: live state for the CDP play-test harness.
window.__lh = world.state;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = world.state.screen;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function react(events) {
    if (events & EVENT_WIN) {
      audio.win();
      announce('The hollow glows again. You win.');
    } else if (events & EVENT_PICKUP) {
      audio.pickup();
      announce(world.state.dialogue.text);
    } else if (events) {
      audio.click();
      announce(world.state.dialogue.text);
    }
  }

  function handleClicks() {
    for (const p of input.takeClicks()) {
      audio.unlock();
      const before = world.state.screen;
      const events = world.click(p.x, p.y);
      screen = world.state.screen;
      if (before !== screen && screen === SCREEN_PLAY) announce('Playing. Light the lantern post.');
      react(events);
    }
    const keyIndex = input.takeKeyHotspot();
    if (keyIndex >= 0 && keyIndex < 3) {
      const ids = ['well', 'lantern', 'bush'];
      const spots = { well: [285, 225], lantern: [650, 175], bush: [985, 220] };
      const [x, y] = spots[ids[keyIndex]];
      audio.unlock();
      react(world.click(x, y));
      screen = world.state.screen;
    }
    if (input.takeActions() & ACTION_START) {
      audio.unlock();
      if (world.state.screen === SCREEN_WON) {
        world.reset();
        world.start();
        screen = SCREEN_PLAY;
        announce('Playing. Light the lantern post.');
      } else if (world.state.screen !== SCREEN_PLAY) {
        world.start();
        screen = SCREEN_PLAY;
        announce('Playing. Light the lantern post.');
      } else {
        world.reset();
        world.start();
        screen = SCREEN_PLAY;
        announce('Playing. Light the lantern post.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    // Hovered hotspot, for its highlight and the pointer cursor.
    const hover = input.hover();
    if (hover) {
      const h = world.hotspotAt(hover.x, hover.y);
      world.state.hover = h ? h.id : null;
      canvas.style.cursor = h ? 'pointer' : 'default';
    }
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world.state, world.state.screen);
  }

  announce('Lantern Hollow. Click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
