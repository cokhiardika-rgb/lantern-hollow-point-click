// The screenshot scenes behind ?shot=start|play|catch|end. Each one plays the real rules
// forward from a fresh world, clicking the real hotspots in the order a player would, so
// the frame is what a short game really looks like and the same seed always gives the same
// frame. The clock is frozen at a fixed moment, so the fireflies and the sparkles sit
// still for the camera.
//
// start: both objects collected, Wren at the lantern post, one click from lighting it —
//   the cover: painted scene, character, three labelled hotspots, a dialogue line, and
//   an inventory strip with two objects.
// play: the brass key just fished from the well.
// catch: the fireflies just caught in the jar.
// end: the lantern lit, the hollow glowing, the win panel up.

import { SCREEN_PLAY, SCREEN_WON } from './world.js';

const SHOT_TIME = 2.5;

function act(world, hotspotId) {
  const spots = [
    { id: 'well', x: 285, y: 225 },
    { id: 'lantern', x: 650, y: 175 },
    { id: 'bush', x: 985, y: 220 },
  ];
  const spot = spots.find((s) => s.id === hotspotId);
  return world.click(spot.x, spot.y);
}

function settle(world, seconds) {
  // Walk Wren to her target and freeze the clock at the staged moment.
  for (let i = 0; i < Math.ceil(seconds * 60); i += 1) world.step(1 / 60);
  world.state.time = SHOT_TIME;
  world.state.wren.bob = 0;
}

/**
 * Set `world` to the named scene (start, play, catch or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  world.start();
  if (name === 'play') {
    act(world, 'well');
    settle(world, 2.5);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'catch') {
    act(world, 'well');
    act(world, 'bush');
    settle(world, 2.5);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    act(world, 'well');
    act(world, 'bush');
    act(world, 'lantern');
    act(world, 'lantern');
    settle(world, 2.5);
    return { screen: SCREEN_WON };
  }
  // start (the cover): key and jar collected, lantern primed but not yet lit.
  act(world, 'well');
  act(world, 'bush');
  act(world, 'lantern');
  settle(world, 2.5);
  return { screen: SCREEN_PLAY };
}
