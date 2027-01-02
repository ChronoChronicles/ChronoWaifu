/**
 * book.js — Le « book » d'une mannequin : fiche en plusieurs pages à feuilleter.
 *   Pages : 1 Présentation · 2 Talents (stats) · 3 Garde-robe (tenues, floutées tant qu'elles sont bloquées) · 4 Carrière.
 * Ouverture : CWBook.open(instanceId). Dépend de CWGameState, CWCaracteres, CWAgence.
 */
const CWBook = (() => {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('fr-FR');
  const RAR = { common: ['Commune', 1], uncommon: ['Peu commune', 2], rare: ['Rare', 3], epic: ['Épique', 4], legendary: ['Légendaire', 5], mythic: ['Mythique', 6] };
  const RAR_COL = { common: '#B9ADCB', uncommon: '#9CC9AE', rare: '#7FD0E0', epic: '#C69CF0', legendary: '#E3C58F', mythic: '#EE8A97' };
  const CC = () => window.CWCaracteres, A = () => window.CWAgence, S = () => CWGameState;
  const TABS = ['Présentation', 'Talents', 'Garde-robe', 'Carrière', 'Vie privée'];
  let _id = null, _spreads = [], _i = 0, _busy = false;

  const CSS = `
  #cw-book{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(40,24,70,.82),rgba(8,4,18,.94));animation:bkIn .3s both;font-family:'Figtree',system-ui,sans-serif;color:#F5EFE6;--gold:#E3C58F;--dim:#B9ADCB;--line:#3B2D57;--card:#211736;--ok:#9CC9AE;--bad:#EE8A97}
  #cw-book *{box-sizing:border-box}
  #cw-book .bk-h{font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700}
  #cw-book .bk-wrap{position:relative;width:min(1120px,97vw);height:min(800px,96vh);display:flex;flex-direction:column;gap:8px}
  #cw-book .bk-tabs{display:flex;gap:6px;justify-content:center;flex:none;height:34px}
  #cw-book .bk-tab{border:1px solid var(--line);background:rgba(33,23,54,.9);color:var(--dim);border-radius:99px;padding:0 18px;font:600 .85rem 'Figtree',sans-serif;cursor:pointer;transition:transform .12s,border-color .15s,color .15s}
  #cw-book .bk-tab:hover{transform:translateY(-1px);border-color:var(--dim)}
  #cw-book .bk-tab.on{border-color:var(--gold);color:var(--gold);background:rgba(227,197,143,.1)}
  #cw-book .bk-x{position:absolute;right:0;top:0;width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:rgba(33,23,54,.9);color:var(--dim);font-size:1.1rem;cursor:pointer;z-index:5}
  #cw-book .bk-x:hover{color:#fff;border-color:var(--gold)}
  #cw-book .bk-book{position:relative;flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;perspective:2400px;border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.65),0 0 0 2px rgba(227,197,143,.55);background:#1a1030}
  #cw-book .bk-book::after{content:'';position:absolute;left:50%;top:0;bottom:0;width:36px;margin-left:-18px;background:linear-gradient(90deg,transparent,rgba(0,0,0,.45) 45%,rgba(227,197,143,.18) 50%,rgba(0,0,0,.45) 55%,transparent);pointer-events:none;z-index:4}
  #cw-book .bk-pg{position:relative;min-width:0;min-height:0;overflow:hidden;padding:18px 24px;display:flex;flex-direction:column;gap:7px;background:linear-gradient(135deg,#251a3d,#1b1230)}
  #cw-book .bk-pg.L{border-radius:18px 0 0 18px}#cw-book .bk-pg.R{border-radius:0 18px 18px 0;background:linear-gradient(225deg,#251a3d,#1b1230)}
  #cw-book .bk-pg.photo{padding:0;background:#0f0a1d}
  #cw-book .bk-pn{position:absolute;bottom:8px;font-size:.68rem;color:#7d6f98;z-index:3}#cw-book .L .bk-pn{left:22px}#cw-book .R .bk-pn{right:22px}
  #cw-book .bk-leaf{position:absolute;top:0;bottom:0;width:50%;z-index:6;transform-style:preserve-3d;pointer-events:none}
  #cw-book .bk-leaf.next{right:0;transform-origin:left center;animation:bkNext .7s cubic-bezier(.5,.05,.25,1) both}
  #cw-book .bk-leaf.prev{left:0;transform-origin:right center;animation:bkPrev .7s cubic-bezier(.5,.05,.25,1) both}
  #cw-book .bk-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
  #cw-book .bk-face.back{transform:rotateY(180deg)}
  #cw-book .bk-leaf.next .bk-face.front{border-radius:0 18px 18px 0}#cw-book .bk-leaf.next .bk-face.back{border-radius:18px 0 0 18px}
  #cw-book .bk-leaf.prev .bk-face.front{border-radius:18px 0 0 18px}#cw-book .bk-leaf.prev .bk-face.back{border-radius:0 18px 18px 0}
  #cw-book .bk-leaf .bk-pg{height:100%;border-radius:inherit}
  #cw-book .bk-arrow{position:absolute;top:50%;width:38px;height:38px;margin-top:-19px;border-radius:50%;border:1px solid var(--gold);background:rgba(21,14,36,.88);color:var(--gold);font-size:1.1rem;cursor:pointer;z-index:7;transition:transform .12s,opacity .2s}
  #cw-book .bk-arrow:hover{transform:scale(1.1)}#cw-book .bk-arrow:disabled{opacity:.25;cursor:default;transform:none}
  #cw-book .bk-arrow.l{left:-19px}#cw-book .bk-arrow.r{right:-19px}
  /* contenu */
  #cw-book .bk-title{font-size:1.5rem;line-height:1.1;margin:0}
  #cw-book .bk-lbl{font-size:.66rem;font-weight:700;color:var(--gold);letter-spacing:.1em;text-transform:uppercase}
  #cw-book .bk-prof{display:grid;grid-template-columns:repeat(3,1fr);gap:5px 10px}#cw-book .bk-prof div{display:flex;flex-direction:column;line-height:1.2;min-width:0}#cw-book .bk-prof span{font-size:.6rem;color:var(--dim);letter-spacing:.06em;text-transform:uppercase}#cw-book .bk-prof b{font-size:.84rem;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #cw-book .bk-sec{border-top:1px solid var(--line);padding-top:8px;display:flex;flex-direction:column;gap:5px}
  #cw-book .bk-dim{color:var(--dim);font-size:.8rem;line-height:1.4}
  #cw-book .bk-cover{position:absolute;inset:0}
  #cw-book .bk-cover img{width:100%;height:100%;object-fit:cover;object-position:center 12%;display:block;animation:bkPort .8s both}
  #cw-book .bk-cover .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:5rem;background:#251a3d}
  #cw-book .bk-cover::after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(15,10,29,.96));pointer-events:none}
  #cw-book .bk-name{position:absolute;left:24px;right:24px;bottom:22px;z-index:2}
  #cw-book .bk-rib{display:inline-block;border-radius:6px;padding:2px 12px;font-weight:700;font-size:.72rem;color:#150E24;letter-spacing:.06em;text-transform:uppercase}
  #cw-book .bk-kar{display:flex;gap:12px;align-items:center;background:rgba(33,23,54,.8);border:1px solid var(--line);border-radius:14px;padding:10px 12px}
  #cw-book .bk-chip{display:inline-flex;align-items:center;gap:4px;border-radius:7px;padding:2px 8px;font-size:.72rem;font-weight:600;border:1px solid var(--line);background:rgba(59,45,87,.6)}
  #cw-book .bk-chip.up{border-color:var(--ok);color:var(--ok)}#cw-book .bk-chip.dn{border-color:var(--bad);color:var(--bad)}
  #cw-book .bk-bar{height:8px;border-radius:9px;background:var(--line);overflow:hidden}
  #cw-book .bk-bar>i{display:block;height:100%;border-radius:9px;background:var(--gold);animation:bkFill .9s cubic-bezier(.2,.8,.2,1) both}
  #cw-book .bk-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:.82rem}
  #cw-book .bk-row b{color:#fff}
  #cw-book .bk-st{display:flex;flex-direction:column;gap:3px}
  #cw-book .bk-st .t{display:flex;justify-content:space-between;align-items:baseline;font-size:.85rem}
  #cw-book .bk-st .t span{display:flex;gap:6px;align-items:center}#cw-book .bk-st .t b{font-size:1rem}#cw-book .bk-st small{color:var(--dim);font-size:.66rem}
  #cw-book .bk-radar{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
  #cw-book .bk-radar svg{max-height:100%;max-width:100%}
  #cw-book .bk-radar .poly{transform-origin:150px 150px;animation:bkGrow .9s cubic-bezier(.2,.8,.2,1) both}
  #cw-book .bk-grid{flex:1;min-height:0;display:grid;grid-template-columns:1fr;grid-template-rows:1fr 1fr;gap:12px}
  #cw-book .bk-wd{position:relative;min-height:0;display:flex;border-radius:16px;overflow:hidden;border:1px solid rgba(227,197,143,.35);background:linear-gradient(135deg,rgba(46,33,72,.92),rgba(21,14,36,.97));box-shadow:0 6px 22px rgba(0,0,0,.35),inset 0 0 0 1px rgba(255,255,255,.03);animation:bkPop .45s both;transition:transform .15s,border-color .15s,box-shadow .15s}
  #cw-book .bk-wd:hover{transform:translateY(-2px);border-color:var(--gold);box-shadow:0 10px 28px rgba(0,0,0,.45),0 0 18px rgba(227,197,143,.2)}
  #cw-book .bk-wd::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:linear-gradient(var(--tc,#E3C58F),transparent);z-index:3}
  #cw-book .bk-wd .pic{position:relative;flex:0 0 34%;min-width:0;background:#2e2148;cursor:pointer;overflow:hidden}
  #cw-book .bk-wd .pic img{width:100%;height:100%;object-fit:cover;object-position:center 12%;display:block}
  #cw-book .bk-wd .pic .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:2.6rem;background:linear-gradient(135deg,var(--tc,#2e2148),#150E24)}
  #cw-book .bk-wd.lock .pic img,#cw-book .bk-wd.lock .pic .ph{filter:blur(9px) saturate(.65) brightness(.6);transform:scale(1.2)}
  #cw-book .bk-wd .pic::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent 55%,rgba(21,14,36,.9));pointer-events:none}
  #cw-book .bk-wd .badge{position:absolute;left:8px;top:8px;z-index:2;border-radius:99px;padding:2px 10px;font-size:.62rem;font-weight:800;letter-spacing:.04em;background:rgba(156,201,174,.95);color:#150E24}
  #cw-book .bk-wd .lkb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;width:42px;height:42px;border-radius:50%;background:rgba(21,14,36,.82);border:1.5px solid var(--gold);display:flex;align-items:center;justify-content:center;font-size:1.2rem;box-shadow:0 0 18px rgba(227,197,143,.35)}
  #cw-book .bk-wd .inf{flex:1;min-width:0;padding:8px 12px 7px 8px;display:flex;flex-direction:column;gap:4px;overflow:hidden}
  #cw-book .bk-wd .hd{display:flex;align-items:center;justify-content:space-between;gap:6px}
  #cw-book .bk-wd .hd b{font-family:'Red Hat Display','Figtree',sans-serif;font-size:1rem;color:#fff;line-height:1.1}
  #cw-book .bk-wd .hd .cnt{flex:none;font-size:.64rem;font-weight:800;color:var(--gold);border:1px solid rgba(227,197,143,.5);border-radius:99px;padding:1px 8px}
  #cw-book .bk-wd .bn{display:flex;flex-wrap:wrap;gap:4px}
  #cw-book .bk-wd .bn u{text-decoration:none;font-size:.64rem;font-weight:700;border-radius:99px;padding:2px 8px;border:1px solid var(--c,var(--gold));color:var(--c,var(--gold));background:rgba(21,14,36,.6)}
  #cw-book .bk-wd .bn u.g{background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;border-color:transparent}
  #cw-book .bk-wd .bn u.pf{--c:#B9ADCB;font-weight:600}
  #cw-book .bk-wd .gl{display:flex;flex-direction:column;gap:3px;min-height:0}
  #cw-book .bk-wd .gj .gt{display:flex;align-items:center;gap:6px}
  #cw-book .bk-wd .gj .ci{flex:none;width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.68rem;background:rgba(227,197,143,.14);border:1px solid rgba(227,197,143,.35)}
  #cw-book .bk-wd .gj .tx{flex:1;min-width:0;display:flex;flex-direction:column;font-size:.66rem;line-height:1.1;color:#E8DDF3}
  #cw-book .bk-wd .gj .tx small{font-size:.54rem;letter-spacing:.1em;text-transform:uppercase;color:var(--gold);opacity:.85}
  #cw-book .bk-wd .gj .nm{flex:none;font-size:.66rem;font-weight:800;color:#F6E7C6;font-variant-numeric:tabular-nums}
  #cw-book .bk-wd .gj .gb{height:5px;border-radius:9px;background:rgba(59,45,87,.8);overflow:hidden;margin:2px 0 0 24px;box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}
  #cw-book .bk-wd .gj .gb i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#B9893E,#F0D9A4,#B9893E);background-size:200% 100%;animation:bkShim 3s linear infinite,bkFill .9s cubic-bezier(.2,.8,.2,1) both}
  #cw-book .bk-wd .gj.ok .gb i{background:linear-gradient(90deg,#6FAF8E,#B5E3C8,#6FAF8E);background-size:200% 100%}
  #cw-book .bk-wd .gj.ok .ci{background:rgba(156,201,174,.25);border-color:#9CC9AE;color:#B5E3C8}
  #cw-book .bk-wd .gj.ok .nm{color:#B5E3C8}
  @keyframes bkShim{from{background-position:0 0}to{background-position:200% 0}}
  @keyframes bkFill{from{width:0 !important}}
  #cw-book .bk-wd .tg{font-size:.7rem;color:var(--dim);line-height:1.4}
  #cw-book .bk-ten{position:relative;min-height:0;border-radius:14px;overflow:hidden;border:1px solid var(--line);background:#150E24;display:flex;flex-direction:column;cursor:pointer;transition:transform .15s,border-color .15s;animation:bkPop .45s both}
  #cw-book .bk-ten:hover{transform:translateY(-2px);border-color:var(--gold)}
  #cw-book .bk-ten .im{position:absolute;inset:0;background:#2e2148}
  #cw-book .bk-ten .im img{width:100%;height:100%;object-fit:cover;object-position:center 15%;display:block}
  #cw-book .bk-ten .im .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:3rem;background:linear-gradient(135deg,var(--tc,#2e2148),#150E24)}
  #cw-book .bk-ten.lock .im{filter:blur(13px) saturate(.6) brightness(.55);transform:scale(1.15)}
  #cw-book .bk-ten .ov{position:relative;margin-top:auto;padding:22px 10px 8px;background:linear-gradient(transparent,rgba(15,10,29,.96) 40%);display:flex;flex-direction:column;gap:2px;font-size:.7rem;color:var(--dim)}
  #cw-book .bk-ten .ov b{font-family:'Red Hat Display','Figtree',sans-serif;font-size:.92rem;color:#fff}
  #cw-book .bk-ten .lk{position:absolute;top:8px;right:8px;width:30px;height:30px;border-radius:50%;background:rgba(21,14,36,.85);border:1px solid var(--gold);display:flex;align-items:center;justify-content:center;font-size:.9rem;z-index:2}
  #cw-book .bk-ten .ok{position:absolute;top:8px;right:8px;border-radius:99px;padding:1px 9px;font-size:.66rem;font-weight:700;background:rgba(156,201,174,.9);color:#150E24;z-index:2}
  #cw-book .bk-ten .cd{display:flex;flex-direction:column;gap:1px;margin-top:2px}
  #cw-book .bk-ten .cd i{font-style:normal;display:flex;justify-content:space-between;gap:6px}#cw-book .bk-ten .cd i.y{color:var(--ok)}
  #cw-book .bk-zoom{position:fixed;inset:0;z-index:9600;background:rgba(5,2,12,.92);display:flex;align-items:center;justify-content:center;animation:bkIn .2s both;cursor:zoom-out}
  #cw-book .bk-zoom img{max-height:94vh;max-width:94vw;border-radius:14px;box-shadow:0 0 0 2px var(--gold),0 30px 80px #000}
  #cw-book .bk-career{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  #cw-book .bk-big{background:rgba(33,23,54,.8);border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column}
  #cw-book .bk-big b{font-family:'Red Hat Display','Figtree',sans-serif;font-size:1.5rem;color:var(--gold);line-height:1.1}#cw-book .bk-big span{font-size:.7rem;color:var(--dim)}
  #cw-book .bk-lockbox{position:relative;flex:1;min-height:0;border-radius:14px;overflow:hidden}
  #cw-book .bk-lockbox .dec{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;padding:6px 2px;filter:blur(7px) saturate(.7);opacity:.75;pointer-events:none}
  #cw-book .bk-lockbox .dec i{display:block;height:14px;border-radius:8px;background:linear-gradient(90deg,#4a3a70,#33264f)}#cw-book .bk-lockbox .dec i.b{height:46px;border-radius:12px}#cw-book .bk-lockbox .dec i.h{height:8px;width:55%}
  #cw-book .bk-lockbox .msg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:0 22px;z-index:2}
  #cw-book .bk-lockbox .msg .ic{width:50px;height:50px;border-radius:50%;border:1.5px solid var(--gold);background:rgba(21,14,36,.85);display:flex;align-items:center;justify-content:center;font-size:1.3rem}
  @keyframes bkIn{from{opacity:0}to{opacity:1}}
  @keyframes bkNext{from{transform:rotateY(0)}to{transform:rotateY(-180deg)}}
  @keyframes bkPrev{from{transform:rotateY(0)}to{transform:rotateY(180deg)}}
  @keyframes bkPort{from{opacity:0;transform:scale(1.07)}to{opacity:1;transform:none}}
  @keyframes bkFill{from{width:0}}
  @keyframes bkGrow{from{transform:scale(.05);opacity:0}to{transform:scale(1);opacity:1}}
  @keyframes bkPop{0%{opacity:0;transform:scale(.93)}100%{opacity:1;transform:none}}
  @media (max-width:760px){#cw-book .bk-book{grid-template-columns:1fr}#cw-book .bk-pg.L{display:none}#cw-book .bk-pg.R{border-radius:18px}#cw-book .bk-book::after{display:none}}
  @media (prefers-reduced-motion:reduce){#cw-book *{animation-duration:.01s!important}}
  `;
  function _css() { if (!document.getElementById('bk-css')) { const s = document.createElement('style'); s.id = 'bk-css'; s.textContent = CSS; document.head.appendChild(s); } }

  // ── données
  function _data(id) {
    const inst = S().getPlayerChar(id); if (!inst) return null;
    const def = S().getCharDef(inst.charId); const a = A().ensure(); const mq = a.mannequins[id] || {};
    const url = S().getDisplayPortraitUrl ? S().getDisplayPortraitUrl(id) : null;
    return { inst, def, mq, a, portrait: url || def.portrait || '', k: CC().of(def) };
  }
  const tagObj = id => ((S().get().tags || []).find(t => t.id === id)) || { id, name: id };
  const SL = s => CC().STAT_LABEL[s] || s, SC = s => CC().STAT_COLOR[s] || '#E3C58F', SI = s => CC().STAT_ICON[s] || '';

  // ── pages
  function pCover(d) {
    const r = RAR[d.def.rarity] || RAR.common;
    return { cls: 'photo', html: `<div class="bk-cover">${d.portrait ? `<img src="${esc(d.portrait)}" alt="">` : '<div class="ph">👤</div>'}</div>
      <div class="bk-name"><span class="bk-rib" style="background:${RAR_COL[d.def.rarity] || '#E3C58F'}">${'★'.repeat(r[1])} ${r[0]}</span>
      <h2 class="bk-h" style="font-size:2.3rem;margin:6px 0 0;line-height:1">${esc(d.inst.nickname || d.def.name)}</h2>
      ${d.inst.nickname && d.inst.nickname !== d.def.name ? `<div class="bk-dim">${esc(d.def.name)}</div>` : ''}</div>` };
  }
  /** Profil (admin) : pays de naissance, âge, taille, poids, bonnet. Rien n'est affiché si la fiche n'en renseigne aucun. */
  function profilHtml(def, age) {
    const p = (def && def.profil) || {}; const ag = age || p.age; const it = [['Naissance', p.paysNaissance], ['Âge', ag ? ag + ' ans' : ''], ['Taille', p.taille ? p.taille + ' cm' : ''], ['Poids', p.poids ? p.poids + ' kg' : ''], ['Bonnet', p.bonnet]].filter(x => x[1]);
    return it.length ? `<div class="bk-sec"><div class="bk-lbl">Profil</div><div class="bk-prof">${it.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div></div>` : '';
  }
  // ── Aperçu d'une mannequin non recrutée (catalogue) : seul le Profil est lisible, le reste est flouté, sans aucune donnée réelle.
  const _dec = n => `<div class="dec"><i class="b"></i>${Array.from({ length: n }, (_, k) => `<i class="${k % 3 === 2 ? 'h' : ''}"></i>`).join('')}<i class="b"></i><i></i><i class="h"></i><i></i></div>`;
  const lockBox = (txt, n = 7) => `<div class="bk-lockbox">${_dec(n)}<div class="msg"><div class="ic">🔒</div><div class="bk-dim" style="font-size:.82rem;max-width:260px">${txt}</div></div></div>`;
  const _MSG = 'Recrute cette mannequin pour dévoiler sa fiche.';
  function pIntroVue(def) {
    return { html: `<div class="bk-lbl">Présentation</div><h2 class="bk-title bk-h">Profil</h2>
      ${profilHtml(def) || '<div class="bk-sec"><div class="bk-lbl">Profil</div><div class="bk-dim">Aucune information pour le moment.</div></div>'}
      ${lockBox(_MSG, 6)}`, pn: 1 };
  }
  function pLockVue(tab, side) { return { html: `<div class="bk-lbl">${TABS[tab]}</div><h2 class="bk-title bk-h">${['', 'Ses talents', 'Sa garde-robe', 'Sa carrière'][tab]}</h2>${lockBox(side === 'R' ? _MSG : 'Réservé aux mannequins de ton agence.', 9)}`, pn: 2 * tab + (side === 'R' ? 1 : 0) + 1 }; }
  /** Ouvre le book depuis le catalogue : possédée → book complet (tenues floutées tant que non gagnées) ; vue → aperçu restreint. */
  function openCatalogue(charId) {
    const A_ = A(); const etat = A_.catalogueEtat(charId); if (etat === 'inconnue') return;
    const inst = (S().getPlayer().collection || []).find(i => i.charId === charId);
    if (etat === 'possedee' && inst) return open(inst.instanceId);
    const def = S().getCharDef(charId); if (!def) return; _css(); close(true); _id = null; _i = 0;
    const d = { def, inst: {}, portrait: def.portrait || '' };
    _spreads = [{ tab: 0, L: pCover(d), R: pIntroVue(def) }, ...[1, 2, 3].map(t => ({ tab: t, L: pLockVue(t, 'L'), R: pLockVue(t, 'R') }))];
    const el = document.createElement('div'); el.id = 'cw-book'; el.addEventListener('click', e => { if (e.target === el) close(); }); document.body.appendChild(el); _render(); _bindKeys(true);
  }
  function pIntro(d) {
    const cap = (CC().RARETES[d.def.rarity] || CC().RARETES.common).cap; const lvl = d.inst.level || 1; const k = d.k;
    const need = A().xpNiveau(lvl + 1); const xpCur = A().xpActuel(d.inst.instanceId);
    const tier = S().getCharacterAffectionTier ? S().getCharacterAffectionTier(d.inst) : null;
    const hon = A().tagsHonneur(d.a.semaine);
    const tags = (d.def.tags || []).map(tagObj).map(t => { const e = CC().tagEffet(t);
      return `<div class="bk-row"><span class="bk-chip" style="${hon.includes(t.id) ? 'border-color:var(--gold);color:var(--gold)' : ''}">${esc(t.name)}${hon.includes(t.id) ? ' ✦' : ''}</span><span>${e ? `${e.plus ? `<span class="bk-chip up">+5 % ${SL(e.plus)}</span> ` : ''}${e && e.moins ? `<span class="bk-chip dn">−5 % ${SL(e.moins)}</span>` : ''}` : '<span class="bk-dim">sans effet</span>'}</span></div>`; }).join('');
    return { html: `<div class="bk-lbl">Présentation</div><h2 class="bk-title bk-h">Son caractère</h2>
      ${k ? `<div class="bk-kar">${CC().emblem(k.id, 52)}<div style="min-width:0"><div class="bk-h" style="font-size:1.15rem">${esc(k.name)}</div>
        <div class="bk-dim" style="font-size:.76rem">Aime <b style="color:${SC(k.aimee)}">${SL(k.aimee)}</b> (+20 %) · déteste <b style="color:${SC(k.detestee)}">${SL(k.detestee)}</b> (−10 %)</div>
        <div style="font-size:.78rem;margin-top:3px"><b style="color:var(--gold)">${esc(k.passif.nom)}</b> — <span class="bk-dim">${esc(k.passif.desc)}</span></div></div></div>` : '<div class="bk-dim">Aucun caractère défini.</div>'}
      ${profilHtml(d.def, A().ageDe(d.inst.instanceId))}
      <div class="bk-sec"><div class="bk-row"><span class="bk-lbl">Niveau</span><span><b>${lvl}</b> / ${cap}</span></div>
        <div class="bk-bar"><i style="width:${lvl >= cap ? 100 : Math.min(100, Math.round(100 * xpCur / Math.max(1, need)))}%"></i></div>
        <div class="bk-dim" style="font-size:.7rem">${lvl >= cap ? 'Niveau maximal de sa rareté.' : `${fmt(xpCur)} / ${fmt(need)} XP`}</div></div>
      ${tier ? `<div class="bk-sec"><div class="bk-row"><span class="bk-lbl">Affinité</span><span>Niveau <b>${tier.level}</b></span></div>
        <div class="bk-bar"><i style="width:${tier.nextThreshold ? Math.min(100, Math.round(100 * (tier.points - (tier.prevThreshold || 0)) / Math.max(1, tier.nextThreshold - (tier.prevThreshold || 0)))) : 100}%;background:#E58BB3"></i></div></div>` : ''}
      <div class="bk-sec" style="flex:1;min-height:0;overflow:auto;scrollbar-width:thin"><div class="bk-lbl">Tags</div>${tags || '<div class="bk-dim">Aucun tag.</div>'}
        <div class="bk-dim" style="font-size:.68rem">✦ À l'honneur cette semaine : +5 % de gain.</div></div>`, pn: 1 };
  }
  function pRadar(d) {
    const st = A().stats(d.inst.instanceId), cap = A().statsCap(d.inst.instanceId); const ids = A().STAT_IDS;
    const cx = 150, cy = 150, R = 100; const pt = (i, f) => { const an = -Math.PI / 2 + i * 2 * Math.PI / 6; return [cx + Math.cos(an) * R * f, cy + Math.sin(an) * R * f]; };
    const ring = f => ids.map((_, i) => pt(i, f).join(',')).join(' ');
    const poly = ids.map((s, i) => pt(i, Math.min(1, st[s] / (cap[s] || 1))).join(',')).join(' ');
    const lab = ids.map((s, i) => { const [x, y] = pt(i, 1.2); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="12" font-weight="700" fill="${SC(s)}">${SI(s)} ${SL(s)}</text>`; }).join('');
    const dots = ids.map((s, i) => { const [x, y] = pt(i, Math.min(1, st[s] / (cap[s] || 1))); return `<circle cx="${x}" cy="${y}" r="4.5" fill="${SC(s)}" stroke="#150E24" stroke-width="1.5"/>`; }).join('');
    const tot = ids.reduce((s, k) => s + st[k], 0);
    return { html: `<div class="bk-lbl">Talents</div><h2 class="bk-title bk-h">Ses mensurations</h2>
      <div class="bk-radar"><svg viewBox="0 0 300 300" width="100%" height="100%">${[.25, .5, .75, 1].map(f => `<polygon points="${ring(f)}" fill="none" stroke="#3B2D57" stroke-width="${f === 1 ? 1.6 : 1}"/>`).join('')}
        ${ids.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, 1)[0]}" y2="${pt(i, 1)[1]}" stroke="#3B2D57"/>`).join('')}
        <g class="poly"><polygon points="${poly}" fill="rgba(227,197,143,.28)" stroke="#E3C58F" stroke-width="2.4" stroke-linejoin="round"/>${dots}</g>${lab}</svg></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px 10px;font-size:.7rem;margin:4px 0 6px">${ids.map(s => `<div title="${Math.round(100 * st[s] / (cap[s] || 1))} % du cap"><span style="color:${SC(s)}">${SI(s)} ${SL(s)}</span> <b>${st[s]}</b><span class="bk-dim"> / ${cap[s]} · ${Math.round(100 * st[s] / (cap[s] || 1))} %</span></div>`).join('')}</div>
      <div class="bk-row" style="justify-content:center;gap:16px"><span class="bk-dim">Total</span><b class="bk-h" style="font-size:1.4rem;color:var(--gold)">${fmt(tot)}</b></div>`, pn: 2 };
  }
  function pStats(d) {
    const id = d.inst.instanceId; const st = A().stats(id), cap = A().statsCap(id); const k = d.k; const f = d.mq.formation || {};
    const tg = (d.def.tags || []).map(tagObj).map(t => CC().tagEffet(t)).filter(Boolean);
    const pas = A().passifs(id); const SB = A().sublInfo(id); const TP = A().tenuePerm(id);
    const rows = A().STAT_IDS.map(s => { const marks = [];
      if (k && k.aimee === s) marks.push('<span class="bk-chip up">caractère +20 %</span>'); if (k && k.detestee === s) marks.push('<span class="bk-chip dn">caractère −10 %</span>');
      tg.forEach(e => { if (e.plus === s) marks.push('<span class="bk-chip up">tag +5 %</span>'); if (e.moins === s) marks.push('<span class="bk-chip dn">tag −5 %</span>'); });
      if (f[s]) marks.push(`<span class="bk-chip up">formation +${f[s]}</span>`);
      if (TP && TP.stats[s]) marks.push(`<span class="bk-chip up">tenues +${TP.stats[s]} %</span>`);
      if (SB.niveau) marks.push(`<span class="bk-chip up">sublimation +${SB.statPct} %</span>`);
      return `<div class="bk-st"><div class="t"><span>${SI(s)} ${SL(s)}</span><b style="color:${SC(s)}">${st[s]} <small>/ ${cap[s]}</small></b></div>
        <div class="bk-bar"><i style="width:${Math.min(100, Math.round(100 * st[s] / (cap[s] || 1)))}%;background:${SC(s)}"></i></div>${marks.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px">${marks.join('')}</div>` : ''}</div>`; }).join('');
    const PS = { prestige: 'charme', frisson: 'sensualite', imagesage: 'candeur', coup: 'audace', carnet: 'malice', distance: 'endurance' };
    const ps = Object.entries(pas).map(([p, w]) => { const stt = PS[p]; const info = CC().PASSIFS[stt]; return `<div style="font-size:.76rem"><b style="color:${SC(stt)}">${esc(info.nom)}${w < 1 ? ' (½)' : ''}</b> <span class="bk-dim">${esc(info.desc)}</span></div>`; }).join('');
    return { html: `<div class="bk-lbl">Détail</div><div style="display:flex;flex-direction:column;gap:7px">${rows}</div>
      <div class="bk-sec" style="margin-top:auto"><div class="bk-lbl">Sublimation <span style="color:var(--gold)">${'✦'.repeat(SB.niveau)}<span style="opacity:.25">${'✦'.repeat(SB.max - SB.niveau)}</span></span></div>
        <div class="bk-dim" style="font-size:.72rem">${SB.niveau ? `Niveau <b style="color:var(--gold)">${SB.niveau}</b> / ${SB.max} · +${SB.statPct} % sur toutes ses stats.` : 'Remporte un doublon de cette mannequin au Grand Casting pour la sublimer (+2 % de stats par niveau).'} ${SB.paliers.map(p => `<span style="${p.ok ? 'color:#9CC9AE' : 'opacity:.55'}">${p.ok ? '✓' : '○'} niv. ${p.n} · ${esc(p.txt)}</span>`).join(' · ')}</div>
        ${TP ? `<div class="bk-dim" style="font-size:.72rem;margin-top:4px">👗 Tenues débloquées : <b style="color:var(--gold)">+${TP.gain} % de gains</b> permanents${Object.keys(TP.stats).length ? ' et ' + Object.keys(TP.stats).map(s => `+${TP.stats[s]} % ${esc(SL(s))}`).join(', ') : ''}, quelle que soit la tenue équipée.</div>` : ''}
        <div class="bk-lbl" style="margin-top:6px">Passifs</div>${ps || '<div class="bk-dim">Aucun passif.</div>'}
        <div class="bk-dim" style="font-size:.68rem">Salaire <b style="color:var(--gold)">${A().salaire(id)} / sem.</b> · Énergie max ${A().energieMax(id)} · plafond de travail ${A().CONFIG.maxHeuresJour} h/jour, ${A().CONFIG.maxHeuresSemaine} h/semaine.</div></div>`, pn: 3 };
  }
  function tenueCards(d) {
    const id = d.inst.instanceId; const info = A().tenuesInfo(id);
    const cards = [{ base: true }].concat(info);
    const CAT = { car: ['💫', 'Caractère'], stat: ['⭐', 'Stat préférée'], tenue: ['👗', 'Tenue'], temps: ['⏳', 'Persévérance'], autre: ['✦', 'Objectif'] };
    const PRF = { metier: 'Spécialiste des métiers', stat: 'Gros bonus de stat', mixte: 'Polyvalente' };
    return cards.map((t, n) => {
      if (t.base) return `<div class="bk-wd" data-zoom="${esc(d.portrait)}" style="--tc:#E3C58F;animation-delay:${n * 50}ms"><div class="pic">${d.portrait ? `<img src="${esc(d.portrait)}" alt="">` : '<div class="ph">👤</div>'}<span class="badge">Toujours</span></div>
        <div class="inf"><div class="hd"><b>Tenue de base</b></div><div class="tg">Sa tenue de tous les jours. Elle n'apporte aucun bonus particulier : les tenues alternatives, longues à débloquer, sont bien plus puissantes.</div></div></div>`;
      const eff = t.eff; const img = t.image || ''; const done = t.prog.filter(q => q.ok).length;
      const bn = `<div class="bn"><u class="g">+${eff.gainPct} % de gain</u>${eff.statBonus ? `<u style="--c:${(CC().STAT_COLOR || {})[eff.statBonus.stat] || '#E3C58F'}">+${eff.statBonus.pct} % ${esc(SL(eff.statBonus.stat))}</u>` : ''}${eff.statBonus2 ? `<u style="--c:${(CC().STAT_COLOR || {})[eff.statBonus2.stat] || '#E3C58F'}">+${eff.statBonus2.pct} % ${esc(SL(eff.statBonus2.stat))}</u>` : ''}</div>`;
      const gauges = t.prog.map(q => { const c = CAT[q.cat] || CAT.autre; const pct = Math.round(100 * q.cur / Math.max(1, q.req));
        return `<div class="gj ${q.ok ? 'ok' : ''}"><div class="gt"><span class="ci">${q.ok ? '✓' : c[0]}</span><span class="tx"><small>${esc(q.sub || c[1])}</small>${esc(q.short || q.label)}</span><span class="nm">${q.cur}/${q.req}</span></div><div class="gb"><i style="width:${pct}%"></i></div></div>`; }).join('');
      const inner = t.debloquee
        ? `<div class="tg">Cibles : ${eff.cibles.map(c => esc(CC().cibleLabel(c))).join(', ')}.<br><b style="color:var(--gold)">Bonus permanent</b> : +1 % ${eff.statBonus ? 'en ' + esc(SL(eff.statBonus.stat)) : ''} et +1 % de gains.<br>À choisir pour la semaine dans le briefing, ou jour par jour dans le planning.</div>`
        : `<div class="gl">${gauges}</div>`;
      return `<div class="bk-wd ${t.debloquee ? '' : 'lock'}" ${t.debloquee && img ? `data-zoom="${esc(img)}"` : ''} style="--tc:${t.def.color || '#E3C58F'};animation-delay:${n * 50}ms">
        <div class="pic">${img ? `<img src="${esc(img)}" alt="">` : (t.debloquee ? `<div class="ph">${esc(t.def.icon || '👗')}</div>` : (d.portrait ? `<img src="${esc(d.portrait)}" alt="">` : '<div class="ph">👗</div>'))}${t.debloquee ? '<span class="badge">✓ Débloquée</span>' : '<span class="lkb">🔒</span>'}</div>
        <div class="inf"><div class="hd"><b>${esc(t.def.icon || '')} ${esc(t.def.name)}</b>${t.debloquee ? '' : `<span class="cnt">${done}/${t.prog.length}</span>`}</div>${bn}${inner}</div></div>`;
    });
  }
  function pTenues(cards, part, total, from) {
    const grid = cards.length ? `<div class="bk-grid">${cards.join('')}</div>` : '<div class="bk-dim" style="margin-top:20px">Pas d\'autre tenue à découvrir sur cette page.</div>';
    return { html: `<div class="bk-lbl">Garde-robe${total > 1 ? ` · ${part}/${total}` : ''}</div>${grid}`, pn: from };
  }
  /** Situation personnelle (couple, enfants) — s'enrichit au fil des évènements de vie privée. */
  function situation(id) { const v = A().vieEtat(id); const c = v.couple === 'couple' ? (v.mariee ? '💍 Mariée' : '💞 En couple') : '🌸 Célibataire'; return c + (v.enfants ? ` · ${v.enfants} enfant${v.enfants > 1 ? 's' : ''}` : '') + (v.enceinte ? ' · 🤰' : ''); }
  const _hasVie = () => !window.CWProg || CWProg.has('vie');
  function pVieL(d) {
    const id = d.inst.instanceId; const L = A().loyaute(id); const AF = A().affection(id); const v = A().vieEtat(id); const lc = L < 25 ? '#EE8A97' : L < 50 ? '#F0B27A' : '#9CC9AE';
    const lt = L < 25 ? 'Prête à partir : une rivale pourrait la débaucher.' : L < 50 ? 'Distante : elle se sent peu attachée à l\'agence.' : L < 80 ? 'Attachée à l\'agence.' : 'Très fidèle : elle ne partira pas.';
    return { html: `<div class="bk-lbl">Vie privée</div><h2 class="bk-title bk-h">Sa vie</h2>${profilHtml(d.def, A().ageDe(id)) || ''}
      <div class="bk-sec"><div class="bk-row"><span class="bk-lbl">Affection · ${esc(AF.nom)}</span><span><b>${L}</b> / 100</span></div><div class="bk-bar"><i style="width:${L}%;background:${lc}"></i></div><div class="bk-dim" style="font-size:.74rem">${lt} ${AF.bonus ? `Bonus : <b style="color:var(--gold)">+${Math.round(AF.bonus * 100)} % de gains</b>.` : ''}${AF.suivant ? ` Prochain palier : ${esc(AF.suivant.nom)} (${AF.suivant.min}).` : ' Palier maximal atteint.'}</div></div>
      <div class="bk-career"><div class="bk-big"><b style="font-size:1.05rem">${situation(id)}</b><span>situation</span></div><div class="bk-big"><b>${d.mq.vieN || 0}</b><span>moments de vie partagés</span></div></div>`, pn: 9 };
  }
  function pVieR(d) {
    const j = (d.mq.journal || []).slice(0, 9);
    const rows = j.map(x => `<div class="bk-row" style="align-items:flex-start;border-bottom:1px solid var(--line);padding:5px 0"><span style="min-width:46px;color:var(--dim);font-size:.72rem">Sem. ${x.sem}</span><span style="flex:1"><b style="${x.bon ? 'color:#9CC9AE' : ''}">${esc(x.titre)}</b><br><span class="bk-dim" style="font-size:.74rem">« ${esc(x.choix)} »</span></span></div>`).join('');
    return { html: `<div class="bk-lbl">Vie privée</div><h2 class="bk-title bk-h">Son journal</h2>${rows ? `<div style="display:flex;flex-direction:column;overflow:auto;scrollbar-width:thin">${rows}</div>` : '<div class="bk-dim">Rien à signaler pour l\'instant. Ses moments marquants s\'afficheront ici.</div>'}`, pn: 10 };
  }
  function pCareerL(d) {
    const id = d.inst.instanceId; const cpt = d.mq.compteurs || { metier: {}, fam: {} }; const fam = A().FAMILLES;
    const nbT = A().tenuesInfo(id); const dbl = nbT.filter(t => t.debloquee).length;
    const tot = Object.values(cpt.metier || {}).reduce((s, v) => s + v, 0);
    const fl = Object.entries(fam).map(([k, f]) => { const v = (cpt.fam || {})[k] || 0; const mx = Math.max(10, ...Object.values(cpt.fam || {}), 1);
      return `<div class="bk-st"><div class="t"><span>${f.icon} ${esc(f.name)}</span><b>${v}</b></div><div class="bk-bar"><i style="width:${Math.round(100 * v / mx)}%"></i></div></div>`; }).join('');
    return { html: `<div class="bk-lbl">Carrière</div><h2 class="bk-title bk-h">Son parcours</h2>
      <div class="bk-career"><div class="bk-big"><b>${d.mq.semainesTravaillees || 0}</b><span>semaines travaillées</span></div><div class="bk-big"><b>${tot}</b><span>missions accomplies</span></div>
        <div class="bk-big"><b>${dbl}/${nbT.length}</b><span>tenues débloquées</span></div><div class="bk-big"><b>${A().heuresSemaine(id)} h</b><span>planifiées cette semaine</span></div></div>
      <div class="bk-sec" style="flex:1"><div class="bk-lbl">Missions par famille</div>${fl}</div>`, pn: 7 };
  }
  function pCareerR(d) {
    const id = d.inst.instanceId; const cpt = (d.mq.compteurs || {}).metier || {}; const f = d.mq.formation || {};
    const list = Object.entries(cpt).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, 9);
    const mx = list.length ? list[0][1] : 1;
    const rows = list.map(([m, v]) => `<div class="bk-st"><div class="t"><span>${esc((A().METIER_BY_ID[m] || {}).name || m)}</span><b>${v}</b></div><div class="bk-bar"><i style="width:${Math.round(100 * v / mx)}%;background:#9CC9AE"></i></div></div>`).join('');
    const fm = Object.entries(f).filter(([, v]) => v).map(([s, v]) => `<span class="bk-chip up">${SI(s)} ${SL(s)} +${v}</span>`).join(' ');
    return { html: `<div class="bk-lbl">Savoir-faire</div><h2 class="bk-title bk-h">Ses métiers</h2>
      <div style="display:flex;flex-direction:column;gap:6px;flex:1;min-height:0;overflow:hidden">${rows || '<div class="bk-dim" style="margin-top:20px">Pas encore de mission à son actif. Envoie-la sur une activité depuis l\'agenda de l\'agence !</div>'}</div>
      <div class="bk-sec"><div class="bk-lbl">Formations suivies</div><div style="display:flex;flex-wrap:wrap;gap:5px">${fm || '<span class="bk-dim">Aucune formation pour l\'instant.</span>'}</div></div>`, pn: 8 };
  }

  function _build(d) {
    const sp = [{ tab: 0, L: pCover(d), R: pIntro(d) }, { tab: 1, L: pRadar(d), R: pStats(d) }];
    const cards = tenueCards(d); const per = 2; const parts = Math.max(1, Math.ceil(cards.length / (per * 2)));
    for (let p = 0; p < parts; p++) { const slice = cards.slice(p * per * 2, (p + 1) * per * 2);
      sp.push({ tab: 2, L: pTenues(slice.filter((_, n) => n % 2 === 0), p + 1, parts, 4 + p * 2), R: pTenues(slice.filter((_, n) => n % 2 === 1), p + 1, parts, 5 + p * 2) }); }
    sp.push({ tab: 3, L: pCareerL(d), R: pCareerR(d) });
    if (_hasVie()) sp.push({ tab: 4, L: pVieL(d), R: pVieR(d) });
    return sp;
  }
  const page = (p, side) => `<div class="bk-pg ${side} ${p.cls || ''}">${p.html}${p.pn ? `<span class="bk-pn">${p.pn}</span>` : ''}</div>`;

  function open(id) {
    const d = _data(id); if (!d) return; _css(); close(true); _id = id; _i = 0; _spreads = _build(d);
    const el = document.createElement('div'); el.id = 'cw-book'; el.addEventListener('click', e => { if (e.target === el) close(); }); document.body.appendChild(el); _render(); _bindKeys(true);
  }
  function close(silent) { document.getElementById('cw-book')?.remove(); _bindKeys(false); _busy = false; }
  const _key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(_i + 1); else if (e.key === 'ArrowLeft') go(_i - 1); };
  function _bindKeys(on) { document.removeEventListener('keydown', _key); if (on) document.addEventListener('keydown', _key); }
  function _render() {
    const el = document.getElementById('cw-book'); if (!el) return; const s = _spreads[_i];
    el.innerHTML = `<div class="bk-wrap"><button class="bk-x" id="bk-x" title="Fermer">✕</button>
      <div class="bk-tabs">${TABS.map((t, n) => _spreads.some(x => x.tab === n) ? `<button class="bk-tab ${s.tab === n ? 'on' : ''}" data-tab="${n}">${t}</button>` : '').join('')}</div>
      <div class="bk-book" id="bk-book">${page(s.L, 'L')}${page(s.R, 'R')}
        <button class="bk-arrow l" id="bk-prev" ${_i === 0 ? 'disabled' : ''}>‹</button><button class="bk-arrow r" id="bk-next" ${_i === _spreads.length - 1 ? 'disabled' : ''}>›</button></div></div>`;
    _bind(el);
  }
  function _bind(el) {
    el.querySelector('#bk-x').onclick = () => close();
    el.querySelector('#bk-prev').onclick = () => go(_i - 1); el.querySelector('#bk-next').onclick = () => go(_i + 1);
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(_spreads.findIndex(s => s.tab === +b.dataset.tab)));
    el.querySelectorAll('[data-zoom]').forEach(n => n.onclick = () => { if (!n.dataset.zoom) return; const z = document.createElement('div'); z.className = 'bk-zoom'; z.innerHTML = `<img src="${esc(n.dataset.zoom)}" alt="">`; z.onclick = ev => { ev.stopPropagation(); z.remove(); }; el.appendChild(z); });
  }
  /** Tourne la page vers la double-page n (feuille qui se retourne). */
  function go(n) {
    const el = document.getElementById('cw-book'); if (!el || _busy || n < 0 || n >= _spreads.length || n === _i) return;
    const old = _spreads[_i], nw = _spreads[n]; const next = n > _i; const book = el.querySelector('#bk-book'); _busy = true;
    const leaf = document.createElement('div'); leaf.className = 'bk-leaf ' + (next ? 'next' : 'prev');
    // dessous : l'ancienne page du côté qui reste, la nouvelle du côté qui se découvre
    const L = next ? old.L : nw.L, R = next ? nw.R : old.R;
    book.querySelectorAll('.bk-pg').forEach(p => p.remove());
    book.insertAdjacentHTML('afterbegin', page(L, 'L') + page(R, 'R'));
    leaf.innerHTML = next ? `<div class="bk-face front">${page(old.R, 'R')}</div><div class="bk-face back">${page(nw.L, 'L')}</div>` : `<div class="bk-face front">${page(old.L, 'L')}</div><div class="bk-face back">${page(nw.R, 'R')}</div>`;
    book.appendChild(leaf);
    el.querySelectorAll('.bk-tab').forEach((b, k) => b.classList.toggle('on', k === nw.tab));
    setTimeout(() => { _i = n; _busy = false; _render(); }, 720);
  }
  return { open, close, openCatalogue };
})();
if (typeof window !== 'undefined') window.CWBook = CWBook;
