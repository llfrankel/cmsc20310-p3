
function setup() {
    createCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT);

    stateStart = millis();
    lastUpdate = millis();
}

function draw() {

    // Update physical sensor readings
    updateSensors();

    // Update handwashing state
    updateMachine();

    // Draw debug interface
    drawDebugger();
}

function drawDebugger() {

    background(240);

    fill(0);
    noStroke();
    textAlign(LEFT, TOP);

    // Title
    textSize(30);
    text("Handwashing Debugger", 30, 25);

    // Sensor readings
    textSize(22);

    text("Water (W): " + Number(W), 30, 90);
    text("Soap (P): " + Number(P), 30, 130);
    text("Hands (H): " + Number(H), 30, 170);

    // Water duration statistics
    text("Total water: " +
        (totalWaterTime / 1000).toFixed(1) + " s",
        400, 90);

    text("Wetting: " +
        (wetTime / 1000).toFixed(1) + " s",
        400, 130);

    text("Rinsing: " +
        (rinseTime / 1000).toFixed(1) + " s",
        400, 170);

    text("Wasted time: " +
        (wastedWaterTime / 1000).toFixed(1) + " s",
        400, 210);

    // Water volume statistics
    text("Water used: " +
        waterUsed().toFixed(2) + " L",
        30, 230);

    text("Water wasted: " +
        waterWasted().toFixed(2) + " L",
        30, 270);

    text("Efficiency: " +
        waterEfficiency().toFixed(1) + "%",
        400, 270);

    // Current state
    if (isErrorState()) {
        fill(200, 40, 40);
    }

    else {
        fill(0);
    }

    textSize(28);
    text("State: " + state, 30, 330);

    // State and lather timers
    fill(0);
    textSize(22);

    text("State timer: " +
        (timeInState() / 1000).toFixed(1) + " s",
        30, 380);

    text("Lather: " +
        (latherTime() / 1000).toFixed(1) + " s",
        400, 380);

    // Current testing mode
    textSize(15);
    fill(100);

    text(
        KEYBOARD_TEST ? "KEYBOARD MODE" : "MAKEY MAKEY MODE",
        30, 445
    );
}
