// Germ Blaster: glance version.
// No written instructions. The thing to touch next glows, the screen gets cleaner as you scrub,
// and a 20-second song builds while you scrub, so you can follow it without looking closely.

const VW = 1600, VH = 900;
const ARENA = { x: 0, y: 0, w: VW, h: VH };   // zombies come from every edge of the screen
const HAND_C = { x: 800, y: 760 };            // the scrubbing hands = the bubble blaster
const SHIELD_R = 200;
const SPAWN_EVERY = 0.45, FIRE_EVERY = 0.25, FIRE_RANGE = 560;
const SPOUT = { x: 800, y: 215 };
const SOAP = { x: 1390, y: 760 };
const TANK = { x: 1470, y: 190 };

let machine;
let viewScale = 1;
let clean = 0;             // 0 = grimy screen, 1 = sparkling
let waterMs = 0;           // water used this wash
let dripClock = 0;
let lastBlasted = 0, lastDrops = 0;
let flash = { what: null, until: 0 };
let cue = {};
let debug = false;
const GRIME = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("'Trebuchet MS', 'Nunito', 'Verdana', 'DejaVu Sans', sans-serif");
  machine = new WashMachine(CONFIG, onEnter);
  currentTone = random(SKIN_TONES);
  for (let i = 0; i < 28; i++) GRIME.push({ x: random(VW), y: random(VH), r: random(40, 140), ph: random(6) });
  spawnWanderers(9, false);
  setupKeys();
  jumpFromUrl();
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---------- input ----------
function setupKeys() {
  window.addEventListener('keydown', e => {
    Sound.unlock();
    if (CONFIG.WATER_KEYS.includes(e.key) || CONFIG.SOAP_KEYS.includes(e.key)) e.preventDefault();
    if (e.repeat) return;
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
  machine.state = 'READY_SOAP';
  machine.go(q.get('state'));
  machine.enteredAt = performance.now() - Number(q.get('t') || 0);
  if (q.get('debug')) debug = true;
}

// ---------- zombies wandering around when nobody is washing ----------
function wanderTarget() { return { x: random(150, VW - 150), y: random(140, 560) }; }

function spawnWanderers(n, fromEdge) {
  for (let i = 0; i < n; i++) {
    const x = fromEdge ? random([-60, VW + 60]) : random(120, VW - 120);
    const y = random(140, 560);
    const z = new Zombie(x, y, wanderTarget(), random(38, 52), random(25, 45), random(ZOMBIE_COLORS));
    z.wander = true;
    zombies.push(z);
  }
}

// ---------- state changes ----------
function onEnter(state, prev) {
  cue = {};
  flash = { what: null, until: 0 };

  if (state === 'WETTING' && ['IDLE', 'DONE', 'NO_WATER'].includes(prev)) {
    if (prev !== 'NO_WATER') waterMs = 0;
    currentTone = random(SKIN_TONES);
  }
  if (state === 'IDLE') waterMs = 0;

  // mistakes: bonk + the wrong thing flashes red, the right thing keeps glowing
  if (state === 'NO_WATER')  { Music.bonk(); flash = { what: 'soap',   until: millis() + 800 }; }
  if (state === 'NO_SOAP')   { Music.bonk(); flash = { what: 'faucet', until: millis() + 800 }; }
  if (state === 'SHORT_WET') { Music.bonk(); flash = { what: 'ring',   until: millis() + 800 }; }

  if (state === 'SHORT_LATHER') Music.scratch();   // music cuts out = "something's wrong"

  if (state === 'LATHERING' && prev !== 'SHORT_LATHER') {
    blasted = 0; shots = []; boss = null; spawnClock = 0; fireClock = 0;
    Music.reset();
    Sound.chime();
    for (const z of zombies) { z.wander = false; z.target = HAND_C; z.speed = random(70, 110); }
  }

  if (state === 'LATHER_DONE') {
    zombies.forEach(killZombie);
    zombies = [];
    if (boss) { burst(boss.x, boss.y, boss.col, 30, 'dot'); burst(boss.x, boss.y, '#FFC93C', 10, 'star'); blasted++; boss = null; }
    shots = [];
    lastBlasted = blasted;
    Music.finish();
  }

  if (state === 'DONE') {
    lastDrops = CONFIG.DROP_THRESHOLDS_MS.filter(ms => waterMs <= ms).length;
    Sound.yay();
    for (let i = 0; i < 5; i++) burst(800 + random(-200, 200), 380, random(['#FFD54F', '#FF8FB1', '#4FC3F7', '#81C784']), 8, 'star');
  }

  if (state === 'IDLE' && prev === 'DONE') spawnWanderers(9, true);   // the germs always come back...
}

// ---------- main loop ----------
function draw() {
  const dtMs = Math.min(deltaTime, 100);
  machine.update(dtMs);
  const t = millis() / 1000;
  const st = machine.state;
  const lathering = st === 'LATHERING' || st === 'SHORT_LATHER';

  if (machine.water) {
    waterMs += dtMs;
    // drip sound while water runs: faster when water is being wasted
    const wasting = ['LONG_WET', 'LONG_RINSE', 'NO_SOAP', 'SHORT_LATHER'].includes(st);
    dripClock += dtMs;
    if (dripClock >= (wasting ? 450 : 1000)) { dripClock = 0; Music.drip(); }
  }

  let cleanTarget = 0;
  if (lathering) cleanTarget = machine.lather / CONFIG.LATHER_MS;
  else if (['LATHER_DONE', 'RINSING', 'LONG_RINSE', 'DONE'].includes(st)) cleanTarget = 1;
  clean += (cleanTarget - clean) * 0.05;

  viewScale = Math.min(width / VW, height / VH);
  drawBackground(t);
  push();
  translate((width - VW * viewScale) / 2, (height - VH * viewScale) / 2);
  scale(viewScale);

  drawGrime(t);
  updateGame(dtMs / 1000, st);

  if (lathering) drawShield(t);
  for (const z of zombies) z.draw(lathering ? machine.lather / 1000 : t, st === 'SHORT_LATHER');
  if (boss) boss.draw(machine.lather / 1000, st === 'SHORT_LATHER');

  if (machine.water) drawStream(SPOUT.x, SPOUT.y, HAND_C.y - 90, t);
  drawHandsFor(st, t);
  if (st === 'WETTING' || st === 'SHORT_WET') drawWetRing(st, t);
  drawShots();
  updateParticles();

  if (st === 'SHORT_LATHER') { noStroke(); fill(60, 70, 80, 120); rect(0, 0, VW, VH); }   // frozen, greyed out
  if (lathering) drawProgressBar();
  if (st === 'LATHER_DONE' && frameCount % 12 === 0) burst(random(VW), random(150, 600), '#FFFFFF', 3, 'star');

  drawFaucetIcon(st, t);
  drawSoapIcon(st, t);
  drawTank(t);
  if (st === 'DONE') drawDone(t);

  if (CONFIG.SHOW_KEY_HINTS) drawKeyHints();
  if (debug) drawDebug();
  pop();
}

// ---------- game update ----------
function updateGame(dt, st) {
  if (st === 'SHORT_LATHER') return;   // everything frozen
  if (st === 'LATHERING') {
    const L = machine.lather;
    const bossAt = CONFIG.LATHER_MS * 5 / 6;
    Music.update(L);
    if (L >= bossAt && !boss) {
      boss = new Boss(HAND_C);
      Sound.tone(110, 0.6, { type: 'sawtooth', vol: 0.05, slide: 60 });   // low growl
    }
    spawnClock += dt;
    if (!boss && spawnClock >= SPAWN_EVERY) { spawnClock = 0; spawnZombie(HAND_C); }
    for (const z of zombies) z.update(dt);
    if (boss) boss.update(dt, (L - bossAt) / (CONFIG.LATHER_MS - bossAt));

    fireClock += dt;
    if (fireClock >= FIRE_EVERY) {
      fireClock = 0;
      const from = { x: HAND_C.x, y: HAND_C.y - 120 };
      const live = zombies.filter(z => !z.dead && dist2(z, HAND_C) < FIRE_RANGE ** 2)
                          .sort((a, b) => dist2(a, HAND_C) - dist2(b, HAND_C));
      if (live[0]) fireAt(from, live[0]);
      if (live[1]) fireAt(from, live[1]);
      if (boss && live.length < 2) fireAt(from, boss);
    }
    updateShots(dt);
    zombies = zombies.filter(z => !z.dead);
    return;
  }
  // not scrubbing: germs just hang around
  zombies = zombies.filter(z => !z.dead);
  for (const z of zombies) {
    if (z.wander && dist2(z, z.target) < (SHIELD_R + z.r + 12) ** 2) z.target = wanderTarget();
    z.update(dt);
  }
}

function dist2(a, b) { return (a.x - b.x) ** 2 + (a.y - b.y) ** 2; }

// ---------- drawing ----------
function mixHex(a, b, k) {
  const A = rgba(a), B = rgba(b);
  return `rgb(${[0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * k)).join(',')})`;
}

function drawBackground(t) {
  const g = drawingContext.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, mixHex('#B5C29A', '#E3F4FF', clean));
  g.addColorStop(1, mixHex('#8E9C74', '#FFF7FB', clean));
  drawingContext.fillStyle = g;
  drawingContext.fillRect(0, 0, width, height);
}

function drawGrime(t) {
  const a = 1 - clean;
  if (a < 0.02) return;
  noStroke();
  for (const b of GRIME) {
    fill(95, 110, 60, 70 * a);
    ellipse(b.x, b.y, b.r * (1 + 0.05 * Math.sin(t + b.ph)), b.r * 0.8);
  }
}

function drawHandsFor(st, t) {
  const by = VH - 20;
  if (st === 'LATHERING' || st === 'SHORT_LATHER') {
    const L = machine.lather / 1000;
    drawScrubStep('palms', HAND_C.x, by - 150, 1.0, L, 0);
    drawFoam(HAND_C.x, HAND_C.y - 20, Math.min(0.5, 0.15 + L / 10), L);
    return;
  }
  let wet = 0, foam = 0;
  if (st === 'WETTING') wet = Math.min(1, machine.timeIn() / CONFIG.MIN_WET_MS);
  else if (['LONG_WET', 'READY_SOAP', 'NO_SOAP', 'LATHER_DONE', 'RINSING', 'LONG_RINSE', 'DONE'].includes(st)) wet = 1;
  if (st === 'LATHER_DONE') foam = 0.5;
  if (st === 'RINSING') foam = 0.5 * Math.max(0, 1 - machine.timeIn() / 4000);
  drawHandsUnderWater(HAND_C.x, by, 1.0, t, wet);
  if (foam > 0) drawFoam(HAND_C.x, HAND_C.y - 20, foam, t);
  // grime spots on the hands before soap
  if (clean < 0.5 && !['LATHER_DONE', 'RINSING', 'LONG_RINSE', 'DONE'].includes(st)) {
    noStroke();
    fill(110, 140, 50, 170 * (1 - clean * 2));
    for (const [dx, dy] of [[-110, -150], [-60, -90], [-140, -60], [70, -170], [120, -100], [50, -60], [-20, -130]]) {
      circle(HAND_C.x + dx, by + dy, 14);
    }
  }
  // rinse done cue
  if (st === 'RINSING' && foam === 0 && !cue.rinsed) { cue.rinsed = true; Sound.chime(); }
}

// ring around the hands fills while they get wet; full ring + ding = wet enough
function drawWetRing(st, t) {
  const p = st === 'WETTING' ? Math.min(1, machine.timeIn() / CONFIG.MIN_WET_MS) : 0;
  if (st === 'WETTING' && p >= 1 && !cue.wet) { cue.wet = true; Sound.chime(); }
  const r = SHIELD_R + 20;
  noFill();
  strokeWeight(18);
  strokeHex('#FFFFFF', 140);
  circle(HAND_C.x, HAND_C.y - 40, r * 2);
  if (st === 'SHORT_WET') {
    strokeHex('#FF8A65', 150 + 100 * Math.sin(t * 10));
    circle(HAND_C.x, HAND_C.y - 40, r * 2);
  } else if (p > 0.01) {
    strokeHex(WATER, p >= 1 ? 160 + 90 * Math.sin(t * 6) : 230);
    strokeCap(ROUND);
    arc(HAND_C.x, HAND_C.y - 40, r * 2, r * 2, -HALF_PI, -HALF_PI + TWO_PI * p);
  }
}

function drawShield(t) {
  const power = machine.lather / CONFIG.LATHER_MS;
  noStroke();
  fillHex('#BFE9FB', 40 + 60 * power);
  circle(HAND_C.x, HAND_C.y - 40, SHIELD_R * 2 + 10 * Math.sin(t * 3));
  noFill();
  strokeHex(WATER, 80 + 140 * power);
  strokeWeight(6);
  circle(HAND_C.x, HAND_C.y - 40, SHIELD_R * 2 + 10 * Math.sin(t * 3));
}

// Full-width bar along the bottom: easy to catch from the corner of your eye.
function drawProgressBar() {
  const p = machine.lather / CONFIG.LATHER_MS;
  noStroke();
  fill(255, 255, 255, 150);
  rect(0, VH - 26, VW, 26);
  fill(lerpColor(color(WATER), color('#66BB6A'), p));
  rect(0, VH - 26, VW * p, 26);
}

function wantsFaucet(st) {
  // returns 'on' (blue glow: touch it), 'off' (red glow: turn it off!) or null
  if (['IDLE', 'NO_WATER', 'SHORT_WET', 'LATHER_DONE'].includes(st)) return 'on';
  if (['LONG_WET', 'LONG_RINSE', 'NO_SOAP', 'SHORT_LATHER'].includes(st)) return 'off';
  if (st === 'WETTING' && cue.wet) return 'on';
  if (st === 'RINSING' && cue.rinsed) return 'on';
  return null;
}

function drawFaucetIcon(st, t) {
  const want = wantsFaucet(st);
  const red = want === 'off' || (flash.what === 'faucet' && millis() < flash.until);
  drawFaucet(SPOUT.x, SPOUT.y, 1.0, want === 'on' && !red, t);
  if (red) {
    noFill();
    strokeHex('#F4511E', 150 + 100 * Math.sin(t * 10));
    strokeWeight(7);
    circle(SPOUT.x - 120, SPOUT.y - 100, 100 + 8 * Math.sin(t * 10));
  }
}

function drawSoapIcon(st, t) {
  const want = st === 'READY_SOAP';
  const red = flash.what === 'soap' && millis() < flash.until;
  if (red) {
    noStroke();
    fillHex('#F4511E', 90);
    circle(SOAP.x, SOAP.y - 40, 260);
  }
  push();
  if (!want) drawingContext.globalAlpha = 0.55;
  drawSoapPump(SOAP.x, SOAP.y, want ? 0.95 : 0.8, want ? t : 0, want);
  pop();
}

// Water tank: drains while the faucet runs.
function drawTank(t) {
  const level = Math.max(0, 1 - waterMs / CONFIG.WATER_TANK_MS);
  const r = 62;
  push();
  translate(TANK.x, TANK.y);
  const pts = dropPoints(r);
  fill(255, 255, 255, 220);
  strokeHex('#9AD7F5');
  strokeWeight(5);
  poly(pts);
  const top = r - level * r * 2.7 + (machine.water ? Math.sin(t * 8) * 3 : 0);
  const below = clipBelow(pts, top);
  if (below.length > 2) {
    noStroke();
    fillHex(level < 0.3 ? '#FF8A65' : WATER);
    poly(below);
  }
  pop();
}

function dropPoints(r) {
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TWO_PI, sn = Math.sin(a);
    pts.push([Math.cos(a) * r * (sn > 0 ? 1 : 1 - 0.75 * Math.pow(-sn, 1.5)), sn > 0 ? sn * r : sn * r * 1.7]);
  }
  return pts;
}
function poly(ps) { beginShape(); for (const [x, y] of ps) vertex(x, y); endShape(CLOSE); }
function clipBelow(pts, level) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % pts.length];
    const in1 = p1[1] >= level, in2 = p2[1] >= level;
    if (in1) out.push(p1);
    if (in1 !== in2) { const k = (level - p1[1]) / (p2[1] - p1[1]); out.push([p1[0] + k * (p2[0] - p1[0]), level]); }
  }
  return out;
}

// End screen: numbers + pictures only.
function drawDone(t) {
  drawSudsy(800, 380, 1.3, 'cheer', t);
  // germs blasted
  const z = new Zombie(620, 600, { x: 700, y: 600 }, 40, 0, '#9CCC65');
  z.draw(t, true);
  noStroke();
  fillHex(INK);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(64);
  text(`× ${lastBlasted}`, 680, 600);
  // water drops earned
  for (let i = 0; i < 3; i++) {
    push();
    translate(950 + i * 90, 610);
    const pts = dropPoints(30);
    if (i < lastDrops) { noStroke(); fillHex(WATER); }
    else { fill(255, 255, 255, 120); strokeHex('#9AD7F5'); strokeWeight(4); }
    poly(pts);
    pop();
  }
}

function drawKeyHints() {
  noStroke();
  fill(35, 57, 91, 200);
  rect(20, VH - 76, 560, 42, 21);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(20);
  fill(255);
  text(`HOLD Space = water ${machine.water ? '(ON)' : '(off)'}   |   tap ↑ = soap   |   M = mute`, 300, VH - 55);
}

function drawDebug() {
  noStroke();
  fill(0, 0, 0, 170);
  rect(10, 10, 640, 80, 12);
  fill(255);
  textAlign(LEFT, TOP);
  textStyle(NORMAL);
  textSize(20);
  text(`state: ${machine.state}   W:${machine.water ? 1 : 0}  P:${machine.soap ? 1 : 0}   zombies: ${zombies.length}\n` +
       `in state: ${(machine.timeIn() / 1000).toFixed(1)}s   lather: ${(machine.lather / 1000).toFixed(1)}s   water used: ${(waterMs / 1000).toFixed(1)}s`, 24, 20);
}
