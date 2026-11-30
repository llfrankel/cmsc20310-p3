// Pot-face scene. The pot is a character; its face carries the water feedback.
// Reads the snapshot s; never changes machine state.
//   too little water -> thirsty face (mouth open, looking up at the cloud)
//   good amount      -> beaming face + green sky, held as long as the amount is right
//   too much water   -> unhappy shivering face, sky darkens, rain gets heavier (caps at ~5 s)
//   scrub done       -> grin + hop, flower opens
//   rinse            -> same as wetting: thirsty until GOOD_RINSE, then the beaming face
scenes.pot = {
  w: 640, // designed for 640 wide; sketch centers it
  P: { X: 320, TOP: 255, BOT: 430, TW: 150, BW: 110 }, // pot: center x, top/bottom y, half-widths
  FACE_Y: 335,
  CLOUD_Y: 42,
  NOPE_MS: 900,    // length of the "not yet" reaction to a wrong soap press
  ESCALATE: 5000,  // ms of waste until "too much" is at full strength

  // eased visual state
  showGrowth: 0,
  showDroop: 0.3,
  showSun: 0,
  showRain: 0,
  showBloom: 0,
  showDark: 0,
  sky: null,      // current sky color, eased toward skyTarget()
  lastExpr: "",
  exprSince: 0,
  drops: [],

  sunnyStates: ["LATHERING", "LATHER_DONE", "RINSING", "LONG_RINSE", "DONE"],
  bloomStates: ["LATHER_DONE", "RINSING", "LONG_RINSE", "DONE"],

  // ---------- what to show ----------

  isWaste(s) {
    if (s.wasting !== undefined) return s.wasting; // adapter: includes water with no hands
    return s.waterOn && wasteStates.includes(s.state);
  },

  // 0..1 how bad the current waste is (grows with time in the waste state, then caps)
  escalation(s) {
    if (!this.isWaste(s)) return 0;
    return min(1, (s.wastingMs ?? s.t) / this.ESCALATE);
  },

  isGood(s) {
    return (s.state === "WETTING" && s.t >= MIN_WET) ||
           (s.state === "RINSING" && s.t >= GOOD_RINSE);
  },

  expression(s) {
    if (wasteStates.includes(s.state) || this.isWaste(s)) return "sad";
    if (this.isGood(s) || s.state === "DONE") return "happy";
    switch (s.state) {
      case "WETTING":
      case "SHORT_WET":
      case "NO_WATER": return "thirsty";
      case "RINSING": return "thirsty"; // too little rinse so far
      case "LATHER_DONE": return "grin";
      default: return "neutral"; // IDLE, READY_SOAP, LATHERING
    }
  },

  // ms into the "not yet" reaction, or -1 if not reacting
  // (soap pressed at the wrong time: a prompt-only error, or IDLE -> NO_WATER)
  nopeAge(s) {
    if (s.note && s.state !== "DONE" && s.noteAge < this.NOPE_MS) return s.noteAge;
    if (s.state === "NO_WATER" && s.t < this.NOPE_MS) return s.t;
    return -1;
  },

  droopTarget(expr) {
    if (this.showBloom > 0.5) return 0.12; // small lean once bloomed
    return { thirsty: 0.45, sad: 0.35, neutral: 0.2 }[expr] ?? 0;
  },

  // sky color per stage: dry peach = too little, green = good, storm = too much
  skyTarget(s, expr, esc) {
    if (expr === "nope") return color(240, 140, 130); // coral flash: wrong soap press
    if (expr === "sad") return lerpColor(color(125, 110, 150), color(50, 55, 80), esc);
    if (expr === "thirsty") return color(245, 215, 165);
    if (expr === "happy") return color(165, 230, 185);
    if (expr === "grin") return color(255, 230, 150);
    if (s.state === "LATHERING") return color(160, 210, 245); // sunny while scrubbing
    return color(175, 185, 200); // neutral: IDLE, READY_SOAP
  },

  // ---------- frame ----------

  draw(s) {
    const base = this.expression(s);
    const nope = this.nopeAge(s);
    const expr = nope >= 0 ? "nope" : base;
    if (expr !== this.lastExpr) {
      this.lastExpr = expr;
      this.exprSince = millis();
    }
    const esc = this.escalation(s);

    this.showGrowth += (s.growth - this.showGrowth) * 0.1;
    this.showSun += ((this.sunnyStates.includes(s.state) ? 1 : 0) - this.showSun) * 0.05;
    this.showRain += ((s.waterOn ? 1 : 0) - this.showRain) * 0.1;
    this.showBloom += ((this.bloomStates.includes(s.state) ? 1 : 0) - this.showBloom) * 0.08;
    this.showDark += ((esc > 0 ? 0.3 + 0.6 * esc : 0) - this.showDark) * 0.06;
    this.showDroop += (this.droopTarget(base) - this.showDroop) * 0.05;

    const target = this.skyTarget(s, expr, esc);
    this.sky = this.sky ? lerpColor(this.sky, target, nope >= 0 ? 0.15 : 0.06) : target; // snap in fast for "nope"

    this.drawSky();
    this.drawSun(s, nope);
    this.drawRain(s);
    this.drawGround();

    // the character: pot + face + plant, moved together
    push();
    const since = millis() - this.exprSince;
    let dx = 0, dy = 0;
    if (expr === "sad") dx = sin(millis() / 25) * (3 + 6 * esc); // shiver
    if (nope >= 0) dx = sin(nope / 45) * 16 * (1 - nope / this.NOPE_MS); // head shake "no"
    if (expr === "grin" && since < 800) dy = -abs(sin((since / 800) * TWO_PI)) * 22; // hop
    translate(dx, dy);
    // little squash-and-stretch pop whenever the expression changes
    const squash = since < 300 ? sin((since / 300) * PI) * 0.06 : 0;
    translate(this.P.X, this.P.BOT);
    scale(1 + squash, 1 - squash * 0.6);
    translate(-this.P.X, -this.P.BOT);

    this.drawPot(esc);
    this.drawFace(s, expr, esc);
    this.drawPlant(expr);
    pop();
  },

  // ---------- background ----------

  sunPos() {
    const g = this.showGrowth;
    return { x: lerp(80, 560, g), y: 235 - sin(g * PI) * 150 };
  },

  drawSky() {
    background(this.sky);
  },

  drawSun(s, nope) {
    const p = this.sunPos();
    noStroke();
    fill(255, 210, 80);
    circle(p.x, p.y, 70);
    // face on the sun once it's out
    if (this.showSun > 0.5) {
      fill(120, 80, 20);
      circle(p.x - 11, p.y - 4, 6);
      circle(p.x + 11, p.y - 4, 6);
      noFill();
      stroke(120, 80, 20);
      strokeWeight(3);
      arc(p.x, p.y + 6, 22, 14, 0, PI);
      noStroke();
    }
    // cover cloud while the sun is hidden
    const a = 255 * (1 - this.showSun);
    if (a > 2) {
      // on a wrong soap press the sun peeks out and ducks back: "not yet"
      const peek = nope >= 0 ? sin((nope / this.NOPE_MS) * PI) * 70 : 0;
      const cx = lerp(p.x, p.x + 180, this.showSun) + peek;
      fill(235, a);
      ellipse(cx - 35, p.y + 10, 70, 50);
      ellipse(cx, p.y - 5, 80, 65);
      ellipse(cx + 35, p.y + 10, 70, 50);
    }
  },

  drawRain(s) {
    const a = 255 * this.showRain;
    if (a > 2) {
      const c = lerpColor(color(205, 210, 220), color(85, 90, 105), this.showDark);
      noStroke();
      fill(red(c), green(c), blue(c), a);
      ellipse(this.P.X - 60, this.CLOUD_Y + 12, 100, 55);
      ellipse(this.P.X, this.CLOUD_Y, 130, 75);
      ellipse(this.P.X + 60, this.CLOUD_Y + 12, 100, 55);
    }
    if (s.waterOn) {
      const n = 3 + round(this.showDark * 4);
      for (let i = 0; i < n; i++) {
        this.drops.push({ x: random(this.P.X - 100, this.P.X + 100), y: this.CLOUD_Y + 30 });
      }
    }
    stroke(70, 130, 220);
    strokeWeight(3);
    for (const d of this.drops) {
      line(d.x, d.y, d.x, d.y + 10);
      d.y += 8;
    }
    const soil = this.P.TOP - 18;
    this.drops = this.drops.filter((d) => d.y < soil);
    noStroke();
  },

  drawGround() {
    noStroke();
    fill(120, 170, 90);
    rect(-2000, this.P.BOT, 4640, 2000);
  },

  // ---------- character ----------

  drawPot(esc) {
    const P = this.P;
    // body gets a little cold-blue with waste
    const body = lerpColor(color(205, 110, 70), color(150, 120, 150), esc * 0.5);
    noStroke();
    fill(body);
    beginShape();
    vertex(P.X - P.TW, P.TOP);
    vertex(P.X + P.TW, P.TOP);
    vertex(P.X + P.BW, P.BOT);
    vertex(P.X - P.BW, P.BOT);
    endShape(CLOSE);
    fill(lerpColor(body, color(0), 0.12));
    rect(P.X - P.TW - 15, P.TOP - 24, 2 * P.TW + 30, 36, 8); // rim
    fill(110, 78, 50);
    ellipse(P.X, P.TOP - 20, 2 * P.TW, 22); // soil
  },

  drawFace(s, expr, esc) {
    const X = this.P.X, ey = this.FACE_Y - 15, my = this.FACE_Y + 40;
    const ink = color(55, 35, 30);

    // pupils follow: the cloud when thirsty, the sun while scrubbing, else forward
    let look = { x: 0, y: 0 };
    if (expr === "thirsty") look = { x: 0, y: -1 };
    else if (s.state === "LATHERING") {
      const p = this.sunPos();
      const a = atan2(p.y - ey, p.x - X);
      look = { x: cos(a), y: sin(a) };
    }
    const blink = millis() % 3600 < 130;

    for (const side of [-1, 1]) {
      const ex = X + side * 58;
      if (expr === "happy" || expr === "grin") {
        // ^ ^ eyes
        noFill();
        stroke(ink);
        strokeWeight(7);
        arc(ex, ey + 8, 44, 40, PI + 0.2, TWO_PI - 0.2);
      } else if (expr === "sad") {
        // > < squeezed eyes
        stroke(ink);
        strokeWeight(7);
        line(ex - side * 16, ey - 12, ex + side * 12, ey);
        line(ex + side * 12, ey, ex - side * 16, ey + 12);
      } else if (expr === "nope") {
        // flat, unimpressed eyes with a slanted brow
        stroke(ink);
        strokeWeight(7);
        line(ex - 18, ey + 4, ex + 18, ey + 4);
        line(ex - 18, ey - 18 + side * 6, ex + 18, ey - 18 - side * 6);
      } else if (blink) {
        noFill();
        stroke(ink);
        strokeWeight(7);
        arc(ex, ey - 4, 40, 24, 0.2, PI - 0.2);
      } else {
        noStroke();
        fill(255);
        ellipse(ex, ey, 50, 56);
        fill(ink);
        circle(ex + look.x * 10, ey + look.y * 12, 24);
        fill(255);
        circle(ex + look.x * 10 - 5, ey + look.y * 12 - 5, 8);
      }
      noStroke();
      // cheeks when happy
      if (expr === "happy" || expr === "grin") {
        fill(245, 120, 130, 170);
        ellipse(ex + side * 22, ey + 34, 40, 22);
      }
    }

    // mouth
    noStroke();
    if (expr === "happy") {
      fill(ink);
      arc(X, my - 10, 90, 70, 0, PI, CHORD);
      fill(235, 100, 110);
      arc(X, my + 12, 44, 22, 0, PI, CHORD);
    } else if (expr === "grin") {
      fill(ink);
      arc(X, my - 14, 120, 95, 0, PI, CHORD);
      fill(235, 100, 110);
      arc(X, my + 18, 60, 30, 0, PI, CHORD);
    } else if (expr === "thirsty") {
      // open "O", panting
      const h = 40 + sin(millis() / 120) * 6;
      fill(ink);
      ellipse(X, my, 40, h);
      fill(235, 100, 110);
      ellipse(X, my + h * 0.22, 24, h * 0.35);
    } else if (expr === "sad") {
      noFill();
      stroke(ink);
      strokeWeight(7);
      arc(X, my + 22, 70 + 20 * esc, 40 + 10 * esc, PI + 0.3, TWO_PI - 0.3);
      noStroke();
      // tears / drips, more as it escalates
      fill(90, 160, 235);
      const n = 1 + floor(esc * 3);
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        const ty = ey + 20 + ((millis() / 6 + i * 37) % 60);
        ellipse(X + side * 70, ty, 10, 15);
      }
    } else if (expr === "nope") {
      noFill();
      stroke(ink);
      strokeWeight(6);
      line(X - 22, my + 4, X + 22, my - 2);
      noStroke();
    } else {
      noFill();
      stroke(ink);
      strokeWeight(6);
      arc(X, my - 8, 50, 30, 0.3, PI - 0.3);
      noStroke();
    }
  },

  drawPlant(expr) {
    const baseX = this.P.X, baseY = this.P.TOP - 20;
    const t = millis();
    const sway = expr === "sad" ? sin(t / 60) * 0.1 : sin(t / 600) * 0.03;
    const h = 25 + this.showGrowth * 110;
    const ang = this.showDroop * HALF_PI + sway;

    const p0 = { x: baseX, y: baseY };
    const c = { x: baseX, y: baseY - h * 0.6 };
    const p1 = { x: baseX + h * sin(ang), y: baseY - h * cos(ang) };
    const pt = (u) => ({
      x: (1 - u) ** 2 * p0.x + 2 * (1 - u) * u * c.x + u ** 2 * p1.x,
      y: (1 - u) ** 2 * p0.y + 2 * (1 - u) * u * c.y + u ** 2 * p1.y,
    });

    stroke(70, 150, 70);
    strokeWeight(7);
    let prev = pt(0);
    for (let i = 1; i <= 20; i++) {
      const q = pt(i / 20);
      line(prev.x, prev.y, q.x, q.y);
      prev = q;
    }
    noStroke();

    const leaves = [
      { u: 0.35, start: -0.2, side: 1 },
      { u: 0.55, start: 0.25, side: -1 },
      { u: 0.75, start: 0.55, side: 1 },
    ];
    for (const leaf of leaves) {
      const size = constrain((this.showGrowth - leaf.start) / 0.2, 0, 1);
      if (size <= 0) continue;
      const a = pt(leaf.u), b = pt(leaf.u + 0.01);
      const dir = atan2(b.y - a.y, b.x - a.x);
      push();
      translate(a.x, a.y);
      rotate(dir + leaf.side * (QUARTER_PI + this.showDroop * 0.8 + sway * 3));
      fill(90, 175, 80);
      ellipse(24 * size, 0, 48 * size, 20 * size);
      pop();
    }

    const tip = pt(1);
    const bud = constrain((this.showGrowth - 0.75) / 0.25, 0, 1);
    if (this.showBloom > 0.02) this.drawFlower(tip.x, tip.y, this.showBloom, 0.6);
    else if (bud > 0) {
      fill(225, 95, 140);
      ellipse(tip.x, tip.y, 16 * bud, 24 * bud);
    }
  },

  drawFlower(x, y, open, sz) {
    push();
    translate(x, y);
    scale(sz);
    noStroke();
    fill(245, 105, 145);
    for (let k = 0; k < 6; k++) {
      push();
      rotate((TWO_PI * k) / 6);
      ellipse(24 * open + 6, 0, 46 * open + 10, 26 * open + 8);
      pop();
    }
    fill(255, 175, 200);
    for (let k = 0; k < 6; k++) {
      push();
      rotate((TWO_PI * k) / 6 + PI / 6);
      ellipse(16 * open + 4, 0, 30 * open + 6, 16 * open + 6);
      pop();
    }
    fill(230, 150, 40);
    circle(0, 0, 22);
    fill(255, 205, 70);
    circle(0, 0, 15);
    pop();
  },
};
