// Screenshot presets behind ?shot=start|play|end. Each one plays the REAL rules
// forward from a fresh seeded grid — the frame is what a short game really looks
// like, and the same seed always gives the same frame. No fake UI is ever drawn.
import { newGrid, refillGrid, findWordsOnGrid, ensureChainable } from './grid.js';
import { newChain, submitWord, requiredLetter } from './chain.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_RESULTS } from './render.js';

/** Deterministic RNG so every screenshot run stages the same game. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Weave up to `count` words by the real rules, reshuffling when the chain stalls.
 * Returns the number of words actually woven.
 */
function autoWeave(state, count, rng) {
  let woven = 0;
  for (let tries = 0; tries < 40 && woven < count; tries += 1) {
    const need = requiredLetter(state.chain);
    const options = findWordsOnGrid(state.grid)
      .filter((o) => (need === null || o.word[0] === need) && o.word.length >= 3)
      .sort((a, b) => b.word.length - a.word.length);
    if (options.length === 0) {
      state.grid = newGrid(rng);
      continue;
    }
    const pick = options[Math.floor(rng() * Math.min(3, options.length))];
    const usedGolden = pick.path.some(([r, c]) => state.grid[r][c].golden);
    const result = submitWord(state.chain, pick.word, usedGolden);
    if (!result.ok) { state.grid = newGrid(rng); continue; }
    state.grid = refillGrid(state.grid, pick.path, rng);
    ensureChainable(state.grid, requiredLetter(state.chain), new Set(state.chain.words.map((w) => w.word)), rng);
    woven += 1;
  }
  return woven;
}

/**
 * Set `state` to the named scene and return the screen, timer and feedback to show.
 * start: title screen over a fresh grid. play: mid-game, chain of 3+, a partial
 * path in progress, 74 seconds left. end: results screen after a full round.
 */
export function stageShot(name, state) {
  const rng = mulberry32(20261206);
  state.grid = newGrid(rng);
  state.chain = newChain();
  state.path = [];
  if (name === 'play') {
    autoWeave(state, 3, rng);
    state.secondsLeft = 74;
    // A partial path in progress, so the frame reads as mid-action.
    const need = requiredLetter(state.chain);
    const options = findWordsOnGrid(state.grid)
      .filter((o) => o.word[0] === need && o.word.length >= 4);
    if (options.length > 0) state.path = options[0].path.slice(0, 2);
    const last = state.chain.words[state.chain.words.length - 1];
    return {
      screen: SCREEN_PLAY,
      secondsLeft: state.secondsLeft,
      feedback: last
        ? { text: `Woven! ${last.word} +${last.points} (chain ×${last.multiplier.toFixed(2)})`, kind: 'good' }
        : { text: '', kind: '' },
    };
  }
  if (name === 'end') {
    autoWeave(state, 6, rng);
    state.secondsLeft = 0;
    return { screen: SCREEN_RESULTS, secondsLeft: 0, feedback: { text: '', kind: '' } };
  }
  state.secondsLeft = 120;
  return { screen: SCREEN_TITLE, secondsLeft: 120, feedback: { text: '', kind: '' } };
}
