// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by a small autopilot that walks
// the shortest path to its next objective, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
//
//   start: the title screen over the fresh pass.
//   play:  a careful climber gathers gear, reads the shrine stone, and is
//          caught mid-pass with the mountain already shifted behind them.
//   end:   a reckless climber walks into the Windy Col without a cloak and
//          waits in the cold until the run ends, as a hurried player is.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { findPath, stepTurn } from './world.js';

const PLAY_TURNS = 260;

/** The next square to step to on the path to (tx, ty), or null. */
function nextStep(state, tx, ty) {
  const p = state.player;
  if (p.x === tx && p.y === ty) return null;
  const path = findPath(state, p.x, p.y, tx, ty);
  if (!path || path.length === 0) return null;
  return path[0];
}

/** Walk toward (tx, ty) one turn; attack a beast that blocks the way. */
function walkToward(state, random, tx, ty) {
  const p = state.player;
  // A beast beside the climber gets fought first, never sidestepped: the
  // pathfinder would route around it forever while it keeps hitting.
  const beside = state.enemies.find((e) => Math.abs(e.x - p.x) + Math.abs(e.y - p.y) === 1);
  if (beside) {
    stepTurn(state, random, beside.x - p.x, beside.y - p.y);
    return true;
  }
  const step = nextStep(state, tx, ty);
  if (!step) {
    // No path: a beast may be standing in the only way through. Fight it.
    const foe = state.enemies.find((e) => Math.abs(e.x - p.x) + Math.abs(e.y - p.y) === 1);
    if (!foe) return false;
    stepTurn(state, random, foe.x - p.x, foe.y - p.y);
    return true;
  }
  const foe = state.enemies.find((e) => e.x === p.x + step[0] && e.y === p.y + step[1]);
  if (foe) {
    stepTurn(state, random, step[0], step[1]);
    return true;
  }
  stepTurn(state, random, step[0], step[1]);
  return true;
}

function nearestOfKind(state, kind) {
  const p = state.player;
  let best = null;
  let bestLen = Infinity;
  for (const it of state.items) {
    if (it.kind !== kind) continue;
    const path = findPath(state, p.x, p.y, it.x, it.y);
    if (path && path.length < bestLen) {
      best = it;
      bestLen = path.length;
    }
  }
  return best;
}

function nearestGear(state) {
  return nearestOfKind(state, 'gear');
}

function gearCount(state) {
  return Object.values(state.gear).filter(Boolean).length;
}

/** A careful climb: heal when hurt, read the shrine stone once geared up,
 * gather every piece of gear, then push toward the quest. */
function carefulClimb(state, random) {
  let guard = 0;
  while (guard < 600 && state.turns < PLAY_TURNS && !state.over) {
    guard += 1;
    // Hurt and herbs in reach: heal first, so the climb survives the pass.
    if (state.player.hp <= 10) {
      const herb = nearestOfKind(state, 'herb');
      if (herb && walkToward(state, random, herb.x, herb.y)) continue;
    }
    // Two pieces of gear in hand: detour to the shrine stone for the clue.
    if (gearCount(state) >= 2 && !state.clue) {
      if (walkToward(state, random, state.shrine.x, state.shrine.y)) continue;
      // The shrine cannot be reached yet: keep gathering gear instead.
    }
    const gear = nearestGear(state);
    if (gear) {
      if (!walkToward(state, random, gear.x, gear.y)) break;
      continue;
    }
    if (!state.clue) {
      if (!walkToward(state, random, state.shrine.x, state.shrine.y)) break;
      continue;
    }
    // Mid-pass: push toward the Summit until the turn budget is spent.
    const target = state.quest.id === 'relic'
      ? state.items.find((it) => it.kind === 'relic')
      : null;
    const tx = target ? target.x : 62;
    const ty = target ? target.y : 16;
    if (!walkToward(state, random, tx, ty)) break;
    // Stop once the pass has shifted and the climber is deep in it.
    const region = Math.floor((state.player.y - 1) / 11) * 3 + Math.floor((state.player.x - 1) / 25);
    if (state.shifted && state.turns >= 100 && region >= 4) break;
  }
}

/** A reckless climb: straight for the Windy Col with no cloak, then wait. */
function recklessClimb(state, random) {
  let guard = 0;
  while (guard < 200 && !state.over) {
    guard += 1;
    const p = state.player;
    if (p.x >= 51 && p.x <= 74 && p.y >= 12 && p.y <= 21) {
      stepTurn(state, random, 0, 0);
      continue;
    }
    if (!walkToward(state, random, 62, 16)) break;
  }
  let wait = 0;
  while (!state.over && wait < 60) {
    wait += 1;
    stepTurn(state, random, 0, 0);
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world, random) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    carefulClimb(state, random);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    recklessClimb(state, random);
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}
