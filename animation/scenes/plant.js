// Plant scene. Reads the snapshot s; never changes machine state.
scenes.plant = {
  L: { POT_X: 320, SOIL_Y: 380, POT_BOTTOM: 450, SUN_X: 540, SUN_Y: 140 },

  // visual state, eased toward targets each frame
  showGrowth: 0,
  showDroop: 0.3,
  showSun: 0,
  wetness: 0, // soil: 0 = dry, 1 = fully wet
  drops: [],
  lastFrame: 0,

  sunnyStates: ["LATHERING", "LATHER_DONE", "DONE"],

  onEnter(prev, next) {
    if (next === "IDLE" || (prev === "DONE" && next === "WETTING")) this.wetness = 0;
  },

  // how far the plant leans over: 0 = upright, 1 = flopped sideways
  droopTarget(s) {
    switch (s.state) {
      case "IDLE": return 0.3;
      case "NO_WATER": return 0.5;
      case "WETTING": return s.t >= MIN_WET ? 0 : 0.3;
      case "SHORT_WET": return 0.6;
      case "LONG_WET":
      case "NO_SOAP":
      case "LONG_RINSE": return 0.45;
      case "SHORT_LATHER": return 0.3;
      case "DONE": return 0.7 * (1 - s.health);
      default: return 0; // READY_SOAP, LATHERING, LATHER_DONE, RINSING
    }
  },

  draw(s) {
    const now = millis();
    const dt = this.lastFrame ? now - this.lastFrame : 0;
    this.lastFrame = now;

    if (s.waterOn) this.wetness = min(1, this.wetness + dt / MIN_WET);
    else this.wetness = max(0, this.wetness - dt / 60000); // dries slowly

    this.showGrowth += (s.growth - this.showGrowth) * 0.1;
    this.showDroop += (this.droopTarget(s) - this.showDroop) * 0.05;
    this.showSun += ((this.sunnyStates.includes(s.state) ? 1 : 0) - this.showSun) * 0.05;

    this.drawSky();
    this.drawSun();
    this.drawRain(s);
    this.drawPuddle(s);
    this.drawPot();
    this.drawPlant(s);
  },

  drawSky() {
    background(lerpColor(color(170, 180, 195), color(170, 215, 245), this.showSun));
  },

  drawSun() {
    const L = this.L;
    noStroke();
    fill(255, 210, 80);
    circle(L.SUN_X, L.SUN_Y, 70);
    // cloud slides off to the right as the sun comes out
    const cx = lerp(L.SUN_X, width + 120, this.showSun);
    fill(235);
    ellipse(cx - 35, L.SUN_Y + 10, 70, 50);
    ellipse(cx, L.SUN_Y - 5, 80, 65);
    ellipse(cx + 35, L.SUN_Y + 10, 70, 50);
  },

  drawRain(s) {
    const L = this.L;
    if (s.waterOn) {
      for (let i = 0; i < 3; i++) {
        this.drops.push({ x: random(L.POT_X - 70, L.POT_X + 70), y: random(100, 130) });
      }
    }
    stroke(70, 130, 220);
    strokeWeight(2);
    for (const d of this.drops) {
      line(d.x, d.y, d.x, d.y + 8);
      d.y += 7;
    }
    this.drops = this.drops.filter((d) => d.y < L.SOIL_Y);
    noStroke();
  },

  drawPuddle(s) {
    const L = this.L;
    const w = (1 - s.health) * 320;
    if (w < 1) return;
    noStroke();
    fill(80, 140, 220, 160);
    ellipse(L.POT_X, L.POT_BOTTOM + 5, w, w * 0.12);
  },

  drawPot() {
    const L = this.L;
    noStroke();
    fill(190, 95, 60);
    beginShape();
    vertex(L.POT_X - 70, L.SOIL_Y);
    vertex(L.POT_X + 70, L.SOIL_Y);
    vertex(L.POT_X + 50, L.POT_BOTTOM);
    vertex(L.POT_X - 50, L.POT_BOTTOM);
    endShape(CLOSE);
    fill(175, 85, 55);
    rect(L.POT_X - 78, L.SOIL_Y - 4, 156, 16, 4); // rim
    fill(lerpColor(color(175, 135, 95), color(85, 55, 35), this.wetness)); // soil
    ellipse(L.POT_X, L.SOIL_Y, 140, 18);
  },

  drawPlant(s) {
    const L = this.L;
    const h = 30 + this.showGrowth * 190; // stem length
    const ang = this.showDroop * HALF_PI + sin(millis() / 600) * 0.03; // lean + sway

    // stem is a quadratic Bezier: base p0, control c straight up, tip p1 leaning over
    const p0 = { x: L.POT_X, y: L.SOIL_Y };
    const c = { x: L.POT_X, y: L.SOIL_Y - h * 0.6 };
    const p1 = { x: L.POT_X + h * sin(ang), y: L.SOIL_Y - h * cos(ang) };
    const pt = (u) => ({
      x: (1 - u) ** 2 * p0.x + 2 * (1 - u) * u * c.x + u ** 2 * p1.x,
      y: (1 - u) ** 2 * p0.y + 2 * (1 - u) * u * c.y + u ** 2 * p1.y,
    });

    // stem
    stroke(70, 150, 70);
    strokeWeight(6);
    let prev = pt(0);
    for (let i = 1; i <= 20; i++) {
      const q = pt(i / 20);
      line(prev.x, prev.y, q.x, q.y);
      prev = q;
    }
    noStroke();

    // leaves unfold one at a time as growth passes each threshold
    const leaves = [
      { u: 0.4, start: -0.15, side: 1 },
      { u: 0.55, start: 0.3, side: -1 },
      { u: 0.75, start: 0.6, side: 1 },
    ];
    for (const leaf of leaves) {
      const size = constrain((this.showGrowth - leaf.start) / 0.2, 0, 1);
      if (size <= 0) continue;
      const a = pt(leaf.u);
      const b = pt(leaf.u + 0.01);
      const dir = atan2(b.y - a.y, b.x - a.x); // stem direction here
      push();
      translate(a.x, a.y);
      rotate(dir + leaf.side * (QUARTER_PI + this.showDroop * 0.8));
      fill(90, 175, 80);
      ellipse(22 * size, 0, 44 * size, 18 * size);
      pop();
    }

    // bud while growing, flower on DONE
    const tip = pt(1);
    if (s.state === "DONE") {
      const open = constrain(s.t / 1000, 0, 1); // opens over 1 s
      const petal = lerpColor(color(150, 120, 90), color(240, 110, 160), s.health);
      push();
      translate(tip.x, tip.y);
      fill(petal);
      for (let k = 0; k < 6; k++) {
        push();
        rotate((TWO_PI * k) / 6);
        ellipse(14 * open + 4, 0, 26 * open + 6, 14 * open + 6);
        pop();
      }
      fill(250, 200, 60);
      circle(0, 0, 16);
      pop();
    } else {
      const bud = constrain((this.showGrowth - 0.75) / 0.25, 0, 1);
      if (bud > 0) {
        fill(200, 90, 130);
        ellipse(tip.x, tip.y, 14 * bud, 20 * bud);
      }
    }
  },
};
