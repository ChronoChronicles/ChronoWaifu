/**
 * collection.js — La Collection de l'agence : mémoire des illustrations vues (Compendium), statistiques de la partie,
 * journal de l'agence et trophées (dont le tirage de tenues pour aider à compléter le catalogue).
 *
 * Données : player.agence.collec  { vues, s (stats), jr (journal), tr (trophées), att (tirages en attente), nv (nouveautés) }.
 * Branché sur agence.js : CWCollection.apresSemaine(a, bilan) en fin de semaine, CWCollection.onResolu(s, choix) à chaque décision.
 * L'écran (onglets Compendium / Stats / Journal / Trophées) se dessine dans #screen-catalogue via CWCatalogueUI.
 */
const CWCollection = (() => {
  'use strict';
  const A = () => window.CWAgence;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('fr-FR');
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rngFrom = seed => { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; };

  /* ───────────── État ───────────── */
  function _init(a) {
    const H = a.historique || []; const sum = k => H.reduce((s, h) => s + (h[k] || 0), 0);
    return { v: 1, vues: {}, nv: {}, jr: [], tr: {}, att: [], connues: null,
      depuis: Math.max(1, (a.semaine || 1) - H.length),
      s: { semaines: Math.max(0, (a.semaine || 1) - 1), gains: Math.max(0, sum('gains')), depenses: 0, repGagnee: Math.max(0, sum('reputation')), scandales: sum('scandales'),
           meilleureSemaine: H.reduce((m, h) => Math.max(m, h.gains || 0), 0), plusGrosCachet: 0, metiers: 0, superbes: 0, echecs: 0, formations: 0,
           resolus: 0, chances: 0, viesVecues: 0, mariages: 0, naissances: 0, grossesses: 0, ruptures: 0, couples: 0, contrats: 0, tenuesTirees: 0, parMetier: {}, rangMax: 0, detteMax: 0 } };
  }
  function st() { const a = A().ensure(); if (!a.collec) a.collec = _init(a); return a.collec; }
  const nomInst = id => { const i = CWGameState.getPlayerChar(id); if (!i) return 'Une mannequin'; const d = CWGameState.getCharDef(i.charId) || {}; return i.nickname || d.name || 'Une mannequin'; };
  function note(c, sem, ic, t, k) { c.jr.unshift({ s: sem, ic, t, k }); if (c.jr.length > 400) c.jr.length = 400; }

  /* ───────────── Illustrations (compendium) ───────────── */
  const CATS = { vie: ['💞', 'Vie privée'], monde: ['🌍', 'Monde'], riv: ['⚔️', 'Rivales'], jour: ['📅', 'Journées'] };
  const VIE_X = { anniv: 'Un anniversaire', conge: 'Le début du congé', naissanceJour: 'Bienvenue au bébé !' };
  const JOUR_X = { calme: 'Journée calme', formation: 'Formation', repos: 'Journée de repos', finBonne: 'Belle fin de semaine', finMauvaise: 'Fin de semaine difficile' };
  function catalogueImages() {
    const out = []; const W = window; const ag = A();
    const add = (cat, id, titre, ic, url, bon) => { if (url) out.push({ k: cat + ':' + id, cat, id, titre, ic, url, bon }); };
    Object.keys(W.CW_VIE_IMG || {}).forEach(id => { const ev = (ag.VIE || []).find(e => e.id === id); add('vie', id, ev ? ev.titre : (VIE_X[id] || id), '💞', W.CW_VIE_IMG[id], ev ? !!ev.bon : id !== 'conge'); });
    Object.keys(W.CW_MONDE_IMG || {}).forEach(id => { const m = (ag.MONDE || []).find(e => e.id === id); add('monde', id, m ? m.name : id, m ? m.icon : '🌍', W.CW_MONDE_IMG[id], m ? m.type === 'pos' : true); });
    Object.keys(W.CW_RIV_IMG || {}).forEach(id => { const o = (ag.OPS || {})[id]; add('riv', id, o ? o.nom : id, o ? o.icon : '⚔️', W.CW_RIV_IMG[id], o ? !!o.bon : true); });
    Object.keys(W.CW_JOUR_IMG || {}).forEach(id => { const m = ag.METIER_BY_ID && ag.METIER_BY_ID[id]; add('jour', id, m ? m.name : (JOUR_X[id] || id), m ? ((ag.FAMILLES[m.famille] || {}).icon || '📅') : '📅', W.CW_JOUR_IMG[id], id !== 'finMauvaise'); });
    return out;
  }
  /** Note une illustration comme vue. Retourne true si c'est la première fois. */
  function voir(c, key, sem) {
    const v = c.vues[key]; if (v) { v.n++; v.s1 = sem; return false; }
    c.vues[key] = { n: 1, s0: sem, s1: sem }; c.nv[key] = 1; return true;
  }
  /** Clé de l'image de la journée j (même règle que la séquence animée). */
  function cleJour(b, j) {
    const L = (b.lignes || []).filter(l => l.j === j); if (!L.length) return 'calme';
    const score = l => l.scandale ? 1e6 : l.kind === 'metier' ? (l.resultat === 'superbe' ? 5e5 : 0) + (l.gain || 0) + (l.resultat === 'echec' ? 4e5 : 0) : l.kind === 'formation' ? 50 : 10;
    const m = L.slice().sort((x, y) => score(y) - score(x))[0];
    return m.kind === 'metier' ? m.metier : m.kind === 'formation' ? 'formation' : 'repos';
  }

  /* ───────────── Trophées ───────────── */
  /** Chaque palier donne une tenue à choisir (3 propositions) ; or0 = petite somme croissante en plus (0 = aucune). Total visé : 50 tenues. */
  const R = (n, or0) => Array.from({ length: n }, (_, i) => ({ or: or0 ? or0 * (1 + i) : 0, tenue: 1 }));
  const TR = [
    { id: 'catalogue', nom: 'Grand catalogue', ic: '📖', txt: n => `Compléter le catalogue à ${n} %`, m: x => x.cat.pct, tiers: [15, 25, 35, 45, 55, 65, 80, 100], rec: R(8, 0) },
    { id: 'compendium', nom: 'Collectionneuse d\'images', ic: '🖼️', txt: n => `Compléter le compendium à ${n} %`, m: x => x.comp.pct, tiers: [10, 20, 30, 40, 55, 70, 85, 100], rec: R(8, 0) },
    { id: 'recrues', nom: 'Chasseuse de talents', ic: '🌟', txt: n => `Recruter ${n} mannequins`, m: x => x.cat.mannequins.got, tiers: [5, 15, 30, 60, 100], rec: R(5, 5) },
    { id: 'garderobe', nom: 'Garde-robe', ic: '👗', txt: n => `Débloquer ${n} tenues`, m: x => x.cat.tenues.got, tiers: [10, 30, 60, 100, 160], rec: R(5, 5) },
    { id: 'rayonnement', nom: 'Rayonnement', ic: '🏛️', txt: n => `Atteindre le niveau ${n} de l'agence`, m: x => x.niv, tiers: [4, 8, 12], rec: R(3, 8) },
    { id: 'gains', nom: 'Fortune', ic: '💰', txt: n => `Gagner ${fmt(n)} au total`, m: x => x.S.gains, tiers: [15000, 75000, 300000, 1000000], rec: R(4, 8) },
    { id: 'semaines', nom: 'Persévérance', ic: '📆', txt: n => `Diriger l'agence pendant ${n} semaines`, m: x => x.S.semaines, tiers: [15, 40, 80, 150], rec: R(4, 8) },
    { id: 'metiers', nom: 'Cœur de métier', ic: '🎬', txt: n => `Réussir ${fmt(n)} activités`, m: x => x.S.metiers, tiers: [100, 400, 1000], rec: R(3, 8) },
    { id: 'varietes', nom: 'Touche-à-tout', ic: '🎭', txt: n => `Réussir ${n} métiers différents`, m: x => Object.keys(x.S.parMetier || {}).length, tiers: [8, 15], rec: R(2, 10) },
    { id: 'superbes', nom: 'Éclat', ic: '✨', txt: n => `Obtenir ${n} résultats superbes`, m: x => x.S.superbes, tiers: [25, 150], rec: R(2, 10) },
    { id: 'resolus', nom: 'Gestion de crise', ic: '🛡️', txt: n => `Trancher ${n} scandales ou imprévus`, m: x => x.S.resolus, tiers: [10, 40], rec: R(2, 10) },
    { id: 'mariages', nom: 'Cœurs unis', ic: '💍', txt: n => `Célébrer ${n} mariage${n > 1 ? 's' : ''}`, m: x => x.S.mariages, tiers: [1, 5], rec: R(2, 10) },
    { id: 'sublimees', nom: 'Maîtrise', ic: '✦', txt: n => `Sublimer ${n} mannequin${n > 1 ? 's' : ''} au niveau 6`, m: x => x.subl6, tiers: [1, 3, 5], rec: [{ or: 20 }, { or: 40 }, { or: 80 }] },
    { id: 'liens', nom: 'Liens indéfectibles', ic: '💞', txt: n => `${n} mannequin${n > 1 ? 's' : ''} Inséparable${n > 1 ? 's' : ''}`, m: x => x.lies, tiers: [1, 3], rec: [{ or: 20 }, { or: 60 }] },
    { id: 'naissances', nom: 'Berceau', ic: '👶', txt: n => `Accueillir ${n} naissance${n > 1 ? 's' : ''}`, m: x => x.S.naissances, tiers: [1, 5], rec: R(2, 10) }
  ];
  const _recTxt = r => [r.or ? `💰 ${fmt(_or(r.or))}` : '', r.tenue ? `👗 ${r.tenue > 1 ? r.tenue + ' tenues' : 'une tenue'}` : ''].filter(Boolean).join(' · ');
  function _ctx() {
    const c = st(); const cat = A().catalogueStats(); const im = catalogueImages(); const got = im.filter(i => c.vues[i.k]).length;
    return { c, S: c.s, cat, comp: { got, total: im.length, pct: im.length ? got / im.length * 100 : 0 }, niv: A().niveauAgence(), subl6: (CWGameState.getPlayer().collection || []).filter(i => A().subl(i.instanceId) >= 6).length, lies: (CWGameState.getPlayer().collection || []).filter(i => A().affection(i.instanceId).palier >= 4).length };
  }
  /** Tenues encore verrouillées des mannequins déjà recrutées (hors tenues exclusives). */
  function _candidats() {
    const out = []; (CWGameState.getPlayer().collection || []).forEach(inst => {
      const def = CWGameState.getCharDef(inst.charId); if (!def || def.evolutionStage) return;
      A().tenuesInfo(inst.instanceId).forEach(t => { if (!t.debloquee && !(t.def && (t.def.exclusive || t.def.noTirage))) out.push({ mid: inst.instanceId, tid: t.id, charId: inst.charId }); }); });
    return out;
  }
  function _tirer(att) {
    const cand = _candidats(); if (!cand.length) return [];
    const rng = rngFrom(hash(att.id)); const parM = {}; cand.forEach(x => (parM[x.mid] = parM[x.mid] || []).push(x));
    const ids = Object.keys(parM); const out = [];
    while (out.length < 3 && ids.length) { const i = Math.floor(rng() * ids.length); const m = ids.splice(i, 1)[0]; const L = parM[m]; out.push(L[Math.floor(rng() * L.length)]); }
    return out;
  }
  function _or(v) { return Math.round(v * 90 * (1 + 0.2 * A().niveauAgence()) / 10) * 10; }
  /** Vérifie tous les trophées : donne l'argent, met en attente les tirages de tenues. Retourne les paliers nouvellement atteints. */
  function verifier(sem) {
    const x = _ctx(); const c = x.c; const nouveaux = []; sem = sem == null ? A().ensure().semaine : sem;
    TR.forEach(t => { const cur = t.m(x); const have = c.tr[t.id] || 0;
      for (let i = have; i < t.tiers.length; i++) { if (cur + 1e-9 < t.tiers[i]) break;
        c.tr[t.id] = i + 1; const r = t.rec[i] || {}; const or = r.or ? _or(r.or) : 0; if (or) CWGameState.modifyResources({ gold: or });
        for (let n = 0; n < (r.tenue || 0); n++) c.att.push({ id: `${t.id}_${i}_${n}`, src: `${t.nom} · palier ${i + 1}`, ic: t.ic, choix: null });
        note(c, sem, t.ic, `Trophée « ${t.nom} » : palier ${i + 1} atteint`, 'succes');
        nouveaux.push({ id: t.id, nom: t.nom, ic: t.ic, palier: i + 1, txt: t.txt(t.tiers[i]), or, tenues: r.tenue || 0 }); } });
    return nouveaux;
  }
  /** Prépare (une seule fois) les 3 tenues proposées pour un tirage en attente. */
  function choixDe(attId) {
    const c = st(); const at = c.att.find(z => z.id === attId); if (!at) return null;
    if (!at.choix) at.choix = _tirer(at); return at;
  }
  /** Le joueur choisit l'une des tenues proposées (idx) ; sans candidate, le tirage est converti en argent. */
  function reclamer(attId, idx) {
    const c = st(); const a = A().ensure(); const k = c.att.findIndex(z => z.id === attId); if (k < 0) return { error: 'absent' };
    const at = choixDe(attId); const sem = a.semaine;
    if (!at.choix.length) { const or = _or(40); CWGameState.modifyResources({ gold: or }); c.att.splice(k, 1); note(c, sem, '💰', `Plus aucune tenue à débloquer : ${fmt(or)} versés à la place`, 'succes'); return { or }; }
    const ch = at.choix[idx]; if (!ch) return { error: 'choix' };
    const inst = CWGameState.getPlayerChar(ch.mid); if (!inst) return { error: 'mannequin' };
    const mq = a.mannequins[ch.mid]; mq.tenues = mq.tenues || {}; mq.tenues[ch.tid] = true;
    a.catTen = a.catTen || {}; (a.catTen[inst.charId] = a.catTen[inst.charId] || {})[ch.tid] = true;
    c.s.tenuesTirees++; c.att.splice(k, 1);
    const ti = A().tenuesInfo(ch.mid).find(t => t.id === ch.tid);
    note(c, sem, '👗', `${nomInst(ch.mid)} débloque la tenue « ${ti ? ti.def.name : ch.tid} »`, 'succes');
    verifier(sem); return { ok: true, mid: ch.mid, tid: ch.tid };
  }

  /* ───────────── Branchements agence ───────────── */
  /** Appelé par lancerSemaine, juste avant le passage à la semaine suivante. */
  function apresSemaine(a, bilan) {
    const c = st(); const S = c.s; const sem = bilan.semaine; const nvAvant = Object.keys(c.nv).length;
    S.semaines += 1; S.gains += Math.max(0, bilan.gains || 0); S.depenses += (bilan.loyer || 0) + (bilan.salaires || 0); S.repGagnee += Math.max(0, bilan.reputation || 0);
    if ((bilan.gains || 0) > S.meilleureSemaine) { if (S.meilleureSemaine > 0 && sem > 3) note(c, sem, '🏅', `Record : meilleure semaine à ${fmt(bilan.gains)} de gains`, 'agence'); S.meilleureSemaine = bilan.gains; }
    (bilan.lignes || []).forEach(l => {
      if (l.kind === 'formation') { S.formations++; return; }
      if (l.kind !== 'metier') return;
      if (l.resultat === 'echec') S.echecs++; else { S.metiers++; if (!(A().METIER_BY_ID[l.metier] || {}).repas && l.metier !== 'repas') S.parMetier[l.metier] = (S.parMetier[l.metier] || 0) + 1; }
      if (l.resultat === 'superbe') S.superbes++;
      if ((l.gain || 0) > S.plusGrosCachet) S.plusGrosCachet = l.gain; });
    S.scandales += (bilan.scandales || []).length;
    (bilan.scandales || []).forEach(s => { if (s.gravite === 'majeur') note(c, sem, '🔥', `Scandale majeur : ${nomInst(s.id)}${s.lieu ? ' (' + s.lieu + ')' : ''}`, 'agence'); });
    if (bilan.rang && (!S.rangMax || bilan.rang < S.rangMax)) S.rangMax = bilan.rang;
    if (bilan.classement && bilan.classement.rang <= 3) note(c, sem, ['🥇', '🥈', '🥉'][bilan.classement.rang - 1], `Classement mensuel : ${bilan.classement.rang}${bilan.classement.rang === 1 ? 'ère' : 'e'} place des agences`, 'agence');
    S.detteMax = Math.max(S.detteMax || 0, bilan.dette || 0);
    (bilan.contratsTermines || []).forEach(k => { S.contrats++; note(c, sem, '📜', `Contrat terminé : ${nomInst(k.id)} (${k.semaines} semaines)`, 'agence'); });
    (bilan.tenuesDebloquees || []).forEach(t => note(c, sem, t.icon || '👗', `${nomInst(t.id)} débloque la tenue « ${t.tenue} »`, 'agence'));
    if (bilan.saison) note(c, sem, bilan.saison.icon || '🎉', `Temps fort : ${bilan.saison.name}`, 'monde');
    if (bilan.monde && bilan.monde.premiere) note(c, sem, bilan.monde.icon || '🌍', `Actualité : ${bilan.monde.name}`, 'monde');
    (bilan.rivNews || []).forEach(n => note(c, sem, n.icon || '⚔️', `${n.nom}`, 'monde'));
    if (bilan.niveau && c.niv && bilan.niveau > c.niv) note(c, sem, '🏛️', `L'agence passe au niveau ${bilan.niveau}`, 'agence'); c.niv = bilan.niveau || c.niv || 1;
    if (bilan.faillite) note(c, sem, '💥', 'Faillite de l\'agence', 'agence');
    // nouvelles recrues (par rapport à la dernière semaine)
    const ids = (CWGameState.getPlayer().collection || []).map(i => i.instanceId);
    if (c.connues) ids.filter(i => !c.connues.includes(i)).forEach(i => note(c, sem, '🌟', `${nomInst(i)} rejoint l'agence`, 'agence'));
    c.connues = ids;
    // illustrations vues cette semaine (on compte même une séquence passée : l'évènement a eu lieu)
    (bilan.vies || []).forEach(v => { if (v.ev) voir(c, 'vie:' + v.ev, sem); });
    if (bilan.monde && bilan.monde.premiere) voir(c, 'monde:' + bilan.monde.id, sem);
    (bilan.rivNews || []).forEach(n => { if (n.type) voir(c, 'riv:' + n.type, sem); });
    for (let j = 0; j < 6; j++) voir(c, 'jour:' + cleJour(bilan, j), sem);
    voir(c, 'jour:' + ((bilan.gains || 0) - (bilan.loyer || 0) - (bilan.salaires || 0) >= 0 ? 'finBonne' : 'finMauvaise'), sem);
    const images = Object.keys(c.nv).length - nvAvant;
    bilan.collec = { images, trophees: verifier(sem) };
  }
  /** Appelé à chaque décision sur un scandale, une bonne surprise ou un évènement de vie privée. */
  function onResolu(s, choix) {
    const c = st(); const S = c.s; const a = A().ensure(); const sem = a.semaine; const e = (choix && choix.eff) || {}; const nm = nomInst(s.id);
    if (s.vie) {
      S.viesVecues++;
      const et = e.etat;
      if (et) {
        if (et.mariee === true) { S.mariages++; note(c, sem, '💍', `${nm} se marie`, 'vie'); }
        else if (et.enfants > 0) { S.naissances++; note(c, sem, '👶', `${nm} donne naissance`, 'vie'); }
        else if (et.enceinte) { S.grossesses++; note(c, sem, '🤰', `${nm} attend un enfant`, 'vie'); }
        else if (et.couple === null) { S.ruptures++; note(c, sem, '💔', `${nm} : rupture`, 'vie'); }
        else if (et.couple === 'couple') { S.couples++; note(c, sem, '💞', `${nm} est en couple`, 'vie'); }
      }
    } else if (s.gravite) S.resolus++; else S.chances++;
    verifier(sem);
  }

  /* ───────────── Écran : Compendium · Stats · Journal · Trophées ───────────── */
  const CSS = `
  #screen-catalogue .cx-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px;padding:0 0 12px;border-bottom:1px solid var(--border)}
  #screen-catalogue .cx-tab{position:relative;border:1px solid var(--border);background:rgba(33,23,54,.9);color:var(--text-dim);border-radius:12px;padding:8px 18px;font:700 .86rem var(--font-body);cursor:pointer;transition:transform .12s,border-color .12s,color .12s}
  #screen-catalogue .cx-tab:hover{transform:translateY(-1px);color:#fff}#screen-catalogue .cx-tab.on{border-color:#E3C58F;color:#E3C58F;background:linear-gradient(135deg,rgba(227,197,143,.16),rgba(33,23,54,.95));box-shadow:0 0 16px rgba(227,197,143,.2)}
  #screen-catalogue .cx-tab i{position:absolute;top:-7px;right:-6px;min-width:20px;height:20px;border-radius:99px;background:#E3C58F;color:#150E24;font:800 .68rem var(--font-body);display:flex;align-items:center;justify-content:center;font-style:normal;padding:0 5px;animation:cxPulse 1.6s infinite}
  #screen-catalogue .cx-hero{display:flex;gap:18px;align-items:center;flex-wrap:wrap;padding:14px 18px;border-radius:16px;border:1px solid rgba(227,197,143,.35);background:linear-gradient(135deg,rgba(46,33,72,.95),rgba(21,14,36,.98));margin-bottom:14px}
  #screen-catalogue .cx-hero b{font-family:var(--font-display);font-size:1.7rem;color:#fff;line-height:1}#screen-catalogue .cx-hero small{display:block;color:var(--text-dim);font-size:.74rem;margin-top:3px}
  #screen-catalogue .cx-bar{flex:1;min-width:200px;height:10px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}#screen-catalogue .cx-bar i{display:block;height:100%;background:linear-gradient(90deg,#B8905A,#E3C58F);border-radius:9px;transition:width 1s cubic-bezier(.2,.8,.2,1)}
  #screen-catalogue .cx-chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
  #screen-catalogue .cx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
  #screen-catalogue .cx-card{position:relative;aspect-ratio:4/3;border-radius:14px;overflow:hidden;border:1px solid rgba(227,197,143,.3);background:#1b1230;cursor:pointer;transition:transform .18s,box-shadow .18s,border-color .18s;animation:cgPop .4s both}
  #screen-catalogue .cx-card:hover{transform:translateY(-3px);border-color:#E3C58F;box-shadow:0 12px 28px rgba(0,0,0,.5),0 0 16px rgba(227,197,143,.2)}
  #screen-catalogue .cx-card img{width:100%;height:100%;object-fit:cover;display:block}
  #screen-catalogue .cx-card.lk{cursor:default;border-color:var(--border);background:repeating-linear-gradient(135deg,#1b1230 0 14px,#211736 14px 28px)}#screen-catalogue .cx-card.lk:hover{transform:none;box-shadow:none;border-color:var(--border)}
  #screen-catalogue .cx-lk{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#7d6f96;font-size:.78rem;text-align:center;padding:0 14px}#screen-catalogue .cx-lk b{font-size:1.6rem}
  #screen-catalogue .cx-ov{position:absolute;left:0;right:0;bottom:0;padding:28px 11px 9px;background:linear-gradient(transparent,rgba(15,10,29,.97) 50%);display:flex;justify-content:space-between;align-items:flex-end;gap:8px}
  #screen-catalogue .cx-ov span{font:700 .86rem var(--font-display);color:#fff;line-height:1.15}#screen-catalogue .cx-ov em{font-style:normal;font-size:.66rem;color:#E3C58F;white-space:nowrap}
  #screen-catalogue .cx-new{position:absolute;top:8px;left:8px;border-radius:99px;padding:2px 10px;font:800 .62rem var(--font-body);background:#E3C58F;color:#150E24;letter-spacing:.08em;animation:cxPulse 1.6s infinite}
  #screen-catalogue .cx-sec{margin:18px 0 8px;font:800 .72rem var(--font-body);letter-spacing:.14em;text-transform:uppercase;color:#E3C58F}
  #screen-catalogue .cx-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
  #screen-catalogue .cx-st{background:rgba(33,23,54,.85);border:1px solid var(--border);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:2px}
  #screen-catalogue .cx-st b{font:700 1.35rem var(--font-display);color:#E3C58F;line-height:1.1}#screen-catalogue .cx-st span{font-size:.72rem;color:var(--text-dim)}
  #screen-catalogue .cx-met{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px 18px}
  #screen-catalogue .cx-m{display:flex;align-items:center;gap:8px;font-size:.78rem;color:var(--text)}#screen-catalogue .cx-m u{flex:1;height:6px;border-radius:5px;background:rgba(255,255,255,.08);overflow:hidden;text-decoration:none}#screen-catalogue .cx-m u i{display:block;height:100%;background:#9CC9AE}
  #screen-catalogue .cx-note{font-size:.72rem;color:var(--text-dim);margin-top:14px}
  #screen-catalogue .cx-jr{display:flex;flex-direction:column;gap:6px}
  #screen-catalogue .cx-j{display:flex;gap:12px;align-items:center;background:rgba(33,23,54,.7);border:1px solid var(--border);border-radius:10px;padding:8px 14px;font-size:.84rem}
  #screen-catalogue .cx-j .w{flex:none;width:58px;font:700 .72rem var(--font-body);color:#E3C58F}#screen-catalogue .cx-j .i{flex:none;font-size:1.15rem}
  #screen-catalogue .cx-tr{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
  #screen-catalogue .cx-t{background:rgba(33,23,54,.85);border:1px solid var(--border);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:7px}
  #screen-catalogue .cx-t.done{border-color:#E3C58F;box-shadow:0 0 14px rgba(227,197,143,.18)}
  #screen-catalogue .cx-t h4{margin:0;display:flex;gap:9px;align-items:center;font:700 .98rem var(--font-display);color:#fff}#screen-catalogue .cx-t h4 span{font-size:1.4rem}
  #screen-catalogue .cx-pips{display:flex;gap:5px;margin-left:auto}#screen-catalogue .cx-pips u{width:12px;height:12px;border-radius:50%;border:2px solid #5a4a80;text-decoration:none}#screen-catalogue .cx-pips u.ok{background:#E3C58F;border-color:#E3C58F;box-shadow:0 0 8px rgba(227,197,143,.6)}
  #screen-catalogue .cx-t p{margin:0;font-size:.8rem;color:var(--text-dim)}#screen-catalogue .cx-t .rw{font-size:.74rem;color:#9CC9AE}
  #screen-catalogue .cx-att{display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:12px 16px;border-radius:14px;border:1px solid #E3C58F;background:linear-gradient(135deg,rgba(227,197,143,.16),rgba(33,23,54,.95));margin-bottom:14px}
  #screen-catalogue .cx-att b{font:700 1rem var(--font-display);color:#fff}#screen-catalogue .cx-att small{display:block;color:var(--text-dim);font-size:.76rem}
  #screen-catalogue .cx-btn{border:0;border-radius:10px;padding:8px 18px;font:800 .82rem var(--font-body);cursor:pointer;color:#150E24;background:linear-gradient(135deg,#F0D9A4,#D4AC66)}#screen-catalogue .cx-btn:hover{filter:brightness(1.08)}
  #cx-modal{position:fixed;inset:0;z-index:9600;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(40,24,70,.88),rgba(8,4,18,.96));animation:cgIn .25s both;font-family:var(--font-body,'Figtree',sans-serif);color:var(--text,#eee)}
  #cx-modal *{box-sizing:border-box}
  #cx-modal .bx{position:relative;width:min(960px,96vw);max-height:94vh;display:flex;flex-direction:column;gap:12px;padding:18px;border-radius:20px;border:1.5px solid rgba(227,197,143,.6);background:linear-gradient(135deg,#251a3d,#150e24);box-shadow:0 30px 80px rgba(0,0,0,.65)}
  #cx-modal .im{border-radius:14px;overflow:hidden;background:#0f0a1d;aspect-ratio:4/3;max-height:62vh;display:flex;align-items:center;justify-content:center;margin:0 auto;width:100%}#cx-modal .im img{width:100%;height:100%;object-fit:contain;display:block}
  #cx-modal h3{margin:0;font:700 1.4rem var(--font-display);color:#fff}#cx-modal .su{font-size:.82rem;color:#b9adcb}
  #cx-modal .x{position:absolute;right:12px;top:12px;z-index:6;width:34px;height:34px;border-radius:50%;border:1px solid var(--line,#3b2d57);background:rgba(21,14,36,.9);color:#cfc2e8;cursor:pointer}#cx-modal .x:hover{color:#fff;border-color:#E3C58F}
  #cx-modal .ar{position:absolute;top:36%;z-index:5;width:38px;height:38px;border-radius:50%;border:1px solid #E3C58F;background:rgba(21,14,36,.88);color:#E3C58F;font-size:1.1rem;cursor:pointer}#cx-modal .ar:disabled{opacity:.25}#cx-modal .ar.l{left:-8px}#cx-modal .ar.r{right:-8px}
  #cx-modal .ch{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
  #cx-modal .ct{position:relative;aspect-ratio:3/4;border-radius:14px;overflow:hidden;border:1.5px solid #5a4a80;cursor:pointer;background:#2e2148;transition:transform .15s,border-color .15s,box-shadow .15s}#cx-modal .ct:hover{transform:translateY(-4px);border-color:#E3C58F;box-shadow:0 0 22px rgba(227,197,143,.35)}
  #cx-modal .ct img{width:100%;height:100%;object-fit:cover;object-position:center 12%;display:block}#cx-modal .ct .ph{height:100%;display:flex;align-items:center;justify-content:center;font-size:3rem}
  #cx-modal .ct .nm{position:absolute;left:0;right:0;bottom:0;padding:34px 10px 10px;background:linear-gradient(transparent,rgba(15,10,29,.97) 45%);font-size:.8rem;color:#d8cdea}#cx-modal .ct .nm b{display:block;font:700 .98rem var(--font-display);color:#fff}
  @keyframes cxPulse{50%{transform:scale(1.12)}}
  `;
  function _css() { if (!document.getElementById('cx-css')) { const s = document.createElement('style'); s.id = 'cx-css'; s.textContent = CSS; document.head.appendChild(s); } }
  const F = { cat: 'tous', jr: 'tous' };
  const IMG_H = { vie: 'Un évènement de la vie privée', monde: 'Une actualité du monde', riv: 'Une action des agences rivales', jour: 'Une journée de travail' };

  /** Nombre de pastilles : nouvelles illustrations non consultées + tirages en attente. */
  function badges() { try { const c = st(); return { comp: Object.keys(c.nv).length, tr: c.att.length }; } catch (_) { return { comp: 0, tr: 0 }; } }

  function draw(tab, mount, onChange) {
    _css(); verifier();
    if (tab === 'comp') _comp(mount, onChange); else if (tab === 'stats') _stats(mount); else if (tab === 'jr') _jr(mount); else if (tab === 'tr') _tr(mount, onChange);
  }
  function _comp(el, onChange) {
    const c = st(); const all = catalogueImages(); const got = all.filter(i => c.vues[i.k]).length; const pct = all.length ? got / all.length * 100 : 0;
    const list = all.filter(i => F.cat === 'tous' || i.cat === F.cat).sort((x, y) => { const a1 = c.vues[x.k], b1 = c.vues[y.k]; if (!!a1 !== !!b1) return a1 ? -1 : 1; if (a1) return (!!c.nv[y.k] - !!c.nv[x.k]) || (b1.s0 - a1.s0); return 0; });
    const chip = (v, l) => `<button class="cg-chip ${F.cat === v ? 'on' : ''}" data-v="${v}">${l}</button>`;
    el.innerHTML = `<div class="cx-hero"><div><b>${got} / ${all.length}</b><small>Illustrations découvertes</small></div><div class="cx-bar"><i style="width:${pct}%"></i></div><div><b>${Math.floor(pct)} %</b><small>Compendium</small></div></div>
      <div class="cx-chips">${chip('tous', 'Toutes')}${Object.keys(CATS).map(k => chip(k, `${CATS[k][0]} ${CATS[k][1]} <small>${all.filter(i => i.cat === k && c.vues[i.k]).length}/${all.filter(i => i.cat === k).length}</small>`)).join('')}</div>
      <div class="cx-grid">${list.map((i, n) => { const v = c.vues[i.k];
        return v ? `<div class="cx-card" data-k="${esc(i.k)}" style="animation-delay:${Math.min(n, 20) * 16}ms"><img src="${esc(i.url)}" alt="" loading="lazy" onerror="this.remove()">${c.nv[i.k] ? '<span class="cx-new">NOUVEAU</span>' : ''}<div class="cx-ov"><span>${esc(i.titre)}</span><em>${v.n > 1 ? '×' + v.n : ''}</em></div></div>`
          : `<div class="cx-card lk" style="animation-delay:${Math.min(n, 20) * 16}ms"><div class="cx-lk"><b>🔒</b><span>${esc(IMG_H[i.cat])}</span></div><div class="cx-ov"><span>???</span></div></div>`; }).join('')}</div>`;
    el.querySelectorAll('.cx-chips [data-v]').forEach(b => b.onclick = () => { F.cat = b.dataset.v; _comp(el, onChange); });
    el.querySelectorAll('.cx-card[data-k]').forEach(k => k.onclick = () => _viewer(list.filter(i => c.vues[i.k]), k.dataset.k, () => { _comp(el, onChange); if (onChange) onChange(); }));
    // l'ouverture de l'onglet compte comme « vu » après un court délai : les badges NOUVEAU disparaissent à la sortie
  }
  function _viewer(items, key, done) {
    const c = st(); let i = Math.max(0, items.findIndex(x => x.k === key));
    const close = () => { document.getElementById('cx-modal')?.remove(); document.removeEventListener('keydown', kd); done && done(); };
    const kd = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
    const go = d => { const n = i + d; if (n < 0 || n >= items.length) return; i = n; paint(); };
    function paint() {
      const it = items[i]; const v = c.vues[it.k]; delete c.nv[it.k];
      let m = document.getElementById('cx-modal'); if (!m) { m = document.createElement('div'); m.id = 'cx-modal'; m.addEventListener('click', e => { if (e.target === m) close(); }); document.body.appendChild(m); }
      m.innerHTML = `<div class="bx"><button class="x" title="Fermer">✕</button><button class="ar l" ${i === 0 ? 'disabled' : ''}>‹</button><button class="ar r" ${i === items.length - 1 ? 'disabled' : ''}>›</button>
        <div class="im"><img src="${esc(it.url)}" alt=""></div><div><h3>${esc(it.ic)} ${esc(it.titre)}</h3><div class="su">${CATS[it.cat][0]} ${CATS[it.cat][1]} · découverte à la semaine ${v.s0} · vue ${v.n} fois${v.n > 1 ? ' (dernière : semaine ' + v.s1 + ')' : ''}</div></div></div>`;
      m.querySelector('.x').onclick = close; m.querySelector('.ar.l').onclick = () => go(-1); m.querySelector('.ar.r').onclick = () => go(1);
    }
    document.removeEventListener('keydown', kd); document.addEventListener('keydown', kd); paint();
  }
  function _stats(el) {
    const c = st(); const S = c.s; const cat = A().catalogueStats(); const all = catalogueImages(); const got = all.filter(i => c.vues[i.k]).length;
    const box = (v, l) => `<div class="cx-st"><b>${v}</b><span>${l}</span></div>`;
    const sec = (t, L) => `<div class="cx-sec">${t}</div><div class="cx-stats">${L.map(([v, l]) => box(v, l)).join('')}</div>`;
    const net = S.gains - S.depenses;
    const M = Object.keys(S.parMetier || {}).map(id => ({ id, n: S.parMetier[id], nom: (A().METIER_BY_ID[id] || {}).name || id })).sort((x, y) => y.n - x.n); const mx = M.length ? M[0].n : 1;
    el.innerHTML = `${sec('Finances', [[fmt(S.gains), 'Argent gagné au total'], [fmt(S.depenses), 'Loyers et salaires payés'], [(net < 0 ? '−' : '') + fmt(Math.abs(net)), 'Bénéfice cumulé'], [fmt(S.meilleureSemaine), 'Meilleure semaine'], [fmt(S.plusGrosCachet), 'Plus gros cachet'], [fmt(S.repGagnee), 'Réputation gagnée']])}
      ${sec('Activité', [[fmt(S.semaines), 'Semaines jouées'], [fmt(S.metiers), 'Activités réussies'], [fmt(S.superbes), 'Résultats superbes'], [fmt(S.echecs), 'Échecs'], [fmt(S.formations), 'Formations suivies'], [Object.keys(S.parMetier || {}).length + ' / ' + A().METIERS.length, 'Métiers différents'], [fmt(S.contrats), 'Contrats menés à terme']])}
      ${sec('Scandales et imprévus', [[fmt(S.scandales), 'Scandales éclatés'], [fmt(S.resolus), 'Scandales tranchés'], [fmt(S.chances), 'Bonnes surprises saisies']])}
      ${sec('Vie privée', [[fmt(S.viesVecues), 'Évènements vécus'], [fmt(S.mariages), 'Mariages'], [fmt(S.naissances), 'Naissances'], [fmt(S.ruptures), 'Ruptures'], [fmt(S.couples), 'Mises en couple']])}
      ${sec('Collection', [[`${cat.mannequins.got} / ${cat.mannequins.total}`, 'Mannequins recrutées'], [`${cat.tenues.got} / ${cat.tenues.total}`, 'Tenues débloquées'], [Math.floor(cat.pct) + ' %', 'Catalogue'], [`${got} / ${all.length}`, 'Illustrations découvertes'], [fmt(S.tenuesTirees), 'Tenues gagnées en trophées'], [S.rangMax ? '№ ' + S.rangMax : '—', 'Meilleur classement mensuel']])}
      ${M.length ? `<div class="cx-sec">Métiers les plus pratiqués</div><div class="cx-met">${M.slice(0, 12).map(m => `<div class="cx-m"><span style="width:150px;flex:none">${esc(m.nom)}</span><u><i style="width:${m.n / mx * 100}%"></i></u><b>${m.n}</b></div>`).join('')}</div>` : ''}
      ${c.depuis > 1 ? `<div class="cx-note">Les compteurs détaillés (scandales tranchés, vie privée, métiers…) sont suivis depuis la semaine ${c.depuis}. Les totaux d'argent, de réputation et de semaines reprennent l'historique disponible.</div>` : ''}`;
  }
  function _jr(el) {
    const c = st(); const K = [['tous', 'Tout'], ['vie', '💞 Vie privée'], ['agence', '🏛️ Agence'], ['monde', '🌍 Monde'], ['succes', '🏆 Succès']];
    const L = c.jr.filter(j => F.jr === 'tous' || j.k === F.jr);
    el.innerHTML = `<div class="cx-chips">${K.map(([v, l]) => `<button class="cg-chip ${F.jr === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="cx-jr">${L.length ? L.slice(0, 150).map(j => `<div class="cx-j"><span class="w">Sem. ${j.s}</span><span class="i">${esc(j.ic)}</span><span>${esc(j.t)}</span></div>`).join('') : '<div class="cg-empty">Rien à raconter pour l\'instant : le journal se remplit au fil des semaines.</div>'}</div>`;
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { F.jr = b.dataset.v; _jr(el); });
  }
  function _tr(el, onChange) {
    const x = _ctx(); const c = x.c;
    const att = c.att.length ? `<div class="cx-att"><span style="font-size:1.8rem">🎁</span><div style="flex:1"><b>${c.att.length} tenue${c.att.length > 1 ? 's' : ''} à choisir</b><small>Trois propositions parmi les mannequins de ton agence : tu en gardes une.</small></div><button class="cx-btn" id="cx-pick">Choisir ma tenue</button></div>` : '';
    el.innerHTML = `${att}<div class="cx-tr">${TR.map(t => { const cur = t.m(x); const have = c.tr[t.id] || 0; const nx = t.tiers[have]; const done = have >= t.tiers.length;
      const r = t.rec[have] || {}; return `<div class="cx-t ${done ? 'done' : ''}"><h4><span>${t.ic}</span>${esc(t.nom)}<div class="cx-pips">${t.tiers.map((_, i) => `<u class="${i < have ? 'ok' : ''}"></u>`).join('')}</div></h4>
        <p>${done ? 'Tous les paliers sont atteints ✦' : esc(t.txt(nx)) + ` <b style="color:#fff">(${fmt(Math.min(cur, nx))} / ${fmt(nx)})</b>`}</p>
        ${done ? '' : `<div class="cx-bar" style="height:7px"><i style="width:${Math.min(100, cur / nx * 100)}%"></i></div><div class="rw">Récompense : ${_recTxt(r) || '—'}</div>`}</div>`; }).join('')}</div>`;
    const p = el.querySelector('#cx-pick'); if (p) p.onclick = () => _pick(() => { _tr(el, onChange); if (onChange) onChange(); });
  }
  function _pick(done) {
    const c = st(); const at = c.att[0]; if (!at) { done && done(); return; } choixDe(at.id);
    const close = () => { document.getElementById('cx-modal')?.remove(); done && done(); };
    let m = document.getElementById('cx-modal'); if (!m) { m = document.createElement('div'); m.id = 'cx-modal'; document.body.appendChild(m); }
    if (!at.choix.length) { m.innerHTML = `<div class="bx"><h3>🎁 ${esc(at.src)}</h3><div class="su">Plus aucune tenue à débloquer pour tes mannequins recrutées : la récompense est convertie en argent.</div><button class="cx-btn" id="cx-ok" style="align-self:flex-start">Récupérer</button></div>`;
      m.querySelector('#cx-ok').onclick = () => { reclamer(at.id, 0); if (st().att.length) _pick(done); else close(); }; return; }
    m.innerHTML = `<div class="bx"><h3>🎁 Choisis une tenue</h3><div class="su">${esc(at.src)} · elle sera débloquée tout de suite pour la mannequin concernée.</div>
      <div class="ch">${at.choix.map((ch, i) => { const inst = CWGameState.getPlayerChar(ch.mid); const info = A().tenuesInfo(ch.mid).find(t => t.id === ch.tid); const def = inst && CWGameState.getCharDef(inst.charId);
        return `<div class="ct" data-i="${i}">${info && info.image ? `<img src="${esc(info.image)}" alt="">` : `<div class="ph">${esc(info ? info.def.icon : '👗')}</div>`}<div class="nm"><b>${esc(nomInst(ch.mid))}</b>${esc(info ? info.def.name : ch.tid)}</div></div>`; }).join('')}</div></div>`;
    m.querySelectorAll('.ct').forEach(t => t.onclick = () => { const r = reclamer(at.id, +t.dataset.i); if (r && r.ok) { if (window.gsap) gsap.to(t, { scale: 1.06, duration: .2, yoyo: true, repeat: 1 }); setTimeout(() => { close(); if (st().att.length) _pick(done); }, 380); } });
  }

  return { st, apresSemaine, onResolu, verifier, catalogueImages, cleJour, voir, draw, badges, css: _css, reclamer, choixDe, TR, BUILD: 'collection-b' };
})();
if (typeof window !== 'undefined') window.CWCollection = CWCollection;
