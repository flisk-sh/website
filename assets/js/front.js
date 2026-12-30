/* The English home page: the picture at the top, and the parts that draw themselves when they come into view.
   The page is complete without this file: every part of the example app then stands there as ready. */
(function () {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const script = document.currentScript;
  /* The translated home pages hand their words over in window.fliskWords (scripts/translate-home.mjs). */
  const t = (s) => (window.fliskWords && window.fliskWords[s]) || s;
  const wait = (ms) => new Promise((resolve) => { window.setTimeout(resolve, ms); });

  /* ---------- One command starts the parts. One breaks. The agent reads the log and fixes it. ---------- */
  function initStage() {
    const stage = document.getElementById('fr-stage');
    if (!stage) return;
    const NS = 'http://www.w3.org/2000/svg';
    const $ = (id) => document.getElementById(id);
    const svg = stage.querySelector('.fr-wires');
    const who = $('fr-who');
    const name = $('fr-name');
    const role = $('fr-role');
    const chip = $('fr-chip');
    const tile = $('fr-tile');
    const say = $('fr-say');
    const parts = Array.from(stage.querySelectorAll('.fr-part'));
    let mark = null;

    const addPath = () => {
      const path = document.createElementNS(NS, 'path');
      svg.append(path);
      return path;
    };
    const line = addPath();
    const wires = parts.map((part) => {
      const wire = addPath();
      wire.style.setProperty('--c', part.style.getPropertyValue('--c'));
      return wire;
    });

    function drawWires() {
      const frame = svg.getBoundingClientRect();
      const at = (el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left - frame.left, right: r.right - frame.left, bottom: r.bottom - frame.top, x: r.left - frame.left + r.width / 2, y: r.top - frame.top + r.height / 2 };
      };
      const from = at(who);
      const box = at(tile);
      const width = box.right - box.left;
      line.setAttribute('d', `M${from.right} ${from.y}L${box.left + width * 0.2} ${from.y}`);
      parts.forEach((part, i) => {
        const led = at(part.querySelector('.fr-led'));
        if (led.left > box.right - width * 0.25) { // beside the tile
          const x = box.right - width * 0.18;
          const bend = (led.left - x) * 0.55;
          wires[i].setAttribute('d', `M${x} ${box.y}C${x + bend} ${box.y} ${led.left - bend - 8} ${led.y} ${led.left - 8} ${led.y}`);
        } else { // under it, on a phone
          const x = led.left - 15;
          const y = box.bottom - width * 0.12;
          wires[i].setAttribute('d', `M${box.x} ${y}C${box.x} ${y + 40} ${x} ${y + 4} ${x} ${y + 58}L${x} ${led.y - 11}Q${x} ${led.y} ${x + 9} ${led.y}`);
        }
      });
    }
    new ResizeObserver(drawWires).observe(stage);
    if (document.fonts) document.fonts.ready.then(drawWires);

    /* A short bright dash that runs along a wire, or back along it. */
    function send(path, colour, ms, back) {
      if (calm.matches) return Promise.resolve();
      return new Promise((done) => {
        const length = path.getTotalLength();
        const dash = addPath();
        const size = 34;
        const start = performance.now();
        dash.setAttribute('class', 'fr-dash');
        dash.setAttribute('d', path.getAttribute('d'));
        dash.style.setProperty('--c', colour);
        dash.style.strokeDasharray = `${size} ${length + size}`;
        const step = (now) => {
          const t = Math.min(1, Math.max(0, now - start) / ms);
          const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
          if (t === 1) { dash.remove(); done(); return; }
          dash.style.strokeDashoffset = size - (back ? 1 - eased : eased) * (length + size);
          requestAnimationFrame(step);
        };
        step(start);
      });
    }

    function set(i, state) {
      const words = { off: 'stopped', wait: 'starting', ok: 'ready', bad: 'failing' };
      parts[i].className = `fr-part is-${state}`;
      parts[i].querySelector('.fr-state').textContent = t(words[state]);
      wires[i].setAttribute('class', state === 'ok' ? 'is-on' : state === 'bad' ? 'is-bad' : '');
    }
    function tell(strong, rest, bad) {
      const b = document.createElement('b');
      b.textContent = t(strong);
      say.replaceChildren(b, ` ${t(rest)}`);
      say.classList.toggle('is-bad', Boolean(bad));
    }
    function type(actor, command, bad) {
      name.textContent = t(actor);
      role.textContent = actor === 'You' ? t('or your agent') : 'Claude Code';
      chip.textContent = command;
      chip.classList.toggle('is-bad', Boolean(bad));
      who.classList.toggle('is-bad', Boolean(bad));
    }
    async function press() {
      if (calm.matches) return;
      who.classList.add('is-hit');
      await wait(110);
      who.classList.remove('is-hit');
      chip.classList.add('is-hit');
      window.setTimeout(() => chip.classList.remove('is-hit'), 420);
      await send(line, 'var(--acc)', 480);
      if (mark) mark.kick();
    }

    const all = parts.length;
    const allReady = () => tell(t('{0} of {0} ready').replaceAll('{0}', all), 'in this example. Tap a part to break it.');
    let run = 0; // bumped by every tap, so that an older run stops

    async function start(live) {
      parts.forEach((_, i) => set(i, 'off'));
      type('You', 'flisk up');
      tell('$ flisk up', 'starts every part');
      await press();
      await Promise.all(parts.map(async (part, i) => {
        await wait(150 + i * 130);
        if (!live()) return;
        set(i, 'wait');
        await send(wires[i], part.style.getPropertyValue('--c'), 520);
        if (live()) set(i, 'ok');
      }));
      if (live()) allReady();
    }

    async function breakAndFix(i, live) {
      const part = parts[i];
      const id = part.dataset.id;
      parts.forEach((_, n) => set(n, n === i ? 'bad' : 'ok'));
      if (mark) mark.tone(true);
      type('Your agent', 'flisk logs', true);
      tell(`${id}:`, part.dataset.bad, true);
      await wait(1300);
      if (!live()) return;
      await send(wires[i], 'var(--bad)', 620, true);
      await send(line, 'var(--bad)', 480, true);
      await wait(700);
      if (!live()) return;
      tell('Your agent', `${t('reads the log, fixes the cause and restarts')} ${id}`);
      type('Your agent', `flisk restart ${id}`);
      set(i, 'wait');
      await press();
      if (!live()) return;
      if (mark) mark.tone(false);
      await send(wires[i], part.style.getPropertyValue('--c'), 620);
      await wait(calm.matches ? 900 : 200);
      if (!live()) return;
      set(i, 'ok');
      allReady();
    }

    async function play(first) {
      run += 1;
      const id = run;
      const live = () => run === id;
      let next = first;
      if (next < 0) {
        await start(live);
        next = 1; // the API, the case in the recorded run further down
        await wait(2600);
      }
      while (live()) {
        while (live() && (document.hidden || !onScreen)) await wait(400);
        if (!live()) return;
        await breakAndFix(next, live);
        if (calm.matches) return;
        next = (next + 4) % all;
        await wait(3600);
      }
    }

    let onScreen = true;
    new IntersectionObserver((seen) => { onScreen = seen.at(-1).isIntersecting; }).observe(stage);
    parts.forEach((part, i) => part.addEventListener('click', () => play(i)));

    drawWires();
    parts.forEach((_, i) => set(i, 'ok'));
    if (!calm.matches) play(-1);

    /* The flat icon stands there until the 3D mark is ready, and stays when the browser asks to save data. */
    const load = (src) => new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });
    async function initMark() {
      if (navigator.connection && navigator.connection.saveData) return;
      try {
        await load(script.dataset.three);
        await load(script.dataset.mark);
      } catch { return; }
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      tile.append(canvas);
      mark = window.fliskMark(canvas, calm);
      if (mark) tile.classList.add('is-3d');
      else canvas.remove();
    }
    if (document.readyState === 'complete') initMark();
    else window.addEventListener('load', initMark);
  }

  /* ---------- Counts and bars, once, when they come into view ---------- */
  function initMotion() {
    if (calm.matches || !('IntersectionObserver' in window)) return;
    const count = (el) => {
      const goal = Number(el.textContent);
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, Math.max(0, now - start) / 900);
        el.textContent = Math.round(goal * (1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const watch = new IntersectionObserver((seen) => {
      seen.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
        watch.unobserve(target);
        target.classList.add('is-seen');
        if ('count' in target.dataset) count(target);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('[data-count], .fr-chart').forEach((el) => watch.observe(el));
    document.body.classList.add('is-moving');
  }

  initStage();
  initMotion();
})();
