# Monopoly For One

A board game for one player. You start with a $40,000 loan and 5 random properties, travel around the board 24 times, and pay the loan back on the way. If you still have money after circle 24, or repay the whole loan earlier, you win.

Plain HTML, CSS and JavaScript modules. No build step and no dependencies. Open it through a web server, at `/monopoly-for-one/`.

| File | What it does |
|---|---|
| `src/constants.js` | version and every number of the rules |
| `src/board.js` | the 40 spaces: names, prices, rents |
| `src/engine.js` | all rules, no screen code; the whole game is one plain JSON object |
| `src/money.js` | banknotes, change |
| `src/main.js` | screen, saving, dragging banknotes |
| `src/ui/` | board, dialogs, banknotes, bank card, animations |
| `tests/` | `npm test` for the rules, `npm run balance` to simulate games |

To make the game easier or harder, change `LOAN`, `CIRCLES` or `START_PROPERTIES` in `src/constants.js` (`START_NOTES` must add up to `LOAN`), then run `npm run balance`.

The game is saved in the browser after every action. Fonts: Barlow Condensed and Shrikhand, both under the SIL Open Font License (`fonts/`).
