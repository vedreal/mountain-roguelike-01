// Keyboard input for a turn-based game: each keypress queues one move or
// one action, and the loop takes one per frame, so holding a key walks
// step by step instead of teleporting.
const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  Q: [-1, -1], E: [1, -1], Z: [-1, 1], C: [1, 1],
};

export function createInput() {
  const queue = [];
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (MOVES[key]) {
      queue.push({ type: 'move', dx: MOVES[key][0], dy: MOVES[key][1] });
      event.preventDefault();
    } else if (key === '.') {
      queue.push({ type: 'move', dx: 0, dy: 0 });
      event.preventDefault();
    } else if (key === 'r' || key === 'R') {
      queue.push({ type: 'restart' });
    } else if (key === 'n' || key === 'N') {
      queue.push({ type: 'new' });
    } else if (key === ' ' || key === 'Enter') {
      queue.push({ type: 'confirm' });
      event.preventDefault();
    } else if (key.length === 1) {
      queue.push({ type: 'confirm' });
    }
  });
  return {
    take() {
      return queue.shift() || null;
    },
  };
}
