/**
 * defile-ui.js — Écran du Défilé (mode de jeu à part). Utilise CWDefileMode (moteur) et CWDefileStage (effets).
 * Un défilé par semaine. Débloqué au niveau d'agence 4.
 */
const CWDefileUI = (() => {
  'use strict';
  const NIV_REQUIS = 4;
  const M = () => window.CWDefileMode, CC = () => window.CWCaracteres, A = () => window.CWAgence;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let S = null;   // état de l'écran

  const ouvert = () => { try { return A().niveauAgence(A().ensure().renommee) >= NIV_REQUIS; } catch (_) { return false; } };
  const dejaFait = () => { const a = A().ensure(); return a.defile && a.defile.semaine === a.semaine; };

  function css() {
    if (document.getElementById('dfm-css')) return; const s = document.createElement('style'); s.id = 'dfm-css';
    s.textContent = `
#screen-defile{ overflow:auto; background:radial-gradient(ellipse at 50% -10%,#3b2046,#140c22 60%); color:#F3EAD7; font-family:'Figtree',sans-serif; }
.dfm{ position:relative; max-width:1100px; margin:0 auto; padding:18px 18px 90px; }
.dfm-top{ display:flex; align-items:center; gap:12px; margin-bottom:14px; }
.dfm-top h2{ margin:0; font-family:'Red Hat Display',sans-serif; font-size:1.5rem; color:#E3C58F; flex:1; }
.dfm-btn{ border:1px solid rgba(227,197,143,.5); background:rgba(45,31,72,.8); color:#F3EAD7; padding:9px 16px; border-radius:12px; font-weight:700; cursor:pointer; font-size:.88rem; }
.dfm-btn:hover{ border-color:#E3C58F; background:rgba(70,47,100,.9); }
.dfm-btn.go{ background:linear-gradient(180deg,#F1D79E,#C79B4F); color:#2a1a0c; border-color:#F6E7C6; }
.dfm-btn[disabled]{ opacity:.45; cursor:default; }
.dfm-box{ border:1px solid rgba(227,197,143,.25); background:rgba(28,18,46,.78); border-radius:16px; padding:14px 16px; margin-bottom:14px; }
.dfm-box h3{ margin:0 0 10px; font-size:.78rem; letter-spacing:.12em; text-transform:uppercase; color:#CBBFE0; }
.dfm-row{ display:flex; gap:10px; flex-wrap:wrap; }
.dfm-chip{ display:flex; align-items:center; gap:8px; padding:8px 12px; border-radius:12px; border:1px solid rgba(255,255,255,.14); background:rgba(255,255,255,.04); cursor:pointer; font-size:.86rem; }
.dfm-chip.on{ border-color:#E3C58F; background:rgba(227,197,143,.14); box-shadow:0 0 14px rgba(227,197,143,.2); }
.dfm-chip small{ color:#CBBFE0; }
.dfm-av{ width:34px; height:34px; border-radius:50%; background:#2b1c40 center/cover; border:1px solid rgba(227,197,143,.5); flex-shrink:0; }
.dfm-prog{ width:100%; border-collapse:collapse; }
.dfm-prog td{ padding:6px 8px; border-top:1px solid rgba(255,255,255,.07); font-size:.86rem; vertical-align:middle; }
.dfm-prog tr:first-child td{ border-top:0; }
.dfm-n{ color:#E3C58F; font-weight:800; width:28px; }
.dfm-th{ display:flex; align-items:center; gap:8px; }
.dfm-pick{ cursor:pointer; display:inline-flex; align-items:center; gap:8px; padding:5px 10px; border-radius:10px; background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.14); min-width:150px; }
.dfm-pick:hover{ border-color:#E3C58F; }
.dfm-tal{ cursor:pointer; padding:4px 9px; border-radius:10px; border:1px dashed rgba(255,255,255,.25); color:#CBBFE0; font-size:.78rem; user-select:none; }
.dfm-tal.on{ border:1px solid #E3C58F; color:#2a1a0c; background:#E3C58F; font-weight:800; }
.dfm-est{ color:#CBBFE0; font-size:.78rem; }
.dfm-vs{ display:grid; grid-template-columns:1fr auto 1fr; gap:14px; align-items:start; }
.dfm-vs .mid{ align-self:center; font-weight:900; color:#E3C58F; font-size:1.2rem; }
.dfm-side b{ display:block; margin-bottom:6px; }
.dfm-mini{ display:flex; align-items:center; gap:8px; margin:4px 0; font-size:.84rem; }
.dfm-mini em{ font-style:normal; color:#CBBFE0; font-size:.74rem; }
.dfm-score{ display:flex; justify-content:space-between; align-items:baseline; font-family:'Red Hat Display',sans-serif; font-weight:900; font-size:2rem; margin:6px 0 12px; }
.dfm-score .p{ color:#E3C58F; } .dfm-score .e{ color:#C9A3F2; }
.dfm-rd{ display:grid; grid-template-columns:30px 1fr 1fr; gap:10px; padding:9px 12px; margin:6px 0; border-radius:12px; background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.1); animation:dfmIn .45s ease both; }
@keyframes dfmIn{ from{opacity:0; transform:translateY(8px)} to{opacity:1; transform:none} }
.dfm-rd .c{ padding:4px 6px; border-radius:10px; } .dfm-rd .c.win{ background:rgba(227,197,143,.14); box-shadow:inset 0 0 0 1px rgba(227,197,143,.55); }
.dfm-rd .t{ font-size:.74rem; color:#CBBFE0; } .dfm-rd .pts{ font-weight:900; font-size:1.05rem; }
.dfm-ev{ font-size:.74rem; color:#F1D79E; margin-top:2px; }
.dfm-canvas{ position:fixed; inset:0; width:100%; height:100%; pointer-events:none; z-index:3; }
.dfm-res{ text-align:center; padding:22px 14px; }
.dfm-res h1{ margin:0 0 6px; font-family:'Red Hat Display',sans-serif; font-size:2.2rem; }
.dfm-gain{ display:flex; justify-content:center; gap:18px; flex-wrap:wrap; margin:12px 0; font-weight:800; }
.dfm-lock{ opacity:.9; text-align:center; padding:40px 10px; color:#CBBFE0; }
.dfm-tip{ font-size:.8rem; color:#CBBFE0; margin:4px 0 0; }
@media (max-width:720px){ .dfm-vs{ grid-template-columns:1fr; } .dfm-vs .mid{ display:none; } .dfm-pick{ min-width:0; } }`;
    document.head.appendChild(s);
  }

  const av = f => f.portrait ? `<span class="dfm-av" style="background-image:url('${esc(f.portrait)}')"></span>` : `<span class="dfm-av" style="display:flex;align-items:center;justify-content:center">${f.cote === 'rivale' ? '🎭' : f.invitee ? '✨' : '👤'}</span>`;
  const emb = (id, sz) => { try { return CC().emblem(id, sz || 22); } catch (_) { return ''; } };
  const kname = id => (CC().BY_ID[id] || {}).name || '—';
  const statTag = k => `<span style="color:${CC().STAT_COLOR[k]}">${CC().STAT_ICON[k] || ''} ${CC().STAT_LABEL[k]}</span>`;

  function disponibles() {
    const a = A().ensure(); return a.actifs.filter(id => (a.mannequins[id] || {}).indispoJusqua <= a.semaine || !(a.mannequins[id] || {}).indispoJusqua).map(id => M().fighterDe(id)).filter(Boolean);
  }
  const total = f => CC().STATS.reduce((s, k) => s + f.stats[k], 0);

  function init() {
    const a = A().ensure(); const dispo = disponibles().sort((x, y) => total(y) - total(x));
    const classe = A().classement(); const me = classe.findIndex(x => x.joueur);
    const rivaux = classe.filter(x => !x.joueur).sort((x, y) => Math.abs(x.renommee - a.renommee) - Math.abs(y.renommee - a.renommee)).slice(0, 4);
    S = { phase: 'setup', dispo, sel: dispo.slice(0, 3).map(f => f.id), rivaux, rival: (rivaux[0] || {}).id, seed: Date.now() % 100000, prog: null, A: null };
    S.prog = M().programme(M().rngFrom(S.seed));
    reA(true);
  }
  const equipe = () => { const t = S.sel.map(id => S.dispo.find(f => f.id === id)).filter(Boolean); return M().completer(t, A().ensure().semaine); };
  const rivalObj = () => S.rivaux.find(r => r.id === S.rival) || S.rivaux[0];
  function equipeRiv() { const t = equipe(); return M().equipeRivale(rivalObj(), M().contexte(t), A().ensure().semaine); }
  function reA(auto) { S.team = equipe(); S.eTeam = equipeRiv(); if (auto || !S.A || S.A.some(s => s && !S.team.find(f => f.id === s.id))) S.A = M().autoAssign(S.prog, S.team); }

  function render() {
    css(); const el = document.getElementById('screen-defile'); if (!el) return; if (!window.CWDefileMode) { el.innerHTML = '<div class="dfm"><p>Moteur indisponible.</p></div>'; return; }
    if (!ouvert()) { el.innerHTML = `<div class="dfm"><div class="dfm-top"><button class="dfm-btn" id="dfm-back">‹ Retour</button><h2>👗 Défilé</h2></div><div class="dfm-box dfm-lock">🔒 Le Défilé se débloque au niveau ${NIV_REQUIS} de l'agence.</div></div>`; el.querySelector('#dfm-back').onclick = () => CWGameUI.showScreen('hub'); return; }
    if (!S || S.phase === 'setup' && !S.prog) init();
    if (S.phase === 'setup') return renderSetup(el);
    if (S.phase === 'play') return renderPlay(el);
    renderResult(el);
  }

  function renderSetup(el) {
    const done = dejaFait(); const team = S.team, E = S.eTeam;
    const slotsUsed = S.sel.length;
    const rivH = S.rivaux.map(r => `<div class="dfm-chip${r.id === S.rival ? ' on' : ''}" data-riv="${esc(r.id)}">${r.icon} <div><b>${esc(r.name)}</b><br><small>Renommée ${r.renommee} · rang ${r.rang}</small></div></div>`).join('');
    const mH = S.dispo.map(f => `<div class="dfm-chip${S.sel.includes(f.id) ? ' on' : ''}" data-m="${esc(f.id)}">${av(f)}${emb(f.caractere, 20)}<div><b>${esc(f.name)}</b><br><small>${esc(kname(f.caractere))} · niv. ${f.level}</small></div></div>`).join('') || '<small>Aucune mannequin disponible : des invitées défileront pour toi.</small>';
    const rows = S.prog.map((p, i) => {
      const s = S.A[i]; const f = team.find(x => x.id === s.id); const T = M().talentDe(f); const aff = M().affinite(f, p.theme);
      return `<tr><td class="dfm-n">${p.round}</td><td>${statTag(p.stat)}</td><td><span class="dfm-th">${emb(p.theme, 22)}${esc(kname(p.theme))}</span></td>
        <td><span class="dfm-pick" data-pk="${i}">${av(f)}<span>${esc(f.name)}${f.invitee ? ' <small>(invitée)</small>' : ''}</span></span></td>
        <td class="dfm-est">≈ ${M().estime(f, p)}${aff.label ? ' · ' + esc(aff.label) : ''}</td>
        <td><span class="dfm-tal${s.talent ? ' on' : ''}" data-tl="${i}" title="${esc(T.nom + ' — ' + T.txt)}">${T.icon} ${esc(T.nom)}</span></td></tr>`; }).join('');
    const side = (T, titre) => `<div class="dfm-side"><b>${titre}</b>${T.map(f => `<div class="dfm-mini">${av(f)}${emb(f.caractere, 18)}<span>${esc(f.name)} <em>${esc(kname(f.caractere))}</em></span></div>`).join('')}</div>`;
    el.innerHTML = `<div class="dfm"><div class="dfm-top"><button class="dfm-btn" id="dfm-back">‹ Retour</button><h2>👗 Défilé</h2><button class="dfm-btn" id="dfm-new" title="Tirer un autre programme">🎲 Autre programme</button></div>
      ${done ? '<div class="dfm-box">Tu as déjà défilé cette semaine. Reviens la semaine prochaine !</div>' : ''}
      <div class="dfm-box"><h3>Agence adverse</h3><div class="dfm-row">${rivH}</div></div>
      <div class="dfm-box"><h3>Ton équipe (${slotsUsed}/3)</h3><div class="dfm-row">${mH}</div>${slotsUsed < 3 ? '<p class="dfm-tip">Il manque des mannequins : des invitées complètent l\'équipe avec des stats un peu plus faibles.</p>' : ''}</div>
      <div class="dfm-box dfm-vs">${side(team, 'Ton équipe')}<div class="mid">VS</div>${side(E, rivalObj() ? esc(rivalObj().name) : 'Rivale')}</div>
      <div class="dfm-box"><h3>Programme — 9 passages (3 par mannequin, 1 Talent chacune)</h3>
        <table class="dfm-prog">${rows}</table>
        <p class="dfm-tip">Clique sur une mannequin pour changer qui défile. Le Talent ne se place qu'une fois par mannequin. L'adversaire a aussi sa propre stratégie, tenue secrète.</p></div>
      <div class="dfm-row" style="justify-content:flex-end"><button class="dfm-btn" id="dfm-auto">✨ Placement auto</button><button class="dfm-btn go" id="dfm-go" ${done ? 'disabled' : ''}>Lancer le défilé</button></div></div>`;
    const q = s => el.querySelector(s);
    q('#dfm-back').onclick = () => CWGameUI.showScreen('hub');
    q('#dfm-new').onclick = () => { S.seed = (S.seed * 31 + 7) % 100000; S.prog = M().programme(M().rngFrom(S.seed)); reA(true); render(); };
    q('#dfm-auto').onclick = () => { S.A = M().autoAssign(S.prog, S.team); render(); };
    el.querySelectorAll('[data-riv]').forEach(n => n.onclick = () => { S.rival = n.dataset.riv; S.eTeam = equipeRiv(); render(); });
    el.querySelectorAll('[data-m]').forEach(n => n.onclick = () => { const id = n.dataset.m; const i = S.sel.indexOf(id); if (i >= 0) S.sel.splice(i, 1); else if (S.sel.length < 3) S.sel.push(id); else return; reA(true); render(); });
    el.querySelectorAll('[data-pk]').forEach(n => n.onclick = () => {   // change la mannequin : suivante qui a encore de la place
      const i = +n.dataset.pk, cur = S.A[i].id; const ids = S.team.map(f => f.id); const cnt = id => S.A.filter(s => s.id === id).length;
      for (let k = 1; k <= ids.length; k++) { const nx = ids[(ids.indexOf(cur) + k) % ids.length]; if (nx !== cur && cnt(nx) < M().USES) { S.A[i] = { id: nx, talent: false }; break; } }
      // garde au plus 1 talent par mannequin
      render(); });
    el.querySelectorAll('[data-tl]').forEach(n => n.onclick = () => { const i = +n.dataset.tl; const id = S.A[i].id; const was = S.A[i].talent; S.A.forEach(s => { if (s.id === id) s.talent = false; }); S.A[i].talent = !was; render(); });
    q('#dfm-go').onclick = () => lancer();
  }

  function lancer() {
    if (dejaFait()) return; const v = M().valide(S.prog, S.A, S.team);
    if (!v.ok) { alert(v.raison); return; }
    // une mannequin sans Talent placé ? on place automatiquement le Talent sur son meilleur passage (pas de perte sèche)
    S.team.forEach(f => { if (!S.A.some(s => s.id === f.id && s.talent)) { let bi = -1, bs = -1; S.A.forEach((s, i) => { if (s.id === f.id) { const e = M().estime(f, S.prog[i]); if (e > bs) { bs = e; bi = i; } } }); if (bi >= 0) S.A[bi].talent = true; } });
    const eA = M().autoAssign(S.prog, S.eTeam);
    S.res = M().resolve(S.prog, S.A, eA, S.team, S.eTeam); S.shown = 0; S.phase = 'play'; render();
  }

  function stage() {
    let c = document.getElementById('dfm-canvas'); if (!c) { c = document.createElement('canvas'); c.id = 'dfm-canvas'; c.className = 'dfm-canvas'; document.body.appendChild(c); }
    try { CWDefileStage.mount(c); } catch (_) {} return c;
  }
  function fin() { try { CWDefileStage.unmount(); } catch (_) {} const c = document.getElementById('dfm-canvas'); if (c) c.remove(); }

  function renderPlay(el) {
    const R = S.res; const n = S.shown; const last = R.log[n - 1] || { pTot: 0, eTot: 0 };
    const rd = R.log.slice(0, n).reverse().map(r => {
      const pf = S.team.find(f => f.id === r.pId), ef = S.eTeam.find(f => f.id === r.eId);
      const cell = (f, name, side, base, mult, aff, forme, T, score, win) => `<div class="c${win ? ' win' : ''}"><div>${esc(name)} ${T ? `<span title="${esc(T.txt)}">${T.icon}</span>` : ''}</div><div class="t">${r.stat === (side === 'p' ? r.pStatKey : r.eStatKey) ? statTag(r.stat) : statTag(side === 'p' ? r.pStatKey : r.eStatKey)} ${Math.round(base)} × ${mult.toFixed(2)}${aff ? ' (' + esc(aff) + ')' : ''} · forme ${forme} %</div><div class="pts">${score}</div></div>`;
      return `<div class="dfm-rd"><b style="color:#E3C58F">${r.round}</b>${cell(pf, r.pName, 'p', r.pBase, r.pMult, r.pAff, r.pForme, r.pTalent, r.pScore, r.gagnant === 'p')}${cell(ef, r.eName, 'e', r.eBase, r.eMult, r.eAff, r.eForme, r.eTalent, r.eScore, r.gagnant === 'e')}<div style="grid-column:1/-1">${emb(r.theme, 16)} <span class="t">Thème : ${esc(kname(r.theme))} · jugé sur ${statTag(r.stat)}</span>${r.events.map(e => `<div class="dfm-ev">${esc(e.t)}</div>`).join('')}</div></div>`; }).join('');
    el.innerHTML = `<div class="dfm"><div class="dfm-top"><h2>👗 Défilé en cours — passage ${Math.min(n + 1, 9)}/9</h2><button class="dfm-btn" id="dfm-skip">Passer ›</button></div>
      <div class="dfm-box"><div class="dfm-score"><span class="p">${last.pTot}</span><span style="font-size:.9rem;color:#CBBFE0">${esc(rivalObj().name)}</span><span class="e">${last.eTot}</span></div>${rd}</div></div>`;
    const c = stage();
    const q = s => el.querySelector(s); q('#dfm-skip').onclick = () => { clearTimeout(S.tm); S.shown = 9; S.phase = 'result'; applique(); render(); };
    if (n > 0) { const r = R.log[n - 1]; try { if (r.gagnant) CWDefileStage.burst(innerWidth * (r.gagnant === 'p' ? 0.3 : 0.7), innerHeight * 0.4, { count: 30, palette: r.gagnant === 'p' ? 'gold' : 'violet' }); } catch (_) {} }
    if (n >= 9) { S.tm = setTimeout(() => { S.phase = 'result'; applique(); render(); }, 1200); return; }
    S.tm = setTimeout(() => { if (!el.classList.contains('active')) { onLeave(); return; } S.shown++; renderPlay(el); }, n === 0 ? 700 : 1500);
  }

  function applique() {
    if (S.applique) return; S.applique = true; const a = A().ensure(); const R = S.res; const niv = A().niveauAgence(a.renommee);
    const marge = Math.abs(R.pTot - R.eTot) / Math.max(1, R.pTot + R.eTot);
    const rw = M().recompenses(R.gagnant, niv, marge); const ren = R.gagnant === 'joueur' ? 3 + 2 * niv : 0;
    S.gain = Object.assign({}, rw, { ren });
    try { CWGameState.modifyResources({ gold: rw.or }); const p = CWGameState.getPlayer(); p.reputation = (p.reputation || 0) + rw.rep; a.renommee += ren;
      const r = a.rivales[S.rival]; if (r && rw.rival) r.renommee = Math.max(0, r.renommee * (1 + rw.rival)); CWGameState.modifyResources({}); } catch (e) { console.warn(e); }
    a.defile = { semaine: a.semaine, victoires: ((a.defile || {}).victoires || 0) + (R.gagnant === 'joueur' ? 1 : 0), total: ((a.defile || {}).total || 0) + 1 };
    try { if (R.gagnant === 'joueur') { CWDefileStage.rain({ palette: 'gold' }); } } catch (_) {}
  }

  function renderResult(el) {
    const R = S.res, g = S.gain || {}; const t = R.gagnant === 'joueur' ? ['🏆 Victoire !', '#E3C58F'] : R.gagnant === 'nul' ? ['🤝 Égalité', '#CBBFE0'] : ['Défaite', '#C9A3F2'];
    el.innerHTML = `<div class="dfm"><div class="dfm-box dfm-res"><h1 style="color:${t[1]}">${t[0]}</h1><div class="dfm-score" style="justify-content:center;gap:28px"><span class="p">${R.pTot}</span><span style="font-size:1rem;color:#CBBFE0">contre ${esc(rivalObj().name)}</span><span class="e">${R.eTot}</span></div>
      <div class="dfm-gain"><span>🪙 +${g.or || 0}</span><span>⭐ +${g.rep || 0} réputation</span>${g.ren ? `<span>📈 +${g.ren} renommée</span>` : ''}</div>
      <div class="dfm-row" style="justify-content:center"><button class="dfm-btn" id="dfm-rev">Revoir le détail</button><button class="dfm-btn go" id="dfm-ok">Retour au hub</button></div></div></div>`;
    el.querySelector('#dfm-ok').onclick = () => { fin(); S = null; CWGameUI.showScreen('hub'); };
    el.querySelector('#dfm-rev').onclick = () => { S.phase = 'play'; S.shown = 9; renderDetail(el); };
  }
  function renderDetail(el) { S.phase = 'result'; const keep = S.tm; clearTimeout(keep); const R = S.res; S.shown = 9; el.innerHTML = ''; S.phase = 'play'; renderPlay(el); clearTimeout(S.tm);
    const top = el.querySelector('.dfm-top'); if (top) top.innerHTML = '<h2>Détail du défilé</h2><button class="dfm-btn" id="dfm-bk">‹ Résultat</button>'; el.querySelector('#dfm-bk').onclick = () => { S.phase = 'result'; render(); }; }

  function onLeave() { fin(); if (S && S.phase === 'play') { clearTimeout(S.tm); S.shown = 9; S.phase = 'result'; applique(); } }

  return { render, ouvert, dejaFait, NIV_REQUIS, onLeave, _state: () => S, _reset: () => { fin(); S = null; } };
})();
if (typeof window !== 'undefined') window.CWDefileUI = CWDefileUI;
