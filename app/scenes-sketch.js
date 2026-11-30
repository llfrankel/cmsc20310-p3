// Glue for scenes.html: Skyler's sensors + machine drive an animation scene.
let current = "rocket"; // or "pot"
let showDebug = true;   // state / sensor line at the bottom

// scenes draw in an 800x480 space; the canvas fills the window and scales it up
const BASE_W = DISPLAY_WIDTH;
const BASE_H = DISPLAY_HEIGHT;

function setup() {
    createCanvas(windowWidth, windowHeight);
    stateStart = millis();
    lastUpdate = millis();
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

function draw() {
    updateAll();
    const s = snapshot();

    const k = min(width / BASE_W, height / BASE_H);
    push();
    translate((width - BASE_W * k) / 2, (height - BASE_H * k) / 2);
    scale(k);

    const sc = scenes[current];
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

