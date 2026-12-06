// Chainweave entry point: owns the state machine (title → play → results), the
// 2-minute timer, and the wiring between grid, chain, input and rendering.
import { newGrid, refillGrid, ensureChainable } from './grid.js';
import { newChain, submitWord, rejectionMessage, requiredLetter } from './chain.js';
import { wireInput } from './input.js';
import {
  buildGridElement, renderGrid, renderRibbon, renderHud, renderFeedback,
  renderFoundList, renderResults, showScreen, markRequiredTiles, announce,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_RESULTS,
} from './render.js';
import { stageShot } from './screenshot-presets.js';

export const ROUND_SECONDS = 120;
export const TARGET_SCORE = 150;

const state = {
  screen: SCREEN_TITLE,
  grid: newGrid(),
  chain: newChain(),
  path: [],
  secondsLeft: ROUND_SECONDS,
  timerId: null,
  shufflesLeft: 3,
};

const currentWord = () => state.path.map(([r, c]) => state.grid[r][c].letter).join('');

/** Repaint everything the player sees from the current state. */
function renderAll() {
  renderGrid(state.grid, state.path);
  renderRibbon(state.chain);
  renderHud(state.chain, state.secondsLeft, currentWord());
  renderFoundList(state.chain);
  markRequiredTiles(state.grid, requiredLetter(state.chain));
}

function setPath(path) {
  state.path = path;
  renderAll();
}

/** Weave the word on the current path into the chain, or explain why it cannot. */
function submitCurrentWord() {
  if (state.screen !== SCREEN_PLAY || state.path.length === 0) return;
  const word = currentWord();
  const usedGolden = state.path.some(([r, c]) => state.grid[r][c].golden);
  const usedCells = [...state.path];
  const result = submitWord(state.chain, word, usedGolden);
  if (!result.ok) {
    renderFeedback(rejectionMessage(result), 'bad');
    announce(rejectionMessage(result));
    setPath([]);
    return;
  }
  const goldenNote = result.doubled ? ' — golden tile doubled it!' : '';
  renderFeedback(
    `Woven! ${word} +${result.points} (chain ×${result.multiplier.toFixed(2)})${goldenNote}`,
    'good',
  );
  announce(`Woven ${word} for ${result.points} points.`);
  state.grid = refillGrid(state.grid, usedCells);
  // The next word must start with the chain's last letter — make sure that
  // letter is actually on the board, or the player is stranded.
  ensureChainable(state.grid, requiredLetter(state.chain), new Set(state.chain.words.map((w) => w.word)));
  setPath([]);
  // Pop animation on the tiles the word just vacated is impossible after refill,
  // so the feedback line and the ribbon carry the celebration instead.
}

function clearPath() {
  setPath([]);
  renderFeedback('', '');
}

function shuffleGrid() {
  if (state.screen !== SCREEN_PLAY) return;
  if (state.shufflesLeft <= 0) {
    renderFeedback('No shuffles left this round.', 'bad');
    return;
  }
  state.shufflesLeft -= 1;
  state.grid = newGrid();
  setPath([]);
  renderFeedback(`Grid shuffled — ${state.shufflesLeft} shuffle${state.shufflesLeft === 1 ? '' : 's'} left.`, 'good');
}

function stopTimer() {
  if (state.timerId !== null) { clearInterval(state.timerId); state.timerId = null; }
}

function startTimer() {
  stopTimer();
  state.timerId = setInterval(() => {
    state.secondsLeft -= 1;
    if (state.secondsLeft <= 0) {
      state.secondsLeft = 0;
      endRound();
      return;
    }
    renderHud(state.chain, state.secondsLeft, currentWord());
  }, 1000);
}

function startRound() {
  state.grid = newGrid();
  state.chain = newChain();
  state.path = [];
  state.secondsLeft = ROUND_SECONDS;
  state.shufflesLeft = 3;
  state.screen = SCREEN_PLAY;
  showScreen(SCREEN_PLAY);
  renderFeedback('Spell any word of 3+ letters to start the chain!', 'good');
  renderAll();
  startTimer();
}

function endRound() {
  stopTimer();
  state.screen = SCREEN_RESULTS;
  showScreen(SCREEN_RESULTS);
  renderResults(state.chain, TARGET_SCORE, state.chain.score >= TARGET_SCORE);
  announce(`Round over. Final score ${state.chain.score}.`);
}

/** Screenshot presets (?shot=start|play|end) stage a real game state for the camera. */
function applyShotPreset() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  const staged = stageShot(shot, state);
  state.screen = staged.screen;
  state.secondsLeft = staged.secondsLeft;
  showScreen(staged.screen);
  if (staged.screen === SCREEN_RESULTS) renderResults(state.chain, TARGET_SCORE, state.chain.score >= TARGET_SCORE);
  if (staged.feedback) renderFeedback(staged.feedback.text, staged.feedback.kind);
  renderAll();
}

function init() {
  const { onTileDown, onTileEnter } = wireInput({
    getGrid: () => state.grid,
    getPath: () => state.path,
    setPath,
    onSubmit: submitCurrentWord,
    onClear: clearPath,
    isPlaying: () => state.screen === SCREEN_PLAY,
  });
  buildGridElement(onTileDown, onTileEnter);
  document.getElementById('submitBtn').addEventListener('click', submitCurrentWord);
  document.getElementById('clearBtn').addEventListener('click', clearPath);
  document.getElementById('shuffleBtn').addEventListener('click', shuffleGrid);
  document.getElementById('playBtn').addEventListener('click', startRound);
  document.getElementById('againBtn').addEventListener('click', startRound);
  renderAll();
  applyShotPreset();
}

init();
