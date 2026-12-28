/**
 * agence.js — Jeu de gestion « Agence de mannequins » (ChronoWaifu Chronicles)
 *
 * Étape 1 (données) + moteur de la semaine (sans interface).
 * Voir le document de conception pour toutes les règles et constantes.
 *
 * Dépend de : CWGameState, CWGameDatabase (déjà chargés).
 * État persistant : CWGameState.get().player.agence  (sauvegardé avec le joueur)
 * Réutilise : player.currency.gold  = les « pièces »
 *             player.reputation      = la réputation (dépensée au Grand Casting)
 */
const CWAgence = (() => {
  'use strict';

  // ─── DONNÉES ───────────────────────────────────────────────────────────────
  const STATS = [
    { id: 'charme',     name: 'Charme',     icon: '💖' },
    { id: 'sensualite', name: 'Sensualité', icon: '🌹' },
    { id: 'candeur',    name: 'Candeur',    icon: '🌸' },
    { id: 'audace',     name: 'Audace',     icon: '🔥' },
    { id: 'malice',     name: 'Malice',     icon: '🦊' },
    { id: 'endurance',  name: 'Endurance',  icon: '⚡' },
  ];
  const STAT_IDS = STATS.map(s => s.id);

  const FAMILLES = {
    photo:     { name: 'Photo',     icon: '📷' },
    video:     { name: 'Vidéo',     icon: '🎬' },
    spectacle: { name: 'Spectacle', icon: '🎭' },
    digital:   { name: 'Digital',   icon: '💻' },
  };

  // risque : 1 % / 4 % / 8 %
  const RISQUES = { faible: 0.01, moyen: 0.04, eleve: 0.08 };

  const METIERS = [
    { id: 'defile',      n: 1,  name: 'Défilé',                   famille: 'photo',     stats: ['candeur', 'sensualite'],          rep: 0, energie: 15, gain: 300,  risque: 'faible', mini: 'defile' },
    { id: 'shooting',    n: 2,  name: 'Shooting',                 famille: 'photo',     stats: ['candeur', 'charme'],              rep: 0, energie: 12, gain: 220,  risque: 'faible', mini: 'timing' },
    { id: 'pinup',       n: 3,  name: 'Calendrier pin-up',        famille: 'photo',     stats: ['charme', 'sensualite'],           rep: 2, energie: 14, gain: 380,  risque: 'moyen',  mini: 'poses' },
    { id: 'maillot',     n: 4,  name: 'Shooting maillot de bain', famille: 'photo',     stats: ['sensualite', 'candeur'],          rep: 2, energie: 14, gain: 420,  risque: 'moyen',  mini: 'timing' },
    { id: 'boudoir',     n: 5,  name: 'Séance boudoir',           famille: 'photo',     stats: ['sensualite', 'audace'],           rep: 4, energie: 16, gain: 650,  risque: 'eleve',  mini: 'poses' },
    { id: 'clip',        n: 6,  name: 'Clip musical',             famille: 'video',     stats: ['sensualite', 'endurance'],        rep: 3, energie: 22, gain: 550,  risque: 'moyen',  mini: 'rythme' },
    { id: 'parfum',      n: 7,  name: 'Pub parfum de luxe',       famille: 'video',     stats: ['candeur', 'charme'],              rep: 5, energie: 12, gain: 800,  risque: 'faible', mini: null },
    { id: 'court',       n: 8,  name: 'Court-métrage romantique', famille: 'video',     stats: ['charme', 'malice'],               rep: 4, energie: 18, gain: 600,  risque: 'faible', mini: 'dialogues' },
    { id: 'suspense',    n: 9,  name: 'Film à suspense sensuel',  famille: 'video',     stats: ['malice', 'audace'],               rep: 6, energie: 20, gain: 900,  risque: 'moyen',  mini: 'dialogues' },
    { id: 'burlesque',   n: 10, name: 'Burlesque',                famille: 'spectacle', stats: ['audace', 'sensualite'],           rep: 4, energie: 20, gain: 700,  risque: 'eleve',  mini: 'rythme' },
    { id: 'cabaret',     n: 11, name: 'Cabaret de nuit',          famille: 'spectacle', stats: ['charme', 'endurance'],            rep: 3, energie: 22, gain: 500,  risque: 'moyen',  mini: 'rythme' },
    { id: 'vip',         n: 12, name: 'Soirée VIP / hôtesse',     famille: 'spectacle', stats: ['malice', 'charme'],               rep: 5, energie: 16, gain: 750,  risque: 'eleve',  mini: 'dialogues' },
    { id: 'live',        n: 13, name: 'Live privé en streaming',  famille: 'digital',   stats: ['charme', 'audace'],               rep: 1, energie: 10, gain: 250,  risque: 'moyen',  mini: 'idle' },
    { id: 'interview',   n: 14, name: 'Interview piquante',       famille: 'digital',   stats: ['malice', 'charme'],               rep: 3, energie: 8,  gain: 350,  risque: 'moyen',  mini: 'dialogues' },
    { id: 'egerie',      n: 15, name: 'Égérie de luxe',           famille: 'digital',   stats: ['candeur', 'malice', 'charme'],    rep: 8, energie: 15, gain: 1500, risque: 'faible', mini: null, longTerme: 4 },
  ];
  // Activité spéciale : repas d'affaires (seule activité possible pendant la pause de 12h à 14h)
  const REPAS = { id: 'repas', n: 99, name: "Déjeuner d'affaires", famille: 'digital', stats: ['charme', 'malice'], rep: 2, energie: 4, gain: 260, risque: 'faible', mini: null, repas: true };
  const METIER_BY_ID = Object.fromEntries(METIERS.concat([REPAS]).map(m => [m.id, m]));

  const CC = () => window.CWCaracteres;   // caractères, raretés, tags, tenues (caracteres.js)

  const CONFIG = {
    jours: 6,                                               // lundi → samedi ; les activités longues sont dans une 7e colonne
    heures: { debut: 10, fin: 19, pauseDebut: 12, pauseFin: 14 },   // agenda 10h–19h, pause déjeuner 12h–14h
    energieBase: 60, energiePartEndurance: 0.2,
    repos: 20, reposJourneeBonus: 15, seuilFatigue: 30,
    maxHeuresJour: 6, maxHeuresSemaine: 30, semainesParCasting: 4,                // plafonds de travail par mannequin (formations exclues)
    reposJour: 12, reposParHeureLibre: 3,                  // énergie récupérée chaque soir
    difficulte: { base: 50, parPrestige: 40 },
    seuilsRenommee: [0, 100, 300, 700, 1300, 2200, 3500, 5200, 7500, 10500],
    emplacementsBase: 2, emplacementsMax: 12,
    loyerParNiveau: 200,
    primeMannequin: 0.20,
    scandale: { max: 0.35, audaceDiv: 600, maliceDiv: 900, fatigueMult: 1.5 },
    formationGain: 8,                                      // points de stat par formation
    tagPct: 0.05, tagPlafond: 0.10,                        // tags : ±5 % de gain, plafond ±10 %
    lassitudeMax: 3, lassitudeMalus: { 0: 1, 1: 1, 2: 0.9, 3: 0.75 },
    departPieces: 1000,
  };

  // ─── OUTILS ────────────────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rngFrom(seed) {                                   // mulberry32
    let a = (seed >>> 0) || 1;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const S = () => CWGameState.get();
  const P = () => S().player;

  // ─── ÉTAT AGENCE ───────────────────────────────────────────────────────────
  function defaultAgence() {
    return { version: 2, semaine: 1, renommee: 0, actifs: [], mannequins: {}, offres: [], planning: {},
             derniersResultats: null, historique: [], castingSemaine: 0, tendance: [] };
  }
  /** Garantit l'existence de l'état (idempotent) et des mannequins actifs de départ. */
  function ensure() {
    const p = P();
    if (!p.agence) { p.agence = defaultAgence(); try { CWGameState.modifyResources({ gold: CONFIG.departPieces }); } catch (_) {} }
    const a = p.agence;
    if (!a.actifs) a.actifs = [];
    if (!a.mannequins) a.mannequins = {};
    if (!a.planning) a.planning = {};
    // Mannequins actifs : on retire celles qui n'existent plus, on complète jusqu'au nombre d'emplacements
    a.actifs = a.actifs.filter(id => (p.collection || []).some(c => c.instanceId === id));
    if (a.actifs.length === 0) {
      const sorted = [...(p.collection || [])].sort((x, y) => (y.level || 1) - (x.level || 1));
      a.actifs = sorted.slice(0, emplacements()).map(c => c.instanceId);
    }
    a.actifs.forEach(id => { if (!a.mannequins[id]) a.mannequins[id] = freshMannequin(id); });
    if (!a.tenuesJour) a.tenuesJour = {};
    if (!a.offres || !a.offres.length || a.version < 2 || a.offres.some(o => o.debut == null)) { a.version = 2; a.planning = {}; a.tenuesJour = {}; a.offres = genererOffres(a.semaine); }
    return a;
  }
  function freshMannequin(id) { return { energie: energieMax(id), humeur: 70, lassitude: 0, indispoJusqua: 0, semainesTravaillees: 0, reussites: {}, compteurs: { metier: {}, fam: {} }, tenues: {} }; }

  function niveauAgence(renommee = ensure().renommee) {
    let n = 1; CONFIG.seuilsRenommee.forEach((s, i) => { if (renommee >= s) n = i + 1; }); return n;
  }
  function emplacements() { return clamp(CONFIG.emplacementsBase + niveauAgence(S().player.agence?.renommee || 0), 3, CONFIG.emplacementsMax); }

  // ─── STATS D'UN MANNEQUIN ──────────────────────────────────────────────────
  function _def(inst) { return CWGameState.getCharDef(inst.charId); }
  const _tagObjs = def => (def.tags || []).map(id => (S().tags || []).find(t => t.id === id)).filter(Boolean);
  /**
   * Les 6 stats de gestion : 100 × rareté × niveau × caractère × tags (+ formations, + bonus de la tenue portée).
   * opts.tenue : configuration effective d'une tenue (bonus de stat du jour).
   */
  function stats(instanceId, opts = {}) {
    const inst = CWGameState.getPlayerChar(instanceId); if (!inst) return null;
    const def = _def(inst); const R = CC().RARETES[def.rarity] || CC().RARETES.common;
    const k = CC().of(def);
    const out = CC().stats(def.rarity, k ? k.id : null, def.caractere2, _tagObjs(def), Math.min(inst.level || 1, R.cap));
    const mq = P().agence && P().agence.mannequins && P().agence.mannequins[instanceId];
    if (mq && mq.formation) STAT_IDS.forEach(s => { out[s] += mq.formation[s] || 0; });
    const sb = opts.tenue && opts.tenue.statBonus;
    if (sb && out[sb.stat] != null) out[sb.stat] = Math.round(out[sb.stat] * (1 + sb.pct / 100));
    return out;
  }
  /** Stats à leur cap (niveau maximal de la rareté) : sert aux conditions « % du cap ». */
  function statsCap(instanceId) {
    const inst = CWGameState.getPlayerChar(instanceId); const def = _def(inst); const k = CC().of(def);
    return CC().stats(def.rarity, k ? k.id : null, def.caractere2, _tagObjs(def), 'cap');
  }
  const PASSIF_DE = { charme: 'prestige', sensualite: 'frisson', candeur: 'imagesage', audace: 'coup', malice: 'carnet', endurance: 'distance' };
  /** Passifs actifs avec leur poids : principal = 1, secondaire (Légendaire / Mythique) = 0,5. */
  function passifs(instanceId) {
    const inst = CWGameState.getPlayerChar(instanceId); const def = inst ? _def(inst) : null; const w = {};
    if (!def) return w;
    const k1 = CC().of(def), k2 = (def.rarity === 'legendary' || def.rarity === 'mythic') ? CC().BY_ID[def.caractere2] : null;
    if (k1) w[PASSIF_DE[k1.aimee]] = 1;
    if (k2) w[PASSIF_DE[k2.aimee]] = (w[PASSIF_DE[k2.aimee]] || 0) + 0.5;
    return w;
  }
  function energieMax(instanceId) { const st = stats(instanceId); return Math.round(CONFIG.energieBase + (st ? st.endurance : 0) * CONFIG.energiePartEndurance); }
  function maxHeuresParJour() { return CONFIG.maxHeuresJour; }


  // ─── TAGS DE LA SEMAINE ────────────────────────────────────────────────────
  const _tagCache = {};
  /** 3 tags « à l'honneur » par semaine (+5 % de gain pour les mannequins qui les portent). */
  function tagsHonneur(semaine = ensure().semaine) {
    const ids = (S().tags || []).map(t => t.id);
    const key = semaine + ':' + ids.length; if (_tagCache[key]) return _tagCache[key];
    const r = rngFrom(semaine * 31337 + 5); const pool = ids.slice(); const out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return (_tagCache[key] = out);
  }
  /** Bonus / malus de gain dû aux tags (honneur, recherché par le client, tabou), plafonné à ±10 %. */
  function tagGain(def, o, semaine = ensure().semaine) {
    const mine = def.tags || []; let g = 0; const detail = [];
    if (mine.some(t => tagsHonneur(semaine).includes(t))) { g += CONFIG.tagPct; detail.push('honneur'); }
    if (o && o.tagsVoulus && mine.some(t => o.tagsVoulus.includes(t))) { g += CONFIG.tagPct; detail.push('recherche'); }
    if (o && o.tagTabou && mine.includes(o.tagTabou)) { g -= CONFIG.tagPct; detail.push('tabou'); }
    return { pct: clamp(g, -CONFIG.tagPlafond, CONFIG.tagPlafond), detail };
  }

  // ─── TENUES ────────────────────────────────────────────────────────────────
  const tenuesGlobales = () => (CWGameState.getTenues ? CWGameState.getTenues() : null) || CC().TENUES_DEFAUT;
  const _famille = metierId => (METIER_BY_ID[metierId] || {}).famille;
  function _condEval(instanceId, k) {
    const a = ensure(); const mq = a.mannequins[instanceId]; const inst = CWGameState.getPlayerChar(instanceId);
    const cpt = (mq && mq.compteurs) || { metier: {}, fam: {} };
    let cur = 0, req = k.valeur || k.n || 0;
    if (k.type === 'metier') { req = k.n; cur = String(k.cible).startsWith('fam:') ? (cpt.fam[k.cible.slice(4)] || 0) : (cpt.metier[k.cible] || 0); }
    else if (k.type === 'stat') { const cap = statsCap(instanceId)[k.stat] || 0; req = k.unite === 'pct' ? Math.round(cap * k.valeur / 100) : k.valeur; cur = stats(instanceId)[k.stat] || 0; }
    else if (k.type === 'niveau') cur = inst ? inst.level || 1 : 1;
    else if (k.type === 'affinite') cur = (inst && CWGameState.getCharacterAffectionTier ? CWGameState.getCharacterAffectionTier(inst).level : 0) || 0;
    else if (k.type === 'agence') cur = niveauAgence(a.renommee);
    let label = CC().condLabel(k); if (k.type === 'stat' && k.unite === 'pct') label = `${CC().STAT_LABEL[k.stat]} ≥ ${req} (${k.valeur} % du cap)`;
    return { ok: cur >= req, cur: Math.min(cur, req), req, label };
  }
  /** Tenues disponibles (selon la rareté / la fiche) d'une mannequin, avec l'avancement de leurs conditions. */
  function tenuesInfo(instanceId) {
    const inst = CWGameState.getPlayerChar(instanceId); if (!inst) return [];
    const def = _def(inst); const mq = ensure().mannequins[instanceId] || {};
    return CC().tenuesDe(def, tenuesGlobales()).filter(v => v.dispo).map(v => {
      const prog = v.conditions.map(k => _condEval(instanceId, k));
      return { id: v.def.id, def: v.def, eff: v, prog, debloquee: !!(mq.tenues && mq.tenues[v.def.id]) || prog.every(p => p.ok), image: v.image };
    });
  }
  /** Marque comme débloquées les tenues dont toutes les conditions sont remplies. Retourne les nouvelles. */
  function verifierTenues(instanceId) {
    const mq = ensure().mannequins[instanceId]; if (!mq) return []; mq.tenues = mq.tenues || {}; const nouvelles = [];
    tenuesInfo(instanceId).forEach(t => { if (!mq.tenues[t.id] && t.prog.every(p => p.ok)) { mq.tenues[t.id] = true; nouvelles.push(t); } });
    return nouvelles;
  }
  const _vise = (eff, o) => o && o.kind === 'metier' && eff.cibles.some(c => String(c).startsWith('fam:') ? c.slice(4) === _famille(o.metier) : c === o.metier);
  /** Tenue choisie ce jour-là : id, 'base' (tenue de base) ou null (non choisie → automatique). */
  function tenueChoisie(instanceId, jour) { const t = ensure().tenuesJour[jour]; return t ? (t[instanceId] || null) : null; }
  /** Tenue réellement portée pour une activité (choix du joueur, sinon la meilleure débloquée pour cette activité). */
  function tenuePortee(instanceId, o) {
    const choix = tenueChoisie(instanceId, o.jour);
    const info = tenuesInfo(instanceId).filter(t => t.debloquee);
    if (choix === 'base') return null;
    if (choix) return info.find(t => t.id === choix) || null;
    return info.filter(t => _vise(t.eff, o)).sort((x, y) => y.eff.gainPct - x.eff.gainPct)[0] || null;
  }
  function choisirTenue(instanceId, jour, tenueId, nbJours = 1) {
    const a = ensure();
    if (tenueId && tenueId !== 'base') { const t = tenuesInfo(instanceId).find(x => x.id === tenueId); if (!t || !t.debloquee) return { error: 'verrouillee' }; }
    for (let d = 0; d < nbJours; d++) { const j = jour + d; a.tenuesJour[j] = a.tenuesJour[j] || {}; if (tenueId) a.tenuesJour[j][instanceId] = tenueId; else delete a.tenuesJour[j][instanceId]; }
    return { ok: true };
  }

  // ─── OFFRES DE LA SEMAINE ──────────────────────────────────────────────────
  const CLIENTS = ['Maison Valmont', 'Studio Éclat', 'Revue Lumière', 'Atelier Perle', 'Galerie Nocturne', 'Agence Mirage',
                   'Parfums Opale', 'Magazine Orchidée', 'Café Concert Rivoli', 'Maison Aurore', 'Label Soie', 'Club Velours'];
  function metiersOuverts(renommee = ensure().renommee) {
    const niv = niveauAgence(renommee);
    return METIERS.filter(m => m.rep <= niv && !m.longTerme);
  }
  // Débuts possibles pour une activité de d heures, en dehors de la pause déjeuner
  function _debuts(d) {
    const H = CONFIG.heures, out = [];
    for (let h = H.debut; h + d <= H.fin; h++) { if (h < H.pauseDebut && h + d > H.pauseDebut) continue; if (h >= H.pauseDebut && h < H.pauseFin) continue; out.push(h); }
    return out;
  }
  // On répartit les activités sur la journée : on choisit les heures de début les moins chargées (agenda lisible)
  function _libre(offres, jour, duree, niv, pick) {
    const poss = _debuts(duree);
    const charge = h => { let m = 0; for (let t = h; t < h + duree; t++) m = Math.max(m, offres.filter(x => !x.long && x.jour === jour && x.debut <= t && t < x.debut + x.duree).length); return m; };
    const mn = Math.min(...poss.map(charge));
    if (mn >= 2) return -1;                                 // jamais plus de 2 activités simultanées (agenda lisible)
    return pick(poss.filter(h => charge(h) === mn));
  }
  /**
   * Offres de la semaine : activités posées dans l'agenda (jour, heure de début, durée en heures).
   * Plus l'agence monte de niveau, plus il y en a, et plus elles sont longues / variées.
   */
  function genererOffres(semaine) {
    const r = rngFrom(semaine * 7919 + 13); const a = S().player.agence || { renommee: 0 };
    const ouverts = metiersOuverts(a.renommee); const niv = niveauAgence(a.renommee); const offres = []; let k = 0;
    const durees = niv < 2 ? [1, 2, 2] : niv < 4 ? [1, 2, 2, 3] : [1, 2, 3, 3, 2];
    const pick = arr => arr[Math.floor(r() * arr.length)];
    for (let jour = 0; jour < CONFIG.jours; jour++) {
      const nb = clamp(1 + niv + Math.floor(r() * 2), 2, 9);
      for (let i = 0; i < nb; i++) {
        const t = r(); const id = `o${semaine}_${k++}`;
        if (niv >= 2 && t < 0.12) {                                              // repas d'affaires (pause déjeuner)
          const debut = r() < 0.5 ? 12 : 13; const duree = debut === 12 ? 1 + (r() < 0.5 ? 1 : 0) : 1;
          offres.push({ id, jour, debut, duree, kind: 'metier', metier: 'repas', prestige: 1 + Math.floor(r() * Math.min(3, niv)), client: pick(CLIENTS) }); continue;
        }
        if (t < 0.22) { const duree = 2; const db = _libre(offres, jour, duree, niv, pick); if (db < 0) continue; offres.push({ id, jour, debut: db, duree, kind: 'formation', stat: STAT_IDS[Math.floor(r() * 6)], name: 'Formation', cout: 100 + Math.floor(r() * 5) * 100 }); continue; }
        const m = pick(ouverts); const duree = pick(durees); const prestige = clamp(1 + Math.floor(r() * (1 + niv / 2)), 1, 5);
        const db2 = _libre(offres, jour, duree, niv, pick); if (db2 < 0) continue;
        const o = { id, jour, debut: db2, duree, kind: 'metier', metier: m.id, prestige, client: pick(CLIENTS) };
        _tagsOffre(o, r, pick);
        if (r() < 0.3) o.reqStat = { stat: m.stats[0], min: Math.round((CONFIG.difficulte.base + CONFIG.difficulte.parPrestige * prestige) * 0.6) };
        offres.push(o);
      }
    }
    if (niv >= 3) {                                                                // activités sur plusieurs jours (7e colonne)
      const nbLong = niv >= 6 ? 2 : 1;
      for (let i = 0; i < nbLong; i++) {
        const m = pick(ouverts.filter(x => x.famille !== 'digital') .concat(ouverts)); const jours = 2 + Math.floor(r() * 2);
        const lo = { id: `o${semaine}_${k++}`, jour: Math.floor(r() * (CONFIG.jours - jours + 1)), debut: 10, duree: jours * 4, jours, long: true, kind: 'metier', metier: m.id,
          prestige: clamp(2 + Math.floor(r() * (1 + niv / 3)), 2, 5), client: pick(CLIENTS) };
        _tagsOffre(lo, r, pick); offres.push(lo);
      }
    }
    return offres;
  }
  /** Environ 1 activité sur 3 recherche 1 ou 2 tags, 1 sur 5 en refuse un (tag tabou). */
  function _tagsOffre(o, r, pick) {
    const ids = (S().tags || []).map(t => t.id); if (!ids.length) return;
    if (r() < 0.33) { const n = r() < 0.4 ? 2 : 1; o.tagsVoulus = []; while (o.tagsVoulus.length < Math.min(n, ids.length)) { const t = pick(ids); if (!o.tagsVoulus.includes(t)) o.tagsVoulus.push(t); } }
    if (r() < 0.2) { const t = pick(ids.filter(x => !(o.tagsVoulus || []).includes(x))); if (t) o.tagTabou = t; }
  }
  const _plage = o => o.long ? [o.jour * 24 + CONFIG.heures.debut, (o.jour + o.jours - 1) * 24 + CONFIG.heures.fin] : [o.jour * 24 + o.debut, o.jour * 24 + o.debut + o.duree];
  const _chevauche = (x, y) => { const [a1, a2] = _plage(x), [b1, b2] = _plage(y); return a1 < b2 && b1 < a2; };
  const _facteurGain = o => o.long ? o.jours * 2.5 : o.duree / 2;
  const _coutEnergie = (o, m) => o.long ? m.energie * o.jours * 1.2 : m.energie * o.duree / 2;

  // ─── CALCULS (formules du document) ────────────────────────────────────────
  function difficulte(prestige) { return CONFIG.difficulte.base + CONFIG.difficulte.parPrestige * prestige; }
  function scoreBrut(st, metier) {
    const w = metier.stats.length === 1 ? [1] : metier.stats.length === 2 ? [0.6, 0.4] : [0.6, 0.2, 0.2];
    return metier.stats.reduce((acc, s, i) => acc + (st[s] || 0) * w[i], 0);
  }
  /**
   * Estimation affichée pendant la planification (aucun tirage).
   * ctx : { st, mq (état mannequin), passifs, metier, prestige, affinite, bonusEquip }
   */
  function estimer(ctx) {
    const { st, mq, metier, prestige = 1, passifs: ps = {}, affinite = 0, bonusEquip = 0, bonusMini = 0, tagPct = 0, tenueGain = 0 } = ctx;
    const w = n => ps[n] || 0;
    const fEnergie = mq.energie < CONFIG.seuilFatigue ? 0.75 : 1;
    const fHumeur = 0.8 + 0.3 * (mq.humeur / 100);
    const bAff = Math.min(0.2, affinite * 0.02);
    let s = scoreBrut(st, metier) / difficulte(prestige) * fEnergie * fHumeur * (1 + Math.min(0.4, bonusEquip) + bAff);
    s += bonusMini; s = Math.min(s, 2.2);
    const resultat = s < 0.6 ? 'echec' : s < 1 ? 'correct' : s < 1.4 ? 'reussi' : 'superbe';
    let base = metier.gain;
    if (metier.risque !== 'faible') base *= 1 + Math.min(0.3, (st.audace || 0) / 2000);
    let gain = base * (0.6 + s * 0.4) * (1 + prestige * 0.1);
    if (prestige >= 4) gain *= 1 + 0.10 * w('prestige');
    if (metier.risque === 'eleve') gain *= 1 + 0.10 * w('frisson');
    gain *= 1 + 0.08 * w('coup');
    gain *= (1 + tagPct) * (1 + tenueGain);
    gain *= CONFIG.lassitudeMalus[mq.lassitude || 0] || 1;
    if (mq.energie < CONFIG.seuilFatigue) gain *= 0.75;
    if (resultat === 'echec') gain = metier.gain * 0.2;
    if (resultat === 'superbe') gain *= 1.25;
    let pS = RISQUES[metier.risque] * (1 + (st.audace || 0) / CONFIG.scandale.audaceDiv) * (1 - (st.malice || 0) / CONFIG.scandale.maliceDiv);
    pS *= (1 - 0.20 * w('imagesage')) * (1 + 0.15 * w('coup'));
    if (mq.energie < CONFIG.seuilFatigue) pS *= CONFIG.scandale.fatigueMult;
    pS = clamp(pS, 0, CONFIG.scandale.max);
    return { score: s, resultat, gain: Math.round(gain), scandale: pS };
  }

  // ─── PLANNING ──────────────────────────────────────────────────────────────
  /** planning[offreId] = instanceId. Une mannequin ne peut faire qu'une activité à la fois (plages horaires disjointes). */
  const _offre = id => ensure().offres.find(x => x.id === id);
  /** Heures de travail d'une mannequin un jour donné (activités de métier, repas d'affaires compris ; formations exclues). */
  const _heuresJour = (instanceId, jour, sauf) => {
    const a = ensure(); let h = 0;
    Object.entries(a.planning).forEach(([oid, mid]) => { if (mid !== instanceId || oid === sauf) return; const x = _offre(oid);
      if (x && !x.long && x.jour === jour && x.kind === 'metier') h += x.duree; });
    return h;
  };
  /** Heures de travail sur la semaine (un contrat de plusieurs jours compte sa durée totale). */
  const _heuresSemaine = (instanceId, sauf) => {
    const a = ensure(); let h = 0;
    Object.entries(a.planning).forEach(([oid, mid]) => { if (mid !== instanceId || oid === sauf) return; const x = _offre(oid); if (x && x.kind === 'metier') h += x.duree; });
    return h;
  };
  /** Retourne null si l'envoi est possible, sinon un code d'erreur. */
  function peutAssigner(instanceId, o) {
    const a = ensure(); if (!o) return 'offre';
    if (!a.actifs.includes(instanceId)) return 'inactive';
    if (a.mannequins[instanceId].indispoJusqua > a.semaine) return 'indisponible';
    if (a.planning[o.id] && a.planning[o.id] !== instanceId) return 'prise';
    const clash = Object.entries(a.planning).find(([oid, mid]) => mid === instanceId && oid !== o.id && _chevauche(_offre(oid), o));
    if (clash) return 'creneau';
    if (o.kind === 'metier') {
      const st = stats(instanceId);
      if (o.reqStat && st[o.reqStat.stat] < o.reqStat.min) return 'stat';
      if (!o.long && _heuresJour(instanceId, o.jour, o.id) + o.duree > CONFIG.maxHeuresJour) return 'limite_jour';
      if (_heuresSemaine(instanceId, o.id) + o.duree > CONFIG.maxHeuresSemaine) return 'limite_semaine';
    }
    return null;
  }
  function assigner(instanceId, offreId) {
    const o = _offre(offreId); const err = peutAssigner(instanceId, o); if (err) return { error: err };
    const a = ensure(); a.planning[offreId] = instanceId;
    if (o.kind === 'metier') {                                         // tenue du jour : choisie automatiquement si elle n'est pas déjà fixée
      const nb = o.long ? o.jours : 1;
      if (!tenueChoisie(instanceId, o.jour)) { const t = tenuePortee(instanceId, o); choisirTenue(instanceId, o.jour, t ? t.id : 'base', nb); }
    }
    return { ok: true };
  }
  function retirer(offreId) {
    const a = ensure(); const id = a.planning[offreId]; const o = _offre(offreId); delete a.planning[offreId];
    if (id && o) { const reste = Object.entries(a.planning).some(([oid, m]) => m === id && (_offre(oid) || {}).jour === o.jour);
      if (!reste) for (let d = 0; d < (o.long ? o.jours : 1); d++) if (a.tenuesJour[o.jour + d]) delete a.tenuesJour[o.jour + d][id]; }
  }
  function viderPlanning() { const a = ensure(); a.planning = {}; a.tenuesJour = {}; }

  /** Estimation d'une mannequin sur une offre (durée comprise). Aucun tirage. */
  function estimerOffre(instanceId, o) {
    const a = ensure(); const mq = a.mannequins[instanceId];
    if (o.kind === 'formation') return { formation: true, cout: o.cout, energie: 6, energieApres: Math.round(mq.energie - 6), gain: -o.cout, scandale: 0, resultat: 'correct', score: 1, st: stats(instanceId) };
    const inst = CWGameState.getPlayerChar(instanceId); const def = _def(inst);
    const t = tenuePortee(instanceId, o); const st = stats(instanceId, { tenue: t && t.eff });
    const m = METIER_BY_ID[o.metier]; const ps = passifs(instanceId); const tg = tagGain(def, o);
    const tenueGain = t && _vise(t.eff, o) ? (t.eff.gainPct || 0) / 100 : 0;
    const aff = (CWGameState.getCharacterAffectionTier ? CWGameState.getCharacterAffectionTier(inst).level : 0) || 0;
    const e = estimer({ st, mq, metier: m, prestige: o.prestige || 1, passifs: ps, affinite: Math.min(10, aff), tagPct: tg.pct, tenueGain });
    const f = _facteurGain(o); const cout = _coutEnergie(o, m) * (1 - 0.10 * (ps.distance || 0));
    const sc = clamp(1 - Math.pow(1 - e.scandale, Math.sqrt(f * 2)), 0, 0.6);
    return { gain: Math.round(e.gain * f), scandale: sc, resultat: e.resultat, score: e.score, energie: Math.round(cout), energieApres: Math.round(mq.energie - cout), st, metier: m,
      tenue: t ? t.def : null, tenueGain, tagPct: tg.pct, tagDetail: tg.detail };
  }

  /** Planification automatique simple : meilleur gain estimé, en respectant toutes les règles. */
  function autoPlanifier() {
    const a = ensure(); viderPlanning(); const cand = [];
    a.actifs.forEach(id => a.offres.forEach(o => {
      if (o.kind !== 'metier') return;
      const e = estimerOffre(id, o); cand.push({ id, o, v: e.gain * (1 - e.scandale * 3) / (o.long ? o.jours * 3 : o.duree) });
    }));
    cand.sort((x, y) => y.v - x.v);
    cand.forEach(c => { if (!a.planning[c.o.id]) assigner(c.id, c.o.id); });
    return Object.keys(a.planning).length;
  }

  // ─── RÉSOLUTION DE LA SEMAINE ──────────────────────────────────────────────
  /**
   * Lance la semaine : résout les 21 créneaux, applique gains/réputation/renommée,
   * puis prépare la semaine suivante. Retourne un bilan détaillé.
   * opts.rng : générateur aléatoire (tests) ; opts.bonusMini : { offreId: +score }
   */
  function lancerSemaine(opts = {}) {
    const a = ensure(); const rng = opts.rng || rngFrom(a.semaine * 104729 + 7);
    const bilan = { semaine: a.semaine, gains: 0, reputation: 0, renommee: 0, lignes: [], scandales: [], loyer: 0, parMannequin: {} };
    const travailSemaine = {}; const occupe = {};              // occupe[id] = Set des jours pris par une activité longue
    const malus = {};                                          // instanceId -> jour jusqu'auquel les gains sont −20 %
    for (let j = 0; j < CONFIG.jours; j++) {
      a.actifs.forEach(id => {
        const mq = a.mannequins[id]; const st = stats(id); const ps = passifs(id); const defM = _def(CWGameState.getPlayerChar(id)); const indispo = mq.indispoJusqua > a.semaine;
        occupe[id] = occupe[id] || new Set(); let heures = 0; let longJour = occupe[id].has(j);
        const liste = indispo ? [] : Object.keys(a.planning).filter(oid => a.planning[oid] === id).map(_offre).filter(o => o && o.jour === j).sort((x, y) => x.debut - y.debut);
        liste.forEach(o => {
          if (o.kind === 'formation') {
            if ((P().currency.gold || 0) >= o.cout) {
              CWGameState.modifyResources({ gold: -o.cout });
              bilan.gains -= o.cout; bilan.lignes.push({ id, j, debut: o.debut, kind: 'formation', cout: o.cout, stat: o.stat });
              mq.formation = mq.formation || {}; mq.formation[o.stat] = (mq.formation[o.stat] || 0) + CONFIG.formationGain;
            }
            mq.energie = Math.max(0, mq.energie - 6); heures += o.duree; return;
          }
          const m = METIER_BY_ID[o.metier]; let cout = _coutEnergie(o, m) * (1 - 0.10 * (ps.distance || 0));
          if (!o.long) { heures += o.duree; if (heures > 5) cout *= 1.25; } else { for (let d = 0; d < o.jours; d++) occupe[id].add(j + d); longJour = true; }
          if (mq.energie <= 0) { bilan.lignes.push({ id, j, debut: o.debut, kind: 'refus' }); return; }
          const inst = CWGameState.getPlayerChar(id);
          const aff = (inst && CWGameState.getCharacterAffectionTier ? CWGameState.getCharacterAffectionTier(inst).level : 0) || 0;
          const tn = tenuePortee(id, o); const stT = stats(id, { tenue: tn && tn.eff }); const tg = tagGain(defM, o, a.semaine);
          const tenueGain = tn && _vise(tn.eff, o) ? (tn.eff.gainPct || 0) / 100 : 0;
          const e = estimer({ st: stT, mq, metier: m, prestige: o.prestige || 1, passifs: ps, affinite: Math.min(10, aff), bonusMini: (opts.bonusMini || {})[o.id] || 0, tagPct: tg.pct, tenueGain });
          const f = _facteurGain(o);
          let gain = e.gain * f; const ligne = { tenue: tn ? tn.id : null, tenueNom: tn ? tn.def.name : null, id, j, debut: o.debut, duree: o.duree, long: !!o.long, kind: 'metier', metier: m.id, client: o.client, prestige: o.prestige, resultat: e.resultat, score: +e.score.toFixed(2) };
          if ((malus[id] ?? -1) >= j) gain *= 0.8;
          const pS = clamp(1 - Math.pow(1 - e.scandale, Math.sqrt(f * 2)), 0, 0.6);
          if (rng() < pS) {
            const sev = rng() * (1 + (st.audace || 0) / 300);
            const grav = sev < 0.6 ? 'mineur' : sev < 1.1 ? 'moyen' : 'majeur';
            const annul = false;
            if (!annul) {
              ligne.scandale = grav; bilan.scandales.push({ id, j, debut: o.debut, gravite: grav, metier: m.id });
              if (grav === 'mineur') mq.humeur = clamp(mq.humeur - 10, 0, 100);
              if (grav === 'moyen')  { bilan.reputation -= 3; malus[id] = j + 3; mq.humeur = clamp(mq.humeur - 15, 0, 100); }
              if (grav === 'majeur') { bilan.reputation -= 8; gain = 0; mq.indispoJusqua = a.semaine + 2; mq.humeur = clamp(mq.humeur - 30, 0, 100); }
            } else ligne.scandaleAnnule = true;
          }
          gain = Math.round(gain); ligne.gain = gain;
          let rep = Math.max(0, Math.round(gain / 100)) * (e.resultat === 'superbe' ? 2 : 1);
          if (e.resultat === 'echec') rep = -1; if (rep > 0 && ps.carnet) rep = Math.round(rep * (1 + 0.10 * ps.carnet));
          ligne.reputation = rep; bilan.gains += gain; bilan.reputation += rep; if (rep > 0) bilan.renommee += rep;
          mq.energie = Math.max(0, mq.energie - cout); mq.humeur = clamp(mq.humeur + (e.resultat === 'echec' ? -5 : e.resultat === 'superbe' ? 5 : 1) + Math.round(gain * CONFIG.primeMannequin / 100), 0, 100);
          travailSemaine[id] = (travailSemaine[id] || 0) + 1;
          const pm = bilan.parMannequin[id] = bilan.parMannequin[id] || { gain: 0, creneaux: 0 }; pm.gain += gain; pm.creneaux++;
          try { const cap = CC().RARETES[defM.rarity].cap; const ci = CWGameState.getPlayerChar(id); if (ci && ci.level < cap) CWGameState.addXpToCharacter(id, Math.round((8 + (o.prestige || 1) * 4) * Math.max(1, f)));
            if (ci && ci.level > cap) ci.level = cap; } catch (_) {}
          mq.reussites[m.famille] = (mq.reussites[m.famille] || 0) + (e.resultat === 'echec' ? 0 : 1);
          if (e.resultat !== 'echec') { mq.compteurs = mq.compteurs || { metier: {}, fam: {} }; mq.compteurs.metier[m.id] = (mq.compteurs.metier[m.id] || 0) + 1; mq.compteurs.fam[m.famille] = (mq.compteurs.fam[m.famille] || 0) + 1; }
          bilan.lignes.push(ligne);
        });
        // Récupération du soir : plus on a de plages libres dans la journée, plus on récupère
        if (!longJour) mq.energie = Math.min(energieMax(id), mq.energie + CONFIG.reposJour + CONFIG.reposParHeureLibre * Math.max(0, 9 - heures) + 5 * (ps.distance || 0));
      });
    }
    // Application des gains, loyer, lassitude
    const plafondRep = (P().reputation || 0) + bilan.reputation;
    CWGameState.modifyResources({ gold: Math.max(0, bilan.gains + bilan.lignes.filter(l => l.kind === 'formation').reduce((s, l) => s + l.cout, 0)) });
    P().reputation = Math.max(0, plafondRep);
    P().stats = P().stats || {}; P().stats.totalReputationEarned = (P().stats.totalReputationEarned || 0) + Math.max(0, bilan.reputation);
    a.renommee += Math.max(0, bilan.renommee);
    bilan.loyer = CONFIG.loyerParNiveau * niveauAgence(a.renommee);
    if ((P().currency.gold || 0) >= bilan.loyer) CWGameState.modifyResources({ gold: -bilan.loyer });
    else { P().reputation = Math.max(0, (P().reputation || 0) - 1); bilan.loyerImpaye = true; }
    a.actifs.forEach(id => { const mq = a.mannequins[id];
      mq.lassitude = travailSemaine[id] ? Math.min(CONFIG.lassitudeMax, (mq.lassitude || 0) + 1) : 0;
      mq.semainesTravaillees = (mq.semainesTravaillees || 0) + (travailSemaine[id] ? 1 : 0);
      mq.energie = Math.min(energieMax(id), mq.energie + 15); });
    bilan.niveau = niveauAgence(a.renommee); bilan.tenuesDebloquees = [];
    a.actifs.forEach(id => verifierTenues(id).forEach(t => bilan.tenuesDebloquees.push({ id, tenue: t.def.name, icon: t.def.icon })));
    a.derniersResultats = bilan; a.historique.push({ semaine: a.semaine, gains: bilan.gains, reputation: bilan.reputation, scandales: bilan.scandales.length });
    if (a.historique.length > 52) a.historique.shift();
    a.semaine += 1; a.planning = {}; a.tenuesJour = {}; a.offres = genererOffres(a.semaine);
    // Grand Casting mensuel : toutes les 4 semaines (la seule source de nouvelles mannequins)
    if (bilan.semaine % CONFIG.semainesParCasting === 0) {
      try { bilan.casting = !!CWGameState.openMonthlyCasting(bilan.semaine / CONFIG.semainesParCasting); a.castingSemaine = bilan.semaine; } catch (e) { console.error('[Casting]', e); }
    }
    CWGameState.modifyResources({});
    return bilan;
  }

  // ─── MIGRATION / OUTILS ADMIN ──────────────────────────────────────────────
  function fiche(instanceId) {
    const inst = CWGameState.getPlayerChar(instanceId); if (!inst) return null;
    const def = _def(inst); const a = ensure(); const k = CC().of(def);
    return { instanceId, nom: def.name, rarete: def.rarity, caractere: k ? k.name : null, stats: stats(instanceId), energie: a.mannequins[instanceId]?.energie, energieMax: energieMax(instanceId), passifs: passifs(instanceId), tenues: tenuesInfo(instanceId) };
  }

  return { CONFIG, STATS, STAT_IDS, FAMILLES, METIERS, METIER_BY_ID, RISQUES,
    ensure, defaultAgence, niveauAgence, emplacements, stats, statsCap, passifs, tenuesInfo, tenuePortee, tenueChoisie, choisirTenue, verifierTenues, tagsHonneur, tagGain, energieMax, maxHeuresParJour, heuresJour: _heuresJour, heuresSemaine: _heuresSemaine, peutAssigner, estimerOffre,
    genererOffres, metiersOuverts, difficulte, estimer, assigner, retirer, viderPlanning, autoPlanifier,
    lancerSemaine, fiche, rngFrom };
})();
if (typeof window !== 'undefined') window.CWAgence = CWAgence;
