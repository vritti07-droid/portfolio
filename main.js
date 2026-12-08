/* Vritti Gaur · Portfolio · interactions */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* ---------- Reveal on enter (staggered 60ms) ---------- */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      if (e.target.matches('.dial')) countUp(e.target);
      revealIO.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });

  const groups = new Map();
  $$('[data-reveal]').forEach(el => {
    const parent = el.parentElement;
    const i = groups.get(parent) || 0;
    groups.set(parent, i + 1);
    el.style.setProperty('--d', `${Math.min(i, 6) * 60}ms`);
    revealIO.observe(el);
  });
  $$('.band, .bars').forEach(el => revealIO.observe(el));

  /* ---------- Dial count-up (real figures only) ---------- */
  function countUp(dial) {
    const v = $('.dial__value', dial);
    if (!v || reduced) return;
    const target = +v.dataset.count, pre = v.dataset.prefix || '', suf = v.dataset.suffix || '';
    const t0 = performance.now(), dur = 1100;
    const tick = now => {
      const p = clamp((now - t0) / dur);
      v.textContent = pre + Math.round(ease(p) * target) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Hero: layered planes on scroll + pointer ---------- */
  const hero = $('.hero');
  const scene = $('.scene');
  const panel = $('.hero__panel');
  let px = 0, py = 0, tx = 0, ty = 0;
  if (finePointer && !reduced && hero) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  }

  /* ---------- Method: sketch -> picture -> six-part strategy ---------- */
  const method = $('[data-method]');
  const stage = $('[data-stage]');
  const stack = $('.stack');
  const sheets = $$('.sheet');
  const anchors = sheets.map(sh => $('.sheet__anchor', sh));
  const caps = $$('.cap');
  const callouts = $$('.callout');
  const P = { draw: [0.0, 0.2], fill: [0.2, 0.42], explode: [0.46, 0.66], labels: [0.6, 0.84] };
  let activeLayer = -1;
  let lastState = null;

  function methodState(p) {
    return {
      draw: ease(clamp((p - P.draw[0]) / (P.draw[1] - P.draw[0]))),
      fillT: clamp((p - P.fill[0]) / (P.fill[1] - P.fill[0])),
      x: ease(clamp((p - P.explode[0]) / (P.explode[1] - P.explode[0]))),
      labels: clamp((p - P.labels[0]) / (P.labels[1] - P.labels[0])),
      cap: p < 0.24 ? 0 : p < 0.5 ? 1 : 2
    };
  }

  function layoutCallouts() {
    if (getComputedStyle($('.callouts')).display === 'none') return;
    const sr = stage.getBoundingClientRect();
    const pts = anchors.map(a => { const r = a.getBoundingClientRect(); return { x: r.left - sr.left, y: r.top - sr.top }; });
    const edge = Math.max(...sheets.map(sh => sh.getBoundingClientRect().right)) - sr.left;
    const colX = Math.min(edge + 40, sr.width - 250);
    const order = pts.map((q, i) => ({ i, y: q.y })).sort((a, b) => a.y - b.y);
    let prev = -Infinity;
    order.forEach(o => { o.y = Math.max(o.y - 16, prev + 54); prev = o.y; });
    order.forEach(o => {
      const c = callouts[o.i], a = pts[o.i];
      // the leader runs from the sheet's outer corner to the start of the label
      const lx = a.x - colX, ly = a.y - o.y, tx = -6, ty = 16;
      const dx = tx - lx, dy = ty - ly;
      c.style.transform = `translate(${colX.toFixed(1)}px, ${o.y.toFixed(1)}px)`;
      c.style.setProperty('--lx', `${lx.toFixed(1)}px`);
      c.style.setProperty('--ly', `${ly.toFixed(1)}px`);
      c.style.setProperty('--len', `${Math.hypot(dx, dy).toFixed(1)}px`);
      c.style.setProperty('--ang', `${Math.atan2(dy, dx).toFixed(4)}rad`);
    });
  }

  function applyMethod(s) {
    lastState = s;
    stack.style.setProperty('--x', s.x.toFixed(4));
    stack.style.setProperty('--draw', s.draw.toFixed(4));
    const canFocus = s.x > 0.95;
    sheets.forEach((sh, i) => {
      const f = ease(clamp(s.fillT * 1.7 - i * 0.14));
      sh.style.setProperty('--fill', f.toFixed(4));
      const on = canFocus && activeLayer === i;
      sh.style.setProperty('--lift', on ? '54px' : '0px');
      sh.classList.toggle('is-active', on);
      sh.classList.toggle('is-dim', canFocus && activeLayer > -1 && !on);
    });
    caps.forEach((c, i) => c.classList.toggle('is-on', i === s.cap));
    callouts.forEach((c, i) => {
      c.classList.toggle('is-on', s.labels > i / 6 + 0.02);
      c.classList.toggle('is-active', canFocus && activeLayer === i);
    });
    if (s.x > 0.02 && activeLayer === -1) layoutCallouts();
  }

  function methodProgress() {
    const r = method.getBoundingClientRect();
    return clamp(-r.top / (method.offsetHeight - window.innerHeight));
  }

  $$('[data-layer-btn]').forEach(b => {
    const i = +b.dataset.layerBtn;
    const set = v => { activeLayer = v; if (lastState) applyMethod(lastState); };
    b.addEventListener('pointerenter', () => set(i));
    b.addEventListener('pointerleave', () => set(-1));
    b.addEventListener('focus', () => set(i));
    b.addEventListener('blur', () => set(-1));
    b.addEventListener('click', () => set(activeLayer === i ? -1 : i));
  });

  if (reduced) {
    applyMethod({ draw: 1, fillT: 1, x: 1, labels: 1, cap: -1 });
    caps.forEach(c => c.classList.add('is-on'));
    window.addEventListener('resize', () => applyMethod(lastState));
  }

  /* ---------- Headlines: words rise ---------- */
  $$('[data-split]').forEach(el => {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map((w, i) => `<span class="w" aria-hidden="true" style="--wi:${i}"><span>${w}</span></span>`).join(' ');
    if (el.closest('.hero')) setTimeout(() => el.classList.add('is-in'), 250);
    else revealIO.observe(el);
  });

  /* ---------- Ticker: drifts on its own, speeds up with the scroll ---------- */
  const ticker = $('[data-ticker]');
  const track = $('[data-ticker-track]');
  if (ticker && track) {
    track.innerHTML += track.innerHTML;
    $$('li', track).forEach((li, k, all) => { if (k >= all.length / 2) li.setAttribute('aria-hidden', 'true'); });
    let off = 0, vel = 0, lastY = window.scrollY, lastT = performance.now(), visible = false;
    const run = now => {
      if (!visible || reduced) return;
      const dt = Math.min(64, now - lastT) / 1000; lastT = now;
      const dy = window.scrollY - lastY; lastY = window.scrollY;
      vel += (dy * 6 - vel) * 0.1;
      off -= (42 + Math.abs(vel)) * dt * (vel < -2 ? -1 : 1);
      const half = track.scrollWidth / 2;
      if (off <= -half) off += half;
      if (off > 0) off -= half;
      track.style.transform = `translate3d(${off.toFixed(1)}px,0,0)`;
      requestAnimationFrame(run);
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { lastT = performance.now(); requestAnimationFrame(run); }
    }).observe(ticker);
  }

  /* ---------- Pause hero ambient motion offscreen ---------- */
  if (hero) new IntersectionObserver(([e]) => hero.classList.toggle('is-paused', !e.isIntersecting)).observe(hero);

  /* ---------- Arcade interlude: a framed window that opens to full screen as you scroll ---------- */
  const arcade = $('[data-arcade]');
  const screenEl = $('[data-arcade-screen]');
  const frameEl = $('[data-arcade-frame]');
  const headEl = $('[data-arcade-head]');
  const keysEl = $('[data-arcade-keys]');
  const gameFrame = screenEl && $('iframe', screenEl);
  let gameReady = false, gameMode = 'menu', stageSeen = false, gameLive = false;
  const tell = msg => { try { gameFrame.contentWindow && gameFrame.contentWindow.postMessage(msg, '*'); } catch {} };
  const loadGame = () => {
    if (gameFrame.src) return;
    gameFrame.addEventListener('load', () => { arcade.classList.add('is-loaded'); gameReady = true; }, { once: true });
    gameFrame.src = gameFrame.dataset.arcadeSrc;
  };
  const GAME_KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    Space: 'nitro', ShiftLeft: 'nitro', ShiftRight: 'nitro', Enter: 'start', Escape: 'pause' };
  if (arcade) {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) loadGame(); }, { rootMargin: '100% 0px' }).observe(arcade);
    new IntersectionObserver(([e]) => {
      stageSeen = e.intersectionRatio >= 0.6;
      if (!e.isIntersecting) tell('vg:pause');
    }, { threshold: [0, 0.6, 1] }).observe(screenEl);
    window.addEventListener('message', e => {
      if (e.source !== gameFrame.contentWindow) return;
      const d = e.data || {};
      if (d.type === 'vg:mode') gameMode = d.mode;
      if (d.type === 'vg:scroll') { gameFrame.blur(); window.focus(); window.scrollBy({ top: d.dir * window.innerHeight * 0.5, behavior: reduced ? 'auto' : 'smooth' }); }
    });
    // Full screen and in view: W / Up / Enter start a race from the page, no click needed.
    // During a race every game key goes to the game, so arrows and Space don't scroll the page.
    window.addEventListener('keydown', e => {
      if (!gameReady || !stageSeen || !gameLive) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = GAME_KEYS[e.code]; if (!k) return;
      const racing = gameMode === 'race';
      if (!racing && !(k === 'up' || k === 'start')) return;
      e.preventDefault();
      if (!racing) gameFrame.focus();
      tell({ type: 'vg:key', key: k, down: true });
    });
    window.addEventListener('keyup', e => { const k = GAME_KEYS[e.code]; if (k && gameReady) tell({ type: 'vg:key', key: k, down: false }); });
  }
  function updateArcade() {
    if (!arcade) return;
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, r = arcade.getBoundingClientRect();
    const t = -r.top / vh;
    const e = reduced ? (t > 0.35 ? 1 : 0) : ease(clamp(t / 0.8));
    // the framed window before it opens
    const narrow = vw < 768;
    let w = narrow ? vw * 0.88 : Math.min(vw * 0.62, (vh - 300) * 16 / 9);
    let h = narrow ? Math.min(w * 1.15, vh - 330) : w * 9 / 16;
    if (narrow) w = Math.min(w, h / 1.0 * 0.95 + w * 0.05);
    const x0 = (vw - w) / 2, y0 = narrow ? vh - h - 70 : vh - h - Math.max(96, vh * 0.12);
    // interpolate to the full viewport
    const x = x0 * (1 - e), y = y0 * (1 - e), ww = w + (vw - w) * e, hh = h + (vh - h) * e;
    const clip = `inset(${y.toFixed(1)}px ${(vw - x - ww).toFixed(1)}px ${(vh - y - hh).toFixed(1)}px ${x.toFixed(1)}px)`;
    screenEl.style.setProperty('--clip', clip);
    frameEl.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${ww.toFixed(1)}px;height:${hh.toFixed(1)}px;--f:${(1 - e).toFixed(3)}`;
    headEl.style.opacity = Math.max(0, 1 - e * 1.8).toFixed(3);
    headEl.style.transform = `translateY(${(-e * 50).toFixed(1)}px)`;
    keysEl.style.opacity = Math.max(0, 1 - e * 2.2).toFixed(3);
    gameLive = e > 0.98;
    gameFrame.tabIndex = gameLive ? 0 : -1;
  }

  /* ---------- Folio (chapter index) ---------- */
  const folio = $('[data-folio]');
  const folioBtn = $('.folio__btn', folio);
  const folioMenu = $('#folio-menu');
  const folioNum = $('[data-folio-num]');
  const folioTitle = $('[data-folio-title]');
  const chapters = $$('[data-chapter]');
  let currentChapter = '';

  function setFolio(open) {
    folioBtn.setAttribute('aria-expanded', String(open));
    folioMenu.hidden = !open;
  }
  folioBtn.addEventListener('click', () => setFolio(folioMenu.hidden));
  folioMenu.addEventListener('click', e => { if (e.target.closest('a')) setFolio(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !folioMenu.hidden) { setFolio(false); folioBtn.focus(); } });
  document.addEventListener('click', e => { if (!folio.contains(e.target)) setFolio(false); });

  function updateFolio() {
    const mid = window.innerHeight * 0.4;
    let found = null;
    for (const c of chapters) {
      const r = c.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { found = c; break; }
    }
    const heroBottom = hero.getBoundingClientRect().bottom;
    folio.classList.toggle('is-hidden', heroBottom > window.innerHeight * 0.3 && !found);
    if (arcade) {
      const ar = arcade.getBoundingClientRect();
      folio.classList.toggle('is-arcade', ar.top < window.innerHeight * 0.5 && ar.bottom > window.innerHeight * 0.5);
    }
    const id = found ? found.dataset.chapter : '00';
    if (id !== currentChapter) {
      currentChapter = id;
      folioNum.textContent = id;
      folioTitle.textContent = found ? found.dataset.title : 'Cover';
      $$('a', folioMenu).forEach(a => a.setAttribute('aria-current', String(a.querySelector('span').textContent === id)));
    }
  }

  /* ---------- Single rAF loop ---------- */
  let ticking = false;
  function frame() {
    ticking = false;
    // hero
    if (hero && !reduced) {
      const hr = hero.getBoundingClientRect();
      const h = clamp(-hr.top / (hr.height * 0.9));
      px += (tx - px) * 0.08; py += (ty - py) * 0.08;
      scene.style.setProperty('--h', h.toFixed(4));
      scene.style.setProperty('--px', px.toFixed(4));
      scene.style.setProperty('--py', py.toFixed(4));
      panel.style.setProperty('--h', h.toFixed(4));
      if (Math.abs(tx - px) > 0.002 || Math.abs(ty - py) > 0.002) schedule();
    }
    // method
    if (method && !reduced) applyMethod(methodState(methodProgress()));
    updateArcade();
    updateFolio();
  }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  if (hero) hero.addEventListener('pointermove', schedule);
  schedule();

  /* ---------- Tabs (Practice data card) ---------- */
  const tabs = $$('[role="tab"]');
  function selectTab(tab, focus) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panelEl = document.getElementById(t.getAttribute('aria-controls'));
      panelEl.hidden = !on;
      if (on) { const b = $('.bars', panelEl); if (b) { b.classList.remove('is-in'); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('is-in'))); } }
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      let n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') n = tabs[0];
      if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* ---------- Studies filter ---------- */
  const chips = $$('.chip');
  const grid = $('[data-studies]');
  const items = $$('.study', grid);
  const status = $('[data-filter-status]');
  chips.forEach(chip => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    let n = 0;
    items.forEach(it => {
      const show = f === 'all' || it.dataset.tags.split(' ').includes(f);
      it.hidden = !show;
      if (show) { n++; it.classList.add('is-in'); }
    });
    grid.classList.toggle('is-filtered', f !== 'all');
    status.textContent = `Showing ${n} ${n === 1 ? 'study' : 'studies'}`;
  }));

  /* ---------- Study viewer ---------- */
  const STUDIES = {
    harry: {
      kicker: 'Case 01 · B2B & B2C strategy', title: 'Harry Styles', slides: 10,
      alt: ['Title slide', 'B2C channels', 'B2C key message', 'Persona: Olivia, the Devoted Dreamer', 'Persuasion and messaging: scarcity', 'Persuasion and messaging: belonging', "Harry's Runway digital platform", 'Convergences', 'Divergences', 'Value proposition'],
      body: [
        ['One brand, two audiences', 'Treating an artist as a brand with two very different buyers: fans who buy emotion, and businesses that buy return. I built the persona, the key message and the channel mix for the fan side.'],
        ['Persona', 'Olivia, the Devoted Dreamer: 22, marketing student, part-time worker, drawn to kindness and self-expression.'],
        ['Key message', '“Be unapologetically you. Find freedom and belonging in our safe space.”', 'quote'],
        ['Channels', 'Instagram and TikTok, a gated fan portal, YouTube, and live tours as the ultimate touchpoint.'],
        ['My idea: Harry’s Runway', 'A digital archive where fans submit concert outfits, earn a collectible badge and a plaque with their own designer’s note.'],
        ['The lesson', 'Dual-market brands switch the value proposition completely, then use the B2C community as the asset behind the B2B pitch.']
      ],
      credit: 'Group project with Marcela Navarro · Geneva Business School'
    },
    spotify: {
      kicker: 'Case 02 · Messaging architecture', title: 'Spotify', slides: 5,
      alt: ['Title slide', 'Hook message', 'Pillar message', 'Buyer personas: casual listeners and students', 'Buyer personas: aficionados and podcast enthusiasts'],
      body: [
        ['Hook message', '“Music and voices, anytime, everywhere.”', 'quote'],
        ['Three pillars', 'Variety: pop to classical, in many languages. Accessibility: any device, anywhere. User-friendly: podcast fans to daily listeners, on their terms.'],
        ['Four listeners', 'Music aficionados, podcast enthusiasts, casual listeners and students. One message, four reasons, each persona mapped to the two pillars that move them.']
      ],
      credit: 'Slides shown as presented · April 2025'
    },
    zomato: {
      kicker: 'Case 03 · Brand growth & voice', title: 'Zomato', slides: 5,
      alt: ['Title slide', 'USP chain', 'Timeline: growth in motion', 'Blinkit acquisition', 'Flirty push notifications'],
      body: [
        ['Menu aggregator to food-tech titan', 'How a restaurant-listing site became an ecosystem. The thread I traced: each step added a new reason to open the app and stay inside it.'],
        ['The chain behind the USP', 'Discovery, delivery, reviews, restaurant tools, supply chain.'],
        ['Milestones I mapped', '2008 Foodiebay · 2014 going global · 2021 historic IPO · 2022–23 Blinkit acquisition.'],
        ['Tone of voice as strategy', 'Personality over promotion: one line, one twist, and the app sounds like a friend, not an ad. Relatable first, shareable second.'],
        ['Takeaway', 'Tone of voice can be a growth lever, not just a style choice.', 'quote']
      ]
    },
    airbnb: {
      kicker: 'Case 04 · A/B test design', title: 'Airbnb', slides: 3,
      alt: ['Title slide', 'Why this matters and metrics to measure', 'A/B testing idea: version A and version B'],
      body: [
        ['A nudge for hesitant bookers', 'Combining urgency with an incentive nudges repeat viewers to book, with minimal design change.'],
        ['A · Control', 'Standard listing page. No urgency messages, no discounts.'],
        ['B · Variant', 'An urgency cue (“booked 5 times in 24 hours”) plus a booking incentive (“10% off by tonight”).'],
        ['Metrics', 'Primary: conversion rate, listing views to confirmed bookings. Secondary: time on page, bounce rate from listing, booking completion time.']
      ],
      credit: 'Slides shown as presented'
    },
    adobe: {
      kicker: 'Case 05 · Generative AI analysis', title: 'Adobe', slides: 4,
      alt: ['Title slide', 'How Adobe uses generative AI and the value created', 'Challenges and risks', 'Financial impact'],
      body: [
        ['Value created', 'Productivity through faster editing and creative workflows. Accessibility for people without deep software skills. Creativity, with AI as a supporting hand rather than a replacement.'],
        ['Risks', 'Competition from Canva, Figma, Midjourney and DALL·E. Copyright concerns about training data. Authenticity, and “template-looking” output.'],
        ['Financial impact', '$13B+', 'figure'],
        ['', 'Creative Cloud revenue, FY2023.']
      ],
      credit: 'Slides shown as presented'
    },
    upi: {
      kicker: 'Case 06 · Fintech, India', title: 'UPI', slides: 6,
      alt: ['Title slide', 'Growth of UPI, 2016 to 2026', 'Introduction: what is UPI', 'Timeline', 'Risks and harms', 'Lessons learned'],
      body: [
        ['What happens when payments open up', 'A study of India’s real-time payments system (instant, interoperable and close to zero cost) and what opening the market did to consumers, workers, innovation and risk.'],
        ['Facts', 'Launched in 2016 by NPCI. 1B+ monthly transactions by 2019. Real-time transfers 24/7 via QR code or UPI ID.'],
        ['Who won, who lost', 'Consumers gained faster, zero-cost payments. New agent and fintech jobs appeared while bank branches downsized. Risks: data-privacy gaps, local scams, and compliance failures such as the 2024 RBI restrictions on Paytm Payments Bank.'],
        ['Lesson', 'Copy the low-cost, inclusive model, but adapt it with strong data protection and competition oversight.', 'quote']
      ],
      credit: 'Group project with Luisa Jäcker & Bernardo Matias · Geneva Business School'
    },
    jovani: {
      kicker: 'Case 07 · Crisis management plan', title: 'Jovani Hotel', slides: 2,
      alt: ['Infectious fungus outbreak: pre-crisis, acute and post-crisis phases', 'Stakeholders map: internal, external, governmental'],
      body: [
        ['The scenario', 'A rare, contagious fungal outbreak linked to an international guest, two weeks before a new 5-star Madrid hotel opens. It tests both health protocols and brand trust.'],
        ['Pre-crisis', 'Rigorous hygiene, staff training, health surveillance.'],
        ['Acute phase', 'Seal affected areas, relocate guests, calm public updates.'],
        ['Post-crisis', 'Deep sanitation, staff care, and a trust-rebuilding campaign.'],
        ['Stakeholders mapped', 'Internal, external and governmental.']
      ],
      credit: 'Group project · deck credited to Rovena Berhami & Krševan Ivković · Geneva Business School'
    }
  };

  const viewer = $('[data-viewer]');
  const vImg = $('[data-v-img]'), vN = $('[data-v-n]'), vTotal = $('[data-v-total]');
  const vThumbs = $('[data-v-thumbs]'), vText = $('[data-v-text]');
  const vPrev = $('[data-v-prev]'), vNext = $('[data-v-next]');
  let cur = null, idx = 0, opener = null;
  const pad = n => String(n).padStart(2, '0');
  const src = (id, i) => `assets/studies/${id}-${i}.jpg`;

  function show(i) {
    const s = STUDIES[cur];
    idx = (i + s.slides) % s.slides;
    vImg.src = src(cur, idx);
    vImg.alt = `${s.title}, slide ${idx + 1}: ${s.alt[idx] || ''}`;
    vN.textContent = pad(idx + 1);
    $$('button', vThumbs).forEach((b, k) => b.setAttribute('aria-current', String(k === idx)));
    const active = vThumbs.children[idx];
    if (active) active.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    // preload neighbour
    const pre = new Image(); pre.src = src(cur, (idx + 1) % s.slides);
  }

  function openStudy(id, btn) {
    cur = id; opener = btn;
    const s = STUDIES[id];
    $('[data-v-kicker]').textContent = s.kicker;
    $('[data-v-title]').textContent = s.title;
    vTotal.textContent = pad(s.slides);
    vThumbs.innerHTML = '';
    for (let i = 0; i < s.slides; i++) {
      const li = document.createElement('li');
      li.innerHTML = `<button type="button" aria-label="Slide ${i + 1}: ${s.alt[i] || ''}"><img src="${src(id, i)}" alt="" loading="lazy" width="1280" height="720"></button>`;
      li.firstChild.addEventListener('click', () => show(i));
      vThumbs.appendChild(li);
    }
    vText.innerHTML = '';
    s.body.forEach(([h, t, kind]) => {
      if (h) { const h3 = document.createElement('h3'); h3.textContent = h; vText.appendChild(h3); }
      const p = document.createElement('p'); p.textContent = t; if (kind) p.className = kind; vText.appendChild(p);
    });
    if (s.credit) { const c = document.createElement('p'); c.className = 'viewer__credit'; c.textContent = s.credit; vText.appendChild(c); }
    const single = s.slides < 2;
    vPrev.disabled = single; vNext.disabled = single;
    show(0);
    viewer.showModal();
    $('[data-v-close]').focus();
  }

  $$('[data-open]').forEach(b => b.addEventListener('click', () => openStudy(b.dataset.open, b)));
  $$('.ecard__plate').forEach(pl => {
    const b = pl.closest('.ecard').querySelector('[data-open]');
    pl.style.cursor = 'pointer';
    pl.addEventListener('click', () => openStudy(b.dataset.open, b));
  });
  vPrev.addEventListener('click', () => show(idx - 1));
  vNext.addEventListener('click', () => show(idx + 1));
  $('[data-v-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', e => {
    if (e.target.closest('[role="tab"]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
  });
  viewer.addEventListener('close', () => { if (opener) opener.focus(); });
  // swipe on touch
  let sx = null;
  vImg.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  vImg.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
  });

  /* ---------- Copy email ---------- */
  const copyBtn = $('[data-copy]'), copyStatus = $('[data-copy-status]');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copy);
      copyStatus.textContent = 'Copied. Talk soon.';
    } catch {
      copyStatus.textContent = copyBtn.dataset.copy;
    }
  });
})();
