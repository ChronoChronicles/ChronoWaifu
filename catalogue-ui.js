/**
 * catalogue-ui.js — Catalogue des mannequins (formes de base).
 *   États : possédée (même si une rivale la débauche) · vue (aperçue au Grand Casting) · inconnue (floutée, aucune info).
 *   Complétion = (mannequins possédées + tenues débloquées) / (mannequins + tenues). Paliers de récompense : CWAgence.CONFIG.catalogueRecompenses.
 * Dépend de CWAgence, CWBook, CWCaracteres, CWGameState. Écran : #screen-catalogue (CWCatalogueUI.render()).
 */
const CWCatalogueUI = (() => {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const A = () => window.CWAgence, CC = () => window.CWCaracteres;
  const RAR = { common: 'Commune', uncommon: 'Peu commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire', mythic: 'Mythique' };
  const RAR_COL = { common: '#B9ADCB', uncommon: '#9CC9AE', rare: '#7FD0E0', epic: '#C69CF0', legendary: '#E3C58F', mythic: '#EE8A97' };
  const ORD = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  let F = { etat: 'tous', rar: 'tous', kar: 'tous', q: '', tri: 'rar' };
  let _prevPct = null;

  const CSS = `
  #screen-catalogue .cg-hero{display:flex;gap:22px;align-items:center;flex-wrap:wrap;padding:16px 20px;border-radius:18px;border:1px solid rgba(227,197,143,.4);background:linear-gradient(135deg,rgba(46,33,72,.95),rgba(21,14,36,.98));box-shadow:0 12px 36px rgba(0,0,0,.4);margin-bottom:14px}
  #screen-catalogue .cg-ring{position:relative;width:112px;height:112px;flex:none}
  #screen-catalogue .cg-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
  #screen-catalogue .cg-ring b{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:var(--font-display);font-size:1.55rem;color:#fff;line-height:1}
  #screen-catalogue .cg-ring b small{font-size:.58rem;color:var(--text-dim);letter-spacing:.1em;text-transform:uppercase;margin-top:3px;font-family:var(--font-body)}
  #screen-catalogue .cg-mid{flex:1;min-width:260px;display:flex;flex-direction:column;gap:10px}
  #screen-catalogue .cg-cnt{display:flex;gap:10px;flex-wrap:wrap}
  #screen-catalogue .cg-c{flex:1;min-width:120px;background:rgba(33,23,54,.8);border:1px solid var(--border);border-radius:12px;padding:7px 12px;display:flex;flex-direction:column}
  #screen-catalogue .cg-c b{font-family:var(--font-display);font-size:1.25rem;color:var(--gold,#E3C58F);line-height:1.1}#screen-catalogue .cg-c span{font-size:.68rem;color:var(--text-dim)}
  #screen-catalogue .cg-track{position:relative;height:10px;border-radius:9px;background:rgba(255,255,255,.08);margin:8px 8px 30px}
  #screen-catalogue .cg-fill{height:100%;border-radius:9px;background:linear-gradient(90deg,#B8905A,#E3C58F);transition:width 1s cubic-bezier(.2,.8,.2,1)}
  #screen-catalogue .cg-pal{position:absolute;top:50%;transform:translate(-50%,-50%);width:22px;height:22px;border-radius:50%;background:#1b1230;border:2px solid #5a4a80;display:flex;align-items:center;justify-content:center;font-size:.62rem;cursor:help}
  #screen-catalogue .cg-pal.ok{border-color:#E3C58F;background:#3a2c14;box-shadow:0 0 10px rgba(227,197,143,.55)}
  #screen-catalogue .cg-pal i{position:absolute;top:26px;font-style:normal;font-size:.6rem;color:var(--text-dim);white-space:nowrap}
  #screen-catalogue .cg-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px}
  #screen-catalogue .cg-chip{border:1px solid var(--border);background:rgba(33,23,54,.9);color:var(--text-dim);border-radius:99px;padding:4px 13px;font:600 .76rem var(--font-body);cursor:pointer;transition:transform .12s,border-color .12s}
  #screen-catalogue .cg-chip:hover{transform:translateY(-1px)}#screen-catalogue .cg-chip.on{border-color:#E3C58F;color:#E3C58F;background:rgba(227,197,143,.1)}
  #screen-catalogue .cg-sel,#screen-catalogue .cg-q{background:rgba(33,23,54,.9);border:1px solid var(--border);color:var(--text);border-radius:10px;padding:5px 10px;font:.78rem var(--font-body)}
  #screen-catalogue .cg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
  #screen-catalogue .cg-card{position:relative;aspect-ratio:3/4;border-radius:16px;overflow:hidden;border:1px solid rgba(227,197,143,.3);background:#1b1230;cursor:pointer;transition:transform .18s,box-shadow .18s,border-color .18s;animation:cgPop .4s both}
  #screen-catalogue .cg-card:hover{transform:translateY(-4px);border-color:#E3C58F;box-shadow:0 14px 30px rgba(0,0,0,.5),0 0 18px rgba(227,197,143,.22)}
  #screen-catalogue .cg-card.inconnue{cursor:default;border-color:var(--border)}#screen-catalogue .cg-card.inconnue:hover{transform:none;box-shadow:none}
  #screen-catalogue .cg-card.full{border-color:#E3C58F;box-shadow:0 0 0 1px #E3C58F,0 0 22px rgba(227,197,143,.35)}
  #screen-catalogue .cg-im{position:absolute;inset:0;background:#2e2148}
  #screen-catalogue .cg-im img{width:100%;height:100%;object-fit:cover;object-position:center 12%;display:block}
  #screen-catalogue .cg-im .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:3rem;background:linear-gradient(135deg,#3a2a5c,#150E24)}
  #screen-catalogue .cg-card.inconnue .cg-im{filter:blur(16px) saturate(.4) brightness(.5);transform:scale(1.25)}
  #screen-catalogue .cg-card.vue .cg-im{filter:saturate(.75) brightness(.88)}
  #screen-catalogue .cg-ov{position:absolute;left:0;right:0;bottom:0;padding:34px 10px 9px;background:linear-gradient(transparent,rgba(15,10,29,.97) 45%);display:flex;flex-direction:column;gap:3px}
  #screen-catalogue .cg-nm{font-family:var(--font-display);font-weight:700;font-size:.92rem;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #screen-catalogue .cg-rb{align-self:flex-start;border-radius:5px;padding:1px 8px;font-size:.58rem;font-weight:800;color:#150E24;letter-spacing:.06em;text-transform:uppercase}
  #screen-catalogue .cg-ft{display:flex;justify-content:space-between;align-items:center;font-size:.68rem;color:var(--text-dim)}
  #screen-catalogue .cg-ft .ok{color:#E3C58F;font-weight:700}
  #screen-catalogue .cg-tag{position:absolute;top:8px;right:8px;z-index:2;border-radius:99px;padding:2px 9px;font-size:.62rem;font-weight:800;background:rgba(21,14,36,.85);border:1px solid #5a4a80;color:#cfc2e8}
  #screen-catalogue .cg-tag.p{background:rgba(156,201,174,.95);border-color:transparent;color:#150E24}
  #screen-catalogue .cg-lk{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2;width:44px;height:44px;border-radius:50%;background:rgba(21,14,36,.82);border:1.5px solid #5a4a80;display:flex;align-items:center;justify-content:center;font-size:1.1rem}
  #screen-catalogue .cg-kar{position:absolute;top:6px;left:6px;z-index:2}
  #screen-catalogue .cg-empty{grid-column:1/-1;text-align:center;color:var(--text-dim);padding:36px 0;font-size:.9rem}
  @keyframes cgPop{0%{opacity:0;transform:scale(.94)}100%{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){#screen-catalogue *{animation-duration:.01s!important;transition:none!important}}
  `;
  function _css() { if (!document.getElementById('cg-css')) { const s = document.createElement('style'); s.id = 'cg-css'; s.textContent = CSS; document.head.appendChild(s); } }

  const _tri = {
    rar: (x, y) => ORD.indexOf(y.def.rarity) - ORD.indexOf(x.def.rarity) || x.def.name.localeCompare(y.def.name, 'fr'),
    nom: (x, y) => x.def.name.localeCompare(y.def.name, 'fr'),
    ten: (x, y) => (y.tenuesGot / Math.max(1, y.tenuesTotal)) - (x.tenuesGot / Math.max(1, x.tenuesTotal)) || x.def.name.localeCompare(y.def.name, 'fr'),
  };
  function _visible(e) { return e.etat !== 'inconnue'; }   // rareté / caractère / nom ne sont filtrables que si elles sont révélées
  function _passe(e) {
    if (F.etat !== 'tous' && e.etat !== F.etat) return false;
    if (F.rar !== 'tous' && !(_visible(e) && e.def.rarity === F.rar)) return false;
    if (F.kar !== 'tous') { const k = e.etat === 'possedee' && CC().of(e.def); if (!k || k.id !== F.kar) return false; }
    if (F.q.trim() && !(_visible(e) && e.def.name.toLowerCase().includes(F.q.trim().toLowerCase()))) return false;
    return true;
  }
  function _card(e, n) {
    const d = e.def, full = e.etat === 'possedee' && e.tenuesTotal > 0 && e.tenuesGot >= e.tenuesTotal; const k = e.etat === 'possedee' ? CC().of(d) : null;
    const img = d.portrait ? `<img src="${esc(d.portrait)}" alt="" loading="lazy">` : '<div class="ph">👤</div>';
    const tag = e.etat === 'possedee' ? '<span class="cg-tag p">✓ Recrutée</span>' : e.etat === 'vue' ? '<span class="cg-tag">👁 Aperçue</span>' : '';
    const info = e.etat === 'inconnue'
      ? `<div class="cg-ov"><div class="cg-nm">???</div><div class="cg-ft"><span>Inconnue</span></div></div><div class="cg-lk">🔒</div>`
      : `<div class="cg-ov"><span class="cg-rb" style="background:${RAR_COL[d.rarity] || '#E3C58F'}">${RAR[d.rarity] || ''}</span><div class="cg-nm">${esc(d.name)}</div>
          <div class="cg-ft">${e.etat === 'possedee' ? `<span class="${full ? 'ok' : ''}" title="Tenues débloquées">👗 ${e.tenuesGot}/${e.tenuesTotal}${full ? ' ✦' : ''}</span>` : '<span>Fiche partielle</span>'}</div></div>`;
    return `<div class="cg-card ${e.etat} ${full ? 'full' : ''}" data-id="${esc(d.id)}" style="animation-delay:${Math.min(n, 24) * 18}ms"><div class="cg-im">${img}</div>${tag}${k ? `<div class="cg-kar">${CC().emblem(k.id, 28)}</div>` : ''}${info}</div>`;
  }
  function _grid(st) {
    const l = st.liste.filter(_passe).sort(_tri[F.tri] || _tri.rar);
    return l.length ? l.map(_card).join('') : '<div class="cg-empty">Aucune mannequin ne correspond à ces filtres.</div>';
  }
  function _hero(st) {
    const R = 48, C = 2 * Math.PI * R, pct = Math.min(100, st.pct); const from = _prevPct == null ? 0 : _prevPct;
    const pal = st.paliers.map(p => `<div class="cg-pal ${p.atteint ? 'ok' : ''}" style="left:${p.pct}%" title="${p.pct} % — ${p.recompense ? esc(p.recompense.nom || 'Récompense') : 'Récompense à venir'}">${p.atteint ? '✦' : '🎁'}<i>${p.pct}%</i></div>`).join('');
    const next = st.paliers.find(p => !p.atteint);
    return `<div class="cg-hero"><div class="cg-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="${R}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="9"/>
        <circle id="cg-arc" cx="60" cy="60" r="${R}" fill="none" stroke="#E3C58F" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - from / 100)}" data-to="${C * (1 - pct / 100)}"/></svg>
        <b><span id="cg-pct">${Math.floor(pct)} %</span><small>Complétion</small></b></div>
      <div class="cg-mid"><div class="cg-cnt"><div class="cg-c"><b>${st.mannequins.got} / ${st.mannequins.total}</b><span>Mannequins recrutées</span></div>
        <div class="cg-c"><b>${st.tenues.got} / ${st.tenues.total}</b><span>Tenues débloquées</span></div><div class="cg-c"><b>${st.vues}</b><span>Aperçues, à recruter</span></div></div>
        <div><div class="cg-track"><div class="cg-fill" style="width:${pct}%"></div>${pal}</div>
        <div class="bk-dim" style="font-size:.72rem;color:var(--text-dim)">${next ? `Prochain palier : <b>${next.pct} %</b> — récompense à venir.` : 'Tous les paliers sont atteints !'} La complétion compte les mannequins <b>et</b> leurs tenues.</div></div></div></div>`;
  }
  function _bar(st) {
    const kars = (CC().LIST || []).filter(k => st.liste.some(e => e.etat === 'possedee' && CC().of(e.def).id === k.id));
    const ch = (key, v, lbl) => `<button class="cg-chip ${F[key] === v ? 'on' : ''}" data-f="${key}" data-v="${v}">${lbl}</button>`;
    return `<div class="cg-bar">${ch('etat', 'tous', 'Toutes')}${ch('etat', 'possedee', 'Recrutées')}${ch('etat', 'vue', 'Aperçues')}${ch('etat', 'inconnue', 'Inconnues')}
      <select class="cg-sel" id="cg-rar"><option value="tous">Toutes raretés</option>${ORD.map(r => `<option value="${r}" ${F.rar === r ? 'selected' : ''}>${RAR[r]}</option>`).join('')}</select>
      <select class="cg-sel" id="cg-kar"><option value="tous">Tous caractères</option>${kars.map(k => `<option value="${k.id}" ${F.kar === k.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select>
      <input class="cg-q" id="cg-q" type="search" placeholder="Rechercher…" value="${esc(F.q)}">
      <select class="cg-sel" id="cg-tri" style="margin-left:auto"><option value="rar" ${F.tri === 'rar' ? 'selected' : ''}>Tri : rareté</option><option value="nom" ${F.tri === 'nom' ? 'selected' : ''}>Tri : nom</option><option value="ten" ${F.tri === 'ten' ? 'selected' : ''}>Tri : tenues</option></select></div>`;
  }
  function render() {
    const el = document.getElementById('screen-catalogue'); if (!el || !A()) return; _css();
    const st = A().catalogueStats();
    el.innerHTML = `<div class="screen-header"><h2>📖 Catalogue</h2></div>${_hero(st)}${_bar(st)}<div class="cg-grid" id="cg-grid">${_grid(st)}</div>`;
    // animation de l'anneau
    const arc = el.querySelector('#cg-arc'); const to = +arc.dataset.to;
    requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)'; arc.setAttribute('stroke-dashoffset', to); }));
    _prevPct = Math.min(100, st.pct);
    const upd = () => { const s2 = A().catalogueStats(); el.querySelector('#cg-grid').innerHTML = _grid(s2); _bindCards(el); };
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { F[b.dataset.f] = b.dataset.v; el.querySelectorAll(`[data-f="${b.dataset.f}"]`).forEach(x => x.classList.toggle('on', x === b)); upd(); });
    el.querySelector('#cg-rar').onchange = e => { F.rar = e.target.value; upd(); };
    el.querySelector('#cg-kar').onchange = e => { F.kar = e.target.value; upd(); };
    el.querySelector('#cg-tri').onchange = e => { F.tri = e.target.value; upd(); };
    el.querySelector('#cg-q').oninput = e => { F.q = e.target.value; upd(); };
    _bindCards(el);
  }
  function _bindCards(el) { el.querySelectorAll('.cg-card').forEach(c => c.onclick = () => { if (!c.classList.contains('inconnue') && window.CWBook) CWBook.openCatalogue(c.dataset.id); }); }
  const BUILD = 'catalogue-a';
  return { render, BUILD };
})();
if (typeof window !== 'undefined') window.CWCatalogueUI = CWCatalogueUI;
