
const HOT_WATER_KEY = "ArrowLeft";
const COLD_WATER_KEY = "ArrowRight";
const WATER_KEY = "Space";
const SOAP_KEY = "ArrowDown";
const RESET_KEY = "KeyR";

// Input mode
const KEYBOARD_TEST = false;

// Display dimensions
const DISPLAY_WIDTH = 800;
const DISPLAY_HEIGHT = 480;

// Handwashing timing thresholds (ms)
const MIN_WET_TIME = 2000;
const MAX_WET_TIME = 9000;

const LATHER_TIME = 20000;

const MIN_RINSE_TIME = 3000;
const MAX_RINSE_TIME = 15000;

const NO_HANDS_WARNING_TIME = 2000;

// Sensor debounce (ms)
const FAUCET_DEBOUNCE = 50;
const SOAP_DEBOUNCE = 50;

// Hand detection
const WATER_ACTIVITY_WINDOW = 500;
const WATER_MIN_EVENTS = 2;
const WATER_OFF_DELAY = 1000;
const WATER_DEBOUNCE = 0;

// Water flow rate
const FLOW_RATE_GPM = 2.2;
const FLOW_RATE_LPS = FLOW_RATE_GPM * 3.78541 / 60;
