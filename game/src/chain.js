// The chain: the twist of Chainweave. Every word after the first must start with
// the last letter of the previous word. This module owns the chain state, the
// submit rules, and the reasons a word is rejected (shown to the player verbatim).
import { isValidWord, scoreWord, MIN_WORD_LEN } from './validate.js';

/** A fresh chain: no words yet, so the first word may start with any letter. */
export function newChain() {
  return { words: [], score: 0, bestWord: null, bestPoints: 0, longestWord: '' };
}

/** The letter the next word must start with, or null when the chain is empty. */
export function requiredLetter(chain) {
  if (chain.words.length === 0) return null;
  const last = chain.words[chain.words.length - 1];
  return last.word[last.word.length - 1];
}

/**
 * Try to weave a word into the chain.
 * @param {object} chain - the chain state (mutated on success)
 * @param {string} word - uppercase word the player spelled
 * @param {boolean} usedGolden - whether the path touched a golden tile
 * @returns {{ok:boolean, reason?:string, points?:number, multiplier?:number, doubled?:boolean}}
 *   reason is one of: too-short | not-a-word | wrong-start | already-used
 */
export function submitWord(chain, word, usedGolden) {
  if (word.length < MIN_WORD_LEN) return { ok: false, reason: 'too-short' };
  const need = requiredLetter(chain);
  if (need !== null && word[0] !== need) return { ok: false, reason: 'wrong-start', need };
  if (chain.words.some((w) => w.word === word)) return { ok: false, reason: 'already-used' };
  if (!isValidWord(word)) return { ok: false, reason: 'not-a-word' };
  const { points, multiplier, doubled } = scoreWord(word, chain.words.length, usedGolden);
  chain.words.push({ word, points, multiplier, doubled });
  chain.score += points;
  if (points > chain.bestPoints) { chain.bestPoints = points; chain.bestWord = word; }
  if (word.length > chain.longestWord.length) chain.longestWord = word;
  return { ok: true, points, multiplier, doubled };
}

/** Player-facing sentence for a rejection reason. Never a bare "invalid". */
export function rejectionMessage(result) {
  switch (result.reason) {
    case 'too-short': return `Too short — words need at least ${MIN_WORD_LEN} letters.`;
    case 'wrong-start': return `The chain needs a word starting with ${result.need} — the last letter of your previous word.`;
    case 'already-used': return 'Already woven — each word counts once per round.';
    case 'not-a-word': return 'Not in the word list — try a more common word.';
    default: return 'That word does not fit the chain.';
  }
}
