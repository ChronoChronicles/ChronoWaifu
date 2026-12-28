/**
 * agence-ui.js — Écran « Mon agence » : planning de la semaine, équipe active, bilan.
 * Dépend de CWAgence, CWGameState, CWGameUI (showScreen).
 */
const CWAgenceUI = (() => {
  'use strict';
  const A = () => CWAgence;
  let _sel = null;          // instanceId de la mannequin sélectionnée
  let _offre = null;        // offre sélectionnée dans l'agenda
  let _pm = null;           // mannequin examinée dans le panneau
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
    --f-photo:#5BB5C9;--f-video:#8FA8E0;--f-spectacle:#D2564F;--f-digital:#E2C078;--f-formation:#8FD0B0;--f-repas:#EBB174;
    font-family:'Figtree',system-ui,sans-serif;color:var(--ink);padding:0!important;position:relative;
    background:linear-gradient(rgba(10,24,36,.6),rgba(10,24,36,.82)),url(${BG}) center/cover,#0E1E2C}
  #screen-agence.active{display:flex;flex-direction:column;height:100%;max-height:100%;overflow:hidden}
  #screen-agence .ag-h{font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700}
  #screen-agence .ag-bar-top{display:flex;align-items:center;justify-content:space-between;gap:12px;height:54px;padding:0 22px;background:rgba(10,24,36,.92);border-bottom:1px solid rgba(226,192,120,.4);flex:none}
  #screen-agence .ag-title{font-size:1.45rem}
  #screen-agence .ag-sub{color:var(--gold);font-size:.85rem;margin-left:12px}
  #screen-agence .ag-stats{display:flex;align-items:center;gap:20px;font-size:.88rem;color:var(--dim)}
  #screen-agence .ag-stats b{color:var(--ink)}
  #screen-agence .ag-coin{display:inline-flex;align-items:center;gap:8px;font-size:1.15rem;font-weight:700;color:var(--ink)}
  #screen-agence .ag-coin i{width:22px;height:22px;border-radius:50%;background:var(--gold);color:#0B1A28;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:.75rem}
  #screen-agence .ag-lvl{border:1px solid var(--gold);color:var(--gold);border-radius:99px;padding:4px 13px;font-size:.82rem;font-weight:600}
  #screen-agence .ag-main{flex:1;display:flex;gap:12px;padding:12px 18px;min-height:0}
  /* agenda */
  #screen-agence .ag-agenda{flex:1;min-width:0;display:flex;flex-direction:column;border:1px solid var(--line);border-radius:16px;background:rgba(10,24,36,.88);padding:10px 12px 12px}
  #screen-agence .ag-row{display:grid;grid-template-columns:38px repeat(6,minmax(0,1fr)) minmax(0,1.2fr);gap:6px}
  #screen-agence .ag-dh{height:24px;text-align:center;font-size:.8rem;color:var(--dim);font-weight:600}
  #screen-agence .ag-dh.long{color:var(--gold)}
  #screen-agence .ag-body{flex:1;min-height:0;position:relative}
  #screen-agence .ag-body .ag-row{height:100%}
  #screen-agence .ag-hrs{position:relative}
  #screen-agence .ag-hrs span{position:absolute;right:2px;transform:translateY(-50%);font-size:.68rem;color:#6F8D9D}
  #screen-agence .ag-col{position:relative;border-radius:8px;background:linear-gradient(to bottom,transparent calc(100% / 9 - 1px),rgba(45,81,104,.55) calc(100% / 9 - 1px),rgba(45,81,104,.55) calc(100% / 9));background-size:100% calc(100% / 9);background-color:rgba(20,41,58,.55)}
  #screen-agence .ag-pause{position:absolute;left:44px;right:0;pointer-events:none;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:.72rem;letter-spacing:.2em;text-transform:uppercase;color:#7A98A8;
    background:repeating-linear-gradient(135deg,rgba(10,24,36,.85) 0 8px,rgba(30,62,84,.55) 8px 16px);z-index:1}
  #screen-agence .ag-act{position:absolute;z-index:2;box-sizing:border-box;border-radius:8px;background:var(--card2);border:1px solid var(--line);border-left:4px solid var(--fc,var(--gold));padding:3px 5px;cursor:pointer;overflow:hidden;
    display:flex;flex-direction:column;gap:1px;line-height:1.12;transition:transform .14s,box-shadow .14s,border-color .14s;animation:agPop .4s both}
  #screen-agence .ag-act:hover{transform:translateY(-2px) scale(1.03);box-shadow:0 8px 18px rgba(0,0,0,.5);z-index:5}
  #screen-agence .ag-act b{font-family:'Red Hat Display','Figtree',sans-serif;font-size:.7rem;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #screen-agence .ag-act span{font-size:.62rem;color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #screen-agence .ag-act em{font-style:normal;font-weight:700;font-size:.68rem;color:var(--gold);margin-top:auto}
  #screen-agence .ag-act.one{flex-direction:row;align-items:center;gap:4px}
  #screen-agence .ag-act.one em{margin:0 0 0 auto}
  #screen-agence .ag-act.done{background:linear-gradient(135deg,rgba(30,62,84,1),rgba(24,76,92,1));border-color:var(--fc)}
  #screen-agence .ag-act.sel{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold);animation:agPulse 1.8s infinite;z-index:6}
  #screen-agence .ag-act.lock{opacity:.5}
  #screen-agence .ag-act img{position:absolute;right:3px;bottom:3px;width:20px;height:20px;border-radius:50%;object-fit:cover;object-position:top;border:1.5px solid var(--gold)}
  #screen-agence .ag-act .ph{position:absolute;right:3px;bottom:3px;width:20px;height:20px;border-radius:50%;background:var(--card);border:1.5px solid var(--gold);font-size:.55rem;display:flex;align-items:center;justify-content:center}
  #screen-agence .ag-longcol{display:flex;flex-direction:column;gap:6px;padding:3px;border-radius:8px;background:rgba(20,41,58,.55);border:1px dashed rgba(226,192,120,.35);min-height:0}
  #screen-agence .ag-longcol .ag-act{position:relative;flex:0 0 auto;height:92px}
  #screen-agence .ag-long-empty{margin:auto;text-align:center;font-size:.68rem;color:#6F8D9D;padding:8px}
  /* panneau latéral */
  #screen-agence .ag-side{width:410px;flex:none;border:1px solid var(--line);border-radius:16px;background:rgba(10,24,36,.92);padding:14px;display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden;animation:agSlide .4s both}
  #screen-agence .ag-side h4{margin:0;font-size:.7rem;color:var(--gold);letter-spacing:.09em;text-transform:uppercase;font-weight:600}
  #screen-agence .ag-side h3{margin:0;font-size:1.25rem;line-height:1.15}
  #screen-agence .ag-tags{display:flex;flex-wrap:wrap;gap:6px;font-size:.72rem}
  #screen-agence .ag-tag{border:1px solid var(--line);border-radius:99px;padding:2px 9px;color:var(--dim)}
  #screen-agence .ag-tag.f{border-color:var(--fc);color:var(--fc)}
  #screen-agence .ag-picks{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
  #screen-agence .ag-pk{display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;font-size:.64rem;color:var(--dim);border:2px solid transparent;border-radius:12px;padding:3px 0;transition:transform .12s,border-color .12s}
  #screen-agence .ag-pk:hover{transform:translateY(-2px)}
  #screen-agence .ag-pk img,#screen-agence .ag-pk .ph{width:48px;height:48px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid var(--line);display:flex;align-items:center;justify-content:center;background:var(--card2)}
  #screen-agence .ag-pk b{color:var(--gold);font-size:.68rem}
  #screen-agence .ag-picks.many .ag-pk img,#screen-agence .ag-picks.many .ag-pk .ph{width:36px;height:36px}
  #screen-agence .ag-pk.on{border-color:var(--gold);background:rgba(226,192,120,.1)}
  #screen-agence .ag-pk.dis{opacity:.38}
  #screen-agence .ag-pk.dis b{color:var(--bad)}
  #screen-agence .ag-prev{flex:1 1 0;min-height:100px;overflow:hidden;display:flex;gap:12px;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:10px;animation:agIn .3s both}
  #screen-agence .ag-prev .pt{width:96px;flex:none;border-radius:10px;overflow:hidden;background:var(--card2);position:relative;border:1px solid var(--gold)}
  #screen-agence .ag-prev .pt img{width:100%;height:100%;object-fit:cover;object-position:center 15%;display:block;animation:agPort .45s both}
  #screen-agence .ag-prev .pt .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:3rem}
  #screen-agence .ag-prev .pi{flex:1;min-width:0;overflow:hidden;display:flex;flex-direction:column;gap:2px;font-size:.78rem;color:var(--dim)}
  #screen-agence .ag-prev .gain{font-size:1.4rem;color:var(--gold);line-height:1}
  #screen-agence .ag-line{display:flex;justify-content:space-between;gap:6px}
  #screen-agence .ag-line b{color:var(--ink)}
  #screen-agence .ag-ok{color:var(--ok)!important}#screen-agence .ag-warn{color:var(--warn)!important}#screen-agence .ag-bad{color:var(--bad)!important}
  #screen-agence .ag-bar{height:7px;border-radius:9px;background:var(--line);overflow:hidden}
  #screen-agence .ag-bar>i{display:block;height:100%;background:var(--gold);animation:agFill .8s cubic-bezier(.2,.8,.2,1) both}
  #screen-agence .ag-send{width:100%;border:0;border-radius:12px;padding:13px;font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700;font-size:1.05rem;cursor:pointer;background:linear-gradient(135deg,#F0D48E,#D3A24A);color:#0B1A28;transition:transform .12s,filter .15s;position:relative;overflow:hidden}
  #screen-agence .ag-send:hover{filter:brightness(1.08)}#screen-agence .ag-send:active{transform:scale(.97)}
  #screen-agence .ag-send.sec{background:transparent;border:1px solid var(--bad);color:var(--bad)}
  #screen-agence .ag-send:disabled{opacity:.4;cursor:not-allowed}
  #screen-agence .ag-roster{display:grid;grid-template-columns:1fr 1fr;gap:8px;overflow:hidden}
  #screen-agence .ag-rm{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:12px;background:var(--card);padding:6px 8px;font-size:.72rem;color:var(--dim);animation:agIn .35s both}
  #screen-agence .ag-rm img,#screen-agence .ag-rm .ph{width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid var(--gold);flex:none;display:flex;align-items:center;justify-content:center;background:var(--card2)}
  #screen-agence .ag-rm div{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}#screen-agence .ag-rm b{color:var(--ink);font-size:.82rem}
  #screen-agence .ag-mini{display:grid;grid-template-columns:repeat(3,auto);gap:4px 8px;font-size:.66rem;color:var(--dim)}#screen-agence .ag-mini span{display:flex;flex-direction:column}#screen-agence .ag-mini b{color:var(--ink);font-size:.78rem}
  #screen-agence .ag-tn{display:flex;flex-wrap:wrap;gap:5px}
  #screen-agence .ag-tn button{border:1px solid var(--line);background:var(--card);color:var(--dim);border-radius:9px;padding:4px 8px;font-size:.72rem;cursor:pointer;font-family:inherit;transition:transform .12s,border-color .15s}
  #screen-agence .ag-tn button:hover{border-color:var(--dim);transform:translateY(-1px)}
  #screen-agence .ag-tn button.on{border-color:var(--gold);color:var(--gold);background:rgba(226,192,120,.1)}
  #screen-agence .ag-tn button.lock{opacity:.5;cursor:help}
  #screen-agence .ag-chip{display:inline-block;border-radius:8px;padding:1px 6px;font-size:.66rem;border:1px solid var(--line)}
  #screen-agence .ag-chip.up{color:var(--ok);border-color:var(--ok)}#screen-agence .ag-chip.dn{color:var(--bad);border-color:var(--bad)}
  #screen-agence .ag-hint{color:var(--dim);font-size:.82rem;line-height:1.4}
  /* barre basse */
  #screen-agence .ag-foot{height:62px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:0 22px;background:rgba(10,24,36,.94);border-top:1px solid rgba(226,192,120,.4)}
  #screen-agence .ag-sum{font-size:.85rem;color:var(--dim)}#screen-agence .ag-sum b{color:var(--gold);font-size:1.05rem}
  #screen-agence .ag-acts{display:flex;align-items:center;gap:10px}
  #screen-agence .ag-btn{border:1px solid #3F6379;background:transparent;color:var(--dim);border-radius:11px;padding:9px 16px;font-weight:600;font-size:.88rem;cursor:pointer;font-family:inherit;transition:transform .12s,border-color .15s,color .15s}
  #screen-agence .ag-btn:hover{color:var(--ink);border-color:var(--dim)}#screen-agence .ag-btn:active{transform:scale(.96)}
  #screen-agence .ag-btn.gold{border-color:var(--gold);color:var(--gold)}
  #screen-agence .ag-btn.go{position:relative;overflow:hidden;background:linear-gradient(135deg,#F0D48E,#D3A24A);color:#0B1A28;border:0;font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700;font-size:1.1rem;padding:11px 32px;border-radius:13px;box-shadow:0 0 22px rgba(226,192,120,.3)}
  #screen-agence .ag-btn.go::after{content:'';position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:agShine 3.2s infinite}
  /* fenêtres */
  #screen-agence .ag-modal{position:fixed;inset:0;background:rgba(5,12,20,.86);z-index:9000;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:24px;animation:agIn .25s both}
  #screen-agence .ag-box{background:#10222f;border:1px solid rgba(226,192,120,.5);border-radius:18px;padding:20px;max-width:720px;width:100%;animation:agPop .3s both}
  #screen-agence .ag-top{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
  #screen-agence .ag-pill{display:inline-block;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:.82rem}
  #screen-agence table{width:100%;border-collapse:collapse;font-size:.82rem} #screen-agence td,#screen-agence th{padding:5px 8px;text-align:left;border-bottom:1px solid var(--line)}
  @keyframes agIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @keyframes agSlide{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
  @keyframes agPop{0%{opacity:0;transform:scale(.9)}60%{transform:scale(1.03)}100%{opacity:1;transform:scale(1)}}
  @keyframes agShine{0%{transform:translateX(-120%) skewX(-20deg)}60%,100%{transform:translateX(320%) skewX(-20deg)}}
  @keyframes agPulse{0%,100%{box-shadow:0 0 0 2px var(--gold),0 0 0 0 rgba(226,192,120,.5)}50%{box-shadow:0 0 0 2px var(--gold),0 0 0 8px rgba(226,192,120,0)}}
  @keyframes agPort{from{opacity:0;transform:scale(1.06)}to{opacity:1;transform:scale(1)}}
  @keyframes agFill{from{width:0}}
  @media (prefers-reduced-motion:reduce){#screen-agence *{animation:none!important;transition:none!important}}
  `;
  function _css() { if (!document.getElementById('ag-font')) { const l = document.createElement('link'); l.id = 'ag-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700&family=Red+Hat+Display:wght@700&display=swap'; document.head.appendChild(l); }
    if (!document.getElementById('ag-css')) { const s = document.createElement('style'); s.id = 'ag-css'; s.textContent = CSS; document.head.appendChild(s); } }
  function _toast(msg) { try { /* toast du jeu non exporté : message local */ const t = document.createElement('div');
      t.textContent = msg; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#2a1a4a;border:1px solid var(--accent);color:#fff;padding:10px 16px;border-radius:12px;z-index:9999;font-size:.85rem';
      document.body.appendChild(t); setTimeout(() => t.remove(), 2200); } catch (_) {} }
  const ERR_OLD = { indisponible: 'Mannequin indisponible cette semaine.', prise: 'Cette offre est déjà prise.', creneau: 'Déjà occupée sur ce créneau.', stat: 'Stat insuffisante pour cette offre.', limite_jour: 'Limite de métiers par jour atteinte (Endurance).', inactive: 'Mannequin non active.', offre: 'Offre introuvable.' };

  const ERR = { indisponible: 'Mannequin indisponible cette semaine.', prise: 'Activité déjà prise.', creneau: 'Déjà occupée sur ces heures.', stat: 'Stat insuffisante pour cette activité.', limite_jour: "Trop d'heures ce jour-là (Endurance).", inactive: 'Mannequin non active.', offre: 'Activité introuvable.' };

  // ─── RENDU ─────────────────────────────────────────────────────────────────
  const RAR = { common: 'Commune', uncommon: 'Peu commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire', mythic: 'Mythique' };
  const JC = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const H0 = 10, H1 = 19, NH = H1 - H0;
  const fmt = n => Math.round(n).toLocaleString('fr-FR');
  const SN = id => A().STATS.find(s => s.id === id)?.name || id;
  const phot = (id, cls = '') => { const p = id ? portrait(id) : ''; return p ? `<img ${cls} src="${esc(p)}">` : '<div class="ph">👤</div>'; };
  const meta = o => o.kind === 'formation' ? { name: 'Formation', fam: 'formation', stats: [o.stat] } :
    (m => ({ name: m.name, fam: m.repas ? 'repas' : m.famille, stats: m.stats, m }))(A().METIER_BY_ID[o.metier]);
  const heure = h => h + 'h';
  const tagName = id => ((CWGameState.get().tags || []).find(t => t.id === id) || {}).name || id;
  const tenueImg = (id, o) => { const t = o && A().tenuePortee(id, o); return t && t.image ? t.image : null; };

  function render() {
    _css(); const el = root(); if (!el) return;
    const a = A().ensure(); const p = player();
    if (!_sel || !a.actifs.includes(_sel)) _sel = a.actifs[0] || null;
    if (_offre && !a.offres.some(o => o.id === _offre)) _offre = null;
    const niv = A().niveauAgence(a.renommee); const sl = A().emplacements();
    const planifies = Object.keys(a.planning).length;
    let total = 0; Object.entries(a.planning).forEach(([oid, mid]) => { const o = a.offres.find(x => x.id === oid); if (o && o.kind === 'metier') total += A().estimerOffre(mid, o).gain; });
    el.innerHTML = `
      <div class="ag-bar-top">
        <div><span class="ag-title ag-h">Agence Lumière</span><span class="ag-sub">Semaine ${a.semaine} · Planning</span></div>
        <div class="ag-stats">
          <span class="ag-coin"><i>$</i>${fmt(p.currency?.gold || 0)}</span>
          <span>Réputation <b>${p.reputation || 0}</b></span>
          <span>Loyer <b>${A().CONFIG.loyerParNiveau * niv}</b>/sem.</span>
          <span class="ag-lvl">Niveau ${niv}</span>
          <button class="ag-btn" id="ag-back" style="padding:6px 13px">Retour</button>
        </div>
      </div>
      <div class="ag-main">
        <section class="ag-agenda">${_agendaHtml(a)}</section>
        <aside class="ag-side">${_sideHtml(a)}</aside>
      </div>
      <div class="ag-foot">
        <div class="ag-sum">${planifies} activité(s) planifiée(s) · gain estimé <b>≈ ${fmt(total)}</b></div>
        <div class="ag-acts">
          ${a.derniersResultats ? '<button class="ag-btn" id="ag-last">Dernier bilan</button>' : ''}
          <button class="ag-btn" id="ag-equipe">Équipe ${a.actifs.length}/${sl}</button>
          <button class="ag-btn" id="ag-vider">Vider</button>
          <button class="ag-btn gold" id="ag-auto">Auto-planifier</button>
          <button class="ag-btn go" id="ag-go">Lancer la semaine</button>
        </div>
      </div>
      ${_equipe ? _equipeHtml(a) : ''}
      ${_bilan ? _bilanHtml(_bilan) : ''}`;
    _bind(el);
  }

  // ── Agenda : colonnes = jours, lignes = heures ; plusieurs activités côte à côte si elles se chevauchent
  function _lanes(list) {
    const L = list.slice().sort((x, y) => x.debut - y.debut || y.duree - x.duree); const fin = []; const out = [];
    L.forEach(o => { let k = fin.findIndex(f => f <= o.debut); if (k < 0) { k = fin.length; fin.push(0); } fin[k] = o.debut + o.duree; out.push({ o, k }); });
    // nombre de pistes de chaque grappe d'activités qui se touchent
    out.forEach(x => { x.n = 1; });
    out.forEach(x => { const grp = out.filter(y => y.o.debut < x.o.debut + x.o.duree && x.o.debut < y.o.debut + y.o.duree); const n = Math.max(...grp.map(y => y.k)) + 1; x.n = Math.max(x.n, n); grp.forEach(y => { y.n = Math.max(y.n, n); }); });
    return out;
  }
  function _actHtml(o, a, style) {
    const mt = meta(o); const who = a.planning[o.id]; const sel = o.id === _offre;
    const one = !o.long && o.duree === 1; let gain;
    if (who && o.kind === 'metier') gain = '+' + fmt(A().estimerOffre(who, o).gain);
    else if (o.kind === 'formation') gain = '−' + o.cout;
    else gain = '~' + fmt(mt.m.gain * (1 + (o.prestige || 1) * 0.1) * (o.long ? o.jours * 2.5 : o.duree / 2));
    const cl = o.kind === 'formation' ? 'Formation' : mt.name;
    const sub = o.long ? `${JC[o.jour]} → ${JC[Math.min(5, o.jour + o.jours - 1)]} · ${esc(o.client || '')}` : esc(o.client || mt.stats.map(SN).join(', '));
    return `<div class="ag-act ${one ? 'one' : ''} ${who ? 'done' : ''} ${sel ? 'sel' : ''}" data-o="${o.id}" style="--fc:var(--f-${mt.fam});${style}" title="${esc(cl)} — ${o.long ? o.jours + ' jours' : heure(o.debut) + '–' + heure(o.debut + o.duree)}">
      <b>${esc(cl)}${o.tagsVoulus ? ' ★' : ''}${o.tagTabou ? ' ⚠' : ''}</b>${one ? '' : `<span>${sub}</span>`}<em>${gain}</em>${who ? (portrait(who) ? `<img src="${esc(portrait(who))}">` : '<div class="ph">👤</div>') : ''}</div>`;
  }
  function _agendaHtml(a) {
    const hrs = Array.from({ length: NH + 1 }, (_, i) => `<span style="top:${(i / NH) * 100}%">${H0 + i}h</span>`).join('');
    let cols = '';
    for (let j = 0; j < 6; j++) {
      const list = a.offres.filter(o => !o.long && o.jour === j);
      cols += `<div class="ag-col">${_lanes(list).map(({ o, k, n }) => _actHtml(o, a,
        `top:calc(${((o.debut - H0) / NH) * 100}% + 1px);height:calc(${(o.duree / NH) * 100}% - 2px);left:calc(${(k / n) * 100}% + 2px);width:calc(${100 / n}% - 4px)`)).join('')}</div>`;
    }
    const longs = a.offres.filter(o => o.long);
    return `<div class="ag-row"><div></div>${JC.map(j => `<div class="ag-dh">${j}</div>`).join('')}<div class="ag-dh long">Plusieurs jours</div></div>
      <div class="ag-body"><div class="ag-row"><div class="ag-hrs">${hrs}</div>${cols}
        <div class="ag-longcol">${longs.map(o => _actHtml(o, a, '')).join('') || '<div class="ag-long-empty">Contrats de plusieurs jours : dès le niveau 3</div>'}</div></div>
        <div class="ag-pause" style="top:${((12 - H0) / NH) * 100}%;height:${(2 / NH) * 100}%">Pause déjeuner</div></div>`;
  }

  // ── Panneau latéral : choix de la mannequin pour l'activité sélectionnée
  function _sideHtml(a) {
    const o = _offre && a.offres.find(x => x.id === _offre);
    if (!o) return _rosterHtml(a);
    const mt = meta(o); const who = a.planning[o.id];
    if (!_pm || !a.actifs.includes(_pm)) _pm = who || _bestFor(o, a) || a.actifs[0];
    const when = o.long ? `${JOURS[o.jour]} → ${JOURS[Math.min(5, o.jour + o.jours - 1)]}` : `${JOURS[o.jour]} · ${heure(o.debut)}–${heure(o.debut + o.duree)}`;
    const picks = a.actifs.map(id => {
      const err = A().peutAssigner(id, o); const e = A().estimerOffre(id, o);
      return `<div class="ag-pk ${id === _pm ? 'on' : ''} ${err ? 'dis' : ''}" data-pm="${id}" title="${esc(name(id))}${err ? ' — ' + esc(ERR[err] || '') : ''}">${phot(id)}<span>${esc(name(id)).slice(0, 8)}</span><b>${e.formation ? '' : (err ? '✕' : fmt(e.gain))}</b></div>`;
    }).join('');
    const e = _pm ? A().estimerOffre(_pm, o) : null; const err = _pm ? A().peutAssigner(_pm, o) : 'inactive';
    const inst = _pm ? CWGameState.getPlayerChar(_pm) : null; const def = inst ? CWGameState.getCharDef(inst.charId) : null;
    const mq = _pm ? a.mannequins[_pm] : null; const max = _pm ? A().energieMax(_pm) : 1; const st = _pm ? A().stats(_pm) : null;
    const pc = e ? Math.round(e.scandale * 100) : 0; const res = { echec: ['Échec probable', 'ag-bad'], correct: ['Correct', ''], reussi: ['Réussi', 'ag-ok'], superbe: ['Superbe', 'ag-ok'] };
    const assignedHere = who && who === _pm;
    return `<div><h4>${when}${o.long ? '' : ' · ' + o.duree + ' h'}</h4><h3 class="ag-h">${esc(mt.name)}${o.client ? ' <span style="font-weight:400;color:var(--dim);font-size:.85rem">· ' + esc(o.client) + '</span>' : ''}</h3></div>
      <div class="ag-tags"><span class="ag-tag f" style="--fc:var(--f-${mt.fam})">${esc(o.kind === 'formation' ? 'Formation' : mt.m.repas ? 'Repas' : A().FAMILLES[mt.m.famille].name)}</span>
        ${o.prestige ? `<span class="ag-tag" style="color:var(--gold)">${'★'.repeat(o.prestige)}</span>` : ''}
        <span class="ag-tag">${mt.stats.map(SN).join(' · ')}</span>
        ${o.tagsVoulus ? `<span class="ag-tag" style="color:var(--ok)" title="Recherchés par le client : ${esc(o.tagsVoulus.map(tagName).join(', '))}">★ ${esc(o.tagsVoulus.map(tagName).join(', '))}</span>` : ''}${o.tagTabou ? `<span class="ag-tag" style="color:var(--bad)" title="Tabou">⚠ ${esc(tagName(o.tagTabou))}</span>` : ''}
        ${o.reqStat ? `<span class="ag-tag" style="color:var(--warn)">Requis : ${SN(o.reqStat.stat)} ${o.reqStat.min}</span>` : ''}</div>
      <div><div class="ag-picks ${a.actifs.length > 6 ? 'many' : ''}">${picks}</div></div>
      ${_pm && e ? `<div class="ag-prev" key="${_pm}">
        <div class="pt">${(() => { const im = tenueImg(_pm, o); return im ? `<img src="${esc(im)}">` : phot(_pm); })()}</div>
        <div class="pi">
          <div class="ag-h" style="font-size:1.2rem;color:var(--ink)">${esc(name(_pm))} <small style="font-family:Figtree;font-size:.7rem;color:var(--gold);font-weight:600">${esc(RAR[def?.rarity] || '')}</small></div>
          ${e.formation ? `<div class="ag-line"><span>Coût</span><b class="ag-bad">−${e.cout}</b></div><div class="ag-hint">+2 en ${SN(o.stat)} pour la suite.</div>` : `
          <div><div style="font-size:.68rem">Gain estimé</div><div class="gain ag-h">+${fmt(e.gain)}</div></div>
          <div class="ag-mini"><span>Résultat<b class="${res[e.resultat][1]}">${res[e.resultat][0]}</b></span><span>Scandale<b class="${pc < 10 ? 'ag-ok' : pc > 20 ? 'ag-bad' : 'ag-warn'}">${pc} %</b></span>`}
          ${e.formation ? '' : '<span>Énergie<b class="' + (e.energieApres < 25 ? 'ag-bad' : '') + '">−' + e.energie + ' → ' + Math.max(0, e.energieApres) + '</b></span></div>'}
          ${e.formation ? '' : `<div>${e.tenue ? `<span class="ag-chip up">${esc(e.tenue.icon || '')} ${esc(e.tenue.name)}${e.tenueGain ? ' +' + Math.round(e.tenueGain * 100) + ' %' : ''}</span> ` : ''}${e.tagDetail && e.tagDetail.map(d => `<span class="ag-chip ${d === 'tabou' ? 'dn' : 'up'}">${{ honneur: 'Tag à l\'honneur +5 %', recherche: 'Tag recherché +5 %', tabou: 'Tag tabou −5 %' }[d]}</span>`).join(' ')}</div>
          <div class="ag-line" style="margin-top:auto">${mt.stats.map(s => `<span>${SN(s)} <b>${st[s]}</b></span>`).join('')}</div>`}
          ${err ? `<div class="ag-bad" style="font-size:.74rem">${esc(ERR[err] || '')}</div>` : ''}
        </div></div>` : '<div class="ag-hint">Aucune mannequin active.</div>'}
      ${_pm && !o.formation && o.kind === 'metier' ? _tenuesHtml(a, o) : ''}
      ${assignedHere ? `<button class="ag-send sec" id="ag-retirer">Retirer ${esc(name(_pm))}</button>`
        : `<button class="ag-send" id="ag-envoyer" ${err || !_pm ? 'disabled' : ''}>Envoyer ${esc(_pm ? name(_pm) : '')}</button>`}`;
  }
  function _tenuesHtml(a, o) {
    const info = A().tenuesInfo(_pm); if (!info.length) return '';
    const cur = A().tenueChoisie(_pm, o.jour) || (A().tenuePortee(_pm, o) || {}).id || 'base';
    const b = (id, lbl, on, lock, tip) => `<button data-tn="${id}" class="${on ? 'on' : ''} ${lock ? 'lock' : ''}" title="${esc(tip || '')}">${lock ? '🔒 ' : ''}${lbl}</button>`;
    return `<div><h4 style="margin-bottom:5px">Tenue du jour <span style="text-transform:none;font-weight:400">(${JOURS[o.jour]}${o.long ? ' et suivants' : ''})</span></h4><div class="ag-tn">${b('base', 'Tenue de base', cur === 'base', false, 'Aucun bonus de tenue')}${info.map(t => {
      const tip = t.debloquee ? `+${t.eff.gainPct} % de gain sur : ${t.eff.cibles.map(c => CWAgenceCibleLabel(c)).join(', ')}` : t.prog.map(p => `${p.ok ? '✔' : '✘'} ${p.label} (${p.cur}/${p.req})`).join('\n');
      return b(t.id, `${esc(t.def.icon || '')} ${esc(t.def.name)}`, cur === t.id, !t.debloquee, tip); }).join('')}</div></div>`;
  }
  const CWAgenceCibleLabel = c => (CWCaracteres.cibleLabel ? CWCaracteres.cibleLabel(c) : c);
  const clampPct = v => Math.max(0, Math.min(100, Math.round(v)));
  function _bestFor(o, a) {
    let best = null, bv = -1e9;
    a.actifs.forEach(id => { if (A().peutAssigner(id, o)) return; const e = A().estimerOffre(id, o); const v = e.gain; if (v > bv) { bv = v; best = id; } });
    return best;
  }
  function _rosterHtml(a) {
    const niv = A().niveauAgence(a.renommee); const seuils = A().CONFIG.seuilsRenommee; const next = seuils[niv] ?? null;
    const prev = seuils[niv - 1] || 0;
    const rows = a.actifs.map((id, i) => {
      const mq = a.mannequins[id]; const max = A().energieMax(id);
      const h = Object.entries(a.planning).filter(([, m]) => m === id).reduce((s, [oid]) => { const x = a.offres.find(z => z.id === oid); return s + (x ? (x.long ? x.jours * 9 : x.duree) : 0); }, 0);
      return `<div class="ag-rm" style="animation-delay:${i * 40}ms">${phot(id)}<div><b>${esc(name(id))}</b><div class="ag-bar"><i style="width:${clampPct(100 * mq.energie / max)}%"></i></div><span>${h} h planifiées${mq.lassitude ? ' · lassitude ' + mq.lassitude : ''}</span></div></div>`;
    }).join('');
    return `<div><h4>Semaine ${a.semaine}</h4><h3 class="ag-h">Compose ton planning</h3></div>
      <div class="ag-hint">Clique sur une activité de l'agenda, choisis la mannequin la plus adaptée, puis envoie-la. Les gains changent selon la mannequin.</div>
      <div><h4 style="margin-bottom:6px">Équipe</h4><div class="ag-roster">${rows || '<i class="ag-hint">Aucune mannequin active : ouvre « Équipe ».</i>'}</div></div>
      <div style="margin-top:auto"><h4>Agence niveau ${niv}</h4><div class="ag-bar" style="margin:6px 0 4px"><i style="width:${next ? clampPct(100 * (a.renommee - prev) / (next - prev)) : 100}%"></i></div>
        <div class="ag-hint" style="font-size:.74rem">${next ? `Renommée ${a.renommee}/${next} : plus d'activités et de contrats au niveau suivant.` : 'Niveau maximal.'}</div></div>`;
  }

  // ─── ÉQUIPE / BILAN ────────────────────────────────────────────────────────
  function _equipeHtml(a) {
    const p = player(); const sl = A().emplacements();
    const rows = [...(p.collection || [])].sort((x, y) => (y.level || 1) - (x.level || 1)).map(i => {
      const on = a.actifs.includes(i.instanceId); const d = CWGameState.getCharDef(i.charId); const st = A().stats(i.instanceId);
      return `<tr data-e="${i.instanceId}" style="cursor:pointer;${on ? 'background:rgba(244,194,103,.14)' : ''}"><td>${on ? '✅' : '⬜'}</td><td>${esc(i.nickname || d?.name)}</td>
        <td>${esc(RAR[d?.rarity] || d?.rarity)}</td><td>niv. ${i.level}</td><td>${(k => k ? CWCaracteres.emblem(k.id, 22) + ' ' + esc(k.name) : '')(CWCaracteres.of(d || {}))}</td>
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
      ${(b.tenuesDebloquees || []).length ? `<h4>👗 Tenues débloquées</h4><ul style="font-size:.82rem">${b.tenuesDebloquees.map(t => `<li>${esc(name(t.id))} — ${esc(t.icon || '')} <b>${esc(t.tenue)}</b></li>`).join('')}</ul>` : ''}
      ${scandales ? `<h4>📰 Scandales</h4><ul style="font-size:.8rem">${scandales}</ul>` : ''}
      <div style="margin-top:12px;text-align:right"><button class="ag-btn gold" id="ag-bilan-ok">Semaine suivante</button></div></div></div>`;
  }

  // ─── ACTIONS ───────────────────────────────────────────────────────────────
  function _bind(el) {
    const q = (s, f) => el.querySelectorAll(s).forEach(f);
    el.querySelector('#ag-back')?.addEventListener('click', () => CWGameUI.showScreen('hub'));
    q('[data-o]', n => n.addEventListener('click', e => { e.stopPropagation(); _offre = _offre === n.dataset.o ? null : n.dataset.o; _pm = null; render(); }));
    el.querySelector('.ag-agenda')?.addEventListener('click', e => { if (e.target.closest('[data-o]')) return; if (_offre) { _offre = null; render(); } });
    q('[data-tn]', n => n.addEventListener('click', () => { const o = A().ensure().offres.find(x => x.id === _offre);
      const r = A().choisirTenue(_pm, o.jour, n.dataset.tn, o.long ? o.jours : 1); if (r.error) _toast('Tenue pas encore débloquée : survole-la pour voir les conditions.'); render(); }));
    q('[data-pm]', n => n.addEventListener('click', () => { _pm = n.dataset.pm; render(); }));
    el.querySelector('#ag-envoyer')?.addEventListener('click', () => {
      const r = A().assigner(_pm, _offre); if (r.error) { _toast(ERR[r.error] || 'Impossible.'); return; }
      const nm = name(_pm); _toast(`${nm} est envoyée.`); _offre = null; _pm = null; render();
    });
    el.querySelector('#ag-retirer')?.addEventListener('click', () => { A().retirer(_offre); _offre = null; _pm = null; render(); });
    el.querySelector('#ag-auto')?.addEventListener('click', () => { const n = A().autoPlanifier(); _offre = null; _toast(`${n} activités planifiées`); render(); });
    el.querySelector('#ag-vider')?.addEventListener('click', () => { A().viderPlanning(); _offre = null; render(); });
    el.querySelector('#ag-equipe')?.addEventListener('click', () => { _equipe = true; render(); });
    el.querySelector('#ag-equipe-ok')?.addEventListener('click', () => { _equipe = false; render(); });
    q('[data-e]', n => n.addEventListener('click', () => _toggleEquipe(n.dataset.e)));
    el.querySelector('#ag-go')?.addEventListener('click', () => {
      const a = A().ensure();
      if (!Object.keys(a.planning).length && !confirm('Le planning est vide : toutes les mannequins se reposeront. Lancer quand même ?')) return;
      _bilan = A().lancerSemaine(); _offre = null; _pm = null; render();
    });
    el.querySelector('#ag-bilan-ok')?.addEventListener('click', () => { _bilan = null; render(); });
    el.querySelector('#ag-last')?.addEventListener('click', () => { _bilan = A().ensure().derniersResultats; render(); });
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
