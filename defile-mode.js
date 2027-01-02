/**
 * defile-mode.js — Moteur du Défilé (mode de jeu à part de l'agence).
 *
 * Duel de popularité : 9 passages, chacun juge UNE des 6 stats de gestion (charme, sensualité, candeur, audace, malice,
 * endurance) sur un CARACTÈRE-THÈME. Chaque équipe compte 3 mannequins, chacune défile 3 fois. Pas de PV : un score cumulé.
 * Chaque mannequin a un Talent (déterminé par la stat que son caractère aime), à placer sur l'un de SES passages.
 *
 *   score d'un passage = stat jugée × affinité caractère/thème × facteur Forme  (puis effets du Talent)
 *
 * Aucune dépendance à l'ancien moteur (defile.js) ni aux anciens types : tout vient de CWCaracteres et de CWAgence.stats.
 */
const CWDefileMode = (() => {
  'use strict';
  const CC = () => window.CWCaracteres;
  const STATS = () => CC().STATS;
  const N_PASS = 9, USES = 3, TEAM = 3;
  const FORME_DEPART = 70, FORME_PERTE = 22, FORME_GAIN = 12;

  /** Un Talent par stat aimée. */
  const TALENTS = {
    charme:     { id: 'eclat',       nom: 'Éclat',          icon: '✨', txt: '+40 % de points sur ce passage.' },
    sensualite: { id: 'envoutement', nom: 'Envoûtement',    icon: '🌹', txt: 'Vole 20 % de la stat jugée de l\u2019adversaire.' },
    candeur:    { id: 'fraicheur',   nom: 'Fraîcheur',      icon: '🌸', txt: '+10 % de points et +15 de Forme à toute l\u2019équipe.' },
    audace:     { id: 'coup',        nom: 'Coup d\u2019éclat', icon: '🔥', txt: '+35 % à la stat jugée.' },
    malice:     { id: 'contrepied',  nom: 'Contre-pied',    icon: '🦊', txt: 'Si la stat jugée est la meilleure de l\u2019adversaire, elle devient sa plus faible.' },
    endurance:  { id: 'souffle',     nom: 'Second souffle', icon: '⚡', txt: '+15 % de points, et aucune Forme perdue sur ce passage.' }
  };
  const talentDe = f => TALENTS[(CC().BY_ID[f.caractere] || {}).aimee] || TALENTS.charme;

  /* ── Hasard reproductible ── */
  const rngFrom = seed => { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; };
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* ── Programme ── */
  function programme(rng = Math.random, n = N_PASS) {
    const stats = STATS().slice(); const ids = CC().LIST.map(c => c.id); const out = [];
    const pool = []; while (pool.length < n) pool.push(...stats.slice().sort(() => rng() - 0.5));   // chaque stat revient régulièrement
    for (let i = 0; i < n; i++) out.push({ round: i + 1, stat: pool[i], theme: ids[Math.floor(rng() * ids.length)] });
    return out;
  }

  /* ── Affinité caractère ↔ thème ── */
  function _aff1(kid, tid) {
    const K = CC().BY_ID[kid], T = CC().BY_ID[tid]; if (!K || !T) return { mult: 1, label: null };
    if (K.id === T.id) return { mult: 1.5, label: 'dans son élément' };
    let m = 1, label = null;
    if (K.aimee === T.aimee) { m += 0.25; label = 'même passion'; }
    if (K.detestee === T.aimee) { m -= 0.2; label = label || 'contre son goût'; }
    if (K.aimee === T.detestee) { m -= 0.15; label = label || 'à contre-courant'; }
    return { mult: Math.max(0.65, Math.min(1.5, m)), label };
  }
  function affinite(f, themeId) {
    const a = _aff1(f.caractere, themeId), b = f.caractere2 ? _aff1(f.caractere2, themeId) : null;
    return b && b.mult > a.mult ? b : a;
  }
  const formeFacteur = f => 0.85 + 0.3 * (f.forme / 100);
  /** Score prévu (sans Talent) : sert à l'aide visuelle et au placement automatique. */
  const estime = (f, p) => Math.round(f.stats[p.stat] * affinite(f, p.theme).mult * formeFacteur(f));

  /* ── Combattantes ── */
  function fighterDe(instanceId) {
    const inst = CWGameState.getPlayerChar(instanceId); if (!inst) return null;
    const def = CWGameState.getCharDef(inst.charId); const k = CC().of(def);
    return { id: instanceId, name: (inst.nickname || def.name), charId: def.id, rarity: def.rarity, level: inst.level || 1, caractere: k ? k.id : null, caractere2: def.caractere2 || null,
      stats: Object.assign({}, CWAgence.stats(instanceId)), forme: FORME_DEPART, cote: 'joueur', portrait: def.portrait || null, crop: def.portraitCrop || null };
  }
  const PRENOMS = ['Aurélie', 'Mathilde', 'Capucine', 'Solène', 'Livia', 'Anaïs', 'Éloïse', 'Margaux', 'Inès', 'Clémence', 'Roxane', 'Ysé', 'Daphné', 'Lou', 'Maëlle', 'Noémie', 'Prune', 'Séraphine', 'Tess', 'Vanina', 'Zélie', 'Apolline', 'Béatrice', 'Cassandre', 'Dorine', 'Eugénie', 'Faustine', 'Gaëlle', 'Hortense', 'Iris', 'Jade', 'Kali', 'Léonie', 'Mélia', 'Nina', 'Océane', 'Philomène', 'Rosalie', 'Sidonie', 'Tamara'];
  const RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  function _generee(rng, o) {
    const ids = CC().LIST.map(c => c.id); const car = ids[Math.floor(rng() * ids.length)];
    const R = CC().RARETES[o.rarity]; const lvl = Math.max(1, Math.min(R.cap, Math.round(o.level)));
    const s = CC().stats(o.rarity, car, null, [], lvl); const st = {}; STATS().forEach(k => { st[k] = Math.round(s[k] * (o.force || 1)); });
    return { id: o.id, name: o.nom || PRENOMS[Math.floor(rng() * 20)], rarity: o.rarity, level: lvl, caractere: car, caractere2: null, stats: st, forme: FORME_DEPART, cote: o.cote, invitee: !!o.invitee, portrait: null };
  }
  /** Contexte de puissance : niveau et rareté moyens de l'équipe du joueur (repli : niveau d'agence). */
  function contexte(team) {
    const niv = CWAgence.niveauAgence(CWAgence.ensure().renommee);
    const reel = team.filter(f => !f.invitee);
    const lvl = reel.length ? reel.reduce((s, f) => s + f.level, 0) / reel.length : 4 + 3 * niv;
    const ri = reel.length ? Math.round(reel.reduce((s, f) => s + RAR.indexOf(f.rarity), 0) / reel.length) : (niv >= 5 ? 2 : niv >= 2 ? 1 : 0);
    return { niv, lvl, rarete: RAR[Math.max(0, Math.min(5, ri))] };
  }
  /** Équipe de l'agence rivale : générée (jamais vide, même si le joueur a débauché ou renvoyé tout le monde). */
  function equipeRivale(rival, ctx, semaine) {
    const rng = rngFrom(hash(rival.id + ':' + semaine)); const ratio = Math.max(0.5, Math.min(1.6, (rival.renommee || 1) / Math.max(1, CWAgence.ensure().renommee)));
    const force = 0.86 + 0.28 * Math.min(1.3, ratio) / 1.3 + 0.1 * (ratio > 1 ? Math.min(0.5, ratio - 1) : 0);
    const out = []; const noms = new Set();
    for (let i = 0; i < TEAM; i++) {
      const ri = Math.max(0, Math.min(5, RAR.indexOf(ctx.rarete) + (rng() < 0.2 ? 1 : 0) - (rng() < 0.2 ? 1 : 0)));
      const f = _generee(rng, { id: `riv_${rival.id}_${i}`, cote: 'rivale', rarity: RAR[ri], level: ctx.lvl * (0.9 + 0.2 * rng()), force });
      while (noms.has(f.name)) f.name = PRENOMS[Math.floor(rng() * 20)]; noms.add(f.name); out.push(f);
    }
    return out;
  }
  /** Complète l'équipe du joueur avec des invitées prêtées par la maison de couture. */
  function completer(team, semaine) {
    const out = team.slice(); const rng = rngFrom(hash('inv:' + semaine + ':' + team.map(f => f.id).join()));
    const ctx = contexte(team); let k = 0;
    while (out.length < TEAM) out.push(_generee(rng, { id: `inv_${semaine}_${k++}`, cote: 'joueur', invitee: true, nom: 'Invitée ' + PRENOMS[20 + Math.floor(rng() * 20)], rarity: RAR[Math.max(0, RAR.indexOf(ctx.rarete) - 1)], level: ctx.lvl * 0.9, force: 0.95 }));
    return out;
  }

  /* ── Placement automatique ── */
  function autoAssign(prog, team) {
    const left = {}; team.forEach(f => left[f.id] = USES); const A = new Array(prog.length).fill(null);
    const order = prog.slice().sort((a, b) => {
      const w = p => { const s = team.map(f => estime(f, p)).sort((x, y) => y - x); return (s[0] || 0) - (s[1] || 0); }; return w(b) - w(a); });
    order.forEach(p => { let best = null, bs = -1; team.forEach(f => { if (left[f.id] > 0) { const s = estime(f, p); if (s > bs) { bs = s; best = f; } } });
      if (best) { A[p.round - 1] = { id: best.id, talent: false }; left[best.id]--; } });
    team.forEach(f => { let bi = -1, bs = -1; A.forEach((s, i) => { if (s && s.id === f.id) { const e = estime(f, prog[i]); if (e > bs) { bs = e; bi = i; } } }); if (bi >= 0) A[bi].talent = true; });
    return A;
  }
  /** Vérifie un placement : 9 passages remplis, 3 passages max par mannequin, 1 talent max par mannequin sur SES passages. */
  function valide(prog, A, team) {
    if (A.length !== prog.length || A.some(s => !s)) return { ok: false, raison: 'Il reste des passages à attribuer.' };
    const use = {}, tal = {}; for (const s of A) { use[s.id] = (use[s.id] || 0) + 1; if (s.talent) tal[s.id] = (tal[s.id] || 0) + 1; }
    for (const f of team) { if ((use[f.id] || 0) > USES) return { ok: false, raison: `${f.name} défile plus de ${USES} fois.` }; if ((tal[f.id] || 0) > 1) return { ok: false, raison: `${f.name} a déjà placé son Talent.` }; }
    return { ok: true };
  }

  /* ── Résolution ── */
  function resolve(prog, pA, eA, pTeam, eTeam) {
    const by = {}; [...pTeam, ...eTeam].forEach(f => { f.forme = FORME_DEPART; by[f.id] = f; });
    const log = []; let pTot = 0, eTot = 0;
    prog.forEach((p, i) => {
      const pf = by[pA[i].id], ef = by[eA[i].id]; const pT = pA[i].talent ? talentDe(pf) : null, eT = eA[i].talent ? talentDe(ef) : null;
      const ev = []; let ps = pf.stats[p.stat], es = ef.stats[p.stat];
      const meilleure = f => STATS().slice().sort((a, b) => f.stats[b] - f.stats[a])[0], pire = f => STATS().slice().sort((a, b) => f.stats[a] - f.stats[b])[0];
      let pStatKey = p.stat, eStatKey = p.stat;
      if (pT && pT.id === 'contrepied' && meilleure(ef) === p.stat) { eStatKey = pire(ef); es = ef.stats[eStatKey]; ev.push({ side: 'p', t: `${pT.icon} ${pf.name} — ${pT.nom} : la stat jugée de ${ef.name} devient ${CC().STAT_LABEL[eStatKey]}` }); }
      if (eT && eT.id === 'contrepied' && meilleure(pf) === p.stat) { pStatKey = pire(pf); ps = pf.stats[pStatKey]; ev.push({ side: 'e', t: `${eT.icon} ${ef.name} — ${eT.nom} : la stat jugée de ${pf.name} devient ${CC().STAT_LABEL[pStatKey]}` }); }
      const p0 = ps, e0 = es;
      if (pT && pT.id === 'coup') { ps *= 1.35; ev.push({ side: 'p', t: `${pT.icon} ${pf.name} — ${pT.nom} : +${Math.ceil(p0 * 0.35)} ${CC().STAT_LABEL[pStatKey]}` }); }
      if (eT && eT.id === 'coup') { es *= 1.35; ev.push({ side: 'e', t: `${eT.icon} ${ef.name} — ${eT.nom} : +${Math.ceil(e0 * 0.35)} ${CC().STAT_LABEL[eStatKey]}` }); }
      if (pT && pT.id === 'envoutement') { const v = e0 * 0.2; ps += v; es -= v; ev.push({ side: 'p', t: `${pT.icon} ${pf.name} — ${pT.nom} : vole ${Math.ceil(v)} à ${ef.name}` }); }
      if (eT && eT.id === 'envoutement') { const v = p0 * 0.2; es += v; ps -= v; ev.push({ side: 'e', t: `${eT.icon} ${ef.name} — ${eT.nom} : vole ${Math.ceil(v)} à ${pf.name}` }); }
      const pa = affinite(pf, p.theme), ea = affinite(ef, p.theme); const pFf = formeFacteur(pf), eFf = formeFacteur(ef);
      let pS = Math.max(0, ps) * pa.mult * pFf, eS = Math.max(0, es) * ea.mult * eFf;
      const bonus = (T, f, side, base) => { if (!T) return base; const k = { eclat: 0.4, fraicheur: 0.1, souffle: 0.15 }[T.id]; if (!k) return base; ev.push({ side, t: `${T.icon} ${f.name} — ${T.nom} : +${Math.ceil(base * k)} points` }); return base * (1 + k); };
      pS = bonus(pT, pf, 'p', pS); eS = bonus(eT, ef, 'e', eS);
      pS = Math.ceil(pS); eS = Math.ceil(eS); pTot += pS; eTot += eS;
      const entry = { round: p.round, stat: p.stat, theme: p.theme, pId: pf.id, eId: ef.id, pName: pf.name, eName: ef.name, pStatKey, eStatKey, pBase: p0, eBase: e0, pMult: pa.mult, eMult: ea.mult, pAff: pa.label, eAff: ea.label,
        pForme: Math.round(pf.forme), eForme: Math.round(ef.forme), pTalent: pT, eTalent: eT, events: ev, pScore: pS, eScore: eS, pTot, eTot, gagnant: pS > eS ? 'p' : eS > pS ? 'e' : null };
      // Forme : celles qui défilent se fatiguent, les autres récupèrent
      [...pTeam, ...eTeam].forEach(f => {
        const marche = f.id === pf.id || f.id === ef.id; const T = f.id === pf.id ? pT : f.id === ef.id ? eT : null;
        if (marche) { const sans = T && T.id === 'souffle'; const perte = sans ? 0 : FORME_PERTE * 120 / (120 + (f.stats.endurance || 0) * 0.5); f.forme = Math.max(0, f.forme - perte); }
        else f.forme = Math.min(100, f.forme + FORME_GAIN * (1 + (f.stats.endurance || 0) / 400));
      });
      if (pT && pT.id === 'fraicheur') pTeam.forEach(f => { f.forme = Math.min(100, f.forme + 15); });
      if (eT && eT.id === 'fraicheur') eTeam.forEach(f => { f.forme = Math.min(100, f.forme + 15); });
      log.push(entry);
    });
    return { log, pTot, eTot, gagnant: pTot > eTot ? 'joueur' : eTot > pTot ? 'rivale' : 'nul' };
  }

  /* ── Récompenses ── */
  function recompenses(gagnant, niv, marge) {
    const base = 250 * (1 + 0.3 * niv);
    if (gagnant === 'joueur') return { or: Math.round(base * (1 + Math.min(0.3, marge * 0.5)) / 10) * 10, rep: Math.round(8 + 3 * niv), rival: -0.03 };
    if (gagnant === 'nul') return { or: Math.round(base * 0.5 / 10) * 10, rep: Math.round(3 + niv), rival: 0 };
    return { or: Math.round(base * 0.25 / 10) * 10, rep: 0, rival: 0.01 };
  }

  return { N_PASS, USES, TEAM, TALENTS, talentDe, programme, affinite, estime, formeFacteur, fighterDe, completer, contexte, equipeRivale, autoAssign, valide, resolve, recompenses, rngFrom, hash, BUILD: 'defile-a' };
})();
if (typeof window !== 'undefined') window.CWDefileMode = CWDefileMode;
