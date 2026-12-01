
let resetButton;
let resetButtonVisual;

function setup() {
    createCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);
    textFont("monospace");

    stateStart = millis();
    lastUpdate = millis();

    // Create the invisible reset hitbox.
    resetButton = document.createElement("button");

    resetButton.type = "button";
    resetButton.tabIndex = -1;
    resetButton.setAttribute("aria-label", "Reset");

    resetButton.style.position = "fixed";
    resetButton.style.zIndex = "1000";
    resetButton.style.background = "transparent";
    resetButton.style.border = "none";
    resetButton.style.padding = "0";
    resetButton.style.margin = "0";
    resetButton.style.outline = "none";
    resetButton.style.cursor = "pointer";
    resetButton.style.touchAction = "manipulation";
    resetButton.style.userSelect = "none";
    resetButton.style.webkitTapHighlightColor = "transparent";

    // Create the visible button.
    resetButtonVisual = document.createElement("span");

    resetButtonVisual.textContent = "RESET";

    resetButtonVisual.style.position = "absolute";
    resetButtonVisual.style.backgroundColor = "#3c3c3c";
    resetButtonVisual.style.color = "#ffffff";
    resetButtonVisual.style.border = "1px solid #999999";
    resetButtonVisual.style.borderRadius = "6px";
    resetButtonVisual.style.fontFamily = "monospace";
    resetButtonVisual.style.fontSize = "16px";
    resetButtonVisual.style.boxSizing = "border-box";

    resetButtonVisual.style.display = "flex";
    resetButtonVisual.style.alignItems = "center";
    resetButtonVisual.style.justifyContent = "center";
    resetButtonVisual.style.pointerEvents = "none";

    resetButton.appendChild(resetButtonVisual);
    document.body.appendChild(resetButton);

    // Change the button color when pressed.
    resetButton.addEventListener("pointerdown", function() {
        resetButtonVisual.style.backgroundColor = "#777777";
        resetButtonVisual.style.borderColor = "#ffffff";
    });

    // Restore the original color when released.
    resetButton.addEventListener("pointerup", restoreResetColor);
    resetButton.addEventListener("pointerleave", restoreResetColor);
    resetButton.addEventListener("pointercancel", restoreResetColor);
    resetButton.addEventListener("lostpointercapture", restoreResetColor);

    window.addEventListener("blur", restoreResetColor);

    // Reset when any part of the hitbox is tapped.
    resetButton.addEventListener("click", function(event) {
        event.preventDefault();

        updateSensors();
        resetMachine();

        resetButton.blur();
    });

    positionResetButton();
}


function draw() {
    updateSensors();
    updateMachine();
    drawDebugger();

    positionResetButton();
}


// RESET BUTTON COLOR

function restoreResetColor() {
    resetButtonVisual.style.backgroundColor = "#3c3c3c";
    resetButtonVisual.style.borderColor = "#999999";
}


// RESET BUTTON POSITION AND HITBOX

function positionResetButton() {
    let canvas = document.querySelector("canvas");
    let bounds = canvas.getBoundingClientRect();

    let scaleX = bounds.width / DISPLAY_WIDTH;
    let scaleY = bounds.height / DISPLAY_HEIGHT;

    // Visible button dimensions.
    let buttonX = 650;
    let buttonY = 430;
    let buttonWidth = 130;
    let buttonHeight = 40;

    // Extra clickable area on each side.
    let hitboxPadding = 10;

    // Position the larger invisible hitbox.
    resetButton.style.left =
        (bounds.left +
        (buttonX - hitboxPadding) * scaleX) + "px";

    resetButton.style.top =
        (bounds.top +
        (buttonY - hitboxPadding) * scaleY) + "px";

    resetButton.style.width =
        ((buttonWidth + 2 * hitboxPadding) * scaleX) + "px";

    resetButton.style.height =
        ((buttonHeight + 2 * hitboxPadding) * scaleY) + "px";

    // Position the visible button inside the hitbox.
    resetButtonVisual.style.left =
        (hitboxPadding * scaleX) + "px";

    resetButtonVisual.style.top =
        (hitboxPadding * scaleY) + "px";

    resetButtonVisual.style.width =
        (buttonWidth * scaleX) + "px";

    resetButtonVisual.style.height =
        (buttonHeight * scaleY) + "px";
}


// SENSOR INDICATOR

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


// STATE MESSAGES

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


// DEBUGGER DISPLAY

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
