
 // Makey Makey key mappings
const FAUCET_KEY = "ArrowLeft";
const SOAP_KEY = "ArrowRight";
const WATER_KEY = "Space";

// true: hold left arrow to simulate running water
// false: release left arrow to simulate running water
const KEYBOARD_TEST = true;

// Display resolution
const DISPLAY_WIDTH = 800;
const DISPLAY_HEIGHT = 480;

// Timing thresholds (milliseconds)
const MIN_WET_TIME = 2000;
const MAX_WET_TIME = 10000;
const LATHER_TIME = 20000;
// minimum rinse with hands under the water (in total). Turning the water off
// before this goes back to LATHER_DONE; in the rocket scene it's the moment of touchdown.
const MIN_RINSE_TIME = 3000;
const MAX_RINSE_TIME = 15000;
const DONE_TIME = 5000;

// water running with no hands for this long shows as waste on screen
// (wastedWaterTime still counts every ms; this grace is visual only)
const HANDS_GRACE_TIME = 1000;

// Sensor debounce time (milliseconds)
const DEBOUNCE_TIME = 50;

// Estimated faucet flow rate
const FLOW_RATE_GPM = 2.2;
const FLOW_RATE_LPS = FLOW_RATE_GPM * 3.78541 / 60;
