// Glue: runs the machine, draws the active scene, then the shared UI.
let current = "plant";

function setup() {
  createCanvas(640, 480);
}

function draw() {
  updateMachine();
  const s = snapshot();
  scenes[current].draw(s);
  drawUI(s);
}

function keyPressed(event) {
  // number keys switch scenes, in the order the scene files load
  if (event.code.startsWith("Digit")) {
    const names = Object.keys(scenes);
    const pick = names[Number(event.code.slice(5)) - 1];
    if (pick) current = pick;
  }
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

  // debug line (bottom-left)
  fill(0);
  textAlign(LEFT, BOTTOM);
  textSize(12);
  text(`${s.state}   W = ${s.waterOn ? 1 : 0}   scene: ${current}`, 10, height - 8);

  // prompt
  textAlign(CENTER, CENTER);
  textSize(24);
  text(s.prompt, 40, 15, width - 80, 60);

  // error note
  if (s.note) {
    textSize(18);
    fill(192, 57, 43);
    text(s.note, 40, 75, width - 80, 40);
  }

  // countdown
  if (s.state === "LATHERING" || s.state === "SHORT_LATHER") {
    fill(0);
    textSize(28);
    text(s.secondsLeft + " s", 80, 140);
  }
}
