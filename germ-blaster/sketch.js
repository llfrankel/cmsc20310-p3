// Germ Blaster: scrub your hands to blast zombie germs. Same faucet + soap flow as the kid guide.
// Keys: water / soap from CONFIG.  0 = debug overlay,  M = mute.

const VW = 1600, VH = 900;   // everything is drawn on a 1600x900 "virtual" screen, scaled to fit
let machine;
let viewScale = 1;
let ambient = [];
let lastStep = -1, lastSec = -1;
let cue = {};                // one-time voice/sound cues inside a state
let fadeStart = 0;
let debug = false;
let washesToday = 0;

const ARENA = { x: 40, y: 190, w: 1520, h: 690 };
const HAND_C = { x: 800, y: 520 };
const SHIELD_R = 230;          // zombies stop at the soap shield, so kids can never lose
const SPAWN_EVERY = 0.5;       // seconds between zombies
const FIRE_RANGE = 470;        // bubbles only reach this far, so zombies are seen walking in first
const FIRE_EVERY = 0.28;       // seconds between bubble shots

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("'Trebuchet MS', 'Nunito', 'Verdana', 'DejaVu Sans', sans-serif");
  machine = new WashMachine(CONFIG, onEnter);
  washesToday = loadWashes();
  currentTone = random(SKIN_TONES);

  for (let i = 0; i < 12; i++) ambient.push({ x: random(VW), y: random(VH), r: random(10, 40), v: random(0.2, 0.6) });

  setupKeys();
  jumpFromUrl();
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---------- input ----------
function setupKeys() {
  window.addEventListener('keydown', e => {
    Sound.unlock();
    if (CONFIG.WATER_KEYS.includes(e.key) || CONFIG.SOAP_KEYS.includes(e.key)) e.preventDefault();
    if (e.repeat) return;                       // Makey Makey holds keys; ignore auto-repeat
    if (CONFIG.WATER_KEYS.includes(e.key)) machine.setWater(true);
    else if (CONFIG.SOAP_KEYS.includes(e.key)) machine.setSoap(true);
    else if (e.key === '0') debug = !debug;
    else if (e.key === 'm' || e.key === 'M') Sound.toggleMute();
  });
  window.addEventListener('keyup', e => {
    if (CONFIG.WATER_KEYS.includes(e.key)) machine.setWater(false);
    else if (CONFIG.SOAP_KEYS.includes(e.key)) machine.setSoap(false);
  });
}

// For screenshots/testing: index.html?state=LATHERING&lather=7000
function jumpFromUrl() {
  const q = new URLSearchParams(location.search);
  if (!q.get('state')) return;
  machine.lather = Number(q.get('lather') || 0);
  machine.state = q.get('state');
  machine.enteredAt = performance.now() - Number(q.get('t') || 0);
  if (q.get('debug')) debug = true;
}

// ---------- state changes ----------
function onEnter(state, prev) {
  fadeStart = millis();
  cue = {};
  const sc = SCENES[state];
  if (sc && sc.warn) Sound.oops();

  if (state === 'WETTING' && ['IDLE', 'DONE', 'NO_WATER'].includes(prev)) currentTone = random(SKIN_TONES);

  if (state === 'WETTING') Sound.say(prev === 'SHORT_WET' ? 'Keep them under the water.' : 'Get your hands nice and wet!');
  else if (state === 'LONG_WET') Sound.say('Your hands are wet! Turn off the water to save it.');
  else if (state === 'RINSING') Sound.say('Rinse off all the bubbles!');
  else if (state === 'LONG_RINSE') Sound.say('All clean! Turn off the water.');
  else if (state === 'SHORT_LATHER') Sound.say('Timer paused! Turn off the water and keep scrubbing.');
  else if (state === 'LATHERING') {
    if (prev === 'SHORT_LATHER') {
      Sound.say('Keep going!');
    } else {
      resetZombies();
      lastStep = -1;
      if (prev === 'LATHERING' || prev === 'LATHER_DONE') Sound.say('More soap! Start again from the top.');
    }
  } else if (sc) Sound.say(sc.say);

  if (state === 'LATHER_DONE') {
    zombies.forEach(killZombie);
    if (boss) { burst(boss.x, boss.y, boss.col, 30, 'dot'); burst(boss.x, boss.y, '#FFC93C', 10, 'star'); blasted++; boss = null; }
    shots = [];
    bumpBlasted(blasted);
    Sound.yay();
  }
  if (state === 'DONE') {
    washesToday = bumpWashes();
    Sound.yay();
    for (let i = 0; i < 4; i++) burst(560 + random(-100, 100), 470, random(['#FFD54F', '#FF8FB1', '#4FC3F7', '#81C784']), 8, 'star');
  }
}

// ---------- main loop ----------
function draw() {
  machine.update(Math.min(deltaTime, 100));   // clamp so a frozen tab can't skip the whole timer
  const t = millis() / 1000;

  viewScale = Math.min(width / VW, height / VH);
  drawBackground(t);
  push();
  translate((width - VW * viewScale) / 2, (height - VH * viewScale) / 2);
  scale(viewScale);

  const st = machine.state;
  if (st === 'LATHERING' || st === 'SHORT_LATHER') drawLather(t, st === 'SHORT_LATHER');
  else if (st === 'WETTING' || st === 'LONG_WET') drawWet(t);
  else if (st === 'RINSING' || st === 'LONG_RINSE') drawRinse(t);
  else drawTalkScene(st, t);

  updateParticles();

  // soft fade-in on every state change
  const f = 1 - (millis() - fadeStart) / 280;
  if (f > 0) { noStroke(); fill(234, 247, 255, 255 * f); rect(0, 0, VW, VH); }

  if (CONFIG.SHOW_KEY_HINTS) drawKeyHints();
  if (debug) drawDebug();
  pop();
}

function drawBackground(t) {
  const g = drawingContext.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, '#E3F4FF');
  g.addColorStop(1, '#FFF7FB');
  drawingContext.fillStyle = g;
  drawingContext.fillRect(0, 0, width, height);
  // slow background bubbles (kept faint so they don't pull attention)
  push();
  scale(Math.max(width / VW, height / VH));
  noFill();
  for (const b of ambient) {
    b.y -= b.v;
    if (b.y < -50) { b.y = VH + 50; b.x = random(VW); }
    strokeHex('#9AD7F5', 55);
    strokeWeight(3);
    circle(b.x + Math.sin(t + b.r) * 10, b.y, b.r * 2);
  }
  pop();
}

function drawBanner(title, sub, warn) {
  noStroke();
  fill(0, 0, 0, 18);
  rect(VW / 2 - 640, 38, 1280, 130, 36);
  fillHex(warn ? '#FFE7C2' : '#FFFFFF');
  strokeHex(warn ? '#F5A04A' : '#BFE6FA');
  strokeWeight(4);
  rect(VW / 2 - 640, 30, 1280, 130, 36);
  noStroke();
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  fillHex(warn ? '#B8560B' : INK);
  textSize(56);
  text(title, VW / 2, 78);
  textStyle(NORMAL);
  textSize(28);
  fillHex(INK, 200);
  text(sub, VW / 2, 130);
}

function drawWashCount(x, y) {
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(26);
  fillHex(INK, 180);
  noStroke();
  const n = Math.min(washesToday, 10);
  text(`Clean-hand stars today: ${washesToday}`, x, y);
  for (let i = 0; i < n; i++) {
    fillHex('#FFC93C');
    starShape(x - (n - 1) * 22 + i * 44, y + 42, 16);
  }
}

// ---------- Sudsy screens (idle, oops, soap time, done...) ----------
function drawTalkScene(st, t) {
  const sc = SCENES[st] || SCENES.IDLE;
  drawBanner(sc.title, sc.sub, sc.warn);
  drawSudsy(520, 520, 1.6, sc.mood, t);

  if (sc.icon === 'faucet') {
    drawFaucet(1120, 470, 1.25, true, t);
    if (st === 'LATHER_DONE') drawStreamHint(1120, 470, t);
  } else if (sc.icon === 'soap') {
    drawSoapPump(1100, 560, 1.2, t, true);
  } else if (sc.icon === 'stars') {
    if (frameCount % 20 === 0) burst(1100 + random(-120, 120), 480 + random(-80, 80), random(['#FFD54F', '#FF8FB1', '#4FC3F7', '#81C784']), 5, 'star');
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(64);
    fillHex('#FFB300');
    text(`${blasted} germs blasted!`, 1100, 460 + Math.sin(t * 3) * 8);
    textSize(30);
    fillHex(INK, 200);
    text(`Best today: ${loadBest()}`, 1100, 540);
  }

  if (st === 'IDLE' || st === 'DONE') drawWashCount(VW / 2, 790);
}

function drawStreamHint(x, y, t) {
  // dotted "water goes here" hint under the spout
  noStroke();
  for (let i = 0; i < 5; i++) {
    fillHex(WATER, 90 + 80 * Math.sin(t * 5 - i));
    ellipse(x, y + 40 + i * 40, 16, 22);
  }
}

// ---------- wetting ----------
function drawWet(t) {
  const st = machine.state;
  const ms = machine.timeIn();
  const wet = Math.min(1, ms / CONFIG.MIN_WET_MS);
  const enough = wet >= 1 || st === 'LONG_WET';

  if (enough && st === 'WETTING' && !cue.wet) {
    cue.wet = true;
    Sound.chime();
    Sound.say('Nice! Now turn off the water.');
  }

  if (st === 'LONG_WET') drawBanner('Hands are wet!', 'Turn off the water to save it for later.', true);
  else if (enough) drawBanner('Nice and wet!', 'Now turn off the water.', false);
  else drawBanner('Get your hands wet!', 'Put both hands under the water.', false);

  drawUnderFaucet(t, wet, 0);
  drawDropMeter(1300, 520, wet, t);
}

// ---------- rinsing ----------
function drawRinse(t) {
  const st = machine.state;
  const ms = machine.timeIn();
  const foam = Math.max(0, 1 - ms / 4000);

  if (foam === 0 && st === 'RINSING' && !cue.rinsed) {
    cue.rinsed = true;
    Sound.chime();
    Sound.say('All rinsed! Turn off the water.');
  }
  if (foam > 0 && frameCount % 6 === 0) burst(800 + random(-140, 140), 640, '#FFFFFF', 1, 'bubble');

  if (st === 'LONG_RINSE') drawBanner('Squeaky clean!', 'Turn off the water to save it.', true);
  else if (foam > 0) drawBanner('Rinse off the bubbles!', 'Wash all the soap away.', false);
  else drawBanner('All rinsed!', 'Now turn off the water.', false);

  drawUnderFaucet(t, 1, foam);
}

function drawUnderFaucet(t, wet, foam) {
  const sx = 800, sy = 330;
  drawStream(sx, sy, 560, t);
  drawFaucet(sx, sy, 1, false, t);
  drawHandsUnderWater(sx, 820, 1.2, t, wet);
  if (foam > 0) drawFoam(sx, 680, foam, t);
}

// A big water drop that fills up while hands get wet.
function drawDropMeter(x, y, wet, t) {
  push();
  translate(x, y);
  const r = 90;
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TWO_PI;
    const sn = Math.sin(a);
    const yy = sn > 0 ? sn * r : sn * r * 1.7;                                   // pointy top
    const xx = Math.cos(a) * r * (sn > 0 ? 1 : 1 - 0.75 * Math.pow(-sn, 1.5));
    pts.push([xx, yy]);
  }
  const poly = ps => { beginShape(); for (const [x1, y1] of ps) vertex(x1, y1); endShape(CLOSE); };
  fill(255);
  strokeHex('#9AD7F5');
  strokeWeight(6);
  poly(pts);
  // water level: keep only the part of the drop below the waterline
  const level = r - wet * (r * 2.7) + Math.sin(t * 4) * 3;
  const below = [];
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % pts.length];
    const in1 = p1[1] >= level, in2 = p2[1] >= level;
    if (in1) below.push(p1);
    if (in1 !== in2) {
      const k = (level - p1[1]) / (p2[1] - p1[1]);
      below.push([p1[0] + k * (p2[0] - p1[0]), level]);
    }
  }
  if (below.length > 2) { noStroke(); fillHex(WATER); poly(below); }
  if (wet >= 1) {
    strokeHex('#FFFFFF');
    strokeWeight(14);
    noFill();
    line(-35, 5, -8, 35);
    line(-8, 35, 42, -25);
  }
  pop();
}

// ---------- lathering = the battle (20 second scrub) ----------
function drawLather(t, paused) {
  const L = machine.lather;
  const stepMs = CONFIG.LATHER_MS / STEPS.length;
  const idx = Math.min(STEPS.length - 1, Math.floor(L / stepMs));
  const tStep = (L - idx * stepMs) / 1000;
  const pStep = (L - idx * stepMs) / stepMs;
  const step = STEPS[idx];
  const bossStep = idx === STEPS.length - 1;
  const dt = paused ? 0 : Math.min(deltaTime, 100) / 1000;

  if (!paused && idx !== lastStep) {
    Sound.chime();
    Sound.say(bossStep ? 'King Grime is here! ' + step.say : step.say);
    if (bossStep && !boss) boss = new Boss(HAND_C);
    lastStep = idx;
  }
  const secsLeft = Math.ceil((CONFIG.LATHER_MS - L) / 1000);
  if (!paused && secsLeft !== lastSec && secsLeft <= 3) Sound.tick();
  lastSec = secsLeft;

  // --- game update (frozen while paused) ---
  if (dt > 0) {
    spawnClock += dt;
    if (!bossStep && spawnClock >= SPAWN_EVERY) { spawnClock = 0; spawnZombie(HAND_C); }
    for (const z of zombies) z.update(dt);
    if (boss) boss.update(dt, pStep);
    fireClock += dt;
    if (fireClock >= FIRE_EVERY) {
      fireClock = 0;
      const live = zombies.filter(z => !z.dead && insideArena(z) && dist2(z, HAND_C) < FIRE_RANGE ** 2);
      live.sort((a, b) => dist2(a, HAND_C) - dist2(b, HAND_C));
      if (live.length) fireAt(HAND_C, live[0]);
      if (live.length > 1) fireAt(HAND_C, live[1]);
      if (boss && live.length < 2) fireAt(HAND_C, boss);
    }
    updateShots(dt);
    zombies = zombies.filter(z => !z.dead);
  }

  drawBanner(step.title, step.tip, false);

  // arena
  fill(255, 255, 255, 150);
  strokeHex('#D6EEFA');
  strokeWeight(4);
  rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 40);

  // soap shield around the hands: gets stronger the longer you scrub
  const power = L / CONFIG.LATHER_MS;
  noStroke();
  fillHex('#BFE9FB', 50 + 50 * power);
  circle(HAND_C.x, HAND_C.y + 20, SHIELD_R * 2 + 10 * Math.sin(t * 3));
  noFill();
  strokeHex(WATER, 90 + 120 * power);
  strokeWeight(5);
  circle(HAND_C.x, HAND_C.y + 20, SHIELD_R * 2 + 10 * Math.sin(t * 3));

  const animT = L / 1000;
  for (const z of zombies) z.draw(animT, paused);
  if (boss) boss.draw(animT, paused);

  drawScrubStep(step.anim, HAND_C.x, HAND_C.y, 1.15, tStep, pStep);
  drawFoam(HAND_C.x, HAND_C.y + 20, Math.min(0.35, 0.1 + L / 12000), animT);
  if (pStep > 0.5 && ['backs', 'thumbs', 'tips'].includes(step.anim)) drawSwitchTag(HAND_C.x, ARENA.y + 40);
  drawShots();

  // HUD
  push();
  translate(1420, 330);
  scale(0.62);
  drawTimerRing(0, 0, power, secsLeft, paused);
  pop();
  drawStepDots(HAND_C.x, ARENA.y + ARENA.h - 80, idx, t);

  noStroke();
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(34);
  fillHex(INK);
  text(`Blasted: ${blasted}`, ARENA.x + 40, ARENA.y + 50);
  textStyle(NORMAL);
  textSize(24);
  fillHex(INK, 170);
  text(bossStep ? 'Boss wave!' : `Wave ${idx + 1}`, ARENA.x + 40, ARENA.y + 90);

  if (paused) drawPauseOverlay(t);
}

function insideArena(z) {
  return z.x > ARENA.x && z.x < ARENA.x + ARENA.w && z.y > ARENA.y && z.y < ARENA.y + ARENA.h;
}
function dist2(a, b) { return (a.x - b.x) ** 2 + (a.y - b.y) ** 2; }

function drawSwitchTag(x, y) {
  noStroke();
  fillHex('#FFC93C');
  rect(x - 90, y - 24, 180, 48, 24);
  fillHex(INK);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(28);
  text('Switch!', x, y);
}

function drawTimerRing(x, y, p, secs, paused) {
  const r = 150;
  noFill();
  strokeWeight(28);
  strokeHex('#DDEFFC');
  circle(x, y, r * 2);
  const c = lerpColor(color(WATER), color('#66BB6A'), p);
  stroke(c);
  strokeCap(ROUND);
  if (p > 0.001) arc(x, y, r * 2, r * 2, -HALF_PI, -HALF_PI + TWO_PI * p);
  noStroke();
  fill(255);
  circle(x, y, r * 2 - 40);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  fillHex(INK);
  textSize(130);
  text(secs, x, y - 12);
  textStyle(NORMAL);
  textSize(28);
  text(paused ? 'paused' : 'seconds', x, y + 72);
}

function drawStepDots(cx, y, idx, t) {
  for (let i = 0; i < STEPS.length; i++) {
    const x = cx + (i - 2.5) * 82;
    if (i < idx) {
      noStroke();
      fillHex('#66BB6A');
      circle(x, y, 50);
      strokeHex('#FFFFFF');
      strokeWeight(6);
      line(x - 11, y + 1, x - 3, y + 10);
      line(x - 3, y + 10, x + 12, y - 9);
    } else if (i === idx) {
      noStroke();
      fillHex(WATER);
      circle(x, y, 62 + 5 * Math.sin(t * 5));
      fill(255);
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      textSize(30);
      text(i + 1, x, y + 1);
    } else {
      fill(255);
      strokeHex('#BFE6FA');
      strokeWeight(4);
      circle(x, y, 50);
      noStroke();
      fillHex(INK, 140);
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      textSize(24);
      text(i + 1, x, y + 1);
    }
  }
  noStroke();
  fillHex(INK, 190);
  textStyle(NORMAL);
  textSize(26);
  text(`Step ${idx + 1} of ${STEPS.length}`, cx, y + 62);
}

function drawPauseOverlay(t) {
  noStroke();
  fill(35, 57, 91, 110);
  rect(0, 0, VW, VH);
  fillHex('#FFE7C2');
  strokeHex('#F5A04A');
  strokeWeight(5);
  rect(VW / 2 - 430, 300, 860, 300, 40);
  drawSudsy(VW / 2 - 270, 470, 0.85, 'oops', t);
  noStroke();
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  fillHex('#B8560B');
  textSize(52);
  text('Timer paused!', VW / 2 - 130, 400);
  textStyle(NORMAL);
  fillHex(INK);
  textSize(30);
  textLeading(42);
  text('Zombies are frozen!\nTurn off the water and\nkeep scrubbing to blast them.', VW / 2 - 130, 500);
}

// ---------- habit counter (stored in the browser) ----------
function todayKey() { return 'blaster-washes-' + new Date().toISOString().slice(0, 10); }
function loadWashes() { return Number(localStorage.getItem(todayKey()) || 0); }
function bumpWashes() { const n = loadWashes() + 1; localStorage.setItem(todayKey(), n); return n; }

function loadBest() { return Number(localStorage.getItem(todayKey() + '-best') || 0); }
function bumpBlasted(n) { if (n > loadBest()) localStorage.setItem(todayKey() + '-best', n); }

// ---------- debug ----------
function drawDebug() {
  noStroke();
  fill(0, 0, 0, 170);
  rect(10, VH - 90, 620, 80, 12);
  fill(255);
  textAlign(LEFT, TOP);
  textStyle(NORMAL);
  textSize(20);
  text(`state: ${machine.state}   W:${machine.water ? 1 : 0}  P:${machine.soap ? 1 : 0}\n` +
       `in state: ${(machine.timeIn() / 1000).toFixed(1)}s   lather: ${(machine.lather / 1000).toFixed(1)}s   ` +
       `${Sound.muted ? 'MUTED' : ''}`, 24, VH - 80);
}

function drawKeyHints() {
  const w = machine.water;
  noStroke();
  fill(35, 57, 91, 200);
  rect(VW - 620, VH - 56, 600, 42, 21);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(20);
  fill(255);
  text(`HOLD Space = water ${w ? '(ON)' : '(off)'}    |    tap \u2191 = soap    |    M = mute`, VW - 320, VH - 35);
}
