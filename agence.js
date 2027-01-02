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
    { id: 'shooting',    n: 2,  name: 'Shooting',                 famille: 'photo',     stats: ['charme', 'candeur'],              rep: 0, energie: 12, gain: 220,  risque: 'faible', mini: 'timing' },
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
    { id: 'live',        n: 13, name: 'Live privé en streaming',  famille: 'digital',   stats: ['audace', 'charme'],               rep: 0, energie: 10, gain: 250,  risque: 'moyen',  mini: 'idle' },
    { id: 'interview',   n: 14, name: 'Interview piquante',       famille: 'digital',   stats: ['malice', 'charme'],               rep: 3, energie: 8,  gain: 350,  risque: 'moyen',  mini: 'dialogues' },
    { id: 'egerie',      n: 15, name: 'Égérie de luxe',           famille: 'digital',   stats: ['candeur', 'malice', 'charme'],    rep: 8, energie: 15, gain: 1500, risque: 'faible', mini: null, longTerme: 4 },
    { id: 'fitness',     n: 16, name: 'Shooting fitness',         famille: 'photo',     stats: ['endurance', 'charme'],            rep: 1, energie: 18, gain: 320,  risque: 'faible', mini: 'timing' },
    { id: 'defi',        n: 17, name: 'Défi extrême en live',     famille: 'digital',   stats: ['audace', 'malice'],               rep: 2, energie: 12, gain: 300,  risque: 'eleve',  mini: 'idle' },
    { id: 'marathon',    n: 18, name: 'Marathon de danse',        famille: 'spectacle', stats: ['endurance', 'audace'],            rep: 5, energie: 26, gain: 780,  risque: 'moyen',  mini: 'rythme' },
    { id: 'cascade',     n: 19, name: "Film d'action",            famille: 'video',     stats: ['audace', 'endurance'],            rep: 6, energie: 24, gain: 850,  risque: 'eleve',  mini: 'timing' },
  ];
  // Activité spéciale : repas d'affaires (seule activité possible pendant la pause de 12h à 14h)
  const REPAS = { id: 'repas', n: 99, name: "Déjeuner d'affaires", famille: 'digital', stats: ['charme', 'malice'], rep: 2, energie: 4, gain: 260, risque: 'faible', mini: null, repas: true };
  const METIER_BY_ID = Object.fromEntries(METIERS.concat([REPAS]).map(m => [m.id, m]));

  const CC = () => window.CWCaracteres;   // caractères, raretés, tags, tenues (caracteres.js)

  const CONFIG = {
    maternite: { gestation: 36, avant: 4, apres: 8 },   // semaines : annonce → naissance 36 sem. ; congé 4 sem. avant + 8 après (12 au total)
    // Paliers de complétion du catalogue (mannequins + tenues). Récompenses à définir : { pct, recompense: null } pour l'instant.
    catalogueRecompenses: [{ pct: 10, recompense: null }, { pct: 25, recompense: null }, { pct: 50, recompense: null }, { pct: 75, recompense: null }, { pct: 100, recompense: null }],
    jours: 6,                                               // lundi → samedi ; les activités longues sont dans une 7e colonne
    heures: { debut: 10, fin: 19, pauseDebut: 12, pauseFin: 14 },   // agenda 10h–19h, pause déjeuner 12h–14h
    energieBase: 60, energiePartEndurance: 0.2,
    repos: 20, reposJourneeBonus: 15, seuilFatigue: 30,
    surplusOffres: 0.7, contrats: { jours: 3, bonus: 1.3, semMin: 2, semMax: 4, placesParContrat: 4 },   // volume d'offres ; contrats de plusieurs semaines (niveau 10)
    heuresJourLong: 7, maxHeuresJour: 6, maxHeuresSemaine: 30, semainesParCasting: 4,                // plafonds de travail par mannequin (formations exclues)
    erosionHumeur: 5, erosionPlancher: 50,                                 // chaque semaine, toutes les mannequins (équipe ou non) perdent 5 d'humeur, sans descendre sous 50
    moral: [ { jusqua: 40, strict: true, gain: 0.65, scandale: 2, nom: 'Démotivée' }, { jusqua: 60, strict: false, gain: 0.8, scandale: 1.5, nom: 'Morose' } ],   // malus d'humeur basse (de 40 à 60 : −20 % de gains ; < 40 : −35 %, et risque de débauchage)
    reposJour: 7, reposParHeureLibre: 1, reposParHeurePause: 2, reposWeekend: 20,   // énergie récupérée : chaque soir (+1 par heure libre, +2 pour les heures de la pause déjeuner), et le week-end
    difficulte: { base: 50, parPrestige: 40 },
    seuilsRenommee: [0, 120, 230, 460, 900, 1690, 2810, 4610, 7150, 10420, 14530, 19950, 25700, 33210, 42850],   // 15 niveaux. Calendrier visé : L2 sem.5, L3 sem.10, L4 sem.16, L5 sem.23, L6 sem.31, L7 sem.40, L8 sem.52, L9 sem.66, L10 sem.82, L11 sem.100, L12 sem.120, L13 sem.142, L14 sem.168, L15 sem.200 (démarrage rapide, fin de courbe plus longue ; ancien calendrier : L2 sem.12 … L15 sem.175)
    emplacementsBase: 2, emplacementsMax: 12,
    loyerParNiveau: 100,
    gainMult: 0.25,                                        // échelle globale des gains en or (la réputation n'est pas touchée)
    repMult: 0.8,                                          // échelle de la réputation gagnée
    primeMannequin: 0.20,
    // Faillite : un loyer ou des salaires impayés deviennent une dette (avec intérêts). Perdu si la dette dépasse la limite, ou si elle dure trop longtemps.
    faillite: { detteBase: 800, detteParNiveau: 500, interet: 0.05, semainesMax: 6 },
    // Tenues alternatives : longues à obtenir, mais puissantes. Profil « metier » : gros bonus de gain sur ses métiers ; « stat » : gros bonus sur une seule stat.
    tenueSemaines: [20, 25, 30, 35, 40, 45],               // semaines de travail avec la mannequin
    // Salaire hebdomadaire par mannequin de l'équipe active : base selon la rareté × (1 + 2,5 % par niveau au-delà du 1er)
    salaireBase: { common: 30, uncommon: 55, rare: 100, epic: 190, legendary: 350, mythic: 650 }, salaireParNiveau: 0.025,
    scandale: { max: 0.35, audaceDiv: 600, maliceDiv: 900, fatigueMult: 1.5 },
    formationGain: 8,                                      // points de stat par formation
    tagPct: 0.05, tagPlafond: 0.10, tagPlafondPlus: 0.15, tagMaison: 0.03,
    xp: { base: 80, exposant: 0.6 },                       // courbe d'XP propre à l'agence : coût du niveau n = 80 × n^0,6 (niveau 10 ≈ 18 sem., 50 ≈ 120, 99 ≈ 285)
    sublimation: { max: 12, pct: 0.02, energie: 10, gain: 0.06 },   // maîtrise (doublons au Grand Casting) : +2 %/niveau sur les 6 stats ; palier 3 et 12 : tenue offerte ; 6 : +10 d'énergie ; 9 : +6 % de gains
    affection: { paliers: [ { nom: 'Distante', min: 0, bonus: 0 }, { nom: 'Correcte', min: 40, bonus: 0.03 }, { nom: 'Proche', min: 65, bonus: 0.07 }, { nom: 'Dévouée', min: 80, bonus: 0.12 }, { nom: 'Inséparable', min: 92, bonus: 0.20 } ] },   // affection = loyauté
    niveau2Semaine: 5,                                     // niveau 2 garanti à la fin de cette semaine
    reqStatMult: 0.85,                                     // stat minimale d'une offre = 85 % de sa difficulté (prestige 1 → 76 ... prestige 5 → 212)
    lassMetier: { seuil: 3, pas: 0.05, min: 0.7, energiePas: 0.15, energieMax: 0.6, humeurPas: 2, scandalPas: 0.10, scandalMax: 0.5 },         // burn-out dès la 4e fois le même métier dans la semaine : −5 % de gain, +15 % d'énergie consommée, −2 d'humeur, +10 % de risque de scandale par répétition
                            // tags : ±5 % de gain, plafond ±10 %
    lassitudeMax: 3, lassitudeMalus: { 0: 1, 1: 1, 2: 0.9, 3: 0.75 },
    departPieces: 1000,
  };


  // ─── AGENCES RIVALES (permanentes) ─────────────────────────────────────────
  const RIVALES_META = { etoile: { fam: 'photo', f: 1.15 }, prestige: { fam: 'video', f: 1.0 }, lumiere: { fam: 'digital', f: 0.8 }, zenith: { fam: 'spectacle', f: 0.95 }, aurore: { fam: null, f: 1.0 } };
  const _archs = () => (typeof CWGameDatabase !== 'undefined' && CWGameDatabase.CASTING_RIVAL_ARCHETYPES) || [];
  const RECOMPENSES = [{ or: 1200, rep: 120 }, { or: 500, rep: 60 }, { or: 0, rep: 30 }];
  function _rivales() { const a = ensure(); return a.rivales; }
  /** Classement des agences (rivales + joueur), par renommée décroissante. */
  function classement() {
    const a = ensure(); const L = _archs().map(r => ({ id: r.id, name: r.name, icon: r.icon, color: r.color, tagline: r.tagline, fam: (RIVALES_META[r.id] || {}).fam, renommee: Math.round((a.rivales[r.id] || {}).renommee || 0) }));
    L.push({ id: 'joueur', name: 'Agence Lumière', icon: '🏢', color: '#E3C58F', tagline: 'Ton agence', renommee: Math.round(a.renommee), joueur: true });
    return L.sort((x, y) => y.renommee - x.renommee).map((x, i) => ({ ...x, rang: i + 1 }));
  }
  const rangJoueur = () => classement().find(x => x.joueur).rang;
  const BUILD = 'lien-c';
  /** Garanties de progression, rejouées à chaque affichage du planning (donc valables aussi pour une sauvegarde chargée) :
   *  niveau 2 après la semaine 5, et un premier Grand Casting dès que le niveau 2 est atteint. */
  function garanties() {
    const a = ensure(); const seuil2 = CONFIG.seuilsRenommee[1];
    if (a.semaine > CONFIG.niveau2Semaine && (a.renommee || 0) < seuil2) a.renommee = seuil2;
    if (has('casting') && a.castingPremier) {                                    // rattrapage : un casting dû (semaine multiple de 4) qui ne s'est pas ouvert est rouvert ici
      const du = Math.floor((a.semaine - 1) / CONFIG.semainesParCasting) * CONFIG.semainesParCasting;
      if (du > 0 && (a.castingSemaine || 0) < du && !CWGameState.getPlayer().currentCasting) { try { if (ouvrirCasting(Math.max(1, du / CONFIG.semainesParCasting))) a.castingSemaine = du; } catch (e) { console.error('[Casting rattrapage]', e); } }
    }
    if (a.castingSemaine > 0) a.castingPremier = true;                           // sauvegarde où un casting a déjà eu lieu
    if (has('casting') && !a.castingPremier) {
      a.castingPremier = true;
      if (!CWGameState.getPlayer().currentCasting) { try { ouvrirCasting(Math.max(1, Math.ceil((a.semaine - 1) / CONFIG.semainesParCasting))); a.castingSemaine = a.semaine - 1; } catch (e) { console.error('[Casting]', e); } }
    }
  }
  /** Annonce de début de semaine : renvoie le temps fort à présenter (annonce, ou première semaine active), sinon null. Rien avant le niveau « saisons ». */
  function annonceTempsFort() {
    if (!has('saisons')) return null; const sn = saison(ensure().semaine);
    if (sn.etat !== 'annonce' && !(sn.etat === 'actif' && sn.premiere)) return null;
    const [an, d, f] = CAL_AN[sn.evt.id]; const m = metiersOuverts(ensure().renommee).filter(x => sn.evt.aff(x));
    return { id: sn.evt.id, name: sn.evt.name, icon: sn.evt.icon, desc: sn.evt.desc, etat: sn.etat, duree: f - d + 1, restantes: sn.restantes, metiers: m.map(x => x.name), prestige: !!sn.evt.prestige, formation: !!sn.evt.formation };
  }
  /** Briefing de début de semaine : tags à l'honneur, temps fort, et classement de la collection selon ces bonus. */
  function briefing() {
    const a = ensure(); const sem = a.semaine; const p = P();
    const tags = has('tags') ? tagsHonneur(sem) : [];
    const sn = has('saisons') ? saison(sem) : null;
    const evt = sn && (sn.etat === 'actif' || sn.etat === 'annonce') ? sn.evt : null;
    const cibles = evt ? metiersOuverts(a.renommee).filter(m => evt.aff(m)) : [];
    const lignes = (p.collection || []).map(i => { const d = CWGameState.getCharDef(i.charId); if (!d) return null; const st = stats(i.instanceId);
      const commun = (d.tags || []).filter(t => tags.includes(t));
      let best = 0, bm = null; cibles.forEach(m => { const r = scoreBrut(st, m) / difficulte(1); if (r > best) { best = r; bm = m; } });
      return { id: i.instanceId, tagsCommuns: commun, ratio: best, metier: bm ? bm.name : null, niveau: i.level || 1 }; }).filter(Boolean);
    const maxR = Math.max(0.0001, ...lignes.map(l => l.ratio));
    lignes.forEach(l => { l.fit = evt ? l.ratio / maxR : null; l.fitLabel = l.fit == null ? null : l.fit >= 0.9 ? 'Excellente' : l.fit >= 0.7 ? 'Bonne' : 'Moyenne'; l.score = 100 * l.tagsCommuns.length + 60 * (l.fit || 0) + l.niveau * 0.1; });
    lignes.sort((x, y) => y.score - x.score);
    return { semaine: sem, tags, saison: evt ? { id: evt.id, name: evt.name, icon: evt.icon, desc: evt.desc, etat: sn.etat, restantes: sn.restantes, metiers: cibles.map(m => m.name) } : (sn ? { prochain: { name: sn.evt.name, icon: sn.evt.icon, dans: sn.restantes } } : null), lignes };
  }
  /** Ouvre un Grand Casting. Si le moteur d'origine n'en produit pas (erreur, tirage vide), un casting complet est fabriqué ici : il ne doit JAMAIS manquer. */
  function ouvrirCasting(mois) {
    const P = CWGameState.getPlayer(); const ok = () => { const c = CWGameState.getPlayer().currentCasting; return !!(c && c.candidates && c.candidates.some(x => x.status === 'active')); };
    try { CWGameState.openMonthlyCasting(mois); } catch (e) { window.__castingErr = 'moteur: ' + (e && e.message || e); console.error('[Casting moteur]', e); }
    if (ok()) return true;
    try {
      const Pl = CWGameState.getPlayer(); const defs = CWGameState.getCharDefs(); const cfg = CWGameState.get().config.combat || {};
      const owned = new Set((Pl.collection || []).map(i => (CWGameState.getCharDef(i.charId) || {}).evolutionLine).filter(Boolean));
      const okR = r => { try { return typeof CWProg === 'undefined' || CWProg.rarityOk(r); } catch (e) { return true; } };
      const base = defs.filter(d => d.evolutionStage === 0 && !owned.has(d.evolutionLine) && okR(d.rarity));
      const mel = base.slice().sort(() => Math.random() - 0.5); const pick = mel.slice(0, 4);
      if (!pick.length) throw new Error('aucune mannequin disponible');
      const price = r => Math.ceil(((cfg.castingBasePriceByRarity || {})[r] || 100) * (0.9 + Math.random() * 0.2)); const t = Date.now();
      const arch = (typeof CWGameDatabase !== 'undefined' && CWGameDatabase.CASTING_RIVAL_ARCHETYPES || []).slice().sort(() => Math.random() - 0.5);
      const gen = [{ name: 'Maison Prestige', icon: '👑', color: '#E3C58F', tagline: 'Elle mise gros sur le glamour.', ceilingMult: 2.5, capriceChance: 0.05 }, { name: 'Agence Zénith', icon: '🌟', color: '#9D7BFF', tagline: 'Elle vise les plus rares.', ceilingMult: 3, capriceChance: 0.1, rarityFocus: true }, { name: 'Collectif Aurore', icon: '🌅', color: '#FF8FB1', tagline: 'Imprévisible.', ceilingMult: 2, capriceChance: 0.2 }];
      const src = arch.length >= 3 ? arch : gen;
      const rivals = [0, 1, 2].map(i => { const x = src[i]; return { id: 'rival_' + i, name: x.name, icon: x.icon, color: x.color, tagline: x.tagline, ceilingMult: x.ceilingMult, capriceChance: x.capriceChance, rarityFocus: !!x.rarityFocus, aggression: 0.6 + Math.random() * 0.6 }; });
      Pl.currentCasting = { id: 'casting_' + t, openedAt: t, activeIndex: 0, rivals, mois: mois || null,
        candidates: pick.map((d, i) => { const p = price(d.rarity); return { id: 'cand_' + t + '_' + i, charId: d.id, rarity: d.rarity, isOwnedLineage: false, basePrice: p, currentBid: p, currentLeader: null, status: 'active' }; }) };
      try { CWGameState.updatePlayer({}); } catch (e) {}
    } catch (e) { window.__castingErr = 'secours: ' + (e && e.message || e); console.error('[Casting secours]', e); }
    return ok();
  }
  /** Semaines à attendre avant le prochain Grand Casting (0 = il s'ouvre à la fin de la semaine en cours). */
  const semainesAvantCasting = () => (CONFIG.semainesParCasting - (ensure().semaine % CONFIG.semainesParCasting)) % CONFIG.semainesParCasting;
  const semainesAvantClassement = () => CONFIG.semainesParCasting - ((ensure().semaine - 1) % CONFIG.semainesParCasting);
  function _avancerRivales(a, gainJoueur, rng) {
    _archs().forEach(r => { const m = RIVALES_META[r.id] || { f: 1 }; const st = a.rivales[r.id]; const jitter = r.id === 'aurore' ? 0.4 + rng() * 1.2 : 0.7 + rng() * 0.6;
      st.renommee += 6 + 0.006 * st.renommee * m.f + 0.7 * gainJoueur * m.f * jitter; });
  }
  /** Les rivales les plus fortes « piquent » quelques offres en début de semaine (récupérables contre de la réputation). */
  function _voler(a, rng) {
    if (!has('vols')) return;
    const niv = niveauAgence(a.renommee); const exc = _opsActives(a).filter(o => o.type === 'exclu'); const max = Math.min(4, 1 + Math.floor(niv / 3) + (exc.length ? 1 : 0)); let n = 0;
    _archs().filter(r => (a.rivales[r.id] || {}).renommee > a.renommee * 0.6).sort(() => rng() - 0.5).forEach(r => {
      const ex = exc.find(o => o.rival === r.id); if (n >= max || (!ex && rng() > 0.5)) return; const meta = ex ? { fam: ex.fam } : (RIVALES_META[r.id] || {});
      const cand = a.offres.filter(o => !o.volee && o.kind === 'metier' && !o.long && !o.vip && (!meta.fam || (METIER_BY_ID[o.metier] || {}).famille === meta.fam)).sort((x, y) => (y.prestige || 1) - (x.prestige || 1));
      if (!cand.length) return; const o = cand[Math.floor(rng() * Math.min(3, cand.length))]; o.volee = r.id; n++; });
  }
  /** Tutoriel : l'offre la mieux payée de la semaine est « volée » par une rivale. */
  function forceVol() { const a = ensure(); const r = _archs()[0]; if (!r) return false; const o = a.offres.filter(x => x.kind === 'metier' && !x.long && !x.volee && !x.vip && !a.planning[x.id]).sort((x, y) => (y.prestige || 1) - (x.prestige || 1))[0]; if (!o) return false; o.volee = r.id; return true; }
  const coutRecuperer = o => 4 + 3 * (o.prestige || 1);
  function recupererOffre(id) {
    const a = ensure(); const o = a.offres.find(x => x.id === id); if (!o || !o.volee) return { error: 'inconnu' };
    const c = coutRecuperer(o); if ((P().reputation || 0) < c) return { error: 'reputation', cout: c };
    P().reputation -= c; delete o.volee; CWGameState.modifyResources({}); return { ok: true, cout: c };
  }
  const rivaleNom = id => (_archs().find(r => r.id === id) || {}).name || 'Une rivale';
  const rivaleIcon = id => (_archs().find(r => r.id === id) || {}).icon || '🏢';

  // ─── RIVALES ACTIVES : chaque semaine, les concurrentes lancent des opérations (pub, recrue, guerre des prix, exclusivité, faux pas…). Tu peux riposter. ───
  const OPS = {
    pub:     { icon: '📣', w: 3, nom: 'Campagne de pub',  txt: (r) => `${r} lance une campagne de publicité massive : sa renommée grimpe.` },
    recrue:  { icon: '🌟', w: 2, nom: 'Nouvelle recrue',  txt: (r) => `${r} recrute un top modèle très médiatisé : sa renommée bondit.` },
    guerre:  { icon: '💸', w: 2, nom: 'Guerre des prix',  duree: 2, txt: (r, f) => `${r} casse les prix${f ? ' en ' + f : ''} : tes gains dans ce domaine baissent de 10 % pendant 2 semaines.` },
    exclu:   { icon: '🔒', w: 2, nom: 'Exclusivité',      duree: 2, txt: (r, f) => `${r} verrouille des clients${f ? ' en ' + f : ''} : elle te piquera davantage d'offres pendant 2 semaines.` },
    faux:    { icon: '🤡', w: 2, bon: true, nom: 'Faux pas', txt: (r) => `${r} essuie une polémique : sa renommée chute.` },
    fuite:   { icon: '🗞️', w: 1, bon: true, nom: 'Fuite dans la presse', txt: (r) => `Un scandale interne éclabousse ${r} : elle perd du terrain.` },
  };
  const _opsActives = (a, sem = a.semaine) => (a.rivOps || []).filter(o => o.debut <= sem && o.fin >= sem);
  function rivGainPct(m, sem) { const a = ensure(); if (!has('rivales')) return 0; let p = 0; _opsActives(a, sem).forEach(o => { if (o.type === 'guerre' && (!o.fam || o.fam === m.famille)) p -= 0.10; }); return p; }
  function _operationsRivales(a, rng, bilan) {
    bilan.rivNews = []; if (!has('rivales')) return; a.rivOps = (a.rivOps || []).filter(o => o.fin >= a.semaine); a.rivNews = a.rivNews || [];
    const rivs = _archs(); if (!rivs.length) return;
    const n = rng() < 0.15 ? 2 : (rng() < 0.55 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const tot = rivs.reduce((s, r) => s + 1 + (a.rivales[r.id].renommee / 100), 0); let x = rng() * tot; let r = rivs[0]; for (const c of rivs) { x -= 1 + a.rivales[c.id].renommee / 100; if (x <= 0) { r = c; break; } }
      const st = a.rivales[r.id]; const types = Object.keys(OPS); const W = types.reduce((s, t) => s + OPS[t].w, 0); let y = rng() * W; let t = types[0]; for (const c of types) { y -= OPS[c].w; if (y <= 0) { t = c; break; } }
      const op = OPS[t]; const fam = (RIVALES_META[r.id] || {}).fam || ['photo', 'video', 'spectacle', 'digital'][Math.floor(rng() * 4)]; const famNom = FAMILLES[fam] ? FAMILLES[fam].name.toLowerCase() : '';
      if (_opsActives(a, a.semaine + 1).some(o => o.rival === r.id && o.type === t)) continue;
      if (t === 'pub') st.renommee *= 1.05; else if (t === 'recrue') st.renommee *= 1.09; else if (t === 'faux') st.renommee *= 0.93; else if (t === 'fuite') st.renommee *= 0.95;
      if (op.duree) a.rivOps.push({ rival: r.id, type: t, fam, debut: a.semaine + 1, fin: a.semaine + op.duree });
      const news = { sem: a.semaine, rival: r.id, icon: op.icon, nom: op.nom, txt: op.txt(r.name, famNom), type: t, bon: !!op.bon, rivIcon: r.icon }; a.rivNews.unshift(news); bilan.rivNews.push(news);
    }
    if (a.rivNews.length > 14) a.rivNews.length = 14;
  }
  function opsRivales() { const a = ensure(); return _opsActives(a, a.semaine).map(o => ({ ...o, ...OPS[o.type], rivNom: rivaleNom(o.rival), rivIcon: rivaleIcon(o.rival), restantes: o.fin - a.semaine + 1, famNom: o.fam && FAMILLES[o.fam] ? FAMILLES[o.fam].name : '' })); }
  const coutRiposte = () => 8 + 2 * niveauAgence(ensure().renommee);
  const riposteDispo = id => { const a = ensure(); return Math.max(0, ((a.rivales[id] || {}).cd || 0) - a.semaine); };
  /** Campagne de presse contre une rivale : sa renommée baisse, ses opérations en cours s'arrêtent. Coût en réputation, 4 semaines de délai. */
  function riposter(id) {
    const a = ensure(); if (!has('rivales') || !a.rivales[id]) return { error: 'inconnu' }; if (riposteDispo(id) > 0) return { error: 'delai', reste: riposteDispo(id) };
    const c = coutRiposte(); if ((P().reputation || 0) < c) return { error: 'reputation', cout: c };
    P().reputation -= c; const st = a.rivales[id]; const perte = Math.round(st.renommee * 0.08); st.renommee -= perte; st.cd = a.semaine + 4;
    const nb = (a.rivOps || []).filter(o => o.rival === id && o.fin >= a.semaine).length; a.rivOps = (a.rivOps || []).filter(o => !(o.rival === id && o.fin >= a.semaine));
    CWGameState.modifyResources({}); return { ok: true, cout: c, perte, stoppees: nb };
  }
  function _scenDebauchage(id, rivId, rng) {
    const inst = CWGameState.getPlayerChar(id); const nm = inst ? (inst.nickname || (CWGameState.getCharDef(inst.charId) || {}).name) : 'la mannequin'; const niv = niveauAgence(ensure().renommee); const k = 2;
    const mk = (l, h, e) => ({ label: l, hint: h, eff: e }); const or = v => Math.round(v * 90 * k * (1 + 0.2 * niv) / 10) * 10;
    return { id: 'debauchage', titre: `${rivaleNom(rivId)} la démarche`, texte: `${nm} semble moins motivée ces temps-ci. ${rivaleNom(rivId)} en profite pour lui proposer un contrat très avantageux.`,
      choix: [ mk('Augmenter son cachet', 'Elle reste, mais ça coûte', { or: -or(2), humeur: 15 }),
               mk('Lui offrir une vraie pause', 'Elle se ressource et se sent écoutée', { energie: 12, humeur: 10, indispo: 1 }),
               mk('Lui parler franchement', 'Gratuit, mais le résultat dépend d\'elle', { humeur: Math.round((rng() * 2 - 0.6) * 12), rep: 0 }),
               mk('La laisser partir un moment', 'Elle revient dans 3 semaines, plus sûre d\'elle', { indispo: 3, humeur: 25, rep: -3 }) ], profil: null };
  }


  // ─── BINÔMES : ENTENTES ET CONTRATS À DEUX ─────────────────────────────────
  const ENTENTES = { synergie: { label: 'Complices', pct: 0.20, scand: 0.8 }, neutre: { label: 'Correctes', pct: 0.08, scand: 1 }, tension: { label: 'Tendues', pct: -0.10, scand: 1.5 } };
  /** Entente entre deux mannequins : même passion, passion détestée par l'autre, tags en commun. */
  function entente(idA, idB) {
    const iA = CWGameState.getPlayerChar(idA), iB = CWGameState.getPlayerChar(idB); if (!iA || !iB) return { niveau: 'neutre', ...ENTENTES.neutre, pts: 0, raisons: [] };
    const dA = _def(iA), dB = _def(iB); const kA = CC().of(dA), kB = CC().of(dB); let pts = 0; const raisons = [];
    if (kA && kB) {
      if (kA.aimee === kB.aimee) { pts += 2; raisons.push('Même passion : ' + (STATS.find(x => x.id === kA.aimee) || {}).name); }
      if (kA.aimee === kB.detestee || kB.aimee === kA.detestee) { pts -= 3; raisons.push('Leurs goûts s\'opposent'); }
    }
    const shared = (dA.tags || []).filter(t => (dB.tags || []).includes(t)).length; if (shared) { pts += Math.min(2, shared); raisons.push(shared + ' tag' + (shared > 1 ? 's' : '') + ' en commun'); }
    const niveau = pts >= 2 ? 'synergie' : pts <= -2 ? 'tension' : 'neutre';
    return { niveau, ...ENTENTES[niveau], pts, raisons };
  }
  const _duoAutre = o => o && o.duoId ? ensure().offres.find(x => x.duoId === o.duoId && x.id !== o.id) : null;
  /** Effet du contrat à deux sur une mannequin : partenaire absente = −30 %, sinon selon l'entente. */
  function _duoFx(o, id) {
    const a = ensure(); const o2 = _duoAutre(o); const w = o2 && a.planning[o2.id];
    if (!w || w === id) return { gain: 0.7, scand: 1, seule: true };
    const e = entente(id, w); return { gain: 1 + e.pct, scand: e.scand, ent: e, avec: w };
  }
  function _scenDuo(kind, idA, idB, rng) {
    const nm = i => { const x = CWGameState.getPlayerChar(i); return x ? (x.nickname || (CWGameState.getCharDef(x.charId) || {}).name) : '?'; };
    const niv = niveauAgence(ensure().renommee); const k = 2; const or = v => Math.round(v * 90 * k * (1 + 0.2 * niv) / 10) * 10; const mk = (l, h, e) => ({ label: l, hint: h, eff: e });
    if (kind === 'dispute') return { id: 'dispute', titre: 'Dispute entre mannequins', texte: `${nm(idA)} et ${nm(idB)} se sont violemment disputées en coulisses. L'ambiance est électrique.`, profil: null,
      choix: [ mk('Jouer les médiatrices', 'Ça te fatigue, elles se rapprochent', { energie: -6, humeur: 8, humeurAutre: 8 }),
               mk('Donner raison à l\'une', 'L\'autre le vit très mal', { humeur: 12, humeurAutre: -14 }),
               mk('Leur offrir un week-end à chacune', 'Cher, mais la tension retombe', { or: -or(0.9), humeur: 6, humeurAutre: 6 }) ] };
    return { id: 'complices', titre: 'Une belle complicité', texte: `${nm(idA)} et ${nm(idB)} s'entendent à merveille : tout le monde le remarque.`, profil: null,
      choix: [ mk('Organiser une soirée entre amies', 'Moral au plus haut', { or: -or(0.6), humeur: 10, humeurAutre: 10 }),
               mk('Leur proposer un shooting duo improvisé', 'Ça rapporte', { or: or(1.6), energie: -6 }),
               mk('Les mettre en avant dans la presse', 'L\'agence rayonne', { rep: 3 }) ] };
  }


  // ─── SAISONS ET TEMPS FORTS ────────────────────────────────────────────────
  // Cycle de 8 mois de 4 semaines : annonce (semaine 1), temps fort actif (semaines 2 et 3), semaine calme (4).
  const SAISONS = [
    { id: 'fashion',  name: 'Fashion Week',        icon: '👗', desc: 'Photo et défilés : gains +25 %, scandales +20 %', gain: m => (m.famille === 'photo' || m.id === 'defile') ? 0.25 : 0, scand: m => (m.famille === 'photo' || m.id === 'defile') ? 1.2 : 1, aff: m => m.famille === 'photo' || m.id === 'defile' },
    { id: 'maillots', name: 'Saison des maillots', icon: '🏖️', desc: 'Maillot, pin-up et shooting : gains +30 %', gain: m => ['maillot', 'pinup', 'shooting'].includes(m.id) ? 0.30 : 0, aff: m => ['maillot', 'pinup', 'shooting'].includes(m.id) },
    { id: 'festival', name: 'Festival du film',    icon: '🎬', desc: 'Vidéo : gains +25 %, prestige des offres vidéo +1', gain: m => m.famille === 'video' ? 0.25 : 0, aff: m => m.famille === 'video', prestige: 1 },
    { id: 'fetes',    name: 'Fêtes de fin d\'année', icon: '🎄', desc: 'Spectacle +30 %, déjeuners d\'affaires +50 %', gain: m => m.famille === 'spectacle' ? 0.30 : m.repas ? 0.50 : 0, aff: m => m.famille === 'spectacle' || m.repas },
    { id: 'buzz',     name: 'Buzz digital',        icon: '📱', desc: 'Digital : gains +35 %, scandales ×1,5', gain: m => m.famille === 'digital' ? 0.35 : 0, scand: m => m.famille === 'digital' ? 1.5 : 1, aff: m => m.famille === 'digital' },
    { id: 'gala',     name: 'Gala de charité',     icon: '💎', desc: 'Réputation gagnée +50 %, gains −10 %', gain: m => -0.10, rep: 1.5, aff: m => true },
    { id: 'rentree',  name: 'Rentrée de la mode',  icon: '🍂', desc: 'Formations −30 % de coût et +25 % de points, photo +10 %', gain: m => m.famille === 'photo' ? 0.10 : 0, formation: true, aff: m => m.famille === 'photo' },
    { id: 'valentin', name: 'Saint-Valentin',      icon: '💘', desc: 'Romance (court-métrage, parfum, interview) : gains +30 %', gain: m => ['court', 'parfum', 'interview'].includes(m.id) ? 0.30 : 0, aff: m => ['court', 'parfum', 'interview'].includes(m.id) }
  ];
  /** Calendrier de l'année (52 semaines, qui se répète) : [semaine d'annonce, 1re semaine de temps fort, dernière semaine]. */
  const CAL_AN = { valentin: [5, 6, 7], fashion: [9, 10, 11], festival: [19, 20, 21], maillots: [25, 26, 27], buzz: [31, 32, 33], rentree: [36, 37, 38], gala: [43, 44, 45], fetes: [49, 50, 52] };
  const _semAn = semaine => ((semaine - 1) % 52) + 1;
  /** État du calendrier pour une semaine : { evt, etat: 'actif'|'annonce'|null, restantes, premiere }. */
  function saison(semaine = ensure().semaine) {
    const wy = _semAn(semaine);
    for (const e of SAISONS) { const [an, d, f] = CAL_AN[e.id];
      if (wy === an) return { evt: e, etat: 'annonce', restantes: 1, premiere: true, semaine };
      if (wy >= d && wy <= f) return { evt: e, etat: 'actif', restantes: f - wy + 1, premiere: wy === d, semaine }; }
    let best = null, bd = 99; SAISONS.forEach(e => { const dd = (CAL_AN[e.id][0] - wy + 52) % 52; if (dd < bd) { bd = dd; best = e; } });
    return { evt: best, etat: null, restantes: (CAL_AN[best.id][1] - wy + 52) % 52, semaine };
  }
  const _saisonActive = semaine => { if (!has('saisons')) return null; const s = saison(semaine); return s.etat === 'actif' ? s.evt : null; };
  const saisonGainPct = (m, semaine) => { const e = _saisonActive(semaine); return e && e.gain ? e.gain(m) : 0; };
  const saisonScandMult = (m, semaine) => { const e = _saisonActive(semaine); return e && e.scand ? e.scand(m) : 1; };

  // ─── ÉVÈNEMENTS DU MONDE : l'actualité du secteur, annoncée au briefing, qui joue sur les gains, les scandales, la réputation, l'humeur ou les charges ───
  // Calendrier déterministe : chaque période de 4 semaines contient, une fois sur cinq non, un évènement de 1 à 3 semaines. charge : en « unités d'or » (× niveau d'agence), négatif = aide.
  const MONDE = [
    { id: 'crise',     name: 'Crise du secteur',        icon: '📉', type: 'neg', duree: [2, 3], desc: 'Les budgets se serrent : gains −15 %.', gain: m => -0.15 },
    { id: 'embellie',  name: 'Embellie économique',     icon: '📈', type: 'pos', duree: [2, 3], desc: 'Les annonceurs dépensent : gains +10 %.', gain: m => 0.10 },
    { id: 'retro',     name: 'Tendance rétro',          icon: '📼', type: 'pos', duree: [2, 3], desc: 'Le style d\'avant revient : photo +20 %.', gain: m => m.famille === 'photo' ? 0.20 : 0, aff: m => m.famille === 'photo' },
    { id: 'greve',     name: 'Grève des transports',    icon: '🚇', type: 'neg', duree: [1, 1], desc: 'Tout le monde arrive en retard : gains −10 %, humeur −3.', gain: m => -0.10, humeur: -3 },
    { id: 'canicule',  name: 'Canicule',                icon: '🌡️', type: 'neg', duree: [1, 2], desc: 'Il fait trop chaud : humeur −3 par semaine, scandales +15 %.', scand: m => 1.15, humeur: -3 },
    { id: 'people',    name: 'Affaire people',          icon: '📰', type: 'neg', duree: [1, 2], desc: 'Les médias sont à l\'affût : scandales +40 %, réputation gagnée +30 %.', scand: m => 1.4, rep: 1.3 },
    { id: 'mecenat',   name: 'Mécénat culturel',        icon: '🎁', type: 'pos', duree: [1, 1], desc: 'Une fondation aide les agences : charges réduites cette semaine.', charge: -2 },
    { id: 'influence', name: 'Vague d\'influence',      icon: '📱', type: 'pos', duree: [2, 2], desc: 'Les réseaux s\'emballent : digital +25 %.', gain: m => m.famille === 'digital' ? 0.25 : 0, aff: m => m.famille === 'digital' },
    { id: 'streaming', name: 'Boom du streaming',       icon: '🎞️', type: 'pos', duree: [2, 2], desc: 'Les plateformes recrutent : vidéo +20 %.', gain: m => m.famille === 'video' ? 0.20 : 0, aff: m => m.famille === 'video' },
    { id: 'salons',    name: 'Salons professionnels',   icon: '🤝', type: 'pos', duree: [1, 2], desc: 'Tout le monde se rencontre : réputation gagnée +40 %.', rep: 1.4 },
    { id: 'fisc',      name: 'Contrôle fiscal',         icon: '🧾', type: 'neg', duree: [1, 1], desc: 'Un contrôle coûte cher : charges exceptionnelles cette semaine.', charge: 2 },
    { id: 'luxe',      name: 'Marché du luxe en berne', icon: '💼', type: 'neg', duree: [2, 2], desc: 'Les grandes maisons réduisent la voilure : photo −15 %, spectacle −10 %.', gain: m => m.famille === 'photo' ? -0.15 : m.famille === 'spectacle' ? -0.10 : 0, aff: m => m.famille === 'photo' || m.famille === 'spectacle' },
    { id: 'pubs',      name: 'Boycott publicitaire',    icon: '🚫', type: 'neg', duree: [1, 2], desc: 'Des marques quittent les réseaux : digital −20 %.', gain: m => m.famille === 'digital' ? -0.20 : 0, aff: m => m.famille === 'digital' },
    { id: 'sport',     name: 'Grands jeux sportifs',    icon: '🏅', type: 'pos', duree: [2, 2], desc: 'Le sport domine l\'actualité : clip, live et maillot +20 %.', gain: m => ['clip', 'live', 'maillot'].includes(m.id) ? 0.20 : 0, aff: m => ['clip', 'live', 'maillot'].includes(m.id) },
    { id: 'prix',      name: 'Cérémonie des récompenses', icon: '🏆', type: 'pos', duree: [1, 1], desc: 'La profession se met en scène : réputation +50 %, vidéo +10 %.', gain: m => m.famille === 'video' ? 0.10 : 0, rep: 1.5, aff: m => m.famille === 'video' },
  ];
  function _slotMonde(k) {
    if (k < 0) return null; const rng = rngFrom(hashStr('monde' + k)); if (rng() < 0.2) return null;
    const pick = k2 => { const r = rngFrom(hashStr('monde' + k2)); r(); return Math.floor(r() * MONDE.length); };
    let i = pick(k); if (k > 0 && i === pick(k - 1)) i = (i + 1) % MONDE.length; const e = MONDE[i];
    const off = Math.floor(rng() * 3); const [mn, mx] = e.duree; const dur = Math.min(mn + Math.floor(rng() * (mx - mn + 1)), 4 - off);
    return { evt: e, off, dur };
  }
  /** Évènement du monde actif pour une semaine donnée : { evt, restantes, premiere } ou null (rien avant le niveau « monde »). */
  function monde(semaine = ensure().semaine) {
    if (!has('monde')) return null; const k = Math.floor((semaine - 1) / 4), w = (semaine - 1) % 4; const s = _slotMonde(k);
    if (s && w >= s.off && w < s.off + s.dur) return { evt: s.evt, restantes: s.off + s.dur - w, premiere: w === s.off, duree: s.dur };
    return null;
  }
  const mondeActif = semaine => { const m = monde(semaine); return m ? m.evt : null; };
  const mondeGainPct = (m, semaine) => { const e = mondeActif(semaine); return e && e.gain ? e.gain(m) : 0; };
  const mondeScandMult = (m, semaine) => { const e = mondeActif(semaine); return e && e.scand ? e.scand(m) : 1; };
  function calendrier() { const cur = saison(); const sem = ensure().semaine; const wy = _semAn(sem);
    return SAISONS.map(e => { const [an, d, f] = CAL_AN[e.id]; let first = sem - wy + d; if (first + (f - d) < sem) first += 52;
      return { ...e, courant: cur.evt === e && cur.etat === 'actif', annonce: cur.evt === e && cur.etat === 'annonce', semaineDebut: first, duree: f - d + 1, dans: Math.max(0, first - sem) }; }).sort((x, y) => x.semaineDebut - y.semaineDebut); }

  // ─── LOCAUX DE L'AGENCE (investissements) ─────────────────────────────────
  const LOCAUX = {
    studio:    { name: 'Studio photo',            icon: '📸', cout: [1500, 4500, 12000], niveau: [7, 13, 14],
                 desc: n => n ? `Gains des métiers photo +${5 * n} %` : 'Aucun bonus' },
    formation: { name: 'Salle de formation',      icon: '🎓', cout: [1200, 3600, 9000],  niveau: [7, 13, 14],
                 desc: n => n ? `Formations : +${25 * n} % de points ; −${10 * n} % de coût (offres de la semaine suivante)` : 'Aucun bonus' },
    juridique: { name: 'Juridique & communication', icon: '⚖️', cout: [2000, 6000, 15000], niveau: [7, 13, 14],
                 desc: n => n ? `Scandales −${[0, 10, 20, 30][n]} % de probabilité` + (n >= 2 ? ' ; choix « avocat » offert' : '') + (n >= 3 ? ' ; pertes d\'argent −25 %' : '') : 'Aucun bonus' },
    detente:   { name: 'Espace détente',          icon: '🛋️', cout: [1000, 3000, 8000],  niveau: [7, 13, 14],
                 desc: n => n ? `+${2 * n} énergie chaque soir ; +${3 * n} humeur chaque semaine` : 'Aucun bonus' }
  };
  const LOCAL_MAX = 3, CHARGES_PAR_NIVEAU = 40;
  const lvl = id => { const a = P().agence; return (a && a.locaux && a.locaux[id]) || 0; };
  function locauxInfo() {
    const a = ensure(); const niv = niveauAgence(a.renommee); const gold = P().currency.gold || 0;
    return Object.keys(LOCAUX).map(id => { const d = LOCAUX[id]; const n = a.locaux[id] || 0; const max = n >= LOCAL_MAX;
      return { id, name: d.name, icon: d.icon, niveau: n, max: LOCAL_MAX, actuel: d.desc(n), suivant: max ? null : d.desc(n + 1),
               cout: max ? null : d.cout[n], niveauRequis: max ? null : d.niveau[n], assezNiveau: max || niv >= d.niveau[n], assezOr: max || gold >= d.cout[n] }; });
  }
  function ameliorerLocal(id) {
    const a = ensure(); const d = LOCAUX[id]; if (!d) return { error: 'inconnu' }; const n = a.locaux[id] || 0;
    if (n >= LOCAL_MAX) return { error: 'max' };
    if (niveauAgence(a.renommee) < d.niveau[n]) return { error: 'niveau', requis: d.niveau[n] };
    if ((P().currency.gold || 0) < d.cout[n]) return { error: 'or' };
    CWGameState.modifyResources({ gold: -d.cout[n] }); a.locaux[id] = n + 1; return { ok: true, niveau: n + 1 };
  }
  // Salaire d'une mannequin : dépend de sa rareté et de son niveau
  function salaire(id) {
    try { const inst = CWGameState.getPlayerChar(id); const def = inst && CWGameState.getCharDef(inst.charId); if (!def) return 0;
      const base = CONFIG.salaireBase[def.rarity] || CONFIG.salaireBase.common; const lv = Math.max(1, inst.level || 1);
      return Math.max(5, Math.round(base * (1 + CONFIG.salaireParNiveau * (lv - 1)) / 5) * 5); } catch (e) { return 0; }
  }
  const salaires = () => { const a = P().agence; return a ? a.actifs.reduce((s, id) => s + salaire(id), 0) : 0; };
  const _charges = () => { const a = P().agence; return a && a.locaux ? CHARGES_PAR_NIVEAU * Object.values(a.locaux).reduce((x, y) => x + y, 0) : 0; };

  // ─── OUTILS ────────────────────────────────────────────────────────────────
const has = id => (typeof CWProg !== 'undefined' ? CWProg.has(id) : true);
  const nvE = niv => Math.max(1, niv * 2 / 3);               // niveau « équivalent 10 niveaux » pour les formules d'origine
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
  /** Évolutions débranchées : remet les personnages évolués à leur forme de base, puis débloque leurs tenues alternatives (celles qui ont une image). */
  function _rattrapageEvolutions(p, a) {
    if (!p.evoDone) { const n = CWGameState.revertEvolutions ? CWGameState.revertEvolutions() : 0; if (n || (CWGameState.getCharDefs && CWGameState.getCharDefs().length)) p.evoDone = true; }
    const L = p.evoReverted || []; if (!L.length) return; a.evoFait = a.evoFait || {}; a.mannequins = a.mannequins || {};
    L.forEach(id => {
      if (a.evoFait[id]) return; const mq = a.mannequins[id]; if (!mq) return;
      const tn = tenuesInfo(id).filter(t => t.image); mq.tenues = mq.tenues || {}; tn.forEach(t => { mq.tenues[t.id] = true; }); a.evoFait[id] = true;
    });
  }
  function ensure() {
    const p = P();
    if (!p.agence) { p.agence = defaultAgence(); try { CWGameState.modifyResources({ gold: CONFIG.departPieces }); } catch (_) {} }
    const a = p.agence;
    if (!a._evoBusy) { a._evoBusy = true; try { _rattrapageEvolutions(p, a); } catch (e) { console.warn('[CW] rattrapage évolutions', e); } a._evoBusy = false; }
    if (!a.actifs) a.actifs = [];
    if (!a.mannequins) a.mannequins = {};
    if (!a.planning) a.planning = {};
    // Mannequins actifs : on retire celles qui n'existent plus, on complète jusqu'au nombre d'emplacements
    a.actifs = a.actifs.filter(id => (p.collection || []).some(c => c.instanceId === id));
    if (a.actifs.length === 0 && !a.equipeInit && (p.collection || []).length) { a.equipeInit = true;
      const sorted = [...(p.collection || [])].sort((x, y) => (y.level || 1) - (x.level || 1));
      a.actifs = sorted.slice(0, emplacements()).map(c => c.instanceId);
    }
    a.actifs.forEach(id => { if (!a.mannequins[id]) a.mannequins[id] = freshMannequin(id); });
    if (!a.tenuesJour) a.tenuesJour = {};
    if (!a.clients) a.clients = {};
    if (!a.rivales) { a.rivales = {}; a.rang = 0; }
    _archs().forEach((r, i) => { if (!a.rivales[r.id]) a.rivales[r.id] = { renommee: 25 + i * 14 + hashStr(r.id) % 20 }; });
    if (!a.locaux) a.locaux = { studio: 0, formation: 0, juridique: 0, detente: 0 };
    if (!a.offres || !a.offres.length || a.version < 2 || a.offres.some(o => o.debut == null)) { a.version = 2; a.planning = {}; a.tenuesJour = {}; a.offres = genererOffres(a.semaine); _injecterContrats(a); }
    return a;
  }
  function freshMannequin(id) { return { energie: energieMax(id), humeur: 70, loyaute: 60, lassitude: 0, indispoJusqua: 0, semainesTravaillees: 0, reussites: {}, compteurs: { metier: {}, fam: {} }, tenues: {} }; }

  function niveauAgence(renommee = ensure().renommee) {
    let n = 1; CONFIG.seuilsRenommee.forEach((s, i) => { if (renommee >= s) n = i + 1; }); return n;
  }
  function emplacements() { if (typeof CWProg !== 'undefined') return CWProg.cap(); return clamp(CONFIG.emplacementsBase + niveauAgence(S().player.agence?.renommee || 0), 3, CONFIG.emplacementsMax); }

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
    { const sl = subl(instanceId); if (sl) STAT_IDS.forEach(s => { out[s] = Math.round(out[s] * (1 + CONFIG.sublimation.pct * sl)); }); }
    const mq = P().agence && P().agence.mannequins && P().agence.mannequins[instanceId];
    if (mq && mq.formation) STAT_IDS.forEach(s => { out[s] += mq.formation[s] || 0; });
    if (mq && mq.mods) { const sem = P().agence.semaine; mq.mods = mq.mods.filter(m => m.jusqua > sem); mq.mods.forEach(m => { if (out[m.stat] != null) out[m.stat] = Math.max(0, out[m.stat] + m.val); }); }
    { const tp = tenuePerm(instanceId); if (tp) Object.keys(tp.stats).forEach(s => { if (out[s] != null) out[s] = Math.round(out[s] * (1 + tp.stats[s] / 100)); }); }
    const sb = opts.tenue && opts.tenue.statBonus;
    if (sb && out[sb.stat] != null) out[sb.stat] = Math.round(out[sb.stat] * (1 + sb.pct / 100));
    const sb2 = opts.tenue && opts.tenue.statBonus2;
    if (sb2 && out[sb2.stat] != null) out[sb2.stat] = Math.round(out[sb2.stat] * (1 + sb2.pct / 100));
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
  /** Énergie récupérée un soir selon les heures occupées (occ = Set d'heures) : 7 + 1 par heure libre (2 pendant la pause déjeuner). */
  function _reposSoir(id, occ) {
    const H = CONFIG.heures; let pts = 0; for (let t = H.debut; t < H.fin; t++) { if (occ && occ.has(t)) continue; pts += (t >= H.pauseDebut && t < H.pauseFin) ? CONFIG.reposParHeurePause : CONFIG.reposParHeureLibre; }
    const ps = passifs(id) || {}; return CONFIG.reposJour + pts + 2 * lvl('detente') + 5 * (ps.distance || 0);
  }
  function energieMax(instanceId) { const st = stats(instanceId); return Math.round(CONFIG.energieBase + (st ? st.endurance : 0) * CONFIG.energiePartEndurance) + (subl(instanceId) >= 6 ? CONFIG.sublimation.energie : 0); }
  // ── Sublimation : niveau de maîtrise (0-12), +1 à chaque doublon remporté au Grand Casting ──
  function subl(id) { const inst = CWGameState.getPlayerChar(id); return inst ? Math.min(CONFIG.sublimation.max, inst.awakening || 0) : 0; }
  /** Bonus permanent des tenues : chaque tenue débloquée donne, quelle que soit la tenue équipée, +1 % à sa stat star et +1 % de gains. (Pas de tenuesInfo ici : stats() est appelée par les conditions de tenue.) */
  function tenuePerm(id) {
    const inst = CWGameState.getPlayerChar(id); const mq = P().agence && P().agence.mannequins && P().agence.mannequins[id]; if (!inst || !mq || !mq.tenues) return null;
    const def = _def(inst); const k = CC().of(def); const st = {}; let n = 0;
    CC().tenuesDe(def, tenuesGlobales()).forEach(v => { if (!v.dispo || !mq.tenues[v.def.id]) return;
      const s = v.statBonus && CC().statDe(v.statBonus.stat, k); n++; if (s) st[s] = (st[s] || 0) + 1; });
    return n ? { stats: st, gain: n, n } : null;
  }
  function sublInfo(id) {
    const n = subl(id), C = CONFIG.sublimation; const pal = [3, 6, 9, 12];
    return { niveau: n, max: C.max, statPct: Math.round(n * C.pct * 100), gainPct: n >= 9 ? Math.round(C.gain * 100) : 0, energie: n >= 6 ? C.energie : 0,
      paliers: [ { n: 3, txt: 'Une tenue offerte', ok: n >= 3 }, { n: 6, txt: '+' + C.energie + ' d\'énergie maximale', ok: n >= 6 }, { n: 9, txt: '+' + Math.round(C.gain * 100) + ' % de gains sur ses contrats', ok: n >= 9 }, { n: 12, txt: 'Tenue « Sublimation » (+20 % gains, +8 % stat star)', ok: n >= 12 } ],
      prochain: pal.find(p => p > n) || null };
  }
  function offrirSublimation(id) {
    const mq = ensure().mannequins[id]; if (!mq) return null; mq.tenues = mq.tenues || {};
    const t = tenuesInfo(id).find(x => x.id === 'sublimation'); if (!t) return null; mq.tenues.sublimation = true;
    const inst = CWGameState.getPlayerChar(id); if (inst) { const a = ensure(); a.catTen = a.catTen || {}; (a.catTen[inst.charId] = a.catTen[inst.charId] || {}).sublimation = true; }
    return { id: t.id, nom: t.def.name, icon: t.def.icon };
  }
  /** Offre une tenue encore verrouillée (non exclusive) à la mannequin. Retourne la tenue ou null. */
  function offrirTenue(id) {
    const mq = ensure().mannequins[id]; if (!mq) return null; mq.tenues = mq.tenues || {};
    const L = tenuesInfo(id).filter(t => !t.debloquee && !t.def.exclusive && !t.def.noTirage); if (!L.length) return null;
    const t = L[Math.floor(Math.random() * L.length)]; mq.tenues[t.id] = true;
    const inst = CWGameState.getPlayerChar(id); if (inst) { const a = ensure(); a.catTen = a.catTen || {}; (a.catTen[inst.charId] = a.catTen[inst.charId] || {})[t.id] = true; }
    return { id: t.id, nom: t.def.name, icon: t.def.icon };
  }
  /** Appelé par l'état quand un doublon augmente la Sublimation. Retourne ce qui a été gagné. */
  function apresSublimation(id, niveau) {
    const info = sublInfo(id); const out = { niveau, statPct: info.statPct, paliers: [], tenue: null };
    try { const mq = ensure().mannequins[id]; if (mq) mq.energie = Math.min(energieMax(id), (mq.energie || 0) + (niveau === 6 ? CONFIG.sublimation.energie : 0)); } catch (_) {}
    if (niveau === 3) { out.tenue = offrirTenue(id); }
    if (niveau === 12) { out.tenue = offrirSublimation(id); }
    const p = info.paliers.find(x => x.n === niveau); if (p) out.paliers.push(p.txt);
    return out;
  }
  // ── Affection = loyauté : 5 paliers qui donnent un bonus de gains (jusqu'à +20 %) ──
  function affection(id) {
    const P5 = CONFIG.affection.paliers; const l = loyaute(id); let i = 0; P5.forEach((p, k) => { if (l >= p.min) i = k; });
    return { palier: i, nom: P5[i].nom, bonus: P5[i].bonus, loyaute: Math.round(l), suivant: P5[i + 1] ? { nom: P5[i + 1].nom, min: P5[i + 1].min } : null };
  }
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
    const mine = def.tags || []; let g = 0; const detail = []; if (!has('tags')) return { pct: 0, detail };
    if (mine.some(t => tagsHonneur(semaine).includes(t))) { g += CONFIG.tagPct; detail.push('honneur'); }
    const m = { honneur: mine.filter(t => tagsHonneur(semaine).includes(t)), recherche: [], maison: [], tabou: [] };
    if (o && o.tagsVoulus && mine.some(t => o.tagsVoulus.includes(t))) { g += CONFIG.tagPct; detail.push('recherche'); m.recherche = mine.filter(t => o.tagsVoulus.includes(t)); }
    { const c = o && CLIENT_BY_NAME[o.client]; if (c) { const mt = maisonTags(c).filter(t => mine.includes(t)); if (mt.length) { g += CONFIG.tagMaison; detail.push('maison'); m.maison = mt; } } }
    if (o && o.tagTabou && mine.includes(o.tagTabou)) { g -= CONFIG.tagPct; detail.push('tabou'); m.tabou = [o.tagTabou]; }
    return { pct: clamp(g, -CONFIG.tagPlafond, CONFIG.tagPlafondPlus), detail, match: m };
  }

  // ─── TENUES ────────────────────────────────────────────────────────────────
  const tenuesGlobales = () => { const L = (CWGameState.getTenues ? CWGameState.getTenues() : null) || CC().TENUES_DEFAUT;
    if (L.some(t => t.id === 'sublimation')) return L; const d = (CC().TENUES_DEFAUT || []).find(t => t.id === 'sublimation'); return d ? L.concat([d]) : L; };
  const _famille = metierId => (METIER_BY_ID[metierId] || {}).famille;
  function _condEval(instanceId, k) {
    const a = ensure(); const mq = a.mannequins[instanceId]; const inst = CWGameState.getPlayerChar(instanceId);
    const cpt = (mq && mq.compteurs) || { metier: {}, fam: {} };
    let cur = 0, req = k.valeur || k.n || 0;
    if (k.type === 'metier') { req = k.n; cur = String(k.cible).startsWith('fam:') ? (cpt.fam[k.cible.slice(4)] || 0) : (cpt.metier[k.cible] || 0); }
    else if (k.type === 'stat') { const cap = statsCap(instanceId)[k.stat] || 0; req = k.unite === 'pct' ? Math.round(cap * k.valeur / 100) : k.valeur; cur = stats(instanceId)[k.stat] || 0; }
    else if (k.type === 'niveau') cur = inst ? inst.level || 1 : 1;
    else if (k.type === 'affinite') cur = affection(instanceId).palier;
    else if (k.type === 'agence') cur = niveauAgence(a.renommee);
    else if (k.type === 'subl') cur = subl(instanceId);
    const SL = CC().STAT_LABEL, esprit = k.car ? `Esprit « ${k.car} » : ` : '';
    if (k.type === 'semaines') { req = k.valeur; cur = (mq && mq.semainesTravaillees) || 0; }
    else if (k.type === 'superbes') { req = k.n; cur = cpt.superbes || 0; }
    else if (k.type === 'sansscandale') { req = k.n; cur = cpt.sansScandale || 0; }
    else if (k.type === 'humeur') { req = k.n; cur = cpt.bonneHumeur || 0; }
    else if (k.type === 'formation') { req = k.valeur; cur = (mq && mq.formation && mq.formation[k.stat]) || 0; }
    else if (k.type === 'parstat') { req = k.n; cur = (cpt.parStat && cpt.parStat[k.stat]) || 0; }
    else if (k.type === 'cibles') { req = k.n; cur = (k.cibles || []).reduce((s, c) => s + (String(c).startsWith('fam:') ? (cpt.fam[c.slice(4)] || 0) : (cpt.metier[c] || 0)), 0); }
    let label = CC().condLabel(k); if (k.type === 'subl') label = `Sublimation niveau ${req}`;
    if (k.type === 'stat' && k.unite === 'pct') { const cp = statsCap(instanceId)[k.stat] || 0; label = `${SL[k.stat]} ≥ ${req}`; }
    else if (k.type === 'semaines') label = `Travailler ${req} semaines avec elle`;
    else if (k.type === 'superbes') label = `${esprit}décrocher ${req} résultats Superbes`;
    else if (k.type === 'sansscandale') label = `${esprit}${req} semaines de travail sans scandale`;
    else if (k.type === 'humeur') label = `${esprit}${req} semaines avec une humeur ≥ 80`;
    else if (k.type === 'formation') label = `Stat de la tenue : +${req} points de formation en ${SL[k.stat]}`;
    else if (k.type === 'parstat') label = `Stat de la tenue : réussir ${req} activités qui misent sur ${SL[k.stat]}`;
    else if (k.type === 'cibles') label = `Thème de la tenue : réussir ${req} activités (${(k.cibles || []).map(c => _cibleLbl(c)).join(', ')})`;
    // Présentation (jauges du book) : catégorie, intitulé court et sous-titre
    const nbh = x => (x * 4.5 / 60).toFixed(1).replace('.0', '');
    let cat = 'autre', sub = '', short = label;
    if (k.type === 'superbes') { cat = 'car'; sub = k.car ? `Esprit « ${k.car} »` : 'Caractère'; short = `${req} résultats Superbes`; }
    else if (k.type === 'sansscandale') { cat = 'car'; sub = k.car ? `Esprit « ${k.car} »` : 'Caractère'; short = `${req} semaines sans scandale`; }
    else if (k.type === 'humeur') { cat = 'car'; sub = k.car ? `Esprit « ${k.car} »` : 'Caractère'; short = `${req} semaines d'humeur ≥ 80`; }
    else if (k.type === 'stat') { cat = 'stat'; sub = 'Stat de la tenue'; const cp = statsCap(instanceId)[k.stat] || 0; short = `${SL[k.stat]} ≥ ${req}`; }
    else if (k.type === 'formation') { cat = 'stat'; sub = 'Stat de la tenue'; short = `+${req} pts de formation en ${SL[k.stat]}`; }
    else if (k.type === 'parstat') { cat = 'stat'; sub = 'Stat de la tenue'; short = `${req} activités qui misent sur ${SL[k.stat]}`; }
    else if (k.type === 'cibles') { cat = 'tenue'; sub = 'Thème de la tenue'; short = `${req} activités (${(k.cibles || []).slice(0, 2).map(c => _cibleLbl(c)).join(', ')}${(k.cibles || []).length > 2 ? '…' : ''})`; }
    else if (k.type === 'metier') { cat = 'tenue'; sub = 'Spécialité de la tenue'; short = `« ${_cibleLbl(k.cible)} » réussi ${req} fois`; }
    else if (k.type === 'subl') { cat = 'autre'; sub = 'Sublimation'; short = `Sublimation niveau ${req} (doublons au Grand Casting)`; }
    else if (k.type === 'semaines') { cat = 'temps'; sub = 'Persévérance'; short = `${req} semaines de travail`; }
    return { ok: cur >= req, cur: Math.min(cur, req), req, label, cat, sub, short, type: k.type };
  }
  const _h = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const _cibleLbl = c => { if (String(c).startsWith('fam:')) { const f = FAMILLES[c.slice(4)]; return f ? f.name : c; } const m = METIER_BY_ID[c]; return m ? m.name : c; };
  /** Objectifs personnels d'une tenue pour une mannequin : 1 du caractère + 1 de la stat préférée + 1 de la tenue (2-3 variantes chacun, tirées selon la mannequin) + durée de travail. */
  function objectifsTenue(def, v) {
    const tt = [1, 2, 3, 4][Math.max(0, Math.min(3, v.def.diff != null ? v.def.diff : 2))];
    const k = CC().of(def); const car = k ? k.name : null; const st = (v.statBonus && v.statBonus.stat) || (k ? k.aimee : 'charme'); const seed = _h((def.id || '') + ':' + v.def.id);
    const pick = (n, salt) => _h(seed + ':' + salt) % n;
    // 1. Caractère de la mannequin
    const K = [{ type: 'superbes', n: 10 + 4 * tt, car }, { type: 'sansscandale', n: 20 + 6 * tt, car }, { type: 'humeur', n: 15 + 5 * tt, car }][pick(3, 'k')];
    // 2. Stat de la tenue
    const S = [{ type: 'stat', stat: st, valeur: 70 + 4 * tt, unite: 'pct' }, { type: 'formation', stat: st, valeur: 40 + 16 * tt }, { type: 'parstat', stat: st, n: 25 + 10 * tt }][pick(3, 's')];
    // 3. Thème de la tenue
    let th = (v.def.theme || []).slice(); if (!th.length) th = (v.cibles || []).filter(c => !String(c).startsWith('stat:') && c !== '*'); if (!th.length) th = ['fam:photo'];
    const Tv = { type: 'cibles', cibles: th, n: 12 + 6 * tt };
    return [K, S, Tv];
  }
  /** Tenues disponibles (selon la rareté / la fiche) d'une mannequin, avec l'avancement de leurs conditions. */
  function tenuesInfo(instanceId) {
    const inst = CWGameState.getPlayerChar(instanceId); if (!inst) return [];
    const def = _def(inst); const mq = ensure().mannequins[instanceId] || {};
    const k0 = CC().of(def); const rs = sb => sb ? { stat: CC().statDe(sb.stat, k0), pct: sb.pct } : null;
    return CC().tenuesDe(def, tenuesGlobales()).filter(v => v.dispo).map(v1 => {
      // Jetons résolus selon le caractère : '@aimee' / '@detestee' (stats), 'stat:@aimee' (métiers visés)
      const v0 = { ...v1, statBonus: rs(v1.statBonus), statBonus2: rs(v1.statBonus2), cibles: (v1.cibles || []).map(c => c === 'stat:@aimee' ? 'stat:' + (k0 ? k0.aimee : 'charme') : c) };
      const conds = v0.def.id === 'sublimation' ? (v0.conditions.length ? v0.conditions : [{ type: 'subl', valeur: 12 }]) : (v0.surcharge && v0.surcharge.cond ? v0.conditions : objectifsTenue(def, v0));
      const v = { ...v0, conditions: conds };
      const prog = v.conditions.map(k => _condEval(instanceId, k));
      return { id: v.def.id, def: v.def, eff: v, prog, debloquee: !!(mq.tenues && mq.tenues[v.def.id]) || prog.every(p => p.ok), image: v.image };
    });
  }
  /** Marque comme débloquées les tenues dont toutes les conditions sont remplies. Retourne les nouvelles. */
  /** Détail d'une tenue pour l'annonce de déblocage : effets chiffrés + précision si un niveau d'agence est requis pour en profiter. */
  function detailTenue(instanceId, tid) {
    const t = tenuesInfo(instanceId).find(x => x.id === tid); if (!t) return null; const a = ensure(); const niv = niveauAgence(a.renommee);
    const cibles = t.eff.cibles || []; const T = METIERS.filter(m => !m.longTerme && cibles.some(c => _matchCible(c, m)));
    const ouverts = T.filter(m => m.rep + 1 <= niv); const fermes = T.filter(m => m.rep + 1 > niv);
    let note = null;
    if (T.length && !ouverts.length) note = `Aucun des métiers visés n'est encore ouvert : le bonus de gain servira à partir du niveau ${Math.min(...fermes.map(m => m.rep + 1))} de l'agence.`;
    else if (fermes.length) note = `${fermes.map(m => m.name).join(', ')} s'ouvr${fermes.length > 1 ? 'iront' : 'ira'} au niveau ${Math.min(...fermes.map(m => m.rep + 1))} de l'agence : le bonus de gain s'y appliquera aussi.`;
    const sb = t.eff.statBonus; const st0 = stats(instanceId), st1 = stats(instanceId, { tenue: t.eff });
    return { id: t.id, name: t.def.name, icon: t.def.icon, color: t.def.color, image: t.image || '', gainPct: t.eff.gainPct || 0, cibles: cibles.map(c => (CC().cibleLabel ? CC().cibleLabel(c) : c)),
      stat: sb ? { id: sb.stat, pct: sb.pct, avant: st0[sb.stat], apres: st1[sb.stat] } : null, note, niveau: niv };
  }
  function verifierTenues(instanceId) {
    const mq = ensure().mannequins[instanceId]; if (!mq) return []; mq.tenues = mq.tenues || {}; const nouvelles = [];
    tenuesInfo(instanceId).forEach(t => { if (!mq.tenues[t.id] && t.prog.every(p => p.ok)) { mq.tenues[t.id] = true; nouvelles.push(t); } });
    if (nouvelles.length) { mq.loyaute = clamp((mq.loyaute == null ? 60 : mq.loyaute) + 3 * nouvelles.length, 0, 100); const inst = CWGameState.getPlayerChar(instanceId); if (inst) { const a = ensure(); a.catTen = a.catTen || {}; const m = a.catTen[inst.charId] = a.catTen[inst.charId] || {}; nouvelles.forEach(t => { m[t.id] = true; }); } }
    return nouvelles;
  }
  // ── Catalogue : trois états par mannequin (forme de base uniquement) + complétion mannequins ET tenues
  /** Une candidate aperçue au Grand Casting devient « vue » dans le catalogue. */
  function marquerVue(charId) { const a = ensure(); a.vus = a.vus || {}; if (charId && !a.vus[charId]) { a.vus[charId] = true; return true; } return false; }
  /** 'possedee' (même si une rivale la débauche : elle reste dans la collection) · 'vue' · 'inconnue'. */
  function catalogueEtat(charId) {
    const pl = CWGameState.getPlayer(); const cat = pl.catalogue || {};
    if ((cat[charId] && cat[charId].discovered) || (pl.collection || []).some(i => i.charId === charId)) return 'possedee';
    return (ensure().vus || {})[charId] ? 'vue' : 'inconnue';
  }
  /** Tenues d'une mannequin (par fiche) : total disponible et débloquées (unies sur toutes ses exemplaires + historique). */
  function tenuesCatalogue(charId) {
    const def = CWGameState.getCharDef(charId); if (!def) return { total: 0, got: 0, liste: [] };
    const a = ensure(); const lst = CC().tenuesDe(def, tenuesGlobales()).filter(v => v.dispo);
    const ok = {}; Object.assign(ok, (a.catTen || {})[charId] || {});
    (CWGameState.getPlayer().collection || []).filter(i => i.charId === charId).forEach(i => Object.assign(ok, (a.mannequins[i.instanceId] || {}).tenues || {}));
    // valeurs réelles du jeu (profil de tenue) quand la mannequin est dans l'agence
    const inst = (CWGameState.getPlayer().collection || []).find(i => i.charId === charId); const real = {}; if (inst) tenuesInfo(inst.instanceId).forEach(t => { real[t.id] = t.eff; });
    const k0 = CC().of(def); const rsb = sb => sb ? { stat: CC().statDe(sb.stat, k0), pct: sb.pct } : null;
    const liste = lst.map(v => { const e = real[v.def.id] || { ...v, statBonus: rsb(v.statBonus), statBonus2: rsb(v.statBonus2), cibles: (v.cibles || []).map(c => c === 'stat:@aimee' ? 'stat:' + (k0 ? k0.aimee : 'charme') : c) }; return { id: v.def.id, name: v.def.name, icon: v.def.icon, color: v.def.color || '#E3C58F', image: v.image || '', exclusive: !!v.def.exclusive, ok: !!ok[v.def.id],
      gainPct: e.gainPct, statBonus: e.statBonus || null, statBonus2: e.statBonus2 || null, cibles: (e.cibles || v.cibles || []).slice() }; });
    return { total: liste.length, got: liste.filter(t => t.ok).length, liste };
  }
  /** Fiches du catalogue (formes de base) + complétion globale : (mannequins possédées + tenues débloquées) / (mannequins + tenues). */
  function catalogueStats() {
    const defs = (CWGameState.get().characters || []).filter(c => !c.evolutionStage);
    const liste = defs.map(def => { const etat = catalogueEtat(def.id); const t = tenuesCatalogue(def.id); return { def, etat, tenuesGot: t.got, tenuesTotal: t.total }; });
    const mq = { got: liste.filter(x => x.etat === 'possedee').length, total: liste.length };
    const tn = { got: liste.reduce((s, x) => s + x.tenuesGot, 0), total: liste.reduce((s, x) => s + x.tenuesTotal, 0) };
    const den = mq.total + tn.total; const pct = den ? (mq.got + tn.got) / den * 100 : 0;
    const paliers = CONFIG.catalogueRecompenses.map(p => ({ ...p, atteint: pct >= p.pct }));
    return { liste, mannequins: mq, tenues: tn, pct, paliers, vues: liste.filter(x => x.etat === 'vue').length };
  }
  const _matchCible = (c, m) => c === '*' || (String(c).startsWith('stat:') ? (m.stats || []).includes(c.slice(5)) : String(c).startsWith('fam:') ? c.slice(4) === m.famille : c === m.id);
  const _vise = (eff, o) => { const m = o && o.kind === 'metier' ? METIER_BY_ID[o.metier] : null; return !!m && eff.cibles.some(c => _matchCible(c, m)); };
  /** Tenue choisie ce jour-là : id, 'base' (tenue de base) ou null (non choisie → automatique). */
  function tenueChoisie(instanceId, jour) { const t = ensure().tenuesJour[jour]; return t ? (t[instanceId] || null) : null; }
  /** Tenue réellement portée pour une activité (choix du joueur, sinon la meilleure débloquée pour cette activité). */
  /** Tenue réellement équipée un jour donné (choix du joueur, tenue débloquée), ou null = tenue de base. Réservée au niveau « tags ». */
  function tenueDuJour(instanceId, jour) { const ch = tenueChoisie(instanceId, jour); if (!ch || ch === 'base') return null; return tenuesInfo(instanceId).find(t => t.id === ch && t.debloquee) || null; }
  function tenuePortee(instanceId, o) {
    const choix = tenueChoisie(instanceId, o.jour);
    const info = tenuesInfo(instanceId).filter(t => t.debloquee);
    if (choix === 'base') return null;
    if (choix) return info.find(t => t.id === choix) || null;
    return null;                                           // plus de tenue automatique : sans choix du joueur, c'est la tenue de base
  }
  /** Équipe et tenues sont figées pour la semaine une fois le briefing validé. */
  function equipeVerrouillee() { const a = ensure(); return a.verrou === a.semaine; }
  function verrouillerEquipe() { const a = ensure(); a.verrou = a.semaine; }
  function choisirTenue(instanceId, jour, tenueId, nbJours = 1) {
    const a = ensure(); if (equipeVerrouillee()) return { error: 'verrou' };
    if (tenueId && tenueId !== 'base') { const t = tenuesInfo(instanceId).find(x => x.id === tenueId); if (!t || !t.debloquee) return { error: 'verrouillee' }; }
    for (let d = 0; d < nbJours; d++) { const j = jour + d; a.tenuesJour[j] = a.tenuesJour[j] || {}; if (tenueId) a.tenuesJour[j][instanceId] = tenueId; else delete a.tenuesJour[j][instanceId]; }
    return { ok: true };
  }

  /** Tenue choisie pour toute la semaine : id, 'base', ou 'mixte' (jours différents). */
  function tenueSemaine(instanceId) { const v = []; for (let j = 0; j < CONFIG.jours; j++) v.push(tenueChoisie(instanceId, j)); const f = v[0]; if (v.every(x => x === f)) return f || 'base'; return 'mixte'; }
  function choisirTenueSemaine(instanceId, tenueId) { return choisirTenue(instanceId, 0, tenueId, CONFIG.jours); }

  // ─── OFFRES DE LA SEMAINE ──────────────────────────────────────────────────
  // Clients récurrents : fidélité 0–100 (niveaux 0–4), goûts découverts au fil de la relation
  const CLIENTS_DEF = [
    { id: 'valmont',  name: 'Maison Valmont',      icon: '🏛️', fam: 'photo',     tenue: 'business', aime: 'charme',     min: 1, contacts: 'Hélène Valmont|Directrice de collection;Étienne Marchais|Directeur artistique;Capucine Roy|Responsable casting;Ambroise Lenoir|Chef de presse' },
    { id: 'eclat',    name: 'Studio Éclat',        icon: '📷', fam: 'photo',     tenue: 'maillot',  aime: 'candeur',    min: 1, contacts: 'Margaux Delorme|Photographe;Lucas Ferrand|Directeur de studio;Inès Calvet|Styliste;Basile Morel|Retoucheur' },
    { id: 'lumiere',  name: 'Revue Lumière',       icon: '📰', fam: 'photo',     tenue: 'robe-ete',   aime: 'sensualite', min: 1, contacts: 'Sylvie Aubry|Rédactrice en chef;Thomas Berthier|Éditeur photo;Clémence Roche|Directrice de la mode' },
    { id: 'perle',    name: 'Atelier Perle',       icon: '💎', fam: 'digital',   tenue: 'business', aime: 'malice',     min: 1, contacts: 'Ophélie Vasseur|Joaillière;Gaspard Lemoine|Directeur commercial;Agathe Fontaine|Responsable image;Victor Delcourt|Maître d\'atelier' },
    { id: 'rivoli',   name: 'Café Concert Rivoli', icon: '🎷', fam: 'spectacle', tenue: 'robe-ete',   aime: 'endurance',  min: 1, contacts: 'Raphaël Girard|Programmateur;Colette Brunet|Directrice de salle;Joseph Marchetti|Chef d\'orchestre' },
    { id: 'camelia',  name: 'Boutique Camélia',    icon: '🌸', fam: 'photo',     tenue: 'lingerie', aime: 'candeur',    min: 1, contacts: 'Romane Pichon|Gérante;Mathis Colas|Directeur de collection;Eugénie Lacroix|Responsable boutique' },
    { id: 'neon',     name: 'Radio Néon',          icon: '📻', fam: 'digital',   tenue: 'sport',    aime: 'audace',     min: 1, contacts: 'Kévin Brossard|Animateur;Maëlys Giraud|Directrice des programmes;Axel Dumont|Réalisateur;Nina Costa|Community manager' },
    { id: 'nocturne', name: 'Galerie Nocturne',    icon: '🌙', fam: 'video',     tenue: 'fantasy',   aime: 'audace',     min: 2, contacts: 'Léonore Blanchard|Commissaire d\'exposition;Maxime Sauvage|Galeriste;Pauline Vidal|Directrice des expositions' },
    { id: 'mirage',   name: 'Agence Mirage',       icon: '🪞', fam: 'video',     tenue: 'fantasy',  aime: 'charme',     min: 2, contacts: 'Damien Orsini|Réalisateur;Salomé Keller|Productrice;Romain Duval|Directeur de la photographie;Alix Perrot|Directrice de casting' },
    { id: 'opale',    name: 'Parfums Opale',       icon: '🧴', fam: 'video',     tenue: 'business', aime: 'candeur',    min: 2, contacts: 'Constance Leroy|Directrice marketing;Aurélien Fabre|Parfumeur;Diane Mercier|Directrice de campagne' },
    { id: 'soie',     name: 'Label Soie',          icon: '🎵', fam: 'digital',   tenue: 'sport',    aime: 'endurance',  min: 2, contacts: 'Nolan Faure|Producteur;Jade Colin|Directrice artistique;Théo Barbier|Manager;Lola Gauthier|Chorégraphe' },
    { id: 'saphir',   name: 'Maison Saphir',       icon: '💍', fam: 'video',     tenue: 'business', aime: 'malice',     min: 2, contacts: 'Alexandre Montrose|Joaillier;Lucile Armand|Directrice de la communication;Philippe Garnier|Réalisateur de publicité' },
    { id: 'glaces',   name: 'Théâtre des Glaces',  icon: '🎪', fam: 'spectacle', tenue: 'fantasy',  aime: 'charme',     min: 2, contacts: 'Cécile Vaugeois|Directrice;Armand Lefèvre|Metteur en scène;Marion Tessier|Chorégraphe;Gustave Poirier|Régisseur' },
    { id: 'orchidee', name: 'Magazine Orchidée',   icon: '🌺', fam: 'photo',     tenue: 'lingerie', aime: 'sensualite', min: 3, contacts: 'Mathilde Renard|Rédactrice en chef;Jules Carpentier|Directeur de la photo;Rose Aubert|Journaliste mode' },
    { id: 'aurore',   name: 'Maison Aurore',       icon: '🌅', fam: 'spectacle', tenue: 'fantasy',  aime: 'audace',     min: 3, contacts: 'Isabelle Moreau|Directrice de production;Anselme Dupin|Metteur en scène;Léa Chevalier|Costumière' },
    { id: 'imperial', name: 'Hôtel Impérial',      icon: '🏨', fam: 'spectacle', tenue: 'robe-ete',   aime: 'endurance',  min: 3, contacts: 'Henri de Lancry|Directeur;Adèle Fournier|Responsable des soirées;Lucien Marchand|Maître d\'hôtel' },
    { id: 'boree',    name: 'Studio Borée',        icon: '🎞️', fam: 'video',     tenue: 'fantasy',   aime: 'audace',     min: 3, contacts: 'Camille Sorel|Réalisatrice;Édouard Vaillant|Producteur exécutif;Noémie Lacombe|Scripte;Sacha Berger|Directeur de casting' },
    { id: 'velours',  name: 'Club Velours',        icon: '🎭', fam: 'spectacle', tenue: 'lingerie', aime: 'sensualite', min: 4, contacts: 'Vincent Marchal|Propriétaire;Madeleine Roux|Maîtresse de cérémonie;Olivier Navarre|Directeur artistique;Zoé Lambert|Responsable des événements' },
    { id: 'vermeil',  name: 'Galeries Vermeil',    icon: '🛍️', fam: 'photo',     tenue: 'maillot',  aime: 'sensualite', min: 4, contacts: 'Béatrice Lemaire|Directrice de l\'image;Fabien Joly|Directeur de la communication;Marguerite Blin|Responsable des visuels' },
    { id: 'arcadia',  name: 'Casino Arcadia',      icon: '🎰', fam: 'spectacle', tenue: 'robe-ete',   aime: 'malice',     min: 4, contacts: 'Auguste Delavigne|Directeur;Charlotte Meyer|Responsable des spectacles;Rodolphe Vidal|Directeur de salle;Yvonne Carré|Maîtresse de cérémonie' },
    { id: 'lysandre', name: 'Fondation Lysandre',  icon: '🏺', fam: 'digital',   tenue: 'business', aime: 'candeur',    min: 5, contacts: 'Cléophée Marquet|Présidente;Étienne Rochefort|Mécène;Anaïs Villard|Chargée de mission' }
  ];
  // Chaque maison reçoit 3 contacts ou plus : des personnes précises, avec leurs propres goûts
  CLIENTS_DEF.forEach(c => { c.contacts = c.contacts.split(';').map((s, i) => { const [name, role] = s.split('|'); return { id: c.id + '_' + i, name, role, prenom: name.split(' ')[0] }; }); });
  const CLIENT_BY_NAME = {}; CLIENTS_DEF.forEach(c => { CLIENT_BY_NAME[c.name] = c; });
  const CLIENT_SEUILS = [0, 10, 30, 60, 90], CLIENT_NIVEAUX = ['Inconnu', 'Connaissance', 'Habitué', 'Partenaire', 'Légende'];
  const clientNiveau = fid => { let n = 0; CLIENT_SEUILS.forEach((x, i) => { if (fid >= x) n = i; }); return n; };
  /** Choisit n tags distincts de façon déterministe (les tags sont modifiables par l'admin : on dérive du hash de la clé). */
  function _tagsDe(cle, n, excl = []) {
    const ids = (S().tags || []).map(t => t.id).filter(x => !excl.includes(x)); const out = []; if (!ids.length) return out;
    for (let i = 0; out.length < Math.min(n, ids.length) && i < 200; i++) { const t = ids[hashStr(cle + '#' + i) % ids.length]; if (!out.includes(t)) out.push(t); }
    return out;
  }
  /** Les 3 tags préférés d'une maison. */
  const maisonTags = c => _tagsDe('maison:' + c.id, 3);
  /** Le tag aimé et le tag détesté d'un contact. */
  function contactTags(ct) { const aime = _tagsDe('aime:' + ct.id, 1)[0] || null; const deteste = _tagsDe('deteste:' + ct.id, 1, aime ? [aime] : [])[0] || null; return { aime, deteste }; }
  const CONTACT_BY_ID = {}; CLIENTS_DEF.forEach(c => c.contacts.forEach(ct => { ct.maison = c.id; CONTACT_BY_ID[ct.id] = ct; }));
  const _tagNom = id => ((S().tags || []).find(t => t.id === id) || {}).name || id;
  /** Contact d'une offre (aléatoire mais stable) : ses goûts deviennent le tag recherché et le tag tabou de l'offre. */
  function _contactOffre(o) {
    const c = CLIENT_BY_NAME[o.client]; if (!c) return;
    const cle = o.duoId || o.id; const ct = c.contacts[hashStr('contact:' + cle) % c.contacts.length]; const t = contactTags(ct);
    o.contact = ct.id; o.tagsVoulus = t.aime ? [t.aime] : undefined; o.tagTabou = t.deteste || undefined;
    if (!o.tagsVoulus) delete o.tagsVoulus; if (!o.tagTabou) delete o.tagTabou;
  }
  function contactDe(o) { const ct = o && o.contact && CONTACT_BY_ID[o.contact]; if (!ct) return null; const t = contactTags(ct); return { id: ct.id, name: ct.name, prenom: ct.prenom, role: ct.role, aime: t.aime, deteste: t.deteste }; }
  function _cst(id) { const a = ensure(); return a.clients[id] || (a.clients[id] = { fid: 0, boude: 0 }); }
  const clientGainPct = o => { if (!has('clients')) return 0; const c = o && CLIENT_BY_NAME[o.client]; const n = c ? clientNiveau(_cst(c.id).fid) : 0; return 0.03 * n + (o && o.vip ? 0.25 : 0); };
  function clientsInfo() {
    const a = ensure(); const tags = S().tags || [];
    return CLIENTS_DEF.map(c => { const st = _cst(c.id); const n = clientNiveau(st.fid); const tg = maisonTags(c);
      return { id: c.id, name: c.name, icon: c.icon, fam: c.fam, min: c.min, dispo: nvE(niveauAgence(a.renommee)) >= c.min, fid: st.fid, niveau: n, label: CLIENT_NIVEAUX[n], boude: st.boude > a.semaine ? st.boude : 0,
        prochain: n < 4 ? CLIENT_SEUILS[n + 1] : null, seuil: CLIENT_SEUILS[n], bonus: Math.round(clientGainPct({ client: c.name }) * 100),
        contacts: c.contacts.map(ct => { const t = contactTags(ct); return { id: ct.id, name: ct.name, role: ct.role, aime: t.aime ? _tagNom(t.aime) : null, deteste: t.deteste ? _tagNom(t.deteste) : null }; }),
        gouts: { tags: n >= 1 ? tg.map(_tagNom) : undefined, tenue: n >= 2 ? c.tenue : undefined, caractere: n >= 3 ? c.aime : undefined },
        vip: a.offres.some(o => o.vip && o.client === c.name) }; });
  }
  /** Évolution de la fidélité après une prestation ; retourne { delta, niveau, monte }. */
  function _fideliser(o, ligne, defM, tn, grav) {
    if (!has('clients')) return null;
    const c = CLIENT_BY_NAME[o.client]; if (!c) return null; const st = _cst(c.id); const avant = clientNiveau(st.fid);
    let d = { superbe: 8, reussi: 4, correct: 2, echec: -4 }[ligne.resultat] || 0;
    const kar = CC().of(defM); const tg = maisonTags(c); const ct = CONTACT_BY_ID[o.contact]; const ctg = ct ? contactTags(ct) : {};
    if (ligne.resultat !== 'echec') { if (tg.some(t => (defM.tags || []).includes(t))) d += 2; if (ctg.aime && (defM.tags || []).includes(ctg.aime)) d += 1; if (ctg.deteste && (defM.tags || []).includes(ctg.deteste)) d -= 2; if (tn && tn.id === c.tenue) d += 2; if (kar && kar.aimee === c.aime) d += 2; }
    if (grav === 'moyen') d -= 4; if (grav === 'majeur') { d -= 10; st.boude = ensure().semaine + 3; }
    st.fid = clamp(st.fid + d, 0, 100); const apres = clientNiveau(st.fid);
    return { delta: d, niveau: apres, monte: apres > avant, id: c.id };
  }
  function _clientPour(metier, r, niv, a, allowAny) {
    const dispo = CLIENTS_DEF.filter(c => c.min <= niv && !((a.clients && a.clients[c.id] || {}).boude > a.semaine));
    const pool = dispo.length ? dispo : CLIENTS_DEF.slice(0, 3);
    const w = pool.map(c => (c.fam === (metier && metier.famille) ? 3 : allowAny ? 1 : 0.4) * (1 + 0.4 * clientNiveau(((a.clients || {})[c.id] || {}).fid || 0)));
    let t = r() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < pool.length; i++) { t -= w[i]; if (t <= 0) return pool[i]; } return pool[pool.length - 1];
  }
  function metiersOuverts(renommee = ensure().renommee) {
    const niv = niveauAgence(renommee);
    return METIERS.filter(m => m.rep + 1 <= niv && !m.longTerme);
  }
  // Débuts possibles pour une activité de d heures, en dehors de la pause déjeuner
  function _debuts(d) {
    const H = CONFIG.heures, out = [];
    for (let h = H.debut; h + d <= H.fin; h++) { if (h < H.pauseDebut && h + d > H.pauseDebut) continue; if (h >= H.pauseDebut && h < H.pauseFin) continue; out.push(h); }
    return out;
  }
  // On répartit les activités sur la journée : on choisit les heures de début les moins chargées (agenda lisible)
  let _CAPL = 2;
  function _libre(offres, jour, duree, niv, pick) {
    const poss = _debuts(duree);
    const charge = h => { let m = 0; for (let t = h; t < h + duree; t++) m = Math.max(m, offres.filter(x => !x.long && x.jour === jour && x.debut <= t && t < x.debut + x.duree).length); return m; };
    const mn = Math.min(...poss.map(charge));
    if (mn >= _CAPL) return -1;                             // plafond d'activités simultanées : croît avec la taille de l'équipe
    return pick(poss.filter(h => charge(h) === mn));
  }
  /**
   * Offres de la semaine : activités posées dans l'agenda (jour, heure de début, durée en heures).
   * Plus l'agence monte de niveau, plus il y en a, et plus elles sont longues / variées.
   */
  function genererOffres(semaine) {
    const r = rngFrom(semaine * 7919 + 13); const a = S().player.agence || { renommee: 0 };
    const ouverts = metiersOuverts(a.renommee); const niv0 = niveauAgence(a.renommee); const niv = nvE(niv0); const offres = []; let k = 0;
    const durees = niv < 2 ? [1, 2, 2] : niv < 4 ? [1, 2, 2, 3] : [1, 2, 3, 3, 2];
    const pick = arr => arr[Math.floor(r() * arr.length)];
    let nbDuo = 0;
    const SL = emplacements(); _CAPL = Math.max(2, Math.ceil(SL / 2));                       // plages simultanées : la moitié des places (au moins 2)
    const perGirl = clamp(14 + 0.75 * niv0, 15, 25); const nbLongP = niv0 >= 3 ? clamp(Math.floor(niv0 / 3), 1, 5) : 0;   // heures offertes par mannequin : 15 → 25
    const Htot = SL * perGirl * CONFIG.surplusOffres; const Hday = Math.max(4, (Htot - nbLongP * 17.5) / CONFIG.jours);
    for (let jour = 0; jour < CONFIG.jours; jour++) {
      const dayH = () => offres.filter(x => !x.long && x.jour === jour && x.kind === 'metier').reduce((s, x) => s + x.duree, 0);
      if (has('duos') && nbDuo < 2 && r() < 0.3) {                                  // contrat à deux : deux places simultanées
        const m = pick(ouverts.filter(x => !x.repas)); const duree = pick([2, 3]); const poss = _debuts(duree); const debut = pick(poss); const prestige = clamp(2 + Math.floor(r() * (1 + niv / 3)), 2, 5);
        const cl = _clientPour(m, r, niv, a).name; const did = `d${semaine}_${nbDuo}`;
        [1, 2].forEach(role => { const o = { id: `o${semaine}_${k++}`, jour, debut, duree, kind: 'metier', metier: m.id, prestige, client: cl, duo: true, duoId: did, duoRole: role }; if (role === 1) _tagsOffre(o, r, pick); offres.push(o); });
        { const o1 = offres[offres.length - 2], o2 = offres[offres.length - 1]; if (o1.tagsVoulus) o2.tagsVoulus = o1.tagsVoulus.slice(); if (o1.tagTabou) o2.tagTabou = o1.tagTabou; }
        nbDuo++; }
      const nb = clamp(1 + niv + Math.floor(r() * 2), 2, 9);
      for (let guard = 0; dayH() < Hday && guard < 90; guard++) {
        const t = r(); const id = `o${semaine}_${k++}`;
        if (niv0 >= 2 && t < 0.12) {                                              // repas d'affaires (pause déjeuner)
          const debut = r() < 0.5 ? 12 : 13; const duree = debut === 12 ? 1 + (r() < 0.5 ? 1 : 0) : 1;
          offres.push({ id, jour, debut, duree, kind: 'metier', metier: 'repas', prestige: 1 + Math.floor(r() * Math.min(3, niv)), client: _clientPour(METIER_BY_ID.repas || { famille: 'digital' }, r, niv, a, true).name }); continue;
        }
        if (has('formation') && t < 0.22) { const duree = 2; const db = _libre(offres, jour, duree, niv, pick); if (db < 0) continue; offres.push({ id, jour, debut: db, duree, kind: 'formation', stat: STAT_IDS[Math.floor(r() * 6)], name: 'Formation', cout: Math.round((100 + Math.floor(r() * 5) * 100) * (1 - 0.10 * lvl('formation') - ((_saisonActive(semaine) || {}).formation ? 0.30 : 0)) / 10) * 10 }); continue; }
        const m = pick(ouverts); const duree = pick(durees); const prestige = clamp(1 + Math.floor(r() * (1 + niv / 2)), 1, 5);
        const db2 = _libre(offres, jour, duree, niv, pick); if (db2 < 0) continue;
        const o = { id, jour, debut: db2, duree, kind: 'metier', metier: m.id, prestige, client: _clientPour(m, r, niv, a).name };
        _tagsOffre(o, r, pick);
        offres.push(o);
      }
    }
    if (niv0 >= 3) {                                                                // activités sur plusieurs jours (7e colonne)
      const nbLong = nbLongP;
      for (let i = 0; i < nbLong; i++) {
        const m = pick(ouverts.filter(x => x.famille !== 'digital') .concat(ouverts)); const jours = 2 + Math.floor(r() * (niv0 >= 9 ? 3 : 2));
        const lo = { id: `o${semaine}_${k++}`, jour: Math.floor(r() * (CONFIG.jours - jours + 1)), debut: 10, duree: jours * 4, jours, long: true, kind: 'metier', metier: m.id,
          prestige: clamp(2 + Math.floor(r() * (1 + niv / 3)), 2, 5), client: _clientPour(m, r, niv, a).name };
        _tagsOffre(lo, r, pick); offres.push(lo);
      }
    }
    // Contrats de plusieurs semaines (niveau 10) : une mannequin engagée 3 jours par semaine pendant 2 à 4 semaines, mieux payée
    if (has('contrats')) {
      const C = CONFIG.contrats; const nbC = niv0 >= 13 ? 2 : 1;
      for (let i = 0; i < nbC; i++) {
        const m = pick(ouverts.filter(x => x.famille !== 'digital' && !x.repas).concat(ouverts.filter(x => !x.repas))); const sem = C.semMin + Math.floor(r() * (C.semMax - C.semMin + 1));
        const co = { id: `o${semaine}_c${i}`, jour: 0, debut: 10, duree: C.jours * 4, jours: C.jours, long: true, contrat: true, semaines: sem, kind: 'metier', metier: m.id,
          prestige: clamp(3 + Math.floor(r() * (1 + niv / 4)), 3, 5), client: _clientPour(m, r, niv, a).name };
        _tagsOffre(co, r, pick); offres.push(co);
      }
    }
    // Une formation au moins par semaine une fois débloquée (indispensable pour le tutoriel)
    if (has('formation') && !offres.some(o => o.kind === 'formation')) {
      const o = offres.find(x => x.kind === 'metier' && !x.long && !x.duo && x.metier !== 'repas' && x.duree === 2) || offres.find(x => x.kind === 'metier' && !x.long && !x.duo && x.metier !== 'repas');
      if (o) { const du = o.duree; Object.keys(o).forEach(kk => { if (!['id', 'jour', 'debut', 'duree'].includes(kk)) delete o[kk]; });
        Object.assign(o, { kind: 'formation', stat: STAT_IDS[Math.floor(r() * 6)], name: 'Formation', cout: Math.round(((100 + Math.floor(r() * 5) * 100) * (1 - 0.10 * lvl('formation'))) / 10) * 10 }); } }
    // Temps fort : jusqu'à 2 offres concernées passent « événementielles » (prestige +1, gain majoré à l'estimation via la saison)
    { const ev = _saisonActive(semaine); if (ev) { let n = 0; offres.filter(o => o.kind === 'metier' && !o.long && ev.aff(METIER_BY_ID[o.metier] || {})).slice(0, 6).forEach(o => { if (n < 2) { o.evt = ev.id; o.prestige = clamp((o.prestige || 1) + 1, 1, 5); n++; } });
        if (ev.prestige) offres.forEach(o => { if (o.kind === 'metier' && !o.evt && ev.aff(METIER_BY_ID[o.metier] || {})) o.prestige = clamp((o.prestige || 1) + ev.prestige, 1, 5); }); } }
    // Offres VIP : un client Partenaire (niveau 3) ou Légende (4) propose une prestation exclusive mieux payée
    const ac = S().player.agence && S().player.agence.clients || {};
    CLIENTS_DEF.filter(c => has('locaux2') && clientNiveau((ac[c.id] || {}).fid || 0) >= 3 && c.min <= niv && !((ac[c.id] || {}).boude > a.semaine)).forEach(c => {
      const ms = ouverts.filter(x => x.famille === c.fam); const m = ms.length ? pick(ms) : pick(ouverts); const jour = Math.floor(r() * CONFIG.jours); const duree = pick([2, 3]);
      const db = _libre(offres, jour, duree, niv, pick); if (db < 0) return;
      const o = { id: `o${semaine}_v${c.id}`, jour, debut: db, duree, kind: 'metier', metier: m.id, prestige: clamp(2 + Math.floor(r() * (1 + niv / 3)), 2, 5), client: c.name, vip: true };
      _tagsOffre(o, r, pick); offres.push(o); });
    // Passe finale : contact de la maison (ses goûts fixent tag recherché et tag tabou) et stat minimale exigée
    offres.forEach(o => {
      if (o.kind !== 'metier') return;
      _contactOffre(o);
      const m = METIER_BY_ID[o.metier]; const p = o.prestige || 1;
      if (m && !m.repas && (p >= 2 || hashStr('req:' + o.id) % 10 < 3)) o.reqStat = { stat: m.stats[0], min: Math.round(difficulte(p) * CONFIG.reqStatMult) };
    });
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
  /** Malus lié à l'humeur : { gain, scandale, nom } (1 / 1 / null si tout va bien). */
  function moralMalus(h) { for (const t of CONFIG.moral) { if (t.strict ? h < t.jusqua : h <= t.jusqua) return t; } return { gain: 1, scandale: 1, nom: null }; }
  function estimer(ctx) {
    const { st, mq, metier, prestige = 1, passifs: ps = {}, affinite = 0, affBonus = null, sublGain = 0, bonusEquip = 0, bonusMini = 0, tagPct = 0, tenueGain = 0, clientGain = 0, saisonGain = 0, saisonScand = 1 } = ctx;
    const w = n => ps[n] || 0;
    const fEnergie = mq.energie < CONFIG.seuilFatigue ? 0.75 : 1;
    const fHumeur = 0.8 + 0.3 * (mq.humeur / 100);
    const bAff = affBonus != null ? Math.min(0.2, affBonus) : Math.min(0.2, affinite * 0.02);
    let s = scoreBrut(st, metier) / difficulte(prestige) * fEnergie * fHumeur * (1 + Math.min(0.4, bonusEquip) + bAff);
    s += bonusMini; s = Math.min(s, 2.2);
    const resultat = s < 0.6 ? 'echec' : s < 1 ? 'correct' : s < 1.4 ? 'reussi' : 'superbe';
    let base = metier.gain;
    if (metier.risque !== 'faible') base *= 1 + Math.min(0.3, (st.audace || 0) / 2000);
    let gain = base * (0.6 + s * 0.4) * (1 + prestige * 0.1);
    if (prestige >= 4) gain *= 1 + 0.10 * w('prestige');
    if (metier.risque === 'eleve') gain *= 1 + 0.10 * w('frisson');
    gain *= 1 + 0.08 * w('coup');
    gain *= (1 + tagPct) * (1 + tenueGain) * (1 + clientGain) * (1 + saisonGain) * (1 + sublGain);
    if (metier.famille === 'photo') gain *= 1 + 0.05 * lvl('studio');
    gain *= CONFIG.lassitudeMalus[mq.lassitude || 0] || 1;
    if (mq.energie < CONFIG.seuilFatigue) gain *= 0.75;
    const mm = moralMalus(mq.humeur); gain *= mm.gain;
    if (resultat === 'echec') gain = metier.gain * 0.2;
    if (resultat === 'superbe') gain *= 1.25;
    gain *= CONFIG.gainMult;
    let pS = RISQUES[metier.risque] * (1 + (st.audace || 0) / CONFIG.scandale.audaceDiv) * (1 - (st.malice || 0) / CONFIG.scandale.maliceDiv);
    pS *= (1 - 0.20 * w('imagesage')) * (1 + 0.15 * w('coup')) * (1 - [0, 0.10, 0.20, 0.30][lvl('juridique')]);
    if (mq.energie < CONFIG.seuilFatigue) pS *= CONFIG.scandale.fatigueMult;
    pS *= mm.scandale;
    pS = clamp(pS * saisonScand, 0, CONFIG.scandale.max);
    return { score: s, resultat, gain: Math.round(gain), scandale: pS, moral: mm.nom ? mm : null };
  }

  // ─── PLANNING ──────────────────────────────────────────────────────────────
  /** planning[offreId] = instanceId. Une mannequin ne peut faire qu'une activité à la fois (plages horaires disjointes). */
  const _offre = id => ensure().offres.find(x => x.id === id);
  /** Heures de travail d'une mannequin un jour donné (activités de métier, repas d'affaires compris ; formations exclues). */
  const _heuresJour = (instanceId, jour, sauf) => {
    const a = ensure(); let h = 0;
    Object.entries(a.planning).forEach(([oid, mid]) => { if (mid !== instanceId || oid === sauf) return; const x = _offre(oid);
      if (!x || x.kind !== 'metier') return;
      if (x.long) { if (jour >= x.jour && jour < x.jour + x.jours) h += CONFIG.heuresJourLong; }   // une activité longue = journée pleine de 7 h
      else if (x.jour === jour) h += x.duree; });
    return h;
  };
  /** Heures de travail sur la semaine (un contrat de plusieurs jours compte sa durée totale). */
  const _heuresSemaine = (instanceId, sauf) => {
    const a = ensure(); let h = 0;
    Object.entries(a.planning).forEach(([oid, mid]) => { if (mid !== instanceId || oid === sauf) return; const x = _offre(oid); if (x && x.kind === 'metier') h += x.long ? x.jours * CONFIG.heuresJourLong : x.duree; });
    return h;
  };
  /** Retourne null si l'envoi est possible, sinon un code d'erreur. */
  function peutAssigner(instanceId, o) {
    const a = ensure(); if (!o) return 'offre';
    if (o.volee) return 'volee';
    if (!a.actifs.includes(instanceId)) return 'inactive';
    if (a.mannequins[instanceId].indispoJusqua > a.semaine) return 'indisponible';
    if (a.planning[o.id] && a.planning[o.id] !== instanceId) return 'prise';
    if (o.lock) return 'contrat';
    if (o.contrat) { if ((a.contrats || []).some(c => c.mannequin === instanceId)) return 'deja_contrat';
      const cap = Math.max(1, Math.floor(emplacements() / CONFIG.contrats.placesParContrat)); const nv = Object.keys(a.planning).filter(k => k !== o.id && (_offre(k) || {}).contrat && !(_offre(k) || {}).lock).length;
      if ((a.contrats || []).length + nv >= cap) return 'limite_contrats'; }
    const clash = Object.entries(a.planning).find(([oid, mid]) => mid === instanceId && oid !== o.id && _chevauche(_offre(oid), o));
    if (clash) return 'creneau';
    if (o.kind === 'metier') {
      const st = stats(instanceId);
      if (o.reqStat && st[o.reqStat.stat] < o.reqStat.min) return 'stat';
      if (!o.long && _heuresJour(instanceId, o.jour, o.id) + o.duree > CONFIG.maxHeuresJour) return 'limite_jour';
      if (_heuresSemaine(instanceId, o.id) + (o.long ? o.jours * CONFIG.heuresJourLong : o.duree) > CONFIG.maxHeuresSemaine) return 'limite_semaine';
    }
    return null;
  }
  function assigner(instanceId, offreId) {
    const o = _offre(offreId); const err = peutAssigner(instanceId, o); if (err) return { error: err };
    const a = ensure(); a.planning[offreId] = instanceId;
    return { ok: true };
  }
  function retirer(offreId) {
    const a = ensure(); const id = a.planning[offreId]; const o = _offre(offreId); if (o && o.lock) return; delete a.planning[offreId];
    if (id && o) { const reste = Object.entries(a.planning).some(([oid, m]) => m === id && (_offre(oid) || {}).jour === o.jour);
      /* les tenues choisies (par jour ou pour la semaine) sont conservées */ }
  }
  function viderPlanning() { const a = ensure(); const keep = {}; (a.offres || []).forEach(o => { if (o.lock && a.planning[o.id]) keep[o.id] = a.planning[o.id]; }); a.planning = keep; }

  // ─── XP DE L'AGENCE ─────────────────────────────────────────────────────────
  /** XP nécessaire pour passer au niveau n (courbe propre à l'agence, indépendante du combat). */
  const xpNiveau = n => Math.round(CONFIG.xp.base * Math.pow(Math.max(2, n), CONFIG.xp.exposant));
  /** XP d'agence accumulée vers le prochain niveau (stockée dans la fiche de gestion de la mannequin). */
  function xpActuel(instanceId) { const mq = ensure().mannequins[instanceId]; return mq ? Math.round(mq.xpa || 0) : 0; }
  /** Ajoute de l'XP ; chaque niveau franchi passe par le moteur du jeu (évolutions, stats) : on lui donne exactement ce qu'il faut pour un niveau. */
  function gagnerXp(instanceId, xp) {
    const a = ensure(); const mq = a.mannequins[instanceId]; const ci = CWGameState.getPlayerChar(instanceId); if (!mq || !ci) return;
    const cap = CC().RARETES[(_def(ci) || {}).rarity || 'common'].cap;
    if (mq.xpa == null) mq.xpa = ci.xp || 0;
    if ((ci.level || 1) >= cap) { mq.xpa = 0; return; }
    mq.xpa += xp;
    while ((ci.level || 1) < cap && mq.xpa >= xpNiveau((ci.level || 1) + 1)) {
      mq.xpa -= xpNiveau((ci.level || 1) + 1); const avant = ci.level || 1;
      let need = 0; try { need = CWGameDatabase.xpForLevel(avant + 1, CWGameState.get().config.level); } catch (_) {}
      if (need > 0 && Number.isFinite(need)) { ci.xp = Math.min(ci.xp || 0, need - 1); CWGameState.addXpToCharacter(instanceId, need - ci.xp); }
      if ((ci.level || 1) === avant) { ci.level = avant + 1; }
      ci.xp = 0;
      if (ci.level > cap) ci.level = cap;
    }
    if ((ci.level || 1) >= cap) mq.xpa = 0;
  }
  /** Rang (à partir de 0) de cette activité parmi les mêmes métiers confiés à la même mannequin dans la semaine. */
  function repetitionMetier(instanceId, o) {
    const a = ensure(); const t0 = _plage(o)[0]; let n = 0;
    Object.keys(a.planning).forEach(oid => {
      if (a.planning[oid] !== instanceId || oid === o.id) return;
      const x = _offre(oid); if (!x || x.kind !== 'metier' || x.metier !== o.metier) return;
      const t1 = _plage(x)[0]; if (t1 < t0 || (t1 === t0 && oid < o.id)) n++;
    });
    return n;
  }
  /** Lassitude du métier : dès la 4e fois dans la semaine, −10 % de gain par répétition. */
  /** Burn-out : effets cumulés de la répétition d'un même métier (n = nombre de fois déjà fait cette semaine). */
  const burnout = n => { const L = CONFIG.lassMetier, r = Math.max(0, n - (L.seuil - 1));
    return { rep: r, gain: Math.max(L.min, 1 - L.pas * r), energie: 1 + Math.min(L.energieMax, L.energiePas * r), humeur: -L.humeurPas * r, scandale: 1 + Math.min(L.scandalMax, L.scandalPas * r) }; };
  const facteurRepetition = n => Math.max(CONFIG.lassMetier.min, 1 - CONFIG.lassMetier.pas * Math.max(0, n - (CONFIG.lassMetier.seuil - 1)));

  /** Estimation d'une mannequin sur une offre (durée comprise). Aucun tirage. */
  function estimerOffre(instanceId, o) {
    const a = ensure(); const mq = a.mannequins[instanceId];
    if (o.kind === 'formation') return { formation: true, cout: o.cout, energie: 6, energieApres: Math.round(mq.energie - 6), gain: -o.cout, scandale: 0, resultat: 'correct', score: 1, st: stats(instanceId) };
    const inst = CWGameState.getPlayerChar(instanceId); const def = _def(inst);
    const t = tenuePortee(instanceId, o); const st = stats(instanceId, { tenue: t && t.eff });
    const m = METIER_BY_ID[o.metier]; const ps = passifs(instanceId); const tg = tagGain(def, o);
    const tenueGain = t && _vise(t.eff, o) ? (t.eff.gainPct || 0) / 100 : 0;
    const e = estimer({ st, mq, metier: m, prestige: o.prestige || 1, passifs: ps, affBonus: affection(instanceId).bonus, sublGain: (subl(instanceId) >= 9 ? CONFIG.sublimation.gain : 0) + (tenuePerm(instanceId) ? tenuePerm(instanceId).gain / 100 : 0), tagPct: tg.pct, tenueGain, clientGain: clientGainPct(o), saisonGain: saisonGainPct(m, a.semaine) + mondeGainPct(m, a.semaine) + rivGainPct(m, a.semaine), saisonScand: saisonScandMult(m, a.semaine) * mondeScandMult(m, a.semaine) });
    const f = _facteurGain(o); const cout = _coutEnergie(o, m) * (1 - 0.10 * (ps.distance || 0));
    const dfx = o.duo ? _duoFx(o, instanceId) : null;
    const sc = clamp((1 - Math.pow(1 - e.scandale, Math.sqrt(f * 2))) * (dfx ? dfx.scand : 1), 0, 0.6);
    const rk = repetitionMetier(instanceId, o); const fRep = facteurRepetition(rk); const bo = burnout(rk);
    const tot = Math.round(e.gain * f * (dfx ? dfx.gain : 1) * fRep * (o.contrat ? CONFIG.contrats.bonus : 1)); const part = (p, mult) => Math.round(tot * p / (1 + mult));
    const nm = id => _tagNom(id); const bonus = []; const M = tg.match || {};
    const tagP = (k, lbl, sg, ids) => { if (!ids.length) return; const p = sg * CONFIG[k === 'maison' ? 'tagMaison' : 'tagPct']; bonus.push({ id: k, label: lbl, tags: ids.map(nm), pct: p, gain: part(p, tg.pct) }); };
    tagP('honneur', 'Tag à l\'honneur', 1, M.honneur || []); tagP('recherche', 'Tag aimé du contact', 1, M.recherche || []); tagP('maison', 'Tag de la maison', 1, M.maison || []); tagP('tabou', 'Tag détesté', -1, M.tabou || []);
    if (tenueGain) bonus.push({ id: 'tenue', label: `Tenue ${t.def.name}`, pct: tenueGain, gain: part(tenueGain, tenueGain) });
    if (clientGainPct(o)) bonus.push({ id: 'fidele', label: 'Client fidèle', pct: clientGainPct(o), gain: part(clientGainPct(o), clientGainPct(o)) });
    { const sg = saisonGainPct(m, a.semaine), mg = mondeGainPct(m, a.semaine), rg = rivGainPct(m, a.semaine); if (sg) bonus.push({ id: 'saison', label: (_saisonActive(a.semaine) || {}).name || 'Temps fort', pct: sg, gain: part(sg, sg + mg + rg) }); if (mg) bonus.push({ id: 'monde', label: (mondeActif(a.semaine) || {}).name || 'Actualité', pct: mg, gain: part(mg, sg + mg + rg) }); if (rg) bonus.push({ id: 'rivale', label: 'Guerre des prix', pct: rg, gain: part(rg, sg + mg + rg) }); }
    if (fRep < 1) bonus.push({ id: 'lassitude', label: `Burn-out (${rk + 1}e fois ce métier)`, pct: fRep - 1, gain: tot - Math.round(tot / fRep) });
    const coutB = cout * bo.energie; const scB = clamp(sc * bo.scandale, 0, 0.6);
    return { moral: e.moral, duo: dfx, bonus, repet: rk, repMalus: 1 - fRep, burn: bo, gain: tot, scandale: scB, resultat: e.resultat, score: e.score, energie: Math.round(coutB), energieApres: Math.round(mq.energie - coutB), st, metier: m,
      tenue: t ? t.def : null, tenueGain, tagPct: tg.pct, tagDetail: tg.detail, clientPct: clientGainPct(o), saisonPct: saisonGainPct(m, a.semaine), saison: _saisonActive(a.semaine) };
  }

  /** Chaque semaine, les contrats en cours reprennent automatiquement : un bloc verrouillé (lundi → mercredi) est ajouté au planning de la mannequin engagée. */
  function _injecterContrats(a) {
    a.contrats = a.contrats || []; const C = CONFIG.contrats;
    a.contrats.forEach(c => {
      if (!a.actifs.includes(c.mannequin)) return;
      const o = { id: `kc${c.id}_${a.semaine}`, jour: 0, debut: 10, duree: C.jours * 4, jours: C.jours, long: true, contrat: true, lock: true, cid: c.id, semaines: c.total, semaineN: c.total - c.restantes + 1, kind: 'metier', metier: c.metier, prestige: c.prestige, client: c.client };
      a.offres.push(o); a.planning[o.id] = c.mannequin;
    });
  }
  function contratDe(instanceId) { const a = ensure(); return (a.contrats || []).find(c => c.mannequin === instanceId) || null; }
  /** Planification automatique simple : meilleur gain estimé, en respectant toutes les règles. */
  function autoPlanifier() {
    const a = ensure(); viderPlanning(); const cand = [];
    a.actifs.forEach(id => a.offres.forEach(o => {
      if (o.kind !== 'metier' || o.contrat) return;
      const e = estimerOffre(id, o); cand.push({ id, o, v: e.gain * (1 - e.scandale * 3) / (o.long ? o.jours * 3 : o.duree) });
    }));
    cand.sort((x, y) => y.v - x.v);
    cand.forEach(c => { if (!a.planning[c.o.id]) assigner(c.id, c.o.id); });
    return Object.keys(a.planning).length;
  }


  // ─── SCANDALES À CHOIX ─────────────────────────────────────────────────────
  // Coefficients d'un choix : or (×90×gravité×niveau), rep (×gravité), en (énergie ×6×gravité), hu (humeur ×5×gravité), st {stat, sens} (±5×gravité, 2 semaines), ind (semaines d'indisponibilité)
  const SCEN = [
    { id: 'fuite', fam: ['photo', 'digital'], titre: 'Photos qui fuitent', texte: n => `Des clichés de ${n} circulent sur les réseaux avant leur publication officielle. La presse people s'empare de l'affaire.`,
      choix: [ { l: 'Racheter les droits et faire retirer', h: 'Discret mais coûteux', or: -2, hu: 0.6 },
               { l: 'Laisser buzzer', h: 'Mauvais pour son moral, bon pour la notoriété', rep: 1.5, hu: -1.2, st: ['candeur', -1] },
               { l: 'Porter plainte', h: 'Long et fatigant, mais ça rassure', or: -0.8, en: -1, rep: 0.6 } ] },
    { id: 'client', fam: ['photo', 'video', 'spectacle', 'digital'], titre: 'Client mécontent', texte: n => `Le client reproche à ${n} un comportement « peu professionnel » et menace de ternir la réputation de l'agence.`,
      choix: [ { l: 'Présenter des excuses publiques', h: 'Elle encaisse, l\'agence garde la face', hu: -0.8, rep: 0.4 },
               { l: 'Offrir un geste commercial', h: 'Ça coûte, mais ça calme tout le monde', or: -1.5 },
               { l: 'Défendre sa mannequin', h: 'Fierté de l\'équipe, mais bras de fer', hu: 1, rep: -0.8, or: -0.5 } ] },
    { id: 'rumeur', fam: ['video', 'photo'], titre: 'Rumeur sur le plateau', texte: n => `Une rumeur de liaison avec un membre de l'équipe de tournage poursuit ${n}. Tout le monde en parle.`,
      choix: [ { l: 'Démentir fermement', h: 'Ça la fatigue de se justifier', en: -1, rep: 0.5 },
               { l: 'Entretenir le mystère', h: 'Le mystère fait vendre', rep: 1.2, hu: -0.5, st: ['malice', 1] },
               { l: 'La mettre au repos', h: 'Elle disparaît un moment des radars', ind: 1, hu: 1.2 } ] },
    { id: 'soiree', fam: ['spectacle'], titre: 'Soirée qui dérape', texte: n => `Après le show, ${n} est photographiée dans un état un peu trop festif. Les vidéos tournent déjà.`,
      choix: [ { l: 'La rattraper et la ramener', h: 'Nuit blanche pour toi, elle est soulagée', en: -1, hu: 1 },
               { l: 'Assumer l\'image fêtarde', h: 'Les fans adorent', rep: 1.4, st: ['audace', 1], en: -0.6 },
               { l: 'Étouffer avec un chèque', h: 'La facture est salée', or: -2.2, hu: 0.4 } ] },
    { id: 'polemique', fam: ['digital', 'spectacle'], titre: 'Propos polémiques', texte: n => `En direct, ${n} lâche une phrase qui fait polémique. Les réseaux s'enflamment en quelques minutes.`,
      choix: [ { l: 'Publier un communiqué d\'excuses', h: 'Sobre et efficace', hu: -0.5, rep: 0.3 },
               { l: 'Surfer sur la polémique', h: 'Audace récompensée, ou pas', rep: 1.6, hu: -1, st: ['malice', -1] },
               { l: 'Couper les réseaux une semaine', h: 'Elle souffle, mais disparaît des écrans', ind: 1, or: -0.6, hu: 1 } ] },
    { id: 'rival', fam: ['photo', 'video', 'spectacle', 'digital'], titre: 'Sabotage d\'une agence rivale', texte: n => `Une agence concurrente fait circuler une histoire gênante sur ${n} pour la discréditer.`,
      choix: [ { l: 'Contre-attaquer dans la presse', h: 'Ça fait du bruit, dans les deux sens', rep: 1, or: -1 },
               { l: 'Ignorer', h: 'Elle le vit mal', hu: -1.2, rep: -0.5 },
               { l: 'Payer un enquêteur', h: 'Coûteux, mais tu apprends tout', or: -1.6, st: ['malice', 1], hu: 0.5 } ] },
    { id: 'fan', fam: ['photo', 'spectacle', 'digital'], titre: 'Fan envahissant', texte: n => `Un admirateur obsessionnel suit ${n} après son travail et publie tous ses déplacements.`,
      choix: [ { l: 'Engager un garde du corps', h: 'Elle se sent protégée', or: -1.3, hu: 0.7 },
               { l: 'Lui répondre en direct', h: 'Le public adore, elle un peu moins', rep: 0.9, hu: -0.8, en: -0.5 },
               { l: 'Faire bloquer le compte et porter plainte', h: 'Long, mais ça calme tout', or: -0.5, en: -0.8, hu: 0.4 } ] },
    { id: 'clause', fam: ['video', 'photo', 'digital'], titre: 'Clause litigieuse', texte: n => `Le contrat de ${n} contenait une clause que personne n'avait lue. Le producteur menace de la faire jouer.`,
      choix: [ { l: 'Renégocier avec un avocat', h: 'Cher, mais propre', or: -1.2, rep: 0.3 },
               { l: 'Tout assumer', h: 'Elle se plie aux exigences', en: -1.4, or: 0.6, hu: -0.6 },
               { l: 'Annuler la suite du contrat', h: 'Tu perds la face, elle respire', rep: -0.9, hu: 1.2 } ] },
    { id: 'accident', fam: ['spectacle', 'video'], titre: 'Petit accident de plateau', texte: n => `${n} chute pendant une prise. Rien de grave, mais elle boite.`,
      choix: [ { l: 'La faire soigner et la mettre au repos', h: 'Elle sera absente quelque temps', ind: 1, hu: 0.9 },
               { l: 'Finir la journée quand même', h: 'Elle serre les dents', en: -1.6, rep: 0.5, hu: -0.5 },
               { l: 'Faire jouer l\'assurance', h: 'Paperasse et frais', or: -1.1, en: 0.5 } ] },
    { id: 'chantage', fam: ['photo', 'digital', 'video'], titre: 'Tentative de chantage', texte: n => `Un inconnu menace de publier des images privées de ${n} si l'agence ne paie pas.`,
      choix: [ { l: 'Payer pour avoir la paix', h: 'Cher, et rien ne garantit la suite', or: -2.4, hu: 0.5 },
               { l: 'Refuser et laisser faire', h: 'Dur à vivre, mais tu ne cèdes pas', rep: -1, hu: -1.2 },
               { l: 'Mener ta propre contre-enquête', h: 'Fatigant, mais tu en sors plus rusée', or: -1, en: -0.8, st: ['malice', 1] } ] },
    { id: 'ex', fam: ['photo', 'video', 'spectacle', 'digital'], titre: 'Un ex bavard', texte: n => `L'ex de ${n} raconte tout dans un podcast. Les détails circulent déjà.`,
      choix: [ { l: 'Démentir point par point', h: 'Ça la fatigue, ça rassure le public', en: -0.9, rep: 0.4 },
               { l: 'Laisser dire', h: 'Le mystère entretient le feu', rep: 1.1, hu: -0.9 },
               { l: 'Négocier son silence', h: 'Il a un prix', or: -1.7, hu: 0.5 } ] },
    { id: 'critique', fam: ['video', 'spectacle'], titre: 'Critique assassine', texte: n => `Un influent critique éreinte la prestation de ${n} dans sa chronique.`,
      choix: [ { l: 'Répondre sur le même ton', h: 'Ça fait réagir, elle se défoule', rep: 1, hu: -0.6 },
               { l: 'Lancer une tournée de promo', h: 'Épuisant, mais payant', en: -1.1, rep: 1.3 },
               { l: 'Ignorer', h: 'Elle encaisse en silence', hu: -0.6, rep: -0.3 } ] },
    { id: 'sponsor', fam: ['photo', 'digital', 'video'], titre: 'Sponsor frileux', texte: n => `Un sponsor hésite à continuer avec ${n} après la dernière polémique.`,
      choix: [ { l: 'Rembourser une partie', h: 'Tu gardes le partenaire', or: -1.4, rep: 0.3 },
               { l: 'Contre-proposer une exclusivité', h: 'Elle devra se donner à fond', en: -0.8, rep: 0.6, or: 0.5 },
               { l: 'Changer d\'image', h: 'Elle se réinvente, avec un petit creux', st: ['charme', -1], rep: 0.9, hu: 0.5 } ] },
    { id: 'retard', fam: ['photo', 'video', 'spectacle', 'digital'], titre: 'Retards et caprices', texte: n => `${n} arrive en retard pour la troisième fois et fait attendre toute l'équipe.`,
      choix: [ { l: 'Lui faire des excuses publiques', h: 'Elle s\'en veut', rep: -0.3, hu: -0.4 },
               { l: 'La sanctionner', h: 'Tu montres qui commande, elle boude', rep: 0.6, hu: -1 },
               { l: 'La mettre au repos forcé', h: 'Elle disparaît une semaine, ravie', ind: 1, hu: 1.2 } ] },
    { id: 'offre', fam: ['spectacle', 'digital', 'photo'], titre: 'Offre d\'une rivale', texte: n => `Une agence concurrente tente de débaucher ${n} avec un pont d'or.`,
      choix: [ { l: 'Refuser fermement', h: 'Elle apprécie ta loyauté', hu: 0.6, rep: 0.5 },
               { l: 'Lui verser une prime de fidélité', h: 'Ça coûte, ça paie', or: -1.5, hu: 1.2 },
               { l: 'La laisser réfléchir une semaine', h: 'Un risque calculé', ind: 1, hu: 0.9, rep: -0.4 } ] },
    { id: 'viral', fam: ['digital', 'photo', 'spectacle'], titre: 'Moment viral', texte: n => `Une séquence de ${n} fait le tour des réseaux, pas forcément pour les bonnes raisons.`,
      choix: [ { l: 'Surfer sur la vague', h: 'La notoriété explose, elle s\'épuise', rep: 1.5, en: -1, or: 1.2 },
               { l: 'Monétiser tout de suite', h: 'Les sponsors se pressent', or: 2.2, hu: -0.5 },
               { l: 'Protéger son image', h: 'Moins de buzz, plus de sérénité', hu: 0.9, rep: 0.3 } ] },
    { id: 'remarque', fam: ['photo', 'video', 'spectacle', 'digital'], titre: 'Remarque déplacée', texte: n => `Un client se permet une remarque déplacée devant ${n} et toute l'équipe.`,
      choix: [ { l: 'Le recadrer devant tout le monde', h: 'Tu gagnes le respect, pas le client', rep: 0.6, or: -0.6, hu: 0.5 },
               { l: 'Laisser passer', h: 'Elle encaisse, le client paie', hu: -1, or: 0.6 },
               { l: 'Quitter le plateau', h: 'Il y a un prix, elle en est fière', or: -1.2, hu: 1, rep: 0.6 } ] },
    { id: 'surmenage', fam: ['photo', 'video', 'spectacle', 'digital'], titre: 'Journée de trop', texte: n => `${n} craque nerveusement après des semaines de travail intense.`,
      choix: [ { l: 'La mettre au repos', h: 'Elle revient plus tard, en forme', ind: 1, hu: 1.1, en: 1 },
               { l: 'Lui demander de tenir', h: 'Elle le fait pour toi', en: -2, rep: 0.4, hu: -0.8 },
               { l: 'Lui offrir une prime et un week-end', h: 'Moral au beau fixe, caisse en baisse', or: -1.2, hu: 1.3 } ] }
  ];
  const REACT = {
    charme: { note: 'Son charme arrondit les angles : les frais baissent de 20 %.', f: (k, v) => k === 'or' && v < 0 ? v * 0.8 : v },
    sensualite: { note: 'Elle assume son image : réputation +20 %, mais le regard des autres la touche (humeur −20 %).', f: (k, v) => k === 'rep' && v > 0 ? v * 1.2 : k === 'humeur' && v < 0 ? v * 1.2 : v },
    candeur: { note: 'Très sensible : l\'humeur et l\'énergie encaissent 50 % de plus, mais le public est clément (réputation négative ÷2).', f: (k, v) => (k === 'humeur' || k === 'energie') && v < 0 ? v * 1.5 : k === 'rep' && v < 0 ? v / 2 : v },
    audace: { note: 'Elle adore faire le buzz : réputation +30 %, humeur encaissée −30 %.', f: (k, v) => k === 'rep' && v > 0 ? v * 1.3 : k === 'humeur' && v < 0 ? v * 0.7 : v },
    malice: { note: 'Elle retourne la situation : réputation +50 %, pertes de stat réduites de moitié.', f: (k, v) => k === 'rep' && v > 0 ? v * 1.5 : v },
    endurance: { note: 'Solide : les pertes d\'énergie et d\'humeur sont réduites de moitié.', f: (k, v) => (k === 'humeur' || k === 'energie') && v < 0 ? v * 0.5 : v }
  };
  let _usedScen = [];
  function _scenario(metier, grav, id, rng) {
    const k = { mineur: 1, moyen: 2, majeur: 3 }[grav]; const niv = niveauAgence(ensure().renommee);
    let pool = SCEN.filter(x => x.fam.includes(metier.famille)); const frais = pool.filter(x => !_usedScen.includes(x.id)); if (frais.length) pool = frais;
    const sc = pool[Math.floor(rng() * pool.length)] || SCEN[1]; _usedScen.push(sc.id);
    const inst = CWGameState.getPlayerChar(id); const def = inst ? _def(inst) : null; const kar = def ? CC().of(def) : null; const rc = kar && REACT[kar.aimee];
    const nm = inst ? (inst.nickname || (CWGameState.getCharDef(inst.charId) || {}).name || 'la mannequin') : 'la mannequin';
    const choix = sc.choix.map(c => {
      const eff = {};
      if (c.or) eff.or = Math.round(c.or * 90 * k * (1 + 0.2 * niv) / 10) * 10;
      if (c.rep) eff.rep = Math.round(c.rep * k);
      if (c.en) eff.energie = Math.round(c.en * 6 * k);
      if (c.hu) eff.humeur = Math.round(c.hu * 5 * k);
      if (c.st) eff.stat = { stat: c.st[0], val: c.st[1] * 5 * k, semaines: 2 };
      if (c.ind) eff.indispo = c.ind + (grav === 'majeur' ? 1 : 0);
      if (rc) { ['or', 'rep', 'energie', 'humeur'].forEach(key => { if (eff[key]) eff[key] = Math.round(rc.f(key, eff[key])); });
        if (kar.aimee === 'malice' && eff.stat && eff.stat.val < 0) eff.stat.val = Math.round(eff.stat.val / 2); }
      return { label: c.l, hint: c.h, eff };
    });
    if (lvl('juridique') >= 2) { const e = { or: -Math.round(0.4 * 90 * k * (1 + 0.2 * niv) / 10) * 10, humeur: Math.round(0.3 * 5 * k) }; choix.push({ label: 'Confier l\'affaire au service juridique', hint: 'Discret et efficace, grâce à tes locaux', eff: e }); }
    if (lvl('juridique') >= 3) choix.forEach(c => { if (c.eff.or && c.eff.or < 0) c.eff.or = Math.round(c.eff.or * 0.75 / 10) * 10; });
    return { id: sc.id, titre: sc.titre, texte: sc.texte(nm) + (grav === 'majeur' ? ' C\'est du très lourd.' : grav === 'moyen' ? ' L\'affaire prend de l\'ampleur.' : ''), choix,
      profil: rc ? { nom: kar.name, note: rc.note } : null };
  }


  // ─── VIE PRIVÉE : évènements personnels des mannequins (1 à 2 par semaine, avec un vrai choix) ───────────
  // Effets possibles : humeur, énergie, indispo, loyauté (0-100, départ 60), or, rep. Une faible loyauté facilite le débauchage.
  const loyaute = id => { const m = ensure().mannequins[id]; return m && m.loyaute != null ? m.loyaute : 60; };
  const VIE = [
    { id: 'famille', w: 3, ok: c => true, titre: 'Un appel de la famille', texte: c => `${c.nm} a reçu des nouvelles de sa famille${c.pays ? ` restée au pays (${c.pays})` : ''}. Elle aimerait rentrer quelques jours.`,
      choix: [['Lui accorder une semaine', 'Elle rentre, revient apaisée', { indispo: 1, humeur: 20, loyaute: 8 }], ['Quelques jours en fin de semaine', 'Un compromis, billet payé', { or: -1, humeur: 8, loyaute: 3 }], ['Lui demander de rester', 'Le planning avant tout', { humeur: -12, loyaute: -6 }]] },
    { id: 'voie', w: 2, ok: c => c.loy < 80, titre: 'L\'envie de changer de voie', texte: c => `${c.nm} songe à se lancer dans un projet personnel et se demande si l'agence est encore faite pour elle.`,
      choix: [['Financer une formation', 'Elle y verra ton soutien', { or: -2, loyaute: 12, humeur: 8 }], ['Lui laisser du temps pour son projet', 'Une semaine pour elle', { indispo: 1, humeur: 12, loyaute: 7 }], ['Lui rappeler son contrat', 'Ferme, mais froid', { humeur: -8, loyaute: -8 }]] },
    { id: 'burnout', w: 3, ok: c => c.energie < 45 || c.lass >= 3, titre: 'À bout de forces', texte: c => `${c.nm} avoue être épuisée. Elle n'a pas osé le dire plus tôt.`,
      choix: [['Repos forcé', 'Une semaine complète', { indispo: 1, energie: 20, humeur: 8, loyaute: 4 }], ['La ménager un peu', 'Elle souffle, mais pas assez', { energie: 10, humeur: 2 }], ['Lui demander de tenir', 'Elle s\'exécute, à contrecœur', { energie: -6, humeur: -10, loyaute: -6 }]] },
    { id: 'rivale', w: 2, ok: c => c.rivales && c.loy < 75, titre: 'Une rivale rôde', texte: c => `Une agence concurrente a contacté ${c.nm} en douce. Elle t'en parle, mais elle hésite.`,
      choix: [['Faire une contre-offre', 'Ça coûte, mais elle reste', { or: -2, loyaute: 12, humeur: 6 }], ['Lui parler franchement', 'Gratuit, mais incertain', { loyaute: 4, humeur: 2 }], ['Ignorer', 'Et croiser les doigts', { loyaute: -8 }]] },
    { id: 'viral', w: 2, bon: true, ok: c => true, titre: 'Une vidéo qui explose', texte: c => `Un extrait de coulisses où apparaît ${c.nm} devient viral.`,
      choix: [['Surfer sur la vague', 'Visibilité maximale, mais ça fatigue', { rep: 4, humeur: 8, energie: -6 }], ['Rester discrets', 'Moins de bruit, moins de stress', { rep: 1, humeur: 4 }]] },
    { id: 'idole', w: 1, bon: true, ok: c => true, titre: 'Face à son idole', texte: c => `${c.nm} croise celle qui l'a donné envie de faire ce métier.`,
      choix: [['Lui laisser demander conseil', 'Un moment qu\'elle n\'oubliera pas', { humeur: 12, loyaute: 4, rep: 2 }], ['La laisser savourer', 'Rien d\'autre à faire', { humeur: 14 }]] },
    { id: 'doute', w: 2, ok: c => c.age >= 30, titre: 'La crise de confiance', texte: c => `Face aux plus jeunes, ${c.nm} doute de sa place dans le métier.`,
      choix: [['La rassurer', 'Lui rappeler ce qu\'elle vaut', { humeur: 8, loyaute: 8 }], ['Lui confier un rôle de mentor', 'Son expérience devient un atout', { humeur: 12, loyaute: 6, energie: -4 }], ['Ne rien dire', 'Le doute s\'installe', { humeur: -8, loyaute: -4 }]] },
    { id: 'trac', w: 2, ok: c => c.age && c.age <= 22, titre: 'Le trac des débuts', texte: c => `${c.nm} est jeune, et la pression commence à peser.`,
      choix: [['La coacher', 'Du temps pour la rassurer', { energie: -4, humeur: 10, loyaute: 6 }], ['La laisser se débrouiller', 'Ça forge, ou ça casse', { humeur: -6, loyaute: -3 }]] },
    { id: 'voyage', w: 2, ok: c => c.humeur < 75, titre: 'Un besoin d\'évasion', texte: c => `${c.nm} rêve d'un week-end loin de tout.`,
      choix: [['Lui offrir un week-end', 'Elle revient ressourcée', { or: -1.5, humeur: 18, energie: 18, loyaute: 7 }], ['Promettre « plus tard »', 'Elle prend note', { humeur: 2, loyaute: -2 }]] },
    { id: 'rhume', w: 2, ok: c => true, titre: 'Un coup de froid', texte: c => `${c.nm} s'est mise à tousser. Elle jure que ça ira.`,
      choix: [['Repos complet', 'Une semaine au chaud', { indispo: 1, energie: 12 }], ['Des soins express', 'Rapide, mais ça coûte', { or: -1, energie: 8 }], ['Continuer comme prévu', 'Elle serre les dents', { energie: -10, humeur: -6 }]] },

    // ── liés au profil (taille, poids, âge, pays) : ton et choix bienveillants, jamais de régime imposé
    { id: 'grande', w: 4, ok: c => c.taille >= 178, titre: 'Trop grande ?', texte: c => `Sur un shooting, un client a laissé entendre que ${c.nm} était « trop grande » pour sa collection. Elle fait semblant de n'avoir rien entendu.`,
      choix: [['La défendre face au client', 'Tu prends sa défense, quitte à froisser', { rep: -2, humeur: 12, loyaute: 8 }], ['Lui rappeler que sa taille est un atout', 'Elle repart plus fière', { humeur: 8, loyaute: 4 }], ['Laisser couler', 'Elle encaisse en silence', { humeur: -8, loyaute: -4 }]] },
    { id: 'podium', w: 3, bon: true, ok: c => c.taille >= 175, titre: 'Un physique de podium', texte: c => `Un créateur remarque la silhouette de ${c.nm} et se renseigne sur sa disponibilité pour une présentation.`,
      choix: [['Négocier un bon cachet', 'Elle apprécie que tu la valorises', { or: 2, humeur: 8, loyaute: 4 }], ['Lui laisser choisir', 'Elle se sent respectée', { rep: 3, humeur: 12, loyaute: 6 }]] },
    { id: 'petite', w: 4, ok: c => c.taille && c.taille <= 163, titre: 'Pas assez grande ?', texte: c => `Un créateur de défilé juge ${c.nm} « un peu petite » pour ses tenues. Elle en est blessée.`,
      choix: [['Lui rappeler ses points forts', 'Du réconfort, des arguments', { humeur: 8, loyaute: 6 }], ['Proposer un autre créateur', 'Une porte se ferme, une autre s\'ouvre', { rep: 2, humeur: 5, loyaute: 4 }], ['Lui conseiller de s\'endurcir', 'Dur, mais c\'est le métier', { humeur: -8, loyaute: -6 }]] },
    { id: 'minceur', w: 4, ok: c => c.imc && c.imc < 18.5, titre: 'Une styliste s\'inquiète', texte: c => `Une styliste prend l'agence à part : ${c.nm} lui paraît fatiguée et très mince. Elle n'a rien dit.`,
      choix: [['Lui parler et la faire examiner', 'Sa santé passe avant tout', { or: -1, energie: 10, humeur: 6, loyaute: 10 }], ['La mettre au repos', 'Une semaine pour reprendre des forces', { indispo: 1, energie: 18, humeur: 8, loyaute: 6 }], ['Ne rien faire', 'Ça risque de s\'aggraver', { energie: -8, humeur: -8, loyaute: -8 }]] },
    { id: 'remarque', w: 4, ok: c => c.imc && c.imc >= 24, titre: 'Une remarque blessante', texte: c => `Un client a fait une remarque déplacée sur la silhouette de ${c.nm}. Elle l'a mal pris, même si elle ne le montre pas.`,
      choix: [['Recadrer le client', 'Tu l\'appelles et tu le dis clairement', { rep: -2, humeur: 14, loyaute: 10 }], ['La soutenir et la valoriser', 'Elle se sent entourée', { humeur: 10, loyaute: 6 }], ['Dire que ce n\'est pas grave', 'Elle se referme', { humeur: -10, loyaute: -8 }]] },
    { id: 'mensurations', w: 3, ok: c => !!c.bonnet && c.taille > 0, titre: 'Des mensurations demandées', texte: c => `Un client réclame les mensurations détaillées de ${c.nm}. Elle se sent mal à l'aise à l'idée de les communiquer.`,
      choix: [['Refuser en son nom', 'Tu protèges sa vie privée', { rep: -2, humeur: 10, loyaute: 10 }], ['Ne donner que le strict nécessaire', 'Un compromis professionnel', { humeur: 4, loyaute: 3 }], ['Tout transmettre', 'Plus simple, mais elle le vit mal', { humeur: -10, loyaute: -10 }]] },
    { id: 'cliche', w: 3, ok: c => !!c.pays, titre: 'Un cliché de trop', texte: c => `Un client voudrait que ${c.nm} joue « l'exotique » à cause de son pays d'origine (${c.pays}). Elle refuse de s'enfermer dans un cliché.`,
      choix: [['La soutenir', 'Elle choisit les projets qui lui ressemblent', { rep: -1, humeur: 12, loyaute: 9 }], ['Négocier le rôle', 'Elle accepte, à ses conditions', { or: 1, humeur: 4, loyaute: 2 }], ['Lui demander de jouer le jeu', 'Elle accepte, mais le vit mal', { or: 2, humeur: -12, loyaute: -7 }]] },
    { id: 'langue', w: 2, ok: c => !!c.pays && c.pays.toLowerCase() !== 'france', titre: 'Le mal du pays', texte: c => `Loin de ${c.pays}, ${c.nm} se sent parfois seule. Les petites choses lui manquent.`,
      choix: [['Organiser un dîner avec l\'équipe', 'Un peu de chaleur humaine', { or: -0.5, humeur: 12, loyaute: 6, energie: -3 }], ['La laisser appeler sa famille', 'Elle se sent comprise', { humeur: 8, loyaute: 3 }], ['Ne rien faire', 'Elle ravale sa nostalgie', { humeur: -6, loyaute: -3 }]] },
    { id: 'maturite', w: 4, bon: true, ok: c => c.age >= 35, titre: 'La beauté de la maturité', texte: c => `Un magazine cherche un visage mature pour une campagne. Le nom de ${c.nm} est cité.`,
      choix: [['Accepter pour elle', 'Une belle visibilité', { rep: 5, humeur: 12, loyaute: 6, energie: -5 }], ['La laisser décider', 'Elle apprécie ta confiance', { rep: 3, humeur: 16, loyaute: 8 }]] },
    { id: 'nouveau', w: 4, bon: true, ok: c => c.age && c.age <= 22, titre: 'Un nouveau visage', texte: c => `Un magazine veut un « nouveau visage » pour sa prochaine couverture, et pense à ${c.nm}.`,
      choix: [['Foncer', 'Une exposition énorme, un gros stress', { rep: 5, humeur: 8, energie: -8 }], ['Négocier une exclusivité', 'Plus de cachet, moins de liberté', { or: 2, rep: 2, humeur: 4 }]] },
    { id: 'age', w: 2, ok: c => c.age >= 28 && c.age <= 32, titre: 'Un cap symbolique', texte: c => `${c.nm} passe un cap et s'interroge sur la suite de sa carrière.`,
      choix: [['Parler de ses projets', 'Elle se sent considérée', { humeur: 8, loyaute: 8 }], ['La féliciter pour son parcours', 'Un peu de reconnaissance', { humeur: 10, loyaute: 4 }], ['Parler d\'autre chose', 'Elle reste sur sa faim', { humeur: -4, loyaute: -3 }]] },
    // ── relations de couple (état mémorisé par mannequin : célibataire / en couple / mariée, enfants, parents)
    { id: 'miseCouple', w: 3, bon: true, ok: c => !c.vie.couple, titre: 'Un nouvel amour', texte: c => `${c.nm} a rencontré quelqu'un. Cette fois, c'est sérieux : elle rayonne… et a la tête ailleurs.`,
      choix: [['L\'encourager', 'Elle se sent soutenue', { humeur: 14, energie: -4, loyaute: 4, etat: { couple: 'couple' } }], ['Rester discret', 'Ni pour, ni contre', { humeur: 6, etat: { couple: 'couple' } }], ['Lui rappeler que le métier prend du temps', 'Le message passe… froidement', { humeur: -5, loyaute: -3, etat: { couple: 'couple' } }]] },
    { id: 'rupture', w: 3, ok: c => c.vie.couple === 'couple', titre: 'Un cœur brisé', texte: c => c.vie.mariee ? `${c.nm} annonce qu'elle divorce. Elle essaie de ne pas laisser sa vie privée envahir le travail.` : `${c.nm} vient de se séparer. Elle fait bonne figure, mais ça se voit.`,
      choix: [['Être à l\'écoute', 'Du temps et de la compassion', { humeur: 10, energie: -4, loyaute: 6, etat: { couple: null } }], ['La mettre en congé', 'Une semaine pour souffler', { indispo: 1, humeur: 16, loyaute: 4, etat: { couple: null } }], ['Lui conseiller de se changer les idées', 'Elle encaisse, sans plus', { humeur: -6, loyaute: -3, etat: { couple: null } }]] },
    { id: 'tromperie', w: 2, ok: c => !!c.vie.couple, titre: 'Une trahison', texte: c => `${c.nm} découvre que son partenaire la trompe. Elle est sous le choc.`, cd: 12,
      choix: [['L\'accompagner', 'Tu es là quand elle en a besoin', { humeur: 6, energie: -5, loyaute: 10, etat: { couple: null } }], ['Lui offrir une semaine de congé', 'Elle a besoin de temps', { indispo: 1, humeur: 12, loyaute: 6, etat: { couple: null } }], ['Lui demander de rester professionnelle', 'Elle serre les dents', { humeur: -14, loyaute: -8, etat: { couple: null } }]] },
    { id: 'rumeur', w: 2, ok: c => !!c.vie.couple, titre: 'Une rumeur d\'infidélité', texte: c => `Un tabloïd laisse entendre que ${c.nm} trompe son partenaire. Ce n'est pas la première fois qu'on parle d'elle.`, cd: 12,
      choix: [['Démentir publiquement', 'Ça coûte, ça calme', { or: -1, rep: 2, humeur: 4, loyaute: 4 }], ['La laisser s\'expliquer', 'Elle se sent écoutée', { humeur: 6, loyaute: 6, rep: -2 }], ['Ne rien dire', 'La rumeur enfle', { rep: -4, humeur: -8 }]] },
    { id: 'jalousie', w: 2, ok: c => !!c.vie.couple, titre: 'Des horaires difficiles', texte: c => `Le conjoint de ${c.nm} supporte mal ses horaires et ses déplacements. Les disputes se multiplient.`,
      choix: [['Aménager ses horaires', 'Un geste, mais un coût pour l\'agence', { energie: 8, humeur: 10, loyaute: 8 }], ['Lui conseiller d\'en parler', 'Elle apprécie ton soutien', { humeur: 4, loyaute: 3 }], ['Lui rappeler son engagement', 'Elle se sent incomprise', { humeur: -8, loyaute: -6 }]] },
    { id: 'mariage', w: 3, bon: true, long: true, cd: 8, ok: c => c.vie.couple === 'couple' && !c.vie.mariee && c.sem - (c.vie.depuis || 0) >= 16, titre: 'Un mariage !', texte: c => `${c.nm} va se marier ! Elle sera absente deux semaines (cérémonie, puis voyage de noces).`,
      choix: [['Organiser une réception à l\'agence', 'Un moment inoubliable', { or: -2, indispo: 2, humeur: 25, loyaute: 12, etat: { mariee: true } }], ['Offrir un beau cadeau', 'Un geste apprécié', { or: -1, indispo: 2, humeur: 18, loyaute: 8, etat: { mariee: true } }], ['Lui souhaiter simplement du bonheur', 'Sincère, mais modeste', { indispo: 2, humeur: 10, loyaute: 3, etat: { mariee: true } }]] },
    { id: 'grossesse', w: 2.5, bon: true, cd: 20, wf: c => c.age > 40 ? 0.3 : 1, ok: c => c.vie.couple === 'couple' && !c.vie.enceinte && c.age >= 23 && c.age < 50 && c.vie.enfants < 5 && c.sem - (c.vie.derniereNaissance == null ? -99 : c.vie.derniereNaissance) >= 8, titre: 'Un heureux événement', texte: c => `${c.nm} attend un enfant ! Elle travaillera jusqu'à 4 semaines avant la naissance, puis partira en congé (12 semaines au total, hors de l'équipe).`,
      choix: [['Organiser un pot et lui promettre sa place', 'Elle reviendra avec plaisir', { or: -1, humeur: 22, loyaute: 14, etat: { enceinte: true } }], ['Lui envoyer un cadeau', 'Une attention touchante', { or: -0.5, humeur: 16, loyaute: 9, etat: { enceinte: true } }], ['Lui souhaiter bonne chance', 'Sobre et professionnel', { humeur: 10, loyaute: 4, etat: { enceinte: true } }]] },
    // ── famille
    { id: 'visiteParents', w: 2, bon: true, ok: c => true, titre: 'Les parents en visite', texte: c => `Les parents de ${c.nm} lui rendent visite en ville.`,
      choix: [['Lui libérer sa soirée', 'Elle en profite pleinement', { humeur: 12, loyaute: 4 }], ['Les inviter à l\'agence', 'Ils repartent conquis', { humeur: 10, rep: 1, loyaute: 6, energie: -2 }], ['Ne rien changer', 'Elle les voit entre deux rendez-vous', { humeur: -3 }]] },
    { id: 'decesProche', w: 1.5, cd: 12, ok: c => true, titre: 'Un deuil', texte: c => `Un proche de ${c.nm} vient de décéder. Elle est effondrée et sera absente une semaine.`,
      choix: [['Être présent pour elle', 'Elle se sent soutenue', { indispo: 1, humeur: 8, loyaute: 14 }], ['Lui envoyer des fleurs et un mot', 'Un geste sincère', { or: -0.3, indispo: 1, humeur: 2, loyaute: 8 }], ['Respecter son silence', 'Elle le vit seule', { indispo: 1, humeur: -6, loyaute: 2 }]] },
    { id: 'maladieProche', w: 2, ok: c => true, titre: 'Un proche hospitalisé', texte: c => `Un proche de ${c.nm} est hospitalisé. Elle s'inquiète et dort mal.`,
      choix: [['Lui laisser le temps d\'être auprès de lui', 'Une semaine', { indispo: 1, humeur: 6, loyaute: 10 }], ['Alléger son planning', 'Elle peut passer des coups de fil', { energie: 6, humeur: 4, loyaute: 4 }], ['Lui demander de tenir', 'Elle se ronge les sangs', { humeur: -10, energie: -6, loyaute: -6 }]] },
    { id: 'enfantMalade', w: 3, enf: true, ok: c => c.vie.enfants > 0, titre: 'Son enfant est malade', texte: c => `${c.enfTxt} de ${c.nm} a de la fièvre et elle doit s'en occuper.`,
      choix: [['Lui accorder un congé', 'Une semaine à ses côtés', { indispo: 1, humeur: 6, loyaute: 10 }], ['Lui laisser des horaires souples', 'Elle jongle comme elle peut', { energie: -6, humeur: 4, loyaute: 4 }], ['Refuser : le planning est trop chargé', 'Elle ne l\'oubliera pas', { humeur: -12, loyaute: -10 }]] },
    { id: 'garde', w: 2, enf: true, ok: c => c.vie.enfants > 0, titre: 'Un souci de garde', texte: c => `La nounou de ${c.nm} lui fait faux bond pour ${c.enfTxtLe}. Elle ne sait pas comment s'organiser.`,
      choix: [['Payer une garde en urgence', 'Un coup de main, un coût', { or: -0.7, humeur: 8, loyaute: 8 }], ['L\'autoriser à venir avec son enfant', 'Ce n\'est pas idéal, mais ça dépanne', { energie: -6, humeur: 5, loyaute: 5 }], ['Lui demander de se débrouiller', 'Elle y arrive, de justesse', { humeur: -8, energie: -8, loyaute: -6 }]] },
    { id: 'enfantFete', w: 1, bon: true, enf: true, ok: c => c.vie.enfants > 0, titre: 'Une fête d\'école', texte: c => `C'est la fête d'école de ${c.enfTxtDe}. ${c.nm} aimerait y être.`,
      choix: [['La laisser y aller', 'Une demi-journée de moins', { humeur: 14, loyaute: 6 }], ['Lui envoyer un cadeau pour l\'enfant', 'Touchant', { or: -0.3, humeur: 8, loyaute: 4 }]] },
    // ── santé, accidents, quotidien
    { id: 'maladie', w: 2, ok: c => true, titre: 'Une grosse grippe', texte: c => `${c.nm} est clouée au lit par une grosse grippe.`,
      choix: [['Repos complet', 'Deux semaines pour guérir', { indispo: 2, energie: 20, loyaute: 4 }], ['Médecin et repos court', 'Une semaine, bien soignée', { or: -1, indispo: 1, energie: 10, loyaute: 6 }], ['Lui demander de revenir vite', 'Elle serre les dents', { energie: -14, humeur: -8, loyaute: -8 }]] },
    { id: 'accident', w: 1.5, cd: 10, ok: c => true, titre: 'Un accident', texte: c => `${c.nm} a eu un accident en rentrant chez elle. Rien de grave, mais elle est secouée.`,
      choix: [['Prendre en charge les frais', 'Elle est très touchée', { or: -2, indispo: 2, humeur: 6, loyaute: 10 }], ['Lui laisser gérer la procédure', 'Le minimum', { indispo: 2, humeur: -4 }], ['Lui demander de revenir vite', 'Elle revient, à contrecœur', { indispo: 1, humeur: -12, energie: -8, loyaute: -10 }]] },
    { id: 'retard', w: 3, ok: c => true, titre: 'En retard', texte: c => `${c.nm} est arrivée très en retard à un rendez-vous. Le client n'était pas ravi.`,
      choix: [['Passer l\'éponge', 'Tout le monde a droit à un écart', { humeur: 3, loyaute: 2, rep: -1 }], ['Lui faire une remarque ferme', 'Elle comprend, sans en faire un drame', { humeur: -4, rep: 1 }], ['Retenue sur son cachet', 'Elle se sent punie', { or: 1, humeur: -10, loyaute: -6 }]] },
    { id: 'demenagement', w: 2, ok: c => true, titre: 'Un déménagement', texte: c => `${c.nm} déménage cette semaine. Elle est débordée entre les cartons et les rendez-vous.`,
      choix: [['Lui accorder une journée', 'Elle s\'organise mieux', { humeur: 10, loyaute: 5 }], ['Lui donner un coup de main', 'Un joli geste', { or: -0.5, humeur: 8, loyaute: 6, energie: -3 }], ['Ne rien faire', 'Elle s\'en sort seule', { energie: -8, humeur: -4 }]] },
    { id: 'animal', w: 1, bon: true, ok: c => true, titre: 'Un compagnon à quatre pattes', texte: c => `${c.nm} vient d'adopter un chiot. Elle ne parle plus que de ça.`,
      choix: [['Lui demander des photos', 'Toute l\'équipe est conquise', { humeur: 12, loyaute: 3 }], ['Autoriser le chiot à l\'agence', 'Ambiance garantie', { humeur: 16, loyaute: 5, energie: -3 }]] },
    { id: 'permis', w: 1, bon: true, ok: c => true, titre: 'Le permis !', texte: c => `${c.nm} a enfin décroché son permis de conduire.`,
      choix: [['Lui offrir un petit cadeau', 'Elle est ravie', { or: -0.3, humeur: 12, loyaute: 4 }], ['La féliciter', 'Un joli moment', { humeur: 8 }]] },
    { id: 'vol', w: 1.5, ok: c => true, titre: 'Un cambriolage', texte: c => `${c.nm} a été cambriolée. Son matériel a disparu et elle ne se sent plus en sécurité.`,
      choix: [['Lui prêter de quoi se remettre', 'Tu la dépannes', { or: -1, humeur: 8, loyaute: 8 }], ['L\'accompagner au commissariat', 'Un soutien précieux', { humeur: 6, energie: -4, loyaute: 6 }], ['Lui dire qu\'elle se débrouillera', 'Elle le prend mal', { humeur: -12, loyaute: -8 }]] },
    { id: 'admirateur', w: 1.5, ok: c => true, titre: 'Un admirateur trop insistant', texte: c => `Un admirateur harcèle ${c.nm} de messages et l'attend à la sortie. Elle a peur.`,
      choix: [['Renforcer la sécurité', 'Un gardien l\'accompagne', { or: -1, humeur: 10, loyaute: 10 }], ['Porter plainte avec elle', 'Long, mais rassurant', { humeur: 6, energie: -4, loyaute: 8 }], ['Minimiser', 'Elle se sent abandonnée', { humeur: -14, loyaute: -10 }]] },
    { id: 'concours', w: 1, bon: true, ok: c => true, titre: 'Un coup de chance', texte: c => `${c.nm} remporte un petit concours en ligne. Elle est de très bonne humeur.`,
      choix: [['Fêter ça avec elle', 'Un bon moment d\'équipe', { humeur: 12, loyaute: 4, energie: -2 }], ['Simplement la féliciter', 'Elle sourit toute la semaine', { humeur: 8 }]] },
    // ── rivalités et amitiés entre mannequins
    { id: 'rivalite', w: 3, pair: true, ok: c => true, titre: 'Une rivalité', texte: c => `${c.nm} et ${c.nm2} ne se supportent plus : remarques, piques, regards noirs… L'ambiance se dégrade.`,
      choix: [['Les rapprocher', 'Un déjeuner à trois pour crever l\'abcès', { humeur: 4, humeurAutre: 4, energie: -3 }], ['Les séparer sur le planning', 'Chacune de son côté, un temps', { humeur: 1, humeurAutre: 1 }], ['Prendre parti', 'Tu défends la première, l\'autre est vexée', { humeur: 10, humeurAutre: -12, loyaute: 6 }]] },
    { id: 'amitie', w: 2, pair: true, bon: true, ok: c => true, titre: 'Une belle amitié', texte: c => `${c.nm} et ${c.nm2} sont devenues inséparables. Elles se soutiennent et se motivent.`,
      choix: [['Les encourager', 'Elles se sentent soutenues', { humeur: 8, humeurAutre: 8 }], ['Ne pas intervenir', 'Ça se passe très bien sans toi', { humeur: 4, humeurAutre: 4 }]] },
    // ── liés au caractère (la stat que la mannequin aime)
    { id: 'defiAudace', w: 3, ok: c => c.aime === 'audace', titre: 'Une envie de défi', texte: c => `${c.nm} rêve d'un projet audacieux : une cascade pour un clip. Elle ne demande que ta permission.`,
      choix: [['Lui laisser tenter', 'Spectaculaire, mais risqué', { rep: 4, humeur: 14, energie: -8, loyaute: 5 }], ['Proposer une version plus prudente', 'Un compromis qui la déçoit un peu', { rep: 1, humeur: 4, loyaute: 2 }], ['Refuser', 'Trop dangereux, mais elle fait la moue', { humeur: -8, loyaute: -4 }]] },
    { id: 'ruse', w: 3, bon: true, ok: c => c.aime === 'malice', titre: 'Un coup bien joué', texte: c => `${c.nm} a flairé et déjoué une petite manœuvre d'une agence concurrente.`,
      choix: [['La féliciter publiquement', 'Elle adore briller', { rep: 3, humeur: 12, loyaute: 6 }], ['Lui offrir un petit extra', 'Une prime méritée', { or: -0.5, humeur: 10, loyaute: 8 }]] },
    { id: 'candeur', w: 3, ok: c => c.aime === 'candeur', titre: 'Une gentillesse abusée', texte: c => `Un client profite de la gentillesse de ${c.nm} pour lui demander des « petits services » gratuits.`,
      choix: [['Cadrer le client', 'Elle se sent protégée', { rep: -1, humeur: 12, loyaute: 10 }], ['Lui apprendre à dire non', 'Une leçon utile', { humeur: 6, loyaute: 5, energie: -3 }], ['Ne rien faire', 'Elle n\'ose pas se plaindre', { humeur: -10, energie: -6, loyaute: -6 }]] },
    { id: 'marathon', w: 3, ok: c => c.aime === 'endurance', titre: 'Un marathon', texte: c => `${c.nm} s'est inscrite à un marathon et s'entraîne tôt chaque matin.`,
      choix: [['L\'encourager', 'Elle est ravie de ton soutien', { humeur: 12, energie: -6, loyaute: 5 }], ['Lui conseiller de ménager ses forces', 'Raisonnable, mais un peu frustrant', { humeur: 2, energie: 6 }], ['Lui offrir l\'inscription', 'Un joli geste', { or: -0.5, humeur: 14, loyaute: 8, energie: -4 }]] },
    { id: 'photographe', w: 3, bon: true, ok: c => c.aime === 'charme', titre: 'Un photographe célèbre', texte: c => `Un photographe très connu remarque ${c.nm} et demande à la revoir pour un projet personnel.`,
      choix: [['Négocier son cachet', 'Elle apprécie ton soutien', { or: 2, rep: 2, humeur: 8, loyaute: 4 }], ['La laisser décider', 'Elle se sent libre', { rep: 3, humeur: 14, loyaute: 8 }]] },
    { id: 'limite', w: 3, ok: c => c.aime === 'sensualite', titre: 'Un client déplacé', texte: c => `Un client a eu un comportement déplacé envers ${c.nm} pendant une séance. Elle n'a pas osé réagir sur le moment.`,
      choix: [['Rompre avec ce client', 'Tu la défends, quitte à perdre un contrat', { or: -2, rep: -1, humeur: 16, loyaute: 14 }], ['Recadrer le client fermement', 'Ça passe, et elle est rassurée', { humeur: 10, loyaute: 8 }], ['Minimiser l\'incident', 'Elle se sent abandonnée', { humeur: -14, loyaute: -12 }]] },
    { id: 'fete', w: 1, bon: true, ok: c => !!c.pays, titre: 'La fête du pays', texte: c => `${c.nm} est invitée à une grande fête dans son pays natal (${c.pays}).`,
      choix: [['La laisser partir une semaine', 'Elle en rêvait', { indispo: 1, humeur: 18, loyaute: 8 }], ['La faire participer en visio', 'Un peu de là-bas, ici', { humeur: 8, loyaute: 2, energie: -3 }]] },
  ];
  // ── État de vie d'une mannequin (couple, enfants, parents) : tiré une fois, de façon stable, d'après son identifiant et son âge
  function vieEtat(id) {
    const mq = ensure().mannequins[id]; if (!mq) return { couple: null, enfants: 0 };
    if (!mq.vie || mq.vie.v !== 3) { const o = mq.vie || {}; mq.vie = { v: 3, couple: mq.vie && mq.vie.v === 2 ? null : null, depuis: -20, enfants: 0, mariee: false }; }   // départ : célibataire, sans enfant
    return mq.vie;
  }
  /** Âge actuel : âge de la fiche + 1 an par tranche de 52 semaines écoulées depuis son anniversaire (propre à chaque mannequin). */
  function _annivOffset(id) { return 6 + hashStr('anniv' + id) % 46; }
  function ageDe(id) { const inst = CWGameState.getPlayerChar(id); const def = inst && _def(inst); const base = def && def.profil && def.profil.age; if (!base) return 0;
    const sem = ensure().semaine, off = _annivOffset(id); return base + (sem >= off ? Math.floor((sem - off) / 52) + 1 : 0); }
  const _CONGE = { id: 'conge', titre: 'Le début du congé', texte: c => `${c.nm} commence son congé maternité : la naissance est prévue dans 4 semaines. Elle sera absente 12 semaines au total et quitte l'équipe.`,
    choix: [['Lui souhaiter un bon repos', 'Elle part sereine', { indispo: 12, humeur: 10, loyaute: 8 }], ['Lui offrir un cadeau de naissance', 'Un geste très apprécié', { or: -0.7, indispo: 12, humeur: 14, loyaute: 12 }], ['Rester en contact discret', 'Elle sait qu\'elle peut compter sur vous', { indispo: 12, humeur: 6, loyaute: 5 }]] };
  const _NAISS = { id: 'naissanceJour', bon: true, titre: 'Bienvenue au bébé !', texte: c => `${c.nm} a donné naissance à un enfant. Toute l'agence est aux anges.`,
    choix: [['Envoyer un grand bouquet et un cadeau', 'Elle est très touchée', { or: -0.8, humeur: 16, loyaute: 10, etat: { enfants: 1 } }], ['Un petit mot', 'Simple et sincère', { humeur: 8, loyaute: 4, etat: { enfants: 1 } }], ['Attendre son retour', 'Elle remarquera le silence', { humeur: -4, loyaute: -3, etat: { enfants: 1 } }]] };
  const _ANNIV = { id: 'anniv', bon: true, titre: 'Un anniversaire', texte: c => `${c.nm} fête ses ${c.age} ans cette semaine.`,
    choix: [['Une fête surprise', 'Toute l\'agence est là', { or: -1, humeur: 16, loyaute: 6, energie: -3 }], ['Un mot et des fleurs', 'Simple et sincère', { or: -0.3, humeur: 6, loyaute: 2 }], ['Ne rien faire', 'Elle remarquera', { humeur: -8, loyaute: -4 }]] };
  function _ctxVie(a, id) {
    const inst = CWGameState.getPlayerChar(id); if (!inst) return null; const def = _def(inst); const mq = a.mannequins[id]; const pr = (def && def.profil) || {};
    return { id, nm: inst.nickname || (def && def.name) || 'La mannequin', age: ageDe(id), pays: pr.paysNaissance || '', taille: pr.taille || 0, poids: pr.poids || 0, bonnet: pr.bonnet || '', imc: (pr.taille && pr.poids) ? pr.poids / Math.pow(pr.taille / 100, 2) : 0,
      energie: mq.energie, humeur: mq.humeur, lass: mq.lassitude || 0, loy: loyaute(id), rivales: has('rivales'), vie: vieEtat(id), sem: a.semaine, contrat: !!contratDe(id), aime: (() => { try { const k = CC().of(def); return k && k.aimee; } catch (e) { return null; } })() };
  }
  function _mkVie(a, ev, c, rng, autreId) {
    const niv = niveauAgence(a.renommee); const or$ = v => Math.round(v * 90 * (1 + 0.2 * niv) / 10) * 10;
    if (ev.enf) { const n = c.vie.enfants, k = 1 + Math.floor(rng() * n); const ord = k === 1 ? '1er' : k + 'e'; c = { ...c, enfTxt: n === 1 ? 'L\'enfant' : `L'un de ses ${n} enfants (le ${ord})`, enfTxtLe: n === 1 ? 'son enfant' : `l'un de ses ${n} enfants`, enfTxtDe: n === 1 ? 'l\'enfant' : `l'un des enfants` }; }
    const scale = e => { const o = { ...e }; if (o.or) o.or = o.or < 0 ? -or$(-o.or) : or$(o.or); return o; };
    return { id: c.id, autre: autreId || undefined, ev: ev.id, j: Math.floor(rng() * 6), debut: 18, bon: !!ev.bon, vie: true, gravite: 'mineur', metier: null, lieu: 'Vie privée', ligne: -1, resolu: false,
      scenario: { id: 'vie_' + ev.id, titre: ev.titre, texte: ev.texte(c), choix: ev.choix.map(([l, h, e]) => ({ label: l, hint: h, eff: scale(e) })), profil: null } };
  }
  /** Grossesse : annonce → congé 4 semaines avant la naissance → naissance 36 semaines après l'annonce → retour 8 semaines plus tard. */
  function _maternite(a, rng, deja) {
    const out = []; const M = CONFIG.maternite;
    Object.keys(a.mannequins).forEach(id => { const v = a.mannequins[id].vie; const g = v && v.enceinte; if (!g) return; const c = _ctxVie(a, id); if (!c) return;
      if (!g.conge_ok && a.semaine >= g.naissance - M.avant) { g.conge_ok = true; out.push(_mkVie(a, _CONGE, c, rng)); }
      if (g.conge_ok && a.semaine >= g.naissance) { v.enceinte = null; v.derniereNaissance = a.semaine; out.push(_mkVie(a, _NAISS, c, rng)); } });
    return out;
  }
  /** Anniversaires du jour : un par mannequin de l'équipe, une fois toutes les 52 semaines. */
  function _anniversaires(a, rng, deja) {
    const out = []; a.actifs.forEach(id => { const off = _annivOffset(id); if (a.semaine >= off && (a.semaine - off) % 52 === 0 && !deja.some(d => d.id === id && d.ev === 'anniv')) { const c = _ctxVie(a, id); if (c && c.age) out.push(_mkVie(a, _ANNIV, c, rng)); } });
    return out;
  }
  function _pickVie(a, rng, deja) {
    a.vieLog = a.vieLog || {};
    const act = a.actifs.filter(id => !(a.mannequins[id].indispoJusqua > a.semaine) && !deja.some(d => d.id === id || d.autre === id) && a.semaine - (a.mannequins[id].vieSem == null ? -9 : a.mannequins[id].vieSem) >= 3);
    const pairs = [];
    act.forEach(id => { const c = _ctxVie(a, id); if (!c) return;
      VIE.forEach(ev => { if (a.semaine - (a.vieLog[ev.id] == null ? -99 : a.vieLog[ev.id]) < (ev.cd || 6) || deja.some(d => d.ev === ev.id)) return; if (ev.long && c.contrat) return; if (!ev.ok(c)) return;
        if (ev.pair) { act.forEach(o => { if (o === id) return; const c2 = { ...c, nm2: (_ctxVie(a, o) || {}).nm || 'une autre mannequin' }; pairs.push({ ev, c: c2, w: ev.w, autre: o }); }); }
        else pairs.push({ ev, c, w: ev.w * (ev.wf ? ev.wf(c) : 1) * (ev.enf ? c.vie.enfants : 1) }); }); });
    if (!pairs.length) return null; let r = rng() * pairs.reduce((s, p) => s + p.w, 0); let p = pairs[0]; for (const q of pairs) { r -= q.w; if (r <= 0) { p = q; break; } }
    a.vieLog[p.ev.id] = a.semaine; a.mannequins[p.c.id].vieSem = a.semaine; if (p.autre) a.mannequins[p.autre].vieSem = a.semaine;
    return _mkVie(a, p.ev, p.c, rng, p.autre);
  }

  // ─── BONNES SURPRISES (évènements positifs) ────────────────────────────────
  const CHANCES = [
    { id: 'conquis', fam: ['photo', 'video', 'spectacle', 'digital'], res: ['superbe'], titre: 'Client conquis', texte: n => `Le client est sous le charme de ${n} et veut aller plus loin.`,
      choix: [ { l: 'Accepter un contrat bonus', h: 'Plus de travail, plus d\'argent', or: 2, en: -0.8 },
               { l: 'Demander une recommandation publique', h: 'La notoriété de l\'agence grimpe', rep: 1.6 },
               { l: 'Négocier une prime', h: 'Elle est ravie', or: 1.2, hu: 0.6 } ] },
    { id: 'journaliste', fam: ['photo', 'video', 'digital'], res: ['superbe', 'reussi'], titre: 'Un journaliste s\'intéresse à elle', texte: n => `Un journaliste influent a repéré ${n} et propose un sujet sur l'agence.`,
      choix: [ { l: 'Accorder une interview exclusive', h: 'Beaucoup de visibilité, un peu de fatigue', rep: 1.8, en: -0.8 },
               { l: 'Vendre un photo-reportage', h: 'L\'argent et un peu de notoriété', or: 1.4, rep: 0.6 },
               { l: 'Décliner poliment', h: 'Elle préfère rester discrète', hu: 0.7 } ] },
    { id: 'casting', fam: ['video', 'spectacle'], res: ['superbe', 'reussi'], titre: 'Casting-surprise', texte: n => `Un réalisateur de passage propose à ${n} une audition immédiate pour un rôle.`,
      choix: [ { l: 'Y aller tout de suite', h: 'Elle se dépasse, ça fatigue', rep: 1.2, en: -1.2, st: ['self', 1] },
               { l: 'Négocier un cachet pour une autre fois', h: 'Un petit pécule d\'avance', or: 1.1 },
               { l: 'Laisser passer', h: 'Elle souffle un peu', hu: 0.6 } ] },
    { id: 'mecene', fam: ['photo', 'video', 'spectacle', 'digital'], res: ['superbe'], titre: 'Un mécène généreux', texte: n => `Un admirateur fortuné propose de soutenir ${n} et l'agence.`,
      choix: [ { l: 'Accepter le don', h: 'Simple et efficace', or: 2.4 },
               { l: 'Lui faire financer une formation', h: 'Elle y gagne en compétence', or: 0.5, st: ['self', 1] },
               { l: 'Le faire offrir un cadeau à la mannequin', h: 'Moral au plus haut', or: 1, hu: 1.5 } ] },
    { id: 'fans', fam: ['digital', 'spectacle', 'photo'], res: ['superbe', 'reussi'], titre: 'Vague de fans', texte: n => `Les fans de ${n} se mobilisent : messages, cadeaux et réclamations de nouveaux contenus.`,
      choix: [ { l: 'Organiser une séance de dédicaces', h: 'Joli coup de pub, elle s\'use un peu', rep: 1.3, en: -1 },
               { l: 'Lancer un live de remerciements', h: 'Les dons affluent', or: 1.2, hu: 0.8 },
               { l: 'La laisser se reposer', h: 'Elle en profite', hu: 1.2, en: 1 } ] },
    { id: 'collab', fam: ['video', 'photo', 'spectacle'], res: ['superbe'], titre: 'Collaboration prestigieuse', texte: n => `Un grand nom du milieu propose une collaboration à ${n}.`,
      choix: [ { l: 'Accepter aussitôt', h: 'Excellente exposition', rep: 1.7, or: -0.5 },
               { l: 'Exiger de meilleures conditions', h: 'Plus d\'argent, un peu de tension', or: 1.6, hu: -0.4 },
               { l: 'Refuser pour rester libre', h: 'Elle y gagne en assurance', hu: 0.8, rep: 0.3 } ] },
    { id: 'nomination', fam: ['photo', 'video', 'spectacle', 'digital'], res: ['superbe'], titre: 'Une nomination', texte: n => `${n} est nommée dans la catégorie « révélation de l'année ».`,
      choix: [ { l: 'Aller au gala', h: 'Soirée mondaine réussie', rep: 1.5, or: -0.6, hu: 0.8 },
               { l: 'Rester travailler', h: 'Elle empoche une petite prime', or: 0.7 } ] }
  ];
  function _chance(metier, ligne, id, rng) {
    const pr = ligne.prestige || 1; const k = 1 + (pr - 1) * 0.5; const niv = niveauAgence(ensure().renommee);
    let pool = CHANCES.filter(x => x.fam.includes(metier.famille) && x.res.includes(ligne.resultat)); const fr = pool.filter(x => !_usedScen.includes(x.id)); if (fr.length) pool = fr;
    if (!pool.length) return null; const sc = pool[Math.floor(rng() * pool.length)]; _usedScen.push(sc.id);
    const inst = CWGameState.getPlayerChar(id); const def = inst ? _def(inst) : null; const kar = def ? CC().of(def) : null; const rc = kar && REACT[kar.aimee];
    const nm = inst ? (inst.nickname || (CWGameState.getCharDef(inst.charId) || {}).name || 'la mannequin') : 'la mannequin';
    const choix = sc.choix.map(c => { const eff = {};
      if (c.or) eff.or = Math.round(c.or * 90 * k * (1 + 0.2 * niv) / 10) * 10;
      if (c.rep) eff.rep = Math.max(1, Math.round(c.rep * k));
      if (c.en) eff.energie = Math.round(c.en * 6 * k);
      if (c.hu) eff.humeur = Math.round(c.hu * 5 * k);
      if (c.st) eff.stat = { stat: c.st[0] === 'self' ? metier.stats[0] : c.st[0], val: c.st[1] * Math.round(4 * k), semaines: 2 };
      if (rc) ['or', 'rep', 'energie', 'humeur'].forEach(key => { if (eff[key]) eff[key] = Math.round(rc.f(key, eff[key])); });
      return { label: c.l, hint: c.h, eff }; });
    return { id: sc.id, titre: sc.titre, texte: sc.texte(nm), choix, profil: rc ? { nom: kar.name, note: rc.note } : null };
  }
  /** Applique le choix du joueur à un scandale du bilan. Retourne les effets réellement appliqués. */
  function resoudreScandale(s, idx) {
    if (!s || s.resolu) return s && s.issue;
    const c = s.scenario.choix[idx] || s.scenario.choix[0]; const e = c.eff; const a = ensure(); const mq = a.mannequins[s.id];
    const done = {};
    if (e.or) { const g = (P().currency.gold || 0); const v = e.or < 0 ? -Math.min(g, -e.or) : e.or; CWGameState.modifyResources({ gold: v }); done.or = v; }
    if (e.rep) { P().reputation = Math.max(0, (P().reputation || 0) + e.rep); done.rep = e.rep; }
    if (mq) {
      if (e.energie) { mq.energie = clamp(mq.energie + e.energie, 0, energieMax(s.id)); done.energie = e.energie; }
      if (e.humeur) { mq.humeur = clamp(mq.humeur + e.humeur, 0, 100); done.humeur = e.humeur; }
      if (e.stat) { mq.mods = mq.mods || []; mq.mods.push({ stat: e.stat.stat, val: e.stat.val, jusqua: a.semaine + e.stat.semaines }); done.stat = e.stat; }
      if (e.indispo) { mq.indispoJusqua = Math.max(mq.indispoJusqua || 0, a.semaine + e.indispo); done.indispo = e.indispo; }
      if (e.loyaute) { mq.loyaute = clamp((mq.loyaute == null ? 60 : mq.loyaute) + e.loyaute, 0, 100); done.loyaute = e.loyaute; }
      if (s.vie) { mq.vieN = (mq.vieN || 0) + 1; mq.journal = mq.journal || []; mq.journal.unshift({ sem: a.semaine, titre: s.scenario.titre, choix: c.label, bon: !!s.bon }); if (mq.journal.length > 40) mq.journal.length = 40; }
      if (e.etat) { const v = vieEtat(s.id); if ('couple' in e.etat) { v.couple = e.etat.couple; v.depuis = a.semaine; } if (e.etat.enfants) v.enfants = Math.min(5, v.enfants + e.etat.enfants); if ('mariee' in e.etat) v.mariee = e.etat.mariee; if (e.etat.enceinte) v.enceinte = { debut: a.semaine, naissance: a.semaine + CONFIG.maternite.gestation }; if (v.couple === null) v.mariee = false; done.etat = true; }
      // absence longue (≥ 4 semaines) : elle quitte l'équipe le temps de son absence (plus de salaire, place libérée)
      if (e.indispo >= 4) { a.actifs = a.actifs.filter(x => x !== s.id); Object.keys(a.planning || {}).forEach(k => { if (a.planning[k] === s.id) delete a.planning[k]; }); done.quitte = true; }
    }
    if (e.humeurAutre && s.autre && a.mannequins[s.autre]) { const m2 = a.mannequins[s.autre]; m2.humeur = clamp(m2.humeur + e.humeurAutre, 0, 100); done.humeurAutre = e.humeurAutre; }
    s.resolu = true; s.choix = idx; s.issue = { label: c.label, effets: done };
    try { if (window.CWCollection) CWCollection.onResolu(s, c); } catch (e) { console.warn('[CW] collection', e); }
    return s.issue;
  }
  function scandalesEnAttente() { const b = ensure().derniersResultats; return b ? b.scandales.concat(b.chances || [], b.vies || []).filter(s => !s.resolu && s.scenario) : []; }
  /** Filet de sécurité : tranche d'office les scandales laissés en attente (premier choix). */
  function resoudreAuto() { scandalesEnAttente().forEach(s => resoudreScandale(s, 0)); }

  // ─── RÉSOLUTION DE LA SEMAINE ──────────────────────────────────────────────
  /**
   * Lance la semaine : résout les 21 créneaux, applique gains/réputation/renommée,
   * puis prépare la semaine suivante. Retourne un bilan détaillé.
   * opts.rng : générateur aléatoire (tests) ; opts.bonusMini : { offreId: +score }
   */
  function lancerSemaine(opts = {}) {
    resoudreAuto(); _usedScen = [];
    const a = ensure(); const rng = opts.rng || rngFrom(a.semaine * 104729 + 7);
    const bilan = { semaine: a.semaine, gains: 0, reputation: 0, renommee: 0, lignes: [], scandales: [], chances: [], vies: [], clients: [], loyer: 0, parMannequin: {} };
    const servis = new Set(); bilan.saison = null; const travailSemaine = {}; const affStats = {}; const palAvant = {}; a.actifs.forEach(id => { palAvant[id] = affection(id).palier; }); const occupe = {};              // occupe[id] = Set des jours pris par une activité longue
    const malus = {}; const repet = {};                        // instanceId -> jour jusqu'auquel les gains sont −20 % ; repet[id][métier] = nombre de fois déjà fait cette semaine
    for (let j = 0; j < CONFIG.jours; j++) {
      a.actifs.forEach(id => {
        const mq = a.mannequins[id]; const st = stats(id); const ps = passifs(id); const defM = _def(CWGameState.getPlayerChar(id)); const indispo = mq.indispoJusqua > a.semaine;
        occupe[id] = occupe[id] || new Set(); let heures = 0; let longJour = occupe[id].has(j);
        const liste = indispo ? [] : Object.keys(a.planning).filter(oid => a.planning[oid] === id).map(_offre).filter(o => o && o.jour === j).sort((x, y) => x.debut - y.debut);
        const occ = new Set(); liste.forEach(o => { if (!o.long) for (let t = o.debut; t < o.debut + o.duree; t++) occ.add(t); });
        liste.forEach(o => {
          if (o.kind === 'formation') {
            if ((P().currency.gold || 0) >= o.cout) {
              CWGameState.modifyResources({ gold: -o.cout });
              bilan.gains -= o.cout; bilan.lignes.push({ id, j, debut: o.debut, kind: 'formation', cout: o.cout, stat: o.stat });
              mq.formation = mq.formation || {}; mq.formation[o.stat] = (mq.formation[o.stat] || 0) + Math.round(CONFIG.formationGain * (1 + 0.25 * lvl('formation') + ((_saisonActive(a.semaine) || {}).formation ? 0.25 : 0)));
            }
            mq.energie = Math.max(0, mq.energie - 6); heures += o.duree; return;
          }
          const m = METIER_BY_ID[o.metier]; let cout = _coutEnergie(o, m) * (1 - 0.10 * (ps.distance || 0));
          if (!o.long) { heures += o.duree; if (heures > 5) cout *= 1.25; } else { for (let d = 0; d < o.jours; d++) occupe[id].add(j + d); longJour = true; }
          if (mq.energie <= 0) { bilan.lignes.push({ id, j, debut: o.debut, kind: 'refus' }); return; }
          const inst = CWGameState.getPlayerChar(id);
          const tn = tenuePortee(id, o); const stT = stats(id, { tenue: tn && tn.eff }); const tg = tagGain(defM, o, a.semaine);
          const tenueGain = tn && _vise(tn.eff, o) ? (tn.eff.gainPct || 0) / 100 : 0;
          const e = estimer({ st: stT, mq, metier: m, prestige: o.prestige || 1, passifs: ps, affBonus: affection(id).bonus, sublGain: (subl(id) >= 9 ? CONFIG.sublimation.gain : 0) + (tenuePerm(id) ? tenuePerm(id).gain / 100 : 0), bonusMini: (opts.bonusMini || {})[o.id] || 0, tagPct: tg.pct, tenueGain, clientGain: clientGainPct(o), saisonGain: saisonGainPct(m, a.semaine) + mondeGainPct(m, a.semaine) + rivGainPct(m, a.semaine), saisonScand: saisonScandMult(m, a.semaine) * mondeScandMult(m, a.semaine) });
          const f = _facteurGain(o); const dfx = o.duo ? _duoFx(o, id) : null;
          const rkM = (repet[id] = repet[id] || {}); const rk = rkM[m.id] || 0; rkM[m.id] = rk + 1; const fRep = facteurRepetition(rk); const bo = burnout(rk); cout *= bo.energie;
          let gain = e.gain * f * (dfx ? dfx.gain : 1) * fRep * (o.contrat ? CONFIG.contrats.bonus : 1); const ligne = { contact: o.contact || null, repMalus: fRep < 1 ? +(1 - fRep).toFixed(2) : 0, tenue: tn ? tn.id : null, tenueNom: tn ? tn.def.name : null, id, j, debut: o.debut, duree: o.duree, long: !!o.long, kind: 'metier', metier: m.id, duo: dfx ? (dfx.seule ? 'seule' : dfx.ent.niveau) : null, client: o.client, prestige: o.prestige, resultat: e.resultat, score: +e.score.toFixed(2) };
          if ((malus[id] ?? -1) >= j) gain *= 0.8;
          const pS = clamp((1 - Math.pow(1 - e.scandale, Math.sqrt(f * 2))) * (dfx ? dfx.scand : 1) * bo.scandale, 0, 0.6);
          if (has('scandales') && (rng() < pS || (pS > 0 && typeof CWProg !== 'undefined' && e.resultat !== 'echec' && CWProg.consumeForce('scandale')))) {
            const sev = rng() * (1 + (st.audace || 0) / 300);
            const grav = sev < 0.6 ? 'mineur' : sev < 1.1 ? 'moyen' : 'majeur';
            ligne.scandale = grav;
            // Les conséquences (humeur, réputation, énergie, argent, stat, indisponibilité) sont tranchées par le joueur : voir resoudreScandale().
            if (grav === 'moyen') malus[id] = j + 3;
            if (grav === 'majeur') gain = 0;
            bilan.scandales.push({ id, j, debut: o.debut, gravite: grav, metier: m.id, ligne: bilan.lignes.length, resolu: false, scenario: _scenario(m, grav, id, rng) });
          }
          const fid = _fideliser(o, ligne, defM, tn, ligne.scandale); if (fid) { ligne.clientId = fid.id; ligne.fid = fid.delta; ligne.fidNiveau = fid.niveau; ligne.fidMonte = fid.monte; servis.add(fid.id);
            const bc = bilan.clients.find(x => x.id === fid.id) || (bilan.clients.push({ id: fid.id, delta: 0, monte: false }), bilan.clients[bilan.clients.length - 1]); bc.delta += fid.delta; bc.niveau = fid.niveau; if (fid.monte) bc.monte = true; }
          gain = Math.round(gain); ligne.gain = gain;
          let rep = Math.max(0, Math.round(gain / CONFIG.gainMult * CONFIG.repMult / 100)) * (e.resultat === 'superbe' ? 2 : 1); { const se = _saisonActive(a.semaine); if (se && se.rep && rep > 0) rep = Math.round(rep * se.rep); const me = mondeActif(a.semaine); if (me && me.rep && rep > 0) rep = Math.round(rep * me.rep); }
          if (e.resultat === 'echec') rep = -1; if (rep > 0 && ps.carnet) rep = Math.round(rep * (1 + 0.10 * ps.carnet));
          ligne.reputation = rep; bilan.gains += gain; bilan.reputation += rep; if (rep > 0) bilan.renommee += rep;
          mq.energie = Math.max(0, mq.energie - cout); mq.humeur = clamp(mq.humeur + (e.resultat === 'echec' ? -5 : e.resultat === 'superbe' ? 5 : 1) + Math.round(gain * CONFIG.primeMannequin / 100) + bo.humeur, 0, 100); if (bo.rep) ligne.burn = bo.rep;
          travailSemaine[id] = (travailSemaine[id] || 0) + 1; (affStats[id] = affStats[id] || new Set()); (m.stats || []).forEach(s => affStats[id].add(s));
          const pm = bilan.parMannequin[id] = bilan.parMannequin[id] || { gain: 0, creneaux: 0 }; pm.gain += gain; pm.creneaux++;
          try { gagnerXp(id, Math.round((8 + (o.prestige || 1) * 4) * Math.max(1, f))); } catch (_) {}
          mq.reussites[m.famille] = (mq.reussites[m.famille] || 0) + (e.resultat === 'echec' ? 0 : 1);
          mq.compteurs = mq.compteurs || { metier: {}, fam: {} }; if (e.resultat === 'superbe') mq.compteurs.superbes = (mq.compteurs.superbes || 0) + 1;
          if (e.resultat !== 'echec') { mq.compteurs.parStat = mq.compteurs.parStat || {}; (m.stats || []).forEach(s => { mq.compteurs.parStat[s] = (mq.compteurs.parStat[s] || 0) + 1; }); mq.compteurs.metier[m.id] = (mq.compteurs.metier[m.id] || 0) + 1; mq.compteurs.fam[m.famille] = (mq.compteurs.fam[m.famille] || 0) + 1; }
          bilan.lignes.push(ligne);
          if (has('scandales') && !ligne.scandale && bilan.chances.length < 2 && (e.resultat === 'superbe' || e.resultat === 'reussi')) {
            const pc = (e.resultat === 'superbe' ? 0.3 : 0.08) * (1 + 0.1 * ((o.prestige || 1) - 1));
            if (rng() < pc) { const scn = _chance(m, ligne, id, rng); if (scn) bilan.chances.push({ id, j, debut: o.debut, metier: m.id, ligne: bilan.lignes.length - 1, resolu: false, scenario: scn }); }
          }
        });
        // Récupération du soir : plus on a de plages libres dans la journée, plus on récupère
        if (!longJour) mq.energie = Math.min(energieMax(id), mq.energie + _reposSoir(id, occ));
      });
    }
    // Application des gains, loyer, lassitude
    const plafondRep = (P().reputation || 0) + bilan.reputation;
    CWGameState.modifyResources({ gold: Math.max(0, bilan.gains + bilan.lignes.filter(l => l.kind === 'formation').reduce((s, l) => s + l.cout, 0)) });
    P().reputation = Math.max(0, plafondRep);
    P().stats = P().stats || {}; P().stats.totalReputationEarned = (P().stats.totalReputationEarned || 0) + Math.max(0, bilan.reputation);
    a.renommee += Math.max(0, bilan.renommee);
    { const seuil2 = CONFIG.seuilsRenommee[1];                                       // garantie : niveau 2 (et donc Grand Casting) au plus tard à la fin de la semaine 5
      if (a.semaine >= CONFIG.niveau2Semaine && a.renommee < seuil2) { bilan.renommee += seuil2 - a.renommee; a.renommee = seuil2; } }
    _avancerRivales(a, Math.max(0, bilan.renommee), rng); _operationsRivales(a, rng, bilan);
    bilan.loyer = CONFIG.loyerParNiveau * niveauAgence(a.renommee); bilan.charges = _charges(); bilan.loyer += bilan.charges;
    { const me = mondeActif(a.semaine); if (me) { const niv = niveauAgence(a.renommee); const ch = me.charge ? Math.round(me.charge * 90 * (1 + 0.2 * niv) / 10) * 10 : 0;
        if (ch) bilan.loyer = Math.max(0, bilan.loyer + ch); if (me.humeur) a.actifs.forEach(id => { const mq = a.mannequins[id]; if (mq) mq.humeur = clamp(mq.humeur + me.humeur, 0, 100); });
        bilan.monde = { premiere: !!(monde(a.semaine) || {}).premiere, id: me.id, name: me.name, icon: me.icon, type: me.type, desc: me.desc, charge: ch, humeur: me.humeur || 0 }; } }
    bilan.salairesDetail = a.actifs.map(id => ({ id, montant: salaire(id) })); bilan.salaires = bilan.salairesDetail.reduce((s, x) => s + x.montant, 0);
    { // Paiement : loyer + salaires ; ce qui ne peut pas être payé devient une dette (avec intérêts), remboursée dès que l'argent revient
      const due = bilan.loyer + bilan.salaires; let g = P().currency.gold || 0; const F = CONFIG.faillite; const niv = niveauAgence(a.renommee);
      if (a.dette > 0) { const it = Math.round(a.dette * F.interet); a.dette += it; bilan.interets = it; }
      const paye = Math.min(g, due); g -= paye; const reste = due - paye; a.dette = (a.dette || 0) + reste;
      if (a.dette > 0 && g > 0) { const r = Math.min(g, a.dette); g -= r; a.dette -= r; bilan.detteRemboursee = r; }
      if (g !== (P().currency.gold || 0)) { P().currency.gold = g; CWGameState.modifyResources({ gold: 0 }); }
      if (reste > 0) { P().reputation = Math.max(0, (P().reputation || 0) - 1); bilan.loyerImpaye = true; }
      a.fauche = a.dette > 0 ? (a.fauche || 0) + 1 : 0;
      bilan.dette = Math.round(a.dette || 0); bilan.fauche = a.fauche; bilan.detteLimite = F.detteBase + F.detteParNiveau * niv;
      if (a.dette >= bilan.detteLimite) a.faillite = { raison: 'dette', semaine: a.semaine, niveau: niv, renommee: Math.round(a.renommee), dette: bilan.dette };
      else if (a.fauche >= F.semainesMax) a.faillite = { raison: 'duree', semaine: a.semaine, niveau: niv, renommee: Math.round(a.renommee), dette: bilan.dette };
      if (a.faillite) bilan.faillite = a.faillite;
    }
    a.actifs.forEach(id => { const mq = a.mannequins[id]; mq.compteurs = mq.compteurs || { metier: {}, fam: {} };
      if (travailSemaine[id] && !bilan.scandales.some(s => s.id === id)) mq.compteurs.sansScandale = (mq.compteurs.sansScandale || 0) + 1;
      if (travailSemaine[id] && mq.humeur >= 80) mq.compteurs.bonneHumeur = (mq.compteurs.bonneHumeur || 0) + 1;
      mq.lassitude = travailSemaine[id] ? Math.min(CONFIG.lassitudeMax, (mq.lassitude || 0) + 1) : 0;
      mq.semainesTravaillees = (mq.semainesTravaillees || 0) + (travailSemaine[id] ? 1 : 0);
      { // Affection : la loyauté monte quand on la ménage, baisse quand on l'épuise. Le caractère module : stat aimée +1, stat détestée sans stat aimée −1 de croissance.
        const k = (() => { try { return CC().of(_def(CWGameState.getPlayerChar(id))); } catch (_) { return null; } })(); const ss = affStats[id] || new Set(); let d = 0;
        if (travailSemaine[id]) { if (mq.humeur >= 55 && (mq.lassitude || 0) < 3 && mq.energie >= CONFIG.seuilFatigue) d += 1; if (k && ss.has(k.aimee)) d += 1; if (k && ss.has(k.detestee) && !ss.has(k.aimee) && d > 0) d -= 1; }
        if ((mq.lassitude || 0) >= 3 || mq.energie < CONFIG.seuilFatigue * 0.6) d -= 1; if (mq.humeur < 30) d -= 1;
        if (d) mq.loyaute = clamp((mq.loyaute == null ? 60 : mq.loyaute) + d, 0, 100); }
      mq.energie = Math.min(energieMax(id), mq.energie + CONFIG.reposWeekend); mq.humeur = clamp(mq.humeur + 3 * lvl('detente'), 0, 100); });
    // Mannequins hors équipe : elles se reposent toute la semaine, au même rythme qu'une mannequin en poste sans activité
    ((P().collection) || []).forEach(inst => { const id = inst.instanceId; const mq = a.mannequins[id]; if (!mq || a.actifs.includes(id)) return;
      let e = mq.energie; for (let j = 0; j < CONFIG.jours; j++) e = Math.min(energieMax(id), e + _reposSoir(id, null));
      mq.energie = Math.min(energieMax(id), e + CONFIG.reposWeekend); mq.humeur = clamp(mq.humeur + 3 * lvl('detente'), 0, 100); });
    // Érosion hebdomadaire de l'humeur : toutes les mannequins de la collection (équipe ou non), jusqu'au plancher
    ((P().collection) || []).forEach(inst => { const id = inst.instanceId; const mq = a.mannequins[id] || (a.mannequins[id] = freshMannequin(id));
      if (mq.humeur > CONFIG.erosionPlancher) mq.humeur = Math.max(CONFIG.erosionPlancher, mq.humeur - CONFIG.erosionHumeur); });
    CLIENTS_DEF.forEach(c => { const st = _cst(c.id); if (!servis.has(c.id) && st.fid > 0) { st.fid = Math.max(0, st.fid - 1); } });
    bilan.clients.forEach(x => { const c = CLIENTS_DEF.find(d => d.id === x.id); x.name = c.name; x.icon = c.icon; x.label = CLIENT_NIVEAUX[x.niveau]; x.fid = _cst(x.id).fid; });
    bilan.niveau = niveauAgence(a.renommee); bilan.tenuesDebloquees = [];
    a.actifs.forEach(id => verifierTenues(id).forEach(t => bilan.tenuesDebloquees.push({ id, tid: t.id, tenue: t.def.name, icon: t.def.icon })));
    bilan.relations = []; a.actifs.forEach(id => { const af = affection(id); if (palAvant[id] != null && af.palier !== palAvant[id]) bilan.relations.push({ id, palier: af.palier, nom: af.nom, monte: af.palier > palAvant[id], bonus: Math.round(af.bonus * 100) }); });
    // Ententes : disputes entre mannequins en tension, complicités entre mannequins qui s'entendent
    { const act = a.actifs.filter(id => !(a.mannequins[id].indispoJusqua > a.semaine)); const paires = [];
      for (let i = 0; i < act.length; i++) for (let j2 = i + 1; j2 < act.length; j2++) paires.push([act[i], act[j2], entente(act[i], act[j2])]);
      const tens = paires.filter(p => p[2].niveau === 'tension'); const syn = paires.filter(p => p[2].niveau === 'synergie' && travailSemaine[p[0]] && travailSemaine[p[1]]);
      if (has('duos') && tens.length && rng() < 0.3) { const [x, y] = tens[Math.floor(rng() * tens.length)]; const nmy = (() => { const i2 = CWGameState.getPlayerChar(y); return i2 ? (i2.nickname || (CWGameState.getCharDef(i2.charId) || {}).name) : '?'; })();
        bilan.scandales.push({ id: x, autre: y, j: 5, debut: 18, gravite: 'mineur', metier: null, lieu: 'Dispute avec ' + nmy, ligne: -1, resolu: false, scenario: _scenDuo('dispute', x, y, rng) }); }
      if (syn.length && rng() < 0.35) { const [x, y] = syn[Math.floor(rng() * syn.length)]; const nmy = (() => { const i2 = CWGameState.getPlayerChar(y); return i2 ? (i2.nickname || (CWGameState.getCharDef(i2.charId) || {}).name) : '?'; })();
        bilan.chances.push({ id: x, autre: y, j: 5, debut: 18, metier: null, lieu: 'Complicité avec ' + nmy, ligne: -1, resolu: false, scenario: _scenDuo('complices', x, y, rng) }); } }
    // Débauchage : une mannequin démotivée peut être démarchée par une rivale puissante
    { const fortes = has('vols') ? _archs().filter(r => a.rivales[r.id].renommee > a.renommee * 0.8) : [];
      const cand = fortes.length ? a.actifs.filter(id => (a.mannequins[id].humeur < 40 || loyaute(id) < 25) && loyaute(id) < 80 && !(a.mannequins[id].indispoJusqua > a.semaine)) : [];
      if (cand.length && rng() < 0.4 * (cand.every(id => loyaute(id) >= 70) ? 0.4 : 1)) { const id = cand[Math.floor(rng() * cand.length)]; const r = fortes[Math.floor(rng() * fortes.length)];
        bilan.scandales.push({ id, j: 5, debut: 18, gravite: 'moyen', metier: null, rival: r.id, lieu: 'Offre de ' + rivaleNom(r.id), ligne: -1, resolu: false, scenario: _scenDebauchage(id, r.id, rng) }); } }
    if (has('vie')) { _anniversaires(a, rng, bilan.vies).forEach(v => bilan.vies.push(v)); _maternite(a, rng, bilan.vies).forEach(v => bilan.vies.push(v)); const n = rng() < 0.3 ? 2 : 1; for (let k = 0; k < n; k++) { const v = _pickVie(a, rng, bilan.vies); if (v) bilan.vies.push(v); } }
    bilan.rangAvant = a.rang || 0; bilan.rang = rangJoueur(); a.rang = bilan.rang; bilan.nbAgences = _archs().length + 1;
    if (has('rivales') && bilan.semaine % CONFIG.semainesParCasting === 0) { const rw = RECOMPENSES[bilan.rang - 1] || { or: 0, rep: 0 };
      if (rw.or) CWGameState.modifyResources({ gold: rw.or }); if (rw.rep) P().reputation = (P().reputation || 0) + rw.rep; bilan.classement = { rang: bilan.rang, ...rw }; }
    a.derniersResultats = bilan; a.historique.push({ semaine: a.semaine, gains: bilan.gains, reputation: bilan.reputation, scandales: bilan.scandales.length });
    if (a.historique.length > 52) a.historique.shift();
    // Contrats de plusieurs semaines : engagement d'un nouveau contrat, avancement et fin des contrats en cours
    a.contrats = a.contrats || []; bilan.contratsTermines = []; bilan.contratsNouveaux = [];
    a.offres.filter(o => o.contrat && a.planning[o.id]).forEach(o => { const id = a.planning[o.id];
      if (o.lock) { const c = a.contrats.find(x => x.id === o.cid); if (!c) return; c.restantes -= 1;
        if (c.restantes <= 0) { a.contrats = a.contrats.filter(x => x !== c); bilan.contratsTermines.push({ id: c.mannequin, metier: c.metier, semaines: c.total }); } }
      else { const c = { id: `k${a.semaine}_${a.contrats.length}_${id.slice(-4)}`, mannequin: id, metier: o.metier, prestige: o.prestige, client: o.client, total: o.semaines, restantes: o.semaines - 1 }; a.contrats.push(c); bilan.contratsNouveaux.push({ id, metier: o.metier, semaines: o.semaines }); } });
    try { if (window.CWCollection) CWCollection.apresSemaine(a, bilan); } catch (e) { console.warn('[CW] collection', e); }
    a.semaine += 1; a.planning = {}; a.tenuesJour = {}; a.offres = genererOffres(a.semaine); _injecterContrats(a); _voler(a, rngFrom(a.semaine * 31 + 5));
    // Grand Casting mensuel : toutes les 4 semaines (la seule source de nouvelles mannequins)
    // + un premier casting offert dès que le Grand Casting se débloque (sinon il faudrait attendre jusqu'à 4 semaines)
    { const premier = has('casting') && !a.castingPremier && !CWGameState.getPlayer().currentCasting;
      if (has('casting') && (bilan.semaine % CONFIG.semainesParCasting === 0 || premier)) {
        try { bilan.casting = !!ouvrirCasting(Math.max(1, Math.ceil(bilan.semaine / CONFIG.semainesParCasting))); if (bilan.casting) a.castingSemaine = bilan.semaine; a.castingPremier = true; } catch (e) { console.error('[Casting]', e); }
      } else if (has('casting')) a.castingPremier = true; }
    try { garanties(); } catch (e) { console.error('[Garanties]', e); }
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
    ensure, defaultAgence, niveauAgence, subl, sublInfo, offrirTenue, offrirSublimation, tenuePerm, apresSublimation, affection, emplacements, stats, statsCap, passifs, tenuesInfo, objectifsTenue, tenuePortee, tenueDuJour, tenueChoisie, choisirTenue, verifierTenues, detailTenue, contratDe, moralMalus, equipeVerrouillee, verrouillerEquipe, tagsHonneur, tagGain, energieMax, maxHeuresParJour, heuresJour: _heuresJour, heuresSemaine: _heuresSemaine, peutAssigner, estimerOffre,
    BUILD, monde, MONDE, OPS, opsRivales, riposter, coutRiposte, riposteDispo, rivGainPct, loyaute, VIE, vieEtat, ageDe, marquerVue, catalogueEtat, catalogueStats, tenuesCatalogue, garanties, semainesAvantCasting, xpNiveau, xpActuel, gagnerXp, genererOffres, metiersOuverts, difficulte, contactDe, maisonTags, repetitionMetier, facteurRepetition, burnout, ouvrirCasting, briefing, annonceTempsFort, tenueSemaine, choisirTenueSemaine, CLIENT_BY_NAME, estimer, assigner, retirer, viderPlanning, autoPlanifier,
    entente, SAISONS, saison, calendrier, chargesLocaux: () => _charges(), salaire, salaires, dette: () => Math.round((ensure().dette) || 0), joursAvantFaillite: () => { const x = ensure(); return Math.max(0, CONFIG.faillite.semainesMax - (x.fauche || 0)); }, classement, rangJoueur, semainesAvantClassement, recupererOffre, forceVol, coutRecuperer, rivaleNom, rivaleIcon, RECOMPENSES, CLIENTS_DEF, clientsInfo, LOCAUX, locauxInfo, ameliorerLocal, lancerSemaine, resoudreScandale, scandalesEnAttente, resoudreAuto, fiche, rngFrom };
})();
if (typeof window !== 'undefined') window.CWAgence = CWAgence;
