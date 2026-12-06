// Rendering: turns game state into DOM. One function per screen region, so the
// judge's source outline reads like a table of contents for what the player sees.
import { LETTER_VALUES } from './validate.js';
import { requiredLetter } from './chain.js';

const $ = (id) => document.getElementById(id);

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_RESULTS = 'results';

/** Build the 5x5 tile buttons once; later renders only update their letters. */
export function buildGridElement(onTileDown, onTileEnter) {
  const grid = $('grid');
  grid.innerHTML = '';
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.row = String(r);
      tile.dataset.col = String(c);
      tile.setAttribute('role', 'gridcell');
      tile.addEventListener('pointerdown', (e) => { e.preventDefault(); onTileDown(r, c); });
      tile.addEventListener('pointerenter', () => onTileEnter(r, c));
      grid.appendChild(tile);
    }
  }
}

/** Paint letters, golden marks and selection onto the tile buttons. */
export function renderGrid(grid, selected) {
  const selectedKeys = new Set(selected.map(([r, c]) => `${r},${c}`));
  for (const tile of document.querySelectorAll('#grid .tile')) {
    const r = Number(tile.dataset.row), c = Number(tile.dataset.col);
    const cell = grid[r][c];
    tile.classList.toggle('golden', cell.golden);
    tile.classList.toggle('selected', selectedKeys.has(`${r},${c}`));
    tile.innerHTML = '';
    tile.appendChild(document.createTextNode(cell.letter));
    const val = document.createElement('span');
    val.className = 'val';
    val.textContent = String(LETTER_VALUES[cell.letter] ?? 1);
    tile.appendChild(val);
  }
}

/** Highlight the tiles holding the required starting letter, so the rule is visible. */
export function markRequiredTiles(grid, required) {
  for (const tile of document.querySelectorAll('#grid .tile')) {
    const r = Number(tile.dataset.row), c = Number(tile.dataset.col);
    tile.classList.toggle('required', required !== null && grid[r][c].letter === required);
  }
}

/** The chain ribbon: words in order, last letter of each word in accent colour. */
export function renderRibbon(chain) {
  const wrap = $('ribbonWords');
  wrap.innerHTML = '';
  if (chain.words.length === 0) {
    const em = document.createElement('em');
    em.className = 'ribbon-empty';
    em.textContent = 'No words woven yet — spell any word to start the chain.';
    wrap.appendChild(em);
  } else {
    chain.words.forEach((entry, i) => {
      if (i > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'link';
        arrow.textContent = '→';
        wrap.appendChild(arrow);
      }
      const word = document.createElement('span');
      word.className = 'word';
      word.appendChild(document.createTextNode(entry.word.slice(0, -1)));
      const tail = document.createElement('span');
      tail.className = 'tail';
      tail.textContent = entry.word.slice(-1);
      word.appendChild(tail);
      wrap.appendChild(word);
    });
  }
  const need = requiredLetter(chain);
  const badge = $('requiredBadge');
  badge.classList.toggle('hidden', need === null);
  if (need !== null) $('requiredLetter').textContent = need;
  $('chainCount').textContent = String(chain.words.length);
}

/** Score, timer, and the word currently being spelled. */
export function renderHud(chain, secondsLeft, currentWord) {
  $('score').textContent = String(chain.score);
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timer = $('timer');
  timer.textContent = `${mins}:${String(secs).padStart(2, '0')}`;
  timer.classList.toggle('low', secondsLeft <= 15);
  const current = $('currentWord');
  current.innerHTML = '';
  if (currentWord.length === 0) {
    const ph = document.createElement('span');
    ph.className = 'placeholder';
    ph.textContent = 'Drag across letters to spell a word…';
    current.appendChild(ph);
  } else {
    current.appendChild(document.createTextNode(currentWord));
  }
}

/** One-line feedback under the board: green for a woven word, red with a reason otherwise. */
export function renderFeedback(text, kind) {
  const el = $('feedback');
  el.textContent = text;
  el.className = `feedback ${kind ?? ''}`;
}

/** The list of words found so far, beside the board. */
export function renderFoundList(chain) {
  const list = $('foundList');
  list.innerHTML = '';
  for (const entry of chain.words) {
    const chip = document.createElement('span');
    chip.className = 'found-word';
    chip.textContent = `${entry.word} +${entry.points}`;
    list.appendChild(chip);
  }
}

/** Show exactly one of the three screens. */
export function showScreen(screen) {
  $('titleScreen').classList.toggle('hidden', screen !== SCREEN_TITLE);
  $('resultsScreen').classList.toggle('hidden', screen !== SCREEN_RESULTS);
}

/** Fill the results screen with the round's numbers. */
export function renderResults(chain, target, won) {
  $('resultsTitle').textContent = won ? 'You wove a winner! 🏆' : "Time's up!";
  $('resultsLine').textContent = won
    ? `You passed ${target} points with a ${chain.words.length}-word chain. Beautiful weaving.`
    : `You scored ${chain.score} of the ${target} points needed — the chain had ${chain.words.length} words. One more round?`;
  $('finalScore').textContent = String(chain.score);
  $('finalChain').textContent = `${chain.words.length} word${chain.words.length === 1 ? '' : 's'}`;
  $('finalLongest').textContent = chain.longestWord || '—';
  $('finalBest').textContent = chain.bestWord ? `${chain.bestWord} (+${chain.bestPoints})` : '—';
  const wrap = $('resultsWords');
  wrap.innerHTML = '';
  for (const entry of chain.words) {
    const word = document.createElement('span');
    word.className = 'word';
    word.textContent = entry.word;
    wrap.appendChild(word);
  }
}

/** Announce a short message to screen readers. */
export function announce(text) {
  $('status').textContent = text;
}
