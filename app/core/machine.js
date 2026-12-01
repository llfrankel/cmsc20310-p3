// ================================
// STATE MACHINE
// ================================

let state = "IDLE";

let stateStart = 0;
let lastUpdate = 0;

let prevW = false;
let prevP = false;
let prevH = false;


// ================================
// HANDWASHING TIMERS
// ================================

let wetTime = 0;
let rinseTime = 0;

let wetWaterTime = 0;
let rinseWaterTime = 0;

let latherElapsed = 0;


// ================================
// WATER STATISTICS
// ================================

let totalWaterTime = 0;
let wastedWaterTime = 0;

let noHandsTime = 0;

let noHandsWarning = false;


// ================================
// SOAP FEEDBACK
// ================================

let soapWarningUntil = 0;


// ================================
// ERROR STATES
// ================================

const errorStates = [

    "NO_WATER",
    "SHORT_WET",
    "LONG_WET",
    "NO_SOAP",
    "SHORT_LATHER",
    "LONG_RINSE"

];


// ================================
// STATE HELPERS
// ================================

function changeState(newState) {

    if (state === newState) return;

    console.log(state + " -> " + newState);

    state = newState;

    stateStart = millis();
}


function timeInState() {

    return millis() - stateStart;
}


function isErrorState() {

    return errorStates.includes(state);
}


// ================================
// LATHER TIMER
// ================================

function latherTime() {

    return Math.min(
        latherElapsed,
        LATHER_TIME
    );
}


function latherRemaining() {

    return Math.max(
        0,
        (LATHER_TIME - latherElapsed) / 1000
    );
}


// ================================
// WATER STATISTICS HELPERS
// ================================

function waterUsed() {

    return totalWaterTime / 1000 * FLOW_RATE_LPS;
}


function waterWasted() {

    return wastedWaterTime / 1000 * FLOW_RATE_LPS;
}


function productiveWater() {

    return waterUsed() - waterWasted();
}


function waterEfficiency() {

    if (totalWaterTime === 0) {

        return 100;

    }

    return 100 *
        (totalWaterTime - wastedWaterTime)
        / totalWaterTime;
}


// ================================
// RESET
// ================================

function resetMachine() {

    state = "IDLE";

    stateStart = millis();
    lastUpdate = millis();

    wetTime = 0;
    rinseTime = 0;

    wetWaterTime = 0;
    rinseWaterTime = 0;

    latherElapsed = 0;

    totalWaterTime = 0;
    wastedWaterTime = 0;

    noHandsTime = 0;
    noHandsWarning = false;

    soapWarningUntil = 0;

    resetHandDetection();

    prevW = W;
    prevP = P;
    prevH = H;

    // If the faucet is currently running,
    // begin wetting immediately after reset.

    if (W) {

        changeState("WETTING");

    }
}


// ================================
// SOAP WARNING
// ================================

function triggerSoapWarning() {

    soapWarningUntil = millis() + 1500;

}


function showSoapWarning() {

    return millis() < soapWarningUntil;
}


// ================================
// WATER AND TIME TRACKING
// ================================

function trackTime(dt) {

    // Use previous sensor values because
    // they represent the elapsed interval.

    if (prevW) {

        totalWaterTime += dt;

        // Track continuous water use
        // during the wetting phase.

        if (
            state === "WETTING" ||
            state === "LONG_WET"
        ) {

            wetWaterTime += dt;

            if (prevH) {

                wetTime += dt;

            }
        }

        // Track water use during rinsing.

        if (
            state === "RINSING" ||
            state === "LONG_RINSE"
        ) {

            rinseWaterTime += dt;

            if (prevH) {

                rinseTime += dt;

            }
        }

        // Water running without hands
        // is immediately considered waste.

        if (!prevH) {

            noHandsTime += dt;

        }

        else {

            noHandsTime = 0;

        }

        // Productive water is water used
        // with hands present during the
        // appropriate wetting/rinsing period.

        let productive = false;

        if (
            prevH &&
            state === "WETTING" &&
            wetWaterTime <= MAX_WET_TIME
        ) {

            productive = true;

        }

        if (
            prevH &&
            state === "RINSING" &&
            rinseWaterTime <= MAX_RINSE_TIME
        ) {

            productive = true;

        }

        if (!productive) {

            wastedWaterTime += dt;

        }
    }

    else {

        noHandsTime = 0;

    }

    // Lather timer only progresses
    // while water is off.

    if (
        state === "LATHERING" &&
        !prevW
    ) {

        latherElapsed += dt;

        latherElapsed = Math.min(
            latherElapsed,
            LATHER_TIME
        );

    }
}


// ================================
// STARTING PHASES
// ================================

function startWetting() {

    wetWaterTime = 0;
    wetTime = 0;

    changeState("WETTING");
}


function startRinsing() {

    rinseWaterTime = 0;
    rinseTime = 0;

    changeState("RINSING");
}


// ================================
// MAIN STATE MACHINE
// ================================

function updateMachine() {

    let now = millis();

    let dt = Math.max(
        0,
        now - lastUpdate
    );

    lastUpdate = now;

    trackTime(dt);


    // Detect rising and falling edges.

    let waterOn = W && !prevW;

    let waterOff = !W && prevW;

    let soapPressed = P && !prevP;


    // Reset the continuous no-hands timer
    // when hands return or water stops.

    if (!W || H) {

        noHandsTime = 0;

    }

    noHandsWarning =
        W &&
        !H &&
        noHandsTime >= NO_HANDS_WARNING_TIME;


    // ============================
    // STATE TRANSITIONS
    // ============================

    switch (state) {


        // ------------------------
        // WAITING
        // ------------------------

        case "IDLE":

            if (W) {

                startWetting();

            }

            else if (soapPressed) {

                changeState("NO_WATER");

            }

            break;


        // ------------------------
        // SOAP BEFORE WATER
        // ------------------------

        case "NO_WATER":

            if (W) {

                startWetting();

            }

            else if (soapPressed) {

                triggerSoapWarning();

            }

            break;


        // ------------------------
        // WETTING
        // ------------------------

        case "WETTING":

            if (waterOff) {

                if (wetTime >= MIN_WET_TIME) {

                    changeState("READY_SOAP");

                }

                else {

                    changeState("SHORT_WET");

                }
            }

            else if (
                W &&
                wetWaterTime > MAX_WET_TIME
            ) {

                changeState("LONG_WET");

            }

            if (soapPressed) {

                triggerSoapWarning();

            }

            break;


        // ------------------------
        // STOPPED WETTING TOO EARLY
        // ------------------------

        case "SHORT_WET":

            if (W) {

                startWetting();

            }

            if (soapPressed) {

                triggerSoapWarning();

            }

            break;


        // ------------------------
        // WETTING TOO LONG
        // ------------------------

        case "LONG_WET":

            if (waterOff) {

                if (wetTime >= MIN_WET_TIME) {

                    changeState("READY_SOAP");

                }

                else {

                    changeState("SHORT_WET");

                }
            }

            if (soapPressed) {

                triggerSoapWarning();

            }

            break;


        // ------------------------
        // READY FOR SOAP
        // ------------------------

        case "READY_SOAP":

            if (W) {

                changeState("NO_SOAP");

                if (soapPressed) {

                    triggerSoapWarning();

                }
            }

            else if (soapPressed) {

                latherElapsed = 0;

                changeState("LATHERING");

            }

            break;


        // ------------------------
        // WATER ON BEFORE SOAP
        // ------------------------

        case "NO_SOAP":

            if (!W) {

                changeState("READY_SOAP");

            }

            if (soapPressed) {

                triggerSoapWarning();

            }

            break;


        // ------------------------
        // SCRUBBING
        // ------------------------

        case "LATHERING":

            if (latherElapsed >= LATHER_TIME) {

                latherElapsed = LATHER_TIME;

                if (W) {

                    startRinsing();

                }

                else {

                    changeState("LATHER_DONE");

                }
            }

            else if (W) {

                changeState("SHORT_LATHER");

            }

            // Extra soap is ignored.

            break;


        // ------------------------
        // WATER ON DURING SCRUBBING
        // ------------------------

        case "SHORT_LATHER":

            // Timer remains paused
            // while water is running.

            if (!W) {

                changeState("LATHERING");

            }

            break;


        // ------------------------
        // SCRUBBING COMPLETE
        // ------------------------

        case "LATHER_DONE":

            if (W) {

                startRinsing();

            }

            // Extra soap is ignored.

            break;


        // ------------------------
        // RINSING
        // ------------------------

        case "RINSING":

            if (waterOff) {

                if (rinseTime >= MIN_RINSE_TIME) {

                    changeState("DONE");

                }

                else {

                    changeState("LATHER_DONE");

                }
            }

            else if (
                W &&
                rinseWaterTime > MAX_RINSE_TIME
            ) {

                changeState("LONG_RINSE");

            }

            break;


        // ------------------------
        // RINSING TOO LONG
        // ------------------------

        case "LONG_RINSE":

            if (waterOff) {

                if (rinseTime >= MIN_RINSE_TIME) {

                    changeState("DONE");

                }

                else {

                    changeState("LATHER_DONE");

                }
            }

            break;


        // ------------------------
        // HANDWASHING COMPLETE
        // ------------------------

        case "DONE":

            // Wait for manual reset using R.
            // Extra soap is ignored.

            break;

    }


    // Save previous sensor values.

    prevW = W;
    prevP = P;
    prevH = H;
}