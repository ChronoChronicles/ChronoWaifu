/**
 * seq-ui.js — Séquence animée entre « Lancer la semaine » et le bilan.
 * Un highlight par jour (lundi → samedi) : l'évènement marquant, les autres activités du jour,
 * et, quand un scandale éclate, un texte à choix dont les conséquences sont appliquées par CWAgence.resoudreScandale.
 * CWSeq.play(bilan, { onDone })
 */
const CWSeq = (() => {
  'use strict';
  const A = () => CWAgence;
  const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const JC = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('fr-FR');
  const name = id => { const i = CWGameState.getPlayerChar(id); return i ? (i.nickname || CWGameState.getCharDef(i.charId)?.name || '?') : '?'; };
  const sqImg = id => { const i = id && CWGameState.getPlayerChar(id); const def = i && CWGameState.getCharDef(i.charId); if (!def || !def.portrait) return '<div class="ph">👤</div>';
    const c = def.portraitCrop || (CWGameDatabase.defaultPortraitCrop ? CWGameDatabase.defaultPortraitCrop() : {}); const z = Math.max(1, Math.min(5, c.zoom ?? 1)), x = c.x ?? 50, y = c.y ?? 20;
    return `<img src="${esc(def.portrait)}" alt="" style="position:absolute;width:${z * 100}%;height:${z * 100}%;max-width:none;max-height:none;object-fit:cover;object-position:${x}% ${y}%;left:${(1 - z) * x}%;top:${(1 - z) * y}%">`; };
  const miniAv = id => { const i = CWGameState.getPlayerChar(id); const p = i && CWGameState.getCharDef(i.charId)?.portrait;
    return p ? `<img src="${esc(p)}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:top">` : '👤'; };
  const SN = id => (A().STATS.find(s => s.id === id) || {}).name || id;

  const RES = { superbe: { t: 'Superbe !', c: '#E3C58F', fx: 'spark' }, reussi: { t: 'Réussi', c: '#9CC9AE', fx: 'conf' }, correct: { t: 'Correct', c: '#B9ADCB', fx: '' }, echec: { t: 'Échec', c: '#EE8A97', fx: 'rain' } };
  const PHRASE = {
    superbe: [n => `${n} éblouit le plateau.`, n => `Le client est conquis par ${n}.`, n => `Tous les regards sont braqués sur ${n}.`],
    reussi: [n => `${n} livre une belle prestation.`, n => `${n} assure, l'équipe applaudit.`],
    correct: [n => `${n} fait le travail, sans éclat.`, n => `Une journée tranquille pour ${n}.`],
    echec: [n => `${n} n'y arrive pas aujourd'hui…`, n => `Rien ne se passe comme prévu pour ${n}.`],
    refus: [n => `${n} est à bout de forces et doit renoncer.`],
    formation: [n => `${n} se perfectionne en cours.`]
  };
  const phrase = (k, n, seed) => { const l = PHRASE[k] || PHRASE.correct; return l[seed % l.length](n); };

  const CSS = `
  #cwseq{position:fixed;inset:0;z-index:9500;background:radial-gradient(ellipse at 50% 35%,#2A1B47 0%,#150E24 70%);color:#F5EFE6;font-family:'Figtree',system-ui,sans-serif;display:flex;flex-direction:column;padding:14px 22px 14px;gap:10px;overflow:hidden;animation:sqIn .35s both}
  #cwseq *{box-sizing:border-box}
  #cwseq .sq-top{display:flex;align-items:center;gap:16px;flex:none}
  #cwseq .sq-w{font:700 1.05rem 'Red Hat Display','Figtree',sans-serif;color:#E3C58F;white-space:nowrap}
  #cwseq .sq-days{flex:1;display:flex;align-items:center;gap:0;max-width:620px;margin:0 auto}
  #cwseq .sq-d{flex:none;width:46px;height:46px;border-radius:50%;border:2px solid #3B2D57;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:.7rem;font-weight:700;color:#7D6F96;background:#1B1230;transition:all .35s;position:relative}
  #cwseq .sq-d.done{border-color:#B8975E;color:#E3C58F}#cwseq .sq-d.now{border-color:#E3C58F;color:#150E24;background:linear-gradient(135deg,#F0D9A4,#D4AC66);transform:scale(1.18);box-shadow:0 0 18px rgba(227,197,143,.6)}
  #cwseq .sq-d i{font-style:normal;font-size:.62rem;font-weight:600;opacity:.85}
  #cwseq .sq-l{flex:1;height:2px;background:#3B2D57;position:relative;overflow:hidden}#cwseq .sq-l::after{content:'';position:absolute;inset:0;background:#E3C58F;transform:scaleX(0);transform-origin:left;transition:transform .5s}#cwseq .sq-l.done::after{transform:none}
  #cwseq .sq-skip{border:1px solid #574575;background:transparent;color:#B9ADCB;border-radius:10px;padding:6px 14px;font:600 .8rem 'Figtree',sans-serif;cursor:pointer}#cwseq .sq-skip:hover{color:#fff;border-color:#B9ADCB}
  #cwseq .sq-stage{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:28px;align-items:center;max-width:1000px;width:100%;margin:0 auto;position:relative;z-index:2}
  #cwseq .sq-ph{position:relative;aspect-ratio:1/1;width:100%;max-height:100%;border-radius:22px;overflow:hidden;background:#2E2148;border:2px solid #E3C58F;box-shadow:0 0 40px rgba(227,197,143,.25),0 14px 40px rgba(0,0,0,.5);animation:sqPort .7s both}
  #cwseq .sq-ph .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:5rem}
  #cwseq .sq-ph.superbe{animation:sqPort .7s both,sqGlow 1.4s .6s 2}#cwseq .sq-ph.echec{border-color:#EE8A97;animation:sqPort .7s both,sqShake .5s .6s}#cwseq .sq-ph.scandale{border-color:#EE8A97;box-shadow:0 0 50px rgba(238,138,151,.55);animation:sqPort .5s both,sqShake .6s .4s}
  #cwseq .sq-ph .fam{position:absolute;left:10px;top:8px;font-size:1.7rem;filter:drop-shadow(0 2px 4px #000)}
  #cwseq .sq-ph .tn{position:absolute;left:0;right:0;bottom:0;padding:22px 12px 7px;background:linear-gradient(transparent,rgba(21,14,36,.92));font-size:.74rem;color:#E3C58F;text-align:center}
  #cwseq .sq-tx{display:flex;flex-direction:column;gap:7px;min-width:0;animation:sqSlide .5s .15s both}
  #cwseq .sq-day{font:700 .72rem 'Figtree',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#B9ADCB}
  #cwseq .sq-who{font:700 2rem/1.05 'Red Hat Display','Figtree',sans-serif;overflow-wrap:anywhere}
  #cwseq .sq-job{font-size:1.05rem;color:#E3C58F;font-weight:600}
  #cwseq .sq-badge{display:inline-flex;align-self:flex-start;border:2px solid;border-radius:99px;padding:3px 16px;font:700 1.1rem 'Red Hat Display','Figtree',sans-serif;animation:sqStamp .5s .5s both}
  #cwseq .sq-ph2{font-size:.95rem;color:#CFC4E0;font-style:italic;min-height:2.6em}
  #cwseq .sq-gain{font:700 2.8rem/1 'Red Hat Display','Figtree',sans-serif;color:#E3C58F;animation:sqIn .4s .6s both}#cwseq .sq-gain.neg{color:#EE8A97}#cwseq .sq-gain small{font-size:1rem;color:#B9ADCB;margin-left:10px;font-weight:600}
  #cwseq .sq-others{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
  #cwseq .sq-o{display:flex;align-items:center;gap:6px;background:rgba(33,23,54,.85);border:1px solid #3B2D57;border-radius:99px;padding:3px 11px 3px 3px;font-size:.74rem;animation:sqPop .4s both}
  #cwseq .sq-o .av{width:24px;height:24px;border-radius:50%;overflow:hidden;background:#2E2148;display:flex;align-items:center;justify-content:center;font-size:.8rem;flex:none}
  #cwseq .sq-o.b{border-color:#EE8A97}#cwseq .sq-o.s{border-color:#E3C58F}
  #cwseq .sq-bot{flex:none;display:flex;align-items:center;gap:18px;max-width:1000px;width:100%;margin:0 auto;position:relative;z-index:2}
  #cwseq .sq-tot{font-size:.8rem;color:#B9ADCB;white-space:nowrap}#cwseq .sq-tot b{font:700 1.3rem 'Red Hat Display','Figtree',sans-serif;color:#E3C58F;margin-left:6px}
  #cwseq .sq-bar{flex:1;height:4px;background:#2E2148;border-radius:9px;overflow:hidden}#cwseq .sq-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#B8975E,#F0D9A4)}
  #cwseq .sq-next{border:0;border-radius:12px;padding:9px 24px;background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;font:700 .95rem 'Red Hat Display','Figtree',sans-serif;cursor:pointer}#cwseq .sq-next:active{transform:scale(.96)}

  /* illustration de vie privée */
  #cwseq .sq-stage.vimg{grid-template-columns:minmax(0,520px) minmax(0,1fr)}
  #cwseq .sq-ph.vi{aspect-ratio:4/3;border-color:#B7A1DA;box-shadow:0 0 40px rgba(123,94,167,.45),0 14px 40px rgba(0,0,0,.5)}
  #cwseq .sq-ph.vi.bon{border-color:#E3C58F;box-shadow:0 0 44px rgba(227,197,143,.4),0 14px 40px rgba(0,0,0,.5)}
  #cwseq .sq-ph.vi .vimg-i{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:var(--ox,50%) var(--oy,50%);animation:sqKen 14s ease-out both,sqVFade 1s both}
  #cwseq .sq-ph.vi .vlux{position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light}
  #cwseq .sq-ph.vi.bon .vlux{background:radial-gradient(ellipse at 70% 15%,rgba(255,226,160,.75),transparent 60%);animation:sqLux 5s ease-in-out infinite alternate}
  #cwseq .sq-ph.vi.mal .vlux{background:linear-gradient(180deg,rgba(80,100,170,.55),rgba(40,30,80,.5));animation:sqLux 6s ease-in-out infinite alternate}
  #cwseq .sq-ph.vi .vgrad{position:absolute;inset:0;pointer-events:none;background:linear-gradient(transparent 62%,rgba(21,14,36,.55))}
  #cwseq .sq-ph.vi .vp{position:absolute;bottom:-10px;width:6px;height:6px;border-radius:50%;pointer-events:none;opacity:0;animation:sqVP 6s linear infinite}
  #cwseq .sq-ph.vi.bon .vp{background:#F5DFA6;box-shadow:0 0 8px #F5DFA6}
  #cwseq .sq-ph.vi.mal .vp{background:#BFD0F5;box-shadow:0 0 6px #BFD0F5;width:3px;height:14px;border-radius:2px;top:-16px;bottom:auto;animation:sqVR 2.4s linear infinite}
  @keyframes sqKen{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.14) translate(-1.5%,-1.5%)}}
  @keyframes sqVFade{from{opacity:0;filter:blur(8px) brightness(1.4)}to{opacity:1;filter:none}}
  @keyframes sqLux{from{opacity:.35}to{opacity:1}}
  @keyframes sqVP{0%{transform:translateY(0) scale(.6);opacity:0}15%{opacity:.95}100%{transform:translateY(-300px) scale(1.2);opacity:0}}
  @keyframes sqVR{0%{transform:translateY(0);opacity:0}15%{opacity:.7}100%{transform:translateY(340px);opacity:0}}
  @media(prefers-reduced-motion:reduce){#cwseq .sq-ph.vi .vimg-i,#cwseq .sq-ph.vi .vlux,#cwseq .sq-ph.vi .vp{animation:none!important}}
  #cwseq .sq-ph.vi .vport{position:absolute;left:12px;bottom:12px;width:86px;height:86px;border-radius:50%;overflow:hidden;border:3px solid #E3C58F;background:#2E2148;box-shadow:0 4px 18px rgba(0,0,0,.6);z-index:3}
  #cwseq .sq-ph.vi .vport .ph{position:absolute;inset:0;font-size:2.2rem}
  #cwseq .sq-ph.vi .tn{z-index:2;left:108px;padding:14px 12px 8px}
  #cwseq .sq-ph.vi .fam{z-index:3}
  #cwseq .sq-ph.vi.noimg .vport{left:0;bottom:0;width:100%;height:100%;border-radius:0;border:0}
  #cwseq .sq-ph.vi.neu .vlux{display:none}#cwseq .sq-ph.vi.neu .vp{display:none}
  #cwseq .sq-ph.vi.mal .vlux{opacity:1}
  /* scandale */
  #cwseq .sq-alert{font:700 .8rem 'Figtree',sans-serif;letter-spacing:.2em;color:#fff;background:#C8485C;align-self:flex-start;padding:4px 14px;border-radius:6px;animation:sqStamp .45s both,sqBlink 1s .5s 3}
  #cwseq .sq-sct{font:700 1.5rem/1.1 'Red Hat Display','Figtree',sans-serif}
  #cwseq .sq-stx{font-size:.92rem;color:#E4DAF1;line-height:1.35}
  #cwseq .sq-cl{font-size:.8rem;color:#B9ADCB;animation:sqIn .4s .5s both}
  #cwseq .sq-pf{font-size:.74rem;color:#E3C58F;font-style:italic;line-height:1.3}
  #cwseq .sq-ch{display:flex;flex-direction:column;gap:6px;margin-top:2px}
  #cwseq .sq-c{text-align:left;border:1px solid #574575;background:rgba(33,23,54,.9);color:#F5EFE6;border-radius:12px;padding:7px 12px;cursor:pointer;font-family:inherit;display:flex;flex-direction:column;gap:3px;animation:sqSlide .4s both;transition:border-color .15s,transform .12s}
  #cwseq .sq-c:hover{border-color:#E3C58F;transform:translateX(4px)}#cwseq .sq-c b{font-size:.92rem}#cwseq .sq-c span{font-size:.72rem;color:#B9ADCB}
  #cwseq .sq-fx{display:flex;flex-wrap:wrap;gap:4px}#cwseq .sq-fx u{text-decoration:none;font-size:.7rem;font-weight:700;border-radius:99px;padding:1px 8px;background:#2E2148;border:1px solid #3B2D57}
  #cwseq u.p{color:#9CC9AE;border-color:#4C7A62}#cwseq u.n{color:#EE8A97;border-color:#8E4A57}#cwseq u.m{color:#E8AE7C;border-color:#8A6540}
  #cwseq .sq-res{display:flex;flex-direction:column;gap:6px;animation:sqIn .4s both}#cwseq .sq-res .fx u{font-size:.85rem;padding:3px 12px;animation:sqStamp .4s both}
  /* particules */
  #cwseq .sq-fxl{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}
  #cwseq .sq-fxl span{position:absolute;opacity:0}
  #cwseq .sq-fxl .spark{animation:sqSpark 2.2s ease-out infinite}#cwseq .sq-fxl .conf{width:8px;height:12px;animation:sqFall 2.6s linear infinite}#cwseq .sq-fxl .rain{width:2px;height:26px;background:linear-gradient(transparent,#8A7BA6);animation:sqRain .9s linear infinite}
  #cwseq .sq-flash{position:absolute;inset:0;background:radial-gradient(circle,rgba(238,138,151,.45),transparent 70%);z-index:1;pointer-events:none;animation:sqFlash 1.2s both}
  #cwseq .sq-end{grid-column:1/-1;text-align:center;display:flex;flex-direction:column;gap:6px;animation:sqPop .5s both}#cwseq .sq-end b{font:700 2.6rem 'Red Hat Display','Figtree',sans-serif;color:#E3C58F}
  @keyframes sqIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @keyframes sqSlide{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}
  @keyframes sqPop{0%{opacity:0;transform:scale(.9)}60%{transform:scale(1.04)}100%{opacity:1;transform:none}}
  @keyframes sqPort{from{opacity:0;transform:scale(.9) rotate(-2deg)}to{opacity:1;transform:none}}
  @keyframes sqStamp{0%{opacity:0;transform:scale(2.2) rotate(-6deg)}60%{opacity:1;transform:scale(.94)}100%{opacity:1;transform:none}}
  @keyframes sqGlow{50%{box-shadow:0 0 80px rgba(227,197,143,.8),0 14px 40px rgba(0,0,0,.5)}}
  @keyframes sqShake{0%,100%{transform:none}20%{transform:translateX(-9px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(3px)}}
  @keyframes sqBlink{50%{opacity:.4}}
  @keyframes sqFlash{0%{opacity:0}20%{opacity:1}100%{opacity:0}}
  @keyframes sqSpark{0%{opacity:0;transform:translateY(20px) scale(.3)}25%{opacity:1}100%{opacity:0;transform:translateY(-120px) scale(1.2) rotate(120deg)}}
  @keyframes sqFall{0%{opacity:0;transform:translateY(-30px) rotate(0)}10%{opacity:1}100%{opacity:.9;transform:translateY(110vh) rotate(540deg)}}
  @keyframes sqRain{0%{opacity:0;transform:translateY(-40px)}15%{opacity:.7}100%{opacity:0;transform:translateY(100vh)}}
  @media (max-height:640px){#cwseq{padding:8px 18px;gap:6px}#cwseq .sq-who{font-size:1.5rem}#cwseq .sq-gain{font-size:2.1rem}#cwseq .sq-stage{grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:20px}#cwseq .sq-d{width:38px;height:38px}#cwseq .sq-stx{font-size:.84rem}#cwseq .sq-c{padding:5px 10px}}
  @media (max-width:760px){#cwseq .sq-stage{grid-template-columns:1fr;gap:10px;overflow-y:auto}#cwseq .sq-ph{max-width:180px;margin:0 auto}}
  @media (prefers-reduced-motion:reduce){#cwseq *{animation-duration:.01s!important}}
  `;

  let _o = null;        // état courant de la séquence

  /** Évènements d'un jour : le plus marquant devient la scène principale. */
  function _jourEvents(b, j) {
    const L = b.lignes.filter(l => l.j === j);
    const score = l => l.scandale ? 1e6 : l.kind === 'metier' ? (l.resultat === 'superbe' ? 5e5 : 0) + (l.gain || 0) + (l.resultat === 'echec' ? 4e5 : 0) : l.kind === 'formation' ? 50 : 10;
    const sorted = L.slice().sort((x, y) => score(y) - score(x));
    return { main: sorted[0] || null, others: sorted.slice(1), total: L };
  }
  const gainDe = l => l.kind === 'formation' ? -(l.cout || 0) : (l.gain || 0);

  function play(bilan, opts = {}) {
    stop();
    if (!document.getElementById('cwseq-css')) { const s = document.createElement('style'); s.id = 'cwseq-css'; s.textContent = CSS; document.head.appendChild(s); }
    const steps = []; if (bilan.saison) steps.push({ t: 'intro' });
    if (bilan.monde && bilan.monde.premiere && window.CW_MONDE_IMG && CW_MONDE_IMG[bilan.monde.id]) steps.push({ t: 'news', kind: 'monde', img: CW_MONDE_IMG[bilan.monde.id], good: bilan.monde.type === 'pos', tag: '📰 ACTUALITÉ DU MONDE', ic: bilan.monde.icon, titre: bilan.monde.name, texte: bilan.monde.desc });
    (bilan.rivNews || []).forEach(n => { const u = window.CW_RIV_IMG && CW_RIV_IMG[n.type]; if (u) steps.push({ t: 'news', kind: 'riv', img: u, good: !!n.bon, tag: '⚔️ CONCURRENCE', ic: n.icon, titre: n.nom, texte: n.txt }); });
    for (let j = 0; j < 6; j++) { steps.push({ t: 'day', j }); bilan.scandales.filter(s => s.j === j && !s.resolu && s.scenario).forEach(s => steps.push({ t: 'scandal', j, s })); (bilan.chances || []).filter(s => s.j === j && !s.resolu && s.scenario).forEach(s => steps.push({ t: 'scandal', j, s, good: true })); (bilan.vies || []).filter(s => s.j === j && !s.resolu && s.scenario).forEach(s => steps.push({ t: 'scandal', j, s, good: !!s.bon, vie: true })); }
    steps.push({ t: 'end' });
    const el = document.createElement('div'); el.id = 'cwseq'; document.body.appendChild(el);
    _o = { el, b: bilan, steps, i: -1, timer: null, raf: 0, onDone: opts.onDone, total: 0, totalShown: 0, skipping: false, key: null };
    _o.key = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); _next(); } else if (e.key === 'Escape') { _skip(); } };
    document.addEventListener('keydown', _o.key);
    _next();
  }
  function stop() { if (!_o) return; clearTimeout(_o.timer); cancelAnimationFrame(_o.raf); document.removeEventListener('keydown', _o.key); _o.el.remove(); _o = null; }
  function _finish() { const cb = _o && _o.onDone; stop(); if (cb) cb(); }

  function _skip() {
    if (!_o) return; _o.skipping = true; clearTimeout(_o.timer);
    // saute jusqu'au prochain scandale non tranché (jamais ignoré), sinon termine
    let k = _o.i + 1; while (k < _o.steps.length && _o.steps[k].t !== 'scandal' && _o.steps[k].t !== 'end') k++;
    if (_o.steps[k] && _o.steps[k].t === 'scandal') { _o.i = k - 1; _next(); } else { _finish(); }
  }
  function _next() {
    if (!_o) return; clearTimeout(_o.timer);
    _o.i++; const st = _o.steps[_o.i]; if (!st) { _finish(); return; }
    try { _o.el.dataset.mu = st.t === 'end' ? 'fin' : (st.t === 'scandal' && st.vie) ? 'vie' : 'semaine'; if (window.CWMusic) window.CWMusic.setScene(_o.el.dataset.mu); } catch (_) {}
    if (st.t === 'intro') _renderIntro(); else if (st.t === 'news') _renderNews(st); else if (st.t === 'day') _renderDay(st); else if (st.t === 'scandal') _renderScandal(st); else _renderEnd();
  }
  function _shell(j, inner, bottom) {
    const b = _o.b; const pips = JC.map((d, n) => `<div class="sq-d ${n < j ? 'done' : n === j ? 'now' : ''}">${d}</div>${n < 5 ? `<div class="sq-l ${n < j ? 'done' : ''}"></div>` : ''}`).join('');
    _o.el.innerHTML = `<div class="sq-top"><div class="sq-w">Semaine ${b.semaine}</div><div class="sq-days">${pips}</div><button class="sq-skip" id="sq-skip">Passer ⏭</button></div>
      <div class="sq-fxl" id="sq-fxl"></div>${inner}
      <div class="sq-bot"><div class="sq-tot">Gains de la semaine<b id="sq-tot">${fmt(_o.totalShown)}</b></div><div class="sq-bar"><i id="sq-bar"></i></div>${bottom}</div>`;
    _o.el.querySelector('#sq-skip').addEventListener('click', _skip);
  }
  function _countTo(v, dur = 900) {
    const n = _o.el.querySelector('#sq-tot'); if (!n) { _o.totalShown = v; return; } const from = _o.totalShown, t0 = performance.now(); _o.totalShown = v;
    (function step(t) { if (!_o || !n.isConnected) return; const k = Math.min(1, (t - t0) / dur); n.textContent = fmt(from + (v - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) _o.raf = requestAnimationFrame(step); })(t0);
  }
  function _fx(kind) {
    if (window.CWFX && kind && !_o.skipping) { const W = innerWidth, H = innerHeight;
      CWFX.sfx(kind === 'spark' ? 'chime' : kind === 'conf' ? 'fanfare' : 'low');
      if (kind === 'spark') { CWFX.burst(W * 0.5, H * 0.62, 'stars', 1.2); setTimeout(() => CWFX.burst(W * 0.5, H * 0.62, 'coins', 0.9), 250); }
      else if (kind === 'conf') { CWFX.burst(W * 0.12, H * 0.9, 'conf', 1); CWFX.burst(W * 0.88, H * 0.9, 'conf', 1); }
      else if (kind === 'rain') CWFX.burst(W * 0.5, H * 0.15, 'sparks', 0.6); }
    const box = _o.el.querySelector('#sq-fxl'); if (!box || !kind) return; const n = kind === 'rain' ? 26 : 20; let h = '';
    for (let i = 0; i < n; i++) {
      const left = Math.random() * 100, delay = Math.random() * 2, col = ['#E3C58F', '#9CC9AE', '#EE8A97', '#9DB4F0', '#C69CF0'][i % 5];
      if (kind === 'spark') h += `<span class="spark" style="left:${left}%;top:${40 + Math.random() * 50}%;animation-delay:${delay}s;color:#F0D9A4;font-size:${14 + Math.random() * 16}px">✦</span>`;
      else if (kind === 'conf') h += `<span class="conf" style="left:${left}%;background:${col};animation-delay:${delay}s;animation-duration:${2.2 + Math.random() * 1.6}s"></span>`;
      else h += `<span class="rain" style="left:${left}%;animation-delay:${delay * .5}s"></span>`;
    }
    box.innerHTML = h;
  }
  function _timer(ms) {
    const bar = _o.el.querySelector('#sq-bar'); if (!bar) return;
    if (_o.skipping) { _o.timer = setTimeout(_next, 60); return; }
    bar.style.transition = `width ${ms}ms linear`; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = '100%'; }));
    _o.timer = setTimeout(_next, ms);
  }

  const jourImg = k => window.CW_JOUR_IMG && CW_JOUR_IMG[k];
  /** Panneau illustré (temps fort du jour) : image animée + particules selon l'ambiance (bon / mal / neu). */
  const jourPanel = (url, mood, inner) => { const parts = mood === 'neu' ? '' : Array.from({ length: 14 }, (_, k) => `<i class="vp" style="left:${(k * 37 + 7) % 96}%;animation-delay:${(k * 0.43) % 6}s;animation-duration:${(5 + (k % 4)).toFixed(1)}s"></i>`).join('');
    return `<div class="sq-ph vi ${mood}"><img class="vimg-i" src="${url}" alt="" style="--ox:${30 + (url.length * 7) % 40}%;--oy:${25 + (url.length * 11) % 40}%" onerror="var p=this.closest('.sq-ph');p.classList.add('noimg');this.remove()"><div class="vgrad"></div><div class="vlux"></div>${parts}${inner}</div>`; };
  function _renderDay(st) {
    const b = _o.b, j = st.j; const ev = _jourEvents(b, j); const m = ev.main;
    const sumDay = ev.total.reduce((s, l) => s + gainDe(l), 0);
    if (!m) { // journée sans activité
      const cu = jourImg('calme');
      if (cu) { _shell(j, `<div class="sq-stage vimg">${jourPanel(cu, 'neu', '<span class="fam">☕</span>')}<div class="sq-tx"><div class="sq-day">${JOURS[j]}</div><div class="sq-who" style="font-size:1.8rem">Journée calme</div><div class="sq-ph2">Aucune activité prévue, l'agence souffle.</div></div></div>`, '<button class="sq-next" id="sq-next">Suivant ▸</button>');
        _o.el.querySelector('#sq-next').addEventListener('click', _next); _timer(_o.skipping ? 60 : 1800); return; }
      _shell(j, `<div class="sq-stage"><div class="sq-end"><div style="font-size:3rem">☕</div><div class="sq-who" style="font-size:1.6rem">${JOURS[j]} : journée calme</div><div class="sq-ph2">Aucune activité prévue, l'agence souffle.</div></div></div>`, '<button class="sq-next" id="sq-next">Suivant ▸</button>');
      _o.el.querySelector('#sq-next').addEventListener('click', _next); _timer(_o.skipping ? 60 : 1300); return;
    }
    const nm = name(m.id); const seed = (j * 7 + (m.debut || 0)) | 0;
    const metier = m.kind === 'metier' ? (A().METIER_BY_ID[m.metier] || { name: m.metier, famille: 'digital' }) : null;
    const fam = metier ? (A().FAMILLES[metier.famille] || {}).icon : m.kind === 'formation' ? '🎓' : '💤';
    const job = metier ? metier.name : m.kind === 'formation' ? `Formation : ${SN(m.stat)}` : 'Forfait';
    const rk = m.kind === 'metier' ? m.resultat : m.kind === 'formation' ? 'formation' : 'refus';
    const R = RES[m.kind === 'metier' ? m.resultat : ''] || { t: m.kind === 'formation' ? 'Formation suivie' : 'Trop fatiguée', c: m.kind === 'formation' ? '#9CC9AE' : '#B9ADCB', fx: '' };
    const g = gainDe(m); const rep = m.reputation || 0;
    const others = ev.others.slice(0, 6).map((l, n) => { const mt = l.kind === 'metier' ? (A().METIER_BY_ID[l.metier] || {}).name : l.kind === 'formation' ? 'Formation' : 'Repos'; const gg = gainDe(l);
      return `<div class="sq-o ${l.scandale ? 'b' : l.resultat === 'superbe' ? 's' : ''}" style="animation-delay:${.7 + n * .08}s"><div class="av">${miniAv(l.id)}</div>${esc(mt)} <b style="color:${gg < 0 ? '#EE8A97' : '#E3C58F'}">${gg >= 0 ? '+' : '−'}${fmt(Math.abs(gg))}</b></div>`; }).join('');
    const more = ev.others.length > 6 ? `<div class="sq-o">+${ev.others.length - 6}</div>` : '';
    const jk = m.kind === 'metier' ? m.metier : m.kind === 'formation' ? 'formation' : 'repos'; const ju = jourImg(jk);
    const mood = m.scandale || m.resultat === 'echec' || (m.kind !== 'metier' && m.kind !== 'formation') ? 'mal' : (m.resultat === 'superbe' || m.resultat === 'reussi') ? 'bon' : 'neu';
    const stagePh = ju ? jourPanel(ju, mood, `<div class="vport">${sqImg(m.id)}</div><span class="fam">${fam}</span>${m.tenueNom ? `<div class="tn">👗 ${esc(m.tenueNom)}</div>` : ''}`) : `<div class="sq-ph ${m.scandale ? 'scandale' : m.resultat || ''}">${sqImg(m.id)}<span class="fam">${fam}</span>${m.tenueNom ? `<div class="tn">👗 ${esc(m.tenueNom)}</div>` : ''}</div>`;
    _shell(j, `<div class="sq-stage${ju ? ' vimg' : ''}">${stagePh}
      <div class="sq-tx"><div class="sq-day">${JOURS[j]} · ${ev.total.length} activité${ev.total.length > 1 ? 's' : ''}</div><div class="sq-who">${esc(nm)}</div><div class="sq-job">${m.duo ? '👭 ' : ''}${esc(job)}${m.client ? ` <span style="color:#B9ADCB;font-weight:400">· ${esc(m.client)}</span>` : ''}</div>
        ${m.clientId ? `<div class="sq-cl">${esc(((A().CLIENTS_DEF || []).find(c => c.id === m.clientId) || {}).icon || '')} <span style="color:${m.fid < 0 ? '#EE8A97' : '#9CC9AE'}">${m.fid > 0 ? '+' : ''}${m.fid} fidélité</span>${m.fidMonte ? ` · <b style="color:#E3C58F">⬆ client « ${esc(['Inconnu', 'Connaissance', 'Habitué', 'Partenaire', 'Légende'][m.fidNiveau])} »</b>` : ''}</div>` : ''}
        <div class="sq-badge" style="color:${R.c};border-color:${R.c}">${R.t}</div>
        <div class="sq-ph2">${esc(phrase(rk, nm, seed))}</div>
        <div class="sq-gain ${g < 0 ? 'neg' : ''}">${g >= 0 ? '+' : '−'}${fmt(Math.abs(g))}${rep ? `<small>${rep > 0 ? '+' : ''}${rep} réputation</small>` : ''}</div>
        <div class="sq-others">${others}${more}</div></div></div>`, '<button class="sq-next" id="sq-next">Suivant ▸</button>');
    _o.el.querySelector('#sq-next').addEventListener('click', _next);
    if (R.fx) _fx(R.fx);
    if (m.scandale) { if (window.CWFX) CWFX.sfx('sting'); const f = document.createElement('div'); f.className = 'sq-flash'; _o.el.appendChild(f); }
    _o.total += sumDay; setTimeout(() => _o && _countTo(_o.total), 500);
    _timer(Math.min(5200, 3300 + ev.others.length * 250));
  }

  const effChips = e => {
    const c = []; const add = (cls, t) => c.push(`<u class="${cls}">${t}</u>`);
    if (e.or) add(e.or > 0 ? 'p' : 'n', `💰 ${e.or > 0 ? '+' : '−'}${fmt(Math.abs(e.or))}`);
    if (e.rep) add(e.rep > 0 ? 'p' : 'n', `🌟 ${e.rep > 0 ? '+' : ''}${e.rep} réput.`);
    if (e.energie) add(e.energie > 0 ? 'p' : 'n', `⚡ ${e.energie > 0 ? '+' : ''}${e.energie}`);
    if (e.humeur) add(e.humeur > 0 ? 'p' : 'n', `💜 humeur ${e.humeur > 0 ? '+' : ''}${e.humeur}`);
    if (e.humeurAutre) add(e.humeurAutre > 0 ? 'p' : 'n', `💜 l'autre ${e.humeurAutre > 0 ? '+' : ''}${e.humeurAutre}`);
    if (e.stat) add(e.stat.val > 0 ? 'p' : 'n', `${e.stat.val > 0 ? '▲' : '▼'} ${SN(e.stat.stat)} ${e.stat.val > 0 ? '+' : ''}${e.stat.val} (${e.stat.semaines} sem.)`);
    if (e.indispo) add('m', `🚫 absente ${e.indispo} sem.`);
    if (e.loyaute) add(e.loyaute > 0 ? 'p' : 'n', `🤝 loyauté ${e.loyaute > 0 ? '+' : ''}${e.loyaute}`);
    return c.join('') || '<u class="m">Aucune conséquence</u>';
  };
  const GRAV = { mineur: ['Mineur', '#E8AE7C'], moyen: ['Moyen', '#E3836B'], majeur: ['Majeur', '#EE5F78'] };

  function _renderScandal(st) {
    const s = st.s; const sc = s.scenario; const good = !!st.good; const g = GRAV[s.gravite] || GRAV.mineur; const m = A().METIER_BY_ID[s.metier] || {};
    const vurl = st.vie && window.CW_VIE_IMG && window.CW_VIE_IMG[s.ev];
    const vpart = vurl ? Array.from({ length: 14 }, (_, k) => `<i class="vp" style="left:${(k * 37 + 7) % 96}%;animation-delay:${(k * 0.43) % 6}s;animation-duration:${(5 + (k % 4)).toFixed(1)}s"></i>`).join('') : '';
    const vstage = vurl
      ? `<div class="sq-ph vi ${good ? 'bon' : 'mal'}"><img class="vimg-i" src="${vurl}" alt="" style="--ox:${30 + (s.ev.length * 7) % 40}%;--oy:${25 + (s.ev.length * 11) % 40}%" onerror="var p=this.closest('.sq-ph');p.classList.remove('vi');p.classList.add('${good ? 'superbe' : 'scandale'}');p.parentNode.classList.remove('vimg');this.outerHTML=${JSON.stringify(sqImg(s.id)).replace(/"/g, '&quot;')}"><div class="vgrad"></div><div class="vlux"></div>${vpart}<span class="fam">${good ? '✨' : '💬'}</span></div>`
      : `<div class="sq-ph ${good ? 'superbe' : 'scandale'}">${sqImg(s.id)}<span class="fam">${st.vie ? '💬' : good ? '✨' : '⚠️'}</span></div>`;
    _shell(st.j, `<div class="sq-stage${vurl ? ' vimg' : ''}">${vstage}
      <div class="sq-tx">${st.vie ? '<div class="sq-alert" style="background:#7B5EA7;color:#fff">💬 VIE PRIVÉE</div>' : good ? '<div class="sq-alert" style="background:#B8975E;color:#150E24">BONNE SURPRISE</div>' : `<div class="sq-alert">SCANDALE · <span style="color:${g[1] === '#E8AE7C' ? '#FFE3C8' : '#fff'}">${g[0].toUpperCase()}</span></div>`}
        <div class="sq-day">${JOURS[st.j]} · ${esc(name(s.id))} · ${esc(s.lieu || m.name || '')}</div>
        <div class="sq-sct">${esc(sc.titre)}</div><div class="sq-stx">${esc(sc.texte)}</div>${(window.CWProg && !CWProg.prog().hint.scandale && (CWProg.prog().hint.scandale = true)) ? '<div class="sq-pf" style="border-color:#E3C58F;color:#F0D9A4">💡 <b>Première fois :</b> chaque bouton indique ses effets (or, énergie, humeur, réputation, statistique, indisponibilité). À toi de choisir le meilleur compromis.</div>' : ''}${sc.profil ? `<div class="sq-pf">🎭 <b>${esc(sc.profil.nom)}</b> : ${esc(sc.profil.note)}</div>` : ''}
        <div class="sq-ch">${sc.choix.map((c, n) => `<button class="sq-c" data-c="${n}" style="animation-delay:${.35 + n * .12}s"><b>${esc(c.label)}</b><span>${esc(c.hint)}</span><div class="sq-fx">${effChips(c.eff)}</div></button>`).join('')}</div></div></div>`, '<span style="font-size:.78rem;color:#B9ADCB">Choisis comment l\'agence réagit.</span>');
    if (good || st.vie) _fx('spark'); else { if (window.CWFX) CWFX.sfx('sting'); const f = document.createElement('div'); f.className = 'sq-flash'; _o.el.appendChild(f); }
    const bar = _o.el.querySelector('.sq-bar'); if (bar) bar.style.visibility = 'hidden';
    _o.el.querySelectorAll('[data-c]').forEach(btn => btn.addEventListener('click', () => {
      const issue = A().resoudreScandale(s, +btn.dataset.c);
      const tx = _o.el.querySelector('.sq-tx');
      tx.innerHTML = `<div class="sq-alert" style="background:#4C7A62">DÉCISION PRISE</div><div class="sq-sct">${esc(sc.titre)}</div><div class="sq-res"><div class="sq-stx">« ${esc(issue.label)} »</div><div class="sq-fx fx">${effChips(issue.effets)}</div></div>`;
      const bot = _o.el.querySelector('.sq-bot'); const hint = bot.lastElementChild; hint.outerHTML = '<button class="sq-next" id="sq-next">Continuer ▸</button>';
      bot.querySelector('#sq-next').addEventListener('click', _next);
      _o.timer = setTimeout(_next, _o.skipping ? 900 : 4200);
    }));
  }

  /** Carte illustrée d'une actualité (évènement du monde, opération d'une rivale). */
  function _renderNews(st) {
    const cls = st.good ? 'bon' : 'mal'; const parts = Array.from({ length: 14 }, (_, k) => `<i class="vp" style="left:${(k * 37 + 7) % 96}%;animation-delay:${(k * 0.43) % 6}s;animation-duration:${(5 + (k % 4)).toFixed(1)}s"></i>`).join('');
    _shell(-1, `<div class="sq-stage vimg"><div class="sq-ph vi ${cls}"><img class="vimg-i" src="${st.img}" alt="" onerror="this.closest('.sq-stage').style.display='none';window.CWSeq&&CWSeq._skipNews&&CWSeq._skipNews()"><div class="vgrad"></div><div class="vlux"></div>${parts}<span class="fam">${esc(st.ic || '')}</span></div>
      <div class="sq-tx"><div class="sq-alert" style="background:${st.good ? '#B8975E;color:#150E24' : '#7B5EA7;color:#fff'}">${st.tag}</div><div class="sq-sct">${esc(st.titre)}</div><div class="sq-stx">${esc(st.texte)}</div></div></div>`, '<button class="sq-next" id="sq-next">Continuer ▸</button>');
    _o.el.querySelector('#sq-next').addEventListener('click', _next); _fx(st.good ? 'spark' : ''); _timer(_o.skipping ? 60 : 4200);
  }
  function _renderIntro() {
    const s = _o.b.saison;
    _shell(-1, `<div class="sq-stage"><div class="sq-end"><div style="font-size:4.2rem;animation:sqStamp .6s both">${esc(s.icon)}</div><div class="sq-day">Semaine ${_o.b.semaine} · temps fort</div><b style="font-size:2.2rem">${esc(s.name)}</b><div class="sq-ph2" style="font-style:normal">${esc(s.desc)}</div></div></div>`, '<button class="sq-next" id="sq-next">C\'est parti ▸</button>');
    _o.el.querySelector('#sq-next').addEventListener('click', _next); _fx('conf'); _timer(_o.skipping ? 60 : 2400);
  }
  function _renderEnd() {
    const b = _o.b; const net = b.gains - b.loyer - (b.salaires || 0);
    const eu = jourImg(net >= 0 ? 'finBonne' : 'finMauvaise');
    if (eu) { _shell(6, `<div class="sq-stage vimg">${jourPanel(eu, net >= 0 ? 'bon' : 'mal', '')}<div class="sq-tx"><div class="sq-day">Fin de semaine ${b.semaine}</div><div class="sq-gain ${net < 0 ? 'neg' : ''}" style="animation-delay:.3s">${fmt(b.gains)}</div><div class="sq-ph2" style="font-style:normal">de gains cette semaine${b.reputation ? ` · ${b.reputation > 0 ? '+' : ''}${b.reputation} réputation` : ''}</div></div></div>`, '<button class="sq-next" id="sq-next">Voir le bilan ▸</button>');
      _o.el.querySelector('#sq-next').addEventListener('click', _finish); _fx(net >= 0 ? 'spark' : ''); _o.timer = setTimeout(_finish, _o.skipping ? 200 : 3200); return; }
    _shell(6, `<div class="sq-stage"><div class="sq-end"><div class="sq-day">Fin de semaine ${b.semaine}</div><b>${fmt(b.gains)}</b><div class="sq-ph2" style="font-style:normal">de gains cette semaine${b.reputation ? ` · ${b.reputation > 0 ? '+' : ''}${b.reputation} réputation` : ''}</div></div></div>`, '<button class="sq-next" id="sq-next">Voir le bilan ▸</button>');
    _o.el.querySelector('#sq-next').addEventListener('click', _finish); _fx('spark'); _o.timer = setTimeout(_finish, _o.skipping ? 200 : 2200);
  }

  return { play, stop, _skipNews: () => { if (_o && _o.steps[_o.i] && _o.steps[_o.i].t === 'news') _next(); } };
})();
if (typeof window !== 'undefined') window.CWSeq = CWSeq;
