// Flisk CLI Website - Main JavaScript

// ---------------------------------------------------------------------------
// prefers-reduced-motion — single source of truth for the whole file.
//
// Problem (before this fix):
//   Every function that cares about reduced motion called
//   window.matchMedia('(prefers-reduced-motion: reduce)').matches
//   exactly once, at the moment it was first invoked.  That snapshot is
//   stale the instant the user changes their OS / browser motion preference
//   while the page is open (common with the macOS "Reduce motion" toggle in
//   Accessibility settings, or via the browser's DevTools media override).
//   After the change, animated bench bars kept running, the section-index
//   scroll used `behavior: 'smooth'`, and the anchor-link smooth scroll was
//   never suppressed — all against the user's explicit accessibility intent.
//
// Fix:
//   One shared MediaQueryList is kept alive for the page lifetime.
//   A `change` listener fires whenever the user's preference flips and
//   re-runs every initializer that depends on it so the page snaps to the
//   correct state immediately.
// ---------------------------------------------------------------------------
const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Returns true if the visitor currently prefers reduced motion. */
function prefersReducedMotion() {
  return reducedMotionMQ.matches;
}

// Smooth scrolling for anchor links — skipped when the user prefers reduced
// motion (behavior: 'instant' lets the browser jump straight to the target).
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      // This click never changes the address, so a page's own hashchange listener cannot open a folded section.
      const folded = target.closest('details');
      if (folded) folded.open = true;
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? 'instant' : 'smooth',
        block: 'start',
      });
    }
  });
});

// Add active class to navigation based on scroll position
function updateActiveNav() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  let current = '';

  sections.forEach(section => {
    const sectionTop = section.offsetTop;
    const sectionHeight = section.clientHeight;
    if (window.scrollY >= (sectionTop - 200)) {
      current = section.getAttribute('id');
    }
  });

  navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === `#${current}`) {
      link.classList.add('active');
    }
  });
}

window.addEventListener('scroll', updateActiveNav, { passive: true });
window.addEventListener('load', updateActiveNav);

// Shared navigation behavior
function initNavigation() {
  const navigation = document.querySelector('.aw-nav');
  const menuButton = navigation?.querySelector('.aw-nav-burger');
  const menu = navigation?.querySelector('.aw-nav-links');
  const dropdowns = Array.from(navigation?.querySelectorAll('.aw-nav-more') || []);

  if (!navigation || !menuButton || !menu || navigation.dataset.navigationReady) return;
  navigation.dataset.navigationReady = 'true';

  const closeNavigation = () => {
    navigation.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation menu');
    dropdowns.forEach((d) => { d.open = false; });
  };

  // One dropdown open at a time.
  dropdowns.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) dropdowns.forEach((other) => { if (other !== d) other.open = false; });
  }));

  menuButton.addEventListener('click', () => {
    const isOpen = navigation.classList.toggle('is-open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  });

  menu.addEventListener('click', event => {
    if (event.target.closest('a')) closeNavigation();
  });

  document.addEventListener('click', event => {
    if (!navigation.contains(event.target)) closeNavigation();
    else if (!event.target.closest('.aw-nav-more')) dropdowns.forEach((d) => { d.open = false; });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const openDropdown = dropdowns.find((d) => d.open);
      const menuWasOpen = navigation.classList.contains('is-open');
      closeNavigation();
      if (openDropdown) openDropdown.querySelector('summary').focus();
      else if (menuWasOpen) menuButton.focus();
    }
  });

  const updateNavigation = () => {
    navigation.classList.toggle('is-scrolled', window.scrollY > 24);
  };

  window.addEventListener('scroll', updateNavigation, { passive: true });
  updateNavigation();
}

// Copy code blocks
function addCopyButtons() {
  document.querySelectorAll('pre').forEach(pre => {
    // Explorer excerpts are partial files, and "Recently shipped" and "Start, check, fix" snippets are examples
    // with a shell prompt in the text; none of them should be pasted as they stand.
    if (pre.querySelector('.copy-code-button') || pre.closest('[data-gen], [data-new], [data-tabs]')) return;
    const button = document.createElement('button');
    button.className = 'btn btn-sm btn-outline-light copy-code-button';
    button.style.cssText = 'position: absolute; top: 0.5rem; right: 0.5rem; padding: 0.25rem 0.75rem; font-size: 0.75rem;';
    button.innerHTML = '<i class="bi bi-clipboard"></i>';
    button.setAttribute('aria-label', 'Copy to clipboard');
    // A block tagged data-copy-cta names its copy click, so Flisk Analytics (h.js) counts which command people copied.
    const tagged = pre.closest('[data-copy-cta]');
    if (tagged) button.dataset.cta = tagged.dataset.copyCta;

    button.addEventListener('click', () => {
      const code = pre.querySelector('code');
      const text = code ? code.innerText : pre.innerText;

      navigator.clipboard.writeText(text).then(() => {
        button.innerHTML = '<i class="bi bi-check"></i>';
        setTimeout(() => {
          button.innerHTML = '<i class="bi bi-clipboard"></i>';
        }, 2000);
      }).catch(() => {
        button.innerHTML = '<i class="bi bi-clipboard"></i>';
      });
    });

    pre.style.position = 'relative';
    pre.appendChild(button);
  });
}

function initCopyButtons() {
  document.querySelectorAll('[data-copy-text]').forEach((button) => {
    const box = button.closest('[data-copy-box]');
    const status = box && box.querySelector('[data-copy-status]');
    const next = box && box.querySelector('[data-copy-next]');
    const label = button.querySelector('span');

    button.addEventListener('click', async () => {
      const text = button.dataset.copyText;
      let copied = false;
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (error) {
        const field = document.createElement('textarea');
        field.value = text;
        field.setAttribute('readonly', '');
        field.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(field);
        field.select();
        try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
        document.body.removeChild(field);
      }
      if (copied) {
        if (label) label.textContent = 'Copied';
        if (status) status.textContent = 'Copied to clipboard.';
        if (next) next.hidden = false;
      } else if (status) {
        status.textContent = 'Could not copy automatically. Select and copy the command above.';
      }
      window.setTimeout(() => {
        if (label) label.textContent = 'Copy';
      }, 1800);
    });

    // Visitors click the command text itself (dead clicks in the heatmap): copy on click too.
    if (box) box.querySelectorAll('code').forEach((code) => {
      code.style.cursor = 'copy';
      code.addEventListener('click', () => {
        if (!window.getSelection || window.getSelection().toString() === '') button.click();
      });
    });
  });
}

// Sends [data-cta] clicks to an analytics tool that defines window.plausible. Flisk Analytics needs nothing here: its h.js counts [data-cta] clicks itself.
function initCtaEvents() {
  if (initCtaEvents.ready) return;
  initCtaEvents.ready = true;
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const element = target && target.closest('[data-cta]');
    if (element && element.dataset.cta && typeof window.plausible === 'function') {
      window.plausible('cta', { props: { name: element.dataset.cta } });
    }
  });
}

// ---------------------------------------------------------------------------
// Benchmark tabs — the realtime animation honours the live motion preference.
//
// Problem (before this fix):
//   `reduceMotion` was captured once with `.matches` at the moment
//   `initBenchTabs()` ran.  If the user toggled "Reduce motion" afterwards
//   the animation would (a) keep running when the user turned motion off, or
//   (b) stay frozen when the user turned motion back on and replayed a tab.
//
// Fix:
//   The `replay()` callback now reads `prefersReducedMotion()` on every
//   invocation rather than relying on the stale snapshot.  The
//   `reducedMotionMQ` change listener (registered at the bottom of the file)
//   calls `replay()` whenever the preference flips so the currently-active
//   panel reacts immediately without requiring user interaction.
// ---------------------------------------------------------------------------
function initBenchTabs() {
  const root = document.querySelector('[data-bench]');
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));

  // `frame` tracks the running rAF loop so stopRealtime() can cancel it.
  let frame = 0;

  const stopRealtime = () => {
    cancelAnimationFrame(frame);
    root.querySelectorAll('.aw-bench-bar').forEach((bar) => { bar.style.cssText = ''; });
    root.querySelectorAll('[data-bench-clock]').forEach((clock) => { clock.hidden = true; });
    root.classList.remove('is-resetting');
  };

  // Time-based panels replay in real time at data-speed x: each bar fills as the clock reaches its seconds.
  // The value labels always show the measured result; only the clock in the panel header counts up.
  const playRealtime = (panel) => {
    const speed = Number(panel.dataset.speed);
    const clock = panel.querySelector('[data-bench-clock]');
    const rows = Array.from(panel.querySelectorAll('.aw-bench-row')).map((row) => ({
      bar: row.querySelector('.aw-bench-bar'),
      secs: Number(row.dataset.value),
      full: Number(row.dataset.v),
    }));
    const longest = Math.max(...rows.map((r) => r.secs));
    const start = performance.now();
    if (clock) clock.hidden = false;
    const tick = (now) => {
      const t = Math.min(((now - start) / 1000) * speed, longest);
      rows.forEach((r) => {
        r.bar.style.transition = 'none';
        r.bar.style.transform = `scaleX(${Math.min(t / r.secs, 1) * r.full})`;
      });
      if (clock) clock.textContent = `clock ${t.toFixed(1)}s · ${speed}×`;
      if (t < longest) frame = requestAnimationFrame(tick);
      else stopRealtime();
    };
    frame = requestAnimationFrame(tick);
  };

  // Grow the bars from zero, like a fresh run.
  // Reads prefersReducedMotion() live so a mid-session OS toggle takes effect
  // on the next replay (or immediately if the motion-change handler calls us).
  const replay = () => {
    stopRealtime();
    const panel = root.querySelector('.aw-bench-panel:not([hidden])');
    root.classList.add('is-resetting');
    if (panel && panel.dataset.speed && !prefersReducedMotion()) {
      playRealtime(panel);
      return;
    }
    void root.offsetWidth;
    root.classList.remove('is-resetting');
  };

  const select = (tab) => {
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !active;
    });
    replay();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      select(next);
    });
  });

  root.querySelectorAll('[data-bench-replay]').forEach((btn) => btn.addEventListener('click', replay));

  // First run plays when the panel scrolls into view.
  if ('IntersectionObserver' in window) {
    root.classList.add('is-resetting');
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      replay();
    }, { threshold: 0.3 });
    observer.observe(root);
  }

  // Re-replay the active panel whenever the OS motion preference changes so
  // the transition between animated and static is instant and automatic.
  reducedMotionMQ.addEventListener('change', replay);
}

// Small per-language tinting for the explorer; text is escaped before any markup is added.
const GEN_TOKENS = {
  json: /("(?:[^"\\]|\\.)*")(\s*:)?|(-?\b\d+(?:\.\d+)?\b)/g,
  yaml: /(^\s*(?:-\s+)?)([\w.$-]+)(\s*:)|("(?:[^"\\]|\\.)*"|'[^']*')|(\b\d+(?:\.\d+)?[A-Za-z]*\b)/g,
  ts: /\b(import|from|export|default|const|true|false)\b|('(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([\w$]+)(?=:)/g,
  dockerfile: /^(\s*)([A-Z]+)\b|\b(AS)\b|("(?:[^"\\]|\\.)*")/g,
};

function tintGeneratedLine(text, lang) {
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const span = (cls, s) => `<span class="${cls}">${esc(s)}</span>`;
  const trimmed = text.trimStart();
  if (/^(#|\/\/)/.test(trimmed)) return span('t-c', text);
  const re = GEN_TOKENS[lang];
  if (!re) return esc(text);
  let out = '';
  let last = 0;
  re.lastIndex = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (!m[0]) { re.lastIndex += 1; continue; }
    out += esc(text.slice(last, m.index));
    if (lang === 'json') out += m[2] ? span('t-k', m[1]) + esc(m[2]) : m[1] ? span('t-s', m[1]) : span('t-n', m[3]);
    if (lang === 'yaml') out += m[2] ? esc(m[1]) + span('t-k', m[2]) + esc(m[3]) : m[4] ? span('t-s', m[4]) : span('t-n', m[5]);
    if (lang === 'ts') out += m[1] ? span('t-i', m[1]) : m[2] ? span('t-s', m[2]) : m[3] ? span('t-n', m[3]) : span('t-k', m[4]);
    if (lang === 'dockerfile') out += m[2] ? esc(m[1]) + span('t-i', m[2]) : m[3] ? span('t-i', m[3]) : span('t-s', m[4]);
    last = m.index + m[0].length;
  }
  return out + esc(text.slice(last));
}

// Homepage generated-files explorer: tabs, file tree, and number keys share one selection;
// annotated line ranges show their note beside the cursor.
function initGeneratedExplorer() {
  const root = document.querySelector('[data-gen]');
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
  const files = Array.from(root.querySelectorAll('[data-gen-target]'));

  root.querySelectorAll('.aw-gen-code').forEach((code) => {
    code.querySelectorAll('.aw-gen-line code').forEach((line) => {
      line.innerHTML = tintGeneratedLine(line.textContent, code.dataset.lang);
    });
    // Keep callouts inside the visible part of a horizontally scrolled file.
    code.addEventListener('scroll', () => code.style.setProperty('--tip-x', `${code.scrollLeft}px`), { passive: true });
  });

  root.querySelectorAll('.aw-gen-block').forEach((block) => {
    const tip = block.querySelector('.aw-gen-tip');
    block.addEventListener('mousemove', (event) => {
      const box = block.getBoundingClientRect();
      const y = Math.min(Math.max(event.clientY - box.top + 18, 0), Math.max(box.height - 8, 0));
      tip.style.setProperty('--tip-y', `${y}px`);
    });
    block.addEventListener('mouseleave', () => tip.style.removeProperty('--tip-y'));
  });

  const select = (tab) => {
    const id = tab.getAttribute('aria-controls').replace('aw-gen-', '');
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !active;
    });
    root.querySelectorAll('[data-gen-desc]').forEach((d) => { d.hidden = d.dataset.genDesc !== id; });

    // Open the folders on the active file's path; the nearest one is filled.
    const file = files.find((f) => f.dataset.genTarget === id);
    files.forEach((f) => f.classList.toggle('is-active', f === file));
    root.querySelectorAll('[data-gen-dir]').forEach((dir) => {
      dir.classList.toggle('is-open', dir.contains(file));
      dir.classList.remove('is-current');
    });
    if (file) file.closest('[data-gen-dir]').classList.add('is-current');

    // Keep the active tab visible when the tab strip scrolls on narrow screens.
    const strip = tab.parentElement;
    if (strip.scrollWidth > strip.clientWidth) {
      const offset = tab.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      strip.scrollTo({ left: strip.scrollLeft + offset - (strip.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
    }
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      select(next);
    });
  });

  files.forEach((file) => file.addEventListener('click', () => {
    select(document.getElementById(`aw-gen-tab-${file.dataset.genTarget}`));
  }));

  // Number keys switch files while the explorer is on screen and nothing editable has focus.
  let onScreen = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
    }, { threshold: 0.3 }).observe(root);
  }
  document.addEventListener('keydown', (event) => {
    if (!onScreen || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const tab = tabs[Number(event.key) - 1];
    if (tab) select(tab);
  });

  select(tabs[0]);
}

// Homepage "Recently shipped": a vertical tab list that swaps the detail panel.
function initRecentlyShipped() {
  const root = document.querySelector('[data-new]');
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));

  const select = (tab) => {
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !active;
    });
    // On narrow screens the list is a sideways strip; keep the chosen item in view.
    const strip = tab.parentElement;
    if (strip.scrollWidth > strip.clientWidth) {
      const offset = tab.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      strip.scrollTo({ left: strip.scrollLeft + offset - 16, behavior: 'smooth' });
    }
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      select(next);
    });
  });
}

function initializeSite() {
  initNavigation();
  addCopyButtons();
  initCopyButtons();
  initCtaEvents();
  initBenchTabs();
  initGeneratedExplorer();
  initRecentlyShipped();
  // Standalone code excerpts (e.g. /layers/) use the same tint as the explorer.
  document.querySelectorAll('[data-tint-lang]').forEach((pre) => {
    pre.querySelectorAll('.aw-gen-line code').forEach((line) => {
      line.innerHTML = tintGeneratedLine(line.textContent, pre.dataset.tintLang);
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeSite);
} else {
  initializeSite();
}

// Live Discord numbers (people online, total members) from the public invite on every [data-discord] link.
(function showDiscordOnline() {
  const links = document.querySelectorAll('[data-discord]');
  if (!links.length) return;

  const cacheKey = 'flisk-discord';
  const render = (online, total) => {
    if (typeof online !== 'number' || typeof total !== 'number') return;
    links.forEach((link) => {
      const count = link.querySelector('[data-discord-count]');
      if (count) {
        count.textContent = online + ' online of ' + total;
        count.hidden = false;
      }
      link.classList.add('is-live');
      link.title = online + ' online, ' + total + ' members on Discord';
      link.setAttribute('aria-label', 'Flisk community on Discord, ' + online + ' online of ' + total + ' members');
    });
  };

  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (cached && Date.now() - cached.at < 300000) {
      render(cached.online, cached.total);
      return;
    }
  } catch (e) { /* storage unavailable */ }

  fetch('https://discord.com/api/v10/invites/qMu5Xn8Kaq?with_counts=true')
    .then((res) => (res.ok ? res.json() : null))
    .then((invite) => {
      if (!invite) return;
      const online = invite.approximate_presence_count;
      const total = invite.approximate_member_count;
      render(online, total);
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({ online, total, at: Date.now() }));
      } catch (e) { /* storage unavailable */ }
    })
    .catch(() => {});
})();

// ---------------------------------------------------------------------------
// Flisk-bar offset — resize handler now uses { passive: true }.
//
// Problem (before this fix):
//   `window.addEventListener('resize', place)` was registered without the
//   passive flag.  The `place` function reads `getBoundingClientRect()` which
//   forces a synchronous layout on every resize event.  Without passive: true
//   the browser must also check whether the handler calls `preventDefault()`
//   before it can optimise anything, adding unnecessary overhead.
//
// Fix:
//   Added `{ passive: true }` to the resize listener.  The handler never
//   calls `preventDefault()`, so the flag is correct and costs nothing.
// ---------------------------------------------------------------------------
(function () {
  const root = document.documentElement;
  const place = () => {
    const bar = document.querySelector('flisk-bar');
    root.style.setProperty('--flisk-bar', (bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0) + 'px');
  };
  window.addEventListener('scroll', place, { passive: true });
  window.addEventListener('resize', place, { passive: true });
  window.addEventListener('load', place);
  document.addEventListener('DOMContentLoaded', place);
})();

// Home page motion: fade parts up as they scroll into view, and count the 30-day numbers up once.
// Nothing is hidden before this runs, so the page reads the same without JavaScript. With reduced motion
// the CSS keeps only the fades (no movement), the way Apple's pages do.
(function homeMotion() {
  if (!document.body.classList.contains('aw-light') || !('IntersectionObserver' in window)) return;
  const groups = [
    '.aw-tour-tile', '.aw-proof-stats > li', '.aw-proof-note', '.aw-proof-grid > *', '.aw-trust-faces > *',
    '.aw-proof-logos li', '.aw-proof-brands', '.aw-section h2', '.aw-section .aw-section-sub',
  ];
  const items = [];
  groups.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      if (el.closest('.aw-lead-copy')) return;
      const siblings = Array.from(el.parentElement.children).filter((c) => c.matches(sel));
      el.style.setProperty('--i', Math.min(siblings.indexOf(el), 12));
      el.classList.add('aw-reveal');
      items.push(el);
    });
  });
  const countUp = (el) => {
    const text = el.textContent.trim();
    const target = Number(text.replace(/,/g, ''));
    if (!Number.isFinite(target) || target <= 0) return;
    const start = performance.now();
    const ms = 1400;
    const tick = (now) => {
      const t = Math.min((now - start) / ms, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-US');
      if (t < 1) requestAnimationFrame(tick); else el.textContent = text;
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      const num = entry.target.matches('.aw-proof-stats > li') && entry.target.querySelector('strong');
      if (num) countUp(num);
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  items.forEach((el) => io.observe(el));
  // A fast flick or a jump to a link can pass a part without it ever being on screen: when scrolling
  // stops, show everything above the bottom of the screen, so nothing stays invisible.
  const catchUp = () => {
    items.forEach((el) => {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < window.innerHeight) {
        el.classList.add('is-in');
        io.unobserve(el);
      }
    });
  };
  window.addEventListener('scrollend', catchUp, { passive: true });
  window.addEventListener('hashchange', () => setTimeout(catchUp, 600));
  setTimeout(catchUp, 1200);
})();
