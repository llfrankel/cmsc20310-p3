
// Current handwashing state
let state = "IDLE";

// true: DONE returns to IDLE after DONE_TIME, or starts a new wash when the water turns on.
// The animation page sets this false so DONE stays until the reset key.
let autoReset = true;

// Previous sensor values
let prevW = false;
let prevP = false;
let prevH = false;

// State timers
let stateStart = 0;
let latherElapsed = 0;
let latherStart = 0;
let lastUpdate = 0;

// Water usage timers (milliseconds)
let totalWaterTime = 0;
let wastedWaterTime = 0;
let wetTime = 0;
let rinseTime = 0;

// Error states
const errorStates = [
    "NO_WATER",
    "SHORT_WET",
    "LONG_WET",
    "NO_SOAP",
    "SHORT_LATHER",
    "LONG_RINSE"
];

// States where running water is "too much" (scenes show these as waste)
const wasteStates = ["LONG_WET", "NO_SOAP", "SHORT_LATHER", "LONG_RINSE"];

// States where pressing soap is a mistake and is ignored (scenes show "not yet")
const wrongSoapStates = [
    "NO_WATER", "WETTING", "SHORT_WET", "LONG_WET",
    "NO_SOAP", "SHORT_LATHER", "RINSING", "LONG_RINSE"
];

// Last wrong soap press (for the scenes' "not yet" reaction)
let note = "";
let noteTime = -Infinity;

// Visible waste tracking (for the scenes)
let handsOutSince = null; // water on without hands since
let wastingSince = null;  // current stretch of visible waste since

// Change the current state
function changeState(newState) {
    console.log(state + " -> " + newState);

    if (newState === "DONE") {
        console.log(
            "wash done: water " + (totalWaterTime / 1000).toFixed(1) + " s (" +
            waterUsed().toFixed(2) + " L), wasted " + (wastedWaterTime / 1000).toFixed(1) +
            " s (" + waterWasted().toFixed(2) + " L), efficiency " +
            waterEfficiency().toFixed(0) + "%"
        );
    }
    note = "";

    state = newState;
    stateStart = millis();
}

// Time spent in current state
function timeInState() {
    return millis() - stateStart;
}

// Total accumulated lathering time
function latherTime() {
    if (state === "LATHERING") {
        return Math.min(
            LATHER_TIME,
            latherElapsed + millis() - latherStart
        );
    }

    return latherElapsed;
}

// Remaining lathering time in seconds
function latherRemaining() {
    return Math.max(0, (LATHER_TIME - latherTime()) / 1000);
}

// Estimated water consumed in liters
function waterUsed() {
    return totalWaterTime / 1000 * FLOW_RATE_LPS;
}

// Estimated water wasted in liters
function waterWasted() {
    return wastedWaterTime / 1000 * FLOW_RATE_LPS;
}

// Estimated productive water usage in liters
function productiveWater() {
    return Math.max(0, waterUsed() - waterWasted());
}

// Water efficiency percentage
function waterEfficiency() {
    if (totalWaterTime === 0) {
        return 100;
    }

    return 100 * (totalWaterTime - wastedWaterTime)
        / totalWaterTime;
}

// Check whether current state is an error
function isErrorState() {
    return errorStates.includes(state);
}

// Reset all timers for a new user
function resetTimers() {
    totalWaterTime = 0;
    wastedWaterTime = 0;
    wetTime = 0;
    rinseTime = 0;

    latherElapsed = 0;
    latherStart = 0;
}

// Track water usage between frames
function trackWater(dt) {

    // No water consumption when faucet is off
    if (!prevW) {
        return;
    }

    // Always count running water
    totalWaterTime += dt;

    // Wetting only counts with hands under water
    if (
        prevH &&
        (state === "WETTING" || state === "LONG_WET")
    ) {
        wetTime += dt;
    }

    // Rinsing only counts with hands under water
    if (
        prevH &&
        (state === "RINSING" || state === "LONG_RINSE")
    ) {
        rinseTime += dt;
    }

    // Determine whether water is being used productively
    let productive = prevH && (
        state === "WETTING" ||
        state === "RINSING"
    );

    // Water outside productive conditions is wasted
    if (!productive) {
        wastedWaterTime += dt;
    }
}

// Main state machine
function updateMachine() {

    // Calculate elapsed time since previous update
    const now = millis();
    const dt = now - lastUpdate;
    lastUpdate = now;

    // Track water usage before changing states
    trackWater(dt);

    // Detect sensor transitions
    let waterOn = !prevW && W;
    let waterOff = prevW && !W;

    let soapPressed = !prevP && P;

    const stateBefore = state;

    switch (state) {

        case "IDLE":

            if (waterOn) {
                changeState("WETTING");
            }

            else if (soapPressed) {
                changeState("NO_WATER");
            }

            break;


        case "NO_WATER":

            if (waterOn) {
                changeState("WETTING");
            }

            break;


        case "WETTING":

            if (waterOff) {

                if (wetTime >= MIN_WET_TIME) {
                    changeState("READY_SOAP");
                }

                else {
                    changeState("SHORT_WET");
                }
            }

            else if (timeInState() >= MAX_WET_TIME) {
                changeState("LONG_WET");
            }

            break;


        case "SHORT_WET":

            if (waterOn) {
                changeState("WETTING");
            }

            break;


        case "LONG_WET":

            if (waterOff) {

                if (wetTime >= MIN_WET_TIME) {
                    changeState("READY_SOAP");
                }

                else {
                    changeState("SHORT_WET");
                }
            }

            break;


        case "READY_SOAP":

            if (waterOn) {
                changeState("NO_SOAP");
            }

            else if (soapPressed) {
                latherElapsed = 0;
                latherStart = now;

                changeState("LATHERING");
            }

            break;


        case "NO_SOAP":

            if (waterOff) {
                changeState("READY_SOAP");
            }

            break;


        case "LATHERING":

            // User has completed 20 seconds
            if (latherTime() >= LATHER_TIME) {
                latherElapsed = LATHER_TIME;

                changeState("LATHER_DONE");

                if (waterOn) {
                    changeState("RINSING");
                }
            }

            // Water turned on too early
            else if (waterOn) {
                latherElapsed = latherTime();

                changeState("SHORT_LATHER");
            }

            // Additional soap is ignored (scrub progress never goes back)

            break;


        case "SHORT_LATHER":

            // Resume lathering when water is turned off
            if (waterOff) {
                latherStart = now;

                changeState("LATHERING");
            }

            break;


        case "LATHER_DONE":

            // Extra soap here is ignored too
            if (waterOn) {
                changeState("RINSING");
            }

            break;


        case "RINSING":

            // Water off: done only if hands were actually rinsed;
            // otherwise back to waiting for a rinse
            if (waterOff) {
                changeState(rinseTime >= MIN_RINSE_TIME ? "DONE" : "LATHER_DONE");
            }

            else if (timeInState() >= MAX_RINSE_TIME) {
                changeState("LONG_RINSE");
            }

            break;


        case "LONG_RINSE":

            // Water off: done only if hands were actually rinsed;
            // otherwise back to waiting for a rinse
            if (waterOff) {
                changeState(rinseTime >= MIN_RINSE_TIME ? "DONE" : "LATHER_DONE");
            }

            break;


        case "DONE":

            // With autoReset off (animation page), only the reset key leaves DONE
            if (autoReset && waterOn) {
                resetTimers();

                changeState("WETTING");
            }

            else if (autoReset && timeInState() >= DONE_TIME) {
                resetTimers();

                changeState("IDLE");
            }

            break;
    }

    // Soap pressed at the wrong time (state didn't change)
    if (soapPressed && state === stateBefore && wrongSoapStates.includes(state)) {
        note = "Not yet";
        noteTime = now;
    }

    trackVisibleWaste(now);

    // Store sensor values for next frame
    prevW = W;
    prevP = P;
    prevH = H;
}


// Visible waste: water on in a waste state, or water on with no hands
// during wetting/rinsing for longer than HANDS_GRACE_TIME
function trackVisibleWaste(now) {
    if (W && !H) {
        if (handsOutSince === null) handsOutSince = now;
    }
    else {
        handsOutSince = null;
    }

    const dryWaste = (state === "WETTING" || state === "RINSING") &&
        handsOutSince !== null && now - handsOutSince >= HANDS_GRACE_TIME;
    const wasting = W && (wasteStates.includes(state) || dryWaste);

    if (wasting) {
        if (wastingSince === null) wastingSince = now;
    }
    else {
        wastingSince = null;
    }
}

// Start a fresh wash (R key); matches the faucet's current position
function resetWash() {
    resetTimers();
    changeState(W ? "WETTING" : "IDLE");
}

// Read-only view of the machine for the scenes
function snapshot() {
    // wetting/rinsing progress counts only time with hands under the water
    let t = timeInState();
    if (state === "WETTING") t = wetTime;
    if (state === "RINSING") t = rinseTime;

    return {
        state: state,
        t: t,
        growth: Math.min(1, latherTime() / LATHER_TIME),
        waterOn: W,
        hands: H,
        rinseMs: rinseTime, // total rinse so far (hands under), kept across stops
        note: note,
        noteAge: millis() - noteTime,
        wasting: wastingSince !== null,
        wastingMs: wastingSince === null ? 0 : millis() - wastingSince
    };
}
