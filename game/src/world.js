// The mountain pass: nine connected regions, one seeded quest, gear that
// gates danger, and a pass that changes under the climber's feet.
//
// Regions are numbered 1 to 9, row by row. The player starts in region 1
// (Pine Gate) and the Summit is region 9. Gear: rope crosses the crevasse
// into the Summit, torch lights the Dark Hollow, crampons cross the ice of
// the Frozen Tarn, the warm cloak endures the Windy Col. The true clue is
// carved on the shrine stone in region 5 (Old Shrine): it names the real
// quest target and the gear it takes. Once the climber pushes deep or
// gathers three pieces of gear, the pass shifts: a rockfall seals one gate
// and a goat trail opens another, so the way back is not the way in.
import { ENEMIES, GEAR, MAP, PLAYER, QUESTS, REGIONS, REGION_NAMES } from './config.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;

export function createWorld(random, seed) {
  const world = {
    state: null,
    reset(newSeed) {
      this.state = build(random, newSeed ?? seed);
    },
  };
  world.reset();
  return world;
}

function build(random, seed) {
  const cols = MAP.cols;
  const rows = MAP.rows;
  const map = [];
  for (let y = 0; y < rows; y += 1) map.push(new Array(cols).fill('#'));

  // Carve the nine region floors.
  for (let i = 0; i < 9; i += 1) {
    const [x0, y0, x1, y1] = REGIONS[i];
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) map[y][x] = '.';
    }
  }
  // Scree in the Scree Slope, ice on the Frozen Tarn.
  for (let i = 0; i < 40; i += 1) {
    const [x0, y0, x1, y1] = REGIONS[1];
    map[y0 + random.int(y1 - y0 + 1)][x0 + random.int(x1 - x0 + 1)] = ',';
  }
  for (let i = 0; i < 55; i += 1) {
    const [x0, y0, x1, y1] = REGIONS[3];
    map[y0 + random.int(y1 - y0 + 1)][x0 + random.int(x1 - x0 + 1)] = 'i';
  }

  // Gates between neighbouring regions. The gate into the Summit (region 9,
  // from region 8) is a crevasse, crossed only with a rope.
  const gates = [];
  const hPairs = [[0, 1, 25], [1, 2, 50], [3, 4, 25], [4, 5, 50], [6, 7, 25], [7, 8, 50]];
  for (const [a, b, x] of hPairs) {
    const [, y0, , y1] = REGIONS[a];
    const gy = y0 + random.int(y1 - y0 + 1);
    const chasm = a === 7 && b === 8;
    map[gy][x] = chasm ? '~' : '+';
    gates.push({ x, y: gy, between: [a, b], kind: chasm ? 'chasm' : 'gate' });
  }
  const vPairs = [[0, 3, 11], [1, 4, 11], [2, 5, 11], [3, 6, 22], [4, 7, 22], [5, 8, 22]];
  for (const [a, b, y] of vPairs) {
    const [x0, , x1] = REGIONS[a];
    const gx = x0 + random.int(x1 - x0 + 1);
    map[y][gx] = '+';
    gates.push({ x: gx, y, between: [a, b], kind: 'gate' });
  }
  // A second gate between regions 1 and 2, an alternate way east.
  const gy2 = 1 + random.int(10);
  map[gy2][25] = '+';
  gates.push({ x: 25, y: gy2, between: [0, 1], kind: 'gate' });

  // The shrine stone stands in the Old Shrine (region 5).
  const shrine = { x: 37, y: 16 };
  map[shrine.y][shrine.x] = 'S';

  const quest = QUESTS[seed % QUESTS.length];
  const state = {
    seed,
    map,
    gates,
    shrine,
    quest,
    player: { x: 12, y: 5, hp: PLAYER.hp },
    enemies: [],
    items: [],
    gear: { rope: false, torch: false, crampons: false, cloak: false },
    clue: null,
    turns: 0,
    visited: new Set([0]),
    shifted: false,
    snow: false,
    over: false,
    won: false,
    cause: null,
    relicTaken: false,
    log: [`Seed ${seed}. Quest: ${quest.name}.`],
  };

  const freeFloor = (region) => {
    const [x0, y0, x1, y1] = REGIONS[region];
    for (let tries = 0; tries < 200; tries += 1) {
      const x = x0 + random.int(x1 - x0 + 1);
      const y = y0 + random.int(y1 - y0 + 1);
      const t = map[y][x];
      if (t !== '.' && t !== ',') continue;
      if (state.items.some((it) => it.x === x && it.y === y)) continue;
      if (state.enemies.some((e) => e.x === x && e.y === y)) continue;
      if (x === state.player.x && y === state.player.y) continue;
      return { x, y };
    }
    return { x: x0, y: y0 };
  };

  // Gear, one piece per region on the way up.
  const gearSpots = [1, 2, 3, 4];
  for (let i = 0; i < GEAR.length; i += 1) {
    const spot = freeFloor(gearSpots[i]);
    state.items.push({ ...spot, kind: 'gear', gear: GEAR[i].id, glyph: GEAR[i].glyph });
  }
  // Healing herbs, scattered.
  for (let i = 0; i < 5; i += 1) {
    const spot = freeFloor(random.int(8));
    state.items.push({ ...spot, kind: 'herb', glyph: 'h' });
  }
  // The relic waits on the Summit for the relic quest.
  if (quest.id === 'relic') {
    const spot = freeFloor(8);
    state.items.push({ ...spot, kind: 'relic', glyph: 'R' });
  }

  const spawn = (region, type) => {
    const spot = freeFloor(region);
    const base = ENEMIES[type];
    state.enemies.push({ ...spot, type, glyph: base.glyph, name: base.name, hp: base.hp, dmg: base.dmg });
  };
  spawn(0, 'goat'); spawn(1, 'goat'); spawn(2, 'goat');
  spawn(4, 'wolf'); spawn(5, 'wolf'); spawn(6, 'wolf');
  spawn(6, 'bat'); spawn(7, 'bat');
  if (quest.id === 'beast') {
    const spot = freeFloor(8);
    state.enemies.push({ ...spot, type: 'beast', glyph: 'B', name: 'the Beast', hp: 20, dmg: 2 });
  } else {
    spawn(8, 'wolf'); spawn(8, 'wolf');
  }

  return state;
}

export function regionAt(x, y) {
  for (let i = 0; i < 9; i += 1) {
    const [x0, y0, x1, y1] = REGIONS[i];
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return i;
  }
  return -1;
}

function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return '#';
  return state.map[y][x];
}

function enemyAt(state, x, y) {
  return state.enemies.find((e) => e.x === x && e.y === y) || null;
}

function itemAt(state, x, y) {
  return state.items.find((it) => it.x === x && it.y === y) || null;
}

function log(state, message) {
  state.log.push(message);
  if (state.log.length > 40) state.log.shift();
}

const CLUES = {
  relic: 'The stone reads: THE SUN RELIC SLEEPS ON THE SUMMIT, BEYOND THE CREVASSE. BRING A ROPE.',
  curse: 'The stone reads: THE CURSE BREAKS WHERE THE TORCH BURNS AT THE SHRINE. BRING LIGHT.',
  beast: 'The stone reads: THE BEAST LAIRS ON THE SUMMIT, BEYOND THE CREVASSE. BRING A ROPE, AND NERVE.',
};

/** Can the player step onto (x, y)? Enemies are handled by the caller. */
export function canEnter(state, x, y) {
  const t = tileAt(state, x, y);
  if (t === '#') return { ok: false, why: null };
  if (t === '~' && !state.gear.rope) return { ok: false, why: 'A crevasse blocks the way. You need a rope.' };
  if (t === 'i' && !state.gear.crampons) return { ok: false, why: 'The ice is too slick without crampons.' };
  return { ok: true, why: null };
}

function gearCount(state) {
  return Object.values(state.gear).filter(Boolean).length;
}

/** The pass shifts: a rockfall seals the gate between regions 4 and 5, and a
 * goat trail opens a second gate between regions 2 and 5. Snow begins. */
function shiftPass(state) {
  if (state.shifted) return;
  state.shifted = true;
  state.snow = true;
  const seal = state.gates.find((g) => g.between[0] === 3 && g.between[1] === 4 && g.kind === 'gate');
  if (seal) state.map[seal.y][seal.x] = '#';
  const [x0, , x1] = REGIONS[1];
  let gx = x0 + 2;
  while (gx <= x1 && state.map[11][gx] !== '#') gx += 1;
  if (gx > x1) gx = x0 + 2;
  state.map[11][gx] = '+';
  state.gates.push({ x: gx, y: 11, between: [1, 4], kind: 'gate' });
  log(state, 'The mountain groans. A rockfall seals the old way; a goat trail opens below. Snow begins to fall.');
}

function enemiesAct(state, random) {
  const p = state.player;
  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    const e = state.enemies[i];
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    if (dist === 1) {
      p.hp -= e.dmg;
      state.cause = `a ${e.name}'s attack`;
      log(state, `The ${e.name} hits you for ${e.dmg}.`);
      continue;
    }
    let step = null;
    if (dist <= 7) {
      const tries = Math.abs(dx) >= Math.abs(dy)
        ? [[Math.sign(dx), 0], [0, Math.sign(dy)]]
        : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
      for (const [sx, sy] of tries) {
        const nx = e.x + sx;
        const ny = e.y + sy;
        if (tileAt(state, nx, ny) !== '#' && !enemyAt(state, nx, ny) && !(nx === p.x && ny === p.y)) {
          step = [sx, sy];
          break;
        }
      }
    } else {
      const d = DIRS[random.int(4)];
      const nx = e.x + d[0];
      const ny = e.y + d[1];
      if (tileAt(state, nx, ny) !== '#' && !enemyAt(state, nx, ny) && !(nx === p.x && ny === p.y)) step = d;
    }
    if (step) {
      e.x += step[0];
      e.y += step[1];
    }
  }
}

function checkEnd(state) {
  if (state.player.hp <= 0) {
    state.over = true;
    state.won = false;
    if (!state.cause) state.cause = 'the mountain';
    log(state, `You died, ${state.cause}. The mountain keeps you.`);
    return EVENT_OVER;
  }
  return EVENT_NONE;
}

/**
 * One player turn: move (dx, dy) or wait (0, 0). Bumping an enemy attacks
 * it. Returns EVENT_OVER when the run ends.
 */
export function stepTurn(state, random, dx, dy) {
  if (state.over) return EVENT_OVER;
  const p = state.player;
  if (dx !== 0 || dy !== 0) {
    const nx = p.x + dx;
    const ny = p.y + dy;
    const foe = enemyAt(state, nx, ny);
    if (foe) {
      foe.hp -= PLAYER.attack;
      log(state, `You strike the ${foe.name} for ${PLAYER.attack}.`);
      if (foe.hp <= 0) {
        log(state, `The ${foe.name} falls.`);
        state.enemies.splice(state.enemies.indexOf(foe), 1);
        if (foe.type === 'beast') {
          state.over = true;
          state.won = true;
          log(state, 'The Beast is driven from the pass! The mountain is yours.');
          return EVENT_OVER;
        }
      }
    } else {
      const enter = canEnter(state, nx, ny);
      if (!enter.ok) {
        if (enter.why) log(state, enter.why);
        return EVENT_NONE;
      }
      p.x = nx;
      p.y = ny;
      const region = regionAt(nx, ny);
      if (region >= 0 && !state.visited.has(region)) {
        state.visited.add(region);
        log(state, `Region ${region + 1}: ${REGION_NAMES[region]}.`);
      }
      const item = itemAt(state, nx, ny);
      if (item) {
        state.items.splice(state.items.indexOf(item), 1);
        if (item.kind === 'gear') {
          state.gear[item.gear] = true;
          const def = GEAR.find((g) => g.id === item.gear);
          log(state, `You take the ${def.name} (${def.note}).`);
        } else if (item.kind === 'herb') {
          p.hp = Math.min(PLAYER.hp, p.hp + 5);
          log(state, 'You chew mountain herbs and recover 5 health.');
        } else if (item.kind === 'relic') {
          state.relicTaken = true;
          log(state, 'You lift the Sun Relic! Now carry it home to Pine Gate.');
        }
      }
      // The shrine stone: read the true clue, or break the curse.
      if (nx === state.shrine.x && ny === state.shrine.y) {
        if (state.quest.id === 'curse' && state.gear.torch) {
          state.over = true;
          state.won = true;
          log(state, 'Torchlight falls on the stone. The curse breaks like ice in spring!');
          return EVENT_OVER;
        }
        if (!state.clue) {
          state.clue = CLUES[state.quest.id];
          log(state, state.clue);
        }
      }
      // The relic is home only when carried back to Pine Gate.
      if (state.relicTaken && region === 0) {
        state.over = true;
        state.won = true;
        log(state, 'The Sun Relic is home in Pine Gate. The pass is safe again.');
        return EVENT_OVER;
      }
    }
  }
  state.turns += 1;
  // The pass shifts once the climber pushes deep or gathers gear.
  if (!state.shifted && (regionAt(p.x, p.y) >= 5 || gearCount(state) >= 3)) shiftPass(state);
  enemiesAct(state, random);
  // The Windy Col bites without a warm cloak.
  if (regionAt(p.x, p.y) === 5 && !state.gear.cloak) {
    p.hp -= 1;
    state.cause = 'the cold wind of the Col';
    log(state, 'The wind on the Col bites through you. (-1)');
  }
  return checkEnd(state);
}

/** Breadth-first path for the autopilot, through tiles the player can enter. */
export function findPath(state, sx, sy, tx, ty) {
  const key = (x, y) => y * MAP.cols + x;
  const prev = new Map();
  const queue = [[sx, sy]];
  prev.set(key(sx, sy), null);
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) {
      const steps = [];
      let cur = [x, y];
      while (prev.get(key(cur[0], cur[1]))) {
        const [px, py] = prev.get(key(cur[0], cur[1]));
        steps.unshift([cur[0] - px, cur[1] - py]);
        cur = [px, py];
      }
      return steps;
    }
    for (const [dx, dy] of DIRS.slice(0, 4)) {
      const nx = x + dx;
      const ny = y + dy;
      if (prev.has(key(nx, ny))) continue;
      if (!canEnter(state, nx, ny).ok) continue;
      if (enemyAt(state, nx, ny)) continue;
      prev.set(key(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  return null;
}
