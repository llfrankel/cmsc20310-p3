// ================================
// HARDWARE CONFIGURATION
// ================================

const HOT_WATER_KEY = "ArrowLeft";
const COLD_WATER_KEY = "ArrowRight";
const WATER_KEY = "Space";
const SOAP_MOUSE_BUTTON = 0;
const RESET_KEY = "KeyR";

// true: keyboard testing
// false: physical Makey Makey
const KEYBOARD_TEST = false;


// ================================
// DISPLAY
// ================================

const DISPLAY_WIDTH = 800;
const DISPLAY_HEIGHT = 480;


// ================================
// HANDWASHING TIMERS (ms)
// ================================

const MIN_WET_TIME = 2000;
const MAX_WET_TIME = 9000;

const LATHER_TIME = 20000;

const MIN_RINSE_TIME = 3000;
const MAX_RINSE_TIME = 15000;

const NO_HANDS_WARNING_TIME = 2000;


// ================================
// SENSOR CONFIGURATION
// ================================

const FAUCET_DEBOUNCE = 50;
const SOAP_DEBOUNCE = 50;

// Hand movement detection
const WATER_ACTIVITY_WINDOW = 500;
const WATER_MIN_EVENTS = 2;
const WATER_OFF_DELAY = 1000;

// No additional debounce for water
const WATER_DEBOUNCE = 0;


// ================================
// WATER CONSUMPTION
// ================================

const FLOW_RATE_GPM = 2.2;

const FLOW_RATE_LPS =
    FLOW_RATE_GPM * 3.78541 / 60;