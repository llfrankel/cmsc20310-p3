// Adapter: lets the animation scenes (scenes/*.js) run on Skyler's machine.
// Load after config.js, sensors.js, machine.js and before the scene files.
// Skyler's files are untouched by this; it only reads their globals.

const scenes = {}; // scene files register themselves here

// names the scenes expect, mapped to Skyler's config
const MIN_WET = MIN_WET_TIME;
const MAX_WET = MAX_WET_TIME;
const MAX_RINSE = MAX_RINSE_TIME;
const GOOD_RINSE = 3000; // ms; visual cue only ("good amount" during the rinse)
const WASTE_MAX = 15000; // ms of waste that counts as fully wasteful (for health)

// states where running water counts as "too much" in the scenes
const wasteStates = ["LONG_WET", "NO_SOAP", "SHORT_LATHER", "LONG_RINSE"];

// states where pressing soap is a mistake and the machine just ignores it
const wrongSoapStates = [
    "NO_WATER", "WETTING", "SHORT_WET", "LONG_WET",
    "NO_SOAP", "SHORT_LATHER", "RINSING", "LONG_RINSE",
];

let note = "";
let noteTime = -Infinity;

// "wasting right now": water on in a waste state, or water on with no hands during
// wetting/rinsing for longer than HANDS_GRACE (so a quick hands-out doesn't trip it).
// The machine's wastedWaterTime still counts every ms; the grace is visual only.
const HANDS_GRACE = 1000;
let handsOutSince = null; // when water-on-without-hands started
let wastingSince = null;  // when the current stretch of visible waste started

// Run sensors + machine for one frame, and notice wrong soap presses.
function updateAll() {
    updateSensors();

    const before = state;
    const soapPressed = !prevP && P; // same edge the machine is about to see

    updateMachine();

    if (state !== before) note = "";
    if (soapPressed && state === before && wrongSoapStates.includes(state)) {
        note = "Not yet";
        noteTime = millis();
    }
    // track visible waste
    const now = millis();
    if (W && !H) { if (handsOutSince === null) handsOutSince = now; }
    else handsOutSince = null;
    const dryWaste = (state === "WETTING" || state === "RINSING") &&
        handsOutSince !== null && now - handsOutSince >= HANDS_GRACE;
    const wasting = W && (wasteStates.includes(state) || dryWaste);
    if (wasting) { if (wastingSince === null) wastingSince = now; }
    else wastingSince = null;

    if (state === "DONE" && before !== "DONE") {
        console.log(
            `wash done: water ${(totalWaterTime / 1000).toFixed(1)} s ` +
            `(${waterUsed().toFixed(2)} L), wasted ${(wastedWaterTime / 1000).toFixed(1)} s ` +
            `(${waterWasted().toFixed(2)} L), efficiency ${waterEfficiency().toFixed(0)}%`
        );
    }
}

// Read-only view for the scenes. Scenes read only this; they never change machine state.
function snapshot() {
    // wetting/rinsing progress counts only time with hands under the water
    let t = timeInState();
    if (state === "WETTING") t = wetTime;
    if (state === "RINSING") t = rinseTime;

    return {
        state,
        t,
        growth: constrain(latherTime() / LATHER_TIME, 0, 1),
        secondsLeft: ceil(latherRemaining()),
        waterOn: W,
        hands: H,
        waterOnMs: totalWaterTime,
        wasteMs: wastedWaterTime,
        health: 1 - min(1, wastedWaterTime / WASTE_MAX),
        isError: isErrorState(),
        prompt: "",
        note,
        noteAge: millis() - noteTime,
        wasting: wastingSince !== null,                                 // water being wasted right now
        wastingMs: wastingSince === null ? 0 : millis() - wastingSince, // for how long (escalation)
    };
}

// R = reset to a fresh wash (matches the faucet's current position)
document.addEventListener("keydown", function (event) {
    if (event.code !== "KeyR") return;
    resetTimers();
    note = "";
    changeState(W ? "WETTING" : "IDLE");
});

// ---------- one-key keyboard layout for demos (scenes page only, KEYBOARD_TEST only) ----------
//   Space (hold) = faucet on WITH hands under (normal wash)
//   W     (hold) = faucet on, NO hands (wasting)
//   ArrowUp      = soap
// Runs in the capture phase on window, before sensors.js's document listeners,
// and stops those keys from reaching them. Makey Makey mode (KEYBOARD_TEST = false) is untouched.
const DEMO_KEYS = { WITH_HANDS: "Space", NO_HANDS: "KeyW", SOAP: "ArrowUp" };
let demoWithHands = false;
let demoNoHands = false;

function demoKey(event, pressed) {
    if (!KEYBOARD_TEST) return;
    // swallow Skyler's keys too, so ← / → don't also fire on this page
    const ours = Object.values(DEMO_KEYS).includes(event.code);
    if (!ours && event.code !== FAUCET_KEY && event.code !== SOAP_KEY) return;
    event.preventDefault();
    event.stopPropagation();
    if (!ours || event.repeat) return;

    if (event.code === DEMO_KEYS.WITH_HANDS) demoWithHands = pressed;
    if (event.code === DEMO_KEYS.NO_HANDS) demoNoHands = pressed;
    if (event.code === DEMO_KEYS.SOAP) setSensor(SOAP_KEY, pressed);

    setSensor(FAUCET_KEY, demoWithHands || demoNoHands);   // keyboard mode: true = water on
    setSensor(WATER_KEY, demoWithHands && !demoNoHands);   // hands under the water
}

window.addEventListener("keydown", (e) => demoKey(e, true), true);
window.addEventListener("keyup", (e) => demoKey(e, false), true);
window.addEventListener("blur", () => { demoWithHands = false; demoNoHands = false; });
