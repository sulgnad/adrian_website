(function () {
  const G = window.Geometry;
  const STRIPS = 14;        // strips per page; more is smoother but heavier
  const STEP = 54;          // degrees of turn between neighboring pages
  const RADIUS = 1.15;      // globe radius, in page widths
  const CAMERA = 3.4;       // viewing distance, in globe radii
  const TAPER = 0.2;        // how much a page narrows toward the globe's edge
  const DEG = Math.PI / 180;

  const stage = document.getElementById('stage');
  const canvas = document.getElementById('grid');
  const status = document.getElementById('status');
  const links = [...document.querySelectorAll('nav a')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  const pages = [...document.querySelectorAll('.page')].map((el) => ({
    el, name: el.dataset.page, title: el.getAttribute('aria-label'),
  }));
  const names = pages.map((p) => p.name);
  const n = pages.length;

  let pos = G.indexFromHash(location.hash, names);
  let target = pos;
  let velocity = 0;         // pages per second
  let frame = 0, last = 0;
  let drag = null;
  let w, h, cy, radius, camera;

  // Each page gets a bent double made of strips. The real page only shows,
  // flat, while it rests in front, so its text and links stay ordinary.
  for (const page of pages) {
    const sheet = page.el.querySelector('.sheet');
    page.bend = document.createElement('div');
    page.bend.className = 'bend';
    page.bend.dataset.index = names.indexOf(page.name);
    page.bend.setAttribute('aria-hidden', 'true');
    page.strips = Array.from({ length: STRIPS }, () => {
      const el = document.createElement('div');
      el.className = 'strip';
      const [soft, sharp, shade] = ['soft', 'sharp', 'shade'].map((name) => {
        const layer = document.createElement('div');
        layer.className = name;
        layer.inert = true;
        if (name !== 'shade') layer.append(sheet.cloneNode(true));
        el.append(layer);
        return layer;
      });
      page.bend.append(el);
      return { el, soft, sharp, shade };
    });
    page.el.tabIndex = 0;
    page.el.addEventListener('scroll', () => syncScroll(page), { passive: true });
    stage.append(page.bend);
  }

  function syncScroll(page) {
    page.bend.style.setProperty('--scroll', page.el.scrollTop);
  }

  function layout() {
    const vw = stage.clientWidth, vh = stage.clientHeight;
    const top = 70;
    w = Math.round(Math.min(760, vw < 700 ? vw * 0.86 : vw * 0.54));
    h = Math.round(Math.min(660, vh - top - 28));
    cy = Math.round(top + (vh - top - 28) / 2);
    radius = w * RADIUS;
    camera = radius * CAMERA;
    const root = document.documentElement.style;
    root.setProperty('--w', w + 'px');
    root.setProperty('--h', h + 'px');
    root.setProperty('--cy', cy + 'px');
    stage.style.perspective = camera + 'px';

    const sw = w / STRIPS;
    for (const page of pages) {
      page.strips.forEach((s, i) => {
        s.el.style.width = sw + 1 + 'px';   // 1px overlap hides the seams
        s.el.style.left = -(sw + 1) / 2 + 'px';
        s.sharp.firstChild.style.left = -i * sw + 'px';
        s.soft.firstChild.style.left = 14 - i * sw + 'px';
      });
      syncScroll(page);
    }
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = vw * dpr;
    canvas.height = vh * dpr;
    render();
  }

  function render() {
    const turning = Boolean(drag && drag.active) || pos !== target;
    stage.classList.toggle('turning', turning);
    const front = G.indexAt(target, n);

    pages.forEach((page, i) => {
      const offset = G.wrap(i - pos, n);
      const away = Math.abs(offset);
      page.el.classList.toggle('front', i === front);
      page.el.inert = i !== front;
      page.bend.classList.toggle('resting', !turning && i === front);

      const turn = offset * STEP;
      const bend = G.curl(offset);
      const sharp = 1 - clamp01(away / 0.75);
      const fade = 1 - clamp01((away - 1.15) / 0.3);  // wraps round unseen
      page.bend.style.transform = `translateZ(${-radius}px) rotateY(${turn}deg) translateZ(${radius}px)`;
      page.strips.forEach((s, k) => {
        const p = G.stripPose(k, STRIPS, w, radius, bend);
        // Values at the strip's two edges, so shading and outline run smoothly
        // from one strip into the next.
        const half = (w / STRIPS / radius) * bend / 2;
        const [l, r] = [-half, half].map((d) => 1 - Math.cos(turn * DEG + p.angle + d));
        const dark = [l, r].map((v) => clamp01(v * 0.75 * Math.min(1, away * 2)).toFixed(3));
        const [cl, cr] = [l, r].map((v) => (v * TAPER * bend * h).toFixed(2));
        s.el.style.transform = `translateX(${p.x}px) translateZ(${p.z}px) rotateY(${p.angle}rad)`;
        s.el.style.opacity = fade;
        s.sharp.style.opacity = sharp;
        s.shade.style.background = `linear-gradient(90deg, rgb(23 69 90 / ${dark[0]}), rgb(23 69 90 / ${dark[1]}))`;
        s.el.style.clipPath = `polygon(0 ${cl}px, 100% ${cr}px, 100% ${h - cr}px, 0 ${h - cl}px)`;
      });
    });
    drawGlobe();
  }

  // The globe behind the pages, seen from the same camera so it turns with them.
  function drawGlobe() {
    const c = canvas.getContext('2d');
    const dpr = canvas.width / stage.clientWidth;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, stage.clientWidth, stage.clientHeight);

    const limit = 1 / (1 + CAMERA);          // cosine at the visible horizon
    const rim = radius * CAMERA * Math.sqrt(1 - limit * limit) / (CAMERA + 1 - limit);
    // On tall, narrow screens, enlarge the globe so it shows around the page.
    const zoom = Math.max(1, (h / 2 + 60) / rim);
    c.translate(stage.clientWidth / 2, cy);
    c.scale(zoom, zoom);
    const sea = c.createRadialGradient(-rim * 0.3, -rim * 0.35, rim * 0.1, 0, 0, rim);
    sea.addColorStop(0, '#9accdb');
    sea.addColorStop(0.7, '#4f95b0');
    sea.addColorStop(1, '#2b6a86');
    c.fillStyle = sea;
    c.beginPath();
    c.arc(0, 0, rim, 0, 7);
    c.fill();

    c.strokeStyle = 'rgba(255,255,255,.42)';
    c.lineWidth = 1 / zoom;
    const line = (point) => {
      c.beginPath();
      let down = false;
      for (let t = 0; t <= 1.0001; t += 1 / 72) {
        const [lat, lon] = point(t);
        const toward = Math.cos(lat) * Math.cos(lon);
        if (toward < limit) { down = false; continue; }
        const scale = radius * CAMERA / (CAMERA + 1 - toward);
        const x = Math.cos(lat) * Math.sin(lon) * scale, y = -Math.sin(lat) * scale;
        if (down) c.lineTo(x, y); else c.moveTo(x, y);
        down = true;
      }
      c.stroke();
    };
    // A line every 9 degrees repeats evenly within each 54-degree step.
    const spin = (-pos * STEP) % 9;
    for (let lon = -90; lon <= 90; lon += 9) line((t) => [(t - 0.5) * Math.PI, (lon + spin) * DEG]);
    for (let lat = -81; lat <= 81; lat += 9) line((t) => [lat * DEG, (t - 0.5) * Math.PI]);
  }

  function tick(now) {
    const dt = Math.max(0.001, Math.min(0.25, (now - last) / 1000));
    last = now;
    // Critically damped spring. Small steps keep it stable, and on a slow
    // device it still finishes on time.
    const steps = Math.ceil(dt / 0.008);
    for (let i = 0; i < steps; i++) {
      velocity += (90 * (target - pos) - 19 * velocity) * dt / steps;
      pos += velocity * dt / steps;
    }
    if (Math.abs(target - pos) < 0.0008 && Math.abs(velocity) < 0.01) { stop(); return; }
    render();
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    velocity = 0;
    // Same page, small number, so positions never grow without bound.
    pos = target = G.indexAt(target, n);
    render();
  }

  function turnTo(index) {
    target = G.shortestTarget(target, index, n);
    const page = pages[index];
    document.title = document.title.replace(/^.*?·/, page.title + ' ·');
    for (const a of links) {
      if (a.hash === '#' + page.name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    if (drag) return;
    if (calm.matches) {
      if (pos !== target) {
        stage.classList.remove('fading');
        void stage.offsetWidth;
        stage.classList.add('fading');
      }
      stop();
    } else if (pos !== target && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  // The address decides the page; everything else just changes the address.
  const current = () => G.indexFromHash(location.hash, names);
  function go(index) {
    if (index === current()) turnTo(index);
    else location.hash = names[index];
  }
  const step = (by) => go(G.indexAt(current() + by, n));

  addEventListener('hashchange', () => {
    const index = current();
    turnTo(index);
    status.textContent = pages[index].title;
  });

  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key) && document.activeElement === document.body) {
      pages[current()].el.focus({ preventScroll: true, focusVisible: false });
    }
  });

  // Drag and swipe. A mouse press on text or a link is left alone so that
  // selecting still works; touch can start anywhere.
  let swallowClick = false;
  stage.addEventListener('pointerdown', (e) => {
    swallowClick = false;
    if (drag || e.button !== 0) return;
    if (e.pointerType === 'mouse' && e.target.closest('.page :is(h1, p, a, li)')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false, time: e.timeStamp, speed: 0 };
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) <= Math.abs(dy)) { release(); return; }
      cancelAnimationFrame(frame);
      frame = 0;
      velocity = 0;
      drag.active = true;
      drag.from = pos;
      drag.start = Math.round(pos);
      drag.x = e.clientX;
      stage.setPointerCapture(e.pointerId);
      getSelection().removeAllRanges();
      return;
    }
    if (calm.matches) return;
    const reach = radius * STEP * DEG;       // surface distance between pages
    const next = Math.max(drag.start - 1, Math.min(drag.start + 1, drag.from - dx / reach));
    const dt = Math.max(1, e.timeStamp - drag.time) / 1000;
    drag.speed = drag.speed * 0.6 + ((next - pos) / dt) * 0.4;
    drag.time = e.timeStamp;
    pos = next;
    render();
  });
  function release(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag;
    drag = null;
    // Restart a spin that a press or cancelled drag interrupted.
    if (!d.active) { turnTo(current()); return; }
    swallowClick = true;
    if (calm.matches) {
      const dx = e.clientX - d.x;
      if (e.type === 'pointerup' && Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
      else turnTo(current());
      return;
    }
    const held = e.timeStamp - d.time > 90;
    velocity = held ? 0 : Math.max(-6, Math.min(6, d.speed));
    target = G.releaseTarget(d.start, pos, velocity);
    const index = G.indexAt(target, n);
    if (index !== current()) location.hash = names[index];
    turnTo(index);
    if (pos === target) stop();
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  stage.addEventListener('dragstart', (e) => e.preventDefault());

  stage.addEventListener('click', (e) => {
    if (swallowClick) { swallowClick = false; e.preventDefault(); e.stopPropagation(); return; }
    const bend = e.target.closest('.bend');
    if (bend) go(Number(bend.dataset.index));
  }, true);

  // Sideways trackpad swipes: one page per gesture, however long it coasts.
  let quiet = 0, travel = 0, spent = false;
  stage.addEventListener('wheel', (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    clearTimeout(quiet);
    quiet = setTimeout(() => { travel = 0; spent = false; }, 140);
    travel += e.deltaX;
    if (!spent && Math.abs(travel) > 40) { spent = true; step(Math.sign(travel)); }
  }, { passive: false });

  addEventListener('resize', layout);
  layout();
  turnTo(current());
})();
