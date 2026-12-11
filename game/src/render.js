// Paints the pass on a 1280x720 canvas: the ASCII map, the HUD panel naming
// the seed, the region, the quest, the clue and the gear, the message log,
// and the title and outcome screens. In the Dark Hollow without a torch the
// climber sees only a few tiles around them; with a torch, much further.
import { FONT_BIG, FONT_HUD, FONT_MAP, FONT_TITLE, GEAR, HUD, LOG, MAP, PALETTE, QUESTS, REGION_NAMES, VIEW } from './config.js';
import { regionAt } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE_COLORS = {
  '#': PALETTE.wall,
  '.': PALETTE.floor,
  ',': PALETTE.scree,
  '+': PALETTE.gate,
  '~': PALETTE.chasm,
  i: PALETTE.ice,
  S: PALETTE.shrine,
};

const GEAR_COLORS = { rope: PALETTE.rope, torch: PALETTE.torch, crampons: PALETTE.crampons, cloak: PALETTE.cloak };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function fit() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();

  function text(str, x, y, color, font = FONT_HUD) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(str, x, y);
  }

  function drawTopBar(state) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, VIEW.width, 24);
    const region = regionAt(state.player.x, state.player.y);
    text('WHEN THE MOUNTAIN CALLS', 8, 17, PALETTE.accent, 'bold 13px monospace');
    text(`seed ${state.seed}`, 300, 17, PALETTE.muted);
    text(region >= 0 ? `Region ${region + 1}/9: ${REGION_NAMES[region]}` : '', 420, 17, PALETTE.text);
    text(`HP ${state.player.hp}`, 1080, 17, state.player.hp <= 5 ? PALETTE.danger : PALETTE.text);
    text(`turn ${state.turns}`, 1180, 17, PALETTE.muted);
  }

  function lit(state, x, y) {
    const region = regionAt(state.player.x, state.player.y);
    if (region !== 6) return true;
    const radius = state.gear.torch ? 9 : 3;
    return Math.max(Math.abs(x - state.player.x), Math.abs(y - state.player.y)) <= radius;
  }

  function drawMap(state) {
    ctx.font = FONT_MAP;
    ctx.textBaseline = 'top';
    for (let y = 0; y < MAP.rows; y += 1) {
      for (let x = 0; x < MAP.cols; x += 1) {
        const px = MAP.x0 + x * MAP.tileW;
        const py = MAP.y0 + y * MAP.tileH;
        if (!lit(state, x, y)) {
          ctx.fillStyle = '#0a0f18';
          ctx.fillRect(px, py, MAP.tileW, MAP.tileH);
          continue;
        }
        const t = state.map[y][x];
        ctx.fillStyle = t === '#' ? '#101826' : '#16222f';
        ctx.fillRect(px, py, MAP.tileW, MAP.tileH);
        ctx.fillStyle = TILE_COLORS[t] || PALETTE.text;
        ctx.fillText(t === 'S' ? 'S' : t, px + 2, py + 1);
      }
    }
    // Items, enemies and the climber, drawn over the floor.
    for (const it of state.items) {
      if (!lit(state, it.x, it.y)) continue;
      const color = it.kind === 'gear' ? GEAR_COLORS[it.gear] : it.kind === 'relic' ? PALETTE.relic : PALETTE.herb;
      ctx.fillStyle = color;
      ctx.fillText(it.glyph, MAP.x0 + it.x * MAP.tileW + 2, MAP.y0 + it.y * MAP.tileH + 1);
    }
    for (const e of state.enemies) {
      if (!lit(state, e.x, e.y)) continue;
      ctx.fillStyle = { g: PALETTE.goat, w: PALETTE.wolf, b: PALETTE.bat, B: PALETTE.beast }[e.type];
      ctx.fillText(e.glyph, MAP.x0 + e.x * MAP.tileW + 2, MAP.y0 + e.y * MAP.tileH + 1);
    }
    const p = state.player;
    ctx.fillStyle = PALETTE.player;
    ctx.fillText('@', MAP.x0 + p.x * MAP.tileW + 2, MAP.y0 + p.y * MAP.tileH + 1);
    // Snow, once the pass has shifted: it falls where the climber has been.
    if (state.snow) {
      ctx.fillStyle = PALETTE.snow;
      for (let i = 0; i < 36; i += 1) {
        const sx = (i * 37 + state.turns * 3) % MAP.cols;
        const sy = (i * 53 + state.turns * 2) % MAP.rows;
        if (state.map[sy][sx] !== '#') ctx.fillText('*', MAP.x0 + sx * MAP.tileW + 2, MAP.y0 + sy * MAP.tileH + 1);
      }
    }
  }

  function wrap(str, width) {
    const words = str.split(' ');
    const lines = [''];
    for (const word of words) {
      if ((lines[lines.length - 1] + ' ' + word).trim().length > width) lines.push(word);
      else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + word).trim();
    }
    return lines;
  }

  function drawHUD(state) {
    const x = HUD.x;
    let y = 44;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x - 8, 30, HUD.width + 16, 612);
    text('— THE PASS —', x, y, PALETTE.accent, 'bold 13px monospace'); y += 22;
    text(`Seed: ${state.seed}`, x, y, PALETTE.text); y += 18;
    const region = regionAt(state.player.x, state.player.y);
    text(`Region: ${region + 1}/9`, x, y, PALETTE.text); y += 18;
    if (region >= 0) {
      for (const line of wrap(REGION_NAMES[region], 24)) { text(line, x, y, PALETTE.muted); y += 16; }
    }
    y += 8;
    text('— QUEST —', x, y, PALETTE.accent, 'bold 13px monospace'); y += 22;
    for (const line of wrap(state.quest.name, 24)) { text(line, x, y, PALETTE.text); y += 16; }
    y += 4;
    for (const line of wrap(state.relicTaken ? 'Relic in hand: return home to Pine Gate.' : `Seek ${state.quest.target}.`, 24)) { text(line, x, y, PALETTE.muted); y += 16; }
    y += 8;
    text('— CLUE —', x, y, PALETTE.accent, 'bold 13px monospace'); y += 22;
    if (state.clue) {
      for (const line of wrap(state.clue, 24)) { text(line, x, y, PALETTE.text); y += 16; }
    } else {
      text('None yet. The shrine', x, y, PALETTE.muted); y += 16;
      text('stone in the Old', x, y, PALETTE.muted); y += 16;
      text('Shrine knows.', x, y, PALETTE.muted); y += 16;
    }
    y += 8;
    text('— GEAR —', x, y, PALETTE.accent, 'bold 13px monospace'); y += 22;
    for (const g of GEAR) {
      const has = state.gear[g.id];
      text(`${has ? '[x]' : '[ ]'} ${g.name}`, x, y, has ? GEAR_COLORS[g.id] : PALETTE.muted); y += 18;
    }
    y += 8;
    text('— HEALTH —', x, y, PALETTE.accent, 'bold 13px monospace'); y += 22;
    const hp = Math.max(0, state.player.hp);
    ctx.fillStyle = '#2a3444';
    ctx.fillRect(x, y, 132, 12);
    ctx.fillStyle = hp <= 5 ? PALETTE.danger : PALETTE.player;
    ctx.fillRect(x, y, Math.round(132 * (hp / 20)), 12);
    text(`${hp}/20`, x + 140, y + 11, PALETTE.text); y += 28;
    text(`Turns: ${state.turns}`, x, y, PALETTE.text); y += 18;
    text(`Regions seen: ${state.visited.size}/9`, x, y, PALETTE.text); y += 18;
    if (state.shifted) { text('The pass has shifted.', x, y, PALETTE.accent); y += 18; }
    y += 12;
    text('Move: arrows/WASD', x, y, PALETTE.muted); y += 16;
    text('Diagonals: QEZC', x, y, PALETTE.muted); y += 16;
    text('Wait: .  New: N', x, y, PALETTE.muted); y += 16;
  }

  function drawLog(state) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 648, VIEW.width, 72);
    const lines = state.log.slice(-LOG.lines);
    lines.forEach((line, i) => text(line.slice(0, 150), LOG.x, LOG.y + i * 20, i === lines.length - 1 ? PALETTE.text : PALETTE.muted));
  }

  function panel(title, lines, accent) {
    const w = 720;
    const h = 120 + lines.length * 24;
    const x = (VIEW.width - w) / 2;
    const y = (VIEW.height - h) / 2;
    ctx.fillStyle = 'rgba(10, 15, 24, 0.88)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    text(title, x + 32, y + 56, accent, FONT_BIG);
    lines.forEach((line, i) => text(line, x + 32, y + 96 + i * 24, PALETTE.text, '15px monospace'));
  }

  function drawTitle(state) {
    drawMap(state);
    drawHUD(state);
    drawLog(state);
    panel('WHEN THE MOUNTAIN CALLS', [
      'An ASCII roguelike of the mountain pass.',
      '',
      `Seed ${state.seed}  ·  Quest: ${state.quest.name}`,
      `Seek ${state.quest.target}. Gear gates the way:`,
      'rope crosses the crevasse, torch lights the dark,',
      'crampons cross the ice, the cloak endures the wind.',
      '',
      'Move with arrows or WASD (QEZC for diagonals). Bump',
      'a beast to fight it. Walk over gear to take it.',
      '',
      'Press any key to begin.   ·   A game by vedreal, original ASCII art.',
    ], PALETTE.accent);
  }

  function drawOver(state) {
    drawMap(state);
    drawHUD(state);
    drawLog(state);
    const title = state.won ? 'THE MOUNTAIN IS YOURS' : 'YOU DIED';
    const lines = [
      state.won ? `Quest complete: ${state.quest.name}.` : `You died, ${state.cause || 'the mountain'}.`,
      '',
      `Turns: ${state.turns}   ·   Regions seen: ${state.visited.size}/9   ·   Gear found: ${Object.values(state.gear).filter(Boolean).length}/4`,
      state.relicTaken ? 'The Sun Relic was in your hands.' : state.clue ? 'You had read the shrine stone.' : 'The shrine stone was never read.',
      '',
      'Press R to climb again (same seed), N for a new mountain.',
      'A game by vedreal, original ASCII art.',
    ];
    panel(title, lines, state.won ? PALETTE.accent : PALETTE.danger);
  }

  return {
    draw(state, screen) {
      ctx.fillStyle = PALETTE.backdrop;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.textBaseline = 'top';
      drawTopBar(state);
      if (screen === SCREEN_TITLE) drawTitle(state);
      else if (screen === SCREEN_OVER) drawOver(state);
      else {
        drawMap(state);
        drawHUD(state);
        drawLog(state);
      }
    },
  };
}
