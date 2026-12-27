/**
 * agence-ui.js — Écran « Mon agence » : planning de la semaine, équipe active, bilan.
 * Dépend de CWAgence, CWGameState, CWGameUI (showScreen).
 */
const CWAgenceUI = (() => {
  'use strict';
  const A = () => CWAgence;
  let _sel = null;          // instanceId de la mannequin sélectionnée
  let _jour = 0;            // jour affiché
  let _bilan = null;        // bilan à afficher
  let _equipe = false;      // panneau de gestion de l'équipe ouvert
  const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const root = () => document.getElementById('screen-agence');
  const player = () => CWGameState.getPlayer();
  const name = id => { const i = CWGameState.getPlayerChar(id); return i ? (i.nickname || CWGameState.getCharDef(i.charId)?.name || '?') : '?'; };
  const portrait = id => { const i = CWGameState.getPlayerChar(id); return i ? (CWGameState.getCharDef(i.charId)?.portrait || '') : ''; };
  const avatar = (id, px = 36) => { const p = portrait(id);
    return p ? `<img src="${esc(p)}" style="width:${px}px;height:${px}px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid #E3C58F">`
             : `<div style="width:${px}px;height:${px}px;border-radius:50%;background:var(--accent2-deep);display:flex;align-items:center;justify-content:center">👤</div>`; };

  const BG = 'https://res.cloudinary.com/subframe/image/upload/v1798386495/uploads/64458/p4rvf63pvmokhw419vhe.jpg';
  const CSS = `
  #screen-agence{--gold:#E2C078;--ink:#F4ECDD;--dim:#A9BCC6;--card:#14293A;--card2:#1E3E54;--line:#2D5168;--ok:#8FD0B0;--warn:#EBB174;--bad:#F08A84;--red:#D2423A;
    font-family:'Figtree',system-ui,sans-serif;color:var(--ink);padding:0!important;position:relative;
    background:linear-gradient(rgba(10,24,36,.55),rgba(10,24,36,.78)),url(${BG}) center/cover,#0E1E2C}
  #screen-agence.active{display:flex;flex-direction:column;min-height:100%}
  #screen-agence .ag-title,#screen-agence .ag-h{font-family:'Red_Hat_Display','Red Hat Display','Figtree',sans-serif;font-weight:700}
  #screen-agence .ag-bar-top{display:flex;align-items:center;justify-content:space-between;gap:12px;height:64px;padding:0 28px;background:rgba(10,24,36,.9);border-bottom:1px solid rgba(226,192,120,.4);flex:none}
  #screen-agence .ag-title{font-size:1.6rem}
  #screen-agence .ag-sub{color:var(--gold);font-size:.88rem;margin-left:12px}
  #screen-agence .ag-stats{display:flex;align-items:center;gap:22px}
  #screen-agence .ag-coin{display:inline-flex;align-items:center;gap:8px;font-size:1.25rem;font-weight:700}
  #screen-agence .ag-coin i{width:24px;height:24px;border-radius:50%;background:var(--gold);color:#0B1A28;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:.8rem}
  #screen-agence .ag-lvl{border:1px solid var(--gold);color:var(--gold);border-radius:99px;padding:5px 14px;font-size:.85rem;font-weight:600}
  #screen-agence .ag-main{flex:1;display:flex;gap:14px;padding:16px 22px;min-height:0}
  #screen-agence .ag-left{width:330px;flex:none;border:2px solid var(--gold);border-radius:18px;overflow:hidden;background:var(--card);display:flex;flex-direction:column}
  #screen-agence .ag-big{flex:1 1 0;min-height:120px;width:100%;object-fit:cover;object-position:center 18%;background:var(--card2);display:flex;align-items:center;justify-content:center;font-size:4rem}
  #screen-agence .ag-info{padding:10px 14px;background:#0B1A28;display:flex;flex-direction:column;gap:6px;flex:none}
  #screen-agence .ag-name{display:flex;justify-content:space-between;align-items:baseline;font-size:1.5rem}
  #screen-agence .ag-name small{font-size:.8rem;color:var(--gold);font-family:'Figtree',sans-serif;font-weight:600}
  #screen-agence .ag-en{display:flex;align-items:center;gap:8px;font-size:.8rem;color:var(--dim)}
  #screen-agence .ag-bar{flex:1;height:8px;border-radius:9px;background:var(--line);overflow:hidden}
  #screen-agence .ag-bar>i{display:block;height:100%;background:var(--gold)}
  #screen-agence .ag-six{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 6px;font-size:.78rem;border-top:1px solid var(--line);padding-top:8px}
  #screen-agence .ag-center{flex:1;min-width:0;border:1px solid var(--line);border-radius:18px;background:rgba(10,24,36,.86);padding:16px;display:flex;flex-direction:column;justify-content:center;gap:10px}
  #screen-agence .ag-grid{display:grid;grid-template-columns:64px repeat(6,minmax(0,1fr));gap:8px;align-items:stretch}
  #screen-agence .ag-dh{text-align:center;font-size:.85rem;color:var(--dim);padding-bottom:2px}
  #screen-agence .ag-dh.on{color:var(--gold);font-weight:800}
  #screen-agence .ag-rl{font-size:.8rem;font-weight:600;color:var(--gold);display:flex;align-items:center}
  #screen-agence .ag-cell{min-height:104px;border:1px dashed #3F6379;border-radius:10px;background:transparent;display:flex;flex-direction:column;justify-content:space-between;padding:7px 6px;cursor:pointer;min-width:0;overflow:hidden;transition:transform .12s,border-color .12s}
  #screen-agence .ag-cell:hover{border-color:var(--gold);transform:translateY(-1px)}
  #screen-agence .ag-cell.full{border:1px solid var(--line);background:var(--card)}
  #screen-agence .ag-cell.mine{background:var(--card2)}
  #screen-agence .ag-cell.cur{border:2px solid var(--gold);border-style:solid}
  #screen-agence .ag-cell.empty{align-items:center;justify-content:center;color:#3F6379;font-size:1.4rem}
  #screen-agence .ag-cell b{font-family:'Red_Hat_Display','Red Hat Display','Figtree',sans-serif;font-size:.68rem;line-height:1.15;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  #screen-agence .ag-cell span{font-size:.7rem;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #screen-agence .ag-cell em{font-style:normal;font-weight:700;font-size:.8rem;color:var(--gold)}
  #screen-agence .ag-right{width:260px;flex:none;border:1px solid var(--line);border-radius:18px;background:rgba(10,24,36,.92);padding:16px;display:flex;flex-direction:column;gap:10px;overflow-y:auto}
  #screen-agence .ag-right h4{margin:0;font-size:.72rem;color:var(--gold);letter-spacing:.08em;text-transform:uppercase;font-weight:600}
  #screen-agence .ag-right h3{margin:0 0 2px;font-size:1.25rem}
  #screen-agence .ag-o{border:1px solid var(--line);border-radius:12px;background:var(--card);padding:10px 12px;cursor:pointer;font-size:.78rem;color:var(--dim);display:flex;flex-direction:column;gap:3px}
  #screen-agence .ag-o:hover{border-color:var(--gold)}
  #screen-agence .ag-o.mine{border-color:var(--gold);background:var(--card2)}
  #screen-agence .ag-o.other{border-color:#6FB3D6}
  #screen-agence .ag-o.no{opacity:.55}
  #screen-agence .ag-o .t{display:flex;justify-content:space-between;align-items:center;color:var(--ink);font-size:.98rem}
  #screen-agence .ag-o .t i{font-style:normal;color:var(--gold);font-size:.75rem;letter-spacing:1px}
  #screen-agence .ag-o .g{display:flex;justify-content:space-between;align-items:center}
  #screen-agence .ag-o .g b{font-size:1.1rem;color:var(--gold)}
  #screen-agence .ag-risk{color:var(--warn);font-weight:600}
  #screen-agence .ag-risk.hi{color:var(--bad)}
  #screen-agence .ag-risk.lo{color:var(--ok)}
  #screen-agence .ag-foot{height:100px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:0 28px;background:rgba(10,24,36,.94);border-top:1px solid rgba(226,192,120,.4)}
  #screen-agence .ag-team{display:flex;gap:10px;align-items:center;overflow-x:auto;padding:4px}
  #screen-agence .ag-m{cursor:pointer;opacity:.75;border-radius:50%;transition:transform .12s;flex:none}
  #screen-agence .ag-m.sel{opacity:1;transform:scale(1.12)}
  #screen-agence .ag-m.sel img,#screen-agence .ag-m.sel .ph{border-color:var(--gold)!important}
  #screen-agence .ag-m.off{filter:grayscale(1);opacity:.4}
  #screen-agence .ag-m .ph{display:flex;align-items:center;justify-content:center;background:var(--card2);box-sizing:border-box}
  #screen-agence .ag-m img,#screen-agence .ag-m .ph{width:56px;height:56px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid #3F6379;display:block}
  #screen-agence .ag-m.sel img,#screen-agence .ag-m.sel .ph{width:64px;height:64px}
  #screen-agence .ag-acts{display:flex;align-items:center;gap:12px}
  #screen-agence .ag-btn{border:1px solid #3F6379;background:transparent;color:var(--dim);border-radius:12px;padding:12px 20px;font-weight:600;font-size:.95rem;cursor:pointer;font-family:inherit}
  #screen-agence .ag-btn:hover{color:var(--ink);border-color:var(--dim)}
  #screen-agence .ag-btn.gold{border-color:var(--gold);color:var(--gold)}
  #screen-agence .ag-btn.go{background:var(--gold);color:#0B1A28;border:0;font-family:'Red_Hat_Display','Red Hat Display','Figtree',sans-serif;font-weight:700;font-size:1.25rem;padding:14px 40px;border-radius:14px}
  #screen-agence .ag-btn.go:hover{filter:brightness(1.08)}
  #screen-agence .ag-modal{position:fixed;inset:0;background:rgba(5,2,12,.85);z-index:9000;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:24px}
  #screen-agence .ag-box{background:#10222f;border:1px solid rgba(226,192,120,.5);border-radius:18px;padding:20px;max-width:720px;width:100%}
  #screen-agence .ag-pill{display:inline-block;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:.82rem;margin:0 6px 6px 0}
  #screen-agence table{width:100%;border-collapse:collapse;font-size:.82rem} #screen-agence td,#screen-agence th{padding:5px 8px;text-align:left;border-bottom:1px solid var(--line)}

  @keyframes agIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @keyframes agPop{0%{transform:scale(.88)}60%{transform:scale(1.06)}100%{transform:scale(1)}}
  @keyframes agShine{0%{transform:translateX(-120%)}60%,100%{transform:translateX(220%)}}
  @keyframes agPulse{0%,100%{box-shadow:0 0 0 0 rgba(226,192,120,.45)}50%{box-shadow:0 0 0 8px rgba(226,192,120,0)}}
  @keyframes agPort{from{opacity:0;transform:scale(1.05)}to{opacity:1;transform:scale(1)}}
  @keyframes agFill{from{width:0}}
  #screen-agence .ag-bar-top{animation:agIn .4s both}
  #screen-agence .ag-left{animation:agIn .5s .05s both}
  #screen-agence .ag-center{animation:agIn .5s .12s both}
  #screen-agence .ag-right{animation:agIn .5s .19s both}
  #screen-agence .ag-foot{animation:agIn .5s .26s both}
  #screen-agence .ag-big{animation:agPort .55s both}
  #screen-agence .ag-bar>i{animation:agFill .9s cubic-bezier(.2,.8,.2,1) both}
  #screen-agence .ag-cell.full{animation:agPop .35s both}
  #screen-agence .ag-cell.cur{animation:agPulse 2s infinite}
  #screen-agence .ag-cell.full:hover,#screen-agence .ag-o:hover{box-shadow:0 6px 18px rgba(0,0,0,.45)}
  #screen-agence .ag-o{animation:agIn .35s both;transition:transform .15s,border-color .15s,box-shadow .15s}
  #screen-agence .ag-o:nth-child(3){animation-delay:.05s}#screen-agence .ag-o:nth-child(4){animation-delay:.1s}#screen-agence .ag-o:nth-child(5){animation-delay:.15s}
  #screen-agence .ag-o:hover{transform:translateX(-3px)}
  #screen-agence .ag-m{transition:transform .18s,opacity .18s}
  #screen-agence .ag-m:hover{transform:scale(1.1);opacity:1}
  #screen-agence .ag-btn{transition:transform .12s,border-color .15s,color .15s,filter .15s}
  #screen-agence .ag-btn:active{transform:scale(.96)}
  #screen-agence .ag-btn.go{position:relative;overflow:hidden;background:linear-gradient(135deg,#F0D48E,#D3A24A);box-shadow:0 0 22px rgba(226,192,120,.35)}
  #screen-agence .ag-btn.go::after{content:'';position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:agShine 3.2s infinite}
  #screen-agence .ag-modal{animation:agIn .25s both}#screen-agence .ag-box{animation:agPop .3s both}
  @media (prefers-reduced-motion:reduce){#screen-agence *{animation:none!important;transition:none!important}}
  @media (max-width:980px){#screen-agence .ag-main{flex-direction:column;overflow-y:auto}#screen-agence .ag-left,#screen-agence .ag-right{width:auto}#screen-agence .ag-left{flex-direction:row}#screen-agence .ag-big{height:200px;width:160px}}
  `;
  function _css() { if (!document.getElementById('ag-font')) { const l = document.createElement('link'); l.id = 'ag-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700&family=Red+Hat+Display:wght@700&display=swap'; document.head.appendChild(l); }
    if (!document.getElementById('ag-css')) { const s = document.createElement('style'); s.id = 'ag-css'; s.textContent = CSS; document.head.appendChild(s); } }
  function _toast(msg) { try { /* toast du jeu non exporté : message local */ const t = document.createElement('div');
      t.textContent = msg; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#2a1a4a;border:1px solid var(--accent);color:#fff;padding:10px 16px;border-radius:12px;z-index:9999;font-size:.85rem';
      document.body.appendChild(t); setTimeout(() => t.remove(), 2200); } catch (_) {} }
  const ERR = { indisponible: 'Mannequin indisponible cette semaine.', prise: 'Cette offre est déjà prise.', creneau: 'Déjà occupée sur ce créneau.', stat: 'Stat insuffisante pour cette offre.', limite_jour: 'Limite de métiers par jour atteinte (Endurance).', inactive: 'Mannequin non active.', offre: 'Offre introuvable.' };

  // ─── RENDU ─────────────────────────────────────────────────────────────────
  const CN = ['Matin', 'Après-midi', 'Soir'];
  let _c = 0; // créneau sélectionné (avec _jour)
  const bigPortrait = id => { const p = id ? portrait(id) : ''; return p ? `<img class="ag-big" src="${esc(p)}">` : '<div class="ag-big">👤</div>'; };
  const RAR = { common: 'Commune', uncommon: 'Peu commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire', mythic: 'Mythique' };

  function render() {
    _css(); const el = root(); if (!el) return;
    const a = A().ensure(); const p = player();
    if (!_sel || !a.actifs.includes(_sel)) _sel = a.actifs[0] || null;
    const niv = A().niveauAgence(a.renommee); const sl = A().emplacements();
    const planifies = Object.keys(a.planning).length;
    const st = _sel ? A().stats(_sel) : null; const mq = _sel ? a.mannequins[_sel] : null;
    const inst = _sel ? CWGameState.getPlayerChar(_sel) : null; const def = inst ? CWGameState.getCharDef(inst.charId) : null;
    const max = _sel ? A().energieMax(_sel) : 1;
    const nb = Object.values(a.planning).filter(m => m === _sel).length;
    const S = A().STATS;
    el.innerHTML = `
      <div class="ag-bar-top">
        <div><span class="ag-title">Agence Lumière</span><span class="ag-sub">Semaine ${a.semaine} · Planning</span></div>
        <div class="ag-stats">
          <span class="ag-coin"><i>$</i>${(p.currency?.gold || 0).toLocaleString('fr-FR')}</span>
          <span style="color:var(--dim)">Réputation <b style="color:var(--ink)">${p.reputation || 0}</b></span>
          <span style="color:var(--dim)">Loyer <b style="color:var(--ink)">${A().CONFIG.loyerParNiveau * niv}</b>/sem.</span>
          <span class="ag-lvl">Niveau ${niv} · ${a.renommee}</span>
          <button class="ag-btn" id="ag-back" style="padding:7px 14px">Retour</button>
        </div>
      </div>
      <div class="ag-main">
        <aside class="ag-left">
          ${bigPortrait(_sel)}
          <div class="ag-info">${inst ? `
            <div class="ag-name ag-h"><span>${esc(name(_sel))}</span><small>${esc(RAR[def?.rarity] || '')}</small></div>
            <div class="ag-en"><span>Énergie</span><div class="ag-bar"><i style="width:${Math.round(100 * mq.energie / max)}%"></i></div><b style="color:var(--ink)">${Math.round(mq.energie)}</b></div>
            <div class="ag-en" style="justify-content:space-between"><span style="color:var(--ok)">Humeur ${Math.round(mq.humeur)}${mq.lassitude ? ' · lassitude ' + mq.lassitude : ''}</span><span>${nb} créneau(x)</span></div>
            <div class="ag-six">${S.map(s => `<span>${esc(s.name)} <b>${st[s.id]}</b></span>`).join('')}</div>` : '<i style="color:var(--dim)">Aucune mannequin active : ouvre « Équipe ».</i>'}
          </div>
        </aside>
        <section class="ag-center"><div class="ag-grid">${_gridHtml(a)}</div></section>
        <aside class="ag-right">${_offresHtml(a, st, mq)}</aside>
      </div>
      <div class="ag-foot">
        <div class="ag-team">${a.actifs.map(id => _mannequinCard(id, a)).join('')}</div>
        <div class="ag-acts">
          ${a.derniersResultats ? '<button class="ag-btn" id="ag-last">Dernier bilan</button>' : ''}
          <button class="ag-btn" id="ag-equipe">Équipe ${a.actifs.length}/${sl}</button>
          <button class="ag-btn" id="ag-vider">Vider</button>
          <button class="ag-btn gold" id="ag-auto">Auto-planifier</button>
          <button class="ag-btn go" id="ag-go">Lancer la semaine${planifies ? ' · ' + planifies : ''}</button>
        </div>
      </div>
      ${_equipe ? _equipeHtml(a) : ''}
      ${_bilan ? _bilanHtml(_bilan) : ''}`;
    _bind(el);
  }

  function _mannequinCard(id, a) {
    const mq = a.mannequins[id]; const indispo = mq.indispoJusqua > a.semaine; const p = portrait(id);
    return `<div class="ag-m ${id === _sel ? 'sel' : ''} ${indispo ? 'off' : ''}" data-m="${id}" title="${esc(name(id))}">${p ? `<img src="${esc(p)}">` : '<div class="ph">👤</div>'}</div>`;
  }

  function _estim(o, who) {
    if (!who || o.kind === 'formation') return null;
    const a = A().ensure(); const m = A().METIER_BY_ID[o.metier];
    return A().estimer({ st: A().stats(who), mq: a.mannequins[who], metier: m, prestige: o.prestige, passifs: A().passifs(who) });
  }

  function _gridHtml(a) {
    const J = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    let h = '<div></div>' + J.map((j, i) => `<div class="ag-dh ${i === _jour ? 'on' : ''}">${j}</div>`).join('');
    CN.forEach((cn, ci) => {
      h += `<div class="ag-rl">${cn}</div>`;
      J.forEach((_, ji) => {
        const offres = a.offres.filter(o => o.jour === ji && o.creneau === ci);
        const prises = offres.filter(o => a.planning[o.id]);
        const cur = ji === _jour && ci === _c ? ' cur' : '';
        if (!prises.length) { h += `<div class="ag-cell empty${cur}" data-j="${ji}" data-c="${ci}">+</div>`; return; }
        const o = prises.find(x => a.planning[x.id] === _sel) || prises[0]; const who = a.planning[o.id];
        const mine = who === _sel ? ' mine' : '';
        let titre, gain = '';
        if (o.kind === 'formation') { titre = 'Cours'; gain = `<em style="color:var(--ok)">+${esc(A().STATS.find(s => s.id === o.stat)?.name || 'XP')}</em>`; }
        else { titre = A().METIER_BY_ID[o.metier].name; const e = _estim(o, who); gain = `<em>+${Math.round(e.gain).toLocaleString('fr-FR')}</em>`; }
        h += `<div class="ag-cell full${mine}${cur}" data-j="${ji}" data-c="${ci}"><b>${esc(titre)}</b><span>${esc(name(who))}${prises.length > 1 ? ' +' + (prises.length - 1) : ''}</span>${gain}</div>`;
      });
    });
    return h;
  }

  function _offresHtml(a, st, mq) {
    const J = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const offres = a.offres.filter(o => o.jour === _jour && o.creneau === _c);
    return `<div><h4>${J[_jour]} · ${CN[_c]}</h4><h3 class="ag-h">Offres disponibles</h3></div>` +
      (offres.map(o => _offreHtml(o, a, st, mq)).join('') || '<i style="color:var(--dim)">Aucune offre sur ce créneau.</i>');
  }

  function _offreHtml(o, a, st, mq) {
    const who = a.planning[o.id]; const mine = who && who === _sel; const other = who && who !== _sel;
    const cls = `ag-o ${mine ? 'mine' : other ? 'other' : ''}`;
    const tag = who ? `<div style="display:flex;align-items:center;gap:6px;color:var(--ink)">${avatar(who, 22)} ${esc(name(who))}</div>` : '';
    if (o.kind === 'formation') {
      return `<div class="${cls}" data-o="${o.id}"><div class="t ag-h"><span>Formation</span><span style="color:var(--ok);font-size:.78rem;font-family:Figtree">Sans risque</span></div>
        <div>+2 en ${esc(A().STATS.find(s => s.id === o.stat)?.name)}</div><div class="g"><b style="color:var(--ok)">−${o.cout}</b></div>${tag}</div>`;
    }
    const m = A().METIER_BY_ID[o.metier]; let est = '', no = false, gain = '', risk = '';
    if (st && mq) {
      const e = A().estimer({ st, mq, metier: m, prestige: o.prestige, passifs: A().passifs(_sel) });
      const pc = Math.round(e.scandale * 100); gain = `+${Math.round(e.gain).toLocaleString('fr-FR')}`;
      risk = `<span class="ag-risk ${pc < 10 ? 'lo' : pc > 20 ? 'hi' : ''}">Scandale ${pc} %</span>`;
      est = `<div>${{ echec: 'Échec probable', correct: 'Correct', reussi: 'Réussi', superbe: 'Superbe' }[e.resultat]}</div>`;
      if (o.reqStat && st[o.reqStat.stat] < o.reqStat.min) no = true;
    }
    return `<div class="${cls} ${no && !mine ? 'no' : ''}" data-o="${o.id}">
      <div class="t ag-h"><span>${esc(m.name)}</span><i>${'★'.repeat(o.prestige)}</i></div>
      <div>${esc(o.client)} · ${m.stats.map(s => A().STATS.find(x => x.id === s).name).join(', ')}</div>
      ${o.reqStat ? `<div style="color:${no ? 'var(--bad)' : 'var(--dim)'}">${no ? '🔒 ' : ''}Requis : ${A().STATS.find(x => x.id === o.reqStat.stat).name} ${o.reqStat.min}</div>` : ''}
      ${est}<div class="g"><b class="ag-h">${gain}</b>${risk}</div>${tag}</div>`;
  }

  function _equipeHtml(a) {
    const p = player(); const sl = A().emplacements();
    const rows = [...(p.collection || [])].sort((x, y) => (y.level || 1) - (x.level || 1)).map(i => {
      const on = a.actifs.includes(i.instanceId); const d = CWGameState.getCharDef(i.charId); const st = A().stats(i.instanceId);
      return `<tr data-e="${i.instanceId}" style="cursor:pointer;${on ? 'background:rgba(244,194,103,.14)' : ''}"><td>${on ? '✅' : '⬜'}</td><td>${esc(i.nickname || d?.name)}</td>
        <td>${esc(d?.rarity)}</td><td>niv. ${i.level}</td><td>${[d?.type1, d?.type2].filter(Boolean).join('/')}</td>
        <td>${A().STAT_IDS.map(s => st[s]).join(' · ')}</td></tr>`;
    }).join('');
    return `<div class="ag-modal"><div class="ag-box"><h3 style="margin-top:0">👥 Équipe active (${a.actifs.length}/${sl})</h3>
      <div style="font-size:.75rem;color:var(--text-dim);margin-bottom:6px">Stats : ${A().STATS.map(s => s.name).join(' · ')}. Change d'équipe au début de la semaine : une mannequin retirée garde son planning perdu.</div>
      <table>${rows}</table><div style="margin-top:12px;text-align:right"><button class="ag-btn gold" id="ag-equipe-ok">Fermer</button></div></div></div>`;
  }

  function _bilanHtml(b) {
    const mqLines = Object.entries(b.parMannequin).map(([id, v]) => `<tr><td>${esc(name(id))}</td><td>${v.creneaux}</td><td>${v.gain} 💰</td></tr>`).join('');
    const scandales = b.scandales.map(s => `<li>${esc(name(s.id))} — ${esc(A().METIER_BY_ID[s.metier].name)} : scandale <b>${s.gravite}</b></li>`).join('');
    const res = { echec: 0, correct: 0, reussi: 0, superbe: 0 }; b.lignes.filter(l => l.kind === 'metier').forEach(l => res[l.resultat]++);
    return `<div class="ag-modal"><div class="ag-box"><h3 style="margin-top:0">📊 Bilan de la semaine ${b.semaine}</h3>
      <div class="ag-top"><span class="ag-pill">💰 Gains <b>${Math.round(b.gains)}</b></span><span class="ag-pill">⭐ Réputation <b>${b.reputation >= 0 ? '+' : ''}${b.reputation}</b></span>
        <span class="ag-pill">🏠 Loyer −${b.loyer}${b.loyerImpaye ? ' (impayé !)' : ''}</span><span class="ag-pill">🏷️ Niveau ${b.niveau}</span></div>
      <div style="font-size:.8rem;margin:6px 0">🌟 ${res.superbe} superbes · ✅ ${res.reussi} réussis · 🙂 ${res.correct} corrects · ❌ ${res.echec} échecs</div>
      <table><tr><th>Mannequin</th><th>Créneaux</th><th>Gains</th></tr>${mqLines || '<tr><td colspan=3>Aucun créneau travaillé</td></tr>'}</table>
      ${scandales ? `<h4>📰 Scandales</h4><ul style="font-size:.8rem">${scandales}</ul>` : ''}
      <div style="margin-top:12px;text-align:right"><button class="ag-btn gold" id="ag-bilan-ok">Semaine suivante</button></div></div></div>`;
  }

  // ─── ACTIONS ───────────────────────────────────────────────────────────────
  function _bind(el) {
    const q = (s, f) => el.querySelectorAll(s).forEach(f);
    el.querySelector('#ag-back')?.addEventListener('click', () => CWGameUI.showScreen('hub'));
    q('[data-m]', n => n.addEventListener('click', () => { _sel = n.dataset.m; render(); }));
    q('[data-c]', n => n.addEventListener('click', () => { _jour = +n.dataset.j; _c = +n.dataset.c; render(); }));
    q('[data-o]', n => n.addEventListener('click', () => _clickOffre(n.dataset.o)));
    el.querySelector('#ag-auto')?.addEventListener('click', () => { const n = A().autoPlanifier(); _toast(`${n} créneaux planifiés`); render(); });
    el.querySelector('#ag-vider')?.addEventListener('click', () => { A().viderPlanning(); render(); });
    el.querySelector('#ag-equipe')?.addEventListener('click', () => { _equipe = true; render(); });
    el.querySelector('#ag-equipe-ok')?.addEventListener('click', () => { _equipe = false; render(); });
    q('[data-e]', n => n.addEventListener('click', () => _toggleEquipe(n.dataset.e)));
    el.querySelector('#ag-go')?.addEventListener('click', () => {
      const a = A().ensure();
      if (!Object.keys(a.planning).length && !confirm('Le planning est vide : toutes les mannequins se reposeront. Lancer quand même ?')) return;
      _bilan = A().lancerSemaine(); _jour = 0; render();
    });
    el.querySelector('#ag-bilan-ok')?.addEventListener('click', () => { _bilan = null; render(); });
    el.querySelector('#ag-last')?.addEventListener('click', () => { _bilan = A().ensure().derniersResultats; render(); });
  }
  function _clickOffre(oid) {
    const a = A().ensure(); if (!_sel) { _toast('Sélectionne une mannequin.'); return; }
    const who = a.planning[oid];
    if (who === _sel) { A().retirer(oid); render(); return; }
    if (who) A().retirer(oid);
    const r = A().assigner(_sel, oid);
    if (r.error) { if (who) a.planning[oid] = who; _toast(ERR[r.error] || 'Impossible.'); }
    render();
  }
  function _toggleEquipe(id) {
    const a = A().ensure(); const i = a.actifs.indexOf(id);
    if (i >= 0) { a.actifs.splice(i, 1); Object.keys(a.planning).forEach(o => { if (a.planning[o] === id) delete a.planning[o]; }); }
    else { if (a.actifs.length >= A().emplacements()) { _toast('Plus d\'emplacement : monte de niveau d\'agence.'); return; }
      a.actifs.push(id); if (!a.mannequins[id]) a.mannequins[id] = { energie: A().energieMax(id), humeur: 70, lassitude: 0, indispoJusqua: 0, semainesTravaillees: 0, reussites: {} }; }
    render();
  }

  return { render };
})();
if (typeof window !== 'undefined') window.CWAgenceUI = CWAgenceUI;
