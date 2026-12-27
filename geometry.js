// Turning math. Positions are in pages: 0 is the first page, 1 the next to
// its right, and they keep counting (or go negative) as the globe turns.
(function (root) {
  const mod = (a, n) => ((a % n) + n) % n;

  // Signed distance in pages, the short way round: from -n/2 up to n/2.
  const wrap = (d, n) => mod(d + n / 2, n) - n / 2;
  const indexAt = (pos, n) => mod(Math.round(pos), n);
  const shortestTarget = (from, index, n) => from + wrap(index - from, n);

  // Where a released drag settles. Velocity is in pages per second.
  function releaseTarget(start, pos, velocity) {
    const nearest = Math.round(pos + velocity * 0.2);
    return Math.max(start - 1, Math.min(start + 1, nearest));
  }

  function indexFromHash(hash, names) {
    return Math.max(0, names.indexOf(String(hash).replace(/^#/, '').toLowerCase()));
  }

  // How bent a page is: flat in front, fully bent well before it reaches the side.
  function curl(offset) {
    const t = Math.min(1, Math.abs(offset) * 1.8);
    return t * t * (3 - 2 * t);
  }

  // Placement of one vertical strip of a page, relative to the page's center.
  function stripPose(i, count, width, radius, bend) {
    const along = ((i + 0.5) / count - 0.5) * width;
    if (bend < 1e-4) return { x: along, z: 0, angle: 0 };
    const r = radius / bend;
    const angle = along / r;
    return { x: r * Math.sin(angle), z: r * (Math.cos(angle) - 1), angle };
  }

  const api = { wrap, indexAt, shortestTarget, releaseTarget, indexFromHash, curl, stripPose };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Geometry = api;
})(globalThis);
