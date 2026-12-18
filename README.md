# Prism Harbor — a tide-table card duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Leo-siri/prism-harbor-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Leo-siri/prism-harbor-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original card game built for the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000): duel three harbor captains across three lanes — the Dock, the Night Market and the Lighthouse — with 24 cards in four suits told apart by colour and shape (▲ Ember, ● Tide, ◆ Thorn, ✦ Star).

## How it plays

- Play crew and spells from your hand into a lane, paying Lanterns 🏮 that grow each turn.
- **Confluence**: two crew of one suit in a lane empower each other (+1 Power). **Spectrum**: three different suits shine together.
- At end of turn every crew strikes across its lane — Guards first, then the rival ship. Sink the rival Hull before yours goes under.
- Keywords: Guard, Ward, Drain, Spark, Echo, Swift. Each lane has its own rule, and your rival telegraphs their intent every turn so you can counter it.
- Win a duel to draft a card or a relic, then face the next, stronger captain. Beat all three to become Prism Champion.
- Mouse: click a card, then a lane. Keyboard: `1–9` pick a card, `Q/W/E` choose a lane, `Space` ends the turn.

## Run it

Static files, no build step, no network: serve `game/` with any static server and open `index.html` in desktop Chrome.

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Tests (Node 22+): `node --test tests/engine.test.mjs` — 11 tests over the pure rules engine.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html`, `game/style.css` — page shell and harbor styling
- `game/src/cards.js` — the 24-card catalogue, suits, lanes, rivals, relics
- `game/src/engine.js` — pure rules: decks, confluence/spectrum, combat, rival AI, draft
- `game/src/render.js` — title, battle table, draft, win/loss screens
- `game/src/main.js` — campaign flow, input, screenshot scenes (`?shot=battle|title|win|loss`)
- `game/src/audio.js` — generated WebAudio chimes, no audio files
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in program and kit library
- `screenshots/` — battle, title, victory and shipwreck renders of the game itself

MIT licensed. Built for make.fun.
