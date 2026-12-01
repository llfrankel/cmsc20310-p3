
// ========================================
// REGISTER ANIMATION SCENES
// ========================================

const allScenes = {};

if (typeof rocketScene !== "undefined") {
    allScenes.rocket = rocketScene;
}

if (typeof potScene !== "undefined") {
    allScenes.pot = potScene;
}

if (typeof firetruckScene !== "undefined") {
    allScenes.firetruck = firetruckScene;
}


// ========================================
// SELECT CURRENT SCENE
// ========================================

const params = new URLSearchParams(
    window.location.search
);

const sceneName = params.get("scene") || "rocket";

let currentScene = allScenes[sceneName];

const BASE_W = DISPLAY_WIDTH;
const BASE_H = DISPLAY_HEIGHT;

let showDebug = false;
let wastingSince = null;

const wasteStates = [
    "LONG_WET",
    "NO_SOAP",
    "SHORT_LATHER",
    "LONG_RINSE"
];


// ========================================
// DISPLAY VARIABLES
// ========================================

let mainCanvas;
let resetButton;
let resetVisual;

let canvasScale = 1;
let offsetX = 0;
let offsetY = 0;


// ========================================
// SETUP
// ========================================

function setup() {

    mainCanvas = createCanvas(
        windowWidth,
        windowHeight
    );

    pixelDensity(1);
    frameRate(60);

    stateStart = millis();
    lastUpdate = millis();

    createResetButton();
    updateCanvasLayout();
}


// ========================================
// MAIN DRAW LOOP
// ========================================

function draw() {

    updateSensors();
    updateMachine();

    background(0);

    updateCanvasLayout();

    const s = snapshot();

    push();

    translate(offsetX, offsetY);
    scale(canvasScale);

    if (!currentScene) {

        drawSceneError(
            "Animation could not be loaded: " +
            sceneName
        );

    } else {

        try {

            push();

            // Support scenes with different
            // native drawing widths.

            const sceneWidth =
                currentScene.w || BASE_W;

            translate(
                (BASE_W - sceneWidth) / 2,
                0
            );

            currentScene.draw(s);

            pop();

        } catch (error) {

            console.error(
                "Animation error:",
                sceneName,
                error
            );

            pop();

            drawSceneError(error.message);

        }
    }

    if (showDebug) {
        drawDebugOverlay(s);
    }

    pop();

    positionResetButton();
}


// ========================================
// CREATE SHARED STATE SNAPSHOT
// ========================================

function snapshot() {

    const now = millis();

    const wetPhase = [
        "WETTING",
        "SHORT_WET",
        "LONG_WET"
    ].includes(state);

    const rinsePhase = [
        "RINSING",
        "LONG_RINSE"
    ].includes(state);

    const latherPhase = [
        "LATHERING",
        "SHORT_LATHER",
        "LATHER_DONE"
    ].includes(state);


    // Determine whether the running
    // water is being used productively.

    const productive =
        W &&
        H &&
        (
            (
                state === "WETTING" &&
                wetWaterTime <= MAX_WET_TIME
            )
            ||
            (
                state === "RINSING" &&
                rinseWaterTime <= MAX_RINSE_TIME
            )
        );

    const wasting = W && !productive;


    // Track continuous water waste.

    if (wasting) {

        if (wastingSince === null) {
            wastingSince = now;
        }

    } else {

        wastingSince = null;
    }

    const wastingMs =
        wastingSince === null
        ? 0
        : now - wastingSince;


    // Time supplied to each animation.

    let t = timeInState();

    if (wetPhase) {

        t = wetTime;

    } else if (rinsePhase) {

        t = rinseTime;

    } else if (latherPhase) {

        t = latherElapsed;
    }


    // Normalized animation progress.

    const wetProgress = constrain(
        wetTime / MIN_WET_TIME,
        0,
        1
    );

    const growth = constrain(
        latherElapsed / LATHER_TIME,
        0,
        1
    );

    const rinseProgress = constrain(
        rinseTime / MIN_RINSE_TIME,
        0,
        1
    );


    // Temporary soap warning.

    const note = showSoapWarning();

    const noteAge = note
        ? Math.max(
            0,
            now - (soapWarningUntil - 1500)
        )
        : 0;


    // Shared interface for all animations.

    return {

        state: state,

        t: t,

        waterOn: W,

        hotWaterOn: hotWaterOn,
        coldWaterOn: coldWaterOn,

        hands: H,
        soap: P,

        wetMs: wetTime,
        wetProgress: wetProgress,

        latherMs: latherElapsed,
        growth: growth,

        rinseMs: rinseTime,
        rinseProgress: rinseProgress,

        wasting: wasting,
        wastingMs: wastingMs,

        productive: productive,

        note: note,
        noteAge: noteAge,

        waterUsed: waterUsed(),
        waterWasted: waterWasted(),

        noHandsWarning: noHandsWarning
    };
}


// ========================================
// CANVAS LAYOUT
// ========================================

function updateCanvasLayout() {

    canvasScale = Math.min(
        width / BASE_W,
        height / BASE_H
    );

    offsetX =
        (width - BASE_W * canvasScale) / 2;

    offsetY =
        (height - BASE_H * canvasScale) / 2;
}


function windowResized() {

    resizeCanvas(
        windowWidth,
        windowHeight
    );

    updateCanvasLayout();
    positionResetButton();
}


// ========================================
// RESET ANIMATION VISUALS
// ========================================

function resetSceneVisuals() {

    // Rocket animation

    if (typeof rocketScene !== "undefined") {

        Object.assign(rocketScene, {

            sky: 0,
            fuel: 0,
            aim: 0,
            puddle: 0,

            launchFuel: 0,
            lift: 0,
            flash: 0,

            arrivedAt: 0,
            lastMode: null,
            starSpeed: 0
        });
    }


    // Plant animation

    if (typeof potScene !== "undefined") {

        Object.assign(potScene, {

            showGrowth: 0,
            showDroop: 0,
            showSun: 0,
            showRain: 0,
            showBloom: 0,
            showDark: 0,

            sky: 0,

            lastExpr: null,
            exprSince: 0,

            drops: []
        });
    }


    // Firetruck animation

    if (
        typeof firetruckScene !== "undefined" &&
        typeof firetruckScene.reset === "function"
    ) {

        firetruckScene.reset();
        firetruckScene.resetArmed = false;
    }


    wastingSince = null;
}


// ========================================
// RESET ENTIRE ANIMATION
// ========================================

function resetAnimation() {

    updateSensors();

    resetMachine();

    resetSceneVisuals();
}


// ========================================
// CREATE TOUCHSCREEN RESET BUTTON
// ========================================

function createResetButton() {

    resetButton = document.createElement("button");

    resetButton.type = "button";

    resetButton.style.position = "fixed";
    resetButton.style.zIndex = "1000";
    resetButton.style.background = "transparent";
    resetButton.style.border = "none";
    resetButton.style.margin = "0";
    resetButton.style.padding = "0";
    resetButton.style.cursor = "pointer";
    resetButton.style.touchAction = "manipulation";

    resetButton.style.webkitTapHighlightColor =
        "transparent";


    // Visible portion of the button.

    resetVisual = document.createElement("span");

    resetVisual.textContent = "RESET";

    resetVisual.style.position = "absolute";

    resetVisual.style.display = "flex";

    resetVisual.style.alignItems = "center";
    resetVisual.style.justifyContent = "center";

    resetVisual.style.background = "#3c3c3c";

    resetVisual.style.border =
        "1px solid #999999";

    resetVisual.style.borderRadius = "6px";

    resetVisual.style.color = "#ffffff";

    resetVisual.style.fontFamily = "monospace";

    resetVisual.style.pointerEvents = "none";

    resetVisual.style.boxSizing = "border-box";

    resetButton.appendChild(resetVisual);

    document.body.appendChild(resetButton);


    // Visual feedback when pressed.

    function pressed() {

        resetVisual.style.background = "#777777";

        resetVisual.style.borderColor =
            "#ffffff";
    }

    function released() {

        resetVisual.style.background = "#3c3c3c";

        resetVisual.style.borderColor =
            "#999999";
    }


    resetButton.addEventListener(
        "pointerdown",
        pressed
    );

    resetButton.addEventListener(
        "pointerup",
        released
    );

    resetButton.addEventListener(
        "pointerleave",
        released
    );

    resetButton.addEventListener(
        "pointercancel",
        released
    );

    resetButton.addEventListener(
        "lostpointercapture",
        released
    );

    window.addEventListener(
        "blur",
        released
    );


    // Reset when tapped.

    resetButton.addEventListener(
        "click",
        function(event) {

            event.preventDefault();

            resetAnimation();

            released();

            resetButton.blur();
        }
    );

    positionResetButton();
}


// ========================================
// POSITION RESET BUTTON
// ========================================

function positionResetButton() {

    if (!resetButton || !mainCanvas) {
        return;
    }

    const bounds =
        mainCanvas.elt.getBoundingClientRect();


    // Invisible 150 x 60 touch target.

    resetButton.style.left =
        (
            bounds.left +
            offsetX +
            640 * canvasScale
        ) + "px";

    resetButton.style.top =
        (
            bounds.top +
            offsetY +
            420 * canvasScale
        ) + "px";

    resetButton.style.width =
        (150 * canvasScale) + "px";

    resetButton.style.height =
        (60 * canvasScale) + "px";


    // Visible 130 x 40 button.

    resetVisual.style.left =
        (10 * canvasScale) + "px";

    resetVisual.style.top =
        (10 * canvasScale) + "px";

    resetVisual.style.width =
        (130 * canvasScale) + "px";

    resetVisual.style.height =
        (40 * canvasScale) + "px";

    resetVisual.style.fontSize =
        (16 * canvasScale) + "px";
}


// ========================================
// DEBUG OVERLAY
// ========================================

function drawDebugOverlay(s) {

    push();

    noStroke();

    fill(0, 0, 0, 190);

    rect(
        10,
        BASE_H - 60,
        610,
        50,
        6
    );

    textFont("monospace");
    textSize(12);
    textAlign(LEFT, TOP);

    fill(255);

    text(
        "STATE: " + s.state +
        "   W: " + Number(W) +
        "   P: " + Number(P) +
        "   H: " + Number(H),

        20,
        BASE_H - 52
    );

    text(
        "Wet: " +
        (wetTime / 1000).toFixed(1) +

        "s   Scrub: " +
        (latherElapsed / 1000).toFixed(1) +

        "s   Rinse: " +
        (rinseTime / 1000).toFixed(1) +

        "s",

        20,
        BASE_H - 35
    );

    pop();
}


// ========================================
// ANIMATION ERROR SCREEN
// ========================================

function drawSceneError(message) {

    push();

    noStroke();

    fill(25);

    rect(
        0,
        0,
        BASE_W,
        BASE_H
    );

    textAlign(CENTER, CENTER);

    fill(255, 120, 120);

    textSize(26);

    text(
        "Animation error",
        BASE_W / 2,
        180
    );

    fill(230);

    textSize(17);

    text(
        String(message),
        50,
        210,
        BASE_W - 100,
        100
    );

    fill(150);

    textSize(14);

    text(
        "Check the browser console for details.",
        BASE_W / 2,
        340
    );

    pop();
}


// ========================================
// KEYBOARD SHORTCUTS
// ========================================

document.addEventListener(
    "keydown",
    function(event) {

        if (event.repeat) {
            return;
        }

        // Toggle debug information.

        if (event.code === "KeyD") {

            showDebug = !showDebug;
        }


        // The shared sensor code already
        // resets the state machine on R.
        // We also reset the visual elements.

        if (event.code === RESET_KEY) {

            resetSceneVisuals();
        }
    }
);
