/**
 * casting-ui.js — Le Grand Casting mensuel : la salle des enchères de l'agence.
 * Les candidates sont révélées une par une ; on mise de la Réputation face à des agences rivales.
 * Dépend de CWGameState (placeCastingBid, getCastingRivalInterest, getCastingConvictionBonus), CWCaracteres, CWBook.
 */
const CWCastingUI = (() => {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('fr-FR');
  const root = () => document.getElementById('screen-casting');
  const RAR = { common: ['Commune', 1], uncommon: ['Peu commune', 2], rare: ['Rare', 3], epic: ['Épique', 4], legendary: ['Légendaire', 5], mythic: ['Mythique', 6] };
  const RAR_COL = { common: '#B9ADCB', uncommon: '#9CC9AE', rare: '#7FD0E0', epic: '#C69CF0', legendary: '#E3C58F', mythic: '#EE8A97' };
  const INTEREST = { low: ['Peu intéressée', '#9CC9AE'], medium: ['Intéressée', '#E8AE7C'], high: ['Très intéressée', '#EE8A97'], 'very-high': ['Prête à tout', '#EE5A6F'] };
  const BG = 'https://res.cloudinary.com/subframe/image/upload/v1798386495/uploads/64458/p4rvf63pvmokhw419vhe.jpg';

  let _cur = null;          // le casting affiché (gardé même après sa clôture, pour le récapitulatif)
  let _focus = 0;           // index de la candidate à l'écran
  let _log = [];            // événements du dernier tour d'enchère
  let _res = null;          // résultat affiché d'une candidate qui vient d'être tranchée { candidate, unlocked }
  let _done = false;        // récapitulatif final
  let _busy = false;

  const CSS = `
  &{--gold:#E3C58F;--ink:#F5EFE6;--dim:#B9ADCB;--card:#211736;--card2:#2E2148;--line:#3B2D57;--ok:#9CC9AE;--warn:#E8AE7C;--bad:#EE8A97;font-family:'Figtree',system-ui,sans-serif;color:var(--ink);padding:0!important;position:relative;
    background:linear-gradient(rgba(21,14,36,.74),rgba(21,14,36,.88)),url(${BG}) center/cover,#150E24}
  &.active{display:flex;flex-direction:column;height:100%;max-height:100%;overflow:hidden}
  & *{box-sizing:border-box}
  & .ag-h{font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700}
  & .ct-top{display:flex;align-items:center;justify-content:space-between;height:50px;padding:0 20px;background:rgba(21,14,36,.88);border-bottom:1px solid rgba(227,197,143,.4);flex:none}
  & .ct-top .t{font-size:1.4rem}& .ct-top .s{color:var(--gold);font-size:.85rem;margin-left:12px}
  & .ct-rep{display:flex;align-items:center;gap:18px;font-size:.86rem;color:var(--dim)}& .ct-rep b{font-size:1.15rem;color:var(--ink)}
  & .ct-btn{border:1px solid #574575;background:transparent;color:var(--dim);border-radius:11px;padding:7px 16px;font:600 .86rem 'Figtree',sans-serif;cursor:pointer;transition:transform .12s,border-color .15s,color .15s}
  & .ct-btn:hover{color:var(--ink);border-color:var(--dim)}& .ct-btn:active{transform:scale(.96)}
  & .ct-btn.gold{border-color:var(--gold);color:var(--gold)}
  & .ct-go{border:0;border-radius:13px;padding:13px 20px;font:700 1.05rem 'Red Hat Display','Figtree',sans-serif;cursor:pointer;background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;position:relative;overflow:hidden;transition:transform .12s,filter .15s}
  & .ct-go:hover{filter:brightness(1.08)}& .ct-go:active{transform:scale(.97)}& .ct-go:disabled{opacity:.4;cursor:not-allowed}
  & .ct-go.ghost{background:transparent;border:1px solid #574575;color:var(--dim);font-size:.95rem;font-weight:600}
  & .ct-main{flex:1;display:flex;gap:12px;padding:10px 16px;min-height:0}
  & .ct-fm{width:262px;flex:none;border:2px solid var(--gold);border-radius:16px;background:var(--card);display:flex;flex-direction:column;overflow:hidden;animation:ctSlideL .4s both}
  & .ct-fm .pt{flex:1 1 90px;min-height:90px;position:relative;background:var(--card2);overflow:hidden}
  & .ct-fm .pt img{width:100%;height:100%;object-fit:cover;object-position:center 12%;display:block;animation:ctPort .6s both}
  & .ct-fm .pt .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:3.4rem}
  & .ct-fm .nm{position:absolute;left:0;right:0;bottom:0;padding:22px 12px 6px;background:linear-gradient(transparent,rgba(21,14,36,.96))}
  & .ct-rib{display:inline-block;border-radius:6px;padding:1px 10px;font-weight:700;font-size:.66rem;color:#150E24;letter-spacing:.06em;text-transform:uppercase}
  & .ct-fm .bd{flex:none;background:#150E24;padding:8px 12px 10px;display:flex;flex-direction:column;gap:6px}
  & .ct-k{display:flex;align-items:center;gap:8px;font-size:.72rem;color:var(--dim)}& .ct-k .c{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--gold);color:var(--gold);border-radius:99px;padding:1px 9px 1px 4px;font-weight:600}
  & .ct-st{display:grid;grid-template-columns:1fr 1fr;gap:5px 10px;border-top:1px solid var(--line);padding-top:6px}
  & .ct-st>div{font-size:.7rem;color:var(--dim);display:flex;flex-direction:column;gap:2px}& .ct-st>div>span{display:flex;justify-content:space-between}& .ct-st b{color:var(--ink);font-size:.72rem}
  & .ct-st i{display:block;height:4px;border-radius:9px;background:var(--line);overflow:hidden}& .ct-st i u{display:block;height:100%;border-radius:9px;animation:ctFill .8s cubic-bezier(.2,.8,.2,1) both}
  & .ct-chips{display:flex;flex-wrap:wrap;gap:4px}& .ct-chips span{background:var(--line);border-radius:6px;padding:1px 7px;font-size:.66rem;font-weight:600}
  & .ct-lbl{font-size:.64rem;font-weight:700;color:var(--gold);letter-spacing:.09em;text-transform:uppercase}
  & .ct-stage{flex:1;min-width:0;display:flex;flex-direction:column;gap:10px}
  & .ct-bid{flex:1;min-height:0;border:1px solid var(--line);border-radius:18px;background:rgba(21,14,36,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;position:relative;overflow:hidden}
  & .ct-bid::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(227,197,143,.12),transparent 65%);pointer-events:none}
  & .ct-price{font:700 4.2rem 'Red Hat Display','Figtree',sans-serif;color:var(--gold);line-height:1;text-shadow:0 0 30px rgba(227,197,143,.35)}
  & .ct-price.bump{animation:ctBump .45s both}
  & .ct-lead{border:1px solid var(--line);border-radius:99px;padding:3px 14px;font-size:.8rem;font-weight:600;background:rgba(33,23,54,.9)}
  & .ct-lead.me{border-color:var(--ok);color:var(--ok)}& .ct-lead.riv{border-color:var(--bad);color:var(--bad)}
  & .ct-riv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;flex:none}
  & .ct-rv{border:1px solid var(--line);border-left:4px solid var(--rc,#B9ADCB);border-radius:12px;background:var(--card);padding:7px 10px;display:flex;flex-direction:column;gap:1px;font-size:.7rem;color:var(--dim);animation:ctIn .4s both;transition:opacity .3s}
  & .ct-rv b{color:var(--ink);font:700 .88rem 'Red Hat Display','Figtree',sans-serif}& .ct-rv.out{opacity:.42}& .ct-rv.lead{border-color:var(--bad);background:rgba(238,138,151,.08)}
  & .ct-log{height:64px;flex:none;border:1px solid var(--line);border-radius:12px;background:rgba(21,14,36,.7);padding:6px 12px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:1px;font-size:.78rem}
  & .ct-log div{animation:ctIn .35s both;color:var(--dim)}& .ct-log div.me{color:var(--ok)}& .ct-log div.out{color:var(--warn)}
  & .ct-acts{display:flex;gap:10px;flex:none}& .ct-acts .ct-go{flex:1}& .ct-acts .ct-go.ghost{flex:0 0 150px}
  & .ct-side{width:196px;flex:none;border:1px solid var(--line);border-radius:16px;background:rgba(21,14,36,.88);padding:10px;display:flex;flex-direction:column;gap:8px;animation:ctSlide .4s both}
  & .ct-ln{display:grid;grid-template-columns:1fr 1fr;gap:7px}
  & .ct-sq{position:relative;aspect-ratio:1/1;border-radius:11px;overflow:hidden;border:1px solid var(--line);background:var(--card2)}
  & .ct-sq img{position:absolute;max-width:none;max-height:none}
  & .ct-sq .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:1.6rem}
  & .ct-sq.cur{border:2px solid var(--gold);box-shadow:0 0 0 2px rgba(227,197,143,.25)}
  & .ct-sq.pend img{filter:blur(9px) brightness(.55) saturate(.7);transform:scale(1.2)}
  & .ct-sq .tg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 .74rem 'Figtree',sans-serif;text-align:center;line-height:1.15;padding:3px;text-shadow:0 1px 4px #000}
  & .ct-sq.won{border-color:var(--ok)}& .ct-sq.won .tg{background:rgba(21,14,36,.55);color:var(--ok)}& .ct-sq.lost{border-color:var(--bad)}& .ct-sq.lost img{filter:grayscale(1) brightness(.5)}& .ct-sq.lost .tg{color:var(--bad)}
  & .ct-note{font-size:.72rem;color:var(--dim);line-height:1.35}& .ct-note b{color:var(--gold)}
  & .ct-ovl{position:absolute;inset:0;z-index:10;background:rgba(10,6,20,.82);display:flex;align-items:center;justify-content:center;animation:ctIn .3s both;backdrop-filter:blur(3px)}
  & .ct-card{width:min(560px,92%);border:2px solid var(--gold);border-radius:20px;background:linear-gradient(135deg,#251A3D,#1B1230);padding:20px 24px;display:flex;flex-direction:column;gap:10px;align-items:center;text-align:center;animation:ctPop .5s both}
  & .ct-card h3{margin:0;font-size:1.7rem}
  & .ct-win{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}& .ct-win .w{width:112px;display:flex;flex-direction:column;gap:3px;cursor:pointer;animation:ctPop .5s both}& .ct-win .w b{font:700 .9rem 'Red Hat Display','Figtree',sans-serif}& .ct-win .w small{color:var(--dim);font-size:.68rem}
  & .ct-empty{margin:auto;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center;max-width:460px}
  & .ct-sparks{position:absolute;inset:0;pointer-events:none;overflow:hidden}& .ct-sparks i{position:absolute;top:-10px;width:7px;height:12px;border-radius:2px;animation:ctFall 2.4s linear both}
  @keyframes ctIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  @keyframes ctSlide{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
  @keyframes ctSlideL{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}
  @keyframes ctPop{0%{opacity:0;transform:scale(.88)}60%{transform:scale(1.03)}100%{opacity:1;transform:none}}
  @keyframes ctPort{from{opacity:0;transform:scale(1.07)}to{opacity:1;transform:none}}
  @keyframes ctFill{from{width:0}}
  @keyframes ctBump{0%{transform:scale(1)}35%{transform:scale(1.14)}100%{transform:scale(1)}}
  @keyframes ctFall{from{transform:translateY(0) rotate(0);opacity:1}to{transform:translateY(640px) rotate(540deg);opacity:0}}
  @media (max-height:640px){& .ct-price{font-size:3rem}& .ct-log{height:52px}}
  @media (prefers-reduced-motion:reduce){& *{animation:none!important;transition:none!important}}
  `.replace(/&/g, '#screen-casting');
  function _css() { if (!document.getElementById('ct-css')) { const s = document.createElement('style'); s.id = 'ct-css'; s.textContent = CSS; document.head.appendChild(s); } }

  const P = () => CWGameState.getPlayer();
  const defOf = c => CWGameState.getCharDef(c.charId);
  const tagObj = id => ((CWGameState.get().tags || []).find(t => t.id === id)) || { id, name: id };
  const SL = s => CWCaracteres.STAT_LABEL[s] || s, SC = s => CWCaracteres.STAT_COLOR[s] || '#E3C58F';
  /** Illustration carrée selon le recadrage « Vignette Collection » de l'admin. */
  function sqImg(def) {
    if (!def || !def.portrait) return '<div class="ph">👤</div>';
    const c = def.portraitCrop || (CWGameDatabase.defaultPortraitCrop ? CWGameDatabase.defaultPortraitCrop() : {}); const z = Math.max(1, Math.min(5, c.zoom ?? 1)), x = c.x ?? 50, y = c.y ?? 20;
    return `<img src="${esc(def.portrait)}" alt="" style="width:${z * 100}%;height:${z * 100}%;object-fit:cover;object-position:${x}% ${y}%;left:${(1 - z) * x}%;top:${(1 - z) * y}%">`;
  }
  const incPct = c => { const cfg = CWGameState.get().config.combat || {}; const base = cfg.castingBidIncrement ?? 10; const conv = CWGameState.getCastingConvictionBonus ? CWGameState.getCastingConvictionBonus(c.charId) : 0; return { base, conv, eff: base * (1 - conv / 100) }; };

  function render() {
    _css(); const el = root(); if (!el) return;
    const live = P().currentCasting;
    if (live) { if (!_cur || _cur.id !== live.id) { _cur = live; _focus = live.activeIndex || 0; _log = []; _res = null; _done = false; } else _cur = live; }
    const rep = P().reputation || 0;
    const head = `<div class="ct-top"><div><span class="t ag-h">Grand Casting</span><span class="s">${_cur && _cur.mois ? 'Édition du mois ' + _cur.mois : 'Salle des enchères'}</span></div>
      <div class="ct-rep"><span>Réputation <b>${fmt(rep)}</b> 🎬</span><button class="ct-btn" id="ct-back">Retour</button></div></div>`;
    if (!_cur) { el.innerHTML = head + _emptyHtml(); _bindBase(el); return; }
    const allDone = _cur.candidates.every(c => c.status !== 'active');
    if (allDone && !_res) _done = true;
    const c = _cur.candidates[Math.min(_focus, _cur.candidates.length - 1)];
    try { const ix = _cur.candidates.indexOf(c); if (c && (ix <= (_cur.activeIndex ?? 0) || c.status !== 'active')) CWAgence.marquerVue(c.charId); } catch (e) {}
    el.innerHTML = head + `<div class="ct-main" style="position:relative">${_leftHtml(c)}${_stageHtml(c)}${_sideHtml(c, rep)}
      ${_res ? _resultHtml() : ''}${_done ? _finalHtml() : ''}</div>`;
    _bindBase(el); _bind(el, c);
  }
  function _emptyHtml() {
    const a = CWAgence.ensure(); const left = CWAgence.CONFIG.semainesParCasting - ((a.semaine - 1) % CWAgence.CONFIG.semainesParCasting);
    return `<div class="ct-main"><div class="ct-empty"><div style="font-size:3rem">🎬</div><h3 class="ag-h" style="margin:0;font-size:1.6rem">Pas de casting en cours</h3>
      <div class="ct-note" style="font-size:.9rem">Le Grand Casting a lieu toutes les ${CWAgence.CONFIG.semainesParCasting} semaines. Prochaine édition à la fin de la <b>semaine ${a.semaine + left - 1}</b>, dans ${left} semaine${left > 1 ? 's' : ''}.<br>Cumule de la Réputation en réussissant tes activités : c'est elle qui sert à enchérir.</div>
      <button class="ct-go" id="ct-agence">Retour à l'agence</button>
      <button class="ct-btn" id="ct-debug" style="opacity:.55;font-size:.72rem">🧪 [TEST] +10 000 Réputation et ouvrir un casting</button></div></div>`;
  }
  function _leftHtml(c) {
    const def = defOf(c); const k = CWCaracteres.of(def); const r = RAR[c.rarity] || RAR.common;
    const tg = (def.tags || []).map(tagObj); const cap = CWCaracteres.stats(def.rarity, k ? k.id : null, def.caractere2, tg, 'cap');
    const mx = Math.max(...Object.values(cap));
    const stats = CWCaracteres.STATS.map(s => `<div><span>${SL(s)}<b>${cap[s]}</b></span><i><u style="width:${Math.round(100 * cap[s] / mx)}%;background:${SC(s)}"></u></i></div>`).join('');
    const maxLvl = (CWCaracteres.RARETES[def.rarity] || {}).cap || 50;
    return `<aside class="ct-fm"><div class="pt" key="${c.id}">${def.portrait ? `<img src="${esc(def.portrait)}" alt="">` : '<div class="ph">👤</div>'}
      <div class="nm"><span class="ct-rib" style="background:${RAR_COL[c.rarity] || '#E3C58F'}">${'★'.repeat(r[1])} ${r[0]}</span><div class="ag-h" style="font-size:1.45rem;line-height:1.1;margin-top:2px">${esc(def.name)}</div></div></div>
      <div class="bd"><div class="ct-k">${k ? `<span class="c">${CWCaracteres.emblem(k.id, 18)} ${esc(k.name)}</span>` : ''}<span>Niveau max ${maxLvl}</span></div>
      ${c.isOwnedLineage ? '<div class="ct-note" style="color:var(--gold)">✦ Sublimation : tu la connais déjà. La remporter la rend plus forte (+2 % de stats par niveau, paliers de bonus).</div>' : ''}
      <div class="ct-lbl">Potentiel (niveau max)</div><div class="ct-st">${stats}</div>
      ${tg.length ? `<div class="ct-chips">${tg.slice(0, 5).map(t => `<span>${esc(t.name)}</span>`).join('')}</div>` : ''}</div></aside>`;
  }
  function _stageHtml(c) {
    const rep = P().reputation || 0; const inc = incPct(c); const next = Math.ceil(c.currentBid * (1 + inc.eff / 100));
    const act = c.status === 'active' && (_cur.activeIndex ?? 0) === _cur.candidates.indexOf(c) && !_res;
    const lead = c.currentLeader === 'player' ? ['me', 'Tu mènes l\'enchère'] : c.currentLeader ? ['riv', esc((_cur.rivals.find(r => r.id === c.currentLeader) || {}).name || 'Une rivale') + ' mène'] : ['', 'Personne n\'a encore misé'];
    const rivals = _cur.rivals.map((r, n) => { const active = (c.activeRivals || _cur.rivals.map(x => x.id)).includes(r.id); const it = INTEREST[CWGameState.getCastingRivalInterest(r.id, c.id)] || ['', '#B9ADCB'];
      return `<div class="ct-rv ${active ? '' : 'out'} ${c.currentLeader === r.id ? 'lead' : ''}" style="--rc:${r.color || '#B9ADCB'};animation-delay:${n * 60}ms"><b>${esc(r.icon || '')} ${esc(r.name)}</b><span>${esc(r.tagline || '')}</span>
        <span style="color:${active ? it[1] : 'var(--dim)'};font-weight:600">${active ? it[0] : 'A abandonné'}${c.currentLeader === r.id ? ' · mène' : ''}</span></div>`; }).join('');
    const log = c.locked ? `<div>🔒 Cette mannequin (${esc((RAR[c.rarity] || [''])[0])}) est promise à une agence plus renommée. Ta réputation d'agence ne l'attire pas encore : elle sera à ta portée au niveau ${c.lockedLevel}.</div>` : (_log.slice(-3).map(l => `<div class="${l.cls || ''}">${l.txt}</div>`).join('') || '<div>La candidate est présentée : à toi de miser ou de passer.</div>');
    const poor = c.currentBid > rep;
    return `<section class="ct-stage"><div class="ct-bid"><div class="ct-lbl">Offre actuelle · ${c.locked ? 'hors de portée · niveau ' + c.lockedLevel : c.status === 'active' ? 'candidate ' + (_cur.candidates.indexOf(c) + 1) + '/' + _cur.candidates.length : 'terminée'}</div>
        <div class="ct-price" id="ct-price">${fmt(c.currentBid)}</div><div class="ag-hint" style="color:var(--dim);font-size:.8rem">points de Réputation</div><span class="ct-lead ${lead[0]}">${lead[1]}</span></div>
      <div class="ct-riv" style="grid-template-columns:repeat(${Math.max(1, _cur.rivals.length)},minmax(0,1fr))">${rivals}</div><div class="ct-log">${log}</div>
      <div class="ct-acts"><button class="ct-go" id="ct-bid" ${act && !poor && !_busy ? '' : 'disabled'}>Surenchérir · ${fmt(next)}</button><button class="ct-go ghost" id="ct-pass" ${act && !_busy ? '' : 'disabled'}>Passer</button></div>
      ${act && poor ? '<div class="ct-note" style="color:var(--bad);text-align:center">Réputation insuffisante pour miser sur cette candidate.</div>' : ''}</section>`;
  }
  function _sideHtml(c, rep) {
    const inc = incPct(c); const sq = _cur.candidates.map((x, n) => {
      const d = defOf(x); const cur = n === _focus; const pend = x.status === 'active' && n > (_cur.activeIndex ?? 0);
      const st = x.status === 'won_player' ? ['won', '✓ Recrutée'] : x.locked ? ['lost', '🔒 Réservée'] : x.status === 'won_rival' ? ['lost', 'Perdue'] : (pend ? ['pend', '?'] : ['', '']);
      return `<div class="ct-sq ${cur ? 'cur' : ''} ${pend ? 'pend' : ''} ${st[0] === 'won' || st[0] === 'lost' ? st[0] : ''}" title="${pend ? 'Pas encore révélée' : esc(d.name)}">${sqImg(d)}${st[1] ? `<div class="tg">${st[1]}</div>` : ''}</div>`; }).join('');
    return `<aside class="ct-side"><div class="ct-lbl">Les candidates</div><div class="ct-ln">${sq}</div>
      <div class="ct-lbl" style="margin-top:2px">Bonus de conviction</div>
      <div class="ct-note">${inc.conv ? `Tu connais déjà ce profil : surenchères <b>−${Math.round(inc.conv)} %</b> (+${inc.eff.toFixed(1)} % au lieu de ${inc.base} %).` : `Aucune de tes mannequins ne partage ses tags. Chaque tag commun réduit le coût des surenchères.`}</div>
      <div class="ct-note" style="margin-top:auto">La Réputation dépensée est perdue. Une candidate remportée rejoint ta collection ; l'équipe active se règle depuis l'agence.</div></aside>`;
  }
  function _sparks() { const cols = ['#E3C58F', '#9CC9AE', '#EE8A97', '#7FD0E0', '#C69CF0']; return `<div class="ct-sparks">${Array.from({ length: 40 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % 5]};animation-delay:${Math.random() * 0.8}s;animation-duration:${1.8 + Math.random() * 1.4}s"></i>`).join('')}</div>`; }
  function _resultHtml() {
    const c = _res.candidate; const d = defOf(c); const won = c.status === 'won_player';
    const riv = !won && _cur.rivals.find(r => r.id === c.currentLeader);
    const last = _cur.candidates.every(x => x.status !== 'active');
    const U = _res.unlocked || {}; const subl = won && U.awakening; const SB = U.sublimation;
    const sbTxt = subl ? (U.maxed ? 'Elle est déjà <b>sublimée au maximum</b> : la réputation investie est un hommage.' : `<b style="color:var(--gold)">Sublimation ✦ niveau ${SB ? SB.niveau : ''}</b> : +${SB ? SB.statPct : ''} % sur toutes ses stats.${SB && SB.paliers.length ? ' Palier : ' + esc(SB.paliers.join(', ')) + '.' : ''}${SB && SB.tenue ? ' 🎁 Tenue offerte : <b>' + esc(SB.tenue.nom) + '</b>.' : ''}`) : '';
    return `<div class="ct-ovl">${won ? _sparks() : ''}<div class="ct-card">
      <div class="ct-lbl">${won ? 'Adjugé !' : 'Enchère perdue'}</div><h3 class="ag-h">${won ? (subl ? esc(d.name) + ' est sublimée ✦' : esc(d.name) + ' rejoint ton agence') : esc(d.name) + ' part ailleurs'}</h3>
      <div class="ct-sq ${won ? 'won' : 'lost'}" style="width:170px">${sqImg(d)}</div>
      <div class="ct-note" style="font-size:.88rem">${sbTxt ? sbTxt + '<br>' : ''}${won ? `Remportée pour <b>${fmt(c.finalCost || c.currentBid)}</b> de Réputation.${c.rejointEquipe ? ' <b>Elle rejoint ton équipe active.</b>' : ' Équipe complète : tu pourras l\'ajouter au prochain briefing.'}` : (c.playerPassed ? 'Tu as passé : une rivale la récupère.' : `${riv ? esc(riv.name) : 'Une rivale'} l'emporte à ${fmt(c.currentBid)}.`)}</div>
      <div style="display:flex;gap:10px;width:100%;justify-content:center">${won ? '<button class="ct-btn gold" id="ct-book">📖 Voir son book</button>' : ''}<button class="ct-go" id="ct-next" style="min-width:210px">${last ? 'Terminer le casting' : 'Candidate suivante →'}</button></div></div></div>`;
  }
  function _finalHtml() {
    const won = _cur.candidates.filter(c => c.status === 'won_player'); const spent = won.reduce((s, c) => s + (c.finalCost || 0), 0);
    return `<div class="ct-ovl">${won.length ? _sparks() : ''}<div class="ct-card" style="width:min(640px,94%)"><div class="ct-lbl">Casting terminé</div><h3 class="ag-h">${won.length ? `${won.length} nouvelle${won.length > 1 ? 's' : ''} mannequin${won.length > 1 ? 's' : ''} !` : 'Aucune recrue cette fois'}</h3>
      ${won.length ? `<div class="ct-win">${won.map((c, n) => { const d = defOf(c); return `<div class="w" data-book="${c.charId}" style="animation-delay:${n * 110}ms"><div class="ct-sq won">${sqImg(d)}</div><b>${esc(d.name)}</b><small>${(RAR[c.rarity] || RAR.common)[0]} · ${fmt(c.finalCost || 0)} 🎬</small></div>`; }).join('')}</div>` : '<div class="ct-note" style="font-size:.88rem">Garde ta Réputation pour la prochaine édition, ou mise plus fort la prochaine fois.</div>'}
      <div class="ct-note">Réputation dépensée : <b>${fmt(spent)}</b> · il te reste <b>${fmt(P().reputation || 0)}</b>.</div>
      <div style="display:flex;gap:10px;width:100%;justify-content:center">${won.length ? '<button class="ct-btn gold" id="ct-equipe">Composer l\'équipe</button>' : ''}<button class="ct-go" id="ct-agence" style="min-width:210px">Retour à l'agence</button></div></div></div>`;
  }

  function _bindBase(el) {
    el.querySelector('#ct-back')?.addEventListener('click', () => { if (_cur && _cur.candidates.every(x => x.status !== 'active')) { _cur = null; _res = null; _done = false; } CWGameUI.showScreen('agence'); });
    el.querySelector('#ct-agence')?.addEventListener('click', () => { _cur = null; _res = null; _done = false; CWGameUI.showScreen('agence'); });
    el.querySelector('#ct-debug')?.addEventListener('click', () => { CWGameState.debugForceCasting(); _cur = null; render(); });
    el.querySelector('#ct-equipe')?.addEventListener('click', () => { _cur = null; _res = null; _done = false; CWGameUI.showScreen('agence'); try { CWAgenceUI.openEquipe && CWAgenceUI.openEquipe(); } catch (_) {} });
  }
  function _bind(el, c) {
    const evt = l => { const r = _cur.rivals; const nm = id => (r.find(x => x.id === id) || {}).name || 'Une rivale';
      return l.map(x => x.type === 'player_bid' ? { cls: 'me', txt: `Tu mises <b>${fmt(x.bid)}</b>.` } : x.type === 'player_pass' ? { cls: 'out', txt: 'Tu passes.' }
        : x.type === 'rival_drops' ? { cls: 'out', txt: `${esc(x.name)} abandonne.` } : x.type === 'rival_raises' ? { txt: `${esc(x.name)} surenchérit à <b>${fmt(x.bid)}</b>.` } : { txt: `${esc(x.name)} observe.` }); };
    const play = (bids) => { if (_busy) return; _busy = true;
      const before = c.currentBid; const r = CWGameState.placeCastingBid(c.id, bids); _busy = false;
      if (!r || r.error) { render(); return; }
      _log = evt(r.log || []); _cur.candidates = _cur.candidates; // même objet : mis à jour par l'état
      if (c.status === 'won_player' && r.unlocked && r.unlocked.instance && r.unlocked.isNew) {   // la recrue rejoint l'équipe active s'il reste une place
        try { const ag = window.CWAgence && CWAgence.ensure(); const iid = r.unlocked.instance.instanceId; if (ag && iid && !ag.actifs.includes(iid) && ag.actifs.length < CWAgence.emplacements()) { ag.actifs.push(iid); c.rejointEquipe = true; CWAgence.ensure(); } } catch (e) { console.error('[Casting équipe]', e); }
      }
      if (_cur.tuto && c.status === 'won_player') {                       // tuto scripté : les autres candidates partent chez les rivales
        _cur.candidates.forEach((x, i) => { if (x.status === 'active') { x.status = 'won_rival'; x.playerPassed = true; x.currentLeader = (_cur.rivals[i % Math.max(1, _cur.rivals.length)] || {}).id || null; } });
        if (P().currentCasting === _cur) P().currentCasting = null;
      }
      if (c.status !== 'active') { _res = { candidate: c, unlocked: r.unlocked }; }
      render(); if (c.currentBid !== before) { const pr = document.getElementById('ct-price'); pr && pr.classList.add('bump'); } };
    el.querySelector('#ct-bid')?.addEventListener('click', () => play(true));
    el.querySelector('#ct-pass')?.addEventListener('click', () => play(false));
    el.querySelector('#ct-next')?.addEventListener('click', () => { _res = null; _log = []; const done = _cur.candidates.every(x => x.status !== 'active'); if (done) _done = true; else _focus = _cur.activeIndex ?? 0; render(); });
    el.querySelector('#ct-book')?.addEventListener('click', () => { const inst = (P().collection || []).filter(i => i.charId === c.charId).pop(); if (inst && window.CWBook) CWBook.open(inst.instanceId); });
    el.querySelectorAll('[data-book]').forEach(n => n.addEventListener('click', () => { const inst = (P().collection || []).filter(i => i.charId === n.dataset.book).pop(); if (inst && window.CWBook) CWBook.open(inst.instanceId); }));
  }
  return { BUILD: 'equipe-c', render };
})();
if (typeof window !== 'undefined') window.CWCastingUI = CWCastingUI;
