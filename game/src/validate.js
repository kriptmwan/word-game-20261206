// Word validation and scoring for Chainweave. The word list lives in wordlist.js;
// this module owns the rules that decide whether a word counts and what it is worth.
import { WORD_SET } from './wordlist.js';

/** Scrabble-style letter values: rare letters pay more, so the grid rewards bold picks. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

export const MIN_WORD_LEN = 3;

/** True when the word is long enough and in the game's word list. */
export function isValidWord(word) {
  return word.length >= MIN_WORD_LEN && WORD_SET.has(word.toLowerCase());
}

/** Base points of a word from its letters alone (no multiplier, no golden bonus). */
export function basePoints(word) {
  let total = 0;
  for (const ch of word.toUpperCase()) total += LETTER_VALUES[ch] ?? 1;
  return total;
}

/**
 * Full score of a woven word.
 * @param {string} word - the word just spelled
 * @param {number} chainLength - words already in the chain before this one
 * @param {boolean} usedGolden - whether the path touched a golden tile
 * @returns {{points:number, multiplier:number, doubled:boolean}}
 */
export function scoreWord(word, chainLength, usedGolden) {
  const multiplier = 1 + 0.25 * chainLength;
  let points = Math.round(basePoints(word) * multiplier);
  if (usedGolden) points *= 2;
  return { points, multiplier, doubled: usedGolden };
}
