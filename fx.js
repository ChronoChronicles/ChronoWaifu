/* ChronoWaifu — fx.js : moteur de finition visuelle (GSAP + particules canvas).
   Non intrusif : observe l'écran Agence et anime les éléments qui apparaissent. */
(function () {
  'use strict';
  const G = () => window.gsap;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GOLD = ['#F0D9A4', '#E3C58F', '#D4AC66', '#FFF3CF'];
  const KIND = {
    coins:   { n: 22, col: GOLD, g: 900, v: [260, 620], life: [0.9, 1.5], sz: [4, 8], shape: 'coin', up: 0.85 },
    sparks:  { n: 16, col: GOLD, g: 300, v: [120, 380], life: [0.4, 0.8], sz: [1.5, 3.2], shape: 'dot', up: 0 },
    stars:   { n: 14, col: ['#FFF3CF', '#F0D9A4', '#fff'], g: 60, v: [80, 260], life: [0.7, 1.3], sz: [5, 11], shape: 'star', up: 0.3 },
    conf:    { n: 40, col: ['#F0D9A4', '#9CC9AE', '#B9ADCB', '#EE8A97', '#8EA7E9'], g: 520, v: [220, 560], life: [1.1, 1.9], sz: [4, 8], shape: 'rect', up: 0.8 },
    heart:   { n: 10, col: ['#EE8A97', '#F6B3BE'], g: -80, v: [40, 140], life: [0.9, 1.5], sz: [8, 14], shape: 'heart', up: 0 }
  };
  let cv, cx, parts = [], raf = 0, last = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function ensureCanvas() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.id = 'cwfx';
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999';
    document.body.appendChild(cv); cx = cv.getContext('2d'); _size(); addEventListener('resize', _size);
  }
  function _size() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function burst(x, y, kind = 'sparks', mult = 1) {
    if (reduce) return; const k = KIND[kind] || KIND.sparks; ensureCanvas();
    const n = Math.round(k.n * mult);
    for (let i = 0; i < n; i++) {
      const a = k.up ? -Math.PI / 2 + rnd(-1, 1) * (1.3 - k.up * 0.5) : rnd(0, Math.PI * 2); const v = rnd(k.v[0], k.v[1]);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: k.g, life: 0, max: rnd(k.life[0], k.life[1]), sz: rnd(k.sz[0], k.sz[1]), c: k.col[(Math.random() * k.col.length) | 0], shape: k.shape, rot: rnd(0, 6.28), vr: rnd(-8, 8), sx: Math.random() });
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(_tick); }
  }
  function burstEl(el, kind, mult) { if (!el) return; const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, kind, mult); }
  function _tick(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life < p.max);
    for (const p of parts) {
      p.life += dt; p.vy += p.g * dt; p.vx *= 0.992; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const k = p.life / p.max; const al = k < 0.15 ? k / 0.15 : 1 - Math.pow((k - 0.15) / 0.85, 2);
      cx.save(); cx.globalAlpha = Math.max(0, al); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c;
      if (p.shape === 'coin') { const w = Math.abs(Math.cos(p.rot * 1.4)) * p.sz + 0.8; cx.shadowColor = '#E3C58F'; cx.shadowBlur = 6; cx.beginPath(); cx.ellipse(0, 0, w, p.sz, 0, 0, 6.283); cx.fill(); }
      else if (p.shape === 'dot') { cx.shadowColor = p.c; cx.shadowBlur = 8; cx.beginPath(); cx.arc(0, 0, p.sz, 0, 6.283); cx.fill(); }
      else if (p.shape === 'star') { cx.shadowColor = p.c; cx.shadowBlur = 10; cx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? p.sz * 0.28 : p.sz; const a = i * Math.PI / 4; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.closePath(); cx.fill(); }
      else if (p.shape === 'heart') { const s = p.sz / 10; cx.scale(s, s); cx.beginPath(); cx.moveTo(0, 4); cx.bezierCurveTo(-10, -4, -4, -10, 0, -4); cx.bezierCurveTo(4, -10, 10, -4, 0, 4); cx.fill(); }
      else cx.fillRect(-p.sz / 2, -p.sz / 4, p.sz, p.sz / 2);
      cx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(_tick); else { raf = 0; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  /* ── utilitaires ── */
  function countUp(el, to, { dur = 0.9, from = null, fmt = v => Math.round(v).toLocaleString('fr-FR') } = {}) {
    const g = G(); if (!g || reduce) { el.textContent = fmt(to); return; }
    const o = { v: from == null ? 0 : from }; g.to(o, { v: to, duration: dur, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); } });
  }
  function ripple(btn, ev) {
    const g = G(); if (!g || reduce) return; const r = btn.getBoundingClientRect();
    const s = document.createElement('span'); const d = Math.max(r.width, r.height) * 2;
    s.style.cssText = `position:absolute;left:${ev.clientX - r.left - d / 2}px;top:${ev.clientY - r.top - d / 2}px;width:${d}px;height:${d}px;border-radius:50%;background:radial-gradient(circle,rgba(255,243,207,.55),rgba(255,243,207,0) 65%);pointer-events:none`;
    if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative'; btn.style.overflow = 'hidden'; btn.appendChild(s);
    g.fromTo(s, { scale: 0, opacity: 1 }, { scale: 1, opacity: 0, duration: 0.55, ease: 'power2.out', onComplete: () => s.remove() });
  }

  /* ── animations d'apparition ── */
  const S = '#screen-agence';
  function introScreen(root) {
    const g = G(); if (!g || reduce) return;
    const q = s => [...root.querySelectorAll(s)];
    const tl = g.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } });
    tl.from(q('.ag-bar-top'), { y: -28, opacity: 0, duration: 0.5 })
      .from(q('.ag-stats > *'), { y: -10, opacity: 0, duration: 0.35, stagger: 0.05 }, 0.12)
      .from(q('.ag-fj'), { x: 36, opacity: 0, duration: 0.55 }, 0.15)
      .from(q('.ag-fr'), { y: 22, opacity: 0, duration: 0.45, stagger: 0.07 }, 0.2)
      .from(q('.ag-o'), { scale: 0.86, opacity: 0, duration: 0.4, stagger: { each: 0.03, from: 'start' }, ease: 'back.out(1.6)' }, 0.4)
      .from(q('.ag-foot'), { y: 40, opacity: 0, duration: 0.5 }, 0.3)
      .from(q('.ag-foot .ag-btn'), { y: 14, opacity: 0, duration: 0.35, stagger: 0.05 }, 0.5);
    const team = q('.ag-team > *, .ag-tm > *'); if (team.length) tl.from(team, { y: 30, opacity: 0, duration: 0.45, stagger: 0.07, ease: 'back.out(1.4)' }, 0.35);
  }
  function popModal(modal) {
    const g = G(); if (!g || reduce) return; const box = modal.querySelector('.ag-box'); if (!box) return;
    modal.style.animation = 'none'; box.style.animation = 'none';
    g.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out' });
    g.fromTo(box, { y: 34, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.5)' });
    const items = [...box.querySelectorAll('.lgrid > *, .ag-cli, .ag-rv, .ag-loc, .bgrid > *, .ag-sc, .ag-un')]; items.forEach(i => { i.style.animation = 'none'; });
    if (items.length) g.fromTo(items, { y: 22, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.45, stagger: { each: 0.045, from: 'start' }, ease: 'power3.out', delay: 0.12 });
    if (box.classList.contains('bl')) { setTimeout(() => { burstEl(box.querySelector('.net b'), 'sparks', 0.9); }, 650); }
  }

  /* ── observation ── */
  let shown = false, prevGold = null;
  function onMut(root, muts) {
    const vis = root.offsetParent !== null && root.childElementCount > 0;
    if (vis && !shown) { shown = true; introScreen(root); } else if (!vis) shown = false;
    for (const m of muts) m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList && n.classList.contains('ag-modal')) { popModal(n); sfx('whoosh'); } });
    const coin = root.querySelector('.ag-coin'); if (coin) {
      const v = parseInt((coin.textContent || '').replace(/\D/g, ''), 10);
      if (!isNaN(v)) { if (prevGold != null && v !== prevGold) { const g = G(); const up = v > prevGold; const lab = document.createTextNode(''); const txt = coin; const num = [...coin.childNodes].find(c => c.nodeType === 3);
          if (num && g && !reduce) { const o = { v: prevGold }; g.to(o, { v, duration: 0.8, ease: 'power2.out', onUpdate: () => { num.textContent = Math.round(o.v).toLocaleString('fr-FR'); } }); g.fromTo(coin, { color: up ? '#9CC9AE' : '#EE8A97', scale: 1.14 }, { color: '#F4EEFF', scale: 1, duration: 0.9, ease: 'elastic.out(1,.5)', clearProps: 'color,transform' });
            if (up) burstEl(coin, 'coins', 0.6); sfx(up ? 'coin' : 'low'); } }
        prevGold = v; }
    }
  }

  /* ── transitions entre écrans ── */
  function screenIn(el) {
    const g = G(); if (!g || reduce || el.id === 'screen-agence') return;
    el.style.animation = 'none'; g.killTweensOf(el);
    g.fromTo(el, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' });
    const kids = []; [...el.children].forEach(c => { if (c.children.length > 1 && !/^(SCRIPT|STYLE)$/.test(c.tagName)) kids.push(...c.children); else kids.push(c); });
    const list = kids.filter(k => k.offsetParent !== null).slice(0, 40);
    if (list.length > 1) g.fromTo(list, { opacity: 0, y: 22, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: { each: 0.02, from: 'start' }, ease: 'power3.out', delay: 0.06, clearProps: 'transform,opacity' });
  }
  function watchScreens() {
    document.querySelectorAll('.screen').forEach(el => {
      let was = el.classList.contains('active');
      new MutationObserver(() => { const now = el.classList.contains('active'); if (now && !was) requestAnimationFrame(() => setTimeout(() => screenIn(el), 30)); was = now; }).observe(el, { attributes: true, attributeFilter: ['class'] });
    });
  }
  /* ── poussière dorée d'ambiance ── */
  function ambient() {
    if (reduce) return; const c = document.createElement('canvas'); c.id = 'cwfx-amb';
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1;opacity:.75';
    document.body.prepend(c); const x = c.getContext('2d'); let W, H; const N = 46;
    const sz = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = c.width = innerWidth * d; H = c.height = innerHeight * d; x.setTransform(d, 0, 0, d, 0, 0); W /= d; H /= d; }; sz(); addEventListener('resize', sz);
    const m = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), r: rnd(0.6, 2.2), vy: rnd(0.004, 0.016), vx: rnd(-0.004, 0.004), ph: rnd(0, 6.28), sp: rnd(0.4, 1.4) }));
    let t0 = performance.now();
    (function loop(t) { requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; x.clearRect(0, 0, W, H);
      for (const p of m) { p.y -= p.vy * dt; p.x += p.vx * dt + Math.sin(t / 2000 + p.ph) * 0.00006; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t / 1000 * p.sp + p.ph)); x.globalAlpha = a; x.fillStyle = '#E3C58F'; x.shadowColor = '#E3C58F'; x.shadowBlur = 8;
        x.beginPath(); x.arc(p.x * W, p.y * H, p.r, 0, 6.283); x.fill(); } })(t0);
  }

  /* ── sons de l'interface (synthèse WebAudio, aucun fichier) ── */
  let ac = null;
  const muted = () => { try { return typeof CWAudioSystem !== 'undefined' && CWAudioSystem.isMuted && CWAudioSystem.isMuted(); } catch (e) { return false; } };
  function tone(f, t0, d, { type = 'sine', vol = 0.12, f2 = null, atk = 0.005 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + atk); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.02);
  }
  function noise(t0, d, { vol = 0.06, f0 = 400, f1 = 3000 } = {}) {
    const len = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, len, ac.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(); s.buffer = b; const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + d);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + d * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); s.connect(fl).connect(g).connect(ac.destination); s.start(t0);
  }
  const SFX = {
    click:   t => tone(620, t, 0.07, { type: 'triangle', vol: 0.07, f2: 420 }),
    confirm: t => { tone(523, t, 0.12, { type: 'triangle', vol: 0.09 }); tone(784, t + 0.07, 0.2, { type: 'triangle', vol: 0.09 }); },
    whoosh:  t => noise(t, 0.28, { vol: 0.05, f0: 300, f1: 2600 }),
    coin:    t => { tone(1318, t, 0.09, { type: 'square', vol: 0.045 }); tone(1760, t + 0.07, 0.3, { type: 'square', vol: 0.045 }); },
    low:     t => tone(300, t, 0.3, { type: 'sawtooth', vol: 0.05, f2: 150 }),
    chime:   t => [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.08, 0.5, { vol: 0.07, atk: 0.01 })),
    fanfare: t => { [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.11, 0.25, { type: 'triangle', vol: 0.09 })); [784, 988, 1175].forEach(f => tone(f, t + 0.38, 0.9, { type: 'triangle', vol: 0.07 })); },
    sting:   t => { tone(110, t, 0.7, { type: 'sawtooth', vol: 0.08, f2: 70 }); tone(116.5, t, 0.7, { type: 'sawtooth', vol: 0.06, f2: 74 }); noise(t, 0.4, { vol: 0.05, f0: 2000, f1: 200 }); },
    tick:    t => tone(1500, t, 0.03, { type: 'sine', vol: 0.035 })
  };
  function sfx(name) {
    try { if (muted() || !SFX[name]) return; if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); SFX[name](ac.currentTime + 0.005); } catch (e) {}
  }

  /* ── portraits vivants + inclinaison 3D des cartes ── */
  function liveCss() {
    const st = document.createElement('style'); st.id = 'cwfx-css'; st.textContent = `
      @keyframes cwBreathe{0%,100%{transform:scale(1) translateY(0)}50%{transform:scale(1.028) translateY(-1.2%)}}
      @keyframes cwGlow{0%,100%{opacity:.0}50%{opacity:.55}}
      .card-portrait img,.sqw img{animation:cwBreathe 6.5s ease-in-out infinite;transform-origin:50% 60%}
      .char-card:nth-child(2n) .card-portrait img,.ag-bm:nth-child(2n) .sqw img{animation-duration:7.7s;animation-delay:-2s}
      .char-card:nth-child(3n) .card-portrait img{animation-duration:8.6s;animation-delay:-4s}
      .card-portrait,.sqw{position:relative}
      .card-portrait::after,.sqw::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 80% at 50% 110%,rgba(227,197,143,.35),transparent 60%);animation:cwGlow 6s ease-in-out infinite;mix-blend-mode:screen}
      .cwfx-gloss{position:absolute;inset:0;pointer-events:none;border-radius:inherit;opacity:0;mix-blend-mode:soft-light;transition:opacity .2s}
      @media (prefers-reduced-motion: reduce){.card-portrait img,.sqw img,.card-portrait::after,.sqw::after{animation:none}}`;
    document.head.appendChild(st);
  }
  function tilt() {
    const g = G(); if (!g || reduce) return; let cur = null;
    document.addEventListener('pointermove', e => {
      const c = e.target.closest && e.target.closest('.char-card, .ag-bm'); if (cur && cur !== c) { g.to(cur, { rotationX: 0, rotationY: 0, duration: 0.4, ease: 'power3.out', clearProps: 'transform' }); const gl = cur.querySelector('.cwfx-gloss'); if (gl) gl.style.opacity = 0; cur = null; }
      if (!c) return; if (c !== cur) { cur = c; if (!c.querySelector('.cwfx-gloss')) { const gl = document.createElement('div'); gl.className = 'cwfx-gloss'; c.appendChild(gl); } { const op = getComputedStyle(c).opacity; c.style.animation = 'none'; c.style.opacity = op; } g.set(c, { transformPerspective: 700 }); sfx('tick'); }
      const r = c.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      g.to(c, { rotationY: (px - 0.5) * 12, rotationX: (0.5 - py) * 10, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
      const gl = c.querySelector('.cwfx-gloss'); if (gl) { gl.style.opacity = 0.9; gl.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%,rgba(255,255,255,.55),transparent 55%)`; }
    });
  }
  function boot() {
    watchScreens(); ambient(); liveCss(); tilt();
    const root = document.querySelector(S); if (!root) return;
    new MutationObserver(m => onMut(root, m)).observe(root, { childList: true });
    new MutationObserver(() => { if (root.offsetParent === null) shown = false; }).observe(root, { attributes: true, attributeFilter: ['class', 'style'] });
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('.ag-btn, .ag-send, .ag-xb, .ag-tab'); if (!b || !root.contains(b)) return;
      ripple(b, e); sfx(b.classList.contains('go') ? 'confirm' : 'click'); if (b.classList.contains('go') || b.classList.contains('ag-send')) burst(e.clientX, e.clientY, 'sparks', 0.8);
    }, true);
    document.addEventListener('pointerover', e => {
      const o = e.target.closest && e.target.closest('.ag-o'); const g = G(); if (!o || !g || reduce || !root.contains(o) || o._h) return;
      o._h = 1; g.to(o, { y: -2, duration: 0.18, ease: 'power2.out' }); o.addEventListener('pointerleave', () => { g.to(o, { y: 0, duration: 0.25, ease: 'power2.out' }); o._h = 0; }, { once: true });
    });
  }
  window.CWFX = { burst, burstEl, countUp, ripple, sfx };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
