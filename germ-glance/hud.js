// HUD pieces: rain cloud water supply (+ funnel and pipe to the faucet), countdown timer, sink, grime fog, end card.

const TIMER = { x: 1385, y: 245, r: 118 };

// ---------- rain cloud: the faucet's water comes from Drizzle the cloud ----------
// Running the faucet makes the cloud rain into a funnel -> pipe -> faucet, so it shrinks and gets sad.
const CLOUD = { x: 230, y: 120 };
const FUNNEL = { x: 230, y: 250 };
const cloud = { level: 1 };
let rain = [];

function waterLeft() { return Math.max(0, 1 - waterMs / CONFIG.WATER_TANK_MS); }

function drawPipe(t) {
  const ctx = drawingContext;
  const pts = [[FUNNEL.x, FUNNEL.y + 30], [FUNNEL.x, FUNNEL.y + 60], [470, FUNNEL.y + 60], [470, SPOUT.y - 58], [SPOUT.x - 215, SPOUT.y - 58]];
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

  // funnel that catches the rain
  strokeHex('#7E8E9C');
  strokeWeight(4);
  fillHex('#C9D4DD');
  quad(FUNNEL.x - 55, FUNNEL.y - 20, FUNNEL.x + 55, FUNNEL.y - 20, FUNNEL.x + 14, FUNNEL.y + 32, FUNNEL.x - 14, FUNNEL.y + 32);
  noStroke();
  fill(255, 255, 255, 140);
  rect(FUNNEL.x - 44, FUNNEL.y - 14, 70, 6, 3);
}

function drawCloud(t) {
  const target = waterLeft();
  // shrinks right away, puffs back up slowly between washes
  cloud.level += (target - cloud.level) * (target < cloud.level ? 0.25 : 0.012);
  const lvl = cloud.level;
  const raining = machine.water && lvl > 0.01;
  const s = 0.4 + 0.6 * lvl;
  const shake = raining ? Math.sin(t * 30) * 2 : 0;
  const bob = Math.sin(t * 1.6) * 6;

  // rain falling into the funnel
  if (raining && frameCount % 2 === 0) {
    rain.push({ x: CLOUD.x + random(-60, 60) * s, y: CLOUD.y + 40 * s, vy: random(6, 9) });
  }
  noStroke();
  for (const d of rain) {
    d.y += d.vy;
    d.x += (FUNNEL.x - d.x) * 0.04;     // funnel pulls the drops in
    fillHex(WATER, 220);
    ellipse(d.x, d.y, 8, 16);
  }
  rain = rain.filter(d => d.y < FUNNEL.y);

  push();
  translate(CLOUD.x + shake, CLOUD.y + bob);
  scale(s);
  // cloud body: white when full, grey and gloomy when nearly empty
  const body = mixHex('#B7C3CC', '#FFFFFF', Math.min(1, lvl * 1.4));
  noStroke();
  fill(0, 0, 0, 18);
  ellipse(0, 62, 200, 26);
  drawingContext.fillStyle = body;
  strokeHex('#A9C7DA');
  strokeWeight(5);
  for (const [cx, cy, r] of [[-62, 10, 70], [62, 12, 66], [-20, -28, 82], [32, -20, 74], [0, 22, 92]]) circle(cx, cy, r * 1.5);
  noStroke();
  for (const [cx, cy, r] of [[-62, 10, 70], [62, 12, 66], [-20, -28, 82], [32, -20, 74], [0, 22, 92]]) circle(cx, cy, r * 1.5 - 6);
  fill(255, 255, 255, 150);
  ellipse(-30, -45, 50, 16);

  // face
  const mood = lvl < 0.3 ? 'sad' : raining ? 'worried' : 'happy';
  fillHex(INK);
  if (mood === 'happy' && t % 4 < 0.12) { rect(-36, 2, 22, 5, 3); rect(14, 2, 22, 5, 3); }
  else { ellipse(-25, 4, 15, mood === 'happy' ? 19 : 22); ellipse(25, 4, 15, mood === 'happy' ? 19 : 22); }
  fill(255);
  circle(-22, 0, 5);
  circle(28, 0, 5);
  fill(255, 140, 170, 120);
  ellipse(-45, 22, 20, 11);
  ellipse(45, 22, 20, 11);
  strokeHex(INK);
  strokeWeight(4);
  noFill();
  if (mood === 'happy') arc(0, 20, 30, 20, 0.15, PI - 0.15);
  else if (mood === 'worried') { line(-36, -10, -16, -17); line(36, -10, 16, -17); ellipse(0, 28, 12, 14); }
  else {
    arc(0, 34, 30, 18, PI + 0.2, TWO_PI - 0.2);
    noStroke();
    fillHex(WATER);
    ellipse(-27, 22 + (t * 40) % 24, 8, 12);   // tear
  }
  pop();

  if (!raining && lvl > 0.9 && frameCount % 50 === 0) burst(CLOUD.x + random(-70, 70), CLOUD.y + random(-50, 20), '#FFE082', 1, 'star');
}

// ---------- countdown timer ----------
function drawTimer(st, t) {
  const T = TIMER;
  const lathering = st === 'LATHERING' || st === 'SHORT_LATHER';
  const done = ['LATHER_DONE', 'RINSING', 'LONG_RINSE', 'DONE'].includes(st);
  const p = lathering ? machine.lather / CONFIG.LATHER_MS : done ? 1 : 0;
  const secs = lathering ? Math.ceil((CONFIG.LATHER_MS - machine.lather) / 1000) : done ? 0 : CONFIG.LATHER_MS / 1000;

  push();
  translate(T.x, T.y);
  const pulse = lathering && secs <= 5 && st === 'LATHERING' ? 1 + 0.04 * Math.sin(t * 12) : 1;
  scale(pulse);
  // card
  noStroke();
  fill(0, 0, 0, 25);
  circle(0, 10, T.r * 2 + 20);
  fill(255);
  circle(0, 0, T.r * 2 + 20);
  // tick marks, one per second
  for (let i = 0; i < 20; i++) {
    const a = -HALF_PI + (i / 20) * TWO_PI;
    const lit = i / 20 < p;
    strokeHex(lit ? '#66BB6A' : '#D5E6F0');
    strokeWeight(i % 5 === 0 ? 6 : 4);
    const r1 = T.r - 4, r2 = T.r - (i % 5 === 0 ? 20 : 14);
    line(Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2);
  }
  // progress ring
  noFill();
  strokeWeight(16);
  strokeHex('#E8F3FA');
  circle(0, 0, (T.r - 38) * 2);
  if (p > 0.002) {
    stroke(lerpColor(color(WATER), color('#66BB6A'), p));
    strokeCap(ROUND);
    arc(0, 0, (T.r - 38) * 2, (T.r - 38) * 2, -HALF_PI, -HALF_PI + TWO_PI * p);
  }
  // centre
  noStroke();
  if (done) {
    fillHex('#66BB6A');
    circle(0, 0, 96);
    strokeHex('#FFFFFF');
    strokeWeight(12);
    line(-22, 2, -6, 20);
    line(-6, 20, 26, -16);
  } else if (st === 'SHORT_LATHER') {
    const on = Math.sin(t * 8) > 0;
    fillHex('#F4511E', on ? 255 : 120);
    rect(-22, -30, 14, 60, 4);
    rect(8, -30, 14, 60, 4);
  } else {
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(78);
    fillHex(INK, lathering ? 255 : 110);
    text(secs, 0, -4);
  }
  pop();
}

// ---------- sink + grime fog ----------
function drawSink() {
  noStroke();
  fill(0, 0, 0, 20);
  rect(380, 812, 840, 120, 60);
  fillHex('#F4F8FB');
  strokeHex('#C9D8E3');
  strokeWeight(5);
  rect(380, 800, 840, 140, 60);
  noStroke();
  fillHex('#DCE8F0');
  ellipse(800, 845, 620, 54);
  fillHex('#AFC2CF');
  circle(800, 848, 18);     // drain
}

function drawGrime(t) {
  const a = 1 - clean;
  if (a < 0.02) return;
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(800, 560, 260, 800, 480, 1050);
  g.addColorStop(0, 'rgba(84,104,44,0)');
  g.addColorStop(1, `rgba(84,104,44,${0.6 * a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
  noStroke();
  for (const s of GRIME) {
    s.y -= 0.15; if (s.y < -10) s.y = VH + 10;
    fill(90, 110, 50, 120 * a);
    circle(s.x + Math.sin(t + s.ph) * 8, s.y, s.r);
  }
}

// ---------- end card ----------
function drawDoneCard(t) {
  noStroke();
  fill(0, 0, 0, 25);
  rect(440, 282, 720, 330, 44);
  fill(255);
  rect(440, 270, 720, 330, 44);
  drawSudsy(600, 430, 0.95, 'cheer', t);
  const z = new Zombie(800, 365, { x: 900, y: 365 }, 34, 0, '#9CCC65');
  z.draw(t, true);
  noStroke();
  fillHex(INK);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(58);
  text(`× ${lastBlasted}`, 855, 365);
  for (let i = 0; i < 3; i++) {
    push();
    translate(820 + i * 90, 510);
    const earned = i < lastDrops;
    const s = earned ? 1 + 0.08 * Math.sin(t * 5 + i) : 1;
    scale(s);
    if (earned) { noStroke(); fillHex(WATER); } else { fill(240); strokeHex('#C9D8E3'); strokeWeight(4); }
    poly(dropPoints(30));
    pop();
  }
}
