# Ember Ledger

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Blueforzl/ember-ledger-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Blueforzl/ember-ledger-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A suit-combo card duel for the desktop browser. Chain cards of one suit to
multiply their power — ×2, then ×3 — but switching suit resets the chain.
Your foe's next move is always telegraphed a full turn ahead, so every hand
is a decision: race the damage, shield it, or heal through it.

## The four suits

| Suit | Shape | Role |
| --- | --- | --- |
| **Ember** (orange) | flame | raw attack |
| **Tide** (blue) | droplet | shield and card draw |
| **Grove** (green) | leaf | heal and outlast |
| **Star** (purple) | star | wild — extends any combo chain |

## How to play

- Click a card, or press **1–5**, to play it. Cards cost energy (the gold
  orb); energy refills each turn and its cap grows.
- Playing the same suit back-to-back builds a combo multiplier. Star cards
  are wild and never break a chain.
- **Space** or the END TURN button ends your turn; the foe then executes the
  intent shown in the banner (Strike, Guard, Charge → Heavy Blow, Mend).
- **R** redraws one card per turn.
- Beat three foes in a row: Ember Acolyte → Tide Warden → Star Tyrant.
  You mend 6 HP between stages.

## Running it

The game is plain static files with no build step and no network requests:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

`main.ts` is the make.fun hand-in program: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored library in `vendor/makefun-game.ts`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

All art is CSS/SVG and all sound is synthesized with WebAudio — no assets,
no libraries. MIT licensed.
