// HUD pieces: fishbowl water tank (+ pipe to the faucet), countdown timer, sink, grime fog, end card.

const BOWL = { x: 215, y: 300, r: 135 };
const TIMER = { x: 1385, y: 245, r: 118 };

// ---------- fishbowl: the water you use comes out of the fish's bowl ----------
const fish = { x: 215, y: 330, dir: 1, level: 1 };
const PEBBLES = [[-80, '#E57373'], [-40, '#81C784'], [10, '#FFD54F'], [55, '#64B5F6'], [90, '#BA68C8']];

function waterLeft() { return Math.max(0, 1 - waterMs / CONFIG.WATER_TANK_MS); }

function drawPipe(t) {
  const ctx = drawingContext;
  const pts = [[BOWL.x + BOWL.r - 10, BOWL.y + 45], [470, BOWL.y + 45], [470, SPOUT.y - 58], [SPOUT.x - 215, SPOUT.y - 58]];
  const path = () => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path(); ctx.strokeStyle = '#7E8E9C'; ctx.lineWidth = 30; ctx.stroke();
  path(); ctx.strokeStyle = '#C9D4DD'; ctx.lineWidth = 22; ctx.stroke();
  if (machine.water && fish.level > 0.01) {
    // water dashes flowing from the bowl to the faucet
    path();
    ctx.setLineDash([18, 22]);
    ctx.lineDashOffset = -t * 160;
    ctx.strokeStyle = WATER;
    ctx.lineWidth = 11;
    ctx.stroke();
  }
  ctx.restore();
}

function drawFishbowl(t) {
  const B = BOWL, R = B.r;
  const target = waterLeft();
  // drains right away, refills slowly between washes
  fish.level += (target - fish.level) * (target < fish.level ? 0.25 : 0.012);
  const lvl = fish.level;
  const top = B.y - R * 0.68, bottom = B.y + R - 6;
  const surf = bottom - lvl * (bottom - top);
  const ctx = drawingContext;

  // shadow + glass
  noStroke();
  fill(0, 0, 0, 28);
  ellipse(B.x, B.y + R + 14, R * 1.5, 24);
  fill(255, 255, 255, 140);
  circle(B.x, B.y, R * 2);

  ctx.save();
  ctx.beginPath();
  ctx.arc(B.x, B.y, R - 5, 0, Math.PI * 2);
  ctx.clip();

  // water with a wavy surface (choppier while the faucet runs)
  if (lvl > 0.005) {
    noStroke();
    fillHex(lvl < 0.3 ? '#90CAE6' : WATER, 205);
    const amp = machine.water ? 6 : 2.5;
    beginShape();
    vertex(B.x - R, bottom + 20);
    for (let x = B.x - R; x <= B.x + R; x += 10) vertex(x, surf + Math.sin(x * 0.06 + t * (machine.water ? 6 : 2)) * amp);
    vertex(B.x + R, bottom + 20);
    endShape(CLOSE);
    fill(255, 255, 255, 70);
    rect(B.x - R, surf + 6, R * 2, 6);
  }
  // sand, pebbles, seaweed
  noStroke();
  fillHex('#F3D9A4');
  ellipse(B.x, bottom + 8, R * 2.1, 70);
  for (const [dx, c] of PEBBLES) { fillHex(c); ellipse(B.x + dx, bottom - 12, 20, 14); }
  noFill();
  strokeHex('#43A047');
  strokeWeight(9);
  for (const sx of [-55, 70]) {
    beginShape();
    for (let i = 0; i <= 6; i++) {
      const sway = lvl > 0.05 ? Math.sin(t * 2 + i * 0.7 + sx) * 5 * (i / 6) : 0;
      vertex(B.x + sx + sway, bottom - 14 - i * (lvl > 0.05 ? 15 : 6));
    }
    endShape();
  }
  drawFish(t, surf, bottom);
  ctx.restore();

  // glass outline with an opening at the top, rim and shine
  noFill();
  strokeHex('#8CCFF0');
  strokeWeight(6);
  arc(B.x, B.y, R * 2, R * 2, -HALF_PI + 0.72, PI + HALF_PI - 0.72);
  strokeHex('#B9E3F8');
  strokeWeight(10);
  const rimY = B.y - R * Math.cos(0.72), rimW = R * Math.sin(0.72);
  line(B.x - rimW - 6, rimY, B.x + rimW + 6, rimY);
  strokeHex('#FFFFFF', 170);
  strokeWeight(8);
  arc(B.x, B.y, R * 2 - 44, R * 2 - 44, PI * 1.08, PI * 1.38);
}

function drawFish(t, surf, bottom) {
  const B = BOWL, R = B.r;
  const lvl = fish.level;
  const stranded = lvl < 0.12;
  const mood = stranded ? 'gasp' : (machine.water || lvl < 0.35) ? 'worried' : 'happy';
  const speed = mood === 'happy' ? 45 : 120;
  const dt = Math.min(deltaTime, 100) / 1000;

  let ty = stranded ? bottom - 26 : constrain((surf + bottom) / 2, surf + 34, bottom - 34);
  fish.y += (ty - fish.y) * 0.08;
  const half = Math.sqrt(Math.max(0, R * R - (fish.y - B.y) ** 2)) - 45;
  if (!stranded) {
    fish.x += fish.dir * speed * dt;
    if (fish.x > B.x + half) { fish.x = B.x + half; fish.dir = -1; }
    if (fish.x < B.x - half) { fish.x = B.x - half; fish.dir = 1; }
  }
  push();
  translate(fish.x, fish.y + (stranded ? 0 : Math.sin(t * 3) * 4));
  if (stranded) rotate(Math.sin(t * 14) * 0.35 + 0.3);    // flopping
  scale(fish.dir, 1);
  const wag = Math.sin(t * (mood === 'happy' ? 6 : 16)) * 8;
  noStroke();
  fillHex('#FF8A3D');
  triangle(-30, 0, -58, -20 + wag, -58, 20 + wag);           // tail
  fillHex('#FF7043');
  triangle(-2, -20, 14, -34, 18, -16);                        // top fin
  fillHex('#FFA25E');
  ellipse(0, 0, 76, 50);                                      // body
  fill(255, 255, 255, 90);
  ellipse(6, -10, 34, 12);
  // eye
  fill(255);
  circle(16, -6, mood === 'happy' ? 18 : 22);
  fillHex(INK);
  circle(18, -6, mood === 'happy' ? 8 : 6);
  // face
  strokeHex(INK);
  strokeWeight(3);
  noFill();
  if (mood === 'happy') arc(26, 8, 12, 9, 0.2, PI - 0.2);
  else if (mood === 'worried') { line(9, -20, 23, -16); arc(27, 12, 10, 8, PI + 0.3, TWO_PI - 0.3); }
  else { noStroke(); fillHex(INK); ellipse(30, 8, 9, 11); }
  if (mood !== 'happy') {                                     // sweat drop
    noStroke();
    fillHex('#9AD7F5');
    ellipse(-2, -30 + (t * 30) % 10, 8, 12);
  }
  pop();
  if (mood === 'happy' && lvl > 0.2 && frameCount % 40 === 0) {
    particles.push({ x: fish.x + fish.dir * 34, y: fish.y - 6, vx: 0, vy: -1.2, g: -0.01, life: 0, max: 50, r: 5, col: '#FFFFFF', shape: 'bubble' });
  }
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
