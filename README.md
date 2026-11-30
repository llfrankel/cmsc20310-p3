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

## Debugger Controls

Keyboard testing mode can be enabled or disabled in `app/config.js` by changing `KEYBOARD_TEST`.

| Key | Sensor | Keyboard Mode |
|---|---|---|
| Left Arrow | Faucet (W) | Hold to turn on water |
| Right Arrow | Soap (P) | Press to dispense soap |
| Spacebar | Hands (H) | Hold to simulate hands under water |

For physical Makey Makey testing, set `KEYBOARD_TEST = false`. The faucet input will be inverted to accommodate the normally closed conductive switch.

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