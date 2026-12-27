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
  const METIER_BY_ID = Object.fromEntries(METIERS.map(m => [m.id, m]));

  // Types : deux stats avantagées + un passif de gestion simple
  const TYPES = {
    Charme:      { stats: ['charme', 'candeur'],      passif: 'pourboire',   desc: 'Pourboires +10 %' },
    Passion:     { stats: ['audace', 'sensualite'],   passif: 'ardeur',      desc: '+3 % de score aux autres mannequins du même créneau' },
    Elegance:    { stats: ['sensualite', 'malice'],   passif: 'garderobe',   desc: "35 % de chances d'annuler un scandale mineur" },
    Diva:        { stats: ['charme', 'audace'],       passif: 'prestige',    desc: '+10 % de gain sur les contrats de prestige 4 et 5' },
    naturerelle: { stats: ['endurance', 'candeur'],   passif: 'regen',       desc: "+5 d'énergie récupérée par créneau de repos" },
    Rebelle:     { stats: ['audace', 'malice'],       passif: 'risque',      desc: '+10 % de gain sur les métiers à risque élevé' },
    Idole:       { stats: ['charme', 'endurance'],    passif: 'superbe',     desc: 'Résultat superbe : pourboire de 40 % au lieu de 25 %' },
    Amazone:     { stats: ['endurance', 'audace'],    passif: 'riposte',     desc: 'Un scandale sur cinq est annulé' },
    Mystique:    { stats: ['malice', 'sensualite'],   passif: 'dialogue',    desc: '+0,05 de score sur les métiers à dialogues' },
    Enchant:     { stats: ['charme', 'sensualite'],   passif: 'renommee',    desc: '+10 % de réputation gagnée' },
    Legende:     { stats: [],                         passif: 'legende',     desc: 'Un métier de réputation requise +1 est accessible' },
  };

  const CONFIG = {
    jours: 7, creneaux: ['Matin', 'Après-midi', 'Soir'],
    energieBase: 60, energiePartEndurance: 0.2,
    repos: 20, reposJourneeBonus: 15, seuilFatigue: 30,
    maxMetiersParJour: [[0, 2], [150, 3], [300, 4]],      // [endurance min, métiers/jour]
    difficulte: { base: 50, parPrestige: 40 },
    typeBonusPct: 0.12,                                    // +12 % sur les 2 stats avantagées
    seuilsRenommee: [0, 100, 300, 700, 1300, 2200, 3500, 5200, 7500, 10500],
    emplacementsBase: 2, emplacementsMax: 12,
    loyerParNiveau: 200,
    primeMannequin: 0.20,
    enduranceDiviseur: 8,                                  // Endurance = PV / 8
    scandale: { max: 0.35, audaceDiv: 300, maliceDiv: 400, fatigueMult: 1.5 },
    lassitudeMax: 3, lassitudeMalus: { 0: 1, 1: 1, 2: 0.9, 3: 0.75 },
    offres: { parCreneauMin: 1, parCreneauMax: 2 },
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
    return { version: 1, semaine: 1, renommee: 0, actifs: [], mannequins: {}, offres: [], planning: {},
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
    if (!a.offres || !a.offres.length) a.offres = genererOffres(a.semaine);
    return a;
  }
  function freshMannequin(id) { return { energie: energieMax(id), humeur: 70, lassitude: 0, indispoJusqua: 0, semainesTravaillees: 0, reussites: {} }; }

  function niveauAgence(renommee = ensure().renommee) {
    let n = 1; CONFIG.seuilsRenommee.forEach((s, i) => { if (renommee >= s) n = i + 1; }); return n;
  }
  function emplacements() { return clamp(CONFIG.emplacementsBase + niveauAgence(S().player.agence?.renommee || 0), 3, CONFIG.emplacementsMax); }

  // ─── STATS D'UN MANNEQUIN ──────────────────────────────────────────────────
  function _def(inst) { return CWGameState.getCharDef(inst.charId); }
  /** Les 6 stats de gestion, migrées depuis les anciennes stats (HP/ATK/DEF/VIT). */
  function stats(instanceId) {
    const inst = CWGameState.getPlayerChar(instanceId); if (!inst) return null;
    const def = _def(inst); const old = CWGameState.getCharacterFinalStats(inst);
    const r = rngFrom(hashStr(inst.charId));
    const moy = (old.atk + old.spd + old.def) / 3;
    const out = {
      charme: old.atk, candeur: old.def, sensualite: old.spd,
      endurance: old.hp / CONFIG.enduranceDiviseur,
      audace: moy * (0.6 + r() * 0.8), malice: moy * (0.6 + r() * 0.8),
    };
    [def.type1, def.type2].filter(Boolean).forEach(t => (TYPES[t]?.stats || []).forEach(s => { out[s] *= 1 + CONFIG.typeBonusPct; }));
    STAT_IDS.forEach(s => { out[s] = Math.round(out[s]); });
    return out;
  }
  function passifs(instanceId) {
    const def = _def(CWGameState.getPlayerChar(instanceId) || {}) || {};
    return [def.type1, def.type2].filter(Boolean).map(t => TYPES[t]?.passif).filter(Boolean);
  }
  function energieMax(instanceId) { const st = stats(instanceId); return Math.round(CONFIG.energieBase + (st ? st.endurance : 0) * CONFIG.energiePartEndurance); }
  function maxMetiersParJour(endurance) { let m = 2; CONFIG.maxMetiersParJour.forEach(([e, n]) => { if (endurance >= e) m = n; }); return m; }

  // ─── OFFRES DE LA SEMAINE ──────────────────────────────────────────────────
  const CLIENTS = ['Maison Valmont', 'Studio Éclat', 'Revue Lumière', 'Atelier Perle', 'Galerie Nocturne', 'Agence Mirage',
                   'Parfums Opale', 'Magazine Orchidée', 'Café Concert Rivoli', 'Maison Aurore', 'Label Soie', 'Club Velours'];
  function metiersOuverts(renommee = ensure().renommee) {
    const niv = niveauAgence(renommee);
    return METIERS.filter(m => m.rep <= niv && !m.longTerme);
  }
  function genererOffres(semaine) {
    const r = rngFrom(semaine * 7919 + 13); const a = S().player.agence || { renommee: 0 };
    const ouverts = metiersOuverts(a.renommee); const niv = niveauAgence(a.renommee); const offres = []; let k = 0;
    for (let jour = 0; jour < CONFIG.jours; jour++) for (let cr = 0; cr < CONFIG.creneaux.length; cr++) {
      const nb = CONFIG.offres.parCreneauMin + Math.floor(r() * (CONFIG.offres.parCreneauMax - CONFIG.offres.parCreneauMin + 1));
      for (let i = 0; i < nb; i++) {
        const t = r(); const id = `o${semaine}_${k++}`;
        if (t < 0.12) { offres.push({ id, jour, creneau: cr, kind: 'formation', stat: STAT_IDS[Math.floor(r() * 6)], name: 'Formation', cout: 100 + Math.floor(r() * 5) * 100 }); continue; }
        const m = ouverts[Math.floor(r() * ouverts.length)];
        const prestige = clamp(1 + Math.floor(r() * (1 + niv / 2)), 1, 5);
        const o = { id, jour, creneau: cr, kind: 'metier', metier: m.id, prestige, client: CLIENTS[Math.floor(r() * CLIENTS.length)] };
        if (r() < 0.35) o.reqStat = { stat: m.stats[0], min: Math.round((CONFIG.difficulte.base + CONFIG.difficulte.parPrestige * prestige) * 0.6) };
        offres.push(o);
      }
    }
    return offres;
  }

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
    const { st, mq, metier, prestige = 1, passifs: ps = [], affinite = 0, bonusEquip = 0, bonusMini = 0 } = ctx;
    const fEnergie = mq.energie < CONFIG.seuilFatigue ? 0.75 : 1;
    const fHumeur = 0.8 + 0.3 * (mq.humeur / 100);
    const bAff = Math.min(0.2, affinite * 0.02);
    let s = scoreBrut(st, metier) / difficulte(prestige) * fEnergie * fHumeur * (1 + Math.min(0.4, bonusEquip) + bAff);
    if (ps.includes('dialogue') && metier.mini === 'dialogues') s += 0.05;
    s += bonusMini;
    const resultat = s < 0.6 ? 'echec' : s < 1 ? 'correct' : s < 1.4 ? 'reussi' : 'superbe';
    let base = metier.gain;
    if (metier.risque !== 'faible') base *= 1 + (st.audace || 0) / 1000;
    let gain = base * (0.6 + s * 0.4) * (1 + prestige * 0.1);
    if (ps.includes('prestige') && prestige >= 4) gain *= 1.10;
    if (ps.includes('risque') && metier.risque === 'eleve') gain *= 1.10;
    if (ps.includes('pourboire')) gain *= 1.10;
    gain *= CONFIG.lassitudeMalus[mq.lassitude || 0] || 1;
    if (mq.energie < CONFIG.seuilFatigue) gain *= 0.75;
    if (resultat === 'echec') gain = metier.gain * 0.2;
    if (resultat === 'superbe') gain *= ps.includes('superbe') ? 1.40 : 1.25;
    let pS = RISQUES[metier.risque] * (1 + (st.audace || 0) / CONFIG.scandale.audaceDiv) * (1 - (st.malice || 0) / CONFIG.scandale.maliceDiv);
    if (mq.energie < CONFIG.seuilFatigue) pS *= CONFIG.scandale.fatigueMult;
    pS = clamp(pS, 0, CONFIG.scandale.max);
    return { score: s, resultat, gain: Math.round(gain), scandale: pS };
  }

  // ─── PLANNING ──────────────────────────────────────────────────────────────
  /** planning[instanceId][offreId] = true  (une mannequin par offre, une offre par mannequin et par créneau) */
  function assigner(instanceId, offreId) {
    const a = ensure(); const o = a.offres.find(x => x.id === offreId); if (!o) return { error: 'offre' };
    if (!a.actifs.includes(instanceId)) return { error: 'inactive' };
    const mq = a.mannequins[instanceId];
    if (mq.indispoJusqua > a.semaine) return { error: 'indisponible' };
    for (const id in a.planning) if (a.planning[id] === instanceId) { if (id === offreId) return { ok: true }; }
    if (a.planning[offreId]) return { error: 'prise' };
    // même créneau déjà occupé ?
    const clash = Object.entries(a.planning).find(([oid, mid]) => mid === instanceId && (() => { const x = a.offres.find(z => z.id === oid); return x && x.jour === o.jour && x.creneau === o.creneau; })());
    if (clash) return { error: 'creneau' };
    if (o.kind === 'metier') {
      const m = METIER_BY_ID[o.metier]; const st = stats(instanceId);
      if (o.reqStat && st[o.reqStat.stat] < o.reqStat.min) return { error: 'stat' };
      const dejaJour = Object.entries(a.planning).filter(([oid, mid]) => { const x = a.offres.find(z => z.id === oid); return mid === instanceId && x && x.jour === o.jour && x.kind === 'metier'; }).length;
      if (dejaJour >= maxMetiersParJour(st.endurance)) return { error: 'limite_jour' };
    }
    a.planning[offreId] = instanceId; return { ok: true };
  }
  function retirer(offreId) { delete ensure().planning[offreId]; }
  function viderPlanning() { ensure().planning = {}; }

  /** Planification automatique simple : meilleur gain estimé, en respectant les règles. Sert aussi aux tests d'équilibrage. */
  function autoPlanifier() {
    const a = ensure(); viderPlanning();
    const cand = [];
    a.actifs.forEach(id => a.offres.forEach(o => {
      if (o.kind !== 'metier') return;
      const e = estimer({ st: stats(id), mq: a.mannequins[id], metier: METIER_BY_ID[o.metier], prestige: o.prestige, passifs: passifs(id) });
      cand.push({ id, o, v: e.gain * (1 - e.scandale * 3) });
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
    const jourOrdre = [];
    for (let j = 0; j < CONFIG.jours; j++) for (let c = 0; c < CONFIG.creneaux.length; c++) jourOrdre.push([j, c]);
    const travailJour = {}; const travailSemaine = {};
    const malus = {};                                          // instanceId -> jour jusqu'auquel les gains sont −20 %
    const annulee = new Set();
    jourOrdre.forEach(([j, c]) => {
      a.actifs.forEach(id => {
        const mq = a.mannequins[id]; const st = stats(id); const ps = passifs(id);
        const offreId = Object.keys(a.planning).find(oid => a.planning[oid] === id && (() => { const x = a.offres.find(z => z.id === oid); return x && x.jour === j && x.creneau === c; })());
        const o = offreId && a.offres.find(z => z.id === offreId);
        const indispo = mq.indispoJusqua > a.semaine;
        if (!o || indispo || annulee.has(offreId)) {            // repos
          mq.energie = Math.min(energieMax(id), mq.energie + CONFIG.repos + (ps.includes('regen') ? 5 : 0));
          return;
        }
        if (o.kind === 'formation') {
          if ((P().currency.gold || 0) >= o.cout) {
            CWGameState.modifyResources({ gold: -o.cout });
            bilan.gains -= o.cout; bilan.lignes.push({ id, j, c, kind: 'formation', cout: o.cout, stat: o.stat });
            mq.formation = mq.formation || {}; mq.formation[o.stat] = (mq.formation[o.stat] || 0) + 2;
          }
          mq.energie = Math.max(0, mq.energie - 6); return;
        }
        const m = METIER_BY_ID[o.metier];
        let cout = m.energie; travailJour[id + j] = (travailJour[id + j] || 0) + 1;
        if (travailJour[id + j] >= 3) cout *= 1.5;
        if (mq.energie <= 0) { mq.energie = Math.min(energieMax(id), mq.energie + CONFIG.repos); bilan.lignes.push({ id, j, c, kind: 'refus' }); return; }
        const inst = CWGameState.getPlayerChar(id);
        const aff = (inst && CWGameState.getCharacterAffectionTier ? CWGameState.getCharacterAffectionTier(inst).level : 0) || 0;
        const st2 = { ...st }; if (mq.formation) STAT_IDS.forEach(s => { st2[s] += mq.formation[s] || 0; });
        const e = estimer({ st: st2, mq, metier: m, prestige: o.prestige, passifs: ps, affinite: Math.min(10, aff), bonusMini: (opts.bonusMini || {})[o.id] || 0 });
        let gain = e.gain; const ligne = { id, j, c, kind: 'metier', metier: m.id, client: o.client, prestige: o.prestige, resultat: e.resultat, score: +e.score.toFixed(2) };
        if ((malus[id] ?? -1) >= j) gain *= 0.8;
        // Scandale
        if (rng() < e.scandale) {
          const sev = rng() * (1 + (st.audace || 0) / 300);
          let grav = sev < 0.6 ? 'mineur' : sev < 1.1 ? 'moyen' : 'majeur';
          const annul = (ps.includes('garderobe') && grav === 'mineur' && rng() < 0.35) || (ps.includes('riposte') && rng() < 0.2);
          if (!annul) {
            ligne.scandale = grav; bilan.scandales.push({ id, j, c, gravite: grav, metier: m.id });
            if (grav === 'mineur') mq.humeur = clamp(mq.humeur - 10, 0, 100);
            if (grav === 'moyen')  { bilan.reputation -= 3; malus[id] = j + 3; mq.humeur = clamp(mq.humeur - 15, 0, 100); }
            if (grav === 'majeur') { bilan.reputation -= 8; gain = 0; mq.indispoJusqua = a.semaine + 2; mq.humeur = clamp(mq.humeur - 30, 0, 100); }
          } else ligne.scandaleAnnule = true;
        }
        gain = Math.round(gain); ligne.gain = gain;
        let rep = Math.max(0, Math.round(gain / 100)) * (e.resultat === 'superbe' ? 2 : 1);
        if (e.resultat === 'echec') rep = -1; if (ps.includes('renommee') && rep > 0) rep = Math.round(rep * 1.1);
        ligne.reputation = rep; bilan.gains += gain; bilan.reputation += rep; if (rep > 0) bilan.renommee += rep;
        mq.energie = Math.max(0, mq.energie - cout); mq.humeur = clamp(mq.humeur + (e.resultat === 'echec' ? -5 : e.resultat === 'superbe' ? 5 : 1) + Math.round(gain * CONFIG.primeMannequin / 100), 0, 100);
        travailSemaine[id] = (travailSemaine[id] || 0) + 1;
        const pm = bilan.parMannequin[id] = bilan.parMannequin[id] || { gain: 0, creneaux: 0 }; pm.gain += gain; pm.creneaux++;
        try { CWGameState.addXpToCharacter(id, 8 + o.prestige * 4); } catch (_) {}
        mq.reussites[m.famille] = (mq.reussites[m.famille] || 0) + (e.resultat === 'echec' ? 0 : 1);
        bilan.lignes.push(ligne);
      });
      // Une journée entière sans travail : bonus de repos à la fin du jour
      if (c === CONFIG.creneaux.length - 1) a.actifs.forEach(id => { if (!travailJour[id + j]) { const mq = a.mannequins[id]; mq.energie = Math.min(energieMax(id), mq.energie + CONFIG.reposJourneeBonus); } });
    });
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
    bilan.niveau = niveauAgence(a.renommee);
    a.derniersResultats = bilan; a.historique.push({ semaine: a.semaine, gains: bilan.gains, reputation: bilan.reputation, scandales: bilan.scandales.length });
    if (a.historique.length > 52) a.historique.shift();
    a.semaine += 1; a.planning = {}; a.offres = genererOffres(a.semaine);
    CWGameState.modifyResources({});
    return bilan;
  }

  // ─── MIGRATION / OUTILS ADMIN ──────────────────────────────────────────────
  function fiche(instanceId) {
    const inst = CWGameState.getPlayerChar(instanceId); if (!inst) return null;
    const def = _def(inst); const a = ensure();
    return { instanceId, nom: def.name, rarete: def.rarity, types: [def.type1, def.type2].filter(Boolean),
      stats: stats(instanceId), energie: a.mannequins[instanceId]?.energie, energieMax: energieMax(instanceId),
      passifs: [def.type1, def.type2].filter(Boolean).map(t => TYPES[t]?.desc).filter(Boolean) };
  }

  return { CONFIG, STATS, STAT_IDS, FAMILLES, METIERS, METIER_BY_ID, TYPES, RISQUES,
    ensure, defaultAgence, niveauAgence, emplacements, stats, passifs, energieMax, maxMetiersParJour,
    genererOffres, metiersOuverts, difficulte, estimer, assigner, retirer, viderPlanning, autoPlanifier,
    lancerSemaine, fiche, rngFrom };
})();
if (typeof window !== 'undefined') window.CWAgence = CWAgence;
