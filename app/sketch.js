
let resetButton;

function setup() {
    let canvas = createCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    textFont("monospace");

    stateStart = millis();
    lastUpdate = millis();

    // Create an actual HTML reset button.
    resetButton = document.createElement("button");

    resetButton.textContent = "RESET";
    resetButton.type = "button";
    resetButton.tabIndex = -1;

    resetButton.style.position = "fixed";
    resetButton.style.zIndex = "1000";
    resetButton.style.backgroundColor = "#3c3c3c";
    resetButton.style.color = "#ffffff";
    resetButton.style.border = "1px solid #999999";
    resetButton.style.borderRadius = "6px";
    resetButton.style.fontFamily = "monospace";
    resetButton.style.fontSize = "16px";
    resetButton.style.cursor = "pointer";
    resetButton.style.touchAction = "manipulation";
    resetButton.style.boxSizing = "border-box";
    resetButton.style.userSelect = "none";

    document.body.appendChild(resetButton);

    // Works with touchscreen taps and mouse clicks.
    resetButton.addEventListener("click", function(event) {
        event.preventDefault();

        updateSensors();
        resetMachine();

        resetButton.blur();
    });

    // Keep the button aligned with the canvas.
    positionResetButton();
}


function draw() {
    updateSensors();
    updateMachine();
    drawDebugger();

    positionResetButton();
}


function positionResetButton() {
    let canvas = document.querySelector("canvas");
    let bounds = canvas.getBoundingClientRect();

    let scaleX = bounds.width / DISPLAY_WIDTH;
    let scaleY = bounds.height / DISPLAY_HEIGHT;

    resetButton.style.left =
        (bounds.left + 650 * scaleX) + "px";

    resetButton.style.top =
        (bounds.top + 430 * scaleY) + "px";

    resetButton.style.width =
        (130 * scaleX) + "px";

    resetButton.style.height =
        (40 * scaleY) + "px";
}


function drawSensor(label, active, x, y) {
    noStroke();

    if (active) {
        fill(70, 220, 100);
    } else {
        fill(80);
    }

    circle(x, y - 5, 12);

    fill(230);
    textSize(14);

    text(
        label + ": " + (active ? "ON" : "OFF"),
        x + 15,
        y
    );
}


function stateMessage() {
    switch (state) {
        case "IDLE":
            return "Turn on the faucet.";

        case "NO_WATER":
            return "Wet your hands before applying soap.";

        case "WETTING":
            if (wetTime < MIN_WET_TIME) {
                return "Wet your hands.";
            }
            return "Good! Turn off the water and apply soap.";

        case "SHORT_WET":
            return "You did not wet your hands long enough.";

        case "LONG_WET":
            return "You are using too much water.";

        case "READY_SOAP":
            return "Apply soap.";

        case "NO_SOAP":
            return "Turn off the water and apply soap.";

        case "LATHERING":
            return "Scrub your hands.";

        case "SHORT_LATHER":
            return "Turn off the water to continue scrubbing.";

        case "LATHER_DONE":
            return "Scrubbing complete! Turn on the water.";

        case "RINSING":
            if (rinseTime < MIN_RINSE_TIME) {
                return "Rinse your hands.";
            }
            return "Good! Turn off the water.";

        case "LONG_RINSE":
            return "You are rinsing for too long.";

        case "DONE":
            return "Handwashing complete!";

        default:
            return "";
    }
}


function drawDebugger() {
    background(20);

    textAlign(LEFT, BASELINE);
    noStroke();

    fill(255);
    textSize(22);
    text("Handwashing Debugger", 20, 30);


    // SENSOR INDICATORS

    fill(160);
    textSize(16);
    text("SENSORS", 20, 60);

    drawSensor("Hot water", hotWaterOn, 25, 85);
    drawSensor("Cold water", coldWaterOn, 25, 110);
    drawSensor("Water on (W)", W, 25, 135);
    drawSensor("Soap pressed (P)", P, 25, 160);
    drawSensor("Raw water contact", waterContact, 25, 185);
    drawSensor("Hands detected (H)", H, 25, 210);


    // WATER SENSOR ACTIVITY

    fill(160);
    textSize(16);
    text("WATER SENSOR ACTIVITY", 20, 245);

    fill(230);
    textSize(14);

    text(
        "Recent changes: " + waterEvents.length,
        20,
        270
    );

    text(
        "Total changes: " + totalWaterEvents,
        20,
        290
    );

    let lastChange = timeSinceWaterActivity();

    if (Number.isFinite(lastChange)) {
        text(
            "Last change: " +
            (lastChange / 1000).toFixed(2) +
            " s ago",
            20,
            310
        );
    } else {
        text("Last change: None", 20, 310);
    }


    // TIMERS

    fill(160);
    textSize(16);
    text("TIMERS", 410, 60);

    fill(230);
    textSize(14);

    text("Total water: " + seconds(totalWaterTime), 410, 85);
    text("Actual wetting: " + seconds(wetTime), 410, 110);
    text("Wetting water: " + seconds(wetWaterTime), 410, 135);
    text("Actual rinsing: " + seconds(rinseTime), 410, 160);
    text("Rinsing water: " + seconds(rinseWaterTime), 410, 185);

    text(
        "Scrubbing: " +
        seconds(latherElapsed) +
        " / " +
        LATHER_TIME / 1000 +
        " s",
        410,
        210
    );

    text("Wasted time: " + seconds(wastedWaterTime), 410, 235);
    text("No hands: " + seconds(noHandsTime), 410, 260);


    // WATER USAGE

    fill(160);
    textSize(16);
    text("WATER USAGE", 410, 290);

    fill(230);
    textSize(14);

    let used =
        totalWaterTime / 1000 * FLOW_RATE_LPS;

    let wasted =
        wastedWaterTime / 1000 * FLOW_RATE_LPS;

    let efficiency = 0;

    if (totalWaterTime > 0) {
        efficiency =
            (totalWaterTime - wastedWaterTime) /
            totalWaterTime * 100;
    }

    text(
        "Water used: " + used.toFixed(2) + " L",
        410,
        315
    );

    text(
        "Water wasted: " + wasted.toFixed(2) + " L",
        410,
        335
    );

    text(
        "Efficiency: " + efficiency.toFixed(1) + "%",
        410,
        355
    );


    // CURRENT STATE

    stroke(80);
    strokeWeight(1);
    line(20, 365, width - 20, 365);

    noStroke();

    textSize(16);
    fill(160);
    text("STATE:", 20, 390);

    if (state === "DONE") {
        fill(70, 220, 100);
    } else if (
        state === "NO_WATER" ||
        state === "SHORT_WET" ||
        state === "LONG_WET" ||
        state === "NO_SOAP" ||
        state === "SHORT_LATHER" ||
        state === "LONG_RINSE"
    ) {
        fill(255, 100, 100);
    } else {
        fill(255);
    }

    text(state, 90, 390);

    fill(230);
    textSize(14);
    text(stateMessage(), 20, 412);


    // WARNINGS

    fill(255, 100, 100);
    textSize(12);

    if (noHandsWarning) {
        text(
            "WARNING: Water running without hands!",
            20,
            433
        );
    }

    if (millis() < soapWarningUntil) {
        text(
            "WARNING: Not time for soap yet!",
            20,
            449
        );
    }


    // CURRENT INPUT MODE

    fill(140);
    textSize(12);

    if (KEYBOARD_TEST) {
        text("KEYBOARD TEST MODE", 20, 470);
    } else {
        text("MAKEY MAKEY MODE", 20, 470);
    }
}


function seconds(time) {
    return (time / 1000).toFixed(2) + " s";
}
