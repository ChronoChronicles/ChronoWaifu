/**
 * ChronoWaifu — Gestionnaire de musique (CWMusic).
 * Indépendant de audio.js : détecte l'écran affiché (observation du DOM), choisit la playlist de la scène (musique-data.js),
 * enchaîne les pistes avec un fondu, mémorise volume et sourdine, et propose un petit bouton 🎵 (volume, piste suivante, crédits).
 * Le son ne démarre qu'après le premier clic du joueur (règle des navigateurs).
 */
const CWMusic = (() => {
  'use strict';
  const D = () => window.CW_MUSIC || { dossier: 'music/', pistes: {} };
  const LS = 'cw_music_v1';
  let S = { vol: null, mute: false }; try { S = Object.assign(S, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (_) {}
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (_) {} };
  const vol = () => (S.vol == null ? (D().volumeDefaut ?? 0.5) : S.vol);

  let unlocked = false, scene = null, listName = null, queue = [], idx = 0, cur = null, used = {};   // cur = { a:Audio, t:track, gain:0..1 }
  let raf = 0, ui = null;

  const liste = sc => { const P = D().pistes || {}; return (P[sc] && P[sc].length) ? sc : ((P.defaut && P.defaut.length) ? 'defaut' : null); };
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

  /* ───────── Lecture ───────── */
  const outVol = c => c.gain * (S.mute ? 0 : vol());
  function _tick() {
    raf = 0; let busy = false; const dt = 1 / 60; const f = Math.max(0.2, D().fondu || 1.8);
    fading.slice().forEach(c => { c.gain = Math.max(0, c.gain - dt / f); try { c.a.volume = Math.max(0, Math.min(1, outVol(c))); } catch (_) {} if (c.gain <= 0) { try { c.a.pause(); c.a.src = ''; } catch (_) {} fading.splice(fading.indexOf(c), 1); } else busy = true; });
    if (cur && cur.gain < 1) { cur.gain = Math.min(1, cur.gain + dt / f); busy = true; }
    if (cur) { try { cur.a.volume = Math.max(0, Math.min(1, outVol(cur))); } catch (_) {} }
    if (busy) raf = requestAnimationFrame(_tick);
  }
  const fading = [];
  const _kick = () => { if (!raf) raf = requestAnimationFrame(_tick); };

  function _play(track) {
    const base = D().dossier || 'music/';
    const a = new Audio(/^(https?:)?\/\//.test(track.file) ? track.file : base + track.file);
    a.preload = 'auto'; a.loop = (queue.length === 1);
    const c = { a, t: track, gain: 0 };
    a.volume = 0;
    a.addEventListener('ended', () => { if (cur === c) _next(); });
    a.addEventListener('error', () => { if (cur === c) { queue = queue.filter(t => t !== track); if (!queue.length) { _stop(); return; } idx = idx % queue.length; _next(true); } });
    if (cur) fading.push(cur);
    cur = c; used[track.file] = track;
    const p = a.play(); if (p && p.catch) p.catch(() => {});
    _kick(); _refresh();
  }
  function _next(fromError) {
    if (!queue.length) return; if (!fromError) idx = (idx + 1) % queue.length; _play(queue[idx]);
  }
  function _stop() { if (cur) { fading.push(cur); cur = null; _kick(); } _refresh(); }

  function setScene(sc) {
    if (sc === scene) return; scene = sc; if (!unlocked) return; _apply();
  }
  function _apply() {
    const ln = liste(scene);
    if (ln === listName && (cur || !ln)) return;       // même playlist : on ne relance pas
    listName = ln;
    if (!ln) { queue = []; _stop(); return; }
    queue = shuffle(D().pistes[ln]); idx = 0; _play(queue[0]);
  }

  /* ───────── Détection de la scène (DOM) ───────── */
  function detect() {
    const vis = el => el && el.offsetParent !== null || (el && getComputedStyle(el).position === 'fixed' && getComputedStyle(el).display !== 'none');
    const seq = document.getElementById('cwseq');
    if (seq) return (seq.dataset && seq.dataset.mu) || 'semaine';
    if (document.getElementById('ag-bilan-ok')) return 'fin';
    if (document.getElementById('cwtitle') || document.getElementById('cwpr') || document.getElementById('auth-screen')) return 'titre';
    const act = document.querySelector('[id^="screen-"].active'); const id = act ? act.id : '';
    if (id) return 'bureau';
    return scene || 'bureau';
  }
  let timer = 0; const schedule = () => { clearTimeout(timer); timer = setTimeout(() => setScene(detect()), 250); };

  /* ───────── Interface : petit bouton 🎵 ───────── */
  function _css() {
    if (document.getElementById('cwmusic-css')) return; const s = document.createElement('style'); s.id = 'cwmusic-css';
    s.textContent = `#cwmusic{position:fixed;right:14px;bottom:14px;z-index:99990;font-family:'Figtree',system-ui,sans-serif;color:#F5EFE6}
    #cwmusic .mu-b{width:40px;height:40px;border-radius:50%;border:1px solid #574575;background:rgba(33,23,54,.92);color:#E3C58F;font-size:1.1rem;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.5)}#cwmusic .mu-b:hover{border-color:#E3C58F}
    #cwmusic .mu-p{display:none;position:absolute;right:0;bottom:48px;width:250px;background:rgba(21,14,36,.97);border:1px solid #574575;border-radius:14px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.6)}#cwmusic.open .mu-p{display:block}
    #cwmusic .mu-t{font:700 .8rem 'Red Hat Display','Figtree',sans-serif;color:#E3C58F;margin-bottom:2px}#cwmusic .mu-n{font-size:.78rem;color:#CFC4E0;min-height:1.2em;overflow-wrap:anywhere}
    #cwmusic .mu-r{display:flex;align-items:center;gap:8px;margin-top:9px}#cwmusic input[type=range]{flex:1;accent-color:#E3C58F}
    #cwmusic .mu-s{border:1px solid #574575;background:transparent;color:#B9ADCB;border-radius:8px;padding:3px 9px;font-size:.74rem;cursor:pointer}#cwmusic .mu-s:hover{color:#fff;border-color:#B9ADCB}
    #cwmusic .mu-c{display:none;margin-top:9px;font-size:.7rem;color:#B9ADCB;line-height:1.35;max-height:160px;overflow:auto}#cwmusic.cr .mu-c{display:block}`;
    document.head.appendChild(s);
  }
  function _ui() {
    if (ui || !document.body) return; _css();
    ui = document.createElement('div'); ui.id = 'cwmusic';
    ui.innerHTML = `<button class="mu-b" title="Musique" aria-label="Musique">🎵</button><div class="mu-p"><div class="mu-t">Musique</div><div class="mu-n" id="mu-n">—</div>
      <div class="mu-r"><button class="mu-s" id="mu-m">🔊</button><input type="range" id="mu-v" min="0" max="100"><button class="mu-s" id="mu-x" title="Piste suivante">⏭</button></div>
      <div class="mu-r"><button class="mu-s" id="mu-c">Crédits</button></div><div class="mu-c" id="mu-cr"></div></div>`;
    document.body.appendChild(ui);
    ui.querySelector('.mu-b').addEventListener('click', () => ui.classList.toggle('open'));
    const v = ui.querySelector('#mu-v'); v.value = Math.round(vol() * 100);
    v.addEventListener('input', () => { S.vol = v.value / 100; if (S.vol > 0) S.mute = false; save(); _kick(); _refresh(); });
    ui.querySelector('#mu-m').addEventListener('click', () => { S.mute = !S.mute; save(); _kick(); _refresh(); });
    ui.querySelector('#mu-x').addEventListener('click', () => { if (queue.length > 1) _next(); });
    ui.querySelector('#mu-c').addEventListener('click', () => { ui.classList.toggle('cr'); _refresh(); });
    _refresh();
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function _refresh() {
    if (!ui) return; const n = ui.querySelector('#mu-n'); const t = cur && cur.t;
    n.textContent = t ? `${t.titre || t.file}${t.auteur ? ' — ' + t.auteur : ''}` : (Object.values(D().pistes || {}).some(l => l && l.length) ? '—' : 'Aucune piste (voir musique-data.js)');
    ui.querySelector('#mu-m').textContent = (S.mute || vol() === 0) ? '🔇' : '🔊'; ui.querySelector('#mu-v').value = Math.round(vol() * 100);
    ui.querySelector('.mu-b').textContent = (S.mute || vol() === 0) ? '🔇' : '🎵';
    ui.querySelector('#mu-cr').innerHTML = credits(true);
  }
  /** Liste des crédits (toutes les pistes du catalogue). html=true → balisage. */
  function credits(html) {
    const seen = {}, L = []; Object.values(D().pistes || {}).forEach(l => (l || []).forEach(t => { if (!seen[t.file]) { seen[t.file] = 1; L.push(t); } }));
    if (!L.length) return html ? 'Aucune piste.' : '';
    return L.map(t => html ? `♪ <b>${esc(t.titre || t.file)}</b>${t.auteur ? ' — ' + esc(t.auteur) : ''}${t.licence ? ' · ' + esc(t.licence) : ''}${t.url ? ` · <a href="${esc(t.url)}" target="_blank" rel="noopener" style="color:#E3C58F">lien</a>` : ''}`
      : `"${t.titre || t.file}" ${t.auteur || ''}${t.licence ? ' — ' + t.licence : ''}${t.url ? ' — ' + t.url : ''}`.trim()).join(html ? '<br>' : '\n');
  }

  /* ───────── Démarrage ───────── */
  function _unlock() {
    if (unlocked) return; unlocked = true; ['pointerdown', 'keydown', 'touchstart'].forEach(e => document.removeEventListener(e, _unlock, true));
    scene = detect(); listName = '__none__'; _apply();
  }
  function init() {
    _ui();
    ['pointerdown', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, _unlock, true));
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    scene = detect();
  }
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init(); }
  return { setScene, detect, credits, next: () => { if (queue.length > 1) _next(); }, _state: () => ({ scene, listName, cur: cur && cur.t && cur.t.file, queue: queue.map(t => t.file), unlocked }) };
})();
if (typeof window !== 'undefined') window.CWMusic = CWMusic;
