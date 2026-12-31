# Asian One mobile app: factory transfer module (prototype)

Double-click `index.html` to open it in a browser. There is nothing to install or build. On a computer the demo buttons are beside the phone. On a phone they are under "Demo controls".

All data is sample data. The camera, SMS and photos are simulated, and nothing is sent to a server.

## What it covers
Login, truck loading, supervisor check and seal, receiving, bin inward, carton moves, bin counts, find, and loading score. English and Hindi.

## Where things are
| Path | What it holds |
| --- | --- |
| `index.html` | Loads the app |
| `img/` | Asian One logo and header icons, from the TailAdmin design system |
| `css/app.css` | All styles and colours |
| `js/header.js` | The header: menu, search, notifications, profile |
| `js/login.js` | Login and log out |
| `js/screens.js` | Every other screen |
| `js/core.js` | Shared screen parts and what each scan does |
| `js/logic.js` | Business rules: load order, bin choice, loading score (`SCORE` holds its settings) |
| `js/data.js`, `js/start.js` | Sample data |
| `js/hindi.js` | Hindi words |
| `js/ui.js`, `js/icons.js`, `js/app.js` | Saved state, icons, the app frame |
| `lib/` | React 18 and htm, included so it works without internet |
| `tests/` | Browser checks |

## Run the checks
```
npm install playwright
npx playwright install chromium
node tests/flow.cjs
node tests/login.cjs
node tests/header.cjs
node tests/score.cjs
```
