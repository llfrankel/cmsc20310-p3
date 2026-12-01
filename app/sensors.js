
// Processed sensor values
let hotWaterOn = false;
let coldWaterOn = false;

let W = false;
let P = false;
let H = false;

// Raw faucet and soap inputs
let rawHot = false;
let rawCold = false;
let rawSoap = false;

// Input change timestamps
let hotChanged = 0;
let coldChanged = 0;
let soapChanged = 0;

// Water sensor activity
let waterContact = false;
let waterEvents = [];
let lastWaterChange = -Infinity;
let totalWaterEvents = 0;


// FAUCET INPUT

function updateFaucetInput(code, pressed) {
    let now = performance.now();

    // Physical faucet contacts are normally closed.
    // Keyboard testing uses conventional held keys.
    let waterOn = KEYBOARD_TEST ? pressed : !pressed;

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


// SOAP INPUT

function updateSoapInput(pressed) {
    if (rawSoap !== pressed) {
        rawSoap = pressed;
        soapChanged = performance.now();
    }
}


// WATER CONTACT INPUT

function updateWaterContact(pressed) {
    if (waterContact === pressed) {
        return;
    }

    waterContact = pressed;

    let now = performance.now();

    if (now - lastWaterChange < WATER_DEBOUNCE) {
        return;
    }

    lastWaterChange = now;

    waterEvents.push(now);
    totalWaterEvents++;
}


// HAND DETECTION

function updateHandDetection(now) {
    if (KEYBOARD_TEST) {
        H = waterContact;
        return;
    }

    // Remove events outside the activity window.
    waterEvents = waterEvents.filter(function(eventTime) {
        return now - eventTime <= WATER_ACTIVITY_WINDOW;
    });

    // Hands are no longer detected after inactivity.
    if (now - lastWaterChange >= WATER_OFF_DELAY) {
        H = false;
        waterEvents = [];
        return;
    }

    // Enough contact changes indicate hand movement.
    if (waterEvents.length >= WATER_MIN_EVENTS) {
        H = true;
    }
}


// KEYBOARD INPUT

document.addEventListener("keydown", function(event) {
    let code = event.code;

    if (
        code === HOT_WATER_KEY ||
        code === COLD_WATER_KEY ||
        code === WATER_KEY ||
        code === SOAP_KEY ||
        code === RESET_KEY
    ) {
        event.preventDefault();
    }

    if (event.repeat) {
        return;
    }

    if (
        code === HOT_WATER_KEY ||
        code === COLD_WATER_KEY
    ) {
        updateFaucetInput(code, true);
    }

    if (code === WATER_KEY) {
        updateWaterContact(true);
    }

    if (code === SOAP_KEY) {
        updateSoapInput(true);
    }

    if (code === RESET_KEY) {
        resetMachine();
    }
});


document.addEventListener("keyup", function(event) {
    let code = event.code;

    if (
        code === HOT_WATER_KEY ||
        code === COLD_WATER_KEY ||
        code === WATER_KEY ||
        code === SOAP_KEY ||
        code === RESET_KEY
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

    if (code === SOAP_KEY) {
        updateSoapInput(false);
    }
});


// UPDATE PROCESSED SENSOR VALUES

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

    // Water is on if either faucet is on.
    W = hotWaterOn || coldWaterOn;

    updateHandDetection(now);
}


// RESET HAND DETECTION

function resetHandDetection() {
    H = false;
    waterEvents = [];
    lastWaterChange = -Infinity;
    totalWaterEvents = 0;
}


function timeSinceWaterActivity() {
    if (!Number.isFinite(lastWaterChange)) {
        return Infinity;
    }

    return performance.now() - lastWaterChange;
}


// HANDLE LOSS OF WINDOW FOCUS

window.addEventListener("blur", function() {
    rawSoap = false;
    soapChanged = performance.now();

    resetHandDetection();

    if (KEYBOARD_TEST) {
        rawHot = false;
        rawCold = false;
        waterContact = false;

        hotChanged = performance.now();
        coldChanged = performance.now();
    }
});
