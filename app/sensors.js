// ================================
// FILTERED SENSOR VALUES
// ================================

let hotWaterOn = false;
let coldWaterOn = false;

let W = false; // water running
let P = false; // soap pressed
let H = false; // hands detected


// ================================
// RAW SENSOR VALUES
// ================================

let rawHot = false;
let rawCold = false;
let rawSoap = false;

let hotChanged = 0;
let coldChanged = 0;
let soapChanged = 0;


// ================================
// WATER ACTIVITY DETECTION
// ================================

let waterContact = false;

let waterEvents = [];

let lastWaterChange = -Infinity;

let totalWaterEvents = 0;


// ================================
// FAUCET INPUTS
// ================================

function updateFaucetInput(code, pressed) {

    let now = performance.now();

    // Physical switches are normally closed.
    // Keyboard testing uses conventional controls.

    let waterOn = KEYBOARD_TEST
        ? pressed
        : !pressed;

    if (code === HOT_WATER_KEY) {

        if (rawHot !== waterOn) {
            rawHot = waterOn;
            hotChanged = now;
        }
    }

    if (code === COLD_WATER_KEY) {

        if (rawCold !== waterOn) {
            rawCold = waterOn;
            coldChanged = now;
        }
    }
}


// ================================
// SOAP INPUT
// ================================

function updateSoapInput(pressed) {

    if (rawSoap !== pressed) {

        rawSoap = pressed;
        soapChanged = performance.now();
    }
}


// ================================
// WATER CONTACT INPUT
// ================================

function updateWaterContact(pressed) {

    // Ignore repeated keydown events
    // when the circuit is already closed.

    if (waterContact === pressed) {
        return;
    }

    let now = performance.now();

    waterContact = pressed;

    if (now - lastWaterChange < WATER_DEBOUNCE) {
        return;
    }

    // Both connection and disconnection
    // count as activity events.

    waterEvents.push(now);

    lastWaterChange = now;

    totalWaterEvents++;
}


// ================================
// HAND DETECTION
// ================================

function updateHandDetection(now) {

    // In testing mode, hold SPACE
    // to simulate hands under water.

    if (KEYBOARD_TEST) {

        H = waterContact;

        return;
    }

    // Remove old connectivity events.

    waterEvents = waterEvents.filter(
        t => now - t <= WATER_ACTIVITY_WINDOW
    );

    // No activity for one second:
    // hands are considered removed.

    if (now - lastWaterChange >= WATER_OFF_DELAY) {

        H = false;
        waterEvents = [];

    }

    // Multiple recent changes:
    // hands are considered present.

    else if (waterEvents.length >= WATER_MIN_EVENTS) {

        H = true;

    }
}


// ================================
// KEYBOARD EVENTS
// ================================

document.addEventListener("keydown", event => {

    let code = event.code;

    if (
        code === HOT_WATER_KEY ||
        code === COLD_WATER_KEY ||
        code === WATER_KEY ||
        code === RESET_KEY
    ) {
        event.preventDefault();
    }

    if (event.repeat) return;

    if (
        code === HOT_WATER_KEY ||
        code === COLD_WATER_KEY
    ) {

        updateFaucetInput(code, true);

    }

    if (code === WATER_KEY) {

        updateWaterContact(true);

    }

    if (code === RESET_KEY) {

        resetMachine();

    }
});


document.addEventListener("keyup", event => {

    let code = event.code;

    if (
        code === HOT_WATER_KEY ||
        code === COLD_WATER_KEY ||
        code === WATER_KEY
    ) {
        event.preventDefault();
    }

    if (
        code === HOT_WATER_KEY ||
        code === COLD_WATER_KEY
    ) {

        updateFaucetInput(code, false);

    }

    if (code === WATER_KEY) {

        updateWaterContact(false);

    }
});


// ================================
// MOUSE EVENTS
// ================================

document.addEventListener("mousedown", event => {

    if (event.button === SOAP_MOUSE_BUTTON) {

        event.preventDefault();

        updateSoapInput(true);

    }
});


document.addEventListener("mouseup", event => {

    if (event.button === SOAP_MOUSE_BUTTON) {

        event.preventDefault();

        updateSoapInput(false);

    }
});


// ================================
// SENSOR UPDATE LOOP
// ================================

function updateSensors() {

    let now = performance.now();

    if (now - hotChanged >= FAUCET_DEBOUNCE) {

        hotWaterOn = rawHot;

    }

    if (now - coldChanged >= FAUCET_DEBOUNCE) {

        coldWaterOn = rawCold;

    }

    if (now - soapChanged >= SOAP_DEBOUNCE) {

        P = rawSoap;

    }

    // Either hot or cold water counts
    // as water running.

    W = hotWaterOn || coldWaterOn;

    updateHandDetection(now);
}


// ================================
// HAND SENSOR RESET
// ================================

function resetHandDetection() {

    waterEvents = [];

    lastWaterChange = -Infinity;

    totalWaterEvents = 0;

    H = false;
}


// ================================
// DEBUGGING HELPERS
// ================================

function timeSinceWaterActivity() {

    if (lastWaterChange === -Infinity) {

        return Infinity;

    }

    return performance.now() - lastWaterChange;
}


// ================================
// WINDOW FOCUS
// ================================

window.addEventListener("blur", () => {

    rawSoap = false;
    soapChanged = performance.now();

    resetHandDetection();

    if (KEYBOARD_TEST) {

        rawHot = false;
        rawCold = false;

        hotChanged = performance.now();
        coldChanged = performance.now();

        waterContact = false;

    }
});