// Draw loop for scenes.html: sensors + machine drive an animation scene.
// Pick the scene with the address: scenes.html?scene=pot (default: rocket)
const allScenes = { rocket: rocketScene, pot: potScene };
const current = new URLSearchParams(location.search).get("scene") || "rocket";
let showDebug = true;   // state / sensor line at the bottom

// scenes draw in an 800x480 space; the canvas fills the window and scales it up
const BASE_W = DISPLAY_WIDTH;
const BASE_H = DISPLAY_HEIGHT;

function setup() {
  createCanvas(windowWidth, windowHeight);
  autoReset = false; // stay on DONE (flag up) until R, or water on for a new wash
  stateStart = millis();
  lastUpdate = millis();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  updateSensors();
  updateMachine();
  const s = snapshot();

  const k = min(width / BASE_W, height / BASE_H);
  push();
  translate((width - BASE_W * k) / 2, (height - BASE_H * k) / 2);
  scale(k);

  const sc = allScenes[current] || rocketScene;
  push();
  translate((BASE_W - (sc.w || BASE_W)) / 2, 0); // center narrower scenes
  sc.draw(s);
  pop();

  if (showDebug) {
    noStroke();
    fill(0);
    textAlign(LEFT, BOTTOM);
    textSize(12);
    text(
      `${s.state}   W=${Number(W)} P=${Number(P)} H=${Number(H)}   ` +
      `water ${(totalWaterTime / 1000).toFixed(1)} s  wasted ${(wastedWaterTime / 1000).toFixed(1)} s   ` +
      (KEYBOARD_TEST ? "KEYBOARD" : "MAKEY MAKEY"),
      10, BASE_H - 8
    );
  }
  pop();
}

// ---------- keys for this page only (Skyler's debugger keeps its own) ----------
// Keyboard mode: one key per action, instead of holding faucet + hands together.
//   Space (hold) = water on, hands under    W (hold) = water on, no hands
//   Up arrow = soap                          R = reset (also in Makey Makey mode; DONE waits for it)
// Runs before sensors.js's listeners (window, capture phase) and stops these keys
// from reaching them, then sets the sensors through sensors.js's setSensor().
const KEY_WASH = "Space";
const KEY_NO_HANDS = "KeyW";
const KEY_SOAP = "ArrowUp";
const KEY_RESET = "KeyR";

let washHeld = false;
let noHandsHeld = false;

function sceneKey(event, pressed) {
  if (event.code === KEY_RESET) {
    if (pressed && !event.repeat) resetWash();
    return;
  }
  if (!KEYBOARD_TEST) return; // Makey Makey: sensors.js handles it as usual

  const ours = [KEY_WASH, KEY_NO_HANDS, KEY_SOAP].includes(event.code);
  if (!ours && event.code !== FAUCET_KEY && event.code !== SOAP_KEY) return;
  event.preventDefault();
  event.stopPropagation(); // also mutes ← / → on this page
  if (!ours || event.repeat) return;

  if (event.code === KEY_WASH) washHeld = pressed;
  if (event.code === KEY_NO_HANDS) noHandsHeld = pressed;
  if (event.code === KEY_SOAP) setSensor(SOAP_KEY, pressed);

  setSensor(FAUCET_KEY, washHeld || noHandsHeld); // keyboard mode: true = water on
  setSensor(WATER_KEY, washHeld && !noHandsHeld); // hands under the water
}

window.addEventListener("keydown", (e) => sceneKey(e, true), true);
window.addEventListener("keyup", (e) => sceneKey(e, false), true);
window.addEventListener("blur", () => {
  washHeld = false;
  noHandsHeld = false;
});
