// Boot and the one loop: a turn-based game, so the loop takes at most one
// queued keypress per frame and the world advances one turn per keypress.
// The game moves between three screens: title, play, and over (won or dead).
//
// ?seed=N fixes the mountain. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createRandom } from './rng.js';
import { createWorld, stepTurn, EVENT_OVER } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random, seed);
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world, random);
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
  const input = createInput();
  let screen = SCREEN_TITLE;
  let currentSeed = seed;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce(`Playing. Quest: ${world.state.quest.name}.`);
  }

  function newMountain() {
    currentSeed = Math.floor(Math.random() * 4294967296);
    world.reset(currentSeed);
    screen = SCREEN_PLAY;
    announce(`A new mountain, seed ${currentSeed}. Quest: ${world.state.quest.name}.`);
  }

  function frame() {
    requestAnimationFrame(frame);
    const action = input.take();
    if (!action) {
      renderer.draw(world.state, screen);
      return;
    }
    if (screen === SCREEN_TITLE) {
      if (action.type === 'confirm' || action.type === 'move') startGame();
    } else if (screen === SCREEN_OVER) {
      if (action.type === 'restart') startGame();
      else if (action.type === 'new') newMountain();
    } else if (action.type === 'move') {
      const event = stepTurn(world.state, random, action.dx, action.dy);
      if (event & EVENT_OVER) {
        screen = SCREEN_OVER;
        announce(world.state.won
          ? `Victory. Quest complete in ${world.state.turns} turns.`
          : `You died, ${world.state.cause || 'the mountain'}, after ${world.state.turns} turns.`);
      }
    } else if (action.type === 'new') {
      newMountain();
    }
    renderer.draw(world.state, screen);
  }

  announce('When the Mountain Calls. Press any key to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
