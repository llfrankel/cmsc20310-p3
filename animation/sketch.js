// Glue: runs the machine, draws the active scene, then the shared UI.
let current = "pot"; // or "pot", "plant"
let showText = false;  // T toggles prompts
let showDebug = true;  // D toggles the debug line

// scenes draw in a fixed 800x480 space (the demo display); the canvas fills the window and scales it up.
// A scene designed narrower can set `w` (e.g. 640) and is centered.
const BASE_W = 800;
const BASE_H = 480;

function setup() {
  createCanvas(windowWidth, windowHeight);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  updateMachine();
  const s = snapshot();
  const k = min(width / BASE_W, height / BASE_H);
  push();
  translate((width - BASE_W * k) / 2, (height - BASE_H * k) / 2); // center it
  scale(k);
  const sc = scenes[current];
  push();
  translate((BASE_W - (sc.w || BASE_W)) / 2, 0); // center narrower scenes
  sc.draw(s);
  pop();
  drawUI(s);
  pop();
}

function keyPressed(event) {
  machineKeyDown(event);
  return false; // stop page scrolling
}

function keyReleased(event) {
  machineKeyUp(event);
  return false;
}

// called by machine.js's enter(); forwards to the active scene
function onStateEnter(prev, next) {
  const sc = scenes[current];
  if (sc.onEnter) sc.onEnter(prev, next);
}

function drawUI(s) {
  noStroke();

  if (showDebug) {
    fill(0);
    textAlign(LEFT, BOTTOM);
    textSize(12);
    text(`${s.state}   W = ${s.waterOn ? 1 : 0}   scene: ${current}`, 10, BASE_H - 8);
  }

  if (!showText) return;

  // prompt
  fill(0);
  textAlign(CENTER, CENTER);
  textSize(24);
  text(s.prompt, 40, 15, BASE_W - 80, 60);

  // error note
  if (s.note) {
    textSize(18);
    fill(192, 57, 43);
    text(s.note, 40, 75, BASE_W - 80, 40);
  }

  // countdown
  if (s.state === "LATHERING" || s.state === "SHORT_LATHER") {
    fill(0);
    textSize(28);
    text(s.secondsLeft + " s", 80, 140);
  }
}
