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
  const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const root = () => document.getElementById('screen-agence');
  const player = () => CWGameState.getPlayer();
  const name = id => { const i = CWGameState.getPlayerChar(id); return i ? (i.nickname || CWGameState.getCharDef(i.charId)?.name || '?') : '?'; };
  const portrait = id => { const i = CWGameState.getPlayerChar(id); return i ? (CWGameState.getCharDef(i.charId)?.portrait || '') : ''; };
  const avatar = (id, px = 36) => { const p = portrait(id);
    return p ? `<img src="${esc(p)}" style="width:${px}px;height:${px}px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid var(--accent2)">`
             : `<div style="width:${px}px;height:${px}px;border-radius:50%;background:var(--accent2-deep);display:flex;align-items:center;justify-content:center">👤</div>`; };

  const CSS = `
  #screen-agence .ag-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:12px}
  #screen-agence .ag-pill{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:6px 10px;font-size:.82rem}
  #screen-agence .ag-btn{border:0;border-radius:10px;padding:9px 14px;font-weight:700;cursor:pointer;color:#1a0f2e;background:linear-gradient(135deg,#f4c267,#c9913c)}
  #screen-agence .ag-btn.sec{background:rgba(255,255,255,.1);color:var(--text)}
  #screen-agence .ag-roster{display:flex;gap:8px;overflow-x:auto;padding-bottom:8px;margin-bottom:10px}
  #screen-agence .ag-m{min-width:118px;border:2px solid transparent;border-radius:12px;background:rgba(255,255,255,.06);padding:8px;cursor:pointer;text-align:center;font-size:.75rem}
  #screen-agence .ag-m.sel{border-color:var(--accent);background:rgba(244,194,103,.12)}
  #screen-agence .ag-m.off{opacity:.45}
  #screen-agence .ag-bar{height:6px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:4px}
  #screen-agence .ag-bar>i{display:block;height:100%;background:linear-gradient(90deg,#8a7af0,#f4c267)}
  #screen-agence .ag-days{display:flex;gap:6px;overflow-x:auto;margin-bottom:8px}
  #screen-agence .ag-day{padding:6px 12px;border-radius:9px;background:rgba(255,255,255,.07);cursor:pointer;font-size:.8rem;white-space:nowrap}
  #screen-agence .ag-day.on{background:var(--accent);color:#1a0f2e;font-weight:800}
  #screen-agence .ag-slot{margin-bottom:12px}
  #screen-agence .ag-slot h4{margin:0 0 6px;font-size:.8rem;color:var(--text-dim);text-transform:uppercase;letter-spacing:.06em}
  #screen-agence .ag-offers{display:flex;flex-wrap:wrap;gap:8px}
  #screen-agence .ag-o{width:190px;border-radius:12px;padding:9px;background:rgba(255,255,255,.06);border:2px solid transparent;cursor:pointer;font-size:.76rem;position:relative}
  #screen-agence .ag-o.mine{border-color:var(--accent);background:rgba(244,194,103,.14)}
  #screen-agence .ag-o.other{border-color:var(--accent2);background:rgba(138,122,240,.14)}
  #screen-agence .ag-o.no{opacity:.4;cursor:not-allowed}
  #screen-agence .ag-o>b:first-child{display:block;font-size:.84rem;margin-bottom:2px}
  #screen-agence .ag-risk{color:#ff8a8a}
  #screen-agence .ag-modal{position:fixed;inset:0;background:rgba(5,2,12,.82);z-index:9000;display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:20px}
  #screen-agence .ag-box{background:#1b1230;border:1px solid rgba(244,194,103,.4);border-radius:16px;padding:18px;max-width:640px;width:100%}
  #screen-agence table{width:100%;border-collapse:collapse;font-size:.78rem} #screen-agence td,#screen-agence th{padding:4px 6px;text-align:left;border-bottom:1px solid rgba(255,255,255,.08)}
  `;
  function _css() { if (!document.getElementById('ag-css')) { const s = document.createElement('style'); s.id = 'ag-css'; s.textContent = CSS; document.head.appendChild(s); } }
  function _toast(msg) { try { /* toast du jeu non exporté : message local */ const t = document.createElement('div');
      t.textContent = msg; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#2a1a4a;border:1px solid var(--accent);color:#fff;padding:10px 16px;border-radius:12px;z-index:9999;font-size:.85rem';
      document.body.appendChild(t); setTimeout(() => t.remove(), 2200); } catch (_) {} }
  const ERR = { indisponible: 'Mannequin indisponible cette semaine.', prise: 'Cette offre est déjà prise.', creneau: 'Déjà occupée sur ce créneau.', stat: 'Stat insuffisante pour cette offre.', limite_jour: 'Limite de métiers par jour atteinte (Endurance).', inactive: 'Mannequin non active.', offre: 'Offre introuvable.' };

  // ─── RENDU ─────────────────────────────────────────────────────────────────
  function render() {
    _css(); const el = root(); if (!el) return;
    const a = A().ensure(); const p = player();
    if (!_sel || !a.actifs.includes(_sel)) _sel = a.actifs[0] || null;
    const niv = A().niveauAgence(a.renommee); const sl = A().emplacements();
    const planifies = Object.keys(a.planning).length;
    el.innerHTML = `
      <div class="screen-header"><div class="screen-title">🏢 Mon agence</div>
        <button class="ag-btn sec" id="ag-back">⬅ Retour</button></div>
      <div class="ag-top">
        <span class="ag-pill">📅 Semaine <b>${a.semaine}</b></span>
        <span class="ag-pill">🏷️ Niveau <b>${niv}</b> · renommée ${a.renommee}</span>
        <span class="ag-pill">💰 <b>${(p.currency?.gold || 0).toLocaleString('fr-FR')}</b></span>
        <span class="ag-pill">⭐ Réputation <b>${p.reputation || 0}</b></span>
        <span class="ag-pill">🏠 Loyer ${A().CONFIG.loyerParNiveau * niv}/sem.</span>
      </div>
      <div class="ag-top">
        <div><button class="ag-btn sec" id="ag-equipe">👥 Équipe (${a.actifs.length}/${sl})</button>
             <button class="ag-btn sec" id="ag-auto">✨ Auto-planifier</button>
             <button class="ag-btn sec" id="ag-vider">🧹 Vider</button></div>
        <button class="ag-btn" id="ag-go">▶ Lancer la semaine (${planifies} créneaux)</button>
      </div>
      ${a.derniersResultats ? '<div style="margin-bottom:8px"><button class="ag-btn sec" id="ag-last">📊 Dernier bilan</button></div>' : ''}
      <div class="ag-roster">${a.actifs.map(id => _mannequinCard(id, a)).join('') || '<i>Aucune mannequin active : ouvre « Équipe ».</i>'}</div>
      <div class="ag-days">${JOURS.map((j, i) => `<div class="ag-day ${i === _jour ? 'on' : ''}" data-j="${i}">${j}</div>`).join('')}</div>
      ${_jourHtml(a)}
      ${_equipe ? _equipeHtml(a) : ''}
      ${_bilan ? _bilanHtml(_bilan) : ''}`;
    _bind(el);
  }

  function _mannequinCard(id, a) {
    const mq = a.mannequins[id]; const max = A().energieMax(id); const indispo = mq.indispoJusqua > a.semaine;
    const nb = Object.entries(a.planning).filter(([, m]) => m === id).length;
    return `<div class="ag-m ${id === _sel ? 'sel' : ''} ${indispo ? 'off' : ''}" data-m="${id}">
      ${avatar(id, 44)}<div><b>${esc(name(id))}</b></div>
      <div class="ag-bar"><i style="width:${Math.round(100 * mq.energie / max)}%"></i></div>
      <div>⚡ ${Math.round(mq.energie)}/${max} · 😊 ${Math.round(mq.humeur)}</div>
      <div>${nb} créneau(x)${mq.lassitude ? ' · 😮‍💨' + mq.lassitude : ''}${indispo ? ' · 🚫' : ''}</div></div>`;
  }

  function _jourHtml(a) {
    const C = A().CONFIG; const st = _sel ? A().stats(_sel) : null; const mq = _sel ? a.mannequins[_sel] : null;
    return C.creneaux.map((cn, ci) => {
      const offres = a.offres.filter(o => o.jour === _jour && o.creneau === ci);
      return `<div class="ag-slot"><h4>${cn}</h4><div class="ag-offers">${offres.map(o => _offreHtml(o, a, st, mq)).join('')}</div></div>`;
    }).join('');
  }

  function _offreHtml(o, a, st, mq) {
    const who = a.planning[o.id]; const mine = who && who === _sel; const other = who && who !== _sel;
    if (o.kind === 'formation') {
      return `<div class="ag-o ${mine ? 'mine' : other ? 'other' : ''}" data-o="${o.id}">
        <b>🎓 Formation</b>+2 en ${esc(A().STATS.find(s => s.id === o.stat)?.name)}<br>Coût ${o.cout} 💰
        ${who ? `<div style="margin-top:4px">${avatar(who, 22)} ${esc(name(who))}</div>` : ''}</div>`;
    }
    const m = A().METIER_BY_ID[o.metier]; const fam = A().FAMILLES[m.famille];
    let est = '', no = false;
    if (st && mq) {
      const e = A().estimer({ st, mq, metier: m, prestige: o.prestige, passifs: A().passifs(_sel) });
      est = `<div>≈ <b>${e.gain}</b> 💰 · <span class="ag-risk">${Math.round(e.scandale * 100)} % scandale</span></div><div>${{ echec: '❌ échec probable', correct: '🙂 correct', reussi: '✅ réussi', superbe: '🌟 superbe' }[e.resultat]}</div>`;
      if (o.reqStat && st[o.reqStat.stat] < o.reqStat.min) no = true;
    }
    return `<div class="ag-o ${mine ? 'mine' : other ? 'other' : ''} ${no && !mine ? 'no' : ''}" data-o="${o.id}">
      <b>${fam.icon} ${esc(m.name)}</b>${esc(o.client)} · ${'★'.repeat(o.prestige)}<br>
      <span style="color:var(--text-dim)">${m.stats.map(s => A().STATS.find(x => x.id === s).name).join(', ')} · ⚡${m.energie}</span>
      ${o.reqStat ? `<div style="color:${no ? '#ff8a8a' : 'var(--text-dim)'}">Requis : ${A().STATS.find(x => x.id === o.reqStat.stat).name} ${o.reqStat.min}</div>` : ''}
      ${est}${who ? `<div style="margin-top:4px">${avatar(who, 22)} ${esc(name(who))}</div>` : ''}</div>`;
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
      <table>${rows}</table><div style="margin-top:12px;text-align:right"><button class="ag-btn" id="ag-equipe-ok">Fermer</button></div></div></div>`;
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
      <div style="margin-top:12px;text-align:right"><button class="ag-btn" id="ag-bilan-ok">Semaine suivante</button></div></div></div>`;
  }

  // ─── ACTIONS ───────────────────────────────────────────────────────────────
  function _bind(el) {
    const q = (s, f) => el.querySelectorAll(s).forEach(f);
    el.querySelector('#ag-back')?.addEventListener('click', () => CWGameUI.showScreen('hub'));
    q('[data-m]', n => n.addEventListener('click', () => { _sel = n.dataset.m; render(); }));
    q('[data-j]', n => n.addEventListener('click', () => { _jour = +n.dataset.j; render(); }));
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
