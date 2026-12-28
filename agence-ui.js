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
  & .ag-fm{width:236px;border:2px solid var(--gold);background:var(--card);animation:agSlideL .4s both}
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
  & .ag-en{display:flex;align-items:center;gap:7px;font-size:.7rem;color:var(--dim)}& .ag-en .ag-bar{flex:1}& .ag-en b{color:var(--ink);font-size:.72rem}
  & .ag-st{display:grid;grid-template-columns:1fr 1fr;gap:5px 10px;border-top:1px solid var(--line);padding-top:6px}
  & .ag-st>div{font-size:.7rem;color:var(--dim);display:flex;flex-direction:column;gap:2px}
  & .ag-st>div>span{display:flex;justify-content:space-between}& .ag-st b{color:var(--ink);font-size:.72rem}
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
  & .ag-acts{display:flex;align-items:center;gap:10px}
  & .ag-btn{border:1px solid #574575;background:transparent;color:var(--dim);border-radius:11px;padding:8px 16px;font-weight:600;font-size:.86rem;cursor:pointer;font-family:inherit;transition:transform .12s,border-color .15s,color .15s}
  & .ag-btn:hover{color:var(--ink);border-color:var(--dim)}& .ag-btn:active{transform:scale(.96)}
  & .ag-btn.gold{border-color:var(--gold);color:var(--gold)}
  & .ag-btn.go{position:relative;overflow:hidden;background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;border:0;font-family:'Red Hat Display','Figtree',sans-serif;font-weight:700;font-size:1.05rem;padding:10px 26px;border-radius:13px;box-shadow:0 0 22px rgba(227,197,143,.28)}
  & .ag-btn.go::after{content:'';position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:agShine 3.2s infinite}
  /* fenêtres */
  & .ag-modal{position:fixed;inset:0;background:rgba(10,6,20,.86);z-index:9000;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:24px;animation:agIn .25s both}
  & .ag-box{background:#1B1230;border:1px solid rgba(227,197,143,.5);border-radius:18px;padding:20px;max-width:720px;width:100%;animation:agPop .3s both}
  & .ag-top{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
  & .ag-pill{display:inline-block;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:.82rem}
  & table{width:100%;border-collapse:collapse;font-size:.82rem} & td,& th{padding:5px 8px;text-align:left;border-bottom:1px solid var(--line)}
  @media (max-height:640px){& .ag-fj{padding:7px 11px;gap:3px}& .ag-fj .big{font-size:1.15rem}& .ag-fj h3{font-size:1rem}& .ag-fj .sec{padding-top:3px;gap:1px}& .ag-send{padding:7px}& .ag-fj .ag-hint{font-size:.7rem;line-height:1.25}}
  /* équipe & bilan */
  & .ag-modal{align-items:center;padding:16px;backdrop-filter:blur(3px)}
  & .ag-box.eq,& .ag-box.bl{max-width:1040px;width:100%;max-height:calc(100vh - 32px);display:flex;flex-direction:column;gap:9px;padding:16px 20px;overflow:hidden;background:linear-gradient(135deg,#251A3D,#1B1230)}
  & .ag-box h3{margin:0;font-size:1.5rem;line-height:1.1}
  & .eh{display:flex;align-items:center;justify-content:space-between;gap:14px;flex:none}
  & .es{display:flex;align-items:center;gap:6px;margin-left:auto}
  & .ag-chipb{border:1px solid var(--line);background:rgba(33,23,54,.8);color:var(--dim);border-radius:99px;padding:4px 13px;font:600 .78rem 'Figtree',sans-serif;cursor:pointer}& .ag-chipb.on{border-color:var(--gold);color:var(--gold)}
  & .ag-xb{width:32px;height:32px;border-radius:50%;border:1px solid var(--line);background:transparent;color:var(--dim);cursor:pointer;font-size:1rem}& .ag-xb:hover{color:#fff;border-color:var(--gold)}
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
  & .bpills{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;flex:none}
  & .ag-pill2{background:rgba(33,23,54,.85);border:1px solid var(--line);border-radius:12px;padding:6px 12px;display:flex;flex-direction:column;animation:agIn .4s both}& .ag-pill2 span{font-size:.68rem;color:var(--dim)}& .ag-pill2 b{font-size:1.05rem}
  & .bbody{flex:1;min-height:0;display:grid;grid-template-columns:300px 1fr;gap:14px}
  & .bl-l,& .bl-r{min-height:0;display:flex;flex-direction:column;gap:6px;overflow:hidden}
  & .rbar{display:flex;height:22px;border-radius:99px;overflow:hidden;gap:2px}& .rbar i{display:flex;align-items:center;justify-content:center;font:700 .72rem 'Figtree',sans-serif;color:#150E24;font-style:normal;animation:agFill .9s both}
  & .rleg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.72rem;color:var(--dim)}& .rleg u{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px}& .rleg b{color:var(--ink)}
  & .ag-un{display:flex;align-items:center;gap:10px;border:1px solid var(--gold);border-radius:12px;padding:7px 10px;background:linear-gradient(90deg,rgba(227,197,143,.2),rgba(227,197,143,.04));animation:agPulse 1.8s 3}& .ag-un .ic{font-size:1.6rem}
  & .ag-sc{display:flex;justify-content:space-between;font-size:.76rem;border-left:3px solid var(--warn);padding:2px 8px;background:rgba(33,23,54,.7);border-radius:6px}& .ag-sc.majeur{border-color:var(--bad)}& .ag-sc span{color:var(--dim)}
  & .ag-cast{display:flex;align-items:center;gap:10px;border:1px solid var(--gold);border-radius:12px;padding:8px 10px;background:rgba(227,197,143,.08);font-size:1.4rem;margin-top:auto}& .ag-cast div{flex:1;font-size:.82rem}& .ag-cast .ag-btn{padding:6px 12px}
  & .bgrid{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:9px;align-content:start;padding:2px}
  & .ag-bm{border:1px solid var(--line);border-radius:13px;background:var(--card);padding:5px;display:flex;flex-direction:column;gap:2px;cursor:pointer;animation:agPop .45s both}& .ag-bm .gg{font:700 1.15rem 'Red Hat Display','Figtree',sans-serif;color:var(--gold)}
  & .bf{flex:none;display:flex;justify-content:flex-end}
  @media (max-height:640px){& .net b{font-size:1.8rem}& .ag-box.eq,& .ag-box.bl{padding:10px 16px;gap:6px}& .ag-box h3{font-size:1.25rem}}
  @media (max-width:820px){& .bbody{grid-template-columns:1fr}}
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

  const ERR = { indisponible: 'Mannequin indisponible cette semaine.', prise: 'Activité déjà prise.', creneau: 'Déjà occupée sur ces heures.', stat: 'Stat insuffisante pour cette activité.', limite_jour: 'Maximum 6 h de travail par jour.', limite_semaine: 'Maximum 30 h de travail par semaine.', inactive: 'Mannequin non active.', offre: 'Activité introuvable.' };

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
  const COURT = { defile: 'Défilé', shooting: 'Shooting', pinup: 'Pin-up', maillot: 'Maillot', boudoir: 'Boudoir', clip: 'Clip', parfum: 'Parfum', court: 'Romance', suspense: 'Suspense', burlesque: 'Burlesque', cabaret: 'Cabaret', vip: 'Soirée VIP', live: 'Live', interview: 'Interview', egerie: 'Égérie', repas: 'Déjeuner' };
  const tagName = id => ((CWGameState.get().tags || []).find(t => t.id === id) || {}).name || id;
  const tenueImg = (id, o) => { const t = o && A().tenuePortee(id, o); return t && t.image ? t.image : null; };


  // ─── RENDU ─────────────────────────────────────────────────────────────────
  let _jour = 0;            // onglet de jour : 0..5, 6 = « plusieurs jours »
  let _recap = false;       // étape « récap par mannequin » avant validation
  const SHORTERR = { creneau: 'Occupée', indisponible: 'Indisponible', stat: 'Stat trop basse', limite_jour: 'Max 6 h/jour', limite_semaine: 'Max 30 h/sem.', inactive: 'Inactive', prise: '—', offre: '—' };
  /** Illustration carrée (recadrage « Vignette Collection » de l'admin). */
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
    const a = A().ensure(); const p = player();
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
          <span>Loyer <b>${A().CONFIG.loyerParNiveau * niv}</b>/sem.</span>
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
        <div class="ag-sum">${planifies} activité(s) planifiée(s) · gain estimé <b>≈ ${fmt(T.gains)}</b></div>
        <div class="ag-acts">
          ${a.derniersResultats ? '<button class="ag-btn" id="ag-last">Dernier bilan</button>' : ''}
          ${CWGameState.get().player.currentCasting ? '<button class="ag-btn gold" id="ag-casting">🎬 Grand Casting ✨</button>' : ''}
          <button class="ag-btn" id="ag-equipe">Équipe ${a.actifs.length}/${sl}</button>
          <button class="ag-btn" id="ag-vider">Vider</button>
          <button class="ag-btn gold" id="ag-auto">Auto-planifier</button>
          <button class="ag-btn go" id="ag-recap">Récap &amp; valider →</button>
        </div>`}
      </div>
      ${_equipe ? _equipeHtml(a) : ''}
      ${_bilan ? _bilanHtml(_bilan) : ''}`;
    _bind(el);
  }

  // ── Fiche mannequin (gauche, pleine hauteur)
  function _fmHtml(a, o) {
    const id = _pm; if (!id) return '<div class="ag-hint" style="padding:16px">Aucune mannequin active : ouvre « Équipe ».</div>';
    const inst = CWGameState.getPlayerChar(id); const def = CWGameState.getCharDef(inst.charId); const k = CWCaracteres.of(def || {});
    const R = CWCaracteres.RARETES[def.rarity] || CWCaracteres.RARETES.common; const st = A().stats(id), cap = A().statsCap(id);
    const mq = a.mannequins[id] || { energie: 0 }; const max = A().energieMax(id); const mt = o ? meta(o) : null; const used = mt ? mt.stats : [];
    const hon = A().tagsHonneur(a.semaine); const tags = (def.tags || []).slice(0, 5);
    const stRows = A().STAT_IDS.map(s => `<div class="${used.includes(s) ? 'hl' : ''}"><span>${SN(s)}<b>${st[s]}</b></span><i><u style="width:${clampPct(100 * st[s] / (cap[s] || 1))}%;background:${CWCaracteres.STAT_COLOR[s] || '#E3C58F'}"></u></i></div>`).join('');
    const im = o ? tenueImg(id, o) : null; const jj = o ? o.jour : Math.min(_jour, 5); const jH = A().heuresJour(id, jj), sH = A().heuresSemaine(id);
    let tenue = '';
    if (o && o.kind === 'metier') tenue = _tenuesHtml(a, o);
    else { const info = A().tenuesInfo(id); if (info.length) tenue = `<div><div class="ag-lbl" style="margin-bottom:4px">Tenues</div><div class="ag-tn">${info.map(t => `<span class="${t.debloquee ? '' : 'lock'}" title="${esc(t.debloquee ? t.def.name : t.prog.map(q => (q.ok ? '✔ ' : '✘ ') + q.label + ' (' + q.cur + '/' + q.req + ')').join('\n'))}">${t.debloquee ? '' : '🔒 '}${esc(t.def.icon || '')} ${esc(t.def.name)}</span>`).join('')}</div></div>`; }
    return `<div class="pt" data-book="${id}" title="Clique ou reste appuyé : le book de ${esc(name(id))}" style="cursor:pointer">${(im || portrait(id)) ? `<img key="${id}" src="${esc(im || portrait(id))}">` : '<div class="ph">👤</div>'}<div class="nm"><b class="ag-h">${esc(name(id))}</b><small>${stars({ common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 }[def.rarity])} ${esc(RAR[def.rarity] || '')}</small></div></div>
      <div class="bd">
        <div class="ag-kr">${k ? `<span class="k" title="${esc(String(k.passif && k.passif.desc || ''))}">${CWCaracteres.emblem(k.id, 18)} ${esc(k.name)}</span>` : ''}<span>Niv. ${inst.level || 1} / ${R.cap}</span></div>
        <div class="ag-en"><span>Énergie</span><div class="ag-bar"><i style="width:${clampPct(100 * mq.energie / max)}%;background:${mq.energie / max < .3 ? 'var(--bad)' : 'var(--ok)'}"></i></div><b>${Math.round(mq.energie)}/${max}</b></div>
        <div class="ag-en" title="Maximum ${A().CONFIG.maxHeuresJour} h par jour et ${A().CONFIG.maxHeuresSemaine} h par semaine"><span>Heures</span><b>Jour ${jH}/${A().CONFIG.maxHeuresJour} h</b><b style="margin-left:auto">Sem. ${sH}/${A().CONFIG.maxHeuresSemaine} h</b></div>
        <div class="ag-st">${stRows}</div>
        ${tags.length ? `<div class="ag-chips">${tags.map(t => `<span class="${hon.includes(t) ? 'hon' : ''}" title="${hon.includes(t) ? 'À l\'honneur cette semaine' : ''}">${esc(tagName(t))}</span>`).join('')}</div>` : ''}
        ${tenue}
      </div>`;
  }
  function _tenuesHtml(a, o) {
    const info = A().tenuesInfo(_pm); if (!info.length) return '';
    const cur = A().tenueChoisie(_pm, o.jour) || (A().tenuePortee(_pm, o) || {}).id || 'base';
    const b = (id, lbl, on, lock, tip) => `<button data-tn="${id}" class="${on ? 'on' : ''} ${lock ? 'lock' : ''}" title="${esc(tip || '')}">${lock ? '🔒 ' : ''}${lbl}</button>`;
    return `<div><div class="ag-lbl" style="margin-bottom:4px">Tenue du jour <span style="text-transform:none;font-weight:400;letter-spacing:0">(${JOURS[o.jour]}${o.long ? ' et suivants' : ''})</span></div><div class="ag-tn">${b('base', 'Base', cur === 'base', false, 'Aucun bonus de tenue')}${info.map(t => {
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
    if (who && o.kind === 'metier') return '+' + fmt(A().estimerOffre(who, o).gain);
    if (o.kind === 'formation') return '−' + o.cout;
    return '~' + fmt(mt.m.gain * (1 + (o.prestige || 1) * 0.1) * (o.long ? o.jours * 2.5 : o.duree / 2));
  }
  function _oHtml(o, a, style) {
    const mt = meta(o); const who = a.planning[o.id]; const sel = o.id === _offre; const small = !o.long && o.duree === 1;
    const nm = o.kind === 'formation' ? 'Formation' : (small ? (COURT[o.metier] || mt.name) : mt.name);
    const when = o.long ? `${JC[o.jour]} → ${JC[Math.min(5, o.jour + o.jours - 1)]}` : `${o.debut}h–${o.debut + o.duree}h`;
    return `<div class="ag-o ${small ? 's' : ''} ${who ? 'done' : ''} ${sel ? 'sel' : ''}" data-o="${o.id}" style="--fc:var(--f-${mt.fam});${style}" title="${esc(mt.name)} — ${when}">
      <b${who ? ' class="w"' : ''}>${esc(nm)}${o.tagsVoulus ? ' ★' : ''}${o.tagTabou ? ' ⚠' : ''}</b><div class="r"><span>${when}${o.long && o.client ? ' · ' + esc(o.client) : ''}</span><em>${_gainTxt(o, a)}</em></div>${who ? (portrait(who) ? `<img src="${esc(portrait(who))}">` : '<div class="ph">👤</div>') : ''}</div>`;
  }
  function _tabsHtml(a, cls) {
    return JC.map((j, i) => { const l = a.offres.filter(o => !o.long && o.jour === i); const d = l.filter(o => a.planning[o.id]).length;
      return `<div class="ag-tab ${_jour === i ? 'on' : ''}" data-j="${i}"><span class="ag-h">${j}</span><small class="${l.length && d === l.length ? 'full' : ''}">${d}/${l.length}</small></div>`; }).join('');
  }
  function _midHtml(a, o) {
    const longs = a.offres.filter(o2 => o2.long); const ld = longs.filter(o2 => a.planning[o2.id]).length;
    const tabs = `<div class="ag-tabs">${_tabsHtml(a)}<div class="ag-tab long ${_jour === 6 ? 'on' : ''}" data-j="6"><span>Plusieurs jours</span><small>${ld}/${longs.length}</small></div></div>`;
    let fr;
    if (_jour === 6) fr = `<div class="ag-longs">${longs.map(o2 => _oHtml(o2, a, '')).join('') || '<div class="ag-hint" style="grid-column:1/-1;text-align:center;padding-top:30px">Contrats de plusieurs jours : dès le niveau 3 de l\'agence.</div>'}</div>`;
    else {
      const list = a.offres.filter(o2 => !o2.long && o2.jour === _jour);
      const hrs = Array.from({ length: NH }, (_, i) => `<span style="${hAt(i)};padding-left:3px">${H0 + i}h</span>`).join('');
      fr = `<div class="ag-fr"><div class="ag-fh">${hrs}</div><div class="ag-fb"><div class="pz">Pause</div>${_lanes(list).map(({ o: x, k, n }) => _oHtml(x, a,
        `left:calc(${((x.debut - H0) / NH) * 100}% + 2px);width:calc(${(x.duree / NH) * 100}% - 4px);top:calc(${(k / n) * 100}% + 2px);height:calc(${100 / n}% - 4px)`)).join('')}
        ${list.length ? '' : '<div class="ag-empty">Aucune activité ce jour-là.</div>'}</div></div>`;
    }
    return `<section class="ag-mid">${tabs}${fr}<div class="ag-rg">${_rangeeHtml(a, o)}</div></section>`;
  }
  function _rangeeHtml(a, o) {
    if (!a.actifs.length) return '<div class="ag-hint">Aucune mannequin active : ouvre « Équipe ».</div>';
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
        const h = Object.entries(a.planning).filter(([, m]) => m === id).reduce((s, [oid]) => { const x = a.offres.find(z => z.id === oid); return s + (x ? (x.long ? x.jours * 9 : x.duree) : 0); }, 0);
        body = `<div class="ag-bar"><i style="width:${clampPct(100 * mq.energie / mx)}%;background:${mq.energie / mx < .3 ? 'var(--bad)' : 'var(--ok)'}"></i></div><span>${A().heuresSemaine(id)}/${A().CONFIG.maxHeuresSemaine} h</span>`;
        var dis = false;
      }
      return `<div class="ag-mc ${id === _pm ? 'on' : ''} ${dis ? 'dis' : ''}" data-pm="${id}" style="animation-delay:${i * 35}ms" title="${esc(name(id))}"><div class="pp">${sq(id)}</div><div class="n">${esc(name(id))}</div>${body}</div>`;
    }).join('');
    return `<div class="ag-lbl">${o ? `Qui envoyer sur « ${esc(mt.name)} » ?` : 'Ton équipe · clique sur une activité pour choisir qui l\'assure'}</div><div class="ag-cards">${cards}</div>`;
  }

  // ── Fiche métier (droite, pleine hauteur, au clic sur une activité)
  function _fjHtml(a, o, niv) {
    if (!o) {
      const seuils = A().CONFIG.seuilsRenommee; const next = seuils[niv] ?? null; const prev = seuils[niv - 1] || 0; const hon = A().tagsHonneur(a.semaine);
      return `<aside class="ag-fj empty"><div class="ag-lbl">Semaine ${a.semaine}</div><h3 class="ag-h">Compose ton planning</h3>
        <div class="ag-hint">Choisis un jour, clique sur une activité de la frise : sa fiche s'affiche ici, et tu vois ce que chaque mannequin y gagnerait.</div>
        <div class="sec"><div class="ag-lbl">Tags à l'honneur</div><div class="ag-chips">${hon.map(t => `<span class="hon">${esc(tagName(t))}</span>`).join('')}</div><div class="ag-hint" style="font-size:.7rem">+5 % de gain pour les mannequins qui les portent.</div></div>
        <div class="sec" style="margin-top:auto"><div class="ag-lbl">Agence niveau ${niv}</div><div class="ag-bar" style="margin:4px 0"><i style="width:${next ? clampPct(100 * (a.renommee - prev) / (next - prev)) : 100}%"></i></div>
          <div class="ag-hint" style="font-size:.72rem">${next ? `Renommée ${a.renommee}/${next} : plus d'activités et de contrats au niveau suivant.` : 'Niveau maximal.'}</div></div></aside>`;
    }
    const mt = meta(o); const who = a.planning[o.id]; const id = _pm;
    const e = id ? A().estimerOffre(id, o) : null; const err = id ? A().peutAssigner(id, o) : 'inactive'; const st = id ? A().stats(id) : null;
    const inst = id ? CWGameState.getPlayerChar(id) : null; const def = inst ? CWGameState.getCharDef(inst.charId) : null;
    const when = o.long ? `${JOURS[o.jour]} → ${JOURS[Math.min(5, o.jour + o.jours - 1)]}` : `${JOURS[o.jour]} · ${heure(o.debut)}–${heure(o.debut + o.duree)} · ${o.duree} h`;
    const pc = e ? Math.round(e.scandale * 100) : 0; const res = { echec: ['Échec probable', 'ag-bad'], correct: ['Correct', 'ag-warn'], reussi: ['Réussi', 'ag-ok'], superbe: ['Superbe', 'ag-ok'] };
    const mine = def ? (def.tags || []) : []; const hon = A().tagsHonneur(a.semaine);
    const tagL = [];
    if (o.tagsVoulus) tagL.push(`<div class="tg ag-ok">★ Le client recherche : ${esc(o.tagsVoulus.map(tagName).join(', '))}${mine.some(t => o.tagsVoulus.includes(t)) ? ' ✔' : ''}</div>`);
    if (o.tagTabou) tagL.push(`<div class="tg ag-bad">⚠ Tabou : ${esc(tagName(o.tagTabou))}${mine.includes(o.tagTabou) ? ' (' + esc(name(id)) + ' l\'a)' : ''}</div>`);
    tagL.push(`<div class="tg" style="color:var(--gold)">✦ À l'honneur : ${esc(hon.map(tagName).join(', '))}</div>`);
    const fam = o.kind === 'formation' ? 'Formation' : mt.m.repas ? 'Repas' : A().FAMILLES[mt.m.famille].name;
    const chips = e && !e.formation ? [e.tenue ? `${esc(e.tenue.icon || '')} ${esc(e.tenue.name)}${e.tenueGain ? ' +' + Math.round(e.tenueGain * 100) + ' %' : ''}` : null,
      ...(e.tagDetail || []).map(d => ({ honneur: 'Tag à l\'honneur +5 %', recherche: 'Tag recherché +5 %', tabou: 'Tag tabou −5 %' }[d]))].filter(Boolean) : [];
    return `<aside class="ag-fj" style="--fc:var(--f-${mt.fam})"><div class="ln"><span class="ag-fam">${esc(fam)}</span><span style="color:var(--gold);font-size:.8rem">${stars(o.prestige)}</span></div>
      <h3 class="ag-h">${esc(mt.name)}</h3><div class="ag-hint" style="font-size:.76rem">${when}${o.client ? ' · ' + esc(o.client) : ''}</div>
      <div class="sec"><div class="ag-lbl">Stats clés</div>${mt.stats.map(s => `<div class="ln"><span>${SN(s)}</span><b style="color:var(--gold)">${id ? esc(name(id)) + ' ' + st[s] : ''}</b></div>`).join('')}${o.reqStat ? `<div class="ag-warn">Requis : ${SN(o.reqStat.stat)} ${o.reqStat.min}</div>` : ''}</div>
      ${o.kind === 'metier' ? `<div class="sec"><div class="ag-lbl">Tags</div>${tagL.join('')}</div>` : ''}
      ${id && e ? `<div class="sec"><div class="ag-lbl">Avec ${esc(name(id))}</div>
        ${e.formation ? `<div class="ln"><span>Coût</span><b class="ag-bad">−${e.cout}</b></div><div class="ag-hint">+2 en ${SN(o.stat)} pour la suite.</div>` : `
        <div class="ln"><span>Gain estimé</span><b class="big ag-h">+${fmt(e.gain)}</b></div>
        <div class="ln"><span>Résultat</span><b class="${res[e.resultat][1]}">${res[e.resultat][0]}</b></div>
        <div class="ln"><span>Scandale</span><b class="${pc < 10 ? 'ag-ok' : pc > 20 ? 'ag-bad' : 'ag-warn'}">${pc} %</b></div>
        <div class="ln"><span>Énergie</span><b class="${e.energieApres < 25 ? 'ag-bad' : ''}">−${e.energie} → ${Math.max(0, e.energieApres)}</b></div>
        ${chips.map(c => `<div class="ag-ok" style="font-size:.72rem">+ ${c}</div>`).join('')}`}
        ${err && who !== id ? `<div class="ag-bad" style="font-size:.74rem">${esc(ERR[err] || '')}</div>` : ''}</div>` : ''}
      ${who ? `<button class="ag-send sec" id="ag-retirer">Retirer ${esc(name(who))}</button>`
        : `<button class="ag-send" id="ag-envoyer" ${err || !id ? 'disabled' : ''}>Envoyer ${esc(id ? name(id) : '')}</button>`}</aside>`;
  }

  // ── Récap par mannequin (avant de lancer la semaine)
  function _recapData(a) {
    const per = {}; a.actifs.forEach(id => { per[id] = { gain: 0, sc: 0, cout: 0, h: 0, n: 0, tenues: {}, fin: a.mannequins[id] ? a.mannequins[id].energie : 0 }; });
    Object.entries(a.planning).forEach(([oid, mid]) => { const o = a.offres.find(x => x.id === oid); if (!o || !per[mid]) return; const d = per[mid]; d.n++; d.h += o.long ? o.jours * 9 : o.duree;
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
    const per = _recapData(a); const loyer = A().CONFIG.loyerParNiveau * niv; const net = T.gains - T.form - loyer;
    const al = [];
    a.actifs.forEach(id => { const d = per[id]; const mx = A().energieMax(id);
      if (d.sc >= .15) al.push(['warn', `Scandale ${Math.round(d.sc * 100)} % possible (${name(id)})`]);
      if (d.n && d.fin < mx * .25) al.push(['warn', `${name(id)} finit la semaine à ${Math.max(0, d.fin)}/${mx} d'énergie`]);
      if (!d.n) al.push(['dim', `${name(id)} n'a rien de prévu : repos`]); });
    const tn = a.actifs.filter(id => Object.keys(per[id].tenues).length).map(id => `<div class="al">${esc(name(id))} : ${Object.entries(per[id].tenues).map(([n, i]) => esc(i + ' ' + n)).join(', ')}</div>`).join('');
    return `<aside class="ag-fj"><div class="ag-lbl">Bilan prévisionnel · semaine ${a.semaine}</div><h3 class="ag-h">Prêt à lancer ?</h3>
      <div class="sec"><div class="ln"><span>Gains estimés</span><b style="color:var(--gold)">+${fmt(T.gains)}</b></div><div class="ln"><span>Formations</span><b>−${fmt(T.form)}</b></div><div class="ln"><span>Loyer de l'agence</span><b>−${fmt(loyer)}</b></div>
        <div class="ln" style="border-top:1px solid var(--line);padding-top:4px"><span style="color:var(--ink)">Net attendu</span><b class="big ag-h ${net < 0 ? 'ag-bad' : 'ag-ok'}" style="color:inherit">${net >= 0 ? '+' : '−'}${fmt(Math.abs(net))}</b></div></div>
      <div class="sec"><div class="ag-lbl">À vérifier</div>${al.map(([c, t]) => `<div class="al ${c === 'warn' ? 'ag-warn' : ''}">${c === 'warn' ? '⚠' : '·'} ${esc(t)}</div>`).join('')}<div class="al ag-ok">✔ Aucun chevauchement d'horaires</div><div class="al ag-ok">✔ Pause déjeuner respectée</div></div>
      ${tn ? `<div class="sec"><div class="ag-lbl">Tenues portées</div>${tn}</div>` : ''}
      <button class="ag-send" id="ag-go" style="margin-top:auto">Lancer la semaine</button><button class="ag-send ghost" id="ag-planning">← Retour au planning</button></aside>`;
  }

  // ─── ÉQUIPE / BILAN ────────────────────────────────────────────────────────
  let _eqSort = 'niveau';
  const RARI = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6 };
  function _equipeHtml(a) {
    const p = player(); const sl = A().emplacements();
    const list = [...(p.collection || [])].map(i => ({ i, d: CWGameState.getCharDef(i.charId) })).filter(x => x.d);
    const tot = x => { const st = A().stats(x.i.instanceId); return A().STAT_IDS.reduce((s, k) => s + st[k], 0); };
    list.sort((x, y) => _eqSort === 'rarete' ? (RARI[y.d.rarity] - RARI[x.d.rarity]) || (y.i.level - x.i.level) : _eqSort === 'stats' ? tot(y) - tot(x) : (y.i.level || 1) - (x.i.level || 1) || RARI[y.d.rarity] - RARI[x.d.rarity]);
    const cards = list.map((x, n) => { const id = x.i.instanceId; const on = a.actifs.includes(id); const k = CWCaracteres.of(x.d); const st = A().stats(id); const t = A().STAT_IDS.reduce((s, q) => s + st[q], 0);
      return `<div class="ag-eq ${on ? 'on' : ''}" data-e="${id}" style="animation-delay:${Math.min(n, 24) * 18}ms" title="${on ? 'Clique pour retirer de l\'équipe' : 'Clique pour l\'ajouter à l\'équipe'}">
        <div class="sqw">${sq(id)}<span class="rr" style="color:${RAR_COL[x.d.rarity] || '#fff'}">${'★'.repeat(RARI[x.d.rarity] || 1)}</span>${k ? `<span class="kk">${CWCaracteres.emblem(k.id, 22)}</span>` : ''}${on ? '<span class="tk">✓ En poste</span>' : ''}<button class="bk" data-bk="${id}" title="Ouvrir son book">📖</button></div>
        <div class="nm">${esc(x.i.nickname || x.d.name)}</div><div class="sb">Niv. ${x.i.level || 1}${k ? ' · ' + esc(k.name) : ''} · ${fmt(t)}</div></div>`; }).join('');
    const slots = Array.from({ length: sl }, (_, n) => { const id = a.actifs[n]; return id ? `<div class="sl full" data-e="${id}" title="${esc(name(id))}"><div class="sqw">${sq(id)}</div></div>` : '<div class="sl"><span>+</span></div>'; }).join('');
    return `<div class="ag-modal" id="ag-modal"><div class="ag-box eq">
      <div class="eh"><div><div class="ag-lbl">Ton agence</div><h3 class="ag-h">Équipe active</h3></div>
        <div class="es"><span class="ag-lbl">Trier</span>${[['niveau', 'Niveau'], ['rarete', 'Rareté'], ['stats', 'Stats']].map(([k, l]) => `<button class="ag-chipb ${_eqSort === k ? 'on' : ''}" data-sort="${k}">${l}</button>`).join('')}</div>
        <button class="ag-xb" id="ag-equipe-ok" title="Fermer">✕</button></div>
      <div class="ag-hint" style="font-size:.76rem">Clique sur une mannequin pour l'ajouter ou la retirer. Retirer une mannequin efface son planning de la semaine. Reste appuyé sur 📖 pour feuilleter son book.</div>
      <div class="egrid">${cards || '<div class="ag-hint">Ta collection est vide : rendez-vous au Grand Casting.</div>'}</div>
      <div class="ef"><div class="slots">${slots}</div><div class="ag-hint"><b style="color:var(--gold)">${a.actifs.length}</b> / ${sl} emplacements${sl < 8 ? ' · plus d\'emplacements aux niveaux d\'agence supérieurs' : ''}</div><button class="ag-btn go" id="ag-equipe-ok2">Terminé</button></div></div></div>`;
  }
  const RAR_COL = { common: '#B9ADCB', uncommon: '#9CC9AE', rare: '#7FD0E0', epic: '#C69CF0', legendary: '#E3C58F', mythic: '#EE8A97' };

  function _bilanHtml(b) {
    const a = A().ensure(); const net = b.gains - b.loyer;
    const res = { echec: 0, correct: 0, reussi: 0, superbe: 0 }; b.lignes.filter(l => l.kind === 'metier').forEach(l => res[l.resultat]++);
    const nres = Math.max(1, res.echec + res.correct + res.reussi + res.superbe);
    const RES = [['superbe', 'Superbes', '#E3C58F'], ['reussi', 'Réussis', '#9CC9AE'], ['correct', 'Corrects', '#B9ADCB'], ['echec', 'Échecs', '#EE8A97']];
    const mans = Object.entries(b.parMannequin).sort((x, y) => y[1].gain - x[1].gain);
    const cards = mans.map(([id, v], n) => `<div class="ag-bm" style="animation-delay:${200 + n * 90}ms" data-bk="${id}" title="Ouvrir son book"><div class="sqw">${sq(id)}${n === 0 && mans.length > 1 ? '<span class="tk">★ Meilleure</span>' : ''}</div>
      <div class="nm">${esc(name(id))}</div><div class="gg">+<span data-count="${Math.round(v.gain)}">0</span></div><div class="sb">${v.creneaux} activité${v.creneaux > 1 ? 's' : ''}</div></div>`).join('');
    const tn = (b.tenuesDebloquees || []).map(t => `<div class="ag-un"><div class="ic">${esc(t.icon || '👗')}</div><div><div class="ag-lbl">Nouvelle tenue</div><b>${esc(t.tenue)}</b><div class="ag-hint" style="font-size:.72rem">${esc(name(t.id))}</div></div></div>`).join('');
    const sc = b.scandales.map(s => `<div class="ag-sc ${s.gravite}"><div><b>${esc(name(s.id))}</b> · ${esc(A().METIER_BY_ID[s.metier].name)}</div><span>${s.gravite}</span></div>`).join('');
    const cast = b.casting && CWGameState.get().player.currentCasting;
    return `<div class="ag-modal" id="ag-modal"><div class="ag-box bl">
      <div class="bh"><div><div class="ag-lbl">Semaine ${b.semaine}</div><h3 class="ag-h">Bilan de la semaine</h3></div>
        <div class="net"><span class="ag-lbl">Gain net</span><b class="ag-h ${net < 0 ? 'ag-bad' : ''}">${net >= 0 ? '+' : '−'}<span data-count="${Math.abs(Math.round(net))}">0</span></b></div></div>
      <div class="bpills"><div class="ag-pill2"><span>Gains</span><b>+${fmt(b.gains)}</b></div><div class="ag-pill2"><span>Réputation</span><b class="${b.reputation < 0 ? 'ag-bad' : 'ag-ok'}">${b.reputation >= 0 ? '+' : ''}${b.reputation}</b></div>
        <div class="ag-pill2"><span>Loyer</span><b class="${b.loyerImpaye ? 'ag-bad' : ''}">−${fmt(b.loyer)}${b.loyerImpaye ? ' (impayé !)' : ''}</b></div><div class="ag-pill2"><span>Agence</span><b>Niveau ${b.niveau}</b></div></div>
      <div class="bbody"><div class="bl-l"><div class="ag-lbl">Résultats des activités</div>
        <div class="rbar">${RES.map(([k, l, c]) => res[k] ? `<i style="flex:${res[k]};background:${c}" title="${l}">${res[k]}</i>` : '').join('')}</div>
        <div class="rleg">${RES.map(([k, l, c]) => `<span><u style="background:${c}"></u>${l} <b>${res[k]}</b></span>`).join('')}</div>
        ${tn ? `<div class="ag-lbl" style="margin-top:6px">Tenues débloquées</div>${tn}` : ''}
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
    q('[data-tn]', n => n.addEventListener('click', () => { const o = a0().offres.find(x => x.id === _offre); if (!o) return;
      const r = A().choisirTenue(_pm, o.jour, n.dataset.tn, o.long ? o.jours : 1); if (r.error) _toast('Tenue pas encore débloquée : survole-la pour voir les conditions.'); render(); }));
    q('[data-book]', n => { let t = null, done = false; const go = () => { done = true; if (window.CWBook) CWBook.open(n.dataset.book); };
      n.addEventListener('pointerdown', () => { done = false; t = setTimeout(go, 450); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => n.addEventListener(ev, () => clearTimeout(t)));
      n.addEventListener('click', () => { if (!done) go(); }); });
    q('[data-pm]', n => n.addEventListener('click', () => { _pm = n.dataset.pm; render(); }));
    el.querySelector('#ag-envoyer')?.addEventListener('click', () => {
      const r = A().assigner(_pm, _offre); if (r.error) { _toast(ERR[r.error] || 'Impossible.'); return; }
      _toast(`${name(_pm)} est envoyée.`); _offre = null; render();
    });
    el.querySelector('#ag-retirer')?.addEventListener('click', () => { A().retirer(_offre); _offre = null; render(); });
    el.querySelector('#ag-auto')?.addEventListener('click', () => { const n = A().autoPlanifier(); _offre = null; _toast(`${n} activités planifiées`); render(); });
    el.querySelector('#ag-vider')?.addEventListener('click', () => { A().viderPlanning(); _offre = null; render(); });
    el.querySelector('#ag-equipe')?.addEventListener('click', () => { _equipe = true; render(); });
    ['#ag-equipe-ok', '#ag-equipe-ok2'].forEach(sel => el.querySelector(sel)?.addEventListener('click', () => { _equipe = false; render(); }));
    el.querySelector('#ag-modal')?.addEventListener('click', e => { if (e.target.id === 'ag-modal' && _equipe) { _equipe = false; render(); } });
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
      _bilan = A().lancerSemaine(); _offre = null; _recap = false; _jour = 0; render();
    });
    el.querySelector('#ag-bilan-ok')?.addEventListener('click', () => { _bilan = null; render(); });
    el.querySelector('#ag-last')?.addEventListener('click', () => { _bilan = a0().derniersResultats; render(); });
  }
  function _toggleEquipe(id) {
    const a = A().ensure(); const i = a.actifs.indexOf(id);
    if (i >= 0) { a.actifs.splice(i, 1); Object.keys(a.planning).forEach(o => { if (a.planning[o] === id) delete a.planning[o]; }); }
    else { if (a.actifs.length >= A().emplacements()) { _toast('Plus d\'emplacement : monte de niveau d\'agence.'); return; }
      a.actifs.push(id); if (!a.mannequins[id]) a.mannequins[id] = { energie: A().energieMax(id), humeur: 70, lassitude: 0, indispoJusqua: 0, semainesTravaillees: 0, reussites: {} }; }
    render();
  }

  return { render, openEquipe: () => { _equipe = true; render(); } };
})();
if (typeof window !== 'undefined') window.CWAgenceUI = CWAgenceUI;
