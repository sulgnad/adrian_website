// Scattered grid; choosing an image gathers its project into a carousel.
(function () {
  const grid = document.querySelector('main');
  // Pages with class "rows" keep their order and each image's own shape.
  const fixed = document.body.classList.contains('rows');
  const viewer = document.querySelector('.viewer');
  const deck = viewer.querySelector('.deck');
  const projects = window.PROJECTS;

  function art(src, alt) {
    const el = document.createElement(src ? 'img' : 'i');
    if (src) { el.src = src; el.alt = alt; }
    else { el.className = 'ph'; el.textContent = alt; }
    return el;
  }

  const items = projects.flatMap((project) => {
    const list = typeof project.images === 'number' ? Array(project.images).fill(null) : project.images;
    return list.map((src, i) => ({ project, src, alt: project.title + ', ' + (i + 1) }));
  });
  // Shuffle so the arrangement changes on each visit.
  for (let i = fixed ? 0 : items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  const cells = items.map((item, i) => {
    const li = document.createElement('li');
    item.button = document.createElement('button');
    item.button.type = 'button';
    item.button.append(art(item.src, item.alt));
    item.button.addEventListener('click', () => open(item));
    li.append(item.button);
    document.querySelector(item.project.into || '.grid').append(li);
    const img = item.button.querySelector('img');
    if (fixed && img) img.addEventListener('load', () => {
      li.style.setProperty('--r', img.naturalWidth / img.naturalHeight);
      li.classList.toggle('wide', img.naturalWidth > img.naturalHeight);
    });
    return li;
  });

  // Squares of 1, 2 or 3 cells that together fill a rectangle with no gaps.
  function arrange(cols) {
    if (fixed) return;
    const n = cells.length;
    let threes = 0;
    while (threes < 2 && (n + 8 * threes) % 3) threes++;
    let twos = Math.round(n / 6);
    while ((n + 8 * threes + 3 * twos) % cols) twos++;
    const rows = (n + 8 * threes + 3 * twos) / cols;

    for (let attempt = 0; attempt < 2000; attempt++) {
      const left = [0, n - twos - threes, twos, threes]; // tiles left, by size
      const used = new Set(), spots = [];
      for (let at = 0; at < rows * cols; at++) {
        if (used.has(at)) continue;
        const r = Math.floor(at / cols), c = at % cols;
        const fits = [1, 2, 3].filter((s) => left[s] && c + s <= cols && r + s <= rows &&
          [...Array(s * s).keys()].every((k) => !used.has(at + Math.floor(k / s) * cols + (k % s))));
        let pick = Math.random() * fits.reduce((sum, s) => sum + left[s], 0);
        const size = fits.find((s) => (pick -= left[s]) < 0);
        if (!size) break;
        left[size]--;
        for (let k = 0; k < size * size; k++) used.add(at + Math.floor(k / size) * cols + (k % size));
        spots.push([r + 1, c + 1, size]);
      }
      if (used.size === rows * cols && spots.length === n) {
        spots.forEach(([r, c, s], i) => { cells[i].style.gridArea = `${r} / ${c} / span ${s} / span ${s}`; });
        return;
      }
    }
  }
  const phone = matchMedia('(max-width: 640px)');
  const fit = () => arrange(phone.matches ? 3 : 6);
  phone.addEventListener('change', fit);
  fit();

  let set = [], index = 0;

  function place() {
    set.forEach(({ slide }, i) => {
      let off = i - index;
      if (off > set.length / 2) off -= set.length;
      if (off < -set.length / 2) off += set.length;
      const far = Math.abs(off);
      slide.style.transform = `translateX(${off * 106}%) scale(${far ? 0.88 : 1})`;
      slide.style.zIndex = 10 - far;
      slide.style.opacity = far > 1 ? 0 : 1 - far * 0.55;
      slide.tabIndex = far ? -1 : 0;
    });
    viewer.querySelector('.count').textContent = index + 1 + ' of ' + set.length;
  }
  function step(by) {
    index = (index + by + set.length) % set.length;
    place();
  }

  function open(chosen) {
    set = items.filter((item) => item.project === chosen.project)
      .sort((a, b) => a.alt.localeCompare(b.alt, undefined, { numeric: true }));
    index = set.indexOf(chosen);
    for (const key of ['software', 'date', 'description']) viewer.querySelector('.' + key).textContent = chosen.project[key];
    viewer.querySelector('h2').textContent = chosen.project.title;
    deck.textContent = '';
    set.forEach((item, i) => {
      item.slide = document.createElement('button');
      item.slide.type = 'button';
      item.slide.append(art(item.src, item.alt));
      item.slide.addEventListener('click', () => { index = i; place(); });
      deck.append(item.slide);
    });
    viewer.showModal();
    // Start each slide where its thumbnail sits, then let them come together.
    for (const item of set) {
      const from = item.button.getBoundingClientRect(), to = item.slide.getBoundingClientRect();
      const x = from.left + from.width / 2 - to.left - to.width / 2;
      const y = from.top + from.height / 2 - to.top - to.height / 2;
      item.slide.style.transition = 'none';
      item.slide.style.transform = `translate(${x}px, ${y}px) scale(${from.width / to.width})`;
      item.button.style.visibility = 'hidden';
    }
    void deck.offsetWidth;
    for (const item of set) item.slide.style.transition = '';
    place();
    set[index].slide.focus();
  }

  viewer.addEventListener('close', () => { for (const item of set) item.button.style.visibility = ''; });
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  for (const b of viewer.querySelectorAll('[data-step]')) b.addEventListener('click', () => step(Number(b.dataset.step)));
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
  });
  // The row of slides follows a drag, then settles on the next or previous one.
  let startX = null, dragged = false;
  deck.addEventListener('pointerdown', (e) => { startX = e.clientX; dragged = false; });
  addEventListener('pointermove', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) dragged = true;
    deck.classList.add('dragging');
    deck.style.transform = `translateX(${dx}px)`;
  });
  function drop(e) {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    deck.classList.remove('dragging');
    deck.style.transform = '';
    if (e.type === 'pointerup' && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  }
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  deck.addEventListener('dragstart', (e) => e.preventDefault());
  deck.addEventListener('click', (e) => { if (dragged) { e.stopPropagation(); dragged = false; } }, true);

  // Clicking the blurred space closes the viewer.
  viewer.addEventListener('click', (e) => { if (e.target === viewer || e.target === deck) viewer.close(); });

  const TILT = 8; // degrees at the edges
  let active = null;

  function clear() {
    if (active) active.classList.remove('active');
    active = null;
  }
  function follow(e) {
    const cell = e.target.closest('.grid li');
    if (cell !== active) clear();
    if (!cell) return;
    active = cell;
    const box = cell.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    cell.style.setProperty('--ry', x * 2 * TILT + 'deg');
    cell.style.setProperty('--rx', -y * 2 * TILT + 'deg');
    cell.classList.add('active');
  }
  grid.addEventListener('pointermove', follow);
  grid.addEventListener('pointerdown', follow);
  grid.addEventListener('pointerleave', clear);
  grid.addEventListener('pointercancel', clear);
})();
