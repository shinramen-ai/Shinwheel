import test from 'node:test';
import assert from 'node:assert/strict';
import { normWeight, pickWeighted, sliceAngles, landingRotation, sliceAtPointer } from '../js/wheel.js';

const TAU = Math.PI * 2;
const opts = (...ws) => ws.map((w, i) => ({ label: 'o' + i, weight: w }));

test('normWeight handles invalid input and clamps', () => {
  assert.equal(normWeight('x'), 1);
  assert.equal(normWeight(''), 1);
  assert.equal(normWeight(undefined), 1);
  assert.equal(normWeight(0), 1);
  assert.equal(normWeight(-2), 1);
  assert.equal(normWeight(500), 100);
  assert.equal(normWeight(0.01), 0.1);
  assert.equal(normWeight('3'), 3);
});

test('pickWeighted respects weights', () => {
  assert.equal(pickWeighted(opts(1, 1, 1), () => 0), 0);
  assert.equal(pickWeighted(opts(1, 1, 1), () => 0.999), 2);
  assert.equal(pickWeighted(opts(1, 3), () => 0.3), 1);
  assert.equal(pickWeighted(opts(1, 3), () => 0.2), 0);
  assert.equal(pickWeighted(opts(5), () => 0.5), 0);
  assert.equal(pickWeighted(opts(1, 'bad'), () => 0.49), 0);
});

test('sliceAngles cover the full circle proportionally', () => {
  const a = sliceAngles(opts(1, 3));
  assert.equal(a[0].start, 0);
  assert.ok(Math.abs(a[0].end - TAU / 4) < 1e-9);
  assert.ok(Math.abs(a[1].end - TAU) < 1e-9);
});

test('landingRotation lands the pointer inside the chosen slice after >= 6 turns', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 200; n++) {
    const count = 1 + Math.floor(rnd() * 12);
    const o = Array.from({ length: count }, (_, i) => ({ label: 'x' + i, weight: 0.1 + rnd() * 10 }));
    const idx = Math.floor(rnd() * count);
    const cur = (rnd() - 0.5) * 100;
    const r = landingRotation(o, idx, cur, rnd);
    assert.equal(sliceAtPointer(o, r), idx);
    assert.ok(r >= cur + 6 * TAU, 'spins at least 6 turns');
    assert.ok(r < cur + 8 * TAU, 'not absurdly many turns');
  }
});

test('single option wheel works', () => {
  const o = opts(1);
  const r = landingRotation(o, 0, 0, () => 0.5);
  assert.equal(sliceAtPointer(o, r), 0);
});
