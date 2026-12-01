const firetruckScene = {
  w: DISPLAY_WIDTH,

  bubbles: [],
  initialized: false,
  resetArmed: false,

  flames: [
    { x: 598, y: 150, s: 0.90, t: 0.00 },
    { x: 642, y: 145, s: 1.05, t: 0.10 },
    { x: 690, y: 150, s: 0.85, t: 0.20 },
    { x: 732, y: 155, s: 1.00, t: 0.35 },
    { x: 620, y: 225, s: 0.75, t: 0.50 },
    { x: 700, y: 235, s: 0.80, t: 0.65 }
  ],

  reset() {
    this.bubbles = [];
    this.initialized = true;
  },

  p(v, maxV) {
    return constrain(v / max(1, maxV), 0, 1);
  },

  maybeReset() {
    if (!this.initialized) this.reset();

    const hardReset =
      state === "IDLE" &&
      wetTime === 0 &&
      latherElapsed === 0 &&
      rinseTime === 0 &&
      totalWaterTime === 0 &&
      wastedWaterTime === 0;

    if (hardReset && !this.resetArmed) {
      this.reset();
    }
    this.resetArmed = hardReset;
  },

  emitBubble(x, y) {
    if (this.bubbles.length > 42) this.bubbles.splice(0, 4);

    this.bubbles.push({
      x,
      y,
      r: random(7, 16),
      vx: random(-1.6, 1.6),
      vy: random(-2.2, -0.6),
      life: random(170, 260)
    });
  },

  updateBubbles() {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];

      b.x += b.vx;
      b.y += b.vy;
      b.life -= 1;

      b.vy += 0.02;

      if (b.x < b.r) {
        b.x = b.r;
        b.vx *= -1;
      }
      if (b.x > DISPLAY_WIDTH - b.r) {
        b.x = DISPLAY_WIDTH - b.r;
        b.vx *= -1;
      }
      if (b.y < b.r) {
        b.y = b.r;
        b.vy *= -1;
      }
      if (b.y > 392 - b.r) {
        b.y = 392 - b.r;
        b.vy *= -0.88;
      }

      if (abs(b.vy) < 0.10 && b.y > 390 - b.r) {
        b.vy = random(-1.1, -0.35);
      }

      if (b.life <= 0) {
        this.bubbles.splice(i, 1);
      }
    }
  },

  drawBubble(b) {
    noStroke();
    fill(180, 225, 255, 70);
    ellipse(b.x, b.y, b.r * 2.15);

    stroke(255, 255, 255, 150);
    strokeWeight(1.5);
    noFill();
    ellipse(b.x, b.y, b.r * 2);

    noStroke();
    fill(255, 255, 255, 115);
    ellipse(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.55);
  },

  flameVis(fireOutProgress, threshold) {
    return constrain(1 - (fireOutProgress - threshold) / 0.22, 0, 1);
  },
drawFlame(x, y, s, vis) {
    if (vis <= 0) return;

    push();

    translate(x, y);

    // Make the flames flicker.
    const flicker =
        1 + sin(frameCount * 0.16 + x) * 0.08;

    scale(s * lerp(0.15, 1, vis) * flicker);

    const ctx = drawingContext;

    ctx.save();
    ctx.globalAlpha *= vis;

    // Outer orange flame.

    ctx.fillStyle = "#ff7814";

    ctx.beginPath();

    ctx.moveTo(0, -32);

    ctx.bezierCurveTo(
        16, -22, 18, -6, 12, 8
    );

    ctx.bezierCurveTo(
        20, 12, 16, 30, 0, 36
    );

    ctx.bezierCurveTo(
        -15, 30, -18, 12, -10, 6
    );

    ctx.bezierCurveTo(
        -20, -6, -16, -22, 0, -32
    );

    ctx.closePath();
    ctx.fill();


    // Inner yellow flame.

    ctx.fillStyle = "#ffd246";

    ctx.beginPath();

    ctx.moveTo(0, -20);

    ctx.bezierCurveTo(
        8, -14, 10, -2, 6, 8
    );

    ctx.bezierCurveTo(
        10, 16, 7, 24, 0, 28
    );

    ctx.bezierCurveTo(
        -8, 24, -10, 14, -6, 6
    );

    ctx.bezierCurveTo(
        -11, -2, -8, -12, 0, -20
    );

    ctx.closePath();
    ctx.fill();

    ctx.restore();

    pop();
},

  drawBackground() {
    background(188, 225, 255);

    // sun
    noStroke();
    fill(255, 225, 120);
    ellipse(95, 88, 74);

    // clouds
    this.drawCloud(170, 82, 1.0);
    this.drawCloud(320, 65, 0.85);
    this.drawCloud(470, 95, 1.1);

    // road / ground
    noStroke();
    fill(121, 170, 101);
    rect(0, 345, DISPLAY_WIDTH, 135);

    fill(74, 79, 88);
    rect(0, 372, DISPLAY_WIDTH, 108);

    stroke(248, 222, 87);
    strokeWeight(5);
    for (let x = 0; x < DISPLAY_WIDTH; x += 54) {
      line(x + 8, 427, x + 34, 427);
    }
    noStroke();
  },

  drawCloud(x, y, s) {
    push();
    translate(x, y);
    scale(s);
    noStroke();
    fill(255, 255, 255, 235);
    ellipse(-25, 8, 46, 30);
    ellipse(0, 0, 62, 40);
    ellipse(28, 10, 44, 28);
    rect(-28, 8, 58, 17, 9);
    pop();
  },

  drawHydrant() {
    push();
    translate(92, 326);
    noStroke();
    fill(203, 38, 38);
    rect(-12, -30, 24, 30, 5);
    rect(-16, -10, 32, 12, 5);
    rect(-8, -46, 16, 16, 4);
    ellipse(-17, -18, 10, 10);
    ellipse(17, -18, 10, 10);
    fill(160, 24, 24);
    rect(-6, 2, 12, 10, 3);
    pop();
  },

  drawBuilding(fireOutProgress) {
    // building body
    noStroke();
    fill(194, 175, 156);
    rect(560, 110, 210, 220, 4);

    fill(145, 130, 118);
    rect(550, 100, 230, 20);

    // windows
    fill(128, 190, 238);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 585 + col * 43;
        const wy = 145 + row * 50;
        rect(wx, wy, 24, 30, 3);
      }
    }

    // door
    fill(115, 88, 65);
    rect(650, 262, 34, 68, 3);
    fill(220, 204, 133);
    ellipse(677, 295, 4);

    // flames
    for (const f of this.flames) {
      const vis = this.flameVis(fireOutProgress, f.t);
      this.drawFlame(f.x, f.y, f.s, vis);
    }

    // smoke while fire remains
    const smokeAmt = 1 - fireOutProgress;
    if (smokeAmt > 0.02) {
      noStroke();
      fill(95, 95, 95, 55 * smokeAmt);
      ellipse(615, 84, 54, 30);
      ellipse(652, 74, 66, 34);
      ellipse(702, 86, 52, 28);
    }
  },

  drawTruck(truckX, truckY, tankFillProgress, firefighterOutside, driverVisible) {
    push();
    translate(truckX, truckY);

    // hose reel / back section
    noStroke();
    fill(194, 20, 20);
    rect(-74, -42, 110, 42, 6);

    fill(233, 232, 235);
    rect(-58, -34, 54, 24, 4);

    // water tank fill
    fill(180, 220, 245);
    rect(-55, -31 + (1 - tankFillProgress) * 19, 48, tankFillProgress * 19, 2);

    stroke(210);
    strokeWeight(2);
    noFill();
    rect(-58, -34, 54, 24, 4);
    noStroke();

    // cab
    fill(214, 24, 24);
    rect(16, -48, 56, 48, 7);
    rect(-2, -34, 26, 34, 5);

    // windows
    fill(165, 215, 247);
    rect(26, -40, 20, 18, 3);
    rect(49, -40, 15, 18, 3);
    rect(2, -28, 16, 14, 3);

    // driver
    if (driverVisible) {
      fill(251, 223, 180);
      ellipse(35, -31, 10);
      stroke(255, 230, 200);
      strokeWeight(3);
      line(35, -27, 35, -18);
      line(35, -24, 30, -20);
      line(35, -24, 40, -20);
      noStroke();
    }

    // bumper / ladder
    fill(227, 227, 230);
    rect(-70, -50, 95, 7, 2);
    rect(-6, -54, 66, 6, 2);

    // lights
    fill(255, 226, 60);
    rect(63, -12, 8, 6, 2);

    // wheels
    fill(36);
    ellipse(-42, 4, 28, 28);
    ellipse(12, 4, 28, 28);
    ellipse(58, 4, 28, 28);
    fill(162);
    ellipse(-42, 4, 12, 12);
    ellipse(12, 4, 12, 12);
    ellipse(58, 4, 12, 12);

    // wheel wells / lower trim
    fill(140, 17, 17);
    rect(-74, -6, 146, 10);

    pop();

    if (firefighterOutside) {
      this.drawFirefighter(truckX + 92, truckY - 8);
    }
  },

  drawFirefighter(x, y) {
    push();
    translate(x, y);

    // helmet
    noStroke();
    fill(242, 213, 60);
    arc(0, -28, 26, 22, PI, TWO_PI);
    rect(-12, -28, 24, 6, 3);

    // head
    fill(249, 224, 186);
    ellipse(0, -17, 16, 16);

    // body
    stroke(52, 66, 188);
    strokeWeight(4);
    line(0, -9, 0, 15);
    line(0, 0, -10, 8);
    line(0, 0, 10, 8);
    line(0, 15, -9, 29);
    line(0, 15, 9, 29);
    noStroke();

    pop();
  },

  drawHoseAndWater(truckX, truckY, fireOutProgress) {
    const nozzleX = truckX + 48;
    const nozzleY = truckY - 34;

    // hose
    noFill();
    stroke(90);
    strokeWeight(6);
    bezier(nozzleX - 58, truckY - 8, nozzleX - 20, truckY - 48, nozzleX + 16, truckY - 16, nozzleX, nozzleY);

    // water stream
    stroke(120, 205, 255, 210);
    strokeWeight(7);
    bezier(nozzleX, nozzleY, 560, 170, 610, 145, 650, 150);

    stroke(210, 242, 255, 210);
    strokeWeight(3);
    bezier(nozzleX, nozzleY - 2, 560, 162, 620, 150, 660, 155);

    // droplets near fire
    noStroke();
    fill(170, 225, 255, 190);
    for (let i = 0; i < 12; i++) {
      const dx = 635 + sin(frameCount * 0.08 + i) * 22 + i * 3;
      const dy = 146 + cos(frameCount * 0.09 + i * 1.7) * 18 + i * 2;
      ellipse(dx, dy, 6 + (i % 3), 6 + (i % 3));
    }

    // mist as fire goes out
    fill(215, 245, 255, 55 + 80 * fireOutProgress);
    ellipse(650, 160, 85, 46);
  },

  drawGauge(x, y, progress, label, accent) {
    noStroke();
    fill(255, 255, 255, 210);
    rect(x, y, 168, 40, 8);

    fill(225);
    rect(x + 10, y + 22, 148, 10, 6);

    fill(accent);
    rect(x + 10, y + 22, 148 * progress, 10, 6);

    fill(40);
    textAlign(LEFT, BASELINE);
    textSize(16);
    text(label, x + 12, y + 16);
  },

  drawBanner(title, subtitle) {
    noStroke();
    fill(255, 255, 255, 210);
    rect(18, 16, 390, 78, 10);

    fill(38);
    textAlign(LEFT, BASELINE);
    textSize(24);
    text(title, 32, 46);

    fill(85);
    textSize(16);
    text(subtitle, 32, 71);
  },

  draw(s) {
    this.maybeReset();
    this.drawBackground();

    const wetProgress = this.p(wetTime, MIN_WET_TIME);
    const scrubProgress = this.p(latherElapsed, LATHER_TIME);
    const rinseProgress = s.state === "DONE" ? 1 : this.p(rinseTime, MIN_RINSE_TIME);

    const drivingStates = ["LATHERING", "SHORT_LATHER", "LATHER_DONE", "RINSING", "LONG_RINSE", "DONE"];
    const rinsingStates = ["RINSING", "LONG_RINSE", "DONE"];
    const soapStates = ["READY_SOAP", "NO_SOAP"];
    const wetStates = ["WETTING", "SHORT_WET", "LONG_WET", "READY_SOAP", "NO_SOAP"];

    const driveProgress = drivingStates.includes(s.state)
      ? (s.state === "LATHERING" || s.state === "SHORT_LATHER"
          ? scrubProgress
          : 1)
      : 0;

    const truckStartX = 178;
    const truckEndX = 472;
    const truckY = 346;
    const truckX = lerp(truckStartX, truckEndX, driveProgress);

    const firefighterOutside = soapStates.includes(s.state);
    const driverVisible = drivingStates.includes(s.state);

    // scenery
    this.drawHydrant();
    this.drawBuilding(rinsingStates.includes(s.state) ? rinseProgress : 0);

    // hydrant hose while filling tank
    if (wetStates.includes(s.state) && wetProgress > 0.02) {
      noFill();
      stroke(90);
      strokeWeight(6);
      bezier(108, 322, 128, 300, 150, 300, truckX - 62, truckY - 16);

      stroke(110, 205, 255, 180);
      strokeWeight(4);
      bezier(108, 322, 128, 300, 150, 300, truckX - 62, truckY - 16);
    }

    // truck
    this.drawTruck(truckX, truckY, wetProgress, firefighterOutside, driverVisible);

    // exhaust bubbles during drive / response
    if (["LATHERING", "SHORT_LATHER", "LATHER_DONE", "RINSING", "LONG_RINSE"].includes(s.state)) {
      if (frameCount % 5 === 0) {
        this.emitBubble(truckX - 84, truckY - 22);
        if (random() < 0.55) this.emitBubble(truckX - 84, truckY - 22);
      }
    }

    this.updateBubbles();
    for (const b of this.bubbles) this.drawBubble(b);

    // motion lines while driving
    if (["LATHERING", "SHORT_LATHER"].includes(s.state)) {
      stroke(255, 255, 255, 170);
      strokeWeight(3);
      line(truckX - 104, truckY - 30, truckX - 124, truckY - 30);
      line(truckX - 114, truckY - 14, truckX - 144, truckY - 14);
      line(truckX - 108, truckY + 2, truckX - 130, truckY + 2);
      noStroke();
    }

    // spraying water during final rinse
    if (rinsingStates.includes(s.state)) {
      this.drawHoseAndWater(truckX, truckY, rinseProgress);
    }

    // captions + gauges
    let title = "Fill the tank";
    let subtitle = "Turn on the water and wet your hands to fill the truck.";

    if (soapStates.includes(s.state)) {
      title = "Get in the truck";
      subtitle = "Press soap to hop in and get ready to respond.";
    } else if (["LATHERING", "SHORT_LATHER"].includes(s.state)) {
      title = "Drive to the fire";
      subtitle = "Keep scrubbing while the truck drives to the burning building.";
    } else if (["LATHER_DONE", "RINSING", "LONG_RINSE", "DONE"].includes(s.state)) {
      title = "Put out the fire";
      subtitle = "Final rinse: spray the building until the flames disappear.";
    }

    if (s.state === "DONE") {
      title = "Fire out!";
      subtitle = "Great job — the building is safe.";
    }

    this.drawBanner(title, subtitle);

    this.drawGauge(22, 104, wetProgress, "Tank fill", color(80, 175, 255));

    if (["LATHERING", "SHORT_LATHER", "LATHER_DONE", "RINSING", "LONG_RINSE", "DONE"].includes(s.state)) {
      this.drawGauge(22, 152, driveProgress, "Drive progress", color(244, 182, 72));
    }

    if (["RINSING", "LONG_RINSE", "DONE"].includes(s.state)) {
      this.drawGauge(22, 200, rinseProgress, "Fire out", color(88, 205, 126));
    }
  }
};