// Handwashing state machine. No drawing here.
// Scenes read snapshot(); they never change machine state.

const scenes = {}; // scene files register themselves here

const WATER_KEY = "Space";   // HELD = water off, RELEASED = water on (Makey Makey)
// Keyboard testing without hardware: true flips Space so HELD = water ON, released = water off.
// Set back to false for the Makey Makey.
const KEYBOARD_TEST = true;
const SOAP_KEY = "ArrowUp";  // PRESSED = soap

const MIN_WET = 1500; // ms
const MAX_WET = 8000;
const LATHER_TIME = 10000;
const MAX_RINSE = 6000; // shortened for the demo (originally 15000)
const DONE_TIMEOUT = 5000;
const DEBOUNCE = 50; // ms a key must stay changed before it counts
const WASTE_MAX = 15000; // ms of wasted water that counts as fully wasteful
const GOOD_RINSE = 3000; // ms; visual cue only, not a state

let state = "IDLE";
let note = "";
let noteTime = -Infinity; // when the last prompt-only error happened
let waterHeld = true; // debounced; assumes the faucet is off when the sketch starts
let soapDown = false; // debounced
let waterRaw = true;  // latest reading from key events
let waterRawSince = 0; // when waterRaw last changed
let soapRaw = false;
let soapRawSince = 0;
let scrubbed = 0; // ms of scrubbing banked so far
let latherStart = 0; // when the current scrub stretch began
let stateStart = 0;

// per-wash tracking
let waterOnMs = 0; // total water-on time this wash
let wasteMs = 0;   // water-on time spent in waste states this wash
let lastFrame = 0;

const prompts = {
  IDLE: "Turn on the water to wet your hands.",
  NO_WATER: "Water first. Turn the water on.",
  WETTING: "Wet your hands, then turn the water off.",
  SHORT_WET: "Wet them a bit longer. Turn the water back on.",
  LONG_WET: "Your hands are wet. Turn the water off.",
  READY_SOAP: "Press for soap.",
  NO_SOAP: "Soap first. Turn the water off.",
  LATHERING: "Scrub your hands.",
  SHORT_LATHER: "Not done scrubbing. Turn the water off.",
  LATHER_DONE: "Turn the water on to rinse.",
  RINSING: "Rinse off all the soap, then turn the water off.",
  LONG_RINSE: "All rinsed. Turn the water off.",
  DONE: "Dry your hands.",
};

const errorStates = [
  "NO_WATER", "SHORT_WET", "LONG_WET", "NO_SOAP", "SHORT_LATHER", "LONG_RINSE",
];

// states where running water counts as waste
const wasteStates = ["LONG_WET", "NO_SOAP", "SHORT_LATHER", "LONG_RINSE"];

// legal transitions: table[state][event] = next state (or a function returning it)
// W01 = water on, W10 = water off, P01 = soap pressed
const table = {
  IDLE: { W01: "WETTING", P01: "NO_WATER" },
  NO_WATER: { W01: "WETTING" },
  WETTING: {
    W10: () => (millis() - stateStart >= MIN_WET ? "READY_SOAP" : "SHORT_WET"),
  },
  SHORT_WET: { W01: "WETTING" },
  LONG_WET: { W10: "READY_SOAP" },
  READY_SOAP: { P01: "LATHERING", W01: "NO_SOAP" },
  NO_SOAP: { W10: "READY_SOAP" },
  LATHERING: { W01: "SHORT_LATHER" },
  SHORT_LATHER: { W10: "LATHERING" },
  LATHER_DONE: { W01: "RINSING" },
  RINSING: { W10: "DONE" },
  LONG_RINSE: { W10: "DONE" },
  DONE: { W01: "WETTING" },
};

// prompt-only errors (state does not change)
const errs = {
  NO_WATER: { P01: "Water first." },
  WETTING: { P01: "Turn the water off, then soap." },
  SHORT_WET: { P01: "Wet your hands first." },
  LONG_WET: { P01: "Turn the water off, then soap." },
  NO_SOAP: { P01: "Turn the water off first." },
  SHORT_LATHER: { P01: "Turn the water off first." },
  RINSING: { P01: "Finish rinsing first." },
  LONG_RINSE: { P01: "Turn the water off first." },
  DONE: { P01: "All done! Dry your hands." },
};

function newWash() {
  scrubbed = 0;
  waterOnMs = 0;
  wasteMs = 0;
}

function enter(next, ev) {
  const now = millis();
  const prev = state;
  if (state === "LATHERING") scrubbed += now - latherStart; // bank time on leaving
  if (next === "LATHERING") {
    if (ev === "P01") scrubbed = 0; // new soap: timer = 0
    latherStart = now; // from SHORT_LATHER this resumes
  }
  if (next === "IDLE" || (prev === "DONE" && next === "WETTING")) newWash();
  if (next === "DONE") {
    console.log(
      `wash done: water on ${(waterOnMs / 1000).toFixed(1)} s, ` +
      `wasted ${(wasteMs / 1000).toFixed(1)} s`
    );
  }
  state = next;
  stateStart = now;
  note = "";
  if (typeof onStateEnter === "function") onStateEnter(prev, next);
}

function resetAll() {
  newWash();
  state = waterHeld ? "IDLE" : "WETTING"; // match the faucet's actual position
  stateStart = millis();
  note = "";
}

function fire(ev) {
  let next = table[state][ev];
  if (typeof next === "function") next = next();
  if (next) enter(next, ev);
  else if (errs[state] && errs[state][ev]) {
    note = errs[state][ev];
    noteTime = millis(); // every wrong press counts, even if the note text is the same
  }
}

// ---------- input (called from sketch.js) ----------

// waterRaw = "faucet is off" (circuit closed). Restart the debounce clock only on a real change.
function setWaterRaw(off) {
  if (waterRaw === off) return;
  waterRaw = off;
  waterRawSince = millis();
}

function machineKeyDown(event) {
  if (event.code === "KeyR") resetAll();
  if (event.code === WATER_KEY) setWaterRaw(!KEYBOARD_TEST); // pressed
  if (event.code === SOAP_KEY && !soapRaw) {
    soapRaw = true;
    soapRawSince = millis();
  }
}

function machineKeyUp(event) {
  if (event.code === WATER_KEY) setWaterRaw(KEYBOARD_TEST); // released
  if (event.code === SOAP_KEY && soapRaw) {
    soapRaw = false;
    soapRawSince = millis();
  }
}

// commit a raw key change once it has been stable for DEBOUNCE ms
function updateDebounce() {
  const now = millis();
  if (waterRaw !== waterHeld && now - waterRawSince >= DEBOUNCE) {
    waterHeld = waterRaw;
    fire(waterHeld ? "W10" : "W01"); // held = water off
  }
  if (soapRaw !== soapDown && now - soapRawSince >= DEBOUNCE) {
    soapDown = soapRaw;
    if (soapDown) fire("P01"); // soap release is ignored
  }
}

function scrubMs() {
  return state === "LATHERING" ? scrubbed + millis() - latherStart : scrubbed;
}

// ---------- per-frame update (called from sketch.js) ----------

function updateMachine() {
  updateDebounce();
  const now = millis();
  const dt = lastFrame ? now - lastFrame : 0;
  lastFrame = now;

  // timers
  const t = now - stateStart;
  if (state === "WETTING" && t >= MAX_WET) enter("LONG_WET");
  if (state === "LATHERING" && scrubMs() >= LATHER_TIME) enter("LATHER_DONE");
  if (state === "RINSING" && t >= MAX_RINSE) enter("LONG_RINSE");
  if (state === "DONE" && t >= DONE_TIMEOUT) enter("IDLE");

  // water bookkeeping
  if (!waterHeld) {
    waterOnMs += dt;
    if (wasteStates.includes(state)) wasteMs += dt;
  }
}

// read-only view of the machine for scenes and UI
function snapshot() {
  return {
    state,
    t: millis() - stateStart, // ms in current state
    growth: constrain(scrubMs() / LATHER_TIME, 0, 1),
    secondsLeft: max(0, ceil((LATHER_TIME - scrubMs()) / 1000)),
    waterOn: !waterHeld,
    waterOnMs,
    wasteMs,
    health: 1 - min(1, wasteMs / WASTE_MAX), // 1 = no waste, 0 = max waste
    isError: errorStates.includes(state),
    prompt: prompts[state],
    note,
    noteAge: millis() - noteTime, // ms since the last wrong press (Infinity if none)
  };
}
