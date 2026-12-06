// Input: mouse/touch drag across tiles and keyboard typing. Both build the same
// path — a list of [row, col] cells — and hand it to the game to spell and score.
import { neighbours } from './grid.js';

/**
 * Wire up the grid and the keyboard.
 * @param {object} hooks - { getGrid, getPath, setPath, onSubmit, onClear, isPlaying }
 */
export function wireInput(hooks) {
  let dragging = false;

  const cellAt = (row, col) => hooks.getGrid()[row][col];
  const lastCell = (path) => (path.length === 0 ? null : path[path.length - 1]);
  const adjacentToLast = (path, row, col) => {
    const last = lastCell(path);
    if (last === null) return true;
    return neighbours(last[0], last[1]).some(([r, c]) => r === row && c === col);
  };

  /** Add a cell to the path when it is adjacent and not already used. */
  function extendPath(row, col) {
    if (!hooks.isPlaying()) return;
    const path = hooks.getPath();
    if (path.some(([r, c]) => r === row && c === col)) return;
    if (!adjacentToLast(path, row, col)) return;
    hooks.setPath([...path, [row, col]]);
  }

  /** Backtrack: tapping the second-to-last cell removes the last one. */
  function maybeBacktrack(row, col) {
    const path = hooks.getPath();
    if (path.length >= 2) {
      const prev = path[path.length - 2];
      if (prev[0] === row && prev[1] === col) hooks.setPath(path.slice(0, -1));
    }
  }

  const onTileDown = (row, col) => {
    if (!hooks.isPlaying()) return;
    dragging = true;
    maybeBacktrack(row, col);
    extendPath(row, col);
  };
  const onTileEnter = (row, col) => {
    if (!dragging || !hooks.isPlaying()) return;
    maybeBacktrack(row, col);
    extendPath(row, col);
  };
  const endDrag = () => { dragging = false; };

  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  /** Keyboard: type a letter to extend the path, Enter weaves, Esc clears. */
  document.addEventListener('keydown', (event) => {
    if (!hooks.isPlaying()) return;
    if (event.key === 'Enter') { hooks.onSubmit(); return; }
    if (event.key === 'Escape') { hooks.onClear(); return; }
    if (event.key === 'Backspace') {
      hooks.setPath(hooks.getPath().slice(0, -1));
      return;
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      const letter = event.key.toUpperCase();
      const path = hooks.getPath();
      const last = lastCell(path);
      const candidates = [];
      const grid = hooks.getGrid();
      for (let r = 0; r < grid.length; r += 1) {
        for (let c = 0; c < grid[r].length; c += 1) {
          if (grid[r][c].letter !== letter) continue;
          if (path.some(([pr, pc]) => pr === r && pc === c)) continue;
          if (last !== null && !neighbours(last[0], last[1]).some(([nr, nc]) => nr === r && nc === c)) continue;
          candidates.push([r, c]);
        }
      }
      if (candidates.length > 0) hooks.setPath([...path, candidates[0]]);
    }
  });

  return { onTileDown, onTileEnter };
}
