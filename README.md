# cmsc20310-p3

# Handwashing Project

## Running the Debugger

### Prerequisites

- Node.js and npm
- A web browser (Chrome or Chromium recommended)

### Setup

1. Clone the repository:

   `git clone https://github.com/llfrankel/cmsc20310-p3.git`

2. Navigate to the root of the repository:

   `cd cmsc20310-p3`

3. Start the local HTTP server:

   `npx http-server . -p 8080`

   If using Windows PowerShell, use the following command instead:

   `npx.cmd http-server . -p 8080`

4. Open the debugger in your browser:

   http://localhost:8080/app/

5. Keep the terminal running while using the application.

## Running the Animation

With the server running, open:

http://localhost:8080/app/scenes.html

This runs the same state machine as the debugger, drawn as a scene.
The rocket is the default; for the pot scene open:

http://localhost:8080/app/scenes.html?scene=pot

## Controls

Keyboard testing mode is set in `app/config.js` by changing `KEYBOARD_TEST`.

**Animation page** (`scenes.html`), keyboard mode: one key per action
(set in `app/scenes-sketch.js`):

| Key | Meaning |
|---|---|
| Space (hold) | Water on, hands under (normal wash) |
| W (hold) | Water on, no hands (wasting) |
| Up Arrow | Soap |
| R | Reset |

**Debugger page** (`/app/`), keyboard mode:

| Key | Sensor | Keyboard Mode |
|---|---|---|
| Left Arrow | Faucet (W) | Hold to turn on water |
| Right Arrow | Soap (P) | Press to dispense soap |
| Spacebar | Hands (H) | Hold to simulate hands under water |

**Makey Makey** (`KEYBOARD_TEST = false`, both pages): the same three keys as the debugger.
The faucet input is inverted to accommodate the normally closed conductive switch.
R still resets on the animation page.

At the end of each wash, the browser console logs water used, wasted, and efficiency.

## Wash Rules

Timings are in `app/config.js`.

- **Wetting:** at least `MIN_WET_TIME` (2 s) with hands under the water, added up across tries. After `MAX_WET_TIME` (9 s) it counts as too much.
- **Scrubbing:** `LATHER_TIME` (20 s) with the water off. Extra soap is ignored; progress never goes back.
- **Rinsing:** at least `MIN_RINSE_TIME` (3 s) with hands under the water, added up across tries. Turning the water off before that goes back to waiting for a rinse (`LATHER_DONE`). After `MAX_RINSE_TIME` it counts as too much.
- **Waste:** water running in a "too much" state, or with no hands under it. On screen, no-hands water shows as waste after `HANDS_GRACE_TIME` (2 s); the logged totals count all of it.
- **Done:** the debugger returns to `IDLE` after `DONE_TIME` or when the water turns on. The animation page stays on `DONE` until R is pressed.

## Files

| File | Purpose |
|---|---|
| `app/config.js` | Keys, timings, display size |
| `app/sensors.js` | Key input + debounce |
| `app/machine.js` | Handwashing state machine, plus `snapshot()` for the scenes |
| `app/sketch.js` | Text debugger (`/app/`) |
| `app/scenes-sketch.js` | Draw loop + one-key keyboard layout for `scenes.html` |
| `app/scenes/*.js` | Scenes (rocket, pot) |

## Debugger Information

The debugger displays:

- Current sensor values (W, P, H)
- Current handwashing state
- State and lathering timers
- Total water-running time
- Actual wetting and rinsing durations
- Estimated water consumption and waste
- Water efficiency percentage

Water consumption is estimated using a constant faucet flow rate of 2.2 gallons per minute.

## Development

After modifying any source files, save your changes and refresh the browser. There is no need to restart the HTTP server.

If changes do not appear, disable caching in the browser's Developer Tools or perform a hard refresh using Ctrl + Shift + R.

To stop the server, press Ctrl + C in the terminal.