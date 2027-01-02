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
  let _equipe = false; let _brief = false; let _evt = false; let _briefApres = false; let _tnQ = []; let _tnCur = null; let _briefTab = 'equipe';
  let _cal = false;         // calendrier des temps forts
  let _rivales = false;     // classement des agences
  let _clients = false;     // fenêtre des clients
  let _locaux = false;      // fenêtre des locaux
  let _flashLoc = null;     // local qui vient d'être amélioré      // panneau de gestion de l'équipe ouvert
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
  &{--gold:#E3C58F;--ink:#F5EFE6;--dim:#B9ADCB;--card:#211736;--card2:#2E2148;--line:#3B2D57;--ok:#9CC9AE;--warn:#E8AE7C;--bad:#EE8A97;
    --f-photo:#7FD0E0;--f-video:#9DB4F0;--f-spectacle:#EE8A97;--f-digital:#E8AE7C;--f-formation:#9CC9AE;--f-repas:#E8AE7C;
    font-family:'Figtree',system-ui,sans-serif;color:var(--ink);padding:0!important;position:relative;
    background:linear-gradient(rgba(21,14,36,.72),rgba(21,14,36,.82)),url(${BG}) center/cover,#150E24}
  &.active{display:flex;flex-direction:column;height:100%;max-height:100%;overflow:hidden}
  & *{box-sizing:border-box}
  & .ag-h{font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700}
  & .ag-bar-top{display:flex;align-items:center;justify-content:space-between;gap:12px;height:50px;padding:0 20px;background:rgba(21,14,36,.88);border-bottom:1px solid rgba(227,197,143,.4);flex:none}
  & .ag-title{font-size:1.4rem}
  & .ag-sub{color:var(--gold);font-size:.85rem;margin-left:12px}
  & .ag-stats{display:flex;align-items:center;gap:18px;font-size:.86rem;color:var(--dim)}
  & .ag-stats b{color:var(--ink)}
  & .ag-coin{display:inline-flex;align-items:center;gap:8px;font-size:1.1rem;font-weight:700;color:var(--ink)}
  & .ag-coin i{width:22px;height:22px;border-radius:50%;background:var(--gold);color:#150E24;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:.75rem}
  & .ag-lvl{border:1px solid var(--gold);color:var(--gold);border-radius:99px;padding:3px 12px;font-size:.8rem;font-weight:600}
  & .ag-main{flex:1;display:flex;gap:12px;padding:10px 16px;min-height:0}
  /* panneaux latéraux pleine hauteur */
  & .ag-fm,& .ag-fj{flex:none;min-height:0;overflow:hidden;border-radius:16px;display:flex;flex-direction:column}
  & .ag-fm{width:296px;border:2px solid var(--gold);background:var(--card);animation:agSlideL .4s both}
  & .ag-fj{overflow-y:auto!important;scrollbar-width:thin}& .ag-fj .ag-send{position:sticky;bottom:0}
  & .ag-fj{width:256px;border:2px solid var(--gold);background:rgba(21,14,36,.95);padding:12px 14px;gap:7px;animation:agSlide .35s both}
  & .ag-fj.empty{border:1px dashed rgba(227,197,143,.45);background:rgba(21,14,36,.7)}
  & .ag-fm .pt{flex:1 1 60px;min-height:60px;position:relative;background:var(--card2);overflow:hidden}
  & .ag-fm .pt img{width:100%;height:100%;object-fit:cover;object-position:center 12%;display:block;animation:agPort .5s both}
  & .ag-fm .pt .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:3rem}
  & .ag-fm .pt .nm{position:absolute;left:0;right:0;bottom:0;padding:18px 12px 4px;background:linear-gradient(transparent,rgba(21,14,36,.95));display:flex;justify-content:space-between;align-items:baseline}
  & .ag-fm .pt .nm b{font-size:1.3rem}& .ag-fm .pt .nm small{font-size:.7rem;color:var(--gold);font-weight:600}
  & .ag-fm .bd{flex:none;background:#150E24;padding:7px 11px 9px;display:flex;flex-direction:column;gap:6px}
  & .ag-kr{display:flex;align-items:center;gap:8px;font-size:.72rem;color:var(--dim)}
  & .ag-kr .k{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--gold);color:var(--gold);border-radius:99px;padding:1px 9px 1px 4px;font-weight:600}
  & .ag-en{display:flex;align-items:center;gap:7px;font-size:.7rem;color:var(--dim)}& .ag-en .ag-bar{flex:1}& .ag-en b{color:var(--ink);font-size:.72rem;white-space:nowrap}& .ag-en>span:first-child{min-width:46px}
  & .ag-st{display:grid;grid-template-columns:1fr 1fr;gap:5px 10px;border-top:1px solid var(--line);padding-top:6px}
  & .ag-st>div{font-size:.7rem;color:var(--dim);display:flex;flex-direction:column;gap:2px}
  & .ag-st>div>span{display:flex;justify-content:space-between;white-space:nowrap;gap:4px}& .ag-st b{color:var(--ink);font-size:.72rem}
  & .ag-st .hl b{color:var(--gold)}& .ag-st .hl{color:var(--ink)}
  & .ag-st i{display:block;height:4px;border-radius:9px;background:var(--line);overflow:hidden}& .ag-st i u{display:block;height:100%;border-radius:9px;animation:agFill .8s cubic-bezier(.2,.8,.2,1) both}
  & .ag-chips{display:flex;flex-wrap:wrap;gap:4px}
  & .ag-chips span{background:var(--line);color:var(--ink);border-radius:6px;padding:1px 7px;font-size:.66rem;font-weight:600}
  & .ag-chips span.hon{background:rgba(227,197,143,.18);color:var(--gold)}
  & .ag-lbl{font-size:.64rem;font-weight:700;color:var(--gold);letter-spacing:.08em;text-transform:uppercase}
  /* centre */
  & .ag-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;min-height:0}
  & .ag-tabs{display:flex;gap:5px;flex:none}
  & .ag-tab{flex:1;min-width:0;height:46px;border-radius:12px;border:1px solid var(--line);background:rgba(33,23,54,.8);color:var(--dim);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;font-weight:600;font-size:.85rem;line-height:1.15;transition:transform .12s,border-color .15s,background .15s}
  & .ag-tab small{font-size:.68rem;color:var(--dim)}& .ag-tab small.full{color:var(--ok)}
  & .ag-tab:hover{transform:translateY(-1px);border-color:var(--dim)}
  & .ag-tab.on{border:2px solid var(--gold);background:var(--card2);color:var(--ink)}& .ag-tab.on small{color:var(--gold)}
  & .ag-tab.long{border-style:dashed;color:var(--gold)}& .ag-tab.long span{font-size:.74rem}
  & .ag-fr{flex:0 1 200px;min-height:130px;border:1px solid var(--line);border-radius:16px;background:rgba(21,14,36,.86);padding:6px 12px 8px;display:flex;flex-direction:column}
  & .ag-fh{position:relative;height:16px;flex:none;margin-left:0}
  & .ag-fh span{position:absolute;top:0;font-size:.68rem;font-weight:600;color:var(--dim)}
  & .ag-fb{position:relative;flex:1;min-height:0;margin-top:3px;background:linear-gradient(to right,rgba(59,45,87,.7) 1px,transparent 1px);background-size:calc(100% / 9) 100%}
  & .ag-fb .pz{position:absolute;top:0;bottom:0;left:22.222%;width:22.222%;border-radius:8px;background:repeating-linear-gradient(135deg,rgba(21,14,36,.6) 0 8px,rgba(59,45,87,.45) 8px 16px);display:flex;align-items:flex-start;justify-content:center;padding-top:3px;font-size:.62rem;letter-spacing:.2em;text-transform:uppercase;color:#8d7fa8;pointer-events:none}
  & .ag-o{position:absolute;z-index:2;border-radius:10px;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--fc,var(--gold));padding:4px 6px 4px 7px;cursor:pointer;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;line-height:1.12;transition:transform .14s,box-shadow .14s;animation:agPop .4s both}
  & .cp .ag-o{flex-direction:row;align-items:center;gap:5px;padding:1px 5px 1px 6px;border-radius:7px;line-height:1}& .cp .ag-o b{font-size:.64rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}& .cp .ag-o .r{flex-wrap:nowrap;gap:5px;flex:none}& .cp .ag-o .r span{display:none}& .cp .ag-o em{font-size:.66rem}& .cp .ag-o b.w{padding-right:0}& .cp .ag-o img,& .cp .ag-o .ph{position:static;width:16px;height:16px;flex:none;border-width:1px}& .cp .ag-o.s b{font-size:.6rem}
  & .ag-o.contrat{border-style:dashed;border-color:rgba(227,197,143,.6)}& .ag-o.lock{background:var(--card2);border-style:solid}
  & .ag-o:hover{transform:translateY(-2px);box-shadow:0 8px 18px rgba(0,0,0,.5);z-index:5}
  & .ag-o b{font-family:'Red Hat Display','Figtree',sans-serif;font-size:.76rem;line-height:1.08;color:var(--ink);white-space:normal;overflow-wrap:anywhere;hyphens:auto}
  & .ag-o.s b{font-size:.68rem}
  & .ag-o span{font-size:.62rem;color:var(--dim)}
  & .ag-o em{font-style:normal;font-weight:700;font-size:.8rem;color:var(--gold);font-family:'Red Hat Display','Figtree',sans-serif}
  & .ag-o.done{background:var(--card2);border-color:var(--fc)}
  & .ag-o.sel{border:2px solid var(--gold);border-left:4px solid var(--fc,var(--gold));background:var(--card2);box-shadow:0 0 0 1px var(--gold);animation:agPulse 1.8s infinite;z-index:6}
  & .ag-o .r{display:flex;justify-content:space-between;align-items:baseline;gap:4px;flex-wrap:wrap}
  & .ag-o b.w{padding-right:26px}& .ag-o.s b.w{padding-right:0}
  & .ag-o img,& .ag-o .ph{position:absolute;right:4px;top:4px;width:22px;height:22px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid var(--gold);background:var(--card);font-size:.6rem;display:flex;align-items:center;justify-content:center}
  & .ag-o.s img,& .ag-o.s .ph{width:18px;height:18px;top:auto;bottom:4px}& .ag-o.s .r span{display:none}
  & .ag-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#7d6f98;font-size:.82rem;text-align:center;padding:0 40px}
  & .ag-longs{flex:0 1 200px;min-height:130px;border:1px dashed rgba(227,197,143,.4);border-radius:16px;background:rgba(21,14,36,.86);padding:10px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-content:start}
  & .ag-longs .ag-o{position:relative;height:88px}
  & .ag-rg{flex:1;min-height:0;display:flex;flex-direction:column;gap:5px}
  & .ag-cards{flex:1;min-height:0;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,124px);gap:7px;align-content:start}
  & .ag-mc{min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;border-radius:13px;border:1px solid var(--line);background:var(--card);overflow:hidden;padding-bottom:5px;cursor:pointer;text-align:center;font-size:.68rem;color:var(--dim);transition:transform .12s,border-color .15s;animation:agIn .35s both}
  & .ag-mc:hover{transform:translateY(-2px)}
  & .ag-mc.on{border:2px solid var(--gold);background:var(--card2)}
  & .ag-mc.dis .pp,& .ag-mc.dis b.g{opacity:.45}
  & .ag-mc .pp{flex:0 1 auto;aspect-ratio:1/1;min-height:40px;width:100%;overflow:hidden;background:var(--card2);position:relative}
  
  & .ag-mc .pp .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:1.6rem}
  & .ag-mc .n{font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700;font-size:.82rem;color:var(--ink);max-width:100%;padding:0 3px;overflow-wrap:anywhere;line-height:1.1}
  & .ag-mc b.g{font-family:'Red Hat Display','Figtree',sans-serif;font-size:1rem;color:var(--gold);line-height:1.1}
  & .ag-mc .ag-bar{width:80%;height:5px;margin:2px 0}
  & .ag-ok{color:var(--ok)!important}& .ag-warn{color:var(--warn)!important}& .ag-bad{color:var(--bad)!important}
  & .ag-bar{height:7px;border-radius:9px;background:var(--line);overflow:hidden}
  & .ag-bar>i{display:block;height:100%;background:var(--gold);animation:agFill .8s cubic-bezier(.2,.8,.2,1) both}
  /* fiche métier */
  & .ag-fj h3{margin:0;font-size:1.2rem;line-height:1.12}
  & .ag-fj .sec{border-top:1px solid var(--line);padding-top:6px;display:flex;flex-direction:column;gap:3px;font-size:.76rem;color:var(--dim)}
  & .ag-fj .ln{display:flex;justify-content:space-between;align-items:baseline;gap:6px}& .ag-fj .ln b{color:var(--ink)}
  & .ag-fj .big{font-size:1.5rem;color:var(--gold);line-height:1}
  & .ag-fj .tg{font-size:.74rem;line-height:1.25}
  & .ag-fj .ag-send{margin-top:auto}
  & .ag-fam{display:inline-flex;align-items:center;border:1px solid var(--fc);color:var(--fc);border-radius:99px;padding:1px 10px;font-size:.7rem;font-weight:600}
  & .ag-send{width:100%;border:0;border-radius:12px;padding:11px;font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700;font-size:1rem;cursor:pointer;background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;transition:transform .12s,filter .15s;flex:none}
  & .ag-send:hover{filter:brightness(1.08)}& .ag-send:active{transform:scale(.97)}
  & .ag-send.sec{background:transparent;border:1px solid var(--bad);color:var(--bad)}
  & .ag-send.ghost{background:transparent;border:1px solid #574575;color:var(--dim);font-size:.85rem;padding:8px;font-family:inherit;font-weight:600}
  & .ag-send:disabled{opacity:.4;cursor:not-allowed}
  & .ag-hint{color:var(--dim);font-size:.8rem;line-height:1.4}
  & .ag-tn{display:flex;flex-wrap:wrap;gap:4px}
  & .ag-tn button{border:1px solid var(--line);background:transparent;color:var(--dim);border-radius:8px;padding:2px 7px;font-size:.68rem;cursor:pointer;font-family:inherit;transition:transform .12s,border-color .15s}
  & .ag-tn button:hover{border-color:var(--dim);transform:translateY(-1px)}
  & .ag-tn button.on{border-color:var(--gold);color:var(--gold);background:rgba(227,197,143,.1)}
  & .ag-tn button.lock{opacity:.5;cursor:help}
  & .ag-tn span{border:1px solid var(--line);border-radius:8px;padding:2px 7px;font-size:.68rem;color:var(--dim)}& .ag-tn span.lock{opacity:.5}
  /* récap */
  & .ag-rc{flex:1;min-height:0;border:1px solid var(--line);border-radius:16px;background:rgba(21,14,36,.86);padding:8px 12px 10px;display:flex;flex-direction:column;gap:6px}
  & .ag-rt{display:flex;gap:5px;flex:none}
  & .ag-rt .ag-tab{height:30px;border-radius:99px;flex-direction:row;gap:6px}
  & .ag-rl{flex:1;min-height:0;display:flex;flex-direction:column}
  & .ag-rh{position:relative;height:16px;flex:none;margin-left:104px}
  & .ag-rh span{position:absolute;top:0;font-size:.68rem;font-weight:600;color:var(--dim)}
  & .ag-rw{flex:1;min-height:0;display:flex;flex-direction:column;position:relative}
  & .ag-rr{flex:1 1 0;min-height:0;max-height:78px;display:flex;align-items:center;border-bottom:1px solid rgba(59,45,87,.5);cursor:pointer;border-radius:8px;transition:background .15s}
  & .ag-rr:hover{background:rgba(59,45,87,.3)}& .ag-rr.on{background:rgba(227,197,143,.07)}
  & .ag-rp{width:104px;flex:none;display:flex;align-items:center;gap:7px;min-width:0}
  & .ag-rp img,& .ag-rp .ph{width:40px;height:40px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid #574575;flex:none;display:flex;align-items:center;justify-content:center;background:var(--card2)}
  & .ag-rr.on .ag-rp img{border-color:var(--gold)}
  & .ag-rp div{min-width:0;font-size:.66rem;color:var(--gold);display:flex;flex-direction:column;gap:2px}& .ag-rp b{color:var(--ink);font-size:.82rem;font-family:'Red Hat Display','Figtree',sans-serif;overflow-wrap:anywhere;line-height:1.05}
  & .ag-rp .ag-bar{height:5px;width:52px}
  & .ag-rt2{position:relative;flex:1;height:100%;background:linear-gradient(to right,rgba(59,45,87,.45) 1px,transparent 1px);background-size:calc(100% / 9) 100%}
  & .ag-rt2 .pz{position:absolute;top:0;bottom:0;left:22.222%;width:22.222%;background:rgba(59,45,87,.28)}
  & .ag-rt2 .ag-o{top:8%;bottom:8%;cursor:pointer;padding:3px 5px 3px 6px;justify-content:center;gap:1px}
  & .ag-rt2 .ag-o img,& .ag-rt2 .ph{display:none}
  & .ag-repos{position:absolute;left:22.222%;right:11%;top:18%;bottom:18%;border:1px dashed var(--ok);border-radius:8px;background:rgba(156,201,174,.08);display:flex;align-items:center;justify-content:center;font-size:.74rem;font-weight:600;color:var(--ok)}
  & .ag-fj .al{font-size:.76rem;line-height:1.25}
  /* barre basse */
  & .ag-foot{height:54px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:0 20px;background:rgba(21,14,36,.92);border-top:1px solid rgba(227,197,143,.4)}
  & .ag-sum{font-size:.85rem;color:var(--dim)}& .ag-sum b{color:var(--gold);font-size:1.05rem}
  & .ag-acts{display:flex;align-items:center;gap:8px}& .ag-acts .ag-btn:not(.go){padding:7px 11px;font-size:.8rem;white-space:nowrap}& .ag-acts .ag-btn.go{white-space:nowrap;padding:10px 20px;font-size:1rem}
  & .ag-btn{border:1px solid #574575;background:transparent;color:var(--dim);border-radius:11px;padding:8px 16px;font-weight:600;font-size:.86rem;cursor:pointer;font-family:inherit;transition:transform .12s,border-color .15s,color .15s}
  & .ag-btn:hover{color:var(--ink);border-color:var(--dim)}& .ag-btn:active{transform:scale(.96)}
  & .ag-btn.gold{border-color:var(--gold);color:var(--gold)}
  & #ag-casting{position:relative;overflow:hidden;color:#150E24!important;background:linear-gradient(135deg,#F7E3B0,#D4AC66)!important;border-color:#F7E3B0!important;font-weight:800;animation:agGlow 1.5s ease-in-out infinite}
  & #ag-casting::after{content:'';position:absolute;top:0;bottom:0;width:38%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.85),transparent);animation:agShine 2.2s infinite}
  @keyframes agGlow{0%,100%{box-shadow:0 0 0 0 rgba(240,217,164,.7),0 0 14px rgba(240,217,164,.55)}50%{box-shadow:0 0 0 10px rgba(240,217,164,0),0 0 34px rgba(240,217,164,1)}}
  & .ag-btn.go{position:relative;overflow:hidden;background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;border:0;font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700;font-size:1.05rem;padding:10px 26px;border-radius:13px;box-shadow:0 0 22px rgba(227,197,143,.28)}
  & .ag-btn.go::after{content:'';position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:agShine 3.2s infinite}
  /* fenêtres */
  & .ag-modal{position:fixed;inset:0;background:rgba(10,6,20,.86);z-index:9000;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:24px;animation:agIn .25s both}
  & .ag-box{background:#1B1230;border:1px solid rgba(227,197,143,.5);border-radius:18px;padding:20px;max-width:720px;width:100%;animation:agPop .3s both}
  & .ag-top{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
  & .ag-pill{display:inline-block;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:.82rem}
  & table{width:100%;border-collapse:collapse;font-size:.82rem} & td,& th{padding:5px 8px;text-align:left;border-bottom:1px solid var(--line)}
  @media (max-height:700px){& .ag-fj{padding:7px 11px;gap:3px}& .ag-fj .big{font-size:1.15rem}& .ag-fj h3{font-size:1rem}& .ag-fj .sec{padding-top:3px;gap:1px}& .ag-send{padding:7px}& .ag-fj .ag-hint{font-size:.7rem;line-height:1.25}}
  /* équipe & bilan */
  & .ag-modal{align-items:center;padding:16px;backdrop-filter:blur(3px)}
  & .ag-box.eq,& .ag-box.bl{max-width:1040px;width:100%;max-height:calc(100vh - 32px);display:flex;flex-direction:column;gap:9px;padding:16px 20px;overflow:hidden;background:linear-gradient(135deg,#251A3D,#1B1230)}
  & .ag-box h3{margin:0;font-size:1.5rem;line-height:1.1}
  & .eh{display:flex;align-items:center;justify-content:space-between;gap:14px;flex:none}
  & .es{display:flex;align-items:center;gap:6px;margin-left:auto}
  & .ag-chipb{border:1px solid var(--line);background:rgba(33,23,54,.8);color:var(--dim);border-radius:99px;padding:4px 13px;font:600 .78rem 'Figtree',sans-serif;cursor:pointer}& .ag-chipb.on{border-color:var(--gold);color:var(--gold)}
  & .ag-xb{width:32px;height:32px;border-radius:50%;border:1px solid var(--line);background:transparent;color:var(--dim);cursor:pointer;font-size:1rem}& .ag-xb:hover{color:#fff;border-color:var(--gold)}
  & .ag-box.ev{max-width:560px;text-align:center;display:flex;flex-direction:column;gap:8px;align-items:center;padding:26px 30px;background:linear-gradient(160deg,#2C1F4A,#1B1230);border:2px solid var(--gold);box-shadow:0 0 60px rgba(227,197,143,.25);position:relative;overflow:hidden}
  & .ev-ic{font-size:4rem;filter:drop-shadow(0 0 22px rgba(227,197,143,.8));animation:agPop .5s both}& .ev-nm{margin:0;font-size:2.1rem}& .ev-when{font-size:.95rem;color:var(--ink)}& .ev-when b{color:var(--gold)}& .ev-ds{font-size:1.02rem;color:var(--ink);max-width:420px}& .ev-mt{font-size:.8rem;color:var(--dim)}& .ev-mt b{color:var(--ink)}
  & .ev-sp{position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.10) 50%,transparent 65%);transform:translateX(-100%);animation:agShine 2.6s .3s both;pointer-events:none}
  & .tu{z-index:9600;align-items:center;justify-content:center;padding:0;background:transparent;overflow:hidden}& .tu-bg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(60,38,96,.96),rgba(8,4,18,.98) 70%)}
  & .tu-rays{position:absolute;left:50%;top:48%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--tc) 22%,transparent) 0deg 5deg,transparent 5deg 18deg);-webkit-mask-image:radial-gradient(circle,#000 0,transparent 42%);mask-image:radial-gradient(circle,#000 0,transparent 42%);pointer-events:none}
  & .tu-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden}& .tu-sp{position:absolute;left:0;top:0;width:6px;height:6px;border-radius:50%;box-shadow:0 0 10px currentColor;opacity:0}& .tu-ring{position:absolute;left:0;top:0;width:90px;height:90px;border-radius:50%;border:3px solid var(--tc);box-shadow:0 0 30px var(--tc);opacity:0}
  & .tu-box{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:18px;max-width:min(920px,94vw);max-height:96vh}& .tu-lbl{font:800 .8rem 'Figtree',sans-serif;letter-spacing:.38em;color:var(--tc);text-shadow:0 0 18px var(--tc)}
  & .tu-main{display:flex;gap:34px;align-items:center}& .tu-frame{position:relative;width:min(300px,34vw);aspect-ratio:3/4;border-radius:20px;border:2px solid var(--tc);overflow:hidden;background:linear-gradient(160deg,#2C1F4A,#150E24);box-shadow:0 0 40px color-mix(in srgb,var(--tc) 55%,transparent)}
  & .tu-frame img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;display:block}& .tu-ic{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:7rem;filter:drop-shadow(0 0 24px var(--tc))}
  & .tu-sweep{position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.35) 50%,transparent 65%);pointer-events:none}
  & .tu-txt{display:flex;flex-direction:column;gap:9px;align-items:flex-start;max-width:400px;text-align:left}& .tu-for{font:700 .95rem 'Figtree',sans-serif;color:var(--dim);letter-spacing:.14em;text-transform:uppercase}& .tu-nm{margin:0;font-size:2.3rem;line-height:1.05;color:var(--ink);text-shadow:0 0 28px color-mix(in srgb,var(--tc) 70%,transparent)}
  & .tu-ln{height:2px;width:100%;background:linear-gradient(90deg,var(--tc),transparent)}& .tu-fxs{display:flex;flex-direction:column;gap:7px;width:100%}& .tu-l{display:flex;gap:9px;align-items:baseline;flex-wrap:wrap;font-size:.95rem;color:var(--ink)}& .tu-l .k{font-size:.74rem;letter-spacing:.08em;color:var(--tc);font-weight:800;text-transform:uppercase;min-width:92px}& .tu-l b{color:var(--gold);font-size:1.15rem}& .tu-l span:not(.k){color:var(--dim);font-size:.84rem}
  & .tu-sub{font-size:.8rem;color:var(--dim);margin:-3px 0 2px 0}& .tu-note{font-size:.8rem;color:var(--warn,#F0B27A);border:1px solid rgba(240,178,122,.4);background:rgba(240,178,122,.08);border-radius:10px;padding:7px 10px}& .tu-how{font-size:.72rem;color:var(--dim)}& .tu-go{margin-top:6px}
  @media (max-width:760px){& .tu-main{flex-direction:column;gap:14px}& .tu-frame{width:min(200px,50vw)}& .tu-nm{font-size:1.6rem}& .tu-txt{align-items:center;text-align:center}}
  & .ag-lock{font-size:.78rem;padding:7px 11px;border-radius:10px;border:1px solid rgba(227,197,143,.45);background:rgba(227,197,143,.08);color:var(--gold)}& .ag-lock.open{border-color:rgba(240,178,122,.4);background:rgba(240,178,122,.07);color:#F0B27A}
  & .bf-st{display:grid;grid-template-columns:repeat(2,1fr);gap:2px 10px;margin:5px 0 4px;font-size:.62rem;color:var(--dim)}& .bf-st span{display:flex;align-items:center;gap:3px;white-space:nowrap}& .bf-st span i{width:5px;height:5px;border-radius:50%;background:var(--c);flex:none}& .bf-st b{color:var(--ink);margin-left:auto;font-size:.68rem}
  & .bf-v{display:flex;align-items:center;gap:5px;margin:2px 0;font-size:.62rem}& .bf-v .ag-bar{flex:1;height:5px}& .bf-v b{min-width:38px;text-align:right;font-size:.64rem}
  & .bf-tabs{display:flex;gap:6px;flex:none}& .bf-trs{display:block!important}& .bf-tr{display:flex;gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid var(--line)}& .bf-tn1{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}& .bf-tn1 .ag-tn{display:flex;flex-wrap:wrap;gap:5px}
  & .bf-top{display:flex;gap:14px;align-items:stretch;flex-wrap:wrap}& .bf-evt{flex:1 1 380px;display:flex;gap:14px;align-items:center;border:1px solid var(--gold);border-radius:14px;padding:10px 14px;background:linear-gradient(120deg,rgba(227,197,143,.16),rgba(157,123,255,.10))}& .bf-evt.calm{border-color:var(--line);background:var(--card)}
  & .bf-im{width:150px;aspect-ratio:4/3;object-fit:cover;border-radius:10px;border:1px solid rgba(227,197,143,.5);flex:none;box-shadow:0 4px 14px rgba(0,0,0,.4)}
  & .ag-btn.rip{padding:5px 9px;font-size:.72rem;white-space:nowrap}& .ag-btn.rip[disabled]{opacity:.5}& .rops{display:flex;flex-wrap:wrap;gap:4px;font-size:.66rem;color:#EE8A97;width:100%;padding-left:46px}& .rnews{display:flex;gap:8px;align-items:flex-start;margin:5px 0;padding:6px 8px;border-radius:8px;border:1px solid rgba(238,138,151,.35);font-size:.74rem}& .rnews.bon{border-color:rgba(156,201,174,.45)}& .rnews small{opacity:.65;display:block}& .bf-evt.monde.pos{border-color:#9CC9AE;background:linear-gradient(120deg,rgba(156,201,174,.14),rgba(33,23,54,.9))}& .bf-evt.monde.neg{border-color:#EE8A97;background:linear-gradient(120deg,rgba(238,138,151,.14),rgba(33,23,54,.9))}& .ag-sai.monde.pos{border-color:#9CC9AE;color:#9CC9AE}& .ag-sai.monde.neg{border-color:#EE8A97;color:#EE8A97}& .bf-evt .ic{font-size:2.4rem;filter:drop-shadow(0 0 12px rgba(227,197,143,.6))}& .bf-evt h4{margin:2px 0;font-size:1.25rem}& .bf-evt .ds{font-size:.8rem;color:var(--ink)}
  & .bf-tags{flex:1 1 260px;border:1px solid var(--line);border-radius:14px;padding:10px 14px;background:var(--card);display:flex;flex-direction:column;gap:6px;justify-content:center}
  & .bf-m{display:flex;flex-wrap:wrap;gap:3px;min-height:18px}& .bf-m span{font-size:.58rem;padding:1px 6px;border-radius:99px;border:1px solid var(--line);color:var(--dim)}& .bf-m .hon{border-color:var(--gold);color:var(--gold);background:rgba(227,197,143,.12)}
  & .bf-fit{height:4px;border-radius:9px;background:var(--line);overflow:hidden;margin-top:2px}& .bf-fit i{display:block;height:100%;background:linear-gradient(90deg,#9D7BFF,#E3C58F)}
  & .bf-star{position:absolute;right:4px;top:4px;font-size:.9rem;filter:drop-shadow(0 0 6px rgba(227,197,143,.9))}
  & .egrid{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:9px;padding:2px 4px 6px 2px;align-content:start}
  & .ag-eq{cursor:pointer;border-radius:13px;border:1px solid var(--line);background:var(--card);padding:5px;display:flex;flex-direction:column;gap:2px;animation:agPop .35s both;transition:transform .12s,border-color .15s}
  & .ag-eq:hover{transform:translateY(-2px);border-color:var(--dim)}& .ag-eq.on{border:2px solid var(--gold);padding:4px;background:var(--card2)}
  & .sqw{position:relative;aspect-ratio:1/1;border-radius:9px;overflow:hidden;background:var(--card2)}
  & .sqw .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:2rem}
  & .sqw .rr{position:absolute;left:5px;top:3px;font-size:.62rem;text-shadow:0 1px 3px #000}
  & .sqw .kk{position:absolute;right:4px;top:4px;filter:drop-shadow(0 1px 3px #000)}
  & .sqw .tk{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(transparent,rgba(21,14,36,.95));font-size:.66rem;font-weight:700;color:var(--ok);padding:10px 6px 3px;text-align:center}
  & .sqw .bk{position:absolute;right:4px;bottom:4px;width:24px;height:24px;border-radius:50%;border:1px solid var(--gold);background:rgba(21,14,36,.85);cursor:pointer;font-size:.7rem;padding:0;opacity:0;transition:opacity .15s}& .ag-eq:hover .bk,& .ag-bm:hover .bk{opacity:1}
  & .ag-eq .nm,& .ag-bm .nm{font:700 .84rem 'Red Hat Display','Figtree',sans-serif;color:var(--ink);overflow-wrap:anywhere;line-height:1.1}& .ag-eq .sb,& .ag-bm .sb{font-size:.64rem;color:var(--dim);line-height:1.2}
  & .ef{flex:none;display:flex;align-items:center;gap:14px;border-top:1px solid var(--line);padding-top:8px}
  & .slots{display:flex;gap:6px}& .sl{width:42px;height:42px;border-radius:50%;border:1px dashed #574575;display:flex;align-items:center;justify-content:center;color:#574575;overflow:hidden;position:relative}& .sl.full{border:2px solid var(--gold);cursor:pointer}& .sl .sqw{position:absolute;inset:0;border-radius:0}
  & .ef .ag-btn{margin-left:auto}
  & .bh{display:flex;justify-content:space-between;align-items:flex-end;flex:none}
  & .net{text-align:right;display:flex;flex-direction:column}& .net b{font-size:2.4rem;line-height:1;color:var(--gold)}
  & .bpills{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px;flex:none}
  & .ag-pill2{background:rgba(33,23,54,.85);border:1px solid var(--line);border-radius:12px;padding:6px 12px;display:flex;flex-direction:column;animation:agIn .4s both}& .ag-pill2 span{font-size:.68rem;color:var(--dim)}& .ag-pill2 b{font-size:1.05rem}
  & .bbody{flex:1;min-height:0;display:grid;grid-template-columns:300px 1fr;gap:14px}
  & .bl-l,& .bl-r{min-height:0;display:flex;flex-direction:column;gap:6px;overflow:hidden}& .bl-l{overflow-y:auto;padding-right:4px}
  & .rbar{display:flex;height:22px;border-radius:99px;overflow:hidden;gap:2px}& .rbar i{display:flex;align-items:center;justify-content:center;font:700 .72rem 'Figtree',sans-serif;color:#150E24;font-style:normal;animation:agFill .9s both}
  & .rleg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.72rem;color:var(--dim)}& .rleg u{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px}& .rleg b{color:var(--ink)}
  & .ag-un{display:flex;align-items:center;gap:10px;border:1px solid var(--gold);border-radius:12px;padding:7px 10px;background:linear-gradient(90deg,rgba(227,197,143,.2),rgba(227,197,143,.04));animation:agPulse 1.8s 3}& .ag-un .ic{font-size:1.6rem}
  & .ag-sc{display:flex;justify-content:space-between;font-size:.76rem;border-left:3px solid var(--warn);padding:2px 8px;background:rgba(33,23,54,.7);border-radius:6px}& .ag-sc.majeur{border-color:var(--bad)}& .ag-sc.chance{border-color:var(--ok)}& .ag-sc span{color:var(--dim)}& .ag-sc small{display:block;font-size:.66rem;color:var(--dim);line-height:1.25}
  & .ag-cast{display:flex;align-items:center;gap:10px;border:1px solid var(--gold);border-radius:12px;padding:8px 10px;background:rgba(227,197,143,.08);font-size:1.4rem;margin-top:auto}& .ag-cast div{flex:1;font-size:.82rem}& .ag-cast .ag-btn{padding:6px 12px}
  & .bgrid{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:9px;align-content:start;padding:2px}
  & .ag-bm{border:1px solid var(--line);border-radius:13px;background:var(--card);padding:5px;display:flex;flex-direction:column;gap:2px;cursor:pointer;animation:agPop .45s both}& .ag-bm .gg{font:700 1.15rem 'Red Hat Display','Figtree',sans-serif;color:var(--gold)}
  & .bf{flex:none;display:flex;justify-content:flex-end}
  @media (max-height:640px){& .net b{font-size:1.8rem}& .ag-box.eq,& .ag-box.bl{padding:10px 16px;gap:6px}& .ag-box h3{font-size:1.25rem}}
  @media (max-width:820px){& .bbody{grid-template-columns:1fr}}
  & .lgrid{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(2,1fr);gap:12px;align-content:start;padding:2px}
  & .ag-loc{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:12px 14px;display:flex;flex-direction:column;gap:7px;animation:agPop .4s both}
  & .ag-loc.buy{border-color:var(--gold);animation:agPop .4s both,agPulse 1s 2}
  & .ag-loc .lh{display:flex;align-items:center;gap:12px}& .ag-loc .lic{font-size:2rem;width:50px;height:50px;border-radius:12px;background:var(--card2);display:flex;align-items:center;justify-content:center}
  & .ag-loc .nm{font:700 1rem 'Red Hat Display','Figtree',sans-serif}
  & .pips{display:flex;gap:5px;margin-top:4px}& .pips i{width:26px;height:6px;border-radius:9px;background:#3B2D57}& .pips i.on{background:linear-gradient(90deg,#F0D9A4,#D4AC66);box-shadow:0 0 8px rgba(227,197,143,.6)}
  & .lcur{font-size:.84rem;color:var(--ink);min-height:2.3em}& .lnx{font-size:.78rem;color:var(--dim)}& .lnx span{color:var(--gold)}& .lmax{color:var(--gold);font-weight:700;font-size:.85rem}
  @media (max-width:820px){& .lgrid{grid-template-columns:1fr}}
  & .cgrid{grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
  & .ag-cli{border:1px solid var(--line);border-radius:13px;background:var(--card);padding:9px 12px;display:flex;flex-direction:column;gap:5px;animation:agPop .35s both}& .ag-cli.lk{opacity:.5}& .ag-cli.bd{border-color:var(--bad)}
  & .ag-cli .lic{font-size:1.5rem;width:40px;height:40px;border-radius:10px;background:var(--card2);display:flex;align-items:center;justify-content:center;flex:none}& .ag-cli .lh{display:flex;align-items:center;gap:10px}
  & .fb{height:6px;border-radius:9px;background:#3B2D57;overflow:hidden}& .fb i{display:block;height:100%;background:linear-gradient(90deg,#F0D9A4,#D4AC66);animation:agFill .8s both}
  & .cg{font-size:.72rem;color:var(--dim);display:flex;flex-wrap:wrap;gap:3px 10px}
  & .cc{display:flex;flex-direction:column;gap:2px;border-top:1px solid var(--line);padding-top:5px;font-size:.7rem;color:var(--dim)}& .cc b{color:var(--text)}& .cc .ok{color:var(--ok)}& .cc .no{color:var(--bad)}
  & .ag-cl{font-size:.68rem;font-weight:700;color:var(--gold);border:1px solid #6A5632;border-radius:99px;padding:0 7px}& .ag-cl.vip{background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;border-color:transparent}
  & .ag-stolen{display:block;line-height:1.3;border:1px solid var(--bad);border-radius:10px;background:rgba(238,138,151,.1);padding:5px 8px;font-size:.76rem}& .ag-stolen .ag-btn{padding:4px 10px;font-size:.74rem;margin-left:auto}
  & .ag-o.stolen{opacity:.6;background-image:repeating-linear-gradient(45deg,transparent 0 6px,rgba(238,138,151,.12) 6px 12px)!important}
  & .ag-rk{display:flex;flex-wrap:wrap;align-items:center;gap:10px;border:1px solid var(--line);border-radius:12px;background:var(--card);padding:6px 10px;animation:agSlideL .4s both}& .ag-rk.me{border-color:var(--gold);background:linear-gradient(90deg,rgba(227,197,143,.16),var(--card))}
  & .ag-rk .rg{font:700 1.2rem 'Red Hat Display','Figtree',sans-serif;color:var(--gold);width:24px;text-align:center}& .ag-rk .lic{font-size:1.4rem;width:38px;height:38px;border-radius:10px;background:var(--card2);display:flex;align-items:center;justify-content:center;flex:none}
  & .ag-rk .rb{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}& .ag-rk .rt{display:flex;justify-content:space-between;gap:10px;font-size:.86rem}& .ag-rk .rt span{font-size:.7rem;color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}& .ag-rk .rn{font:700 1rem 'Red Hat Display','Figtree',sans-serif;min-width:54px;text-align:right}
  & .ag-ent{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:5px;max-height:56px;overflow-y:auto}& .ag-ent .en{font-size:.7rem;font-weight:600;border-radius:99px;padding:2px 10px;border:1px solid var(--line);background:var(--card)}& .ag-ent .en.synergie{border-color:#4C7A62;color:var(--ok)}& .ag-ent .en.tension{border-color:#8E4A57;color:var(--bad)}
  & .ag-duo{display:inline-block;font-size:.7rem;margin-right:3px}
  & .ag-sai{border:1px solid #6A5632;background:rgba(227,197,143,.08);color:var(--dim);border-radius:99px;padding:3px 12px;font:600 .78rem 'Figtree',sans-serif;cursor:pointer;white-space:nowrap}& .ag-sai.on{color:#150E24;background:linear-gradient(135deg,#F0D9A4,#D4AC66);border-color:transparent}& .ag-sai small{font-weight:600;opacity:.75;margin-left:4px}
  & .ag-cli.cur{border-color:var(--gold);box-shadow:0 0 14px rgba(227,197,143,.3)}
  @keyframes agIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @keyframes agSlide{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
  @keyframes agSlideL{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}
  @keyframes agPop{0%{opacity:0;transform:scale(.92)}60%{transform:scale(1.03)}100%{opacity:1;transform:scale(1)}}
  @keyframes agShine{0%{transform:translateX(-120%) skewX(-20deg)}60%,100%{transform:translateX(320%) skewX(-20deg)}}
  @keyframes agPulse{0%,100%{box-shadow:0 0 0 1px var(--gold),0 0 0 0 rgba(227,197,143,.5)}50%{box-shadow:0 0 0 1px var(--gold),0 0 0 8px rgba(227,197,143,0)}}
  @keyframes agPort{from{opacity:0;transform:scale(1.06)}to{opacity:1;transform:scale(1)}}
  @keyframes agFill{from{width:0}}
  @media (prefers-reduced-motion:reduce){& *{animation:none!important;transition:none!important}}
  `.replace(/&/g, '#screen-agence');
  function _css() { if (!document.getElementById('ag-font')) { const l = document.createElement('link'); l.id = 'ag-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700&family=Red+Hat+Display:wght@700&display=swap'; document.head.appendChild(l); }
    if (!document.getElementById('ag-css')) { const s = document.createElement('style'); s.id = 'ag-css'; s.textContent = CSS; document.head.appendChild(s); } }
  function _toast(msg) { try { /* toast du jeu non exporté : message local */ const t = document.createElement('div');
      t.textContent = msg; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#2a1a4a;border:1px solid var(--accent);color:#fff;padding:10px 16px;border-radius:12px;z-index:9999;font-size:.85rem';
      document.body.appendChild(t); setTimeout(() => t.remove(), 2200); } catch (_) {} }
  const ERR_OLD = { indisponible: 'Mannequin indisponible cette semaine.', prise: 'Cette offre est déjà prise.', creneau: 'Déjà occupée sur ce créneau.', stat: 'Stat insuffisante pour cette offre.', limite_jour: 'Limite de métiers par jour atteinte (Endurance).', inactive: 'Mannequin non active.', offre: 'Offre introuvable.' };

  const ERR = { indisponible: 'Mannequin indisponible cette semaine.', prise: 'Activité déjà prise.', creneau: 'Déjà occupée sur ces heures.', stat: 'Stat insuffisante pour cette activité.', limite_jour: 'Maximum 6 h de travail par jour.', limite_semaine: 'Maximum 30 h de travail par semaine.', inactive: 'Mannequin non active.', offre: 'Activité introuvable.', volee: 'Prise par une agence rivale.', contrat: 'Contrat en cours : elle est engagée jusqu\'à son terme.', deja_contrat: 'Déjà engagée sur un contrat de plusieurs semaines.', limite_contrats: 'Trop de contrats en cours pour la taille de ton équipe.' };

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
  // noms courts pour les cartes de l'agenda (le nom complet est dans le panneau et l'infobulle)
  const COURT = { defile: 'Défilé', shooting: 'Shooting', pinup: 'Pin-up', maillot: 'Maillot', boudoir: 'Boudoir', clip: 'Clip', parfum: 'Parfum', court: 'Romance', suspense: 'Suspense', burlesque: 'Burlesque', cabaret: 'Cabaret', vip: 'Soirée VIP', live: 'Live', interview: 'Interview', egerie: 'Égérie', repas: 'Déjeuner', fitness: 'Fitness', defi: 'Défi live', marathon: 'Marathon', cascade: 'Action' };
  const tagName = id => ((CWGameState.get().tags || []).find(t => t.id === id) || {}).name || id;
  const tenueImg = (id, o) => { const t = o && A().tenuePortee(id, o); return t && t.image ? t.image : null; };


  // ─── RENDU ─────────────────────────────────────────────────────────────────
  const _jourDepart = () => { try { return A().ensure().offres.some(o => o.long) ? 6 : 0; } catch (e) { return 0; } };
  let _jour = 0;            // onglet de jour : 0..5, 6 = « plusieurs jours »
  let _recap = false;       // étape « récap par mannequin » avant validation
  const SHORTERR = { creneau: 'Occupée', indisponible: 'Indisponible', stat: 'Stat trop basse', limite_jour: 'Max 6 h/jour', limite_semaine: 'Max 30 h/sem.', inactive: 'Inactive', prise: '—', offre: '—', volee: 'Prise par une rivale', contrat: 'Sous contrat', deja_contrat: 'Sous contrat', limite_contrats: 'Contrats au max.' };
  /** Illustration carrée (recadrage « Vignette Collection » de l'admin). */
  /** Portrait carré, avec la tenue équipée ce jour-là quand elle a une image. */
  const sqT = (id, jour) => { const t = A().tenueDuJour(id, jour == null ? (_jour > 5 ? 0 : _jour) : jour); return t && t.image ? `<img src="${esc(t.image)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 14%">` : sq(id); };
  const sq = id => { const i = id && CWGameState.getPlayerChar(id); const def = i && CWGameState.getCharDef(i.charId); if (!def || !def.portrait) return '<div class="ph">👤</div>';
    const c = def.portraitCrop || (CWGameDatabase.defaultPortraitCrop ? CWGameDatabase.defaultPortraitCrop() : {}); const z = Math.max(1, Math.min(5, c.zoom ?? 1)), x = c.x ?? 50, y = c.y ?? 20;
    return `<img src="${esc(def.portrait)}" alt="" style="position:absolute;width:${z * 100}%;height:${z * 100}%;max-width:none;max-height:none;object-fit:cover;object-position:${x}% ${y}%;left:${(1 - z) * x}%;top:${(1 - z) * y}%">`; };
  const stars = n => '★'.repeat(Math.max(0, n || 0));
  const hAt = i => `left:${(i / NH) * 100}%`;
  function _totals(a) {
    let gains = 0, form = 0;
    Object.entries(a.planning).forEach(([oid, mid]) => { const o = a.offres.find(x => x.id === oid); if (!o) return;
      if (o.kind === 'metier') gains += A().estimerOffre(mid, o).gain; else form += o.cout || 0; });
    return { gains, form };
  }
  function render() {
    _css(); const el = root(); if (!el) return;
    try { A().garanties(); } catch (e) { console.error('[Garanties]', e); }
    const a = A().ensure(); const p = player();
    if (!_brief && !_evt && !_bilan && a.briefSemaine !== a.semaine && (_briefOk(a) || A().annonceTempsFort())) _debutSemaine(a);
    if (!_pm || !a.actifs.includes(_pm)) _pm = a.actifs[0] || null;
    if (_offre && !a.offres.some(o => o.id === _offre)) _offre = null;
    if (_recap && _jour > 5) _jour = 0;
    const niv = A().niveauAgence(a.renommee); const sl = A().emplacements();
    const planifies = Object.keys(a.planning).length; const T = _totals(a);
    const o = _offre && a.offres.find(x => x.id === _offre);
    el.innerHTML = `
      <div class="ag-bar-top">
        <div><span class="ag-title ag-h">Agence Lumière</span><span class="ag-sub">Semaine ${a.semaine} · ${_recap ? 'Récapitulatif avant validation' : 'Planning'}</span></div>
        <div class="ag-stats">
          <span class="ag-coin"><i>$</i>${fmt(p.currency?.gold || 0)}</span>
          <span>Réputation <b>${p.reputation || 0}</b></span>
          <span>Loyer <b>${A().CONFIG.loyerParNiveau * niv + A().chargesLocaux()}</b>/sem.</span><span>Salaires <b>${A().salaires()}</b>/sem.</span>${A().dette() > 0 ? `<span class="ag-bad" title="Faillite si la dette atteint ${A().CONFIG.faillite.detteBase + A().CONFIG.faillite.detteParNiveau * niv} ou dure encore ${A().joursAvantFaillite()} semaines">Dette <b>${fmt(A().dette())}</b></span>` : ''}
          ${(typeof CWProg === 'undefined' || CWProg.has('saisons')) ? _saisonChip() : ''}${_mondeChip()}
          <span class="ag-lvl">Niveau ${niv}</span>
          <button class="ag-btn" id="ag-back" style="padding:5px 13px">Retour</button>
        </div>
      </div>
      <div class="ag-main">
        <aside class="ag-fm">${_fmHtml(a, o)}</aside>
        ${_recap ? _recapMid(a) : _midHtml(a, o)}
        ${_recap ? _recapSide(a, T, niv) : _fjHtml(a, o, niv)}
      </div>
      <div class="ag-foot">
        ${_recap ? `<div class="ag-sum">Clique sur une mannequin pour voir sa fiche · ${a.actifs.length} mannequin(s) · ${planifies} activité(s)</div><div class="ag-sum">Dernière vérification avant de lancer la semaine</div>` : `
        <div class="ag-sum" style="line-height:1.15;white-space:nowrap">${planifies} activité${planifies > 1 ? 's' : ''}<br>gain <b>≈ ${fmt(T.gains)}</b></div>
        <div class="ag-acts">
          ${a.derniersResultats ? '<button class="ag-btn" id="ag-last">Dernier bilan</button>' : ''}
          ${CWGameState.get().player.currentCasting ? '<button class="ag-btn gold" id="ag-casting">🎬 Grand Casting ✨</button>' : ((typeof CWProg === 'undefined' || CWProg.has('casting')) ? `<button class="ag-btn" disabled style="opacity:.6;cursor:default" title="Le Grand Casting revient toutes les 4 semaines">🎬 ${A().semainesAvantCasting() === 0 ? 'Casting à la fin de la semaine' : 'Casting dans ' + (A().semainesAvantCasting() + 1) + ' sem.'}</button>` : '')}
          ${(typeof CWProg === 'undefined' || CWProg.has('rivales')) ? '<button class="ag-btn" id="ag-rivales">🏆 Rivales</button>' : ''}
          ${(typeof CWProg === 'undefined' || CWProg.has('clients')) ? '<button class="ag-btn" id="ag-clients">📇 Clients</button>' : ''}
          ${(typeof CWProg === 'undefined' || CWProg.has('locaux')) ? '<button class="ag-btn" id="ag-locaux">🏗️ Locaux</button>' : ''}
          <button class="ag-btn" id="ag-brief">📣 Briefing</button>
          <button class="ag-btn" id="ag-vider">Vider</button>
          <button class="ag-btn go" id="ag-recap">Récap &amp; valider →</button>
        </div>`}
      </div>
      ${_evt ? _evtHtml() : ''}
      ${_tnCur ? _tnHtml(_tnCur) : ''}
      ${_brief ? _briefHtml(a) : ''}
      ${_equipe ? _equipeHtml(a) : ''}
      ${_locaux ? _locauxHtml() : ''}
      ${_clients ? _clientsHtml() : ''}
      ${_rivales ? _rivalesHtml() : ''}
      ${_cal ? _calHtml() : ''}
      ${_bilan ? _bilanHtml(_bilan) : ''}`;
    _bind(el);
  }

  // ── Fiche mannequin (gauche, pleine hauteur)
  function _fmHtml(a, o) {
    const id = _pm; if (!id) return '<div class="ag-hint" style="padding:16px">Aucune mannequin active : compose ton équipe depuis « 📣 Briefing ».</div>';
    const inst = CWGameState.getPlayerChar(id); const def = CWGameState.getCharDef(inst.charId); const k = CWCaracteres.of(def || {});
    const R = CWCaracteres.RARETES[def.rarity] || CWCaracteres.RARETES.common; const jj = o ? o.jour : Math.min(_jour, 5); const tj = A().tenueDuJour(id, jj); const st = A().stats(id, { tenue: tj && tj.eff }), st0 = A().stats(id), cap = A().statsCap(id);
    const mq = a.mannequins[id] || { energie: 0 }; const max = A().energieMax(id); const mt = o ? meta(o) : null; const used = mt ? mt.stats : [];
    const tagsOn = (typeof CWProg === 'undefined' || CWProg.has('tags')); const hon = tagsOn ? A().tagsHonneur(a.semaine) : []; const tags = (def.tags || []).slice(0, 5);
    const stRows = A().STAT_IDS.map(s => `<div class="${used.includes(s) ? 'hl' : ''}"><span title="${Math.round(100 * st[s] / (cap[s] || 1))} % du cap">${SN(s)}<b>${st[s]}${st[s] > st0[s] ? `<em style="color:var(--ok);font-style:normal;font-size:.8em" title="Bonus de la tenue"> ▲+${st[s] - st0[s]}</em>` : ''}<small style="font-weight:500;color:var(--dim);font-size:.68em"> / ${cap[s]}</small></b></span><i><u style="width:${clampPct(100 * st[s] / (cap[s] || 1))}%;background:${CWCaracteres.STAT_COLOR[s] || '#E3C58F'}"></u></i></div>`).join('');
    const im = tj && tj.image ? tj.image : null; const jH = A().heuresJour(id, jj), sH = A().heuresSemaine(id);
    let tenue = '';
    if (o && o.kind === 'metier') tenue = _tenuesHtml(a, o);
    else { const info = A().tenuesInfo(id); if (info.length) tenue = `<div><div class="ag-lbl" style="margin-bottom:4px">Tenues</div><div class="ag-tn">${info.map(t => `<span class="${t.debloquee ? '' : 'lock'}" title="${esc(t.debloquee ? t.def.name : t.prog.map(q => (q.ok ? '✔ ' : '✘ ') + q.label + ' (' + q.cur + '/' + q.req + ')').join('\n'))}">${t.debloquee ? '' : '🔒 '}${esc(t.def.icon || '')} ${esc(t.def.name)}</span>`).join('')}</div></div>`; }
    return `<div class="pt" data-book="${id}" title="Clique ou reste appuyé : le book de ${esc(name(id))}" style="cursor:pointer">${(im || portrait(id)) ? `<img key="${id}" src="${esc(im || portrait(id))}">` : '<div class="ph">👤</div>'}<div class="nm"><b class="ag-h">${esc(name(id))}</b><small>${stars({ common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 }[def.rarity])} ${esc(RAR[def.rarity] || '')}</small></div></div>
      <div class="bd">
        <div class="ag-kr">${k ? `<span class="k" title="${esc(String(k.passif && k.passif.desc || ''))}">${CWCaracteres.emblem(k.id, 18)} ${esc(k.name)}</span>` : ''}<span>Niv. ${inst.level || 1} / ${R.cap}</span></div>
        <div class="ag-en" title="Chaque activité consomme de l\'énergie. Le soir : +${A().CONFIG.reposJour}, plus ${A().CONFIG.reposParHeureLibre} par heure libre (${A().CONFIG.reposParHeurePause} sur la pause déjeuner) ; +${A().CONFIG.reposWeekend} en fin de semaine. Elle récupère aussi hors de l\'équipe. Sous ${A().CONFIG.seuilFatigue} (épuisée) : gains −25 % et plus de risques de scandale. À 0 : elle refuse de travailler."><span>Énergie</span><div class="ag-bar"><i style="width:${clampPct(100 * mq.energie / max)}%;background:${mq.energie / max < .3 ? 'var(--bad)' : 'var(--ok)'}"></i></div><b>${mq.energie / max < .3 ? '😫' : mq.energie / max < .6 ? '😐' : '💪'} ${Math.round(mq.energie)}/${max}</b></div>
        <div class="ag-en" title="Monte avec les activités réussies (+1 à +6), chute sur un échec (−5) ou un mauvais choix de scandale. Elle influence sa performance : de ×0,8 (humeur 0) à ×1,1 (humeur 100). De 40 à 60 : gains −20 % et scandales ×1,5 ; sous 40 : gains −35 %, scandales ×2 et une rivale peut la débaucher. Chaque semaine, elle perd 5 (jusqu'à 50). À 80 ou plus, elle compte pour certains objectifs de tenue."><span>Humeur</span><div class="ag-bar"><i style="width:${clampPct(mq.humeur == null ? 70 : mq.humeur)}%;background:${(mq.humeur == null ? 70 : mq.humeur) < 40 ? 'var(--bad)' : (mq.humeur == null ? 70 : mq.humeur) < 70 ? 'var(--gold)' : 'var(--ok)'}"></i></div><b>${(mq.humeur == null ? 70 : mq.humeur) < 40 ? '😟' : (mq.humeur == null ? 70 : mq.humeur) < 70 ? '🙂' : '😊'} ${Math.round(mq.humeur == null ? 70 : mq.humeur)}/100</b></div>
        <div class="ag-en" title="Maximum ${A().CONFIG.maxHeuresJour} h par jour et ${A().CONFIG.maxHeuresSemaine} h par semaine"><span>Heures</span><b>Jour ${jH}/${A().CONFIG.maxHeuresJour} h</b><b style="margin-left:auto">Sem. ${sH}/${A().CONFIG.maxHeuresSemaine} h</b></div>
        <div class="ag-en" title="Prélevé chaque fin de semaine tant qu'elle est dans l'équipe active (selon sa rareté et son niveau)"><span>Salaire</span><b style="margin-left:auto;color:var(--gold)">${fmt(A().salaire(id))} / sem.</b></div>
        <div class="ag-st">${stRows}</div>
        ${tags.length ? `<div class="ag-chips">${tags.map(t => `<span class="${hon.includes(t) ? 'hon' : ''}" title="${hon.includes(t) ? 'À l\'honneur cette semaine : +5 % de gain' : ''}">${esc(tagName(t))}</span>`).join('')}</div>` : ''}
        ${tenue}
      </div>`;
  }
  function _tenuesHtml(a, o) {
    const info = A().tenuesInfo(_pm); if (!info.length) return '';
    const cur = A().tenueChoisie(_pm, o.jour) || (A().tenuePortee(_pm, o) || {}).id || 'base';
    const b = (id, lbl, on, lock, tip) => `<button data-tn="${id}" class="${on ? 'on' : ''} ${lock ? 'lock' : ''}" title="${esc(tip || '')}">${lock ? '🔒 ' : ''}${lbl}</button>`;
    return `<div><div class="ag-lbl" style="margin-bottom:4px">Tenue du jour <span style="text-transform:none;font-weight:400;letter-spacing:0">(${JOURS[o.jour]}${o.long ? ' et suivants' : ''})</span></div>${A().equipeVerrouillee() ? '<div class="ag-hint" style="font-size:.7rem;margin:-2px 0 4px">🔒 Tenues figées pour la semaine</div>' : ''}<div class="ag-tn"><button data-tnw="1" title="Applique la tenue sélectionnée à tous les jours de la semaine" style="border-style:dashed">📅 Toute la semaine</button>${b('base', 'Base', cur === 'base', false, 'Aucun bonus de tenue')}${info.map(t => {
      const tip = t.debloquee ? `+${t.eff.gainPct} % de gain sur : ${t.eff.cibles.map(c => CWAgenceCibleLabel(c)).join(', ')}` : t.prog.map(q => `${q.ok ? '✔' : '✘'} ${q.label} (${q.cur}/${q.req})`).join('\n');
      return b(t.id, `${esc(t.def.icon || '')} ${esc(t.def.name)}`, cur === t.id, !t.debloquee, tip); }).join('')}</div></div>`;
  }
  const CWAgenceCibleLabel = c => (CWCaracteres.cibleLabel ? CWCaracteres.cibleLabel(c) : c);
  const clampPct = v => Math.max(0, Math.min(100, Math.round(v)));
  function _bestFor(o, a) {
    let best = null, bv = -1e9;
    a.actifs.forEach(id => { if (A().peutAssigner(id, o)) return; const e = A().estimerOffre(id, o); if (e.gain > bv) { bv = e.gain; best = id; } });
    return best;
  }

  // ── Centre : onglets de jours + frise horizontale + rangée de mannequins
  function _lanes(list) {
    const L = list.slice().sort((x, y) => x.debut - y.debut || y.duree - x.duree); const fin = []; const out = [];
    L.forEach(o => { let k = fin.findIndex(f => f <= o.debut); if (k < 0) { k = fin.length; fin.push(0); } fin[k] = o.debut + o.duree; out.push({ o, k }); });
    const nb = Math.max(2, fin.length); out.forEach(x => { x.n = nb; }); return out;
  }
  function _gainTxt(o, a) {
    const mt = meta(o); const who = a.planning[o.id];
    if (o.volee) return A().rivaleIcon(o.volee);
    if (who && o.kind === 'metier') return '+' + fmt(A().estimerOffre(who, o).gain);
    if (o.kind === 'formation') return '−' + o.cout;
    return '~' + fmt(mt.m.gain * A().CONFIG.gainMult * (1 + (o.prestige || 1) * 0.1) * (o.long ? o.jours * 2.5 : o.duree / 2) * (o.contrat ? A().CONFIG.contrats.bonus : 1));
  }
  function _oHtml(o, a, style) {
    const mt = meta(o); const who = a.planning[o.id]; const sel = o.id === _offre; const small = !o.long && o.duree === 1;
    const nm = o.kind === 'formation' ? 'Formation' : (small ? (COURT[o.metier] || mt.name) : mt.name);
    const when = o.contrat ? (o.lock ? `🔒 Semaine ${o.semaineN}/${o.semaines} · ${JC[o.jour]} → ${JC[o.jour + o.jours - 1]}` : `🔒 ${o.semaines} semaines · ${JC[o.jour]} → ${JC[o.jour + o.jours - 1]}`) : o.long ? `${JC[o.jour]} → ${JC[Math.min(5, o.jour + o.jours - 1)]}` : `${o.debut}h–${o.debut + o.duree}h`;
    const cli = o.client ? (A().CLIENT_BY_NAME[o.client] || {}) : {}; const ctx = A().contactDe(o);
    return `<div class="ag-o ${small ? 's' : ''} ${o.contrat ? 'contrat' : ''} ${o.lock ? 'lock' : ''} ${who ? 'done' : ''} ${sel ? 'sel' : ''} ${o.volee ? 'stolen' : ''}" data-o="${o.id}" style="--fc:var(--f-${mt.fam});${style}" title="${esc(mt.name)} — ${when}${o.client ? '\n' + esc(o.client) + (ctx ? ' · ' + esc(ctx.name) : '') : ''}">
      <b${who ? ' class="w"' : ''}>${cli.icon && !small ? cli.icon + ' ' : ''}${o.duo ? '👭 ' : ''}${o.evt ? '✨ ' : ''}${esc(nm)}${(typeof CWProg === 'undefined' || CWProg.has('tags')) && o.tagsVoulus ? ' ★' : ''}${(typeof CWProg === 'undefined' || CWProg.has('tags')) && o.tagTabou ? ' ⚠' : ''}</b><div class="r"><span>${when}${o.long && o.client ? ' · ' + esc(o.client) : ''}</span><em>${_gainTxt(o, a)}</em></div>${who ? (portrait(who) ? `<img src="${esc(portrait(who))}">` : '<div class="ph">👤</div>') : ''}</div>`;
  }
  function _tabsHtml(a, cls) {
    return JC.map((j, i) => { const l = a.offres.filter(o => !o.long && o.jour === i); const d = l.filter(o => a.planning[o.id]).length;
      return `<div class="ag-tab ${_jour === i ? 'on' : ''}" data-j="${i}"><span class="ag-h">${j}</span><small class="${l.length && d === l.length ? 'full' : ''}">${d}/${l.length}</small></div>`; }).join('');
  }
  function _midHtml(a, o) {
    const longs = a.offres.filter(o2 => o2.long); const ld = longs.filter(o2 => a.planning[o2.id]).length;
    const tabs = `<div class="ag-tabs"><div class="ag-tab long ${_jour === 6 ? 'on' : ''}" data-j="6"><span>Plusieurs jours</span><small class="${longs.length && ld === longs.length ? 'full' : ''}">${ld}/${longs.length}</small></div>${_tabsHtml(a)}</div>`;
    let fr;
    if (_jour === 6) fr = `<div class="ag-longs">${longs.map(o2 => _oHtml(o2, a, '')).join('') || '<div class="ag-hint" style="grid-column:1/-1;text-align:center;padding-top:30px">Contrats de plusieurs jours : dès le niveau 3 de l\'agence.</div>'}</div>`;
    else {
      const list = a.offres.filter(o2 => !o2.long && o2.jour === _jour);
      const hrs = Array.from({ length: NH }, (_, i) => `<span style="${hAt(i)};padding-left:3px">${H0 + i}h</span>`).join('');
      const LN = _lanes(list); const nL = LN.length ? LN[0].n : 2;
      fr = `<div class="ag-fr" style="flex:0 0 ${nL > 3 ? 44 + nL * 31 : 200}px"><div class="ag-fh">${hrs}</div><div class="ag-fb ${nL > 3 ? 'cp' : ''}"><div class="pz">Pause</div>${LN.map(({ o: x, k, n }) => _oHtml(x, a,
        `left:calc(${((x.debut - H0) / NH) * 100}% + 2px);width:calc(${(x.duree / NH) * 100}% - 4px);top:calc(${(k / n) * 100}% + 2px);height:calc(${100 / n}% - 4px)`)).join('')}
        ${list.length ? '' : '<div class="ag-empty">Aucune activité ce jour-là.</div>'}</div></div>`;
    }
    return `<section class="ag-mid">${tabs}${fr}<div class="ag-rg">${_rangeeHtml(a, o)}</div></section>`;
  }
  function _rangeeHtml(a, o) {
    if (!a.actifs.length) return '<div class="ag-hint">Aucune mannequin active : compose ton équipe depuis « 📣 Briefing ».</div>';
    const mt = o ? meta(o) : null; const who = o ? a.planning[o.id] : null;
    const cards = a.actifs.map((id, i) => {
      let body;
      if (o) {
        const err = A().peutAssigner(id, o); const e = A().estimerOffre(id, o); const pc = Math.round(e.scandale * 100);
        const res = { echec: ['Échec probable', 'ag-bad'], correct: ['Correct', 'ag-warn'], reussi: ['Réussi', 'ag-ok'], superbe: ['Superbe', 'ag-ok'] };
        body = (err && !(who === id)) ? `<span class="ag-bad" style="font-weight:600;font-size:.7rem">${esc(SHORTERR[err] || '—')}</span>`
          : (e.formation ? `<b class="g ag-bad">−${e.cout}</b>` : `<b class="g">+${fmt(e.gain)}</b><span class="${res[e.resultat][1]}" style="font-weight:600">${res[e.resultat][0]}</span><span>Scandale ${pc} %</span>`);
        var dis = err && who !== id;
      } else {
        const mq = a.mannequins[id]; const mx = A().energieMax(id);
        const h = Object.entries(a.planning).filter(([, m]) => m === id).reduce((s, [oid]) => { const x = a.offres.find(z => z.id === oid); return s + (x ? (x.long ? x.jours * 7 : x.duree) : 0); }, 0);
        body = `<div class="ag-bar"><i style="width:${clampPct(100 * mq.energie / mx)}%;background:${mq.energie / mx < .3 ? 'var(--bad)' : 'var(--ok)'}"></i></div><span>${A().heuresSemaine(id)}/${A().CONFIG.maxHeuresSemaine} h</span>`;
        var dis = false;
      }
      return `<div class="ag-mc ${id === _pm ? 'on' : ''} ${dis ? 'dis' : ''}" data-pm="${id}" style="animation-delay:${i * 35}ms" title="${esc(name(id))}"><div class="pp">${sqT(id)}</div><div class="n">${esc(name(id))}</div>${body}</div>`;
    }).join('');
    return `<div class="ag-lbl">${o ? `Qui envoyer sur « ${esc(mt.name)} » ?` : 'Ton équipe · clique sur une activité pour choisir qui l\'assure'}</div><div class="ag-cards">${cards}</div>`;
  }

  // ── Fiche métier (droite, pleine hauteur, au clic sur une activité)
  function _fjHtml(a, o, niv) {
    if (!o) {
      const seuils = A().CONFIG.seuilsRenommee; const next = seuils[niv] ?? null; const prev = seuils[niv - 1] || 0; const hon = A().tagsHonneur(a.semaine);
      return `<aside class="ag-fj empty"><div class="ag-lbl">Semaine ${a.semaine}</div><h3 class="ag-h">Compose ton planning</h3>
        <div class="ag-hint">Choisis un jour, clique sur une activité de la frise : sa fiche s'affiche ici, et tu vois ce que chaque mannequin y gagnerait.</div>
        ${(typeof CWProg === 'undefined' || CWProg.has('tags')) ? `<div class="sec"><div class="ag-lbl">Tags à l'honneur</div><div class="ag-chips">${hon.map(t => `<span class="hon">${esc(tagName(t))}</span>`).join('')}</div><div class="ag-hint" style="font-size:.7rem">+5 % de gain pour les mannequins qui les portent.</div></div>` : ''}
        <div class="sec" style="margin-top:auto"><div class="ag-lbl">Agence niveau ${niv}</div><div class="ag-bar" style="margin:4px 0"><i style="width:${next ? clampPct(100 * (a.renommee - prev) / (next - prev)) : 100}%"></i></div>
          <div class="ag-hint" style="font-size:.72rem">${next ? `Renommée ${a.renommee}/${next} : plus d'activités et de contrats au niveau suivant.` : 'Niveau maximal.'}</div></div></aside>`;
    }
    const mt = meta(o); const who = a.planning[o.id]; const id = _pm;
    const e = id ? A().estimerOffre(id, o) : null; const err = id ? A().peutAssigner(id, o) : 'inactive'; const st = id ? A().stats(id) : null;
    const inst = id ? CWGameState.getPlayerChar(id) : null; const def = inst ? CWGameState.getCharDef(inst.charId) : null;
    const when = o.long ? `${JOURS[o.jour]} → ${JOURS[Math.min(5, o.jour + o.jours - 1)]}` : `${JOURS[o.jour]} · ${heure(o.debut)}–${heure(o.debut + o.duree)} · ${o.duree} h`;
    const pc = e ? Math.round(e.scandale * 100) : 0; const res = { echec: ['Échec probable', 'ag-bad'], correct: ['Correct', 'ag-warn'], reussi: ['Réussi', 'ag-ok'], superbe: ['Superbe', 'ag-ok'] };
    const tagsOn = (typeof CWProg === 'undefined' || CWProg.has('tags')); const mine = def ? (def.tags || []) : []; const hon = A().tagsHonneur(a.semaine);
    const tagL = []; const ct = A().contactDe(o); const pr = ct ? ct.prenom : 'Le client'; const nm0 = id ? name(id) : '';
    const hasT = t => mine.includes(t);
    if (tagsOn && o.tagsVoulus) tagL.push(`<div class="tg ag-ok">★ ${esc(pr)} aime : <b>${esc(o.tagsVoulus.map(t => tagName(t) + (id && hasT(t) ? ' ✔' : '')).join(', '))}</b> <span style="opacity:.75">(+5 %)</span></div>`);
    if (tagsOn && o.tagTabou) tagL.push(`<div class="tg ag-bad">⚠ ${esc(pr)} déteste : <b>${esc(tagName(o.tagTabou) + (id && hasT(o.tagTabou) ? ' ✘' : ''))}</b> <span style="opacity:.75">(−5 %)</span></div>`);
    if (tagsOn) tagL.push(`<div class="tg" style="color:var(--gold)">✦ À l'honneur : ${hon.map(t => id && hasT(t) ? `<b style="color:var(--ok)">${esc(tagName(t))} ✔</b>` : esc(tagName(t))).join(', ')} <span style="opacity:.75">(+5 %)</span></div>`);
    const fam = o.kind === 'formation' ? 'Formation' : mt.m.repas ? 'Repas' : A().FAMILLES[mt.m.famille].name;
    const chips = e && !e.formation ? (e.bonus || []).map(b => ({ ok: b.pct >= 0, html: `${esc(b.label)} <b>${b.pct >= 0 ? '+' : '−'}${Math.round(Math.abs(b.pct) * 100)} %</b>${b.gain ? ` <span style="opacity:.8">(${b.gain >= 0 ? '+' : '−'}${fmt(Math.abs(b.gain))})</span>` : ''}` })) : [];
    return `<aside class="ag-fj" style="--fc:var(--f-${mt.fam})"><div class="ln"><span class="ag-fam">${esc(fam)}</span><span style="color:var(--gold);font-size:.8rem">${stars(o.prestige)}</span></div>
      <h3 class="ag-h">${esc(mt.name)}</h3><div class="ag-hint" style="font-size:.76rem">${when}</div>${o.client ? `<div class="ag-hint" style="font-size:.76rem;margin:2px 0 4px">${_clientBadge(o)}</div>` : ''}
      ${o.duo ? `<div class="ag-stolen" style="border-color:var(--gold);background:rgba(227,197,143,.08)">👭 <b>Duo</b> ${_duoTxt(o, id)}</div>` : ''}
      ${o.volee ? `<div class="ag-stolen">${A().rivaleIcon(o.volee)} Prise par <b>${esc(A().rivaleNom(o.volee))}</b></div>` : ''}
      <div class="sec"><div class="ag-lbl">Stats clés</div>${mt.stats.map(s => `<div class="ln"><span>${SN(s)}</span><b style="color:var(--gold)">${id ? esc(name(id)) + ' ' + st[s] : ''}</b></div>`).join('')}${o.reqStat ? `<div class="ag-warn">Requis : ${SN(o.reqStat.stat)} ${o.reqStat.min}</div>` : ''}</div>
      ${o.kind === 'metier' ? `<div class="sec"><div class="ag-lbl">Tags${o.client ? ' &amp; client' : ''}</div>${tagL.join('')}${o.client ? _clientGouts(o, id) : ''}</div>` : ''}
      ${id && e && !o.volee ? `<div class="sec"><div class="ag-lbl">Avec ${esc(name(id))}</div>
        ${e.formation ? `<div class="ln"><span>Coût</span><b class="ag-bad">−${e.cout}</b></div><div class="ag-hint">+2 en ${SN(o.stat)} pour la suite.</div>` : `
        <div class="ln"><span>Gain estimé</span><b class="big ag-h">+${fmt(e.gain)}</b></div>
        <div class="ln"><span>Résultat</span><b class="${res[e.resultat][1]}">${res[e.resultat][0]}</b></div>
        <div class="ln"><span>Scandale</span><b class="${pc < 10 ? 'ag-ok' : pc > 20 ? 'ag-bad' : 'ag-warn'}">${pc} %</b></div>
        <div class="ln"><span>Énergie</span><b class="${e.energieApres < 25 ? 'ag-bad' : ''}">−${e.energie} → ${Math.max(0, e.energieApres)}</b></div>
        ${e.moral ? `<div class="ag-bad" style="font-size:.72rem;margin-top:5px;padding:5px 8px;border:1px solid rgba(255,107,129,.45);border-radius:8px;background:rgba(255,107,129,.08)" title="Son humeur est basse : fais-la travailler et réussir ses prestations pour la remonter.">😟 <b>${esc(e.moral.nom)}</b> · gains −${Math.round((1 - e.moral.gain) * 100)} % · scandale ×${String(e.moral.scandale).replace('.', ',')}</div>` : ''}
        ${e.burn && e.burn.rep ? `<div class="ag-bad" style="font-size:.72rem;margin-top:5px;padding:5px 8px;border:1px solid rgba(255,107,129,.45);border-radius:8px;background:rgba(255,107,129,.08)" title="Elle répète trop souvent ce métier cette semaine : varie les activités pour éviter le burn-out.">🔥 <b>Burn-out</b> · énergie +${Math.round((e.burn.energie - 1) * 100)} % · humeur ${e.burn.humeur} · scandale +${Math.round((e.burn.scandale - 1) * 100)} %</div>` : ''}
        ${chips.length ? `<div class="ag-lbl" style="margin-top:6px">Détail du gain</div>` : ''}${chips.map(c => `<div class="${c.ok ? 'ag-ok' : 'ag-bad'}" style="font-size:.72rem">${c.ok ? '+' : '−'} ${c.html}</div>`).join('')}`}
        ${err && who !== id ? `<div class="ag-bad" style="font-size:.74rem">${esc(ERR[err] || '')}</div>` : ''}</div>` : ''}
      ${o.volee ? `<div class="ag-hint" style="font-size:.74rem">Récupère-la contre de la réputation pour pouvoir y envoyer quelqu'un.</div><button class="ag-send" id="ag-recup" style="margin-top:auto">La récupérer · 🌟 ${A().coutRecuperer(o)}</button>` : who && o.lock ? `<div class="ag-hint" style="font-size:.76rem;margin-top:auto;color:var(--gold)">🔒 ${esc(name(who))} est engagée sur ce contrat (semaine ${o.semaineN}/${o.semaines}). Elle ne peut pas être remplacée avant son terme.</div>` : who ? `<button class="ag-send sec" id="ag-retirer">Retirer ${esc(name(who))}</button>`
        : `<button class="ag-send" id="ag-envoyer" ${err || !id ? 'disabled' : ''}>Envoyer ${esc(id ? name(id) : '')}</button>`}</aside>`;
  }

  // ── Récap par mannequin (avant de lancer la semaine)
  function _recapData(a) {
    const per = {}; a.actifs.forEach(id => { per[id] = { gain: 0, sc: 0, cout: 0, h: 0, n: 0, tenues: {}, fin: a.mannequins[id] ? a.mannequins[id].energie : 0 }; });
    Object.entries(a.planning).forEach(([oid, mid]) => { const o = a.offres.find(x => x.id === oid); if (!o || !per[mid]) return; const d = per[mid]; d.n++; d.h += o.long ? o.jours * 7 : o.duree;
      if (o.kind === 'metier') { const e = A().estimerOffre(mid, o); d.gain += e.gain; d.sc = Math.max(d.sc, e.scandale); d.cout += e.energie; if (e.tenue) d.tenues[e.tenue.name] = e.tenue.icon || ''; } });
    Object.keys(per).forEach(id => { per[id].fin = Math.round((a.mannequins[id] ? a.mannequins[id].energie : 0) - per[id].cout); });
    return per;
  }
  function _recapMid(a) {
    const per = _recapData(a); const tabs = `<div class="ag-rt">${JC.map((j, i) => `<div class="ag-tab ${_jour === i ? 'on' : ''}" data-j="${i}"><span class="ag-h">${j}</span></div>`).join('')}</div>`;
    const hrs = Array.from({ length: NH }, (_, i) => `<span style="${hAt(i)};padding-left:3px">${H0 + i}h</span>`).join('');
    const rows = a.actifs.map(id => {
      const mine = a.offres.filter(o => !o.long && o.jour === _jour && a.planning[o.id] === id); const anyWeek = per[id].n > 0;
      const blocks = mine.map(o => { const mt = meta(o);
        return `<div class="ag-o done ${o.duree === 1 ? 's' : ''}" data-o="${o.id}" style="--fc:var(--f-${mt.fam});left:calc(${((o.debut - H0) / NH) * 100}% + 1px);width:calc(${(o.duree / NH) * 100}% - 2px)" title="${esc(mt.name)}"><b>${esc(o.duree === 1 ? (COURT[o.metier] || mt.name) : mt.name)}</b><em>${_gainTxt(o, a)}${per[id].sc >= .15 && o.kind === 'metier' && A().estimerOffre(id, o).scandale >= .15 ? ' ⚠' : ''}</em></div>`; }).join('');
      const fin = per[id].fin; const mx = A().energieMax(id);
      return `<div class="ag-rr ${id === _pm ? 'on' : ''}" data-pm="${id}"><div class="ag-rp">${phot(id)}<div><b>${esc(name(id))}</b><span>${per[id].gain ? '+' + fmt(per[id].gain) : 'Repos'}</span><div class="ag-bar"><i style="width:${clampPct(100 * Math.max(0, fin) / mx)}%;background:${fin / mx < .3 ? 'var(--bad)' : 'var(--ok)'}"></i></div></div></div>
        <div class="ag-rt2"><div class="pz"></div>${blocks}${!anyWeek && _jour === 2 ? `<div class="ag-repos">Repos conseillé · énergie ${Math.round(a.mannequins[id] ? a.mannequins[id].energie : 0)}/${mx}</div>` : ''}</div></div>`; }).join('');
    const longs = a.offres.filter(o => o.long && a.planning[o.id]);
    return `<section class="ag-mid"><div class="ag-rc">${tabs}<div class="ag-rl"><div class="ag-rh">${hrs}</div><div class="ag-rw">${rows}</div></div>
      ${longs.length ? `<div class="ag-hint" style="font-size:.74rem">Contrats multi-jours : ${longs.map(o => `${esc(meta(o).name)} (${esc(name(a.planning[o.id]))})`).join(' · ')}</div>` : ''}</div></section>`;
  }
  function _recapSide(a, T, niv) {
    const per = _recapData(a); const loyer = A().CONFIG.loyerParNiveau * niv; const sal = A().salaires(); const net = T.gains - T.form - loyer - sal;
    const al = [];
    a.actifs.forEach(id => { const d = per[id]; const mx = A().energieMax(id);
      if (d.sc >= .15) al.push(['warn', `Scandale ${Math.round(d.sc * 100)} % possible (${name(id)})`]);
      if (d.n && d.fin < mx * .25) al.push(['warn', `${name(id)} finit la semaine à ${Math.max(0, d.fin)}/${mx} d'énergie`]);
      if (!d.n) al.push(['dim', `${name(id)} n'a rien de prévu : repos`]); });
    { const gold = (CWGameState.getPlayer().currency.gold || 0); if (gold + net < 0) al.push(['warn', `Trésorerie insuffisante : environ ${fmt(-(gold + net))} de dette à la fin de la semaine`]); }
    const tn = a.actifs.filter(id => Object.keys(per[id].tenues).length).map(id => `<div class="al">${esc(name(id))} : ${Object.entries(per[id].tenues).map(([n, i]) => esc(i + ' ' + n)).join(', ')}</div>`).join('');
    return `<aside class="ag-fj"><div class="ag-lbl">Bilan prévisionnel · semaine ${a.semaine}</div><h3 class="ag-h">Prêt à lancer ?</h3>
      <div class="sec"><div class="ln"><span>Gains estimés</span><b style="color:var(--gold)">+${fmt(T.gains)}</b></div><div class="ln"><span>Formations</span><b>−${fmt(T.form)}</b></div><div class="ln"><span>Loyer de l'agence</span><b>−${fmt(loyer)}</b></div><div class="ln"><span>Salaires de l'équipe</span><b>−${fmt(sal)}</b></div>
        <div class="ln" style="border-top:1px solid var(--line);padding-top:4px"><span style="color:var(--ink)">Net attendu</span><b class="big ag-h ${net < 0 ? 'ag-bad' : 'ag-ok'}" style="color:inherit">${net >= 0 ? '+' : '−'}${fmt(Math.abs(net))}</b></div></div>
      <div class="sec"><div class="ag-lbl">À vérifier</div>${al.map(([c, t]) => `<div class="al ${c === 'warn' ? 'ag-warn' : ''}">${c === 'warn' ? '⚠' : '·'} ${esc(t)}</div>`).join('')}<div class="al ag-ok">✔ Aucun chevauchement d'horaires</div><div class="al ag-ok">✔ Pause déjeuner respectée</div></div>
      ${tn ? `<div class="sec"><div class="ag-lbl">Tenues portées</div>${tn}</div>` : ''}
      <button class="ag-send" id="ag-go" style="margin-top:auto">Lancer la semaine</button><button class="ag-send ghost" id="ag-planning">← Retour au planning</button></aside>`;
  }

  // ─── ÉQUIPE / BILAN ────────────────────────────────────────────────────────
  let _eqSort = 'niveau';
  const RARI = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 };
  function _ententesHtml(a) {
    const act = a.actifs; const out = [];
    for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) { const e = A().entente(act[i], act[j]); if (e.niveau !== 'neutre') out.push({ x: act[i], y: act[j], e }); }
    if (!out.length) return act.length > 1 ? '<div class="ag-hint" style="font-size:.74rem;flex:none">👭 Ententes : aucune alliance ni tension marquée dans l\'équipe active.</div>' : '';
    out.sort((p, q) => q.e.pts - p.e.pts);
    return `<div class="ag-ent"><span class="ag-lbl">👭 Ententes</span>${out.map(p => `<span class="en ${p.e.niveau}" title="${esc(p.e.raisons.join(' · '))}">${esc(name(p.x))} &amp; ${esc(name(p.y))} · ${p.e.label}</span>`).join('')}</div>`;
  }
  function _equipeHtml(a) {
    const p = player(); const sl = A().emplacements();
    const list = [...(p.collection || [])].map(i => ({ i, d: CWGameState.getCharDef(i.charId) })).filter(x => x.d);
    const tot = x => { const st = A().stats(x.i.instanceId); return A().STAT_IDS.reduce((s, k) => s + st[k], 0); };
    list.sort((x, y) => _eqSort === 'rarete' ? (RARI[y.d.rarity] - RARI[x.d.rarity]) || (y.i.level - x.i.level) : _eqSort === 'stats' ? tot(y) - tot(x) : (y.i.level || 1) - (x.i.level || 1) || RARI[y.d.rarity] - RARI[x.d.rarity]);
    const cards = list.map((x, n) => { const id = x.i.instanceId; const on = a.actifs.includes(id); const k = CWCaracteres.of(x.d); const st = A().stats(id); const t = A().STAT_IDS.reduce((s, q) => s + st[q], 0);
      return `<div class="ag-eq ${on ? 'on' : ''}" data-e="${id}" style="animation-delay:${Math.min(n, 24) * 18}ms" title="${on ? 'Clique pour retirer de l\'équipe' : 'Clique pour l\'ajouter à l\'équipe'}">
        <div class="sqw">${sq(id)}<span class="rr" style="color:${RAR_COL[x.d.rarity] || '#fff'}">${'★'.repeat(RARI[x.d.rarity] || 1)}</span>${k ? `<span class="kk">${CWCaracteres.emblem(k.id, 22)}</span>` : ''}${on ? '<span class="tk">✓ En poste</span>' : ''}<button class="bk" data-bk="${id}" title="Ouvrir son book">📖</button></div>
        <div class="nm">${esc(x.i.nickname || x.d.name)}</div><div class="sb">Niv. ${x.i.level || 1}${k ? ' · ' + esc(k.name) : ''} · ${fmt(t)}</div><div class="sb" style="color:var(--gold)" title="Salaire hebdomadaire (rareté et niveau)">💰 ${fmt(A().salaire(id))} / sem.</div></div>`; }).join('');
    const slots = Array.from({ length: sl }, (_, n) => { const id = a.actifs[n]; return id ? `<div class="sl full" data-e="${id}" title="${esc(name(id))}"><div class="sqw">${sq(id)}</div></div>` : '<div class="sl"><span>+</span></div>'; }).join('');
    return `<div class="ag-modal" id="ag-modal"><div class="ag-box eq">
      <div class="eh"><div><div class="ag-lbl">Ton agence</div><h3 class="ag-h">Équipe active</h3></div>
        <div class="es"><span class="ag-lbl">Trier</span>${[['niveau', 'Niveau'], ['rarete', 'Rareté'], ['stats', 'Stats']].map(([k, l]) => `<button class="ag-chipb ${_eqSort === k ? 'on' : ''}" data-sort="${k}">${l}</button>`).join('')}</div>
        <button class="ag-xb" id="ag-equipe-ok" title="Fermer">✕</button></div>
      ${A().equipeVerrouillee() ? '<div class="ag-lock">🔒 Équipe verrouillée pour cette semaine : consultation seulement.</div>' : '<div class="ag-hint" style="font-size:.76rem">Clique sur une mannequin pour l\'ajouter ou la retirer. Retirer une mannequin efface son planning de la semaine. Reste appuyé sur 📖 pour feuilleter son book.</div>'}
      <div class="egrid">${cards || '<div class="ag-hint">Ta collection est vide : rendez-vous au Grand Casting.</div>'}</div>
      ${_ententesHtml(a)}
      <div class="ef"><div class="slots">${slots}</div><div class="ag-hint"><b style="color:var(--gold)">${a.actifs.length}</b> / ${sl} emplacements · salaires <b style="color:var(--gold)">${fmt(A().salaires())}</b> / sem.${sl < 8 ? ' · plus d\'emplacements aux niveaux d\'agence supérieurs' : ''}</div><button class="ag-btn go" id="ag-equipe-ok2">Terminé</button></div></div></div>`;
  }
  /** Annonce de déblocage de tenue (fin de semaine) : une à la suite de l'autre, puis le début de semaine. */
  function _tnSuivante(premiere) {
    const aa = A().ensure(); const nx = _tnQ.shift();
    if (!nx) { _tnCur = null; if (_briefOk(aa) || A().annonceTempsFort()) _debutSemaine(aa); render(); return; }
    const d = A().detailTenue(nx.id, nx.tid); if (!d) { _tnSuivante(premiere); return; }
    _tnCur = { ...d, mid: nx.id, reste: _tnQ.length }; render(); _animTenue();
  }
  function _tnHtml(d) {
    const nm = name(d.mid);
    const lignes = [];
    if (d.gainPct) lignes.push(`<div class="tu-l"><span class="k">💰 Gain</span><b>+${d.gainPct} %</b></div><div class="tu-sub">sur : ${esc(d.cibles.join(', ') || '—')}</div>`);
    if (d.stat) lignes.push(`<div class="tu-l"><span class="k">✦ ${esc(SN(d.stat.id))}</span><b>+${d.stat.pct} %</b> <span>${d.stat.avant} → <b style="color:var(--ok)">${d.stat.apres}</b></span></div>`);
    return `<div class="ag-modal tu" id="ag-tn-modal" style="--tc:${esc(d.color || '#E3C58F')}"><div class="tu-bg"></div><div class="tu-rays"></div><div class="tu-fx"></div>
      <div class="tu-box">
        <div class="tu-lbl">✦ NOUVELLE TENUE ✦</div>
        <div class="tu-main">
          <div class="tu-pic"><div class="tu-frame">${d.image ? `<img src="${esc(d.image)}" alt="">` : `<div class="tu-ic">${esc(d.icon || '👗')}</div>`}<div class="tu-sweep"></div></div></div>
          <div class="tu-txt"><div class="tu-for">${esc(nm)}</div><h2 class="tu-nm">${esc(d.icon || '')} ${esc(d.name)}</h2><div class="tu-ln"></div>
            <div class="tu-fxs">${lignes.join('')}</div>
            ${d.note ? `<div class="tu-note">⏳ ${esc(d.note)}</div>` : ''}
            <div class="tu-how">À équiper depuis le briefing de début de semaine ou la fiche d'une activité.</div>
            <button class="ag-btn go tu-go" id="ag-tn-ok">${d.reste ? 'Tenue suivante →' : 'Continuer →'}</button></div></div></div></div>`;
  }
  function _animTenue() {
    const R = root(); const g = window.gsap; if (!R) return; const $ = s => R.querySelector(s);
    if (!g) return; const m = $('#ag-tn-modal'); if (!m) return;
    const sparks = $('.tu-fx'); const cs = getComputedStyle(m).getPropertyValue('--tc') || '#E3C58F';
    for (let i = 0; i < 46; i++) { const e = document.createElement('i'); e.className = 'tu-sp'; e.style.background = i % 3 ? '#F6E7C1' : cs; sparks.appendChild(e); }
    const tl = g.timeline({ defaults: { ease: 'power3.out' } });
    tl.fromTo('.tu-bg', { opacity: 0 }, { opacity: 1, duration: .5 }, 0)
      .fromTo('.tu-rays', { opacity: 0, scale: .4, rotate: -40 }, { opacity: 1, scale: 1, rotate: 0, duration: 1.6, ease: 'power2.out' }, .1)
      .fromTo('.tu-lbl', { opacity: 0, letterSpacing: '1.2em', y: -10 }, { opacity: 1, letterSpacing: '.38em', y: 0, duration: 1 }, .25)
      .fromTo('.tu-frame', { opacity: 0, scale: .82, y: 40, filter: 'brightness(3) blur(6px)' }, { opacity: 1, scale: 1, y: 0, filter: 'brightness(1) blur(0px)', duration: 1.1, ease: 'back.out(1.5)' }, .55)
      .fromTo('.tu-frame img,.tu-frame .tu-ic', { clipPath: 'inset(100% 0 0 0)', scale: 1.18 }, { clipPath: 'inset(0% 0 0 0)', scale: 1, duration: 1.2, ease: 'power3.inOut' }, .7)
      .fromTo('.tu-sweep', { xPercent: -140 }, { xPercent: 140, duration: 1, ease: 'power2.inOut' }, 1.5)
      .fromTo('.tu-for', { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: .6 }, 1.15)
      .fromTo('.tu-nm', { opacity: 0, x: 30, filter: 'blur(8px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: .8 }, 1.25)
      .fromTo('.tu-ln', { scaleX: 0 }, { scaleX: 1, transformOrigin: 'left', duration: .7 }, 1.5)
      .fromTo('.tu-l', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, stagger: .22 }, 1.75)
      .fromTo('.tu-note,.tu-how', { opacity: 0 }, { opacity: 1, duration: .6, stagger: .2 }, 2.3)
      .fromTo('.tu-go', { opacity: 0, y: 10, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: 'back.out(2)' }, 2.6);
    g.to('.tu-rays', { rotate: 360, duration: 60, repeat: -1, ease: 'none' });
    g.to('.tu-frame', { boxShadow: '0 0 70px var(--tc)', duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.8 });
    const fr = $('.tu-frame'); if (fr) { const r = fr.getBoundingClientRect(), mr = m.getBoundingClientRect(); const cx = r.left + r.width / 2 - mr.left, cy = r.top + r.height / 2 - mr.top;
      sparks.querySelectorAll('.tu-sp').forEach((e, i) => { const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260; g.set(e, { x: cx, y: cy, opacity: 0, scale: .4 + Math.random() * 1.2 });
        g.to(e, { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, opacity: 1, duration: .5 + Math.random() * .4, delay: 1.0 + Math.random() * .25, ease: 'power2.out' });
        g.to(e, { opacity: 0, y: '+=' + (30 + Math.random() * 50), duration: 1.1, delay: 1.5 + Math.random() * .4 }); });
      const ring = document.createElement('i'); ring.className = 'tu-ring'; sparks.appendChild(ring); g.set(ring, { x: cx, y: cy, xPercent: -50, yPercent: -50, scale: .2, opacity: 0 });
      g.to(ring, { scale: 7, opacity: .9, duration: .35, delay: 1.0, ease: 'power2.out' }); g.to(ring, { opacity: 0, duration: .9, delay: 1.35 }); }
    try { if (window.CWFX && CWFX.sfx) CWFX.sfx('chime'); } catch (e) {}
  }
  /** Début de semaine : d'abord l'annonce du temps fort (s'il y en a un), puis le briefing. */
  function _debutSemaine(a) { a.briefSemaine = a.semaine; _briefApres = _briefOk(a); if (A().annonceTempsFort()) _evt = true; else if (_briefApres) _brief = true; }
  function _evtHtml() {
    const E = A().annonceTempsFort(); if (!E) return '';
    const actif = E.etat === 'actif';
    return `<div class="ag-modal" id="ag-evt-modal"><div class="ag-box ev"><div class="ev-sp"></div>
      <div class="ag-lbl" style="letter-spacing:.3em;text-align:center">✦ ${actif ? 'TEMPS FORT · C\'EST PARTI' : 'TEMPS FORT ANNONCÉ'} ✦</div>
      <div class="ev-ic">${E.icon}</div><h2 class="ag-h ev-nm">${esc(E.name)}</h2>
      <div class="ev-when">${actif ? `En cours : <b>${E.restantes} semaine${E.restantes > 1 ? 's' : ''}</b>` : `Débute <b>la semaine prochaine</b> pour ${E.duree} semaine${E.duree > 1 ? 's' : ''}`}</div>
      <div class="ev-ds">${esc(E.desc)}</div>
      <div class="ev-mt">${E.metiers.length ? 'Métiers concernés : <b>' + esc(E.metiers.join(' · ')) + '</b>' : ''}</div>
      <div class="ag-hint" style="text-align:center;font-size:.78rem">${actif ? 'Mets en avant les mannequins douées sur ces métiers : les offres concernées sont plus lucratives.' : 'Prépare ton équipe : les mannequins douées sur ces métiers brilleront dès le début du temps fort.'}</div>
      <button class="ag-btn go" id="ag-evt-ok" style="align-self:center;margin-top:6px">${_briefApres ? 'Voir le briefing →' : 'Continuer →'}</button></div></div>`;
  }
  function _tenuesSemaineHtml(a) {
    if (!a.actifs.length) return '<div class="ag-hint" style="padding:14px">Compose d\'abord ton équipe (onglet Équipe).</div>';
    const rows = a.actifs.map(id => { const info = A().tenuesInfo(id); const cur = A().tenueSemaine(id);
      const b = (tid, lbl, on, lock, tip) => `<button data-tw="${tid}" data-tid="${id}" class="${on ? 'on' : ''} ${lock ? 'lock' : ''}" title="${esc(tip || '')}">${lock ? '🔒 ' : ''}${lbl}</button>`;
      const btns = b('base', 'Base', cur === 'base', false, 'Aucun bonus de tenue') + info.map(t => {
        const tip = t.debloquee ? `+${t.eff.gainPct} % de gain sur : ${t.eff.cibles.map(c => CWAgenceCibleLabel(c)).join(', ')}` : t.prog.map(q => `${q.ok ? '✔' : '✘'} ${q.label} (${q.cur}/${q.req})`).join('\n');
        return b(t.id, `${esc(t.def.icon || '')} ${esc(t.def.name)}`, cur === t.id, !t.debloquee, tip); }).join('');
      return `<div class="bf-tr"><div class="sqw" style="width:54px;flex:none">${sqT(id, 0)}</div><div class="bf-tn1"><div class="nm">${esc(name(id))}</div><div class="ag-tn">${btns}</div>${cur === 'mixte' ? '<div class="sb" style="color:var(--gold)">Tenues différentes selon les jours (réglées dans le planning)</div>' : ''}</div></div>`; }).join('');
    return `<div class="egrid bf-trs" style="display:block">${rows}</div>`;
  }
  const _briefOk = a => typeof CWProg === 'undefined' || !!(CWProg.prog && CWProg.prog().seen && CWProg.prog().seen.core && a.semaine > 1);
  function _briefHtml(a) {
    const B = A().briefing(); const sl = A().emplacements(); const S = B.saison;
    const lockE = (typeof CWProg !== 'undefined' && !CWProg.has('saisons')); const lockT = (typeof CWProg !== 'undefined' && !CWProg.has('tags'));
    const evt = lockE ? `<div class="bf-evt calm"><div class="ic">🔒</div><div><div class="ag-lbl">Temps forts</div><h4 class="ag-h">Débloqués au niveau 12 de l'agence</h4><div class="ds">Fashion Week, Festival du film… : des semaines spéciales qui boostent certains métiers.</div></div></div>` : S && S.id ? `<div class="bf-evt"><div class="ic">${S.icon}</div><div><div class="ag-lbl">${S.etat === 'actif' ? `Temps fort en cours · encore ${S.restantes} sem.` : 'Temps fort annoncé · débute la semaine prochaine'}</div><h4 class="ag-h">${esc(S.name)}</h4><div class="ds">${esc(S.desc)}</div><div class="ag-hint" style="font-size:.72rem;margin-top:3px">Métiers concernés : ${esc(S.metiers.join(', ') || '—')}</div></div></div>`
      : S && S.prochain ? `<div class="bf-evt calm"><div class="ic">${S.prochain.icon}</div><div><div class="ag-lbl">Semaine calme</div><h4 class="ag-h">Prochain temps fort : ${esc(S.prochain.name)}</h4><div class="ds">Dans ${S.prochain.dans} semaine${S.prochain.dans > 1 ? 's' : ''}.</div></div></div>` : '';
    const tg = lockT ? `<div class="bf-tags"><div class="ag-lbl">Tags à l'honneur</div><div class="ag-hint" style="font-size:.78rem">🔒 Débloqués au niveau 4 de l'agence : chaque semaine, des tags rapportent un bonus de gain.</div></div>` : B.tags.length ? `<div class="bf-tags"><div class="ag-lbl">Tags à l'honneur · +5 % de gain par tag valide</div><div class="ag-chips">${B.tags.map(t => `<span class="hon">${esc(tagName(t))}</span>`).join('')}</div></div>` : '';
    const top = new Set(B.lignes.slice(0, sl).map(l => l.id));
    const cards = B.lignes.slice(0, 60).map((l, n) => { const id = l.id; const on = a.actifs.includes(id); const inst = CWGameState.getPlayerChar(id); const d = CWGameState.getCharDef(inst.charId); const k = CWCaracteres.of(d);
      return `<div class="ag-eq ${on ? 'on' : ''}" data-be="${id}" style="animation-delay:${Math.min(n, 20) * 18}ms" title="${on ? 'Clique pour retirer de l\'équipe' : 'Clique pour l\'ajouter à l\'équipe'}">
        <div class="sqw">${sq(id)}<span class="rr" style="color:${RAR_COL[d.rarity] || '#fff'}">${'★'.repeat(RARI[d.rarity] || 1)}</span>${on ? '<span class="tk">✓ En poste</span>' : ''}${top.has(id) && (l.tagsCommuns.length || (l.fit || 0) >= 0.9) ? '<span class="bf-star" title="Parmi les mieux placées cette semaine">⭐</span>' : ''}</div>
        <div class="nm">${esc(inst.nickname || d.name)}</div><div class="sb">Niv. ${l.niveau}${k ? ' · ' + esc(k.name) : ''}</div>
        ${_vitHtml(id)}
        ${lockT ? '' : `<div class="bf-m">${l.tagsCommuns.length ? l.tagsCommuns.map(t => `<span class="hon">${esc(tagName(t))}</span>`).join('') : '<span class="no">Aucun tag à l\'honneur</span>'}</div>`}
        ${l.fit != null ? `<div class="bf-fit" title="${l.metier ? 'Brille sur : ' + esc(l.metier) : ''}"><i style="width:${Math.round(l.fit * 100)}%"></i></div><div class="sb">${l.fitLabel}${l.metier ? ' · ' + esc(l.metier) : ''}</div>` : ''}</div>`; }).join('');
    return `<div class="ag-modal" id="ag-brief-modal"><div class="ag-box eq">
      <div class="eh"><div><div class="ag-lbl">Semaine ${B.semaine}</div><h3 class="ag-h">Briefing de l'agence</h3></div><button class="ag-xb" id="ag-brief-ok" title="Fermer">✕</button></div>
      ${A().equipeVerrouillee() ? '<div class="ag-lock">🔒 Équipe et tenues verrouillées pour cette semaine. Tu pourras les changer au prochain briefing.</div>' : '<div class="ag-lock open">⚠ Une fois le briefing validé, l\'équipe et les tenues ne changent plus jusqu\'à la semaine suivante.</div>'}
      <div class="bf-top">${evt}${tg}${_mondeCard()}${_rivOpsCard()}</div>
      <div class="ag-hint" style="font-size:.76rem">${lockT && lockE ? 'Compose ton équipe pour la semaine.' : 'Les mannequins sont classées selon cette semaine : tags à l\'honneur d\'abord, puis affinité avec le temps fort.'} Clique pour composer ton équipe (${sl} emplacement${sl > 1 ? 's' : ''}).</div>
      <div class="bf-tabs"><button class="ag-chipb ${_briefTab === 'equipe' ? 'on' : ''}" data-btab="equipe">👥 Équipe</button><button class="ag-chipb ${_briefTab === 'tenues' ? 'on' : ''}" data-btab="tenues">👗 Tenues de la semaine</button></div>
      ${_briefTab === 'tenues' ? _tenuesSemaineHtml(a) : `<div class="egrid">${cards || '<div class="ag-hint">Ta collection est vide.</div>'}</div>`}
      ${_briefTab === 'equipe' ? _ententesHtml(a) : ''}
      <div class="ef"><div class="ag-hint"><b style="color:var(--gold)">${a.actifs.length}</b> / ${sl} en poste · salaires <b style="color:var(--gold)">${fmt(A().salaires())}</b> / sem.</div><div style="display:flex;gap:8px"><button class="ag-btn go" id="ag-brief-go">${A().equipeVerrouillee() ? 'Fermer' : 'Valider et commencer la semaine'}</button></div></div></div></div>`;
  }
  /** Stats + Énergie + Humeur d'une mannequin (briefing de début de semaine). */
  function _vitHtml(id) {
    const a = A().ensure(); const mq = a.mannequins[id]; const emax = A().energieMax(id); const en = mq ? Math.round(mq.energie) : emax; const hu = mq ? Math.round(mq.humeur) : 70;
    const st = A().stats(id); const cap = A().statsCap(id); const indispo = mq && mq.indispoJusqua > a.semaine;
    const pe = clampPct(100 * en / (emax || 1)); const ec = pe < 30 ? '#EE8A97' : pe < 60 ? '#F0B27A' : '#8FD0B0'; const hc = hu < 40 ? '#EE8A97' : hu <= 60 ? '#F0B27A' : '#C69CF0';
    const ei = pe < 30 ? '😫' : pe < 60 ? '😐' : '💪'; const hi = hu < 40 ? '😟' : hu < 65 ? '🙂' : '😊';
    return `<div class="bf-st">${A().STAT_IDS.map(s => `<span title="${SN(s)} : ${st[s]} / ${cap[s]}" style="--c:${CWCaracteres.STAT_COLOR[s] || '#E3C58F'}"><i></i>${SN(s).slice(0, 3)}<b>${st[s]}</b></span>`).join('')}</div>
      <div class="bf-v" title="Énergie : se vide en travaillant, remonte avec le repos. Sous 30, les gains baissent et les scandales augmentent."><span>${ei}</span><div class="ag-bar"><i style="width:${pe}%;background:${ec}"></i></div><b style="color:${pe < 30 ? ec : 'var(--ink)'}">${en}/${emax}</b></div>
      <div class="bf-v" title="Humeur : influence le score des prestations. De 40 à 60 : gains −20 %, scandales ×1,5. Sous 40 : −35 %, scandales ×2, débauchage possible. Perd 5 par semaine (jusqu'à 50)."><span>${hi}</span><div class="ag-bar"><i style="width:${clampPct(hu)}%;background:${hc}"></i></div><b style="color:${hu <= 60 ? hc : 'var(--ink)'}">${hu}</b></div>${(typeof CWProg === 'undefined' || CWProg.has('vie')) ? (() => { const L = A().loyaute(id); const lc = L < 25 ? '#EE8A97' : L < 50 ? '#F0B27A' : '#9CC9AE'; return `<div class="bf-v" title="Loyauté : son attachement à l'agence. Sous 25, une rivale peut la débaucher ; au-dessus de 70, elle ne partira pas. Tes choix dans les évènements de vie privée la font évoluer."><span>🤝</span><div class="ag-bar"><i style="width:${clampPct(L)}%;background:${lc}"></i></div><b style="color:${L < 50 ? lc : 'var(--ink)'}">${L}</b></div>`; })() : ''}${A().contratDe(id) ? `<div class="sb" style="color:var(--gold)">🔒 Sous contrat · encore ${A().contratDe(id).restantes} sem.</div>` : ''}${indispo ? `<div class="sb" style="color:#EE8A97">🚫 Indisponible jusqu'à la semaine ${mq.indispoJusqua}</div>` : ''}`;
  }
  const RAR_COL = { common: '#B9ADCB', uncommon: '#9CC9AE', rare: '#7FD0E0', epic: '#C69CF0', legendary: '#E3C58F', mythic: '#EE8A97' };

  const tenueNom = id => { const L = (CWGameState.getTenues ? CWGameState.getTenues() : null) || (window.CWCaracteres && CWCaracteres.TENUES_DEFAUT) || []; const t = (Array.isArray(L) ? L : Object.values(L)).find(x => x.id === id); return t ? `${t.icon || ''} ${t.name}` : id; };
  const caracNom = st => SN(st);
  function _duoTxt(o, id) {
    const a = A().ensure(); const o2 = a.offres.find(x => x.duoId === o.duoId && x.id !== o.id); const w = o2 && a.planning[o2.id];
    if (!w) return '· seule : gains −30 %, remplis la 2e place';
    if (!id || w === id) return `· avec ${esc(name(w))}`;
    const e = A().entente(id, w); return `· ${esc(name(id))} &amp; ${esc(name(w))} : <b class="${e.niveau === 'tension' ? 'ag-bad' : e.niveau === 'synergie' ? 'ag-ok' : ''}">${e.label} ${e.pct > 0 ? '+' : ''}${Math.round(e.pct * 100)} %</b>`;
  }
  function _clientBadge(o) {
    const c = A().clientsInfo().find(x => x.name === o.client); if (!c) return o.client ? esc(o.client) : '';
    const fid = (typeof CWProg === 'undefined' || CWProg.has('clients'));
    const ct = A().contactDe(o);
    return `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="font-size:1.05rem">${c.icon}</span><b style="color:var(--text)">${esc(c.name)}</b>${fid ? `<span class="ag-cl">${esc(c.label)}${c.bonus ? ' · +' + c.bonus + ' %' : ''}</span>` : ''}${o.vip ? ' <span class="ag-cl vip">⭐ VIP</span>' : ''}</div>${ct ? `<div style="font-size:.72rem;margin-top:1px">👤 ${esc(ct.name)} <span style="opacity:.7">· ${esc(ct.role)}</span></div>` : ''}`;
  }
  function _clientGouts(o, id) {
    const c = A().clientsInfo().find(x => x.name === o.client); if (!c) return '';
    const inst = id && CWGameState.getPlayerChar(id); const def = inst && CWGameState.getCharDef(inst.charId); const k = def && window.CWCaracteres ? CWCaracteres.of(def) : null;
    const g = c.gouts; const rows = [];
    rows.push(g.tags === undefined ? '<div class="tg" style="color:var(--dim)">🔒 Goûts de la maison à découvrir</div>'
      : `<div class="tg">🏷️ La maison aime : ${g.tags.map(n => { const mine = def && (def.tags || []).some(t => ((CWGameState.get().tags || []).find(x => x.id === t) || {}).name === n); return mine ? `<b style="color:var(--ok)">${esc(n)} ✔</b>` : esc(n); }).join(', ')} <span style="opacity:.75">(+3 %)</span></div>`);
    if (g.tenue !== undefined) rows.push(`<div class="tg">👗 Tenue : <b>${esc(tenueNom(g.tenue))}</b></div>`); 
    if (g.caractere !== undefined) rows.push(`<div class="tg">🎭 Aime : <b>${esc(caracNom(g.caractere))}</b>${k && k.aimee === g.caractere ? ' <span class="ag-ok">✔</span>' : ''}</div>`);
    return rows.join('');
  }
  function _mondeCard() {
    const m = A().monde && A().monde(); if (!m) return ''; const e = m.evt;
    const im = window.CW_MONDE_IMG && CW_MONDE_IMG[e.id]; return `<div class="bf-evt monde ${e.type}">${im ? `<img class="bf-im" src="${im}" alt="" onerror="this.remove()">` : ''}<div class="ic">${e.icon}</div><div><div class="ag-lbl">Actualité du monde · ${m.restantes > 1 ? 'encore ' + m.restantes + ' sem.' : 'dernière semaine'}</div><h4 class="ag-h">${esc(e.name)}</h4><div class="ds">${esc(e.desc)}</div></div></div>`;
  }
  function _rivOpsCard() {
    const L = (A().opsRivales && A().opsRivales()) || []; if (!L.length) return '';
    const im = window.CW_RIV_IMG && CW_RIV_IMG[L[0].type]; return `<div class="bf-evt monde neg">${im ? `<img class="bf-im" src="${im}" alt="" onerror="this.remove()">` : ''}<div class="ic">⚔️</div><div><div class="ag-lbl">Concurrence active</div>${L.map(o => `<div class="ds"><b>${o.icon} ${esc(o.rivNom)}</b> · ${esc(o.nom)}${o.famNom ? ' (' + esc(o.famNom) + ')' : ''} · ${o.restantes} sem.</div>`).join('')}<div class="ds" style="opacity:.7">Riposte possible depuis le classement des rivales.</div></div></div>`;
  }
  function _mondeChip() {
    const m = A().monde && A().monde(); if (!m) return ''; const e = m.evt;
    return `<span class="ag-sai monde ${e.type}" title="${esc(e.name + ' — ' + e.desc)}">${e.icon} ${esc(e.name)}</span>`;
  }
  function _saisonChip() {
    const s = A().saison(); const e = s.evt;
    if (s.etat === 'actif') return `<button class="ag-sai on" id="ag-cal" title="${esc(e.desc)}">${e.icon} ${esc(e.name)} <small>${s.restantes > 1 ? 'encore ' + s.restantes + ' sem.' : 'dernière semaine'}</small></button>`;
    if (s.etat === 'annonce') return `<button class="ag-sai" id="ag-cal" title="${esc(e.desc)}">⏳ Bientôt : ${e.icon} ${esc(e.name)}</button>`;
    return `<button class="ag-sai" id="ag-cal" title="Calendrier">📅 Calendrier</button>`;
  }
  function _calHtml() {
    const L = A().calendrier(); const cur = A().saison();
    const cards = L.map((e, n) => `<div class="ag-cli ${e.courant ? 'cur' : ''}" style="animation-delay:${n * 50}ms"><div class="lh"><div class="lic">${e.icon}</div><div style="min-width:0"><div class="nm">${esc(e.name)}</div><div class="ag-hint" style="font-size:.7rem">${e.courant ? '<b style="color:var(--gold)">En cours</b>' : e.annonce ? '<b style="color:var(--warn)">Annoncé : semaine prochaine</b>' : e.dans === 0 ? 'Cette semaine' : 'Dans ' + e.dans + ' semaine' + (e.dans > 1 ? 's' : '')}</div></div></div><div style="font-size:.78rem">${esc(e.desc)}</div></div>`).join('');
    return `<div class="ag-modal" id="ag-modal"><div class="ag-box eq"><div class="eh"><div><div class="ag-lbl">Saisons</div><h3 class="ag-h">Temps forts de l'année</h3></div><div class="es"><button class="ag-xb" id="ag-cal-ok" title="Fermer">✕</button></div></div>
      <div class="ag-hint" style="font-size:.76rem;flex:none">Les temps forts suivent le calendrier de l'année (52 semaines, qui se répètent) : une semaine d'annonce, puis 2 ou 3 semaines de temps fort. Les offres concernées gagnent un prestige.</div>
      <div class="lgrid cgrid">${cards}</div></div></div>`;
  }
  function _clientsHtml() {
    const L = A().clientsInfo(); const a = A().ensure();
    const cards = L.map((c, n) => { const pct = c.prochain ? Math.round((c.fid - c.seuil) / (c.prochain - c.seuil) * 100) : 100; const g = c.gouts;
      const lock = !c.dispo ? `<div class="ag-hint" style="font-size:.72rem">🔒 Apparaît au niveau d'agence ${c.min}</div>` : '';
      const ctl = c.dispo ? `<div class="cc">${c.contacts.map(p => `<div title="${esc(p.role)}">👤 <b>${esc(p.name.split(' ')[0])}</b> <span class="ok">♥ ${esc(p.aime || '—')}</span> <span class="no">✕ ${esc(p.deteste || '—')}</span></div>`).join('')}</div>` : '';
      const gt = c.dispo ? `<div class="cg">${g.tags === undefined ? '🏷️ ???' : '🏷️ ' + esc(g.tags.join(', '))} ${g.tenue === undefined ? '👗 ???' : esc(tenueNom(g.tenue))} ${g.caractere === undefined ? '🎭 ???' : '🎭 ' + esc(caracNom(g.caractere))}</div>` : '';
      return `<div class="ag-cli ${c.dispo ? '' : 'lk'} ${c.boude ? 'bd' : ''}" style="animation-delay:${n * 40}ms"><div class="lh"><div class="lic">${c.icon}</div><div style="min-width:0"><div class="nm">${esc(c.name)}</div><div class="ag-hint" style="font-size:.72rem">${esc(A().FAMILLES[c.fam].name)} · ${esc(c.label)}${c.bonus ? ' · gains +' + c.bonus + ' %' : ''}</div></div>${c.vip ? '<span class="ag-cl vip" style="margin-left:auto">⭐ VIP</span>' : ''}</div>
        ${c.dispo ? `<div class="fb"><i style="width:${pct}%"></i></div><div class="ag-hint" style="font-size:.68rem">Fidélité ${c.fid}${c.prochain ? ' / ' + c.prochain : ' (max)'}</div>` : ''}${gt}
        ${ctl}${c.boude ? `<div class="ag-bad" style="font-size:.74rem">😠 Fâché jusqu'à la semaine ${c.boude}</div>` : ''}${lock}</div>`; }).join('');
    return `<div class="ag-modal" id="ag-modal"><div class="ag-box eq"><div class="eh"><div><div class="ag-lbl">Relations</div><h3 class="ag-h">Clients de l'agence</h3></div><div class="es"><button class="ag-xb" id="ag-clients-ok" title="Fermer">✕</button></div></div>
      <div class="ag-hint" style="font-size:.76rem;flex:none">Chaque prestation réussie renforce la fidélité. Au niveau Partenaire, un client te réserve une offre VIP chaque semaine. Un scandale majeur le fâche pour 3 semaines.</div>
      <div class="lgrid cgrid">${cards}</div></div></div>`;
  }

  function _rivalesHtml() {
    const L = A().classement(); const a = A().ensure(); const max = Math.max(...L.map(x => x.renommee), 1); const k = A().semainesAvantClassement();
    const rows = L.map((x, n) => `<div class="ag-rk ${x.joueur ? 'me' : ''}" style="animation-delay:${n * 70}ms"><div class="rg">${x.rang}</div><div class="lic">${x.icon}</div>
      <div class="rb"><div class="rt"><b>${esc(x.name)}</b><span>${esc(x.tagline)}${x.fam ? ' · ' + esc(A().FAMILLES[x.fam].name) : ''}</span>${(() => { const v = !x.joueur && typeof CWProg !== 'undefined' && CWProg.vitrine(x.id); return v ? `<span style="color:var(--gold)">⭐ Mannequin phare : ${esc(v.name)} (${esc(v.rarityName)})${v.locked ? ' · hors de portée 🔒' : ''}</span>` : ''; })()}</div><div class="fb"><i style="width:${Math.round(x.renommee / max * 100)}%;${x.joueur ? '' : 'background:linear-gradient(90deg,#8A7BA6,#B9ADCB)'}"></i></div></div><div class="rn">${fmt(x.renommee)}</div>${x.joueur ? '' : (() => { const d = A().riposteDispo(x.id); const ops = A().opsRivales().filter(o => o.rival === x.id); return `<button class="ag-btn rip" data-rip="${x.id}" ${d ? 'disabled' : ''} title="Campagne de presse : −8 % de renommée pour elle, ses opérations s'arrêtent">${d ? '⏳ ' + d + ' sem.' : '🗞️ Riposter · 🌟 ' + A().coutRiposte()}</button>${ops.length ? `<div class="rops">${ops.map(o => `<span title="${esc(o.nom)}">${o.icon} ${esc(o.nom)} · ${o.restantes} sem.</span>`).join('')}</div>` : ''}`; })()}</div>`).join('');
    const R = A().RECOMPENSES.map((r, i) => `<div class="ln"><span>${['🥇 1re', '🥈 2e', '🥉 3e'][i]}</span><b>${r.or ? '🪙 ' + fmt(r.or) + ' · ' : ''}🌟 ${r.rep}</b></div>`).join('');
    const vols = a.offres.filter(o => o.volee).length;
    return `<div class="ag-modal" id="ag-modal"><div class="ag-box eq"><div class="eh"><div><div class="ag-lbl">Concurrence</div><h3 class="ag-h">Classement des agences</h3></div><div class="es"><span class="ag-pill">Prochain classement : <b>${k} sem.</b></span><button class="ag-xb" id="ag-rivales-ok" title="Fermer">✕</button></div></div>
      <div class="bbody" style="grid-template-columns:1fr 250px"><div class="bl-l" style="gap:7px">${rows}</div>
      <div class="bl-r" style="overflow:auto"><div class="ag-lbl">Récompenses mensuelles</div>${R}
        <div class="ag-hint" style="font-size:.76rem;margin-top:6px">Les rivales les plus fortes te piquent des offres en début de semaine${vols ? ` (${vols} cette semaine)` : ''}. Récupère-les contre de la réputation depuis la fiche de l'activité.</div>
        <div class="ag-hint" style="font-size:.76rem">Une mannequin démotivée peut être démarchée par une rivale puissante.</div>${(a.rivNews || []).length ? `<div class="ag-lbl" style="margin-top:8px">Dernières nouvelles</div>${a.rivNews.slice(0, 4).map(n => `<div class="rnews ${n.bon ? 'bon' : ''}"><span>${n.icon}</span><div><small>Sem. ${n.sem} · ${esc(n.nom)}</small><div>${esc(n.txt)}</div></div></div>`).join('')}` : ''}</div></div></div></div>`;
  }
  function _locauxHtml() {
    const L = A().locauxInfo(); const gold = player().currency.gold || 0;
    const cards = L.map((l, n) => { const pips = Array.from({ length: l.max }, (_, i) => `<i class="${i < l.niveau ? 'on' : ''}"></i>`).join('');
      let act; if (l.suivant == null) act = '<div class="lmax">Niveau maximal ✦</div>';
      else act = `<div class="lnx"><span>Niveau ${l.niveau + 1} :</span> ${esc(l.suivant)}</div><button class="ag-btn ${l.assezNiveau && l.assezOr ? 'go' : ''}" data-loc="${l.id}" ${l.assezNiveau && l.assezOr ? '' : 'disabled style="opacity:.5;cursor:not-allowed"'}>Améliorer · ${fmt(l.cout)} 🪙</button>${!l.assezNiveau ? `<div class="ag-hint" style="font-size:.7rem">Demande un niveau d'agence ${l.niveauRequis}</div>` : !l.assezOr ? '<div class="ag-hint" style="font-size:.7rem">Pas assez de pièces</div>' : ''}`;
      return `<div class="ag-loc ${_flashLoc === l.id ? 'buy' : ''}" style="animation-delay:${n * 70}ms"><div class="lh"><div class="lic">${l.icon}</div><div><div class="nm">${esc(l.name)}</div><div class="pips">${pips}</div></div></div>
        <div class="lcur">${l.niveau ? esc(l.actuel) : '<span style="color:var(--dim)">Pas encore construit</span>'}</div>${act}</div>`; }).join('');
    return `<div class="ag-modal" id="ag-modal"><div class="ag-box eq"><div class="eh"><div><div class="ag-lbl">Investissements</div><h3 class="ag-h">Locaux de l'agence</h3></div>
      <div class="es"><span class="ag-pill">🪙 <b>${fmt(gold)}</b></span><button class="ag-xb" id="ag-locaux-ok" title="Fermer">✕</button></div></div>
      <div class="ag-hint" style="font-size:.76rem;flex:none">Chaque niveau coûte aussi ${fmt(40)} 🪙 de charges par semaine, ajoutées au loyer.</div>
      <div class="lgrid">${cards}</div></div></div>`;
  }

  function _bilanHtml(b) {
    const a = A().ensure(); const net = b.gains - b.loyer - (b.salaires || 0);
    const res = { echec: 0, correct: 0, reussi: 0, superbe: 0 }; b.lignes.filter(l => l.kind === 'metier').forEach(l => res[l.resultat]++);
    const nres = Math.max(1, res.echec + res.correct + res.reussi + res.superbe);
    const RES = [['superbe', 'Superbes', '#E3C58F'], ['reussi', 'Réussis', '#9CC9AE'], ['correct', 'Corrects', '#B9ADCB'], ['echec', 'Échecs', '#EE8A97']];
    const mans = Object.entries(b.parMannequin).sort((x, y) => y[1].gain - x[1].gain);
    const cards = mans.map(([id, v], n) => `<div class="ag-bm" style="animation-delay:${200 + n * 90}ms" data-bk="${id}" title="Ouvrir son book"><div class="sqw">${sq(id)}${n === 0 && mans.length > 1 ? '<span class="tk">★ Meilleure</span>' : ''}</div>
      <div class="nm">${esc(name(id))}</div><div class="gg">+<span data-count="${Math.round(v.gain)}">0</span></div><div class="sb">${v.creneaux} activité${v.creneaux > 1 ? 's' : ''}</div></div>`).join('');
    const tn = (b.tenuesDebloquees || []).map(t => `<div class="ag-un"><div class="ic">${esc(t.icon || '👗')}</div><div><div class="ag-lbl">Nouvelle tenue</div><b>${esc(t.tenue)}</b><div class="ag-hint" style="font-size:.72rem">${esc(name(t.id))}</div></div></div>`).join('');
    const tro = b.collec ? (b.collec.trophees || []).map(t => `<div class="ag-un"><div class="ic">${esc(t.ic)}</div><div><div class="ag-lbl">Trophée · palier ${t.palier}</div><b>${esc(t.nom)}</b><div class="ag-hint" style="font-size:.72rem">${esc(t.txt)}${t.or ? ' · +' + fmt(t.or) : ''}${t.tenues ? ' · 🎁 ' + (t.tenues > 1 ? t.tenues + ' tenues' : 'une tenue') + ' à choisir dans la Collection' : ''}</div></div></div>`).join('') + (b.collec.images ? `<div class="ag-un"><div class="ic">🖼️</div><div><div class="ag-lbl">Compendium</div><b>${b.collec.images} nouvelle${b.collec.images > 1 ? 's' : ''} illustration${b.collec.images > 1 ? 's' : ''}</b><div class="ag-hint" style="font-size:.72rem">À retrouver dans la Collection.</div></div></div>` : '') : '';
    const rel = (b.relations || []).map(r => `<div class="ag-un"><div class="ic">${r.monte ? '💞' : '💔'}</div><div><div class="ag-lbl">${r.monte ? 'Relation renforcée' : 'Relation en baisse'}</div><b>${esc(name(r.id))} · ${esc(r.nom)}</b><div class="ag-hint" style="font-size:.72rem">${r.bonus ? '+' + r.bonus + ' % de gains' : 'plus de bonus d\'affection'}</div></div></div>`).join('');
    const ctr = (b.contratsNouveaux || []).map(t => `<div class="ag-un"><div class="ic">📝</div><div><div class="ag-lbl">Contrat signé</div><b>${esc(name(t.id))}</b><div class="ag-hint" style="font-size:.72rem">${esc((A().METIER_BY_ID[t.metier] || {}).name || '')} · ${t.semaines} semaines</div></div></div>`).join('') + (b.contratsTermines || []).map(t => `<div class="ag-un"><div class="ic">🏁</div><div><div class="ag-lbl">Contrat terminé</div><b>${esc(name(t.id))}</b><div class="ag-hint" style="font-size:.72rem">${esc((A().METIER_BY_ID[t.metier] || {}).name || '')} · ${t.semaines} semaines · de nouveau disponible</div></div></div>`).join('');
    const fx = e => { const c = []; if (e.or) c.push(`💰${e.or > 0 ? '+' : '−'}${fmt(Math.abs(e.or))}`); if (e.rep) c.push(`🌟${e.rep > 0 ? '+' : ''}${e.rep}`); if (e.energie) c.push(`⚡${e.energie > 0 ? '+' : ''}${e.energie}`); if (e.humeur) c.push(`💜${e.humeur > 0 ? '+' : ''}${e.humeur}`); if (e.humeurAutre) c.push(`💜 l'autre ${e.humeurAutre > 0 ? '+' : ''}${e.humeurAutre}`);
      if (e.stat) c.push(`${e.stat.val > 0 ? '▲' : '▼'}${SN(e.stat.stat)} ${e.stat.val > 0 ? '+' : ''}${e.stat.val}`); if (e.indispo) c.push(`🚫${e.indispo} sem.`); if (e.loyaute) c.push(`🤝${e.loyaute > 0 ? '+' : ''}${e.loyaute}`); return c.join(' · '); };
    const sc = b.scandales.map(s => `<div class="ag-sc ${s.gravite}"><div><b>${esc(name(s.id))}</b> · ${esc(s.lieu || (A().METIER_BY_ID[s.metier] || {}).name || '')}${s.issue ? `<small>« ${esc(s.issue.label)} »${fx(s.issue.effets) ? ' · ' + fx(s.issue.effets) : ''}</small>` : ''}</div><span>${s.gravite}</span></div>`).join('');
    const ch = (b.chances || []).map(s => `<div class="ag-sc chance"><div><b>${esc(name(s.id))}</b> · ${esc(s.scenario.titre)}${s.issue ? `<small>« ${esc(s.issue.label)} »${fx(s.issue.effets) ? ' · ' + fx(s.issue.effets) : ''}</small>` : ''}</div><span>✨</span></div>`).join('');
    const vi = (b.vies || []).map(s => `<div class="ag-sc chance"><div><b>${esc(name(s.id))}</b> · ${esc(s.scenario.titre)}${s.issue ? `<small>« ${esc(s.issue.label)} »${fx(s.issue.effets) ? ' · ' + fx(s.issue.effets) : ''}</small>` : ''}</div><span>💬</span></div>`).join('');
    const cl = (b.clients || []).map(x => `<div class="ag-sc chance"><div><b>${esc(x.icon)} ${esc(x.name)}</b>${x.monte ? `<small style="color:var(--gold)">⬆ Devient « ${esc(x.label)} »</small>` : `<small>${esc(x.label)} · fidélité ${x.fid}</small>`}</div><span style="color:${x.delta < 0 ? 'var(--bad)' : 'var(--ok)'}">${x.delta > 0 ? '+' : ''}${x.delta}</span></div>`).join('');
    const cast = b.casting && CWGameState.get().player.currentCasting;
    return `<div class="ag-modal" id="ag-modal"><div class="ag-box bl">
      <div class="bh"><div><div class="ag-lbl">Semaine ${b.semaine}</div><h3 class="ag-h">Bilan de la semaine</h3></div>
        <div class="net"><span class="ag-lbl">Gain net</span><b class="ag-h ${net < 0 ? 'ag-bad' : ''}">${net >= 0 ? '+' : '−'}<span data-count="${Math.abs(Math.round(net))}">0</span></b></div></div>
      <div class="bpills"><div class="ag-pill2"><span>Gains</span><b class="${b.gains < 0 ? 'ag-bad' : ''}">${b.gains < 0 ? '−' : '+'}${fmt(Math.abs(b.gains))}</b></div><div class="ag-pill2"><span>Réputation</span><b class="${b.reputation < 0 ? 'ag-bad' : 'ag-ok'}">${b.reputation >= 0 ? '+' : ''}${b.reputation}</b></div>
        <div class="ag-pill2"><span>Loyer</span><b class="${b.loyerImpaye ? 'ag-bad' : ''}">−${fmt(b.loyer)}${b.loyerImpaye ? ' (impayé !)' : ''}</b></div>${b.dette > 0 ? `<div class="ag-pill2"><span>Dette</span><b class="ag-bad">${fmt(b.dette)} / ${fmt(b.detteLimite)}</b></div>` : ''}<div class="ag-pill2"><span>Salaires</span><b class="${b.loyerImpaye ? 'ag-bad' : ''}">−${fmt(b.salaires || 0)}</b></div>${(typeof CWProg === 'undefined' || CWProg.has('rivales')) ? `<div class="ag-pill2"><span>Agence · classement</span><b>Niv. ${b.niveau} · ${b.rang || '–'}<sup style="font-size:.6em">${b.rang === 1 ? 're' : 'e'}</sup>/${b.nbAgences || 6}${b.rangAvant && b.rang !== b.rangAvant ? ` <span class="${b.rang < b.rangAvant ? 'ag-ok' : 'ag-bad'}">${b.rang < b.rangAvant ? '▲' : '▼'}</span>` : ''}</b></div>` : `<div class="ag-pill2"><span>Agence</span><b>Niv. ${b.niveau}</b></div>`}</div>
      <div class="bbody"><div class="bl-l"><div class="ag-lbl">Résultats des activités</div>
        <div class="rbar">${RES.map(([k, l, c]) => res[k] ? `<i style="flex:${res[k]};background:${c}" title="${l}">${res[k]}</i>` : '').join('')}</div>
        <div class="rleg">${RES.map(([k, l, c]) => `<span><u style="background:${c}"></u>${l} <b>${res[k]}</b></span>`).join('')}</div>
        ${tn ? `<div class="ag-lbl" style="margin-top:6px">Tenues débloquées</div>${tn}` : ''}${tro ? `<div class="ag-lbl" style="margin-top:6px">Collection</div>${tro}` : ''}${rel ? `<div class="ag-lbl" style="margin-top:6px">Relations</div>${rel}` : ''}${ctr ? `<div class="ag-lbl" style="margin-top:6px">Contrats</div>${ctr}` : ''}${(b.rivNews || []).length ? `<div class="ag-lbl" style="margin-top:6px">Concurrence</div>${b.rivNews.map(n => `<div class="rnews ${n.bon ? 'bon' : ''}"><span>${n.icon}</span><div><small>${esc(n.nom)}</small><div>${esc(n.txt)}</div></div></div>`).join('')}` : ''}${b.monde ? `<div class="ag-lbl" style="margin-top:6px">Actualité du monde</div><div class="ag-un"><div class="ic">${b.monde.icon}</div><div><b>${esc(b.monde.name)}</b><div class="ag-hint" style="font-size:.72rem">${esc(b.monde.desc)}${b.monde.charge ? ` · ${b.monde.charge > 0 ? 'charges +' : 'aide −'}${fmt(Math.abs(b.monde.charge))}` : ''}${b.monde.humeur ? ` · humeur ${b.monde.humeur}` : ''}</div></div></div>` : ''}
        ${b.classement ? `<div class="ag-un"><div class="ic">${['🥇', '🥈', '🥉'][b.classement.rang - 1] || '🏁'}</div><div><div class="ag-lbl">Classement mensuel</div><b>${b.classement.rang}${b.classement.rang === 1 ? 're' : 'e'} place</b><div class="ag-hint" style="font-size:.72rem">${b.classement.or || b.classement.rep ? (b.classement.or ? '🪙 +' + fmt(b.classement.or) + ' · ' : '') + '🌟 +' + b.classement.rep : 'Pas de récompense ce mois-ci'}</div></div></div>` : ''}
        ${cl ? `<div class="ag-lbl" style="margin-top:6px">Clients</div>${cl}` : ''}
        ${vi ? `<div class="ag-lbl" style="margin-top:6px">Vie privée</div>${vi}` : ''}
        ${ch ? `<div class="ag-lbl" style="margin-top:6px">Bonnes surprises</div>${ch}` : ''}
        ${b.dette > 0 ? `<div class="ag-sc majeur" style="margin-top:6px"><div><b>⚠ Trésorerie dans le rouge</b><small>Dette de ${fmt(b.dette)} (limite ${fmt(b.detteLimite)}) · faillite dans ${Math.max(0, A().CONFIG.faillite.semainesMax - b.fauche)} semaine${A().CONFIG.faillite.semainesMax - b.fauche > 1 ? 's' : ''} si elle n'est pas remboursée${b.interets ? ` · intérêts +${fmt(b.interets)}` : ''}</small></div></div>` : ''}
        ${sc ? `<div class="ag-lbl" style="margin-top:6px">Scandales</div>${sc}` : ''}
        ${cast ? `<div class="ag-cast">🎬<div><b>Le Grand Casting est ouvert !</b><div class="ag-hint" style="font-size:.72rem">De nouvelles mannequins t'attendent.</div></div><button class="ag-btn gold" id="ag-to-casting">Y aller</button></div>` : ''}</div>
        <div class="bl-r"><div class="ag-lbl">Gains par mannequin</div><div class="bgrid">${cards || '<div class="ag-hint">Aucune activité cette semaine : tout le monde s\'est reposé.</div>'}</div></div></div>
      <div class="bf"><button class="ag-btn go" id="ag-bilan-ok">Semaine suivante</button></div></div></div>`;
  }

  // ─── ACTIONS ───────────────────────────────────────────────────────────────
  function _bind(el) {
    const q = (s, f) => el.querySelectorAll(s).forEach(f);
    const a0 = () => A().ensure();
    el.querySelector('#ag-back')?.addEventListener('click', () => { _recap = false; CWGameUI.showScreen('hub'); });
    q('[data-j]', n => n.addEventListener('click', () => { _jour = +n.dataset.j; _offre = null; render(); }));
    q('.ag-o[data-o]', n => n.addEventListener('click', e => { e.stopPropagation(); const a = a0(); const id = n.dataset.o;
      if (_recap) { const who = a.planning[id]; if (who) _pm = who; render(); return; }
      if (_offre === id) { _offre = null; render(); return; }
      _offre = id; const o = a.offres.find(x => x.id === id); _pm = a.planning[id] || _bestFor(o, a) || _pm || a.actifs[0]; render(); }));
    el.querySelector('.ag-mid')?.addEventListener('click', e => { if (_recap || e.target.closest('[data-o],[data-pm],[data-j]')) return; if (_offre) { _offre = null; render(); } });
    q('[data-tnw]', n => n.addEventListener('click', () => { const o = a0().offres.find(x => x.id === _offre); if (!o) return; const cur = A().tenueChoisie(_pm, o.jour) || (A().tenuePortee(_pm, o) || {}).id || 'base';
      const r = A().choisirTenueSemaine(_pm, cur); _toast(r.error === 'verrou' ? '🔒 Tenues verrouillées pour la semaine.' : 'Tenue appliquée à toute la semaine.'); render(); }));
    q('[data-tn]', n => n.addEventListener('click', () => { const o = a0().offres.find(x => x.id === _offre); if (!o) return;
      const r = A().choisirTenue(_pm, o.jour, n.dataset.tn, o.long ? o.jours : 1); if (r.error) _toast(r.error === 'verrou' ? '🔒 Tenues verrouillées pour la semaine.' : 'Tenue pas encore débloquée : survole-la pour voir les conditions.'); render(); }));
    q('[data-book]', n => { let t = null, done = false; const go = () => { done = true; if (window.CWBook) CWBook.open(n.dataset.book); };
      n.addEventListener('pointerdown', () => { done = false; t = setTimeout(go, 450); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => n.addEventListener(ev, () => clearTimeout(t)));
      n.addEventListener('click', () => { if (!done) go(); }); });
    q('[data-pm]', n => n.addEventListener('click', () => { _pm = n.dataset.pm; render(); }));
    el.querySelector('#ag-envoyer')?.addEventListener('click', () => {
      const r = A().assigner(_pm, _offre); if (r.error) { _toast(ERR[r.error] || 'Impossible.'); return; }
      _toast(`${name(_pm)} est envoyée.`); _offre = null; render();
    });
    el.querySelector('#ag-retirer')?.addEventListener('click', () => { const oo = a0().offres.find(x => x.id === _offre); if (oo && oo.lock) { _toast('Contrat en cours : elle est engagée jusqu\'à son terme.'); return; } A().retirer(_offre); _offre = null; render(); });
    el.querySelector('#ag-vider')?.addEventListener('click', () => { A().viderPlanning(); _offre = null; render(); });
    el.querySelector('#ag-equipe')?.addEventListener('click', () => { _equipe = true; render(); });
    el.querySelector('#ag-brief')?.addEventListener('click', () => { _brief = true; render(); });
    q('[data-btab]', n => n.addEventListener('click', () => { _briefTab = n.dataset.btab; render(); }));
    q('[data-tw]', n => n.addEventListener('click', () => { const r = A().choisirTenueSemaine(n.dataset.tid, n.dataset.tw); if (r.error) _toast(r.error === 'verrou' ? '🔒 Tenues verrouillées pour la semaine.' : 'Tenue pas encore débloquée : survole-la pour voir les conditions.'); render(); }));
    el.querySelector('#ag-evt-ok')?.addEventListener('click', () => { _evt = false; if (_briefApres) _brief = true; render(); });
    ['#ag-brief-ok', '#ag-brief-go'].forEach(sel => el.querySelector(sel)?.addEventListener('click', () => { _brief = false; if (_briefOk(a0())) A().verrouillerEquipe(); render(); }));
    q('[data-be]', n => n.addEventListener('click', () => _toggleEquipe(n.dataset.be)));
    el.querySelector('#ag-cal')?.addEventListener('click', () => { _cal = true; render(); });
    el.querySelector('#ag-cal-ok')?.addEventListener('click', () => { _cal = false; render(); });
    el.querySelector('#ag-rivales')?.addEventListener('click', () => { _rivales = true; render(); });
    el.querySelectorAll('[data-rip]').forEach(b => b.addEventListener('click', () => { const r = A().riposter(b.dataset.rip); if (r.error) { _toast(r.error === 'reputation' ? `Il te faut ${r.cout} de réputation.` : r.error === 'delai' ? `Disponible dans ${r.reste} sem.` : 'Impossible.'); return; } _toast(`Riposte réussie : −${r.perte} de renommée pour elle${r.stoppees ? ', opérations stoppées' : ''} (−${r.cout} 🌟)`); render(); }));
    el.querySelector('#ag-rivales-ok')?.addEventListener('click', () => { _rivales = false; render(); });
    el.querySelector('#ag-recup')?.addEventListener('click', () => { const r = A().recupererOffre(_offre); if (r.error) { _toast(r.error === 'reputation' ? `Il te faut ${r.cout} de réputation.` : 'Impossible.'); return; } _toast(`Activité récupérée (−${r.cout} 🌟)`); render(); });
    el.querySelector('#ag-clients')?.addEventListener('click', () => { _clients = true; render(); });
    el.querySelector('#ag-clients-ok')?.addEventListener('click', () => { _clients = false; render(); });
    el.querySelector('#ag-locaux')?.addEventListener('click', () => { _locaux = true; _flashLoc = null; render(); });
    el.querySelector('#ag-locaux-ok')?.addEventListener('click', () => { _locaux = false; render(); });
    q('[data-loc]', n => n.addEventListener('click', () => { const r = A().ameliorerLocal(n.dataset.loc); if (r.error) { _toast(r.error === 'or' ? 'Pas assez de pièces.' : r.error === 'niveau' ? `Niveau d'agence ${r.requis} requis.` : 'Impossible.'); return; } _flashLoc = n.dataset.loc; render(); _toast('Local amélioré !'); }));
    ['#ag-equipe-ok', '#ag-equipe-ok2'].forEach(sel => el.querySelector(sel)?.addEventListener('click', () => { _equipe = false; render(); }));
    el.querySelector('#ag-modal')?.addEventListener('click', e => { if (e.target.id === 'ag-modal') { if (_equipe) { _equipe = false; render(); } else if (_locaux) { _locaux = false; render(); } else if (_clients) { _clients = false; render(); } else if (_rivales) { _rivales = false; render(); } else if (_cal) { _cal = false; render(); } } });
    q('[data-sort]', n => n.addEventListener('click', () => { _eqSort = n.dataset.sort; render(); }));
    q('[data-bk]', n => n.addEventListener('click', e => { e.stopPropagation(); if (window.CWBook) CWBook.open(n.dataset.bk); }));
    el.querySelector('#ag-to-casting')?.addEventListener('click', () => { _bilan = null; render(); CWGameUI.showScreen('casting'); });
    el.querySelector('#ag-casting')?.addEventListener('click', () => CWGameUI.showScreen('casting'));
    el.querySelectorAll('[data-count]').forEach(n => { const to = +n.dataset.count; const t0 = performance.now(); const dur = 900 + Math.min(900, to / 40);
      (function step(t) { const k = Math.min(1, (t - t0) / dur); n.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0); });
    q('[data-e]', n => n.addEventListener('click', () => _toggleEquipe(n.dataset.e)));
    el.querySelector('#ag-recap')?.addEventListener('click', () => { _recap = true; _offre = null; if (_jour > 5) _jour = 0; render(); });
    el.querySelector('#ag-planning')?.addEventListener('click', () => { _recap = false; render(); });
    el.querySelector('#ag-go')?.addEventListener('click', () => {
      const a = a0();
      if (!Object.keys(a.planning).length && !confirm('Le planning est vide : toutes les mannequins se reposeront. Lancer quand même ?')) return;
      const b = A().lancerSemaine(); _offre = null; _recap = false; _jour = _jourDepart(); _bilan = null; render();
      if (window.CWSeq) CWSeq.play(b, { onDone: () => { _bilan = b; render(); } }); else { A().resoudreAuto(); _bilan = b; render(); }
    });
    el.querySelector('#ag-bilan-ok')?.addEventListener('click', () => { const tq = (_bilan && _bilan.tenuesDebloquees || []).slice(); _bilan = null; const aa = A().ensure(); _jour = _jourDepart(); _offre = null;
      if (tq.length) { _tnQ = tq; _tnSuivante(true); return; }
      if (_briefOk(aa) || A().annonceTempsFort()) _debutSemaine(aa); render(); });
    el.querySelector('#ag-tn-ok')?.addEventListener('click', () => _tnSuivante(false));
    el.querySelector('#ag-last')?.addEventListener('click', () => { A().resoudreAuto(); _bilan = a0().derniersResultats; render(); });
  }
  function _toggleEquipe(id) {
    const a = A().ensure(); if (A().equipeVerrouillee()) { _toast('🔒 Équipe verrouillée : on la compose avant le début de la semaine.'); return; } if (A().contratDe(id)) { _toast('Elle est sous contrat : elle reste dans l\'équipe jusqu\'à son terme.'); return; } const i = a.actifs.indexOf(id);
    if (i >= 0) { a.actifs.splice(i, 1); Object.keys(a.planning).forEach(o => { if (a.planning[o] === id) delete a.planning[o]; }); }
    else { if (a.actifs.length >= A().emplacements()) { _toast('Plus d\'emplacement : monte de niveau d\'agence.'); return; }
      a.actifs.push(id); if (!a.mannequins[id]) a.mannequins[id] = { energie: A().energieMax(id), humeur: 70, lassitude: 0, indispoJusqua: 0, semainesTravaillees: 0, reussites: {} }; }
    render();
  }

  /** Bandeau « Ouverture du GRAND CASTING » : apparaît au centre de l'écran, puis rétrécit et glisse jusqu'au bouton. */
  function annoncerCasting() {
    return new Promise(res => {
      try {
        const a = A().ensure(); const c = CWGameState.getPlayer().currentCasting; if (c) a.castingAnnonce = c.id;
        const btn = document.getElementById('ag-casting'); if (!btn || !window.gsap) return res();
        if (!document.getElementById('ag-cb-css')) { const s = document.createElement('style'); s.id = 'ag-cb-css'; s.textContent = `
          .ag-cb-ov{position:fixed;inset:0;z-index:9600;pointer-events:none;background:radial-gradient(ellipse at center,rgba(40,20,70,.55),rgba(8,4,18,.0) 70%)}
          .ag-cb{position:fixed;left:50%;top:50%;z-index:9601;pointer-events:none;white-space:nowrap;text-align:center;padding:22px 64px;border-radius:22px;font-family:'Red Hat Display','Figtree',sans-serif;
            background:linear-gradient(135deg,#2A1650,#4B1F66 45%,#2A1650);border:2px solid #F0D9A4;box-shadow:0 0 0 6px rgba(240,217,164,.18),0 0 70px rgba(240,217,164,.65),0 24px 60px rgba(0,0,0,.6);overflow:hidden}
          .ag-cb small{display:block;font:800 .78rem 'Figtree';letter-spacing:.5em;color:#F0D9A4}
          .ag-cb b{display:block;font-weight:900;font-size:clamp(1.6rem,4.6vw,3rem);letter-spacing:.06em;margin-top:4px;background:linear-gradient(180deg,#FFF3D2,#E3C58F 55%,#D4AC66);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 14px rgba(240,217,164,.55))}
          .ag-cb i{position:absolute;top:0;bottom:0;width:30%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);transform:translateX(-150%) skewX(-20deg)}`; document.head.appendChild(s); }
        const ov = document.createElement('div'); ov.className = 'ag-cb-ov';
        const el = document.createElement('div'); el.className = 'ag-cb'; el.innerHTML = '<small>✦ NOUVELLE ÉDITION ✦</small><b>OUVERTURE DU GRAND CASTING</b><i></i>';
        document.body.appendChild(ov); document.body.appendChild(el);
        gsap.set(el, { xPercent: -50, yPercent: -50, scale: .35, opacity: 0 });
        if (window.CWFX) { try { CWFX.sfx && CWFX.sfx('fanfare'); CWFX.burst(innerWidth / 2, innerHeight / 2, 'stars', 1.6); } catch (_) {} }
        const tl = gsap.timeline({ onComplete: () => { ov.remove(); el.remove(); res(); } });
        tl.to(el, { scale: 1, opacity: 1, duration: .55, ease: 'back.out(1.8)' })
          .to(el.querySelector('i'), { x: '620%', duration: .9, ease: 'power2.inOut' }, '-=.1')
          .to({}, { duration: .75 })
          .add(() => { const r = (document.getElementById('ag-casting') || btn).getBoundingClientRect(); const w = el.offsetWidth || 600;
            gsap.to(el, { x: r.left + r.width / 2 - innerWidth / 2, y: r.top + r.height / 2 - innerHeight / 2, scale: Math.max(.08, (r.width + 6) / w), duration: .95, ease: 'power3.inOut' });
            gsap.to(ov, { opacity: 0, duration: .8 });
            gsap.to(el, { opacity: 0, duration: .25, delay: .8 });
            const b = document.getElementById('ag-casting'); if (b) gsap.fromTo(b, { scale: 1 }, { scale: 1.22, duration: .22, delay: .85, yoyo: true, repeat: 1, ease: 'power2.out' });
            if (window.CWFX) setTimeout(() => { try { CWFX.burst(r.left + r.width / 2, r.top + r.height / 2, 'stars', .8); } catch (_) {} }, 850); })
          .to({}, { duration: 1.1 });
      } catch (e) { console.error('[Bandeau casting]', e); res(); }
    });
  }
  return { BUILD: 'contrats-g', annoncerCasting, render, openEquipe: () => { _brief = true; render(); }, focusDay: j => { _jour = j; _offre = null; _recap = false; render(); } };
})();
if (typeof window !== 'undefined') window.CWAgenceUI = CWAgenceUI;
