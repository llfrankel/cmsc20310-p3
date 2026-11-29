const WATER_KEY = 32; // space: HELD = water off, RELEASED = water on
const SOAP_KEY = 38; // up arrow: PRESSED = soap

const MIN_WET = 2000; // ms
const MAX_WET = 10000;
const LATHER_TIME = 20000;
const MAX_RINSE = 15000;
const DONE_TIMEOUT = 5000;

let state = "IDLE";
let note = "";
let waterHeld = true; // assumes the faucet is off when the sketch starts
let soapDown = false;
let scrubbed = 0; // ms of scrubbing banked so far
let latherStart = 0; // when the current scrub stretch began
let stateStart = 0;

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
  LATHERING: { P01: "LATHERING", W01: "SHORT_LATHER" },
  SHORT_LATHER: { W10: "LATHERING" },
  LATHER_DONE: { P01: "LATHERING", W01: "RINSING" },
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

function setup() {
  createCanvas(640, 360);
  textAlign(CENTER, CENTER);
}

function enter(next, ev) {
  const now = millis();
  if (state === "LATHERING") scrubbed += now - latherStart; // bank time on leaving
  if (next === "LATHERING") {
    if (ev === "P01") scrubbed = 0; // new soap: timer = 0
    latherStart = now; // from SHORT_LATHER this resumes
  }
  state = next;
  stateStart = now;
  note = "";
}

function resetAll() {
  scrubbed = 0;
  state = waterHeld ? "IDLE" : "WETTING"; // match the faucet's actual position
  stateStart = millis();
  note = "";
}

function fire(ev) {
  let next = table[state][ev];
  if (typeof next === "function") next = next();
  if (next) enter(next, ev);
  else if (errs[state] && errs[state][ev]) note = errs[state][ev];
}

function keyPressed() {
  if (key === "r" || key === "R") {
    resetAll();
    return false;
  }
  // space PRESSED = water OFF
  if (keyCode === WATER_KEY && !waterHeld) {
    waterHeld = true;
    fire("W10");
  }
  if (keyCode === SOAP_KEY && !soapDown) {
    soapDown = true;
    fire("P01");
  }
  return false; // stop page scrolling
}

function keyReleased() {
  // space RELEASED = water ON
  if (keyCode === WATER_KEY && waterHeld) {
    waterHeld = false;
    fire("W01");
  }
  if (keyCode === SOAP_KEY) soapDown = false; // soap release is ignored
  return false;
}

function scrubMs() {
  return state === "LATHERING" ? scrubbed + millis() - latherStart : scrubbed;
}

function draw() {
  // timers
  const t = millis() - stateStart;
  if (state === "WETTING" && t >= MAX_WET) enter("LONG_WET");
  if (state === "LATHERING" && scrubMs() >= LATHER_TIME) enter("LATHER_DONE");
  if (state === "RINSING" && t >= MAX_RINSE) enter("LONG_RINSE");
  if (state === "DONE" && t >= DONE_TIMEOUT) enter("IDLE");

  background(errorStates.includes(state) ? color(248, 180, 180) : 255);
  fill(0);

  // water variable (top-left)
  const water = waterHeld ? 0 : 1; // W = 1 when water is on
  textAlign(LEFT, TOP);
  textSize(16);
  text("W = " + water + (water ? "  (water ON)" : "  (water OFF)"), 20, 15);
  textAlign(CENTER, CENTER);

  // state name
  textSize(16);
  text(state, width / 2, 40);

  // prompt (text box: x, y are the top-left corner)
  textSize(26);
  text(prompts[state], 40, height / 2 - 80, width - 80, 100);

  // error note
  if (note) {
    textSize(20);
    fill(192, 57, 43);
    text(note, 40, height / 2 + 40, width - 80, 60);
  }

  // countdown
  if (state === "LATHERING" || state === "SHORT_LATHER") {
    fill(0);
    textSize(40);
    text(max(0, ceil((LATHER_TIME - scrubMs()) / 1000)) + " s", width / 2, height - 50);
  }
}
