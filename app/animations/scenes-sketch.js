
const allScenes = {
    rocket: rocketScene,
    pot: potScene
};

const current =
    new URLSearchParams(location.search).get("scene") ||
    "rocket";

const BASE_W = DISPLAY_WIDTH;
const BASE_H = DISPLAY_HEIGHT;

let showDebug = true;

// States associated with excessive water use.
const wasteStates = [
    "LONG_WET",
    "NO_SOAP",
    "SHORT_LATHER",
    "LONG_RINSE"
];

// Continuous water waste tracking.
let wastingSince = null;

// Reset button.
let resetButton;
let resetButtonVisual;


// SETUP

function setup() {
    createCanvas(windowWidth, windowHeight);

    stateStart = millis();
    lastUpdate = millis();

    createResetButton();
}


function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
    positionResetButton();
}


// ANIMATION DATA

function snapshot() {
    let now = millis();

    // Determine whether water is being used productively.
    let productive = W && H && (
        (
            state === "WETTING" &&
            wetWaterTime <= MAX_WET_TIME
        ) ||
        (
            state === "RINSING" &&
            rinseWaterTime <= MAX_RINSE_TIME
        )
    );

    let wasting = W && !productive;

    // Track the duration of continuous water waste.
    if (wasting) {
        if (wastingSince === null) {
            wastingSince = now;
        }
    } else {
        wastingSince = null;
    }

    let wastingMs = wastingSince === null
        ? 0
        : now - wastingSince;

    // Use actual handwashing time, rather than
    // simply the amount of time the faucet is on.
    let t = timeInState();

    if (
        state === "WETTING" ||
        state === "LONG_WET"
    ) {
        t = wetTime;
    }

    if (
        state === "RINSING" ||
        state === "LONG_RINSE"
    ) {
        t = rinseTime;
    }

    if (
        state === "LATHERING" ||
        state === "SHORT_LATHER"
    ) {
        t = latherElapsed;
    }

    // Scrubbing progress from 0 to 1.
    let growth = constrain(
        latherElapsed / LATHER_TIME,
        0,
        1
    );

    // Incorrect soap usage feedback.
    let note = showSoapWarning();

    let noteAge = note
        ? Math.max(
            0,
            now - (soapWarningUntil - 1500)
        )
        : Infinity;

    return {
        state: state,
        t: t,

        waterOn: W,
        hands: H,
        soap: P,

        hotWater: hotWaterOn,
        coldWater: coldWaterOn,

        growth: growth,

        wetMs: wetTime,
        rinseMs: rinseTime,
        latherMs: latherElapsed,

        wasting: wasting,
        wastingMs: wastingMs,

        note: note,
        noteAge: noteAge,

        totalWaterMs: totalWaterTime,
        wastedWaterMs: wastedWaterTime,

        noHandsWarning: noHandsWarning
    };
}


// MAIN DRAW LOOP

function draw() {
    updateSensors();
    updateMachine();

    const s = snapshot();

    const k = min(
        width / BASE_W,
        height / BASE_H
    );

    push();

    translate(
        (width - BASE_W * k) / 2,
        (height - BASE_H * k) / 2
    );

    scale(k);

    // Select the animation.
    const allScenes = {
        rocket: rocketScene,
        pot: potScene,
        firetruck: firetruckScene
    };

    push();

    translate(
        (BASE_W - (sc.w || BASE_W)) / 2,
        0
    );

    sc.draw(s);

    pop();

    // Optional debugging information.
    if (showDebug) {
        drawDebugInfo(s);
    }

    pop();

    positionResetButton();
}


// DEBUG INFORMATION

function drawDebugInfo(s) {
    noStroke();

    fill(0, 180);
    rect(5, BASE_H - 30, 620, 25, 5);

    fill(255);
    textAlign(LEFT, CENTER);
    textSize(12);

    text(
        s.state +
        "   W=" + Number(W) +
        " P=" + Number(P) +
        " H=" + Number(H) +
        "   Water: " +
        (totalWaterTime / 1000).toFixed(1) +
        "s   Wasted: " +
        (wastedWaterTime / 1000).toFixed(1) +
        "s",
        12,
        BASE_H - 17
    );
}


// RESET BUTTON

function createResetButton() {
    // Invisible clickable region.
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
    resetButton.style.webkitTapHighlightColor =
        "transparent";

    // Visible part of the reset button.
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

    // Visual feedback when pressed.
    resetButton.addEventListener(
        "pointerdown",
        function() {
            resetButtonVisual.style.backgroundColor =
                "#777777";

            resetButtonVisual.style.borderColor =
                "#ffffff";
        }
    );

    resetButton.addEventListener(
        "pointerup",
        restoreResetColor
    );

    resetButton.addEventListener(
        "pointerleave",
        restoreResetColor
    );

    resetButton.addEventListener(
        "pointercancel",
        restoreResetColor
    );

    resetButton.addEventListener(
        "lostpointercapture",
        restoreResetColor
    );

    window.addEventListener(
        "blur",
        restoreResetColor
    );

    // Reset the handwashing machine.
    resetButton.addEventListener(
        "click",
        function(event) {
            event.preventDefault();

            updateSensors();
            resetMachine();

            wastingSince = null;

            resetSceneVisuals();

            resetButton.blur();
        }
    );

    positionResetButton();
}


// RESET BUTTON COLOR

function restoreResetColor() {
    resetButtonVisual.style.backgroundColor =
        "#3c3c3c";

    resetButtonVisual.style.borderColor =
        "#999999";
}


// RESET ANIMATION VISUALS

function resetSceneVisuals() {
    // Rocket animation.
    rocketScene.sky = null;
    rocketScene.fuel = 0;
    rocketScene.aim = 0;
    rocketScene.puddle = 0;
    rocketScene.launchFuel = 0;
    rocketScene.lift = 0;
    rocketScene.flash = 0;
    rocketScene.arrivedAt = -Infinity;
    rocketScene.lastMode = "";
    rocketScene.starSpeed = 0;

    // Pot animation.
    potScene.showGrowth = 0;
    potScene.showDroop = 0.3;
    potScene.showSun = 0;
    potScene.showRain = 0;
    potScene.showBloom = 0;
    potScene.showDark = 0;
    potScene.sky = null;
    potScene.lastExpr = "";
    potScene.exprSince = millis();
    potScene.drops = [];
}


// POSITION RESET BUTTON

function positionResetButton() {
    const canvas = document.querySelector("canvas");
    const bounds = canvas.getBoundingClientRect();

    const k = Math.min(
        bounds.width / BASE_W,
        bounds.height / BASE_H
    );

    const offsetX =
        bounds.left +
        (bounds.width - BASE_W * k) / 2;

    const offsetY =
        bounds.top +
        (bounds.height - BASE_H * k) / 2;

    // Visible button.
    const buttonX = 650;
    const buttonY = 430;
    const buttonWidth = 130;
    const buttonHeight = 40;

    // Enlarged invisible hitbox.
    const hitboxPadding = 10;

    resetButton.style.left =
        (offsetX +
        (buttonX - hitboxPadding) * k) + "px";

    resetButton.style.top =
        (offsetY +
        (buttonY - hitboxPadding) * k) + "px";

    resetButton.style.width =
        ((buttonWidth + 2 * hitboxPadding) * k) + "px";

    resetButton.style.height =
        ((buttonHeight + 2 * hitboxPadding) * k) + "px";

    resetButtonVisual.style.left =
        (hitboxPadding * k) + "px";

    resetButtonVisual.style.top =
        (hitboxPadding * k) + "px";

    resetButtonVisual.style.width =
        (buttonWidth * k) + "px";

    resetButtonVisual.style.height =
        (buttonHeight * k) + "px";
}


// ADDITIONAL KEYBOARD CONTROLS

document.addEventListener("keydown", function(event) {
    if (event.repeat) return;

    // sensors.js already handles the machine reset.
    if (event.code === RESET_KEY) {
        wastingSince = null;
        resetSceneVisuals();
    }

    // D toggles the debug information.
    if (event.code === "KeyD") {
        showDebug = !showDebug;
    }
});
