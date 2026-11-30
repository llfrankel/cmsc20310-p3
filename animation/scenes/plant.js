// Plant scene. Reads the snapshot s; never changes machine state.
scenes.plant = {
  w: 640, // designed for 640 wide; sketch centers it
  L: { POT_X: 320, SOIL_Y: 380, POT_BOTTOM: 450, GROUND_Y: 455 },

  // visual state, eased toward targets each frame
  showGrowth: 0,
  showDroop: 0.3,
  showSun: 0,     // 0 = sun hidden behind cloud, 1 = sun out
  showRain: 0,    // rain cloud opacity
  showBloom: 0,   // 0 = closed bud, 1 = full flower
  showDark: 0,    // 0 = normal sky, 1 = stormy (LONG_WET)
  showRainbow: 0, // 0 = hidden, 1 = "good amount of water"
  showLevel: 0,   // water in the pot: 0 = empty, 1 = at the "just right" mark, RIM_LEVEL = full
  showFlood: 0,   // px the flood has risen above the ground (too much water)
  drops: [],

  useBubbles: true, // soap bubbles on the plant that the rinse pops (set false to try without)
  BUBBLES: 8,
  MARK_H: 45,       // px above the pot bottom where the "just right" mark sits
  RIM_LEVEL: 70 / 45, // pot height / MARK_H: level when the pot is full to the rim
  FLOOD_MAX: 280,   // px; flood stops rising here
  FLOOD_RATE: 30,   // px per second of waste

  sunnyStates: ["LATHERING", "LATHER_DONE", "RINSING", "LONG_RINSE", "DONE"],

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
      case "LATHER_DONE":
      case "RINSING":
      case "DONE": return 0.12; // small lean once bloomed
      default: return 0; // READY_SOAP, LATHERING
    }
  },

  // flower pops open the moment scrubbing is done, then stays open
  bloomTarget(s) {
    const bloomed = ["LATHER_DONE", "RINSING", "LONG_RINSE", "DONE"];
    return bloomed.includes(s.state) ? 1 : 0;
  },

  // seconds the water has been running in a waste state (0 if not wasting)
  wasteSecs(s) {
    return s.waterOn && wasteStates.includes(s.state) ? s.t / 1000 : 0;
  },

  // water level in the pot. Both phases fill to the mark (too little -> good);
  // waste states fill it to the rim; water off drains it.
  levelTarget(s) {
    if (!s.waterOn) return 0;
    if (wasteStates.includes(s.state)) return this.RIM_LEVEL;
    if (s.state === "WETTING") return min(1, s.t / MIN_WET);
    if (s.state === "RINSING") return min(1, s.t / GOOD_RINSE);
    return 0;
  },

  // flood keeps rising the longer water is wasted
  floodTarget(s) {
    const w = this.wasteSecs(s);
    return w > 0 ? min(this.FLOOD_MAX, 20 + w * this.FLOOD_RATE) : 0;
  },

  // storm darkens in every waste state, escalating with time
  darkTarget(s) {
    const w = this.wasteSecs(s);
    return w > 0 ? min(1, 0.4 + w / 5) : 0;
  },

  // rainbow = "that's a good amount of water"
  rainbowTarget(s) {
    if (s.state === "WETTING" && s.t >= MIN_WET) return 1;
    if (s.state === "RINSING" && s.t >= GOOD_RINSE) return 1;
    return 0;
  },

  // extra stem rotation: gentle sway, frantic waving, or a quick shake
  wiggle(s) {
    const now = millis();
    if (wasteStates.includes(s.state)) return sin(now / 60) * 0.12; // frantic
    // satisfied shake when a "good" moment arrives
    const shakeAt = { WETTING: MIN_WET, RINSING: GOOD_RINSE, LATHER_DONE: 0 }[s.state];
    if (shakeAt !== undefined && s.t >= shakeAt && s.t < shakeAt + 700) {
      return sin(now / 40) * 0.15 * (1 - (s.t - shakeAt) / 700);
    }
    return sin(now / 600) * 0.03; // idle sway
  },

  draw(s) {
    this.showGrowth += (s.growth - this.showGrowth) * 0.1;
    this.showDroop += (this.droopTarget(s) - this.showDroop) * 0.05;
    this.showSun += ((this.sunnyStates.includes(s.state) ? 1 : 0) - this.showSun) * 0.05;
    this.showRain += ((s.waterOn ? 1 : 0) - this.showRain) * 0.1;
    this.showBloom += (this.bloomTarget(s) - this.showBloom) * 0.08;
    this.showDark += (this.darkTarget(s) - this.showDark) * 0.05;
    this.showRainbow += (this.rainbowTarget(s) - this.showRainbow) * 0.08;
    this.showLevel += (this.levelTarget(s) - this.showLevel) * 0.08;
    const ft = this.floodTarget(s);
    this.showFlood += (ft - this.showFlood) * (ft > this.showFlood ? 0.08 : 0.03); // drains slowly

    this.drawSky();
    this.drawSun();
    this.drawRainbow();
    this.drawRain(s);
    this.drawGround();
    this.drawPuddle(s);
    this.drawPot();
    this.drawPlant(s);
    this.drawOverflow(s);
    this.drawFlood();
  },

  // sun position along its arc: rises left, peaks mid-sky, sets right
  sunPos() {
    const g = this.showGrowth;
    return { x: lerp(90, 550, g), y: 260 - sin(g * PI) * 170 };
  },

  drawSky() {
    let sky = lerpColor(color(165, 175, 190), color(160, 210, 245), this.showSun);
    sky = lerpColor(sky, color(70, 80, 105), this.showDark * 0.7); // stormy
    background(sky);
  },

  drawSun() {
    const p = this.sunPos();
    noStroke();
    fill(255, 210, 80);
    circle(p.x, p.y, 70);

    // cover cloud: sits on the sun when hidden, slides off and fades when out
    const a = 255 * (1 - this.showSun);
    if (a > 2) {
      const cx = lerp(p.x, p.x + 180, this.showSun);
      fill(235, a);
      ellipse(cx - 35, p.y + 10, 70, 50);
      ellipse(cx, p.y - 5, 80, 65);
      ellipse(cx + 35, p.y + 10, 70, 50);
    }
  },

  drawRainbow() {
    const a = 200 * this.showRainbow;
    if (a < 2) return;
    const L = this.L;
    const bands = [
      [235, 90, 90], [245, 160, 70], [245, 215, 80],
      [110, 190, 100], [90, 150, 220], [150, 110, 200],
    ];
    noFill();
    strokeWeight(10);
    bands.forEach((col, i) => {
      stroke(col[0], col[1], col[2], a);
      const d = 2 * (230 - i * 10); // outer band first
      arc(L.POT_X, L.SOIL_Y, d, d, PI, TWO_PI);
    });
    noStroke();
  },

  drawRain(s) {
    const L = this.L;
    // rain cloud above the pot
    const a = 255 * this.showRain;
    if (a > 2) {
      noStroke();
      const cc = lerpColor(color(200, 205, 215), color(85, 90, 105), this.showDark);
      fill(red(cc), green(cc), blue(cc), a);
      ellipse(L.POT_X - 45, 112, 80, 45);
      ellipse(L.POT_X, 100, 100, 60);
      ellipse(L.POT_X + 45, 112, 80, 45);
    }
    if (s.waterOn) {
      const n = 3 + round(this.showDark * 5); // heavier rain in a storm
      for (let i = 0; i < n; i++) {
        this.drops.push({ x: random(L.POT_X - 70, L.POT_X + 70), y: random(120, 135) });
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

  // flower at (x, y): open 0..1, sz = scale (1 = full size)
  drawFlower(x, y, open, sz) {
    push();
    translate(x, y);
    scale(sz);
    noStroke();
    // back layer: 6 big petals
    fill(245, 105, 145);
    for (let k = 0; k < 6; k++) {
      push();
      rotate((TWO_PI * k) / 6);
      ellipse(24 * open + 6, 0, 46 * open + 10, 26 * open + 8);
      pop();
    }
    // front layer: 6 smaller petals, offset between the back ones
    fill(255, 175, 200);
    for (let k = 0; k < 6; k++) {
      push();
      rotate((TWO_PI * k) / 6 + PI / 6);
      ellipse(16 * open + 4, 0, 30 * open + 6, 16 * open + 6);
      pop();
    }
    // center
    fill(230, 150, 40);
    circle(0, 0, 22);
    fill(255, 205, 70);
    circle(0, 0, 15);
    pop();
  },

  drawGround() {
    const L = this.L;
    noStroke();
    fill(120, 170, 90);
    rect(0, L.GROUND_Y, width, height - L.GROUND_Y);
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

    // water gauge inside the pot (pot is 70 px tall: half-width 50 at bottom, 70 at top)
    const potH = L.POT_BOTTOM - L.SOIL_Y;
    const hw = (h) => lerp(50, 70, h / potH); // half-width at h px above the bottom
    const wh = constrain(this.showLevel * this.MARK_H, 0, potH);
    if (wh > 1) {
      fill(80, 150, 230, 220);
      beginShape();
      vertex(L.POT_X - 50, L.POT_BOTTOM);
      vertex(L.POT_X + 50, L.POT_BOTTOM);
      vertex(L.POT_X + hw(wh), L.POT_BOTTOM - wh);
      vertex(L.POT_X - hw(wh), L.POT_BOTTOM - wh);
      endShape(CLOSE);
    }

    // "just right" mark: dashed line, lights up while the level sits on it
    const good = this.showRainbow > 0.5;
    const my = L.POT_BOTTOM - this.MARK_H;
    const mw = hw(this.MARK_H);
    stroke(255, good ? 255 : 150);
    strokeWeight(good ? 5 : 2);
    for (let x = L.POT_X - mw + 4; x < L.POT_X + mw - 8; x += 16) line(x, my, x + 8, my);
    noStroke();

    fill(175, 85, 55);
    rect(L.POT_X - 78, L.SOIL_Y - 4, 156, 16, 4); // rim
    fill(120, 85, 55); // soil
    ellipse(L.POT_X, L.SOIL_Y, 140, 18);
  },

  drawPlant(s) {
    const L = this.L;
    const w = this.wiggle(s);
    const h = 30 + this.showGrowth * 190; // stem length
    const ang = this.showDroop * HALF_PI + w;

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
      rotate(dir + leaf.side * (QUARTER_PI + this.showDroop * 0.8 + w * 3));
      fill(90, 175, 80);
      ellipse(22 * size, 0, 44 * size, 18 * size);
      pop();
    }

    // bud, opening into a flower as showBloom rises
    const tip = pt(1);
    const bud = constrain((this.showGrowth - 0.75) / 0.25, 0, 1);
    if (this.showBloom > 0.02) {
      this.drawFlower(tip.x, tip.y, this.showBloom, 0.5);
    } else if (bud > 0) {
      fill(225, 95, 140);
      ellipse(tip.x, tip.y, 16 * bud, 24 * bud);
    }

    if (this.useBubbles) this.drawBubbles(s, pt);
  },

  // soap bubbles: appear at bloom, the rinse pops them one by one over GOOD_RINSE
  drawBubbles(s, pt) {
    let left; // how many are still on the plant
    if (s.state === "LATHER_DONE") left = this.BUBBLES;
    else if (s.state === "RINSING") left = this.BUBBLES - floor((s.t / GOOD_RINSE) * this.BUBBLES);
    else return;
    for (let i = 0; i < this.BUBBLES; i++) {
      const u = 0.3 + (i / (this.BUBBLES - 1)) * 0.75; // spread up the stem past the flower
      const q = pt(min(u, 1));
      const x = q.x + (i % 2 ? 18 : -18) + sin(millis() / 400 + i) * 3;
      const y = q.y - (u > 1 ? (u - 1) * 120 : 0);
      const r = 16 + (i % 3) * 5;
      if (i < this.BUBBLES - left) {
        // popped: a ring that grows and fades for 250 ms
        const pop = s.t - ((i + 1) / this.BUBBLES) * GOOD_RINSE;
        if (s.state === "RINSING" && pop >= 0 && pop < 250) {
          noFill();
          stroke(255, 255 * (1 - pop / 250));
          strokeWeight(2);
          circle(x, y, r * (1 + pop / 150));
          noStroke();
        }
        continue;
      }
      fill(255, 255, 255, 90);
      stroke(255, 200);
      strokeWeight(2);
      circle(x, y, r);
      noStroke();
      fill(255, 230);
      circle(x - r * 0.2, y - r * 0.2, r * 0.25); // shine
    }
  },

  // water pouring over the rim while the pot is full and water is wasted
  drawOverflow(s) {
    if (this.showLevel < this.RIM_LEVEL - 0.05 || this.wasteSecs(s) <= 0) return;
    const L = this.L;
    noStroke();
    fill(80, 150, 230, 200);
    for (const side of [-1, 1]) {
      const x0 = L.POT_X + side * 74;
      beginShape();
      vertex(x0 - 6, L.SOIL_Y - 4);
      vertex(x0 + 6, L.SOIL_Y - 4);
      for (let y = L.SOIL_Y; y <= L.GROUND_Y; y += 10) {
        vertex(x0 + side * (y - L.SOIL_Y) * 0.25 + sin(y / 8 + millis() / 80) * 2 + 4, y);
      }
      for (let y = L.GROUND_Y; y >= L.SOIL_Y; y -= 10) {
        vertex(x0 + side * (y - L.SOIL_Y) * 0.25 + sin(y / 8 + millis() / 80) * 2 - 4, y);
      }
      endShape(CLOSE);
    }
  },

  // flood: water rising over the ground, pot, and plant. Drawn last so the plant is underwater.
  drawFlood() {
    if (this.showFlood < 1) return;
    const L = this.L;
    const top = L.GROUND_Y - this.showFlood;
    noStroke();
    fill(60, 120, 210, 150);
    beginShape();
    vertex(0, height);
    for (let x = 0; x <= width; x += 16) vertex(x, top + sin(x / 30 + millis() / 250) * 5);
    vertex(width, height);
    endShape(CLOSE);
  },
};
