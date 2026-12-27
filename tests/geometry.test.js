const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../geometry.js');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('wrap keeps neighbors on either side', () => {
  assert.equal(G.wrap(2, 3), -1);
  assert.equal(G.wrap(-2, 3), 1);
  assert.equal(G.wrap(0, 3), 0);
  near(G.wrap(1.6, 3), -1.4);
});
test('indexAt works after many turns either way', () => {
  assert.equal(G.indexAt(-1, 3), 2);
  assert.equal(G.indexAt(7, 3), 1);
  assert.equal(G.indexAt(-0.2, 3), 0);
});
test('shortestTarget goes the short way round', () => {
  assert.equal(G.shortestTarget(0, 2, 3), -1);
  assert.equal(G.shortestTarget(2, 0, 3), 3);
  assert.equal(G.shortestTarget(5, 2, 3), 5);
});
test('repeated right presses always advance by one', () => {
  let target = 0;
  for (let i = 1; i <= 7; i++) {
    target = G.shortestTarget(target, G.indexAt(target + 1, 3), 3);
    assert.equal(target, i);
  }
});
test('releaseTarget settles nearest, honors flicks, moves one page at most', () => {
  assert.equal(G.releaseTarget(0, 0.3, 0), 0);
  assert.equal(G.releaseTarget(0, 0.6, 0), 1);
  assert.equal(G.releaseTarget(0, 0.2, 2.5), 1);
  assert.equal(G.releaseTarget(0, -0.8, -20), -1);
});
test('indexFromHash falls back to the first page', () => {
  const names = ['about', 'work', 'contact'];
  assert.equal(G.indexFromHash('#contact', names), 2);
  assert.equal(G.indexFromHash('#Work', names), 1);
  for (const bad of ['', '#', '#nope', '#%zz']) assert.equal(G.indexFromHash(bad, names), 0);
});
test('the front page is flat and side pages are fully curled', () => {
  assert.equal(G.curl(0), 0);
  assert.equal(G.curl(1), 1);
  assert.equal(G.curl(-1), 1);
});
test('strips tile a flat page and bend back symmetrically when curled', () => {
  const flat = G.stripPose(0, 4, 400, 500, 0);
  near(flat.x, -150); near(flat.z, 0); near(flat.angle, 0);
  const l = G.stripPose(0, 4, 400, 500, 1), r = G.stripPose(3, 4, 400, 500, 1);
  near(l.x, -r.x); near(l.z, r.z);
  assert.ok(r.z < 0 && r.angle > 0);
});
