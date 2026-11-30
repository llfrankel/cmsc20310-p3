// Sudsy the soap bar, the germs, bubbles/particles, and the faucet + soap pump icons.

const INK = '#23395B';
const WATER = '#4FC3F7';

// ---------- Sudsy ----------
function drawSudsy(x, y, s, mood, t) {
  push();
  translate(x, y + Math.sin(t * 2.2) * 8 * s);
  scale(s);

  // arms
  strokeHex('#E46C8F');
  strokeWeight(12);
  if (mood === 'cheer') {
    const w = Math.sin(t * 8) * 10;
    line(-85, -5, -130, -75 + w);
    line(85, -5, 130, -75 - w);
  } else if (mood === 'oops') {
    line(-85, 5, -110, -40);       // hand on head
    line(85, 5, 118, 45);
  } else {
    line(-85, 10, -118, 48);
    line(85, 0, 125, -40 + Math.sin(t * 6) * 16);  // waving
  }

  // body
  strokeWeight(6);
  fillHex('#FF9EBB');
  rect(-90, -70, 180, 140, 45);
  noStroke();
  fill(255, 255, 255, 130);
  rect(-68, -56, 52, 16, 8);

  // bubbles on top of the head
  fill(255, 255, 255, 230);
  strokeHex('#9AD7F5');
  strokeWeight(3);
  circle(-32, -84, 30);
  circle(0, -96, 40);
  circle(36, -82, 26);

  // eyes (blink every few seconds)
  noStroke();
  fillHex(INK);
  if (t % 3.6 < 0.13) {
    rect(-38, -12, 22, 5, 3);
    rect(16, -12, 22, 5, 3);
  } else {
    ellipse(-27, -10, 17, 23);
    ellipse(27, -10, 17, 23);
    fill(255);
    circle(-24, -15, 6);
    circle(30, -15, 6);
  }

  // cheeks
  fill(255, 110, 150, 140);
  ellipse(-52, 16, 24, 13);
  ellipse(52, 16, 24, 13);

  // mouth
  if (mood === 'oops') {
    fillHex(INK);
    ellipse(0, 26, 18, 22);
  } else {
    fillHex('#B23A5E');
    arc(0, 14, mood === 'cheer' ? 60 : 46, mood === 'cheer' ? 48 : 34, 0.05, PI - 0.05, CHORD);
  }
  pop();
}

// ---------- germs ----------
const GERM_COLORS = ['#8BC34A', '#AB7AE0', '#4DB6AC', '#FFB74D', '#9CCC65', '#BA68C8'];

class Germ {
  constructor(x, y, r, col, seed) {
    this.x = x; this.y = y; this.r = r; this.col = col; this.seed = seed;
    this.popped = false;
  }
  reset() { this.popped = false; }
  pop() {
    if (this.popped) return;
    this.popped = true;
    Sound.pop();
    burst(this.x, this.y, this.col, 12, 'dot');
    burst(this.x, this.y, '#FFFFFF', 6, 'bubble');
  }
  draw(t, scared) {
    if (this.popped) return;
    const jx = scared ? Math.sin(t * 40 + this.seed) * 3 : 0;
    push();
    translate(this.x + jx + Math.sin(t * 1.5 + this.seed) * 6, this.y + Math.cos(t * 1.2 + this.seed) * 6);
    const r = this.r;
    // little knobs around the body
    noStroke();
    fillHex(this.col);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TWO_PI + this.seed;
      circle(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, r * 0.38);
    }
    // wobbly body
    strokeHex(INK, 120);
    strokeWeight(2);
    beginShape();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TWO_PI;
      const rr = r * (1 + 0.08 * Math.sin(a * 5 + t * 3 + this.seed));
      vertex(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    endShape(CLOSE);
    // face
    noStroke();
    fill(255);
    ellipse(-r * 0.33, -r * 0.12, r * 0.42, r * 0.5);
    ellipse(r * 0.33, -r * 0.12, r * 0.42, r * 0.5);
    fillHex(INK);
    circle(-r * 0.3, -r * 0.08, r * 0.2);
    circle(r * 0.36, -r * 0.08, r * 0.2);
    strokeHex(INK);
    strokeWeight(3);
    if (scared) {
      noFill();
      arc(0, r * 0.42, r * 0.5, r * 0.3, PI + 0.3, TWO_PI - 0.3);   // worried
    } else {
      line(-r * 0.55, -r * 0.5, -r * 0.15, -r * 0.35);               // sneaky brows
      line(r * 0.55, -r * 0.5, r * 0.15, -r * 0.35);
      noFill();
      arc(0, r * 0.25, r * 0.6, r * 0.35, 0.2, PI - 0.2);            // grin
    }
    pop();
  }
}

// ---------- particles (pop bits, bubbles, stars) ----------
let particles = [];

function burst(x, y, col, n, shape) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TWO_PI;
    const sp = 2 + Math.random() * 5;
    particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (shape === 'bubble' ? 1.5 : 0),
      g: shape === 'bubble' ? -0.03 : 0.12, life: 0, max: 40 + Math.random() * 30,
      r: shape === 'star' ? 10 + Math.random() * 10 : 6 + Math.random() * 8, col, shape,
    });
  }
}

function starShape(x, y, r) {
  beginShape();
  for (let i = 0; i < 10; i++) {
    const a = -HALF_PI + (i * PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    vertex(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  endShape(CLOSE);
}

function updateParticles() {
  for (const p of particles) {
    p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.98; p.life++;
    const a = 255 * (1 - p.life / p.max);
    if (p.shape === 'bubble') {
      fill(255, 255, 255, a * 0.6);
      strokeHex('#9AD7F5', a);
      strokeWeight(2);
      circle(p.x, p.y, p.r * 2);
    } else if (p.shape === 'star') {
      noStroke();
      fillHex(p.col, a);
      starShape(p.x, p.y, p.r);
    } else {
      noStroke();
      fillHex(p.col, a);
      circle(p.x, p.y, p.r);
    }
  }
  particles = particles.filter(p => p.life < p.max);
}

// ---------- foam on the hands ----------
const FOAM = [];
for (let i = 0; i < 46; i++) {
  const a = Math.random() * Math.PI * 2, d = 0.55 + 0.45 * Math.sqrt(Math.random());  // mostly around the edges
  FOAM.push({ x: Math.cos(a) * d * 175, y: Math.sin(a) * d * 150, r: 6 + Math.random() * 10, ph: Math.random() * 6 });
}

function drawFoam(cx, cy, amount, t) {
  const n = Math.floor(amount * FOAM.length);
  for (let i = 0; i < n; i++) {
    const f = FOAM[i];
    const r = f.r * (1 + 0.08 * Math.sin(t * 3 + f.ph));
    fill(255, 255, 255, 160);
    strokeHex('#B9E3F8', 200);
    strokeWeight(2);
    circle(cx + f.x, cy + f.y, r * 2);
    noStroke();
    fill(255, 255, 255, 255);
    circle(cx + f.x - r * 0.35, cy + f.y - r * 0.35, r * 0.45);
  }
}

// ---------- faucet + water ----------
// (x, y) is the tip of the spout, where the water comes out.
function drawFaucet(x, y, s, glow, t) {
  push();
  translate(x, y);
  scale(s);
  if (glow) {                         // pulsing ring = "touch / turn this"
    noFill();
    strokeHex(WATER, 120 + 100 * Math.sin(t * 5));
    strokeWeight(6);
    circle(-120, -100, 90 + 10 * Math.sin(t * 5));
  }
  strokeHex('#7E8E9C');
  strokeWeight(4);
  fillHex('#C9D4DD');
  rect(-220, -80, 240, 44, 22);        // pipe
  rect(-22, -80, 44, 84, 16);          // spout
  rect(-140, -125, 40, 50, 10);        // handle stem
  rect(-175, -140, 110, 26, 13);       // handle
  noStroke();
  fill(255, 255, 255, 150);
  rect(-205, -72, 180, 10, 5);
  pop();
}

function drawStream(x, y0, y1, t) {
  noStroke();
  fillHex(WATER, 170);
  rect(x - 18, y0, 36, y1 - y0, 12);
  fill(255, 255, 255, 140);
  for (let i = 0; i < 6; i++) {
    const yy = y0 + ((t * 420 + i * 55) % (y1 - y0 - 20));
    rect(x - 7, yy, 6, 22, 3);
  }
  if (frameCount % 3 === 0) {
    particles.push({ x: x + (Math.random() - 0.5) * 30, y: y1, vx: (Math.random() - 0.5) * 7, vy: -2 - Math.random() * 3,
                     g: 0.35, life: 0, max: 22, r: 7, col: WATER, shape: 'dot' });
  }
}

// ---------- soap pump ----------
function drawSoapPump(x, y, s, t, glow) {
  const press = Math.max(0, Math.sin(t * 4)) * 16;
  push();
  translate(x, y);
  scale(s);
  // bouncing arrow pointing at the pump
  if (glow) {
    noStroke();
    fillHex('#FF8FB1');
    const ay = -230 + Math.sin(t * 4) * 10;
    triangle(-22, ay, 22, ay, 0, ay + 30);
    rect(-9, ay - 40, 18, 42, 4);
  }
  strokeHex('#C2577C');
  strokeWeight(5);
  fillHex('#FFFFFF');
  rect(-8, -150 + press, 16, 60);               // pump stem
  fillHex('#FF8FB1');
  rect(-30, -165 + press, 90, 22, 8);           // pump head
  rect(40, -165 + press, 22, 36, 8);            // nozzle
  fillHex('#FFE1EC');
  rect(-22, -100, 44, 30, 8);                   // neck
  rect(-70, -75, 140, 170, 34);                 // bottle
  noStroke();
  fillHex('#FF9EBB', 200);
  rect(-62, -20, 124, 108, 28);                 // soap inside
  fill(255, 255, 255, 170);
  circle(-25, 10, 18); circle(18, 40, 12); circle(-5, 65, 9);
  pop();
}
