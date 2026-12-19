// Run with:  node --test facescore/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const F = require('../score.js');

// A synthetic, perfectly symmetric face built to the app's targets (image coords, y down).
function idealFace() {
  const p = new Array(68);
  for (let i = 0; i <= 16; i++) {
    const t = Math.PI * i / 16;
    p[i] = { x: -2.9 * Math.cos(t), y: 0.3 + 2.9 * Math.sin(t) }; // 5.8 eye widths; chin (8) at y = 3.2
  }
  [-2, -1.6, -1.2, -0.8, -0.4].forEach((x, k) => { p[17 + k] = { x, y: -0.8 }; p[26 - k] = { x: -x, y: -0.8 }; });
  [-0.1, 0.3, 0.7, 1.0].forEach((y, k) => { p[27 + k] = { x: 0, y }; });
  [-0.5, -0.25, 0, 0.25, 0.5].forEach((x, k) => { p[31 + k] = { x, y: 1.2 }; });
  const eye = [[-1.725, 0], [-1.425, -0.2], [-1.025, -0.2], [-0.725, 0], [-1.025, 0.2], [-1.425, 0.2]]; // gap 1.45 eyes
  eye.forEach(([x, y], k) => { p[36 + k] = { x, y }; });
  // left eye: 42 inner, 43/44 top, 45 outer, 46/47 bottom
  p[42] = { x: 0.725, y: 0 }; p[43] = { x: 1.025, y: -0.2 }; p[44] = { x: 1.425, y: -0.2 };
  p[45] = { x: 1.725, y: 0 }; p[46] = { x: 1.425, y: 0.2 }; p[47] = { x: 1.025, y: 0.2 };
  const L = 1.2 + 2 / 3; // lips line: nose-to-lips is a third of nose-to-chin
  p[48] = { x: -1.05, y: L }; p[54] = { x: 1.05, y: L }; // mouth 2.1 noses
  [-0.5, -0.25, 0, 0.25, 0.5].forEach((x, k) => { p[49 + k] = { x, y: L - 0.15 }; });
  [0.5, 0.25, 0, -0.25, -0.5].forEach((x, k) => { p[55 + k] = { x, y: L + 0.2 }; });
  p[60] = { x: -0.6, y: L }; p[64] = { x: 0.6, y: L };
  p[61] = { x: -0.25, y: L - 0.03 }; p[62] = { x: 0, y: L - 0.03 }; p[63] = { x: 0.25, y: L - 0.03 };
  p[65] = { x: 0.25, y: L + 0.03 }; p[66] = { x: 0, y: L + 0.03 }; p[67] = { x: -0.25, y: L + 0.03 };
  return p;
}
const transform = (pts, ang, scale, dx, dy) => pts.map(({ x, y }) => ({
  x: scale * (x * Math.cos(ang) - y * Math.sin(ang)) + dx,
  y: scale * (x * Math.sin(ang) + y * Math.cos(ang)) + dy
}));
const score = (r, k) => r.metrics.find(m => m.key === k).score;

test('a face built to the targets scores 10 on every measure', () => {
  const r = F.analyze(idealFace());
  r.metrics.forEach(m => assert.ok(m.score >= 9.9, `${m.key} ${m.score}`));
  assert.ok(r.overall >= 9.9);
  assert.strictEqual(r.title, 'Golden-ratio royalty');
  assert.strictEqual(r.pose.turned, false);
});

test('score ignores photo size, position and head tilt', () => {
  const a = F.analyze(idealFace());
  const b = F.analyze(transform(idealFace(), 0.35, 87, 400, 300));
  assert.strictEqual(b.overall, a.overall);
  a.metrics.forEach((m, i) => assert.strictEqual(b.metrics[i].score, m.score));
});

test('lopsided face loses symmetry points', () => {
  const p = idealFace();
  for (const i of [42, 43, 44, 45, 46, 47, 22, 23, 24, 25, 26]) p[i] = { x: p[i].x + 0.25, y: p[i].y + 0.15 };
  const r = F.analyze(p);
  assert.ok(score(r, 'symmetry') < 8, `symmetry ${score(r, 'symmetry')}`);
  assert.ok(r.overall < 9.9);
});

test('wide-set eyes and a long chin move their own measures', () => {
  const p = idealFace();
  p[39] = { x: -1.4, y: 0 }; p[42] = { x: 1.4, y: 0 }; // eye gap 2.8 vs eye width 0.325
  const r = F.analyze(p);
  assert.ok(score(r, 'eyes') < 3, `eyes ${score(r, 'eyes')}`);
  const q = idealFace();
  q[8] = { x: 0, y: 4.2 };
  assert.ok(score(F.analyze(q), 'lips') < score(F.analyze(idealFace()), 'lips'));
});

test('a turned head is flagged', () => {
  const p = idealFace().map(({ x, y }) => ({ x: x > 0 ? x * 0.6 : x, y })); // far side foreshortened
  const r = F.analyze(p);
  assert.strictEqual(r.pose.turned, true);
  assert.match(r.pose.warning, /straight on/);
});

test('targets stay the classic rules, adjusted only where the face map measures differently', () => {
  assert.deepStrictEqual(F.TARGETS, { eyes: 1.45, fifths: 5.8, mouth: 2.1, thirds: 1.0, lips: 2.0 });
});

test('every score gets a friendly title, bad input throws', () => {
  for (let s = 0; s <= 10; s += 0.5) assert.ok(F.titleFor(s).length > 3);
  assert.throws(() => F.analyze([]), /68 face landmarks/);
});
