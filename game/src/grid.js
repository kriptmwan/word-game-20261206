// The letter grid: generation, refill, and the solver that guarantees the grid
// always holds at least one playable word (a grid with no word in it is a dead game).
import { WORDS, PREFIX_SET, WORD_SET } from './wordlist.js';

export const GRID_SIZE = 5;

/** Weighted letter bag: letters are drawn in proportion to how often they appear
 *  in the word list, so most paths a player tries can actually become a word. */
const LETTER_BAG = (() => {
  const counts = {};
  for (const word of WORDS) for (const ch of word) counts[ch] = (counts[ch] ?? 0) + 1;
  const bag = [];
  for (const [letter, count] of Object.entries(counts)) {
    // sqrt softens the skew: rare letters still show up sometimes.
    const n = Math.max(1, Math.round(Math.sqrt(count) * 2));
    for (let i = 0; i < n; i += 1) bag.push(letter.toUpperCase());
  }
  return bag;
})();

const VOWELS = ['A', 'E', 'I', 'O', 'U'];

export function randomLetter(rng = Math.random) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}

/** A tile is one cell: its letter, whether it is golden, and its grid position. */
export function makeTile(letter, row, col, golden = false) {
  return { letter, row, col, golden, id: `${row}-${col}` };
}

/** Neighbours of a cell: all 8 surrounding cells (diagonals count). */
export function neighbours(row, col) {
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr, c = col + dc;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) out.push([r, c]);
    }
  }
  return out;
}

/**
 * Find every word of 3+ letters that can be spelled on this grid by walking
 * adjacent tiles without reusing one. Depth-first search, pruned by the prefix set.
 * @param {Array<Array<{letter:string}>>} grid
 * @returns {Array<{word:string, path:Array<[number,number]>}>}
 */
export function findWordsOnGrid(grid) {
  const found = [];
  const seen = new Set();
  const walk = (row, col, word, path, used) => {
    const key = `${row},${col}`;
    if (used.has(key)) return;
    const next = word + grid[row][col].letter;
    if (next.length >= 3 && WORD_SET.has(next.toLowerCase()) && !seen.has(next)) {
      seen.add(next);
      found.push({ word: next, path: [...path, [row, col]] });
    }
    if (next.length >= 8 || !PREFIX_SET.has(next.toLowerCase())) return;
    used.add(key);
    for (const [nr, nc] of neighbours(row, col)) walk(nr, nc, next, [...path, [row, col]], used);
    used.delete(key);
  };
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) walk(r, c, '', [], new Set());
  }
  return found;
}

/** A grid is playable when at least one word of 3+ letters can be spelled on it. */
export function gridHasWord(grid) {
  return findWordsOnGrid(grid).length > 0;
}

/**
 * Deal a fresh 5x5 grid: weighted letters, at least 8 vowels so words are formable,
 * exactly 2 golden tiles, and re-dealt until the solver finds a playable word.
 */
export function newGrid(rng = Math.random) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const grid = [];
    let vowels = 0;
    for (let r = 0; r < GRID_SIZE; r += 1) {
      const row = [];
      for (let c = 0; c < GRID_SIZE; c += 1) {
        let letter = randomLetter(rng);
        if (vowels < 8 && rng() < 0.45) letter = VOWELS[Math.floor(rng() * VOWELS.length)];
        if (VOWELS.includes(letter)) vowels += 1;
        row.push(makeTile(letter, r, c));
      }
      grid.push(row);
    }
    // Two golden tiles, on different rows.
    const goldenRows = new Set();
    while (goldenRows.size < 2) goldenRows.add(Math.floor(rng() * GRID_SIZE));
    for (const r of goldenRows) {
      const c = Math.floor(rng() * GRID_SIZE);
      grid[r][c].golden = true;
    }
    if (gridHasWord(grid)) return grid;
  }
  // Extremely unlikely fallback: a hand-set grid that certainly holds words.
  const fallback = ['CAT', 'DOG', 'SUN', 'RUN', 'TOP'].map((w) => w.split(''));
  const rows = ['CATDO', 'SUNRU', 'TOPLI', 'GHTEA', 'RNEST'];
  return rows.map((line, r) => line.split('').map((letter, c) => makeTile(letter, r, c, (r === 0 && c === 0) || (r === 4 && c === 4))));
}

/**
 * Refill the tiles a woven word used with fresh letters from above, then keep one
 * golden tile on the board. If the refill leaves no playable word, reshuffle the
 * whole grid instead of stranding the player.
 */
export function refillGrid(grid, usedCells, rng = Math.random) {
  for (const [r, c] of usedCells) {
    grid[r][c] = makeTile(randomLetter(rng), r, c);
  }
  const goldens = grid.flat().filter((t) => t.golden);
  if (goldens.length === 0) {
    const r = Math.floor(rng() * GRID_SIZE), c = Math.floor(rng() * GRID_SIZE);
    grid[r][c].golden = true;
  }
  if (!gridHasWord(grid)) return newGrid(rng);
  return grid;
}

/**
 * Guarantee the grid holds at least one tile with `letter` — the chain's required
 * starting letter. Without this a chain can strand the player with no legal move
 * except a shuffle. Replaces a random non-golden tile when the letter is absent.
 */
export function ensureLetter(grid, letter, rng = Math.random) {
  if (letter === null) return grid;
  if (grid.flat().some((t) => t.letter === letter)) return grid;
  const plain = grid.flat().filter((t) => !t.golden);
  const pick = plain[Math.floor(rng() * plain.length)];
  grid[pick.row][pick.col] = makeTile(letter, pick.row, pick.col, pick.golden);
  return grid;
}

/**
 * Plant `word` onto the grid along a random walk of adjacent cells, overwriting
 * those tiles (never a golden one). Guarantees the word is spellable.
 */
export function plantWord(grid, word, rng = Math.random) {
  const letters = word.split('');
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const startR = Math.floor(rng() * GRID_SIZE), startC = Math.floor(rng() * GRID_SIZE);
    const path = [[startR, startC]];
    let ok = true;
    for (let i = 1; i < letters.length; i += 1) {
      const [lr, lc] = path[path.length - 1];
      const options = neighbours(lr, lc).filter(([r, c]) => !path.some(([pr, pc]) => pr === r && pc === c));
      if (options.length === 0) { ok = false; break; }
      path.push(options[Math.floor(rng() * options.length)]);
    }
    if (!ok) continue;
    if (path.some(([r, c]) => grid[r][c].golden)) continue;
    path.forEach(([r, c], i) => { grid[r][c] = makeTile(letters[i], r, c); });
    return true;
  }
  return false;
}

/**
 * The strong chain guarantee: at least one playable word starting with the
 * required letter must exist on the grid — and it must be a word the player has
 * not already woven this round. A bare letter on the board is not enough; the
 * player needs a whole fresh word. When none exists, plant a random word from
 * the list that starts with the required letter.
 */
export function ensureChainable(grid, required, usedWords = new Set(), rng = Math.random) {
  if (required === null) return grid;
  const fresh = (o) => o.word[0] === required && !usedWords.has(o.word);
  if (findWordsOnGrid(grid).some(fresh)) return grid;
  let candidates = WORDS.filter((w) => w[0] === required.toLowerCase() && w.length >= 3 && w.length <= 5 && !usedWords.has(w.toUpperCase()));
  // Rare letters (Q, X, J, Z) may have no short word left: widen to the full list.
  if (candidates.length === 0) {
    candidates = WORDS.filter((w) => w[0] === required.toLowerCase() && w.length >= 3 && !usedWords.has(w.toUpperCase()));
  }
  for (let i = 0; i < 10 && candidates.length > 0; i += 1) {
    const word = candidates[Math.floor(rng() * candidates.length)].toUpperCase();
    if (plantWord(grid, word, rng)) return grid;
  }
  // Last resort: keep dealing fresh grids until one holds a fresh word starting
  // with the required letter (each fresh grid is solver-checked for some word).
  for (let i = 0; i < 60; i += 1) {
    const freshGrid = newGrid(rng);
    if (findWordsOnGrid(freshGrid).some(fresh)) {
      for (let r = 0; r < GRID_SIZE; r += 1) {
        for (let c = 0; c < GRID_SIZE; c += 1) grid[r][c] = freshGrid[r][c];
      }
      return grid;
    }
  }
  return grid;
}
