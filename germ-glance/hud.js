// Scenery + HUD: sky world (smog -> clear sky, hills, rainbow), Drizzle the rain cloud (water supply,
// with funnel + pipe to the faucet), sun timer, counter + sink, end card.

// ---------- layout ----------
const TIMER  = { x: 1380, y: 215, r: 82 };   // the sun
const CLOUD  = { x: 255, y: 140 };
const FUNNEL = { x: 255, y: 305 };

// ---------- sky ----------
const FAR_CLOUDS = [];
for (let i = 0; i < 6; i++) FAR_CLOUDS.push({ x: Math.random() * 1600, y: 60 + Math.random() * 380, s: 0.6 + Math.random() * 0.8, v: 0.15 + Math.random() * 0.25 });
let rainbowA = 0;

function skyColors() {
  return [mixHex('#7E776B', '#5DB8F0', clean), mixHex('#B3A88F', '#DDF3FF', clean)];
}

function drawScenery(t, st) {
  // rainbow when the job is done
  const wantRainbow = ['LATHER_DONE', 'RINSING', 'LONG_RINSE', 'DONE'].includes(st);
  rainbowA += ((wantRainbow ? 1 : 0) - rainbowA) * 0.03;
  if (rainbowA > 0.01) {
    noFill();
    strokeCap(SQUARE);
    const cols = ['#FF6B6B', '#FFA94D', '#FFD43B', '#69DB7C', '#4DABF7', '#9775FA'];
    cols.forEach((c, i) => {
      strokeHex(c, 150 * rainbowA);
      strokeWeight(26);
      arc(800, 760, 1300 - i * 52, 1300 - i * 52, PI, TWO_PI);
    });
    strokeCap(ROUND);
  }

  // far-away clouds drifting (whiter as the sky clears)
  noStroke();
  for (const c of FAR_CLOUDS) {
    c.x += c.v;
    if (c.x > 1750) c.x = -150;
    fill(255, 255, 255, 60 + 130 * clean);
    ellipse(c.x, c.y, 160 * c.s, 50 * c.s);
    ellipse(c.x - 40 * c.s, c.y - 15 * c.s, 80 * c.s, 60 * c.s);
    ellipse(c.x + 30 * c.s, c.y - 20 * c.s, 100 * c.s, 70 * c.s);
  }

  // rolling hills
  const hill = (base, amp, freq, ph, col) => {
    fill(col);
    noStroke();
    beginShape();
    vertex(0, VH);
    for (let x = 0; x <= VW; x += 20) vertex(x, base + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.3 + ph) * amp * 0.3);
    vertex(VW, VH);
    endShape(CLOSE);
  };
  hill(690, 45, 0.004, 1.0, mixHex('#8C8A70', '#9EDB8E', clean));
  hill(750, 35, 0.006, 3.0, mixHex('#737257', '#6CC46F', clean));
}

// drifting smog bands + specks; fade away as you scrub
function drawSmog(t) {
  const a = 1 - clean;
  if (a < 0.02) return;
  noStroke();
  for (let b = 0; b < 4; b++) {
    const yc = 170 + b * 160;
    fill(105, 95, 75, 70 * a);
    beginShape();
    for (let x = -20; x <= VW + 20; x += 40) vertex(x, yc - 50 + Math.sin(x * 0.006 + t * 0.4 + b * 2) * 30);
    for (let x = VW + 20; x >= -20; x -= 40) vertex(x, yc + 50 + Math.sin(x * 0.005 + t * 0.3 + b) * 30);
    endShape(CLOSE);
  }
  for (const s of GRIME) {
    s.y -= 0.15; if (s.y < -10) s.y = VH + 10;
    fill(90, 85, 50, 130 * a);
    circle(s.x + Math.sin(t + s.ph) * 8, s.y, s.r);
  }
}

// ---------- counter + sink ----------
function drawSink() {
  noStroke();
  fillHex('#BFE3E6');
  rect(0, 828, VW, 72);
  strokeHex('#A3D2D6');
  strokeWeight(3);
  for (let x = 0; x < VW; x += 80) line(x, 828, x, VH);
  line(0, 864, VW, 864);
  noStroke();
  fillHex('#E6F5F6');
  rect(0, 820, VW, 14, 6);
  // basin
  fill(0, 0, 0, 22);
  ellipse(800, 848, 760, 96);
  fillHex('#FFFFFF');
  strokeHex('#CFDDE6');
  strokeWeight(5);
  ellipse(800, 838, 740, 96);
  noStroke();
  fillHex('#E3EEF4');
  ellipse(800, 845, 620, 62);
  fillHex('#AFC2CF');
  circle(800, 850, 16);
}

// ---------- Drizzle the rain cloud: the faucet's water supply ----------
const cloud = { level: 1 };
let rain = [];
const PUFFS = [[-100, 22, 66], [100, 24, 62], [-48, -28, 82], [44, -36, 78], [0, 28, 96], [-132, 44, 44], [134, 46, 42]];

function waterLeft() { return Math.max(0, 1 - waterMs / CONFIG.WATER_TANK_MS); }

function drawPipe(t) {
  const ctx = drawingContext;
  const pts = [[FUNNEL.x, FUNNEL.y + 30], [FUNNEL.x, FUNNEL.y + 50], [480, FUNNEL.y + 50], [480, SPOUT.y - 58], [SPOUT.x - 215, SPOUT.y - 58]];
  const path = () => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path(); ctx.strokeStyle = '#7E8E9C'; ctx.lineWidth = 30; ctx.stroke();
  path(); ctx.strokeStyle = '#C9D4DD'; ctx.lineWidth = 22; ctx.stroke();
  if (machine.water && cloud.level > 0.01) {
    path();
    ctx.setLineDash([18, 22]);
    ctx.lineDashOffset = -t * 160;
    ctx.strokeStyle = WATER;
    ctx.lineWidth = 11;
    ctx.stroke();
  }
  ctx.restore();

  strokeHex('#7E8E9C');
  strokeWeight(4);
  fillHex('#C9D4DD');
  quad(FUNNEL.x - 62, FUNNEL.y - 22, FUNNEL.x + 62, FUNNEL.y - 22, FUNNEL.x + 15, FUNNEL.y + 32, FUNNEL.x - 15, FUNNEL.y + 32);
  noStroke();
  fill(255, 255, 255, 150);
  rect(FUNNEL.x - 50, FUNNEL.y - 15, 80, 6, 3);
}

function drawCloud(t) {
  const target = waterLeft();
  cloud.level += (target - cloud.level) * (target < cloud.level ? 0.25 : 0.012);  // shrinks fast, regrows slowly
  const lvl = cloud.level;
  const raining = machine.water && lvl > 0.01;
  const mood = lvl < 0.3 ? 'sad' : raining ? 'worried' : 'happy';
  const s = 0.42 + 0.72 * lvl;                          // size follows water left

  // body motion
  let sx = 1, sy = 1, dy = Math.sin(t * 1.6) * 6, dx = 0;
  if (mood === 'happy') {
    const hop = Math.pow(Math.max(0, Math.sin(t * 1.4)), 10);
    dy -= hop * 22;
    sx = 1 + 0.035 * Math.sin(t * 2.2) - hop * 0.05;
    sy = 1 - 0.035 * Math.sin(t * 2.2) + hop * 0.06;
  } else if (mood === 'worried') {                      // being squeezed like a sponge
    sx = 1.07 + 0.02 * Math.sin(t * 22);
    sy = 0.88 + 0.03 * Math.sin(t * 22);
    dx = Math.sin(t * 35) * 2.5;
  } else {                                              // droopy
    dy += 14;
    sy = 0.92;
  }

  // rain into the funnel
  if (raining) {
    for (let k = 0; k < 2; k++) rain.push({ x: CLOUD.x + random(-90, 90) * s, y: CLOUD.y + 55 * s, vy: random(7, 10) });
  }
  noStroke();
  for (const d of rain) {
    d.y += d.vy;
    d.x += (FUNNEL.x - d.x) * 0.05;
    fillHex(WATER, 220);
    ellipse(d.x, d.y, 7, 16);
  }
  rain = rain.filter(d => d.y < FUNNEL.y - 10);

  push();
  translate(CLOUD.x + dx, CLOUD.y + dy);
  scale(s * sx, s * sy);

  const body = mixHex('#AEB9C2', '#FFFFFF', Math.min(1, lvl * 1.5));
  const shade = mixHex('#9AA6B0', '#DCEEFA', Math.min(1, lvl * 1.5));
  const wob = i => 1 + 0.045 * Math.sin(t * 2.4 + i * 1.3);

  // soft shadow on the sky
  noStroke();
  fill(0, 0, 0, 16);
  ellipse(0, 86, 280, 30);
  // outline pass, then fill pass, then bottom shading
  strokeHex('#9CC3DA');
  strokeWeight(6);
  fill(body);
  PUFFS.forEach(([x, y, r], i) => circle(x, y, r * 1.5 * wob(i)));
  noStroke();
  fill(body);
  PUFFS.forEach(([x, y, r], i) => circle(x, y, r * 1.5 * wob(i) - 7));
  fill(shade);
  ellipse(0, 62, 300, 46);
  fill(255, 255, 255, 170);
  ellipse(-50, -64, 64, 20);
  ellipse(40, -74, 40, 13);

  // eyes follow the water stream when raining, the hands otherwise
  const look = raining ? { x: SPOUT.x, y: SPOUT.y + 200 } : { x: 800, y: 700 };
  const lx = look.x - CLOUD.x, ly = look.y - CLOUD.y, ll = Math.hypot(lx, ly);
  const px = (lx / ll) * 5, py = (ly / ll) * 5;
  const blink = mood === 'happy' && t % 4.2 < 0.13;
  for (const ex of [-30, 30]) {
    if (blink) { fillHex(INK); rect(ex - 12, 2, 24, 5, 3); continue; }
    fill(255);
    ellipse(ex, 4, 30, mood === 'worried' ? 34 : 30);
    fillHex(INK);
    circle(ex + px, 6 + py, mood === 'worried' ? 12 : 16);
    fill(255);
    circle(ex + px + 3, 2 + py, 5);
  }
  // cheeks
  noStroke();
  fill(255, 130, 165, mood === 'sad' ? 60 : 130);
  ellipse(-56, 28, 24, 13);
  ellipse(56, 28, 24, 13);
  // brows + mouth
  strokeHex(INK);
  strokeWeight(4);
  noFill();
  if (mood === 'happy') {
    arc(0, 26, 38, 28, 0.1, PI - 0.1);
  } else if (mood === 'worried') {
    line(-44, -16, -20, -24); line(44, -16, 20, -24);
    fillHex('#B23A5E');
    noStroke();
    ellipse(0, 34, 16, 20);
    fillHex('#9AD7F5');
    ellipse(70, -30 + (t * 40) % 16, 10, 15);    // sweat
  } else {
    line(-44, -22, -20, -14); line(44, -22, 20, -14);
    arc(0, 42, 34, 20, PI + 0.2, TWO_PI - 0.2);
    noStroke();
    fillHex(WATER);
    ellipse(-32, 26 + (t * 45) % 30, 9, 14);     // tears
    ellipse(32, 26 + (t * 45 + 15) % 30, 9, 14);
  }
  pop();

  if (mood === 'happy' && lvl > 0.9 && frameCount % 45 === 0) {
    burst(CLOUD.x + random(-120, 120), CLOUD.y + random(-70, 30), '#FFE082', 1, 'star');
  }
}

// ---------- sun timer: one ray lights up per second ----------
function drawSunTimer(st, t) {
  const T = TIMER;
  const lathering = st === 'LATHERING' || st === 'SHORT_LATHER';
  const paused = st === 'SHORT_LATHER';
  const done = ['LATHER_DONE', 'RINSING', 'LONG_RINSE', 'DONE'].includes(st);
  const p = lathering ? machine.lather / CONFIG.LATHER_MS : done ? 1 : 0;
  const secs = lathering ? Math.ceil((CONFIG.LATHER_MS - machine.lather) / 1000) : CONFIG.LATHER_MS / 1000;
  const lit = done ? 20 : Math.floor(p * 20);
  const bright = done ? 1 : lathering ? 0.35 + 0.65 * p : 0.2;

  push();
  translate(T.x, T.y);
  const pulse = st === 'LATHERING' && secs <= 5 ? 1 + 0.05 * Math.sin(t * 12) : 1;
  scale(pulse);

  // glow
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(0, 0, T.r * 0.8, 0, 0, T.r * 2.6);
  g.addColorStop(0, `rgba(255,214,80,${0.55 * bright})`);
  g.addColorStop(1, 'rgba(255,214,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, T.r * 2.6, 0, Math.PI * 2); ctx.fill();

  // rays
  const spin = (lathering && !paused) || done ? t * 0.25 : 0;
  noStroke();
  for (let i = 0; i < 20; i++) {
    const on = i < lit;
    push();
    rotate(-HALF_PI + (i / 20) * TWO_PI + spin);
    if (on) fillHex(paused ? (Math.sin(t * 8) > 0 ? '#F4511E' : '#FFB199') : '#FFC93C');
    else fillHex('#C9C6BC', 200);
    const len = on ? 40 + 6 * Math.sin(t * 6 + i) : 26;
    rect(T.r + 10, -8, len, 16, 8);
    pop();
  }

  // sun body
  strokeWeight(7);
  stroke(mixHex('#B8B2A2', '#FFB300', bright));
  fill(mixHex('#DCD7C8', '#FFD54F', bright));
  circle(0, 0, T.r * 2);
  noStroke();
  fill(255, 255, 255, 90);
  ellipse(-26, -36, 50, 20);

  if (done) {
    // happy sun face
    strokeHex(INK);
    strokeWeight(6);
    noFill();
    arc(-26, -6, 26, 22, PI + 0.3, TWO_PI - 0.3);
    arc(26, -6, 26, 22, PI + 0.3, TWO_PI - 0.3);
    noStroke();
    fillHex('#B23A5E');
    arc(0, 18, 64, 50, 0.05, PI - 0.05, CHORD);
    fill(255, 130, 120, 140);
    ellipse(-48, 16, 24, 14);
    ellipse(48, 16, 24, 14);
  } else if (paused) {
    fillHex('#F4511E', Math.sin(t * 8) > 0 ? 255 : 130);
    rect(-24, -32, 16, 64, 5);
    rect(8, -32, 16, 64, 5);
  } else {
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(84);
    fillHex(INK, lathering ? 255 : 120);
    text(secs, 0, -2);
  }
  pop();
}

// ---------- end card ----------
function drawDoneCard(t) {
  noStroke();
  fill(0, 0, 0, 25);
  rect(450, 292, 700, 320, 48);
  fill(255, 255, 255, 240);
  rect(450, 280, 700, 320, 48);
  fillHex('#FFC93C');
  rect(700, 258, 200, 44, 22);
  for (let i = 0; i < 3; i++) { fill(255); starShape(750 + i * 50, 280, 12); }
  drawSudsy(610, 450, 0.95, 'cheer', t);
  const z = new Zombie(810, 390, { x: 900, y: 390 }, 34, 0, '#9CCC65');
  z.draw(t, true);
  noStroke();
  fillHex(INK);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(58);
  text(`× ${lastBlasted}`, 865, 390);
  for (let i = 0; i < 3; i++) {
    push();
    translate(830 + i * 90, 525);
    const earned = i < lastDrops;
    scale(earned ? 1 + 0.08 * Math.sin(t * 5 + i) : 1);
    if (earned) { noStroke(); fillHex(WATER); } else { fill(240); strokeHex('#C9D8E3'); strokeWeight(4); }
    poly(dropPoints(30));
    pop();
  }
}
