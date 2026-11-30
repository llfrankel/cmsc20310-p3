// Zombie germs that walk toward the hands, and the soap-bubble shots that pop them.

const ZOMBIE_COLORS = ['#9CCC65', '#7CB342', '#AED581', '#BA68C8', '#4DB6AC', '#81C784'];

let zombies = [];
let shots = [];
let boss = null;
let blasted = 0;
let spawnClock = 0;
let fireClock = 0;

function resetZombies() {
  zombies = []; shots = []; boss = null;
  blasted = 0; spawnClock = 0; fireClock = 0;
}

class Zombie {
  constructor(x, y, target, r, speed, col) {
    this.x = x; this.y = y; this.target = target; this.r = r; this.speed = speed; this.col = col;
    this.hp = 1; this.dead = false; this.walk = Math.random() * 10; this.flash = 0; this.seed = Math.random() * 10;
  }
  update(dt) {
    const dx = this.target.x - this.x, dy = this.target.y - this.y;
    const d = Math.hypot(dx, dy);
    if (d > SHIELD_R + this.r) { this.x += (dx / d) * this.speed * dt; this.y += (dy / d) * this.speed * dt; }
    this.walk += dt;
    this.flash = Math.max(0, this.flash - dt);
  }
  draw(t, frozen) {
    const r = this.r;
    const a = Math.atan2(this.target.y - this.y, this.target.x - this.x);
    const bob = frozen ? 0 : Math.sin(this.walk * 7) * r * 0.08;
    push();
    translate(this.x, this.y + bob);

    // arms reaching toward the hands, zombie style
    strokeHex('#33691E');
    strokeWeight(r * 0.2);
    for (const side of [-1, 1]) {
      const ax = Math.cos(a + side * 0.55) * r * 0.75, ay = Math.sin(a + side * 0.55) * r * 0.75;
      const wig = frozen ? 0 : Math.sin(this.walk * 7 + side) * r * 0.08;
      const hx = ax + Math.cos(a) * r * 0.75 + wig, hy = ay + Math.sin(a) * r * 0.75 + wig;
      line(ax, ay, hx, hy);
      noStroke(); fillHex(this.col); circle(hx, hy, r * 0.3); strokeHex('#33691E');
    }

    // knobby body
    noStroke();
    fillHex(this.col);
    for (let i = 0; i < 7; i++) {
      const k = (i / 7) * TWO_PI + this.seed;
      circle(Math.cos(k) * r * 1.02, Math.sin(k) * r * 1.02, r * 0.36);
    }
    strokeHex('#33691E', 160);
    strokeWeight(2.5);
    if (this.flash > 0) fill(255); else fillHex(this.col);
    beginShape();
    for (let i = 0; i < 24; i++) {
      const k = (i / 24) * TWO_PI;
      const rr = r * (1 + 0.07 * Math.sin(k * 5 + t * 3 + this.seed));
      vertex(Math.cos(k) * rr, Math.sin(k) * rr);
    }
    endShape(CLOSE);

    // bandage
    push();
    rotate(-0.5);
    noStroke();
    fillHex('#F5E6C8');
    rect(-r * 0.55, -r * 0.95, r * 1.1, r * 0.28, 4);
    strokeHex('#C9B48A');
    strokeWeight(2);
    line(-r * 0.1, -r * 0.92, -r * 0.1, -r * 0.7);
    line(r * 0.1, -r * 0.92, r * 0.1, -r * 0.7);
    pop();

    // eyes: one big droopy eye, one X eye
    noStroke();
    fill(255, 255, 210);
    ellipse(-r * 0.32, -r * 0.08, r * 0.5, r * 0.42);
    fillHex(INK);
    circle(-r * 0.28, -r * 0.02, r * 0.14);
    strokeHex(INK);
    strokeWeight(3);
    const ex = r * 0.35, ey = -r * 0.1, es = r * 0.13;
    line(ex - es, ey - es, ex + es, ey + es);
    line(ex - es, ey + es, ex + es, ey - es);

    // stitched mouth
    strokeWeight(3);
    line(-r * 0.35, r * 0.4, r * 0.35, r * 0.4);
    for (let i = -2; i <= 2; i++) line(i * r * 0.15, r * 0.32, i * r * 0.15, r * 0.48);
    pop();
  }
}

class Boss extends Zombie {
  constructor(target) {
    super(1260, 470, target, 78, 25, '#8E5CC2');   // enters from the right, below the banner
    this.health = 1;
  }
  update(dt, progress) {
    super.update(dt);
    this.health = Math.max(0.02, 1 - progress);   // health follows the timer: boss falls exactly at 0s
  }
  draw(t, frozen) {
    super.draw(t, frozen);
    const r = this.r;
    // crown
    push();
    translate(this.x, this.y - r * 1.05);
    noStroke();
    fillHex('#FFC93C');
    beginShape();
    vertex(-r * 0.5, 0); vertex(-r * 0.5, -r * 0.45); vertex(-r * 0.25, -r * 0.2); vertex(0, -r * 0.55);
    vertex(r * 0.25, -r * 0.2); vertex(r * 0.5, -r * 0.45); vertex(r * 0.5, 0);
    endShape(CLOSE);
    pop();
    // health bar
    const w = 170, y = this.y - r * 1.95;
    noStroke();
    fill(0, 0, 0, 60);
    rect(this.x - w / 2, y, w, 18, 9);
    fillHex('#E53935');
    rect(this.x - w / 2, y, w * this.health, 18, 9);
    fillHex(INK);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(22);
    text('KING GRIME', this.x, y - 20);
  }
}

// ---------- spawning ----------
function spawnZombie(target) {
  let x, y;
  const side = Math.floor(Math.random() * 3);
  if (side === 0) { x = ARENA.x - 40; y = ARENA.y + 80 + Math.random() * (ARENA.h - 120); }
  else if (side === 1) { x = ARENA.x + ARENA.w + 40; y = ARENA.y + 80 + Math.random() * (ARENA.h - 120); }
  else { x = ARENA.x + 80 + Math.random() * (ARENA.w - 160); y = ARENA.y - 40; }
  zombies.push(new Zombie(x, y, target, 26 + Math.random() * 10, 55 + Math.random() * 35,
                          ZOMBIE_COLORS[Math.floor(Math.random() * ZOMBIE_COLORS.length)]));
}

function killZombie(z) {
  if (z.dead) return;
  z.dead = true;
  blasted++;
  Sound.pop();
  burst(z.x, z.y, z.col, 12, 'dot');
  burst(z.x, z.y, '#FFFFFF', 5, 'bubble');
}

// ---------- shooting ----------
function fireAt(from, z) {
  shots.push({ x: from.x + (Math.random() - 0.5) * 80, y: from.y + (Math.random() - 0.5) * 60, target: z, r: 11 + Math.random() * 5 });
}

function updateShots(dt) {
  for (const s of shots) {
    const z = s.target;
    const dx = z.x - s.x, dy = z.y - s.y, d = Math.hypot(dx, dy);
    if (d < z.r) {
      s.done = true;
      z.flash = 0.08;
      if (z instanceof Boss) burst(s.x, s.y, '#FFFFFF', 3, 'bubble');
      else if (--z.hp <= 0) killZombie(z);
    } else {
      const v = 950 * dt;
      s.x += (dx / d) * v; s.y += (dy / d) * v;
    }
    if (z.dead && !(z instanceof Boss)) s.done = true;
  }
  shots = shots.filter(s => !s.done);
}

function drawShots() {
  for (const s of shots) {
    fill(255, 255, 255, 220);
    strokeHex('#7FD3F7');
    strokeWeight(3);
    circle(s.x, s.y, s.r * 2);
    noStroke();
    fill(255);
    circle(s.x - s.r * 0.35, s.y - s.r * 0.35, s.r * 0.5);
  }
}
