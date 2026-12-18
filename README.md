# Lantern Tide — a night-market card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/farcasteralpha/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/farcasteralpha/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Outbid Mbak Sari, keeper of the lantern stalls, at three night-market
stalls. Each round you both hold five cards; play one card per turn onto
a stall, paying its lantern cost. Higher stall total takes the stall,
winning two stalls earns a ribbon, and the first to three ribbons takes
the market.

- Four suits told apart by colour and shape: **Lantern ▸ Leaf ▸ Wave ▸
  Lantern**, and rare **Star** cards that counter every suit (+2 power).
- Keywords: **SURGE** (+3 while losing a stall), **BLOOM** (+2 per
  same-suit ally), **ANCHOR** (immune to counters). Same-suit pairs add
  a +3 stall bonus.
- Lantern energy refills +2 a turn and unspent lanterns carry, so saving
  for a Grand Lantern — or passing to bank energy — is a real decision.
- The rival prices every legal play by stall swing, flips stalls she is
  losing, counters your suits, and tells you why in her speech bubble.
- Mouse (click card, click stall) and keyboard (← →, 1–3, Enter, P
  pass, H hint), synthesised WebAudio chimes, seeded deals.

Static files under `game/`, no network, no build step. Open
`game/index.html` through any static server, or run `node serve.ts`.
Screenshots are staged deterministically with `?shot=play|title|win|loss&seed=7`.

Built for the make.fun bounty
[best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000?ref=e9k2541y).
