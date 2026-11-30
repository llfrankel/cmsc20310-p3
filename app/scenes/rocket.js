// Rocket-to-the-moon scene. Reads the snapshot s; never changes machine state.
// Water = fuel / thrust. Soap = LAUNCH button. Whole-screen color tells the stage:
//   peach = not enough yet, green = good amount (then slides yellow -> orange as it keeps going),
//   red = too much (deepens for ~5 s), lavender flash = "not yet" (soap at the wrong time), navy = space.
//
//   pad:    a water stream pours into the rocket's tank (to the line = good; too much spills over the top).
//           With no hands under the water (s.hands === false), the stream misses and pours onto the ground.
//   flight: scrubbing flies the rocket from Earth (left) to the moon (right); its position is the 20 s timer
//   moon:   rinse = landing burn; it touches down at MIN_RINSE_TIME (stopping early leaves it hovering);
//           water left running too long kicks up a dust storm
const rocketScene = {
  X: 400,          // rocket center x (scene is 800 x 480)
  BASE: 400,       // ground line / bottom of the fins
  BODY_W: 120,
  BODY_BOT: 380,
  BODY_TOP: 150,
  LINE: 0.62,      // "full enough" mark, as a fraction of the tank
  HOVER: 150,      // px above the moon at the start of landing
  ESCALATE: 5000,  // ms of waste until "too much" is at full strength
  NOPE_MS: 900,
  GREEN_HOLD: 1000, // ms of solid green after reaching "good" before it starts sliding to orange
  EARTH: { x: 40, y: 250, r: 120 },  // flight view
  MOON: { x: 720, y: 250, r: 90 },
  FLY_FROM: 210, FLY_TO: 580,        // rocket center x at 0 s and 20 s of scrubbing
  FLY_SCALE: 0.42,

  // eased visual state
  sky: null,
  fuel: 0,
  aim: 0,        // stream: 0 = pouring into the rocket, 1 = missing onto the ground
  puddle: 0,     // ground puddle from the missed water, 0..1
  launchFuel: 0, // tank level at liftoff
  lift: 0,       // px the rocket is above the ground (moon phase)
  flash: 0,      // white flash when the scene cuts from flight to the moon
  arrivedAt: -Infinity, // millis() when the rocket reached the moon
  lastMode: "",
  stars: null,
  starSpeed: 0,  // px per frame the stars drift left during the flight

  padStates: ["IDLE", "NO_WATER", "WETTING", "SHORT_WET", "LONG_WET", "READY_SOAP", "NO_SOAP"],
  flightStates: ["LATHERING", "SHORT_LATHER"],

  mode(s) {
    if (this.padStates.includes(s.state)) return "pad";
    if (this.flightStates.includes(s.state)) return "flight";
    return "moon"; // LATHER_DONE, RINSING, LONG_RINSE, DONE
  },

  // 0..1 how bad the current waste is (includes water running with no hands; see machine.js)
  escalation(s) {
    return s.wasting ? max(0.01, min(1, s.wastingMs / this.ESCALATE)) : 0;
  },

  isGood(s) {
    return (s.state === "WETTING" && s.t >= MIN_WET_TIME) ||
           (s.state === "RINSING" && s.t >= MIN_RINSE_TIME) ||
           s.state === "DONE";
  },

  nopeAge(s) {
    if (s.note && s.state !== "DONE" && s.noteAge < this.NOPE_MS) return s.noteAge;
    if (s.state === "NO_WATER" && s.t < this.NOPE_MS) return s.t;
    return -1;
  },

  // 0..1 how far past "good" we are: 0 = just reached it, 1 = about to become too much
  overGood(s) {
    const H = this.GREEN_HOLD;
    if (s.state === "WETTING") return constrain((s.t - MIN_WET_TIME - H) / (MAX_WET_TIME - MIN_WET_TIME - H), 0, 1);
    if (s.state === "RINSING") return constrain((s.t - MIN_RINSE_TIME - H) / (MAX_RINSE_TIME - MIN_RINSE_TIME - H), 0, 1);
    return 0; // DONE stays green
  },

  // green -> yellow -> orange
  goodColor(p) {
    const green = color(140, 220, 160), yellow = color(245, 225, 110), orange = color(250, 160, 75);
    return p < 0.5 ? lerpColor(green, yellow, p * 2) : lerpColor(yellow, orange, (p - 0.5) * 2);
  },

  skyTarget(s, esc, nope) {
    if (nope >= 0) return color(200, 160, 245); // lavender: distinct from the orange "getting to be too much"
    if (esc > 0) return lerpColor(color(235, 110, 100), color(150, 25, 35), esc);
    if (this.isGood(s)) return this.goodColor(this.overGood(s));
    if (this.notEnough(s)) return color(245, 205, 160);
    if (s.state === "LATHER_DONE" && millis() - this.arrivedAt < 1200) return color(250, 215, 110); // "made it!"
    if (this.mode(s) !== "pad") return color(25, 30, 70); // space
    return color(175, 200, 230); // calm sky: IDLE, READY_SOAP
  },

  // fuel level (0..1 of the tank). It keeps rising as long as the water runs:
  // to the line at MIN_WET_TIME (good), on up to the top at MAX_WET_TIME, then spills (LONG_WET).
  fuelTarget(s) {
    const L = this.LINE;
    switch (s.state) {
      case "WETTING":
        if (s.t < MIN_WET_TIME) return (s.t / MIN_WET_TIME) * L;
        return L + (1 - L) * min(1, (s.t - MIN_WET_TIME) / (MAX_WET_TIME - MIN_WET_TIME));
      case "LONG_WET": return 1;
      case "NO_SOAP": return min(1, this.fuel + 0.01); // water back on before soap: keeps filling
      case "READY_SOAP": return this.fuel; // stays where the water left it
      case "LATHERING":
      case "SHORT_LATHER": return this.launchFuel * (1 - 0.7 * s.growth); // burning on the way
      case "LATHER_DONE":
      case "RINSING":
      case "LONG_RINSE":
      case "DONE": return this.launchFuel * 0.3;
      case "SHORT_WET": return this.fuel; // not enough yet: keeps what it has (peach says "more")
      default: return 0; // IDLE, NO_WATER
    }
  },

  // landing follows the rinse: touchdown exactly at MIN_RINSE_TIME; stopping early holds it in the air
  liftTarget(s) {
    if (s.state === "LATHER_DONE" || s.state === "RINSING") {
      return this.HOVER * (1 - min(1, s.rinseMs / MIN_RINSE_TIME));
    }
    return 0;
  },

  // "not enough water yet": wetting under the minimum, or a rinse that hasn't reached it
  notEnough(s) {
    if (["WETTING", "SHORT_WET", "NO_WATER"].includes(s.state)) return true;
    if (s.state === "RINSING") return s.t < MIN_RINSE_TIME;
    return s.state === "LATHER_DONE" && s.rinseMs > 0; // stopped rinsing too early
  },

  // ---------- frame ----------

  draw(s) {
    const mode = this.mode(s);
    const esc = this.escalation(s);
    const nope = this.nopeAge(s);
    if (!this.stars) {
      this.stars = Array.from({ length: 22 }, () => ({ x: random(-150, 950), y: random(0, 480), r: random(4, 9) }));
    }
    if (mode !== this.lastMode) {
      if (mode === "moon" && this.lastMode === "flight") {
        this.flash = 1;
        this.arrivedAt = millis();
      }
      if (mode === "flight" && this.lastMode === "pad") {
        this.flash = 0.8; // launch!
        this.launchFuel = this.fuel;
      }
      if (mode === "moon") this.lift = this.HOVER; // arrive in orbit
      if (mode === "pad") this.lift = 0;
      this.lastMode = mode;
    }

    const target = this.skyTarget(s, esc, nope);
    this.sky = this.sky ? lerpColor(this.sky, target, nope >= 0 ? 0.15 : 0.06) : target;
    this.fuel += (this.fuelTarget(s) - this.fuel) * 0.08;
    this.lift += (this.liftTarget(s) - this.lift) * 0.08;
    this.flash *= 0.9;
    const missing = s.waterOn && !s.hands;
    this.aim += ((missing ? 1 : 0) - this.aim) * 0.1;
    this.puddle = constrain(this.puddle + (missing ? 0.006 : -0.004), 0, 1);

    background(this.sky);
    // stars drift past only while the rocket is actually flying (not stopped mid-trip)
    const flying = s.state === "LATHERING";
    this.starSpeed += ((flying ? 3 : 0) - this.starSpeed) * 0.1;
    this.drawStars();

    // shake: waste escalates it; wrong soap press is a short sputter
    let dx = 0;
    if (esc > 0) dx = sin(millis() / 25) * (3 + 7 * esc);
    if (nope >= 0) dx = sin(nope / 40) * 10 * (1 - nope / this.NOPE_MS);
    const bob = mode === "moon" && this.lift > 5 ? sin(millis() / 300) * 4 : 0;
    const y = -this.lift + bob; // vertical offset of the rocket

    if (mode === "pad") {
      this.drawEarth(0);
      this.drawHose(s, dx);
    }
    if (mode === "flight") this.drawFlight(s);
    if (mode === "moon") this.drawMoonSurface();

    if (mode === "flight") {
      push();
      translate(lerp(this.FLY_FROM, this.FLY_TO, s.growth), this.EARTH.y);
      rotate(HALF_PI); // nose points right, toward the moon
      scale(this.FLY_SCALE);
      translate(-this.X, -235); // rocket's own center
    }

    // flames / smoke under the rocket
    if (mode === "flight" && s.state === "LATHERING") this.drawFlame(dx, y, 1);
    if (mode === "moon" && s.waterOn) this.drawFlame(dx, y, 0.6);
    if (nope >= 0) this.drawSputter(dx, y, nope);

    this.drawRocket(dx, y, s);

    // what goes wrong with too much water
    if (esc > 0 && mode === "pad" && this.fuel > 0.97) this.drawSpill(dx, esc);
    if (esc > 0 && mode === "flight") this.drawLeak(dx, y);
    if (mode === "flight") pop();
    if (esc > 0 && mode === "moon") this.drawDust(esc);

    if (s.state === "DONE") this.drawFlag(s.t);

    if (this.flash > 0.02) {
      noStroke();
      fill(255, 255 * this.flash);
      rect(-2000, -2000, 4640, 4480);
    }
  },

  // ---------- background pieces ----------

  drawStars() {
    const dark = (red(this.sky) + green(this.sky) + blue(this.sky)) / 3 < 120;
    if (!dark) return;
    noStroke();
    fill(255, 230);
    for (const st of this.stars) {
      st.x -= this.starSpeed; // drifting past = moving
      if (st.x < -160) { st.x = 960; st.y = random(0, 480); }
      circle(st.x, st.y, st.r);
    }
  },

  drawEarth(drop) {
    const g = this.BASE + drop;
    noStroke();
    fill(110, 175, 95);
    rect(-2000, g, 4640, 2000);
    fill(120);
    rect(this.X - 120, g - 6, 240, 18, 4); // launch pad
  },

  drawFlight(s) {
    const E = this.EARTH, M = this.MOON;
    const rx = lerp(this.FLY_FROM, this.FLY_TO, s.growth);
    noStroke();
    // Earth
    fill(70, 130, 220);
    circle(E.x, E.y, 2 * E.r);
    fill(110, 190, 100);
    ellipse(E.x + 20, E.y - 40, 90, 60);
    ellipse(E.x - 10, E.y + 50, 70, 50);
    // trail: solid behind the rocket, dashed ahead
    const x0 = E.x + E.r + 10, x1 = M.x - M.r - 10;
    fill(255, 220);
    rect(x0, E.y - 4, max(0, rx - 60 - x0), 8, 4);
    for (let x = rx + 70; x < x1; x += 28) rect(x, E.y - 4, 14, 8, 4);
    // moon (goal), with a gentle pulse
    this.drawMoon(M.x, M.y, M.r * (1 + sin(millis() / 400) * 0.03));
  },

  drawMoon(x, y, r) {
    noStroke();
    fill(225, 225, 215);
    circle(x, y, 2 * r);
    fill(195, 195, 185);
    circle(x - r * 0.35, y + r * 0.2, r * 0.45);
    circle(x + r * 0.4, y - r * 0.25, r * 0.3);
    circle(x + r * 0.1, y + r * 0.6, r * 0.25);
  },

  drawMoonSurface() {
    noStroke();
    fill(215, 215, 205);
    ellipse(this.X, this.BASE + 300, 1400, 640);
    fill(190, 190, 180);
    ellipse(this.X - 220, this.BASE + 30, 120, 26);
    ellipse(this.X + 230, this.BASE + 45, 90, 20);
  },

  // water stream from the left edge. Hands under the water: it pours into the rocket.
  // No hands: it falls short and splashes into a puddle on the ground.
  drawHose(s, dx) {
    const src = { x: -20, y: 110 };
    const into = { x: this.X - this.BODY_W / 2 + dx, y: this.BODY_TOP + 115 }; // below the face
    const miss = { x: this.X - 200, y: this.BASE };

    if (this.puddle > 0.01) {
      noStroke();
      fill(70, 150, 235, 200);
      ellipse(miss.x, this.BASE + 6, 60 + 200 * this.puddle, 14 + 16 * this.puddle);
    }
    if (!s.waterOn) return;

    const tx = lerp(into.x, miss.x, this.aim), ty = lerp(into.y, miss.y, this.aim);
    const wob = sin(millis() / 60) * 3;
    noFill();
    stroke(70, 150, 235);
    strokeWeight(14);
    bezier(src.x, src.y, src.x + 150, src.y + wob, tx - 80 * (1 - this.aim), ty - 60, tx, ty);
    noStroke();
    if (this.aim > 0.5) { // splash
      fill(70, 150, 235, 220);
      for (let i = -1; i <= 1; i++) circle(miss.x + i * 18, this.BASE - 8 - abs(sin(millis() / 90 + i)) * 14, 12);
    }
  },

  // ---------- rocket ----------

  drawRocket(dx, dy, s) {
    const X = this.X + dx;
    const top = this.BODY_TOP + dy, bot = this.BODY_BOT + dy, base = this.BASE + dy;
    const hw = this.BODY_W / 2;
    noStroke();

    // fins
    fill(220, 60, 60);
    triangle(X - hw, bot - 70, X - hw, bot, X - hw - 45, base);
    triangle(X + hw, bot - 70, X + hw, bot, X + hw + 45, base);
    // nozzle
    fill(90);
    quad(X - 30, bot, X + 30, bot, X + 40, base, X - 40, base);

    // body = the tank
    fill(245);
    rect(X - hw, top, 2 * hw, bot - top, 10);
    const tankH = bot - top;
    const fh = constrain(this.fuel, 0, 1) * tankH;
    if (fh > 1) {
      fill(70, 150, 235);
      rect(X - hw, bot - fh, 2 * hw, fh, fh > tankH - 10 ? 10 : 0, fh > tankH - 10 ? 10 : 0, 10, 10);
    }

    // "full enough" line, with arrows pointing at it; glows green while the amount is good
    const ly = bot - this.LINE * tankH;
    const good = this.isGood(s) && this.mode(s) === "pad";
    fill(good ? color(40, 200, 90) : color(40, 45, 70));
    rect(X - hw - 14, ly - (good ? 5 : 3), 2 * hw + 28, good ? 10 : 6, 3);
    triangle(X - hw - 34, ly - 14, X - hw - 34, ly + 14, X - hw - 14, ly);
    triangle(X + hw + 34, ly - 14, X + hw + 34, ly + 14, X + hw + 14, ly);

    // nose cone
    fill(220, 60, 60);
    triangle(X - hw, top + 6, X + hw, top + 6, X, top - 80);

    // face (above the fuel line), shows the stage
    this.drawFace(X, top + 32, this.faceExpr(s));

    // alarm light on the nose while wasting
    if (this.escalation(s) > 0 && millis() % 500 < 250) {
      fill(255, 40, 40);
      circle(X, top - 30, 34);
      fill(255, 200, 200);
      circle(X, top - 30, 14);
    }
  },

  // which face to make right now
  faceExpr(s) {
    if (this.nopeAge(s) >= 0) return "nope";
    if (this.escalation(s) > 0) return "worried";
    if (s.state === "LATHER_DONE" && millis() - this.arrivedAt < 1500) return "grin"; // made it!
    if (this.isGood(s)) {
      // past the line it starts to worry, in step with the green -> orange sky
      const over = this.overGood(s);
      if (over >= 0.6) return "worried";
      if (over > 0) return "uneasy";
      return "happy";
    }
    if (this.notEnough(s)) return "hopeful";
    return "neutral"; // IDLE, READY_SOAP, flying, waiting to land
  },

  // face centered at (x, y): eyes at y, mouth below. Sized for the 120 px body.
  drawFace(x, y, expr) {
    const ink = color(50, 40, 60);
    const ey = y, my = y + 30, gap = 22;
    const blink = millis() % 3400 < 120;
    const look = expr === "hopeful" ? { x: -0.6, y: -0.8 } : { x: 0, y: 0 }; // up toward the water

    for (const side of [-1, 1]) {
      const ex = x + side * gap;
      noFill();
      stroke(ink);
      strokeWeight(4);
      if (expr === "happy" || expr === "grin") {          // ^ ^
        arc(ex, ey + 5, 22, 20, PI + 0.25, TWO_PI - 0.25);
      } else if (expr === "worried") {                     // > <
        line(ex - side * 8, ey - 7, ex + side * 7, ey);
        line(ex + side * 7, ey, ex - side * 8, ey + 7);
      } else if (expr === "nope") {                        // flat, unimpressed
        line(ex - 9, ey + 2, ex + 9, ey + 2);
        line(ex - 9, ey - 10 + side * 3, ex + 9, ey - 10 - side * 3);
      } else if (blink && expr !== "uneasy") {
        line(ex - 8, ey, ex + 8, ey);
      } else {                                             // round eyes
        noStroke();
        fill(255);
        ellipse(ex, ey, 22, 26);
        fill(ink);
        circle(ex + look.x * 4, ey + look.y * 5, 13);
        fill(255);
        circle(ex + look.x * 4 - 3, ey + look.y * 5 - 3, 4);
        if (expr === "uneasy") {                           // brows raised in the middle
          stroke(ink);
          strokeWeight(4);
          line(ex - side * 10, ey - 16, ex + side * 6, ey - 21);
          noStroke();
        }
      }
      noStroke();
      if (expr === "happy" || expr === "grin") {           // cheeks
        fill(245, 130, 140, 170);
        ellipse(ex + side * 11, ey + 15, 16, 10);
      }
    }

    noStroke();
    if (expr === "happy") {
      fill(ink); arc(x, my - 7, 32, 26, 0, PI, CHORD);
    } else if (expr === "grin") {
      fill(ink); arc(x, my - 9, 44, 36, 0, PI, CHORD);
      fill(235, 100, 110); arc(x, my + 3, 22, 12, 0, PI, CHORD);
    } else if (expr === "hopeful") {
      fill(ink); ellipse(x, my - 2, 12, 14);
    } else if (expr === "worried") {
      noFill(); stroke(ink); strokeWeight(4);
      arc(x, my + 7, 26, 18, PI + 0.3, TWO_PI - 0.3);       // frown
      noStroke(); fill(120, 190, 245);
      ellipse(x + gap + 16, ey - 6 + (millis() / 8) % 18, 8, 12); // sweat drop
    } else if (expr === "uneasy") {
      noFill(); stroke(ink); strokeWeight(4);
      arc(x - 6, my - 3, 12, 8, PI, TWO_PI);                // wavy "eek" mouth
      arc(x + 6, my - 3, 12, 8, 0, PI);
    } else if (expr === "nope") {
      noFill(); stroke(ink); strokeWeight(4);
      line(x - 10, my, x + 10, my - 3);
    } else {
      noFill(); stroke(ink); strokeWeight(4);
      arc(x, my - 5, 20, 12, 0.3, PI - 0.3);               // small smile
    }
    noStroke();
  },

  drawFlame(dx, dy, k) {
    const X = this.X + dx, y = this.BASE + dy;
    const f = 1 + sin(millis() / 40) * 0.15;
    noStroke();
    fill(255, 140, 40);
    triangle(X - 36 * k, y, X + 36 * k, y, X, y + 150 * k * f);
    fill(255, 230, 90);
    triangle(X - 20 * k, y, X + 20 * k, y, X, y + 90 * k * f);
  },

  // wrong soap press: engine coughs out a few smoke puffs
  drawSputter(dx, dy, age) {
    const k = age / this.NOPE_MS;
    noStroke();
    fill(110, 255 * (1 - k));
    for (let i = 0; i < 3; i++) {
      circle(this.X + dx + (i - 1) * 40, this.BASE + dy + 10 + k * 40, 40 + k * 60);
    }
  },

  // too much fuel on the pad: it pours over the top and pools on the ground
  drawSpill(dx, esc) {
    const X = this.X + dx, hw = this.BODY_W / 2, top = this.BODY_TOP;
    noStroke();
    fill(70, 150, 235, 220);
    for (const side of [-1, 1]) {
      const x0 = X + side * (hw + 4);
      rect(x0 - 9, top, 18, this.BASE - top, 9);
    }
    ellipse(X, this.BASE + 8, 260 + 300 * esc, 30 + 20 * esc);
  },

  // water on mid-flight: fuel leaks out behind the rocket
  drawLeak(dx, dy) {
    const X = this.X + dx;
    noStroke();
    fill(70, 150, 235, 220);
    for (let i = 0; i < 6; i++) {
      const yy = this.BODY_BOT + dy + ((millis() / 3 + i * 40) % 240);
      ellipse(X + this.BODY_W / 2 + 10 + i * 4, yy, 20, 30);
      ellipse(X - this.BODY_W / 2 - 10 - i * 4, yy + 20, 20, 30);
    }
  },

  // thrusters left running on the moon: dust storm that thickens
  drawDust(esc) {
    noStroke();
    const n = 5 + floor(esc * 7);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const spread = 60 + ((millis() / 4 + i * 53) % (200 + 200 * esc));
      fill(185, 170, 150, 200);
      circle(this.X + side * spread, this.BASE - 10 - (i % 3) * 25, 70 + 50 * esc);
    }
  },

  drawFlag(t) {
    const up = min(1, t / 600);
    const x = this.X + 150, g = this.BASE + 5;
    stroke(80);
    strokeWeight(6);
    line(x, g, x, g - 150 * up);
    noStroke();
    fill(40, 200, 90);
    const fy = g - 150 * up;
    rect(x, fy, 90 * up, 55 * up, 4);
    fill(255);
    circle(x + 45 * up, fy + 27 * up, 26 * up); // simple star-ish dot
  },
};
