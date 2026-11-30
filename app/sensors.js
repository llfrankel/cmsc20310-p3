
// Current sensor states
let W = false;
let P = false;
let H = false;

// Raw sensor readings
let rawW = false;
let rawP = false;
let rawH = false;

// Time of last raw sensor change
let waterChanged = 0;
let soapChanged = 0;
let handsChanged = 0;

// Update raw sensor values
function setSensor(code, pressed) {
    const now = performance.now();

    if (code === FAUCET_KEY) {
        let value = KEYBOARD_TEST ? pressed : !pressed;

        if (rawW !== value) {
            rawW = value;
            waterChanged = now;
        }
    }

    if (code === SOAP_KEY) {
        if (rawP !== pressed) {
            rawP = pressed;
            soapChanged = now;
        }
    }

    if (code === WATER_KEY) {
        if (rawH !== pressed) {
            rawH = pressed;
            handsChanged = now;
        }
    }
}

// Key pressed
document.addEventListener("keydown", function(event) {
    if (
        event.code === FAUCET_KEY ||
        event.code === SOAP_KEY ||
        event.code === WATER_KEY
    ) {
        event.preventDefault();
        setSensor(event.code, true);
    }
});

// Key released
document.addEventListener("keyup", function(event) {
    if (
        event.code === FAUCET_KEY ||
        event.code === SOAP_KEY ||
        event.code === WATER_KEY
    ) {
        event.preventDefault();
        setSensor(event.code, false);
    }
});

// Update debounced sensor readings
function updateSensors() {
    const now = performance.now();

    if (now - waterChanged >= DEBOUNCE_TIME) {
        W = rawW;
    }

    if (now - soapChanged >= DEBOUNCE_TIME) {
        P = rawP;
    }

    if (now - handsChanged >= DEBOUNCE_TIME) {
        H = rawH;
    }
}

// Prevent stuck soap and hand inputs
// when the browser loses focus
window.addEventListener("blur", function() {
    setSensor(SOAP_KEY, false);
    setSensor(WATER_KEY, false);

    if (KEYBOARD_TEST) {
        setSensor(FAUCET_KEY, false);
    }
});
