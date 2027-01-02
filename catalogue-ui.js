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
  let _prevPct = null, _vue = 'mq', _typ = 'base', _onlyOk = false, _tab = 'cat';

  const CSS = `
  #screen-catalogue{min-width:0;max-width:100%;overflow-x:hidden;box-sizing:border-box}
  #screen-catalogue .cg-hero>*,#screen-catalogue .cg-mid,#screen-catalogue .cg-cnt,#screen-catalogue .cg-c{min-width:0}
  #screen-catalogue .cg-mid{min-width:min(260px,100%)}
  #screen-catalogue .cg-cnt .cg-c{flex:1 1 110px}
  #screen-catalogue .cg-bar>*{max-width:100%}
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
  #screen-catalogue .cg-views{display:flex;gap:6px;margin-bottom:12px}
  #screen-catalogue .cg-views .cg-chip{padding:6px 18px;font-size:.82rem}
  #screen-catalogue .cg-types{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}
  #screen-catalogue .cg-ty{min-width:130px;display:flex;align-items:center;gap:10px;padding:9px 14px;border-radius:14px;border:1px solid var(--border);background:rgba(33,23,54,.9);cursor:pointer;transition:transform .12s,border-color .12s,box-shadow .12s;--tc:#E3C58F}
  #screen-catalogue .cg-ty:hover{transform:translateY(-2px)}#screen-catalogue .cg-ty.on{border-color:var(--tc);box-shadow:0 0 16px color-mix(in srgb,var(--tc) 40%,transparent);background:color-mix(in srgb,var(--tc) 12%,#211736)}
  #screen-catalogue .cg-ty .ic{font-size:1.5rem}#screen-catalogue .cg-ty b{display:block;font-family:var(--font-display);font-size:.88rem;color:#fff;line-height:1.1}#screen-catalogue .cg-ty small{font-size:.68rem;color:var(--text-dim)}
  #screen-catalogue .cg-card.tn.lk .cg-im{filter:blur(14px) saturate(.5) brightness(.55);transform:scale(1.2)}
  #cg-modal{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(40,24,70,.85),rgba(8,4,18,.95));animation:cgIn .25s both;font-family:var(--font-body,'Figtree',sans-serif);color:var(--text,#eee)}
  #cg-modal *{box-sizing:border-box}
  #cg-modal .vw{position:relative;width:min(1060px,97vw);height:min(720px,95vh);display:grid;grid-template-columns:minmax(0,46%) minmax(0,1fr);border-radius:20px;overflow:hidden;border:1.5px solid rgba(227,197,143,.6);box-shadow:0 30px 80px rgba(0,0,0,.65);background:linear-gradient(135deg,#251a3d,#150E24)}
  #cg-modal .pv{position:relative;background:#0f0a1d;overflow:hidden}
  #cg-modal .pv .im{position:absolute;inset:0;transition:opacity .28s,filter .3s}
  #cg-modal .pv img{width:100%;height:100%;object-fit:cover;object-position:center 12%;display:block}
  #cg-modal .pv .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:5rem;background:linear-gradient(135deg,var(--tc,#3a2a5c),#150E24)}
  #cg-modal .pv.lk .im{filter:blur(18px) saturate(.5) brightness(.5);transform:scale(1.2)}
  #cg-modal .pv::after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(15,10,29,.96));pointer-events:none}
  #cg-modal .pv .lkc{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:0 30px}
  #cg-modal .pv .lkc .ic{width:62px;height:62px;border-radius:50%;border:1.5px solid #E3C58F;background:rgba(21,14,36,.85);display:flex;align-items:center;justify-content:center;font-size:1.6rem}
  #cg-modal .pv .cap{position:absolute;left:22px;right:22px;bottom:18px;z-index:3}
  #cg-modal .rb{display:inline-block;border-radius:6px;padding:2px 12px;font-weight:800;font-size:.7rem;color:#150E24;letter-spacing:.06em;text-transform:uppercase}
  #cg-modal .pv h2{margin:6px 0 0;font-family:var(--font-display);font-size:2rem;line-height:1;color:#fff}
  #cg-modal .pv .sub{font-size:.85rem;color:#d8cdea;margin-top:4px}
  #cg-modal .rt{padding:20px 22px;display:flex;flex-direction:column;gap:12px;min-height:0;overflow:hidden}
  #cg-modal .rt .lb{font-size:.68rem;font-weight:800;color:#E3C58F;letter-spacing:.12em;text-transform:uppercase}
  #cg-modal .rt h3{margin:2px 0 0;font-family:var(--font-display);font-size:1.5rem;color:#fff}
  #cg-modal .tl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;overflow:auto;padding:4px 2px 6px;scrollbar-width:thin;flex:1;min-height:0;align-content:start}
  #cg-modal .th{position:relative;aspect-ratio:3/4;border-radius:12px;overflow:hidden;border:1.5px solid var(--line,#3b2d57);cursor:pointer;background:#2e2148;transition:transform .15s,border-color .15s,box-shadow .15s}
  #cg-modal .th:hover{transform:translateY(-2px)}#cg-modal .th.on{border-color:var(--tc,#E3C58F);box-shadow:0 0 14px color-mix(in srgb,var(--tc,#E3C58F) 55%,transparent)}
  #cg-modal .th .im{position:absolute;inset:0}#cg-modal .th img{width:100%;height:100%;object-fit:cover;object-position:center 12%;display:block}
  #cg-modal .th .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:2rem;background:linear-gradient(135deg,var(--tc,#3a2a5c),#150E24)}
  #cg-modal .th.lk .im{filter:blur(10px) saturate(.5) brightness(.55);transform:scale(1.2)}
  #cg-modal .th .nm{position:absolute;left:0;right:0;bottom:0;padding:18px 7px 6px;background:linear-gradient(transparent,rgba(15,10,29,.96));font-size:.7rem;font-weight:700;color:#fff;line-height:1.15}
  #cg-modal .th .st{position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;background:rgba(21,14,36,.85);border:1px solid #E3C58F;display:flex;align-items:center;justify-content:center;font-size:.7rem;z-index:2}
  #cg-modal .th.ok .st{background:rgba(156,201,174,.95);border-color:transparent;color:#150E24;font-weight:800}
  #cg-modal .dt{border-top:1px solid var(--line,#3b2d57);padding-top:10px;display:flex;flex-direction:column;gap:6px;min-height:92px}
  #cg-modal .dt b{font-family:var(--font-display);font-size:1.05rem;color:#fff}#cg-modal .dt .d{font-size:.8rem;color:var(--text-dim,#a99cc2);line-height:1.4}
  #cg-modal .bn{display:flex;gap:6px;flex-wrap:wrap}#cg-modal .bn u{text-decoration:none;font-size:.72rem;font-weight:700;border-radius:7px;padding:2px 9px;border:1px solid #9CC9AE;color:#9CC9AE}
  #cg-modal .x{position:absolute;right:12px;top:12px;z-index:6;width:34px;height:34px;border-radius:50%;border:1px solid var(--line,#3b2d57);background:rgba(21,14,36,.9);color:#cfc2e8;font-size:1.05rem;cursor:pointer}#cg-modal .x:hover{color:#fff;border-color:#E3C58F}
  #cg-modal .ar{position:absolute;top:50%;margin-top:-19px;z-index:5;width:38px;height:38px;border-radius:50%;border:1px solid #E3C58F;background:rgba(21,14,36,.88);color:#E3C58F;font-size:1.1rem;cursor:pointer}#cg-modal .ar:disabled{opacity:.25;cursor:default}
  #cg-modal .ar.l{left:10px}#cg-modal .ar.r{right:10px}
  @media (max-width:760px){#cg-modal .vw{grid-template-columns:1fr;grid-template-rows:42% 1fr}}
  @keyframes cgIn{from{opacity:0}to{opacity:1}}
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
    const kars = (CC().LIST || []).filter(k => st.liste.some(e => e.etat === 'possedee' && (CC().of(e.def) || {}).id === k.id));
    const ch = (key, v, lbl) => `<button class="cg-chip ${F[key] === v ? 'on' : ''}" data-f="${key}" data-v="${v}">${lbl}</button>`;
    return `<div class="cg-bar">${ch('etat', 'tous', 'Toutes')}${ch('etat', 'possedee', 'Recrutées')}${ch('etat', 'vue', 'Aperçues')}${ch('etat', 'inconnue', 'Inconnues')}
      <select class="cg-sel" id="cg-rar"><option value="tous">Toutes raretés</option>${ORD.map(r => `<option value="${r}" ${F.rar === r ? 'selected' : ''}>${RAR[r]}</option>`).join('')}</select>
      <select class="cg-sel" id="cg-kar"><option value="tous">Tous caractères</option>${kars.map(k => `<option value="${k.id}" ${F.kar === k.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select>
      <input class="cg-q" id="cg-q" type="search" placeholder="Rechercher…" value="${esc(F.q)}">
      <select class="cg-sel" id="cg-tri" style="margin-left:auto"><option value="rar" ${F.tri === 'rar' ? 'selected' : ''}>Tri : rareté</option><option value="nom" ${F.tri === 'nom' ? 'selected' : ''}>Tri : nom</option><option value="ten" ${F.tri === 'ten' ? 'selected' : ''}>Tri : tenues</option></select></div>`;
  }
  function _tabs() {
    const b = window.CWCollection ? CWCollection.badges() : { comp: 0, tr: 0 };
    const T = [['cat', '📖 Catalogue', 0], ['comp', '🖼️ Compendium', b.comp], ['stats', '📊 Statistiques', 0], ['jr', '📜 Journal', 0], ['tr', '🏆 Trophées', b.tr]];
    return `<div class="cx-tabs">${T.map(([k, l, n]) => `<button class="cx-tab ${_tab === k ? 'on' : ''}" data-tab="${k}">${l}${n ? `<i>${n}</i>` : ''}</button>`).join('')}</div>`;
  }
  function render(keep) {
    const el = document.getElementById('screen-catalogue'); if (!el || !A()) return; _css(); if (window.CWCollection && CWCollection.css) CWCollection.css();
    if (_tab !== 'cat' && !window.CWCollection) _tab = 'cat';
    const head = `<div class="screen-header"><h2>🗂️ Collection</h2></div>${_tabs()}<div id="cx-main"></div>`;
    el.innerHTML = head;
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { if (_tab === 'comp' && window.CWCollection) { try { const c = CWCollection.st(); c.nv = {}; } catch (_) {} } _tab = b.dataset.tab; render(); });
    const main = el.querySelector('#cx-main');
    if (_tab !== 'cat') { CWCollection.draw(_tab, main, () => { const t = el.querySelector('.cx-tabs'); if (t) t.outerHTML = _tabs(); el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { _tab = b.dataset.tab; render(); }); }); return; }
    const st = A().catalogueStats();
    main.innerHTML = `${_hero(st)}
      <div class="cg-views"><button class="cg-chip ${_vue === 'mq' ? 'on' : ''}" data-vue="mq">👤 Mannequins</button><button class="cg-chip ${_vue === 'tn' ? 'on' : ''}" data-vue="tn">👗 Par tenue</button></div><div id="cg-body"></div>`;
    main.querySelectorAll('[data-vue]').forEach(b => b.onclick = () => { _vue = b.dataset.vue; render(true); });
    _fillBody(el, st);
    // animation de l'anneau
    const arc = el.querySelector('#cg-arc'); const to = +arc.dataset.to;
    requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)'; arc.setAttribute('stroke-dashoffset', to); }));
    _prevPct = Math.min(100, st.pct);
  }
  function _fillBody(el, st) {
    if (_vue === 'tn') { _renderTypes(el, st); return; }
    el.querySelector('#cg-body').innerHTML = `${_bar(st)}<div class="cg-grid" id="cg-grid">${_grid(st)}</div>`;
    const upd = () => { const s2 = A().catalogueStats(); el.querySelector('#cg-grid').innerHTML = _grid(s2); _bindCards(el); };
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { F[b.dataset.f] = b.dataset.v; el.querySelectorAll(`[data-f="${b.dataset.f}"]`).forEach(x => x.classList.toggle('on', x === b)); upd(); });
    el.querySelector('#cg-rar').onchange = e => { F.rar = e.target.value; upd(); };
    el.querySelector('#cg-kar').onchange = e => { F.kar = e.target.value; upd(); };
    el.querySelector('#cg-tri').onchange = e => { F.tri = e.target.value; upd(); };
    el.querySelector('#cg-q').oninput = e => { F.q = e.target.value; upd(); };
    _bindCards(el);
  }
  function _bindCards(el) { el.querySelectorAll('.cg-card').forEach(c => c.onclick = () => { if (c.classList.contains('inconnue')) return; _viewer(c.dataset.id, c.dataset.tn || 'base'); }); }

  // ── Visionneuse de garde-robe : tenue de base + tenues additionnelles d'une mannequin (tenues non gagnées : floutées)
  let _vw = null;
  function _items(charId) {
    const def = A().catalogueStats().liste.find(x => x.def.id === charId); if (!def) return null;
    const etat = def.etat, t = A().tenuesCatalogue(charId);
    const items = [{ id: 'base', name: 'Tenue de base', icon: '👤', color: '#E3C58F', image: def.def.portrait || '', ok: true, base: true }]
      .concat(t.liste.map(x => ({ ...x, ok: etat === 'possedee' && x.ok, hidden: etat !== 'possedee' })));
    return { def: def.def, etat, items };
  }
  function _viewer(charId, tid) {
    const data = _items(charId); if (!data) return; _vw = { charId, i: Math.max(0, data.items.findIndex(x => x.id === tid)) }; _drawViewer(true);
    document.removeEventListener('keydown', _vk); document.addEventListener('keydown', _vk);
  }
  const _vk = e => { if (!document.getElementById('cg-modal')) { document.removeEventListener('keydown', _vk); return; } if (e.key === 'Escape') _closeViewer(); else if (e.key === 'ArrowRight') _vgo(1); else if (e.key === 'ArrowLeft') _vgo(-1); };
  function _closeViewer() { document.getElementById('cg-modal')?.remove(); document.removeEventListener('keydown', _vk); _vw = null; }
  function _vgo(d) { const data = _items(_vw.charId); const n = _vw.i + d; if (!data || n < 0 || n >= data.items.length) return; _vw.i = n; _drawViewer(false); }
  function _drawViewer(first) {
    const data = _items(_vw.charId); if (!data) return; _css(); const { def, etat, items } = data; const it = items[_vw.i]; const lock = !it.ok;
    const tot = items.length - 1, got = items.filter(x => !x.base && x.ok).length;
    let m = document.getElementById('cg-modal'); if (!m) { m = document.createElement('div'); m.id = 'cg-modal'; m.addEventListener('click', e => { if (e.target === m) _closeViewer(); }); document.body.appendChild(m); }
    const img = it.image ? `<img src="${esc(it.image)}" alt="">` : `<div class="ph">${esc(it.icon || '👤')}</div>`;
    m.innerHTML = `<div class="vw" style="--tc:${it.color}">
      <div class="pv ${lock ? 'lk' : ''}" style="--tc:${it.color}"><div class="im">${img}</div>${lock ? `<div class="lkc"><div class="ic">🔒</div><div style="font-size:.9rem;color:#d8cdea">${it.hidden ? 'Réservé aux mannequins de ton agence.' : 'Tenue à débloquer'}</div></div>` : ''}
        <button class="ar l" id="cg-pv" ${_vw.i === 0 ? 'disabled' : ''}>‹</button><button class="ar r" id="cg-nx" ${_vw.i === items.length - 1 ? 'disabled' : ''}>›</button>
        <div class="cap"><span class="rb" style="background:${RAR_COL[def.rarity] || '#E3C58F'}">${RAR[def.rarity] || ''}</span><h2>${esc(def.name)}</h2><div class="sub">${lock && !it.base ? '' : esc(it.name)}</div></div></div>
      <div class="rt"><button class="x" id="cg-x" title="Fermer">✕</button><div><div class="lb">Garde-robe</div><h3>${etat === 'possedee' ? `${got} / ${tot} tenues débloquées` : 'Tenues à découvrir'}</h3></div>
        <div class="tl" style="align-content:start">${items.map((x, n) => `<div class="th ${n === _vw.i ? 'on' : ''} ${x.ok ? 'ok' : 'lk'}" data-n="${n}" style="--tc:${x.color}"><div class="im">${x.image ? `<img src="${esc(x.image)}" alt="">` : `<div class="ph">${esc(x.icon || '👗')}</div>`}</div>
          <span class="st">${x.ok ? '✓' : '🔒'}</span><div class="nm">${x.hidden ? '???' : esc(x.name)}</div></div>`).join('')}</div>
</div></div>`;
    m.querySelector('#cg-x').onclick = _closeViewer; m.querySelector('#cg-pv').onclick = () => _vgo(-1); m.querySelector('#cg-nx').onclick = () => _vgo(1);
    m.querySelectorAll('.th').forEach(t => t.onclick = () => { _vw.i = +t.dataset.n; _drawViewer(false); });
    if (window.gsap && first) gsap.from(m.querySelector('.vw'), { scale: .94, y: 14, opacity: 0, duration: .35, ease: 'power2.out' });
  }

  // ── Vue « par tenue » : un type de tenue → toutes les mannequins dans cette tenue
  function _typesData(st) {
    const map = new Map(); map.set('base', { id: 'base', name: 'Tenue de base', icon: '👤', color: '#E3C58F', rows: [] });
    st.liste.filter(e => e.etat !== 'inconnue').forEach(e => {
      map.get('base').rows.push({ e, image: e.def.portrait || '', ok: true });
      A().tenuesCatalogue(e.def.id).liste.forEach(t => { if (!map.has(t.id)) map.set(t.id, { id: t.id, name: t.name, icon: t.icon, color: t.color, rows: [] });
        map.get(t.id).rows.push({ e, image: t.image, ok: e.etat === 'possedee' && t.ok }); });
    });
    return [...map.values()];
  }
  function _typeCard(e, r, tid, n) {
    const d = e.def; const lk = !r.ok; const im = r.image ? `<img src="${esc(r.image)}" alt="" loading="lazy">` : `<div class="ph">${d.portrait && lk ? '👗' : '👤'}</div>`;
    return `<div class="cg-card tn ${lk ? 'lk' : ''} ${e.etat}" data-id="${esc(d.id)}" data-tn="${esc(tid)}" style="animation-delay:${Math.min(n, 24) * 18}ms"><div class="cg-im">${im}</div>
      <span class="cg-tag ${lk ? '' : 'p'}">${lk ? '🔒' : '✓'}</span>${lk ? '<div class="cg-lk">🔒</div>' : ''}
      <div class="cg-ov"><span class="cg-rb" style="background:${RAR_COL[d.rarity] || '#E3C58F'}">${RAR[d.rarity] || ''}</span><div class="cg-nm">${esc(d.name)}</div></div></div>`;
  }
  function _renderTypes(el, st) {
    const types = _typesData(st); if (!types.find(t => t.id === _typ)) _typ = 'base'; const cur = types.find(t => t.id === _typ);
    const tabs = types.map(t => { const ok = t.rows.filter(r => r.ok).length; return `<div class="cg-ty ${t.id === _typ ? 'on' : ''}" data-t="${esc(t.id)}" style="--tc:${t.color}"><span class="ic">${esc(t.icon)}</span><div><b>${esc(t.name)}</b><small>${ok} / ${t.rows.length} débloquées</small></div></div>`; }).join('');
    const rows = cur.rows.filter(r => !_onlyOk || r.ok).sort((x, y) => (y.ok - x.ok) || ORD.indexOf(y.e.def.rarity) - ORD.indexOf(x.e.def.rarity) || x.e.def.name.localeCompare(y.e.def.name, 'fr'));
    el.querySelector('#cg-body').innerHTML = `<div class="cg-types">${tabs}</div><div class="cg-bar"><button class="cg-chip ${_onlyOk ? 'on' : ''}" id="cg-ok">Débloquées uniquement</button></div>
      <div class="cg-grid">${rows.length ? rows.map((r, n) => _typeCard(r.e, r, cur.id, n)).join('') : '<div class="cg-empty">Aucune mannequin n\'a encore débloqué cette tenue.</div>'}</div>`;
    el.querySelectorAll('.cg-ty').forEach(t => t.onclick = () => { _typ = t.dataset.t; _renderTypes(el, A().catalogueStats()); });
    el.querySelector('#cg-ok').onclick = () => { _onlyOk = !_onlyOk; _renderTypes(el, A().catalogueStats()); };
    _bindCards(el);
  }
  const BUILD = 'collection-a';
  return { render, BUILD };
})();
if (typeof window !== 'undefined') window.CWCatalogueUI = CWCatalogueUI;
