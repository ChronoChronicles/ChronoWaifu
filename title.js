/* ═══════════════════════════════════════════════════════════════════════════
   title.js — Écran titre, sauvegardes (3 slots + 1 auto), faillite
   CWTitle.open({userId,isAdmin}) → Promise : le joueur choisit / crée une partie
   CWTitle.attach() : bouton 💾, sauvegarde auto (4e slot), surveillance de la faillite
   Les sauvegardes sont stockées dans le navigateur (localStorage), par compte.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const HUB = 'https://res.cloudinary.com/subframe/image/upload/v1798482420/uploads/64458/he2cmy7jvdndn3c3gyaf.jpg';
  const SLOTS = ['1', '2', '3'];
  let UID = 'anon', ADMIN = false, ACTIVE = null, DIRTY = false, OVER = false;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.round(n || 0).toLocaleString('fr-FR');
  const clone = o => JSON.parse(JSON.stringify(o));
  const KEY = () => 'cw_slots_v1_' + UID, KACT = () => 'cw_active_v1_' + UID;

  /* ── Stockage ─────────────────────────────────────────────────────────── */
  function readAll() { try { return JSON.parse(localStorage.getItem(KEY()) || '{}') || {}; } catch (e) { return {}; } }
  function writeAll(o) { try { localStorage.setItem(KEY(), JSON.stringify(o)); return true; } catch (e) { console.error('[CWTitle] sauvegarde impossible', e); toast('⚠ Sauvegarde impossible (espace du navigateur plein ?)', true); return false; } }
  function metaOf(p) {
    const a = p.agence || {}; let niv = 1;
    try { const se = window.CWAgence.CONFIG.seuilsRenommee; niv = Math.max(1, se.filter(s => (a.renommee || 0) >= s).length); } catch (e) {}
    return { name: p.name || 'Directrice', niveau: niv, semaine: a.semaine || 1, gold: (p.currency && p.currency.gold) || 0, mann: (p.collection || []).length, tuto: !!p.tutorialDone, faillite: !!a.faillite, dette: Math.round(a.dette || 0), savedAt: Date.now() };
  }
  function writeSlot(id, player, extra) {
    const all = readAll(); all[id] = { v: 1, meta: Object.assign(metaOf(player), extra || {}), player: clone(player) };
    return writeAll(all);
  }
  function freshPlayer() {
    const f = clone(CWGameDatabase.DEFAULT_PLAYER); f.energy.lastRegen = Date.now();
    f.rotatingShop = { date: null, listingIds: [] }; f.weeklyQuestState = { weekStart: null, activeQuestIds: [], progress: {}, claimed: {} }; f.event = { current: null, next: null };
    f.tutorialDone = false; return f;
  }
  function replacePlayer(p) { CWGameState.get().player = p; CWGameState.updatePlayer({}); }
  function toast(msg, bad) {
    const t = document.createElement('div'); t.textContent = msg;
    t.style.cssText = `position:fixed;left:50%;top:22px;transform:translateX(-50%);z-index:99990;padding:10px 20px;border-radius:999px;font:700 .85rem 'Figtree',sans-serif;color:${bad ? '#fff' : '#150E24'};background:${bad ? '#c0425a' : 'linear-gradient(135deg,#F0D9A4,#D4AC66)'};box-shadow:0 8px 30px rgba(0,0,0,.5);opacity:0;transition:opacity .3s,transform .3s`;
    document.body.appendChild(t); requestAnimationFrame(() => { t.style.opacity = '1'; t.style.transform = 'translateX(-50%) translateY(6px)'; });
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 400); }, 2200);
  }
  const when = ts => { try { return new Date(ts).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };

  /* ── Styles ───────────────────────────────────────────────────────────── */
  let _css = false;
  function css() {
    if (_css) return; _css = true; const st = document.createElement('style');
    st.textContent = `
#cwtitle{position:fixed;inset:0;z-index:9100;background:#0d0818;color:#F6E7C6;font-family:'Figtree','Red Hat Display',sans-serif;overflow:hidden;opacity:0;transition:opacity .7s}
#cwtitle.on{opacity:1}
#cwtitle .bg{position:absolute;inset:-3%;background-size:cover;background-position:center;animation:ttDrift 30s ease-in-out infinite alternate}
@keyframes ttDrift{from{transform:scale(1.02) translate3d(-.6%,0,0)}to{transform:scale(1.08) translate3d(.8%,-.6%,0)}}
#cwtitle .vg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 38%,rgba(13,8,24,.15) 0%,rgba(13,8,24,.6) 70%,rgba(13,8,24,.92) 100%),linear-gradient(180deg,rgba(13,8,24,.5),rgba(13,8,24,.2) 30%,rgba(13,8,24,.85) 100%)}
#cwtitle .dust{position:absolute;inset:0;pointer-events:none;opacity:.5;background-image:radial-gradient(2px 2px at 14% 28%,#F0D9A4 50%,transparent 51%),radial-gradient(1.5px 1.5px at 36% 64%,#F0D9A4 50%,transparent 51%),radial-gradient(2px 2px at 61% 20%,#F0D9A4 50%,transparent 51%),radial-gradient(1.5px 1.5px at 80% 52%,#F0D9A4 50%,transparent 51%),radial-gradient(2px 2px at 92% 16%,#F0D9A4 50%,transparent 51%);animation:ttDust 12s linear infinite}
@keyframes ttDust{from{transform:translateY(0);opacity:.15}50%{opacity:.7}to{transform:translateY(-46px);opacity:.15}}
#cwtitle .tmain{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:20px;overflow:auto}
#cwtitle .tlogo{text-align:center;animation:ttUp .9s both}
#cwtitle .tlogo small{display:block;font-size:.72rem;letter-spacing:.5em;color:#E3C58F}
#cwtitle .tlogo h1{font-family:'Red Hat Display','Figtree',sans-serif;font-weight:800;font-size:clamp(2rem,6vw,3.6rem);margin:4px 0 2px;color:#F6E7C6;text-shadow:0 4px 34px rgba(227,197,143,.4),0 2px 14px rgba(0,0,0,.8)}
#cwtitle .tlogo p{margin:0;color:#CBBFE0;font-size:.95rem;font-style:italic}
@keyframes ttUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
#cwtitle .go{border:2px solid #E3C58F;background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;border-radius:16px;padding:13px 40px;font-weight:800;font-size:1.05rem;cursor:pointer;font-family:inherit;animation:ttUp .8s .2s both,ttGlow 3s ease-in-out infinite;transition:transform .15s}
#cwtitle .go:hover{transform:translateY(-3px) scale(1.03)}
@keyframes ttGlow{0%,100%{box-shadow:0 0 18px rgba(227,197,143,.3)}50%{box-shadow:0 0 40px rgba(227,197,143,.65)}}
#cwtitle .slots,.cwt-slots{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;max-width:1040px}
.cwt-card{width:236px;border-radius:18px;border:1px solid rgba(227,197,143,.4);background:rgba(21,14,36,.84);backdrop-filter:blur(6px);padding:14px 16px;display:flex;flex-direction:column;gap:6px;animation:ttUp .7s both;transition:transform .16s,border-color .16s,box-shadow .16s;position:relative}
.cwt-card:hover{transform:translateY(-4px);border-color:#E3C58F;box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 20px rgba(227,197,143,.25)}
.cwt-card.empty{border-style:dashed;background:rgba(21,14,36,.6);align-items:center;justify-content:center;min-height:150px;cursor:pointer;text-align:center}
.cwt-card.act{border:2px solid #E3C58F}
.cwt-card.auto{border-color:rgba(156,201,174,.55)}
.cwt-card .lb{font-size:.62rem;letter-spacing:.28em;color:#E3C58F}
.cwt-card.auto .lb{color:#9CC9AE}
.cwt-card h3{margin:0;font-family:'Red Hat Display','Figtree',sans-serif;font-size:1.2rem;color:#F6E7C6}
.cwt-card .ln{font-size:.78rem;color:#CBBFE0;display:flex;justify-content:space-between}
.cwt-card .ln b{color:#F6E7C6}
.cwt-card .dt{font-size:.66rem;color:#8d7fa8}
.cwt-card .bad{color:#EE8A97}
.cwt-card .row{display:flex;gap:8px;margin-top:6px}
.cwt-btn{flex:1;border:1px solid rgba(227,197,143,.6);background:rgba(227,197,143,.1);color:#F6E7C6;border-radius:10px;padding:8px 10px;font-weight:700;font-size:.8rem;cursor:pointer;font-family:inherit;transition:all .15s}
.cwt-btn:hover{background:rgba(227,197,143,.25)}
.cwt-btn.pri{background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;border-color:#E3C58F}
.cwt-btn.del{flex:0 0 38px;color:#EE8A97;border-color:rgba(238,138,151,.5);background:transparent}
.cwt-btn.del:hover{background:rgba(238,138,151,.18)}
.cwt-plus{font-size:2rem;color:#E3C58F;line-height:1}
#cwtitle .adm{position:absolute;right:18px;bottom:16px;z-index:3;border:1px solid rgba(227,197,143,.5);background:rgba(21,14,36,.75);color:#E3C58F;border-radius:999px;padding:8px 16px;font-size:.78rem;cursor:pointer;font-family:inherit}
#cwtitle .adm:hover{background:rgba(227,197,143,.2)}
#cwtitle .ver{position:absolute;left:18px;bottom:16px;font-size:.68rem;color:#8d7fa8}
.cwt-ov{position:fixed;inset:0;z-index:9300;background:rgba(10,6,20,.82);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .3s;font-family:'Figtree',sans-serif;color:#F6E7C6}
.cwt-ov.on{opacity:1}
.cwt-box{width:min(820px,100%);max-height:92vh;overflow:auto;border-radius:22px;border:2px solid #E3C58F;background:linear-gradient(160deg,rgba(33,23,54,.98),rgba(21,14,36,.98));box-shadow:0 20px 70px rgba(0,0,0,.75);padding:22px 26px;text-align:center}
.cwt-box h2{font-family:'Red Hat Display','Figtree',sans-serif;margin:4px 0 6px;font-size:1.5rem}
.cwt-box p{color:#CBBFE0;font-size:.9rem;line-height:1.55;margin:0 0 12px}
.cwt-box .acts{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px}
#cwt-savebtn{position:fixed;top:14px;right:104px;z-index:60;width:38px;height:38px;border-radius:50%;background:rgba(28,23,48,.78);border:1px solid rgba(227,197,143,.5);color:#E3C58F;font-size:1.05rem;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);transition:transform .15s,color .15s}
#cwt-savebtn:hover{transform:scale(1.1);color:#F6E7C6}
.cwt-over{background:rgba(8,3,14,.92)}
.cwt-over .box{border-color:#EE8A97;box-shadow:0 20px 80px rgba(238,138,151,.25)}
.cwt-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:12px 0}
.cwt-stats div{border:1px solid rgba(227,197,143,.3);border-radius:12px;padding:8px;background:rgba(21,14,36,.7);font-size:.7rem;color:#8d7fa8}
.cwt-stats b{display:block;font-size:1.2rem;color:#F6E7C6}
`;
    document.head.appendChild(st);
  }

  /* ── Cartes de slots ──────────────────────────────────────────────────── */
  function cardHtml(id, s, i) {
    const auto = id === 'auto';
    if (!s) return `<div class="cwt-card empty" data-new="${id}" style="animation-delay:${.25 + i * .08}s"><div class="lb">PARTIE ${id}</div><div class="cwt-plus">＋</div><b>Nouvelle partie</b></div>`;
    const m = s.meta || {};
    return `<div class="cwt-card ${auto ? 'auto' : ''} ${ACTIVE === id ? 'act' : ''}" data-slot="${id}" style="animation-delay:${.25 + i * .08}s">
      <div class="lb">${auto ? '⟳ SAUVEGARDE AUTO' + (m.from ? ' · PARTIE ' + esc(m.from) : '') : 'PARTIE ' + id}</div>
      <h3>${esc(m.name || 'Directrice')}</h3>
      <div class="ln"><span>Agence</span><b>Niv. ${m.niveau || 1} · Semaine ${m.semaine || 1}</b></div>
      <div class="ln"><span>Trésorerie</span><b class="${m.dette ? 'bad' : ''}">${m.dette ? '−' + fmt(m.dette) + ' (dette)' : fmt(m.gold) + ' $'}</b></div>
      <div class="ln"><span>Mannequins</span><b>${m.mann || 0}</b></div>
      <div class="dt">${m.faillite ? '<span class="bad">Faillite</span> · ' : ''}${when(m.savedAt)}</div>
      <div class="row"><button class="cwt-btn pri" data-play="${id}">${m.faillite ? 'Voir' : 'Jouer'}</button>${auto ? '' : `<button class="cwt-btn del" data-del="${id}" title="Supprimer cette partie">🗑</button>`}</div></div>`;
  }

  /* ── Écran titre ──────────────────────────────────────────────────────── */
  function open(opts) {
    opts = opts || {}; UID = opts.userId || 'anon'; ADMIN = !!opts.isAdmin; css();
    return new Promise(resolve => {
      let all = readAll();
      // Première fois : la partie en cours (cloud) devient la partie 1
      try { const cur = CWGameState.getPlayer(); if (!Object.keys(all).length && cur && cur.tutorialDone) { writeSlot('1', cur); all = readAll(); } } catch (e) {}
      ACTIVE = localStorage.getItem(KACT()) || null;

      const finish = (id, isNew) => {
        ACTIVE = id === 'auto' ? ((all.auto && all.auto.meta && all.auto.meta.from) || '1') : id; localStorage.setItem(KACT(), ACTIVE);
        const root = document.getElementById('cwtitle'); if (root) { root.style.opacity = '0'; setTimeout(() => root.remove(), 700); }
        try { sessionStorage.removeItem('cw_autoslot'); } catch (e) {}
        resolve({ slot: ACTIVE, isNew });
      };
      const load = id => {
        const s = readAll()[id]; if (!s) return;
        replacePlayer(clone(s.player)); finish(id, false);
      };
      const create = id => {
        const p = freshPlayer(); replacePlayer(p); writeSlot(id, p); finish(id, true);
      };

      // Relance automatique (après une faillite → recommencer)
      let auto = null; try { auto = sessionStorage.getItem('cw_autoslot'); } catch (e) {}
      if (auto) { if (all[auto]) return load(auto); return create(auto); }

      const root = document.createElement('div'); root.id = 'cwtitle';
      const last = ACTIVE && all[ACTIVE] ? ACTIVE : null;
      root.innerHTML = `<div class="bg" style="background-image:url(${HUB}),linear-gradient(160deg,#241636,#150E24)"></div><div class="vg"></div><div class="dust"></div>
        <div class="tmain"><div class="tlogo"><small>✦ LE NEXUS GLAMOUR ✦</small><h1>ChronoWaifu<br>Chronicles</h1><p>Le Nexus s'efface. Une agence peut encore le sauver.</p><div style="margin-top:10px;font-size:.62rem;letter-spacing:.2em;color:#7d6f99">VERSION ${window.CWAgence && CWAgence.BUILD ? CWAgence.BUILD : 'ancienne (agence.js non mis à jour)'} · ${window.CWProg && CWProg.BUILD || 'progression ANCIENNE'} · ${window.CWAgenceUI && CWAgenceUI.BUILD || 'agence-ui ANCIEN'} · ${window.CWCastingUI && CWCastingUI.BUILD || 'casting-ui ANCIEN'} · ${window.CWCatalogueUI && CWCatalogueUI.BUILD || 'catalogue ABSENT'}</div></div>
        ${last ? `<button class="go" id="cwt-cont">Continuer · Partie ${last}</button>` : ''}
        <div class="slots" id="cwt-slots"></div></div>
        ${ADMIN ? '<button class="adm" id="cwt-adm">⚙️ Administration</button>' : ''}<div class="ver">v1.0</div>`;
      document.body.appendChild(root); requestAnimationFrame(() => root.classList.add('on'));
      const render = () => {
        all = readAll(); const el = root.querySelector('#cwt-slots');
        el.innerHTML = SLOTS.map((id, i) => cardHtml(id, all[id], i)).join('') + (all.auto ? cardHtml('auto', all.auto, 3) : '<div class="cwt-card empty" style="cursor:default;animation-delay:.5s"><div class="lb" style="color:#9CC9AE">⟳ SAUVEGARDE AUTO</div><div class="dt">Elle apparaîtra ici dès que tu auras joué.</div></div>');
      };
      render();
      root.addEventListener('click', e => {
        const t = e.target;
        if (t.closest('#cwt-adm')) { try { CWAdminPanel.toggle(); } catch (er) {} return; }
        if (t.closest('#cwt-cont')) return load(last);
        const del = t.closest('[data-del]'); if (del) { const id = del.dataset.del; if (confirm(`Supprimer définitivement la partie ${id} ?`)) { const a = readAll(); delete a[id]; if (a.auto && a.auto.meta && a.auto.meta.from === id) delete a.auto; writeAll(a); if (ACTIVE === id) { ACTIVE = null; localStorage.removeItem(KACT()); const c = root.querySelector('#cwt-cont'); if (c) c.remove(); } render(); } return; }
        const pl = t.closest('[data-play]'); if (pl) return load(pl.dataset.play);
        const nw = t.closest('[data-new]'); if (nw) return create(nw.dataset.new);
      });
    });
  }

  /* ── Menu en jeu : sauvegarder / retour titre ─────────────────────────── */
  function saveTo(id) {
    let p; try { p = CWGameState.getPlayer(); } catch (e) { return false; }
    if (OVER) { toast('La partie est terminée', true); return false; }
    if (writeSlot(id, p)) { ACTIVE = id; localStorage.setItem(KACT(), id); DIRTY = false; toast('💾 Partie ' + id + ' sauvegardée'); return true; } return false;
  }
  function openMenu() {
    css(); if (document.querySelector('.cwt-ov.menu')) return;
    const o = document.createElement('div'); o.className = 'cwt-ov menu';
    const draw = () => { const all = readAll();
      o.innerHTML = `<div class="cwt-box"><div class="lb" style="font-size:.66rem;letter-spacing:.3em;color:#E3C58F">MENU</div><h2>Sauvegarder la partie</h2><p>Choisis l'emplacement. Une sauvegarde automatique est aussi enregistrée régulièrement dans le 4e emplacement.</p>
      <div class="cwt-slots">${SLOTS.map((id, i) => { const s = all[id]; const m = s && s.meta;
        return `<div class="cwt-card ${ACTIVE === id ? 'act' : ''}" style="animation:none;cursor:default"><div class="lb">PARTIE ${id}${ACTIVE === id ? ' · EN COURS' : ''}</div>${m ? `<h3>${esc(m.name)}</h3><div class="ln"><span>Agence</span><b>Niv. ${m.niveau} · S${m.semaine}</b></div><div class="dt">${when(m.savedAt)}</div>` : '<div class="dt" style="padding:14px 0">Emplacement libre</div>'}<div class="row"><button class="cwt-btn pri" data-sv="${id}">Sauvegarder ici</button></div></div>`; }).join('')}</div>
      <div class="acts"><button class="cwt-btn" data-x="title">⌂ Retour à l'écran titre</button><button class="cwt-btn pri" data-x="close">Fermer</button></div></div>`; };
    draw(); document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('on'));
    o.addEventListener('click', e => {
      const sv = e.target.closest('[data-sv]');
      if (sv) { const id = sv.dataset.sv; const ex = readAll()[id]; if (ex && ACTIVE !== id && !confirm(`Écraser la partie ${id} (${ex.meta && ex.meta.name}, semaine ${ex.meta && ex.meta.semaine}) ?`)) return; saveTo(id); draw(); return; }
      const x = e.target.closest('[data-x]'); if (x && x.dataset.x === 'close' || e.target === o) { o.classList.remove('on'); setTimeout(() => o.remove(), 300); }
      if (x && x.dataset.x === 'title') { autosave(true); location.reload(); }
    });
  }

  /* ── Sauvegarde automatique (4e slot) ─────────────────────────────────── */
  function autosave(force) {
    if (OVER || (!DIRTY && !force)) return; let p; try { p = CWGameState.getPlayer(); } catch (e) { return; }
    if (!p || !p.tutorialDone || (p.agence && p.agence.faillite)) return;   // jamais d'écrasement par une partie perdue
    if (writeSlot('auto', p, { from: ACTIVE })) DIRTY = false;
  }

  /* ── Faillite ─────────────────────────────────────────────────────────── */
  function gameOver(f) {
    if (OVER) return; OVER = true; css();
    const o = document.createElement('div'); o.className = 'cwt-ov cwt-over';
    const raison = f.raison === 'dette' ? 'Les dettes de l\'agence ont dépassé tout ce que le Conseil du Nexus pouvait tolérer.' : 'L\'agence est restée trop longtemps dans le rouge. Les créanciers ont perdu patience.';
    o.innerHTML = `<div class="cwt-box box"><div style="font-size:3rem">🕯️</div><h2 style="color:#EE8A97">Faillite</h2>
      <p>${raison} Le Conseil a fait sceller les portes de l'Agence Lumière. Sans éclat, un nouveau quartier du Nexus s'efface… et la faille se referme un peu plus sur Madame Vance.</p>
      <div class="cwt-stats"><div><b>${f.semaine}</b>semaines tenues</div><div><b>${f.niveau}</b>niveau d'agence</div><div><b>${fmt(f.renommee)}</b>renommée</div><div><b>${fmt(f.dette)} $</b>de dette</div></div>
      <p style="font-style:italic">« Tombe sept fois, relève-toi huit. » Tu peux reprendre une sauvegarde, ou repartir de zéro.</p>
      <div class="acts"><button class="cwt-btn pri" data-o="load">Reprendre une sauvegarde</button><button class="cwt-btn" data-o="again">Recommencer au début</button></div></div>`;
    document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('on'));
    o.addEventListener('click', e => {
      const b = e.target.closest('[data-o]'); if (!b) return;
      if (b.dataset.o === 'load') { location.reload(); return; }          // retour à l'écran titre : toutes les sauvegardes sont intactes
      // Recommencer : nouvelle partie dans le premier emplacement libre (sinon, remplace la partie en cours après confirmation)
      const a = readAll(); let id = SLOTS.find(k => !a[k]);
      if (!id) { id = ACTIVE || '1'; if (!confirm(`Les 3 emplacements sont occupés : la partie ${id} sera remplacée par une nouvelle partie. Continuer ?`)) return; }
      const p = freshPlayer(); a[id] = { v: 1, meta: metaOf(p), player: clone(p) }; writeAll(a);
      try { sessionStorage.setItem('cw_autoslot', id); } catch (er) {}
      location.reload();
    });
  }
  function checkGameOver() {
    if (OVER) return; let f; try { f = CWGameState.getPlayer().agence && CWGameState.getPlayer().agence.faillite; } catch (e) { return; }
    if (!f) return;
    // attendre la fin du bilan / de la séquence en cours
    if (document.querySelector('#ag-modal, #cwseq, #cwpr, .cwp-ov, .cwt')) return;
    gameOver(f);
  }

  /* ── Branchement après le choix de partie ─────────────────────────────── */
  function attach() {
    css();
    if (!document.getElementById('cwt-savebtn')) {
      const b = document.createElement('button'); b.id = 'cwt-savebtn'; b.title = 'Sauvegarder / menu'; b.textContent = '💾'; b.onclick = openMenu; document.body.appendChild(b);
    }
    try { CWGameState.subscribe(() => { DIRTY = true; }); } catch (e) {}
    setInterval(() => autosave(false), 20000);
    setInterval(checkGameOver, 1000);
    window.addEventListener('beforeunload', () => autosave(false));
    checkGameOver();
  }

  window.CWTitle = { open, attach, openMenu, saveTo, autosave, checkGameOver, gameOver, readAll };
})();
