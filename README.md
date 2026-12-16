# Chainweave — weave a chain of words

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kriptmwan/word-game-20261206/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kriptmwan/word-game-20261206/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game people want to play: drag across touching letters to spell words — but every word after the first **must start with the last letter of the previous word**. CAT → TAP → PEN → NEST… one unbroken chain, 2 minutes, 100 points to win.

## The twist

Boggle lets you spell any word, any time. Chainweave adds one rule that changes everything: **the chain**. Your next word must begin where your last word ended. A word ending in E or S keeps the chain alive; a word ending in Q or J can kill it. Every choice is a bet on the next link — and the chain multiplier grows with each link, so long chains pay off big.

- **5×5 letter grid**, letters weighted toward common words; the grid always holds at least one playable word (checked by a built-in solver).
- **Golden tiles** double a word's points.
- **Scrabble-style letter values** — rare letters pay more.
- **Clear feedback on every attempt**: too short, not in the word list, wrong starting letter, or already woven — each with its own message.
- **How-to-play screen** explains the rules, controls and twist before the first move.

## Controls

- Mouse / touch: drag across adjacent tiles (including diagonals), then **Weave it** or Enter.
- Keyboard: type letters to extend the path, Enter to weave, Esc to clear, Backspace to step back.
- **Shuffle grid** (3 per round) when you're stuck.

## Play it

No install, no network. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts   # then open http://localhost:8080
```

## Files

- `game/index.html` — page, screens and layout
- `game/style.css` — warm paper/ink/gold look
- `game/src/main.js` — state machine (title → play → results) + timer
- `game/src/grid.js` — grid generation, refill, and the solver that guarantees a playable word
- `game/src/chain.js` — the chain rule, submit rules, rejection reasons
- `game/src/validate.js` — word validation and Scrabble-style scoring
- `game/src/wordlist.js` — 3,300 most frequent common English words (data)
- `game/src/render.js` — everything the player sees, one function per region
- `game/src/input.js` — mouse/touch drag + keyboard
- `game/src/screenshot-presets.js` — `?shot=start|play|end` stages real game states for screenshots
- `main.ts` — hands `game/` + `screenshots/` in and writes `dossier.json`
- `screenshots/` — 3 real renders of the game

## License

MIT — see `LICENSE`.
<!-- OCTOPUS-CANARY-20261216: harmless test marker for Octopus Review webhook verification. -->
