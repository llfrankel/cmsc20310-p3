// Cartoon hands drawn with simple shapes, plus the 6 scrub-step animations.

// A new skin tone is picked for each wash so every kid sees hands like theirs some of the time.
const SKIN_TONES = [
  { base: '#F9D5B8', shade: '#D6A27E', nail: '#FFEDE3' },
  { base: '#EDB98F', shade: '#BF8862', nail: '#FBDCC6' },
  { base: '#C98D62', shade: '#97633F', nail: '#E9BFA0' },
  { base: '#99643F', shade: '#6A4127', nail: '#C99A7C' },
  { base: '#6B4129', shade: '#432616', nail: '#9C7259' },
];
let currentTone = SKIN_TONES[0];

const SLEEVE_A = '#7EC8E3';  // first hand
const SLEEVE_B = '#F7A8C4';  // second hand (different colour so kids can tell them apart)

// ---------- colour helpers ----------
function rgba(hex, a = 255) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}
function fillHex(hex, a = 255)   { fill(...rgba(hex, a)); }
function strokeHex(hex, a = 255) { stroke(...rgba(hex, a)); }

// ---------- one hand ----------
// Local coordinates: wrist at (0,0), fingers point up (-y). Palm centre is about (0,-66).
const FINGER_X = [-42, -14, 14, 42];
const FINGER_L = [80, 94, 88, 68];

function fingerCapsule(bx, by, w, len, ang, nail, tone, a) {
  push();
  translate(bx, by);
  rotate(ang);
  rect(-w / 2, -len, w, len + w / 2, w / 2);
  if (nail) {
    push();
    noStroke();
    fillHex(tone.nail, a);
    rect(-w * 0.3, -len + 4, w * 0.6, w * 0.62, w * 0.3);
    pop();
  }
  pop();
}

function thumbGeom(o) {
  const curl = o.curl ?? 0;
  const ang = (o.thumb ?? -0.95) + curl * 0.6;
  const len = 72 * (1 - 0.35 * curl);
  return { bx: -48, by: -38, ang, len, tipX: -48 + len * Math.sin(ang), tipY: -38 - len * Math.cos(ang) };
}

// o: { mirror, side:'palm'|'back', spread 0..1, curl 0..1, thumb (radians), tone, alpha, sleeve }
function drawHand(x, y, s, rot, o = {}) {
  const tone = o.tone || currentTone;
  const a = o.alpha ?? 255;
  const back = o.side === 'back';
  const spread = o.spread ?? 0.25;
  const curl = o.curl ?? 0;

  push();
  translate(x, y);
  rotate(rot);
  scale(o.mirror ? -s : s, s);

  // sleeve + cuff
  noStroke();
  fillHex(o.sleeve || SLEEVE_A, a);
  rect(-58, -8, 116, 90, 22);
  fillHex('#FFFFFF', a * 0.55);
  rect(-58, -8, 116, 16, 8);

  strokeHex(tone.shade, a);
  strokeWeight(4);
  fillHex(tone.base, a);

  // thumb
  const th = thumbGeom(o);
  fingerCapsule(th.bx, th.by, 32, th.len, th.ang, back, tone, a);

  // fingers (drawn before the palm so the palm covers their bases)
  for (let i = 0; i < 4; i++) {
    const ang = (i - 1.5) * 0.18 * spread;
    const len = FINGER_L[i] * (1 - 0.62 * curl);
    fingerCapsule(FINGER_X[i], -112, 26, len, ang, back && curl < 0.5, tone, a);
  }

  // palm
  strokeHex(tone.shade, a);
  fillHex(tone.base, a);
  rect(-60, -132, 120, 140, 44);

  if (curl > 0.4) {
    // folded fingers lying over the palm = a fist
    for (let i = 0; i < 4; i++) {
      rect(FINGER_X[i] - 14, -138, 28, 30 + 40 * curl, 14);
    }
  } else if (!back) {
    // palm lines
    noFill();
    strokeHex(tone.shade, a * 0.55);
    strokeWeight(3);
    arc(-4, -62, 74, 52, PI * 0.15, PI * 0.75);
    arc(8, -86, 64, 30, PI * 0.2, PI * 0.85);
  } else {
    // knuckle marks on the back of the hand
    noFill();
    strokeHex(tone.shade, a * 0.45);
    strokeWeight(3);
    for (let i = 0; i < 4; i++) arc(FINGER_X[i], -116, 14, 8, PI * 0.1, PI * 0.9);
  }
  pop();
}

// Where a point in a hand's local coordinates ends up on screen.
function handPoint(x, y, s, rot, mirror, lx, ly) {
  const sx = (mirror ? -1 : 1) * s * lx;
  const sy = s * ly;
  return { x: x + sx * Math.cos(rot) - sy * Math.sin(rot), y: y + sx * Math.sin(rot) + sy * Math.cos(rot) };
}

// ---------- the 6 scrub animations ----------
// cx, cy = centre of the hand card. t = seconds into this step, p = 0..1 progress through the step.
function drawScrubStep(anim, cx, cy, s, t, p) {
  const by = cy + 150;                 // wrist line
  const rub = TWO_PI * 1.4 * t;        // ~1.4 rubs per second: lively but calm
  const k = Math.sin(rub);
  const swap = p > 0.5;                // steps that need both sides switch halfway
  const d = swap ? -1 : 1;

  switch (anim) {
    case 'palms': {
      drawHand(cx - 34 + 16 * Math.cos(rub), by + 10 * Math.sin(rub), s, 0.1, { side: 'palm' });
      drawHand(cx + 34 - 16 * Math.cos(rub), by - 10 * Math.sin(rub), s, -0.1, { mirror: true, side: 'palm', sleeve: SLEEVE_B, alpha: 235 });
      break;
    }
    case 'backs': {
      // bottom hand lies flat (back facing us); top hand's palm slides over it along the fingers
      const r = d * 0.5;
      const bx = cx - d * 20, bby = by + 30;
      drawHand(bx, bby, s, r, { mirror: swap, side: 'back', sleeve: swap ? SLEEVE_B : SLEEVE_A });
      const along = -40 + 34 * k;          // slide distance along the bottom hand
      const top = handPoint(bx, bby, s, r, swap, d * -10 * (swap ? -1 : 1), along);
      drawHand(top.x + d * 40, top.y, s * 0.96, r + d * 0.25,
               { mirror: swap, side: 'back', sleeve: swap ? SLEEVE_A : SLEEVE_B, alpha: 235 });
      break;
    }
    case 'between': {
      const off = 7 * s;               // half a finger gap, so the fingers zip together
      drawHand(cx - off, by + 14 * k, s, 0, { side: 'palm', spread: 0.15 });
      drawHand(cx + off, by - 14 * k, s, 0, { mirror: true, side: 'back', spread: 0.15, sleeve: SLEEVE_B, alpha: 225 });
      break;
    }
    case 'knuckles': {
      drawHand(cx - 150 + 16 * k, cy + 40, s, HALF_PI, { curl: 0.9, side: 'back' });
      drawHand(cx + 150 + 16 * k, cy - 30, s, -HALF_PI, { mirror: true, curl: 0.9, side: 'back', sleeve: SLEEVE_B });
      break;
    }
    case 'thumbs': {
      const hx = cx + d * 70, hy = by + 10, hr = -d * 0.2;
      const o = { mirror: swap, side: 'palm', thumb: -1.1, sleeve: swap ? SLEEVE_B : SLEEVE_A };
      drawHand(hx, hy, s, hr, o);
      const th = thumbGeom(o);
      const tip = handPoint(hx, hy, s, hr, swap, th.tipX * 0.7 + th.bx * 0.3, th.tipY * 0.7 + th.by * 0.3);
      push();
      translate(tip.x, tip.y);
      rotate(d * (0.9 + 0.45 * Math.sin(TWO_PI * 1.3 * t)));
      drawHand(0, 66 * s, s, 0, { mirror: !swap, curl: 1, side: 'back', sleeve: swap ? SLEEVE_A : SLEEVE_B });
      pop();
      break;
    }
    case 'tips': {
      const bx = cx - d * 40, bby = by + 20, br = d * 0.15;
      drawHand(bx, bby, s, br, { mirror: swap, side: 'palm', spread: 0.5, sleeve: swap ? SLEEVE_B : SLEEVE_A });
      const pc = handPoint(bx, bby, s, br, swap, 0, -70);
      const w = TWO_PI * 1.3 * t;
      const target = { x: pc.x + Math.cos(w) * 16, y: pc.y + Math.sin(w) * 10 };
      const s2 = s * 0.95, r2 = PI - d * 0.25;
      const reach = handPoint(0, 0, s2, r2, !swap, 0, -176);
      drawHand(target.x - reach.x, target.y - reach.y, s2, r2,
               { mirror: !swap, side: 'back', spread: 0, curl: 0.45, sleeve: swap ? SLEEVE_A : SLEEVE_B, alpha: 240 });
      break;
    }
  }
}

// Two hands held under the faucet (used for wetting + rinsing).
function drawHandsUnderWater(cx, by, s, t, wet) {
  const w = TWO_PI * 1.1 * t;
  drawHand(cx - 80 + 6 * Math.cos(w), by, s, 0.18, { side: 'palm' });
  drawHand(cx + 80 - 6 * Math.cos(w), by, s, -0.18, { mirror: true, side: 'palm', sleeve: SLEEVE_B });
  // shiny water drops appear as the hands get wet
  const drops = [[-130, -150], [-60, -230], [-95, -90], [60, -210], [120, -140], [90, -80], [-20, -180], [20, -120]];
  noStroke();
  const n = Math.floor(wet * drops.length);
  for (let i = 0; i < n; i++) {
    const [dx, dy] = drops[i];
    fill(120, 200, 255, 200);
    ellipse(cx + dx, by + dy * s / 1.2, 10, 15);
    fill(255, 255, 255, 220);
    ellipse(cx + dx - 2, by + dy * s / 1.2 - 3, 3, 5);
  }
}
