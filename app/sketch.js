// ================================
// SETUP
// ================================

function setup() {

    createCanvas(
        DISPLAY_WIDTH,
        DISPLAY_HEIGHT
    );

    textFont("monospace");

    stateStart = millis();
    lastUpdate = millis();
}


// ================================
// MAIN LOOP
// ================================

function draw() {

    updateSensors();

    updateMachine();

    drawDebugger();
}


// ================================
// SENSOR DISPLAY HELPER
// ================================

function drawSensor(label, value, x, y) {

    textSize(16);

    fill(30);

    text(label, x, y);

    if (value) {

        fill(25, 155, 75);

    }

    else {

        fill(150);

    }

    circle(x + 235, y - 5, 12);

    text(
        value ? "ON" : "OFF",
        x + 250,
        y
    );
}


// ================================
// STATE INSTRUCTIONS
// ================================

function stateMessage() {

    switch (state) {

        case "IDLE":

            return "Turn on the faucet.";

        case "NO_WATER":

            return "Wet your hands before using soap.";

        case "WETTING":

            if (wetTime < MIN_WET_TIME) {

                return "Keep wetting your hands.";

            }

            return "Turn off water and apply soap.";

        case "SHORT_WET":

            return "Wet your hands for at least 2 seconds.";

        case "LONG_WET":

            return "Turn off the water. Too much wetting.";

        case "READY_SOAP":

            return "Apply soap.";

        case "NO_SOAP":

            return "Turn off the water and apply soap.";

        case "LATHERING":

            return "Scrub your hands.";

        case "SHORT_LATHER":

            return "Turn off water to continue scrubbing.";

        case "LATHER_DONE":

            return "Turn on water and rinse.";

        case "RINSING":

            if (rinseTime < MIN_RINSE_TIME) {

                return "Keep rinsing your hands.";

            }

            return "Turn off the water when finished.";

        case "LONG_RINSE":

            return "Turn off the water. Too much rinsing.";

        case "DONE":

            return "Handwashing complete! Press R to reset.";

        default:

            return "";
    }
}


// ================================
// DEBUGGER
// ================================

function drawDebugger() {

    background(240);

    fill(25);

    textSize(22);

    text(
        "Handwashing Debugger",
        20,
        30
    );


    // ============================
    // SENSOR READINGS
    // ============================

    textSize(18);

    text("SENSORS", 20, 65);

    drawSensor(
        "Hot water",
        hotWaterOn,
        20,
        92
    );

    drawSensor(
        "Cold water",
        coldWaterOn,
        20,
        117
    );

    drawSensor(
        "Water running (W)",
        W,
        20,
        142
    );

    drawSensor(
        "Soap pressed (P)",
        P,
        20,
        167
    );

    drawSensor(
        "Raw water contact",
        waterContact,
        20,
        192
    );

    drawSensor(
        "Hands detected (H)",
        H,
        20,
        217
    );


    // ============================
    // WATER ACTIVITY
    // ============================

    fill(30);

    textSize(14);

    text(
        "Recent changes: " + waterEvents.length,
        20,
        244
    );

    text(
        "Total changes: " + totalWaterEvents,
        20,
        264
    );

    let inactivity = timeSinceWaterActivity();

    let inactivityText =
        Number.isFinite(inactivity)
        ? inactivity.toFixed(0) + " ms"
        : "--";

    text(
        "Last change: " + inactivityText,
        20,
        284
    );


    // ============================
    // DIVIDER
    // ============================

    stroke(180);

    line(390, 50, 390, 290);

    noStroke();


    // ============================
    // TIMERS
    // ============================

    fill(30);

    textSize(18);

    text("TIMERS", 410, 65);

    textSize(15);

    text(
        "Water running: " +
        (totalWaterTime / 1000).toFixed(1) + " s",
        410,
        92
    );

    text(
        "Actual wetting: " +
        (wetTime / 1000).toFixed(1) + " s",
        410,
        117
    );

    text(
        "Wetting water: " +
        (wetWaterTime / 1000).toFixed(1) + " s",
        410,
        142
    );

    text(
        "Actual rinsing: " +
        (rinseTime / 1000).toFixed(1) + " s",
        410,
        167
    );

    text(
        "Rinsing water: " +
        (rinseWaterTime / 1000).toFixed(1) + " s",
        410,
        192
    );

    text(
        "Scrubbing: " +
        (latherTime() / 1000).toFixed(1) + " / 20 s",
        410,
        217
    );

    text(
        "Wasted time: " +
        (wastedWaterTime / 1000).toFixed(1) + " s",
        410,
        242
    );

    text(
        "No hands: " +
        (noHandsTime / 1000).toFixed(1) + " s",
        410,
        267
    );


    // ============================
    // WATER CONSUMPTION
    // ============================

    stroke(180);

    line(20, 302, 780, 302);

    noStroke();

    fill(30);

    textSize(15);

    text(
        "Used: " +
        waterUsed().toFixed(2) + " L",
        20,
        327
    );

    fill(190, 55, 55);

    text(
        "Wasted: " +
        waterWasted().toFixed(2) + " L",
        270,
        327
    );

    fill(25, 135, 75);

    text(
        "Efficiency: " +
        waterEfficiency().toFixed(1) + "%",
        530,
        327
    );


    // ============================
    // CURRENT STATE
    // ============================

    stroke(180);

    line(20, 342, 780, 342);

    noStroke();

    if (isErrorState()) {

        fill(190, 45, 45);

    }

    else if (state === "DONE") {

        fill(25, 150, 70);

    }

    else {

        fill(25);

    }

    textSize(24);

    text(
        state,
        20,
        370
    );

    fill(30);

    textSize(16);

    text(
        stateMessage(),
        20,
        395
    );


    // ============================
    // WARNINGS
    // ============================

    textSize(15);

    if (noHandsWarning) {

        fill(200, 65, 25);

        text(
            "WARNING: Water running without hands!",
            20,
            419
        );
    }

    if (showSoapWarning()) {

        fill(200, 65, 25);

        text(
            "WARNING: Not yet! Incorrect soap timing.",
            20,
            440
        );
    }


    // ============================
    // CONTROL MODE
    // ============================

    fill(100);

    textSize(12);

    text(
        KEYBOARD_TEST
        ? "KEYBOARD TEST MODE"
        : "MAKEY MAKEY MODE",
        20,
        468
    );

    text(
        "R: Reset",
        695,
        468
    );
}