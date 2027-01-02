/**
 * caracteres.js — Les 30 caractères (ex-« types ») du jeu de gestion d'agence.
 * Chaque caractère aime 1 stat (+20 %) et déteste 1 stat (−10 %).
 * Fournit aussi les petites illustrations (emblèmes SVG) et les effets de tags (+5 % / −5 % sur une stat).
 */
window.CWCaracteres = window.CWCaracteres || (() => {
  const STATS = ['charme', 'sensualite', 'candeur', 'audace', 'malice', 'endurance'];
  const STAT_LABEL = { charme: 'Charme', sensualite: 'Sensualité', candeur: 'Candeur', audace: 'Audace', malice: 'Malice', endurance: 'Endurance' };
  const STAT_COLOR = { charme: '#E58BB3', sensualite: '#D2564F', candeur: '#E9D79A', audace: '#EBB174', malice: '#8F7BE0', endurance: '#5BB5C9' };
  const STAT_ICON  = { charme: '💗', sensualite: '🔥', candeur: '🌸', audace: '⚡', malice: '🦊', endurance: '🏃' };
  const PASSIFS = {
    charme:     { nom: 'Prestige',          desc: '+10 % de gain sur les contrats de prestige 4 et 5' },
    sensualite: { nom: 'Frisson',           desc: '+10 % de gain sur les activités à risque élevé' },
    candeur:    { nom: 'Image sage',        desc: 'Probabilité de scandale −20 %' },
    audace:     { nom: 'Coup d\u2019éclat', desc: 'Gain +8 %, scandale +15 %' },
    malice:     { nom: 'Carnet d\u2019adresses', desc: 'Réputation gagnée +10 %' },
    endurance:  { nom: 'Tenir la distance', desc: 'Coût d\u2019énergie −10 % et +5 d\u2019énergie récupérée chaque soir' },
  };
  const BONUS = { aimee: 1.20, neutre: 1.00, detestee: 0.90 };

  // [id, nom, aimée, détestée, glyphe]
  const L = [
    ['egerie','Égérie','charme','sensualite','crown'], ['diva','Diva','charme','candeur','gem'], ['muse','Muse','charme','audace','quill'], ['idole','Idole','charme','malice','star'], ['papillon','Papillon','charme','endurance','butterfly'],
    ['mystique','Mystique','sensualite','charme','moon'], ['vamp','Vamp','sensualite','candeur','drop'], ['elegance','Élégance','sensualite','audace','hanger'], ['passion','Passion','sensualite','malice','flame'], ['languide','Languide','sensualite','endurance','cloud'],
    ['naturelle','Naturelle','candeur','charme','leaf'], ['ange','Ange','candeur','sensualite','wings'], ['petale','Pétale','candeur','audace','flower'], ['colombe','Colombe','candeur','malice','dove'], ['porcelaine','Porcelaine','candeur','endurance','cup'],
    ['rebelle','Rebelle','audace','charme','bolt'], ['garconne','Garçonne','audace','sensualite','hat'], ['amazone','Amazone','audace','candeur','bow'], ['intrepide','Intrépide','audace','malice','compass'], ['etincelle','Étincelle','audace','endurance','spark'],
    ['renarde','Renarde','malice','charme','fox'], ['espiegle','Espiègle','malice','sensualite','wink'], ['enchanteresse','Enchanteresse','malice','candeur','wand'], ['stratege','Stratège','malice','audace','pawn'], ['lutin','Lutin','malice','endurance','clover'],
    ['athlete','Athlète','endurance','charme','medal'], ['gazelle','Gazelle','endurance','sensualite','horns'], ['guerriere','Guerrière','endurance','candeur','sword'], ['marathonienne','Marathonienne','endurance','audace','shoe'], ['sentinelle','Sentinelle','endurance','malice','shield'],
  ];
  const LIST = L.map(([id, name, aimee, detestee, glyph]) => ({
    id, name, aimee, detestee, glyph, color: STAT_COLOR[aimee], passif: PASSIFS[aimee],
  }));
  const BY_ID = Object.fromEntries(LIST.map(c => [c.id, c]));

  const of = (c) => c ? (BY_ID[c.caractere] || null) : null;

  // Tags : +5 % sur une stat, −5 % sur une autre (clé = nom normalisé)
  const _norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const TAG_RAW = [
    ['Courbes Généreuses','sensualite','malice'],['Enrobé','charme','audace'],['Fitness','endurance','candeur'],['Agée','malice','audace'],['Mince','charme','candeur'],['Petite','candeur','malice'],
    ['Asiatique','malice','endurance'],['Caucasienne','audace','sensualite'],['Latina','charme','candeur'],['Orientale','candeur','audace'],['Ebony','endurance','malice'],
    ['Alt-Girl','malice','charme'],['Dominante','audace','candeur'],['Glamour','charme','malice'],['Espiègle','malice','sensualite'],['Timide','candeur','audace'],['Fantasy','charme','endurance'],
    ['Afrique','endurance','charme'],['Amerique','charme','malice'],['Europe','sensualite','endurance'],['Oceanie','candeur','sensualite'],['Asie','malice','audace'],
  ];
  const TAG_STATS = Object.fromEntries(TAG_RAW.map(([n, plus, moins]) => [_norm(n), { plus, moins }]));
  const TAG_ALIAS = { ameriquedunord: 'amerique', ameriquedusud: 'amerique', amerique: 'amerique' };
  /** Effet par défaut d'un tag (d'après son nom), utilisé tant que l'admin n'a pas rempli les champs. */
  const tagEffetDefaut = (tag) => {
    if (!tag) return null;
    const keys = [_norm(tag.name), _norm(tag.id)].filter(Boolean);
    for (const k of keys) { const f = TAG_STATS[k] || TAG_STATS[TAG_ALIAS[k]]; if (f) return f; }
    return null;
  };
  /** Effet réel : champs statPlus / statMoins du tag (modifiables dans l'admin), sinon valeur par défaut. */
  const tagEffet = (tag) => {
    if (!tag) return null;
    if (tag.statPlus !== undefined || tag.statMoins !== undefined) {
      return (tag.statPlus || tag.statMoins) ? { plus: tag.statPlus || null, moins: tag.statMoins || null } : null;
    }
    return tagEffetDefaut(tag);
  };


  // Raretés : coefficient et cap de niveau (+10 niveaux par rapport au doc initial)
  const RARETES = { common: { coef: 1.00, cap: 50 }, uncommon: { coef: 1.15, cap: 60 }, rare: { coef: 1.35, cap: 70 }, epic: { coef: 1.60, cap: 80 }, legendary: { coef: 1.90, cap: 90 }, mythic: { coef: 2.30, cap: 100 } };
  const GAIN_NIVEAU = 0.015, TAG_PCT = 0.05;
  /** Stats de gestion (6 stats) d'un personnage. level = null → niveau 1 ; 'cap' → niveau maximal de la rareté. */
  function stats(rarity, car1, car2, tagObjs, level) {
    const R = RARETES[rarity] || RARETES.common;
    const k1 = BY_ID[car1] || null;
    const k2 = (rarity === 'legendary' || rarity === 'mythic') ? (BY_ID[car2] || null) : null;
    const lv = level === 'cap' ? R.cap : Math.min(level || 1, R.cap);
    const out = {};
    STATS.forEach(st => {
      let m = 1;
      if (k1 && k1.aimee === st) m = BONUS.aimee;
      else if (k2 && k2.aimee === st) m = 1.10;
      else if (k1 && k1.detestee === st) m = BONUS.detestee;
      let tag = 0;
      (tagObjs || []).forEach(t => { const fx = tagEffet(t); if (fx) { if (fx.plus === st) tag += TAG_PCT; if (fx.moins === st) tag -= TAG_PCT; } });
      out[st] = Math.round(100 * R.coef * (1 + GAIN_NIVEAU * (lv - 1)) * m * (1 + tag));
    });
    return out;
  }


  // ─── Tenues ───────────────────────────────────────────────────────────────────
  // Condition : { type:'metier', cible:'maillot' | 'fam:photo', n } · { type:'stat', stat, valeur, unite:'pct'|'pts' } · { type:'niveau'|'affinite'|'agence', valeur }
  const RAR_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  const RAR_LABEL = { common: 'Commune', uncommon: 'Peu commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire', mythic: 'Mythique' };
  // Système de tenues (v2) : une tenue par stat + Lingerie (stat aimée, pour toutes) + Sublimation (niveau 12).
  //  · cibles : 'stat:X' = tous les métiers qui font intervenir la stat X · 'stat:@aimee' = celle de la mannequin · '*' = tous les métiers
  //  · statBonus.stat : une stat, ou '@aimee' / '@detestee' (selon le caractère de la mannequin) · statBonus2 : second bonus éventuel
  //  · theme : métiers de la 3ᵉ condition de déblocage (objectifs générés par mannequin : stat de la tenue, caractère, thème)
  //  · base : donnée à toutes les mannequins · toujours : toujours disponible (hors quota de rareté) · diff : difficulté des objectifs (0-3)
  const TENUES_DEFAUT = [
    { id: 'lingerie', gen: 2, name: 'Lingerie',        icon: '🎀', color: '#E58BB3', minRarity: 'common', base: true, diff: 1, cibles: ['stat:@aimee'], gainPct: 15, statBonus: { stat: '@aimee', pct: 12 },
      theme: ['pinup', 'boudoir'], conditions: [] },
    { id: 'robe-ete', gen: 2, name: "Robe d'été",      icon: '🌸', color: '#F3A6C8', minRarity: 'common', diff: 0, cibles: ['stat:charme'],     gainPct: 15, statBonus: { stat: 'charme', pct: 10 },
      theme: ['shooting', 'court'], conditions: [] },
    { id: 'maillot',  gen: 2, name: 'Maillot de bain', icon: '🏖️', color: '#5BB5C9', minRarity: 'common', diff: 1, cibles: ['stat:sensualite'], gainPct: 15, statBonus: { stat: 'sensualite', pct: 10 },
      theme: ['maillot', 'pinup'], conditions: [] },
    { id: 'etudiante', gen: 2, name: "Tenue d'étudiante", icon: '🎒', color: '#9CC7F2', minRarity: 'common', diff: 0, cibles: ['stat:candeur'], gainPct: 15, statBonus: { stat: 'candeur', pct: 10 },
      theme: ['defile', 'parfum'], conditions: [] },
    { id: 'fantasy',  gen: 2, name: 'Costume fantasy', icon: '🧚', color: '#8F7BE0', minRarity: 'common', diff: 2, cibles: ['stat:audace'],     gainPct: 15, statBonus: { stat: 'audace', pct: 10 },
      theme: ['suspense', 'burlesque', 'cascade'], conditions: [] },
    { id: 'business', gen: 2, name: 'Tailleur chic',   icon: '💼', color: '#A9BCC6', minRarity: 'common', diff: 2, cibles: ['stat:malice'],     gainPct: 15, statBonus: { stat: 'malice', pct: 10 },
      theme: ['repas', 'interview', 'vip'], conditions: [] },
    { id: 'sport',    gen: 2, name: 'Tenue de sport',  icon: '🏃', color: '#8FD0B0', minRarity: 'common', diff: 1, cibles: ['stat:endurance'],  gainPct: 15, statBonus: { stat: 'endurance', pct: 10 },
      theme: ['fitness', 'clip', 'cabaret'], conditions: [] },
    { id: 'sublimation', gen: 2, name: 'Sublimation', icon: '✦', color: '#F2D58A', minRarity: 'common', noTirage: true, toujours: true, cibles: ['*'], gainPct: 20,
      statBonus: { stat: '@aimee', pct: 15 }, statBonus2: { stat: '@detestee', pct: 15 },
      conditions: [{ type: 'subl', valeur: 12 }] },
  ];
  /** Nombre maximum de tenues « tirées » (hors Sublimation) selon la rareté de la mannequin. Ajustable mannequin par mannequin (fiche admin). */
  const TENUES_MAX = { common: 2, uncommon: 3, rare: 4, epic: 5, legendary: 6, mythic: 7 };
  const _clone = o => JSON.parse(JSON.stringify(o));
  const rarIdx = r => Math.max(0, RAR_ORDER.indexOf(r));
  /** Disponibilité de base d'une tenue selon la rareté */
  const tenueAuto = (rarity, t) => rarIdx(rarity) >= rarIdx(t.minRarity);
  /** Configuration effective d'une tenue pour un personnage (quota de rareté + surcharges de la fiche). */
  function tenueEff(char, t, auto) {
    const o = (char && char.tenues && char.tenues[t.id]) || {};
    const mode = t.exclusive ? 'on' : (o.mode || 'auto');
    const dAuto = t.toujours ? true : (auto ? auto.has(t.id) : tenueAuto(char && char.rarity, t));
    return {
      def: t, mode,
      dispo: mode === 'on' || (mode === 'auto' && dAuto),
      image: (t.exclusive ? t.image : o.image) || '',
      gainPct: o.gainPct != null ? o.gainPct : t.gainPct,
      statBonus: o.statBonus !== undefined ? o.statBonus : (t.statBonus || null),
      statBonus2: t.statBonus2 || null,
      conditions: o.conditions || t.conditions || [],
      cibles: t.cibles || [],
      surcharge: { gain: o.gainPct != null, stat: o.statBonus !== undefined, cond: !!o.conditions },
    };
  }
  const _hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const _statDe = (s, k) => s === '@aimee' ? (k ? k.aimee : 'charme') : s === '@detestee' ? (k ? k.detestee : 'charme') : s;
  /** Tenues « de base » d'une mannequin : Lingerie + la tenue de sa stat aimée, puis au hasard (stable) jusqu'au quota de sa rareté. */
  function tenuesAuto(char, globales) {
    const set = new Set(); const max = TENUES_MAX[char && char.rarity] || 2; const k = char ? of(char) : null;
    const pool = (globales || []).filter(t => !t.exclusive && !t.toujours && tenueAuto(char && char.rarity, t));
    pool.filter(t => t.base).forEach(t => { if (set.size < max) set.add(t.id); });
    const aim = k && pool.find(t => !t.base && t.statBonus && t.statBonus.stat === k.aimee); if (aim && set.size < max) set.add(aim.id);
    pool.filter(t => !set.has(t.id)).sort((x, y) => _hash((char && char.id) + ':' + x.id) - _hash((char && char.id) + ':' + y.id)).forEach(t => { if (set.size < max) set.add(t.id); });
    return set;
  }
  function tenuesDe(char, globales) {
    const auto = tenuesAuto(char, globales);
    return (globales || []).concat((char && char.tenuesExclusives) || []).map(t => tenueEff(char, t, auto));
  }
  const _cibleLabel = (cb) => {
    if (cb === '*') return 'Tous les métiers';
    if (String(cb).startsWith('stat:')) { const x = cb.slice(5); return x === '@aimee' ? 'Métiers de sa stat aimée' : 'Métiers de ' + (STAT_LABEL[x] || x); }
    const A = window.CWAgence;
    if (String(cb).startsWith('fam:')) { const f = A && A.FAMILLES[cb.slice(4)]; return f ? `${f.icon} ${f.name}` : cb; }
    const m = A && A.METIER_BY_ID && A.METIER_BY_ID[cb]; return m ? m.name : cb;
  };
  function condLabel(k) {
    switch (k.type) {
      case 'metier':   return `Réussir « ${_cibleLabel(k.cible)} » ${k.n} fois`;
      case 'stat':     return `${STAT_LABEL[k.stat]} ≥ ${k.valeur}${k.unite === 'pct' ? ' % du cap' : ''}`;
      case 'niveau':   return `Niveau ${k.valeur}`;
      case 'affinite': return `Affinité niveau ${k.valeur}`;
      case 'agence':   return `Agence niveau ${k.valeur}`;
      case 'subl':     return `Sublimation niveau ${k.valeur}`;
      default: return '?';
    }
  }

  // ─── Illustrations (viewBox 24×24, trait) ───
  const G = {
    crown:'<path d="M4 18l-1-10 5 4 4-8 4 8 5-4-1 10z" fill="currentColor" fill-opacity=".25"/>',
    gem:'<path d="M12 3l7 6-7 12L5 9z M5 9h14 M9 9l3 12 M15 9l-3 12"/>',
    quill:'<path d="M5 20c2-8 8-14 15-15-1 8-7 14-15 15z M5 20L14 11"/>',
    star:'<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8-6.1-3.4-6.1 3.4 1.4-6.8L2.2 9.1l6.9-.8z" fill="currentColor" fill-opacity=".25"/>',
    butterfly:'<path d="M12 6v13 M12 11C9 3 2 5 4 11c1 4 6 4 8 0 M12 11c3-8 10-6 8 0-1 4-6 4-8 0 M10 5L8 3 M14 5l2-2"/>',
    moon:'<path d="M17 4a8.5 8.5 0 1 0 3 13A9 9 0 0 1 17 4z" fill="currentColor" fill-opacity=".25"/><circle cx="17" cy="7" r="1" fill="currentColor"/>',
    drop:'<path d="M12 3C8 9 6 12 6 15a6 6 0 0 0 12 0c0-3-2-6-6-12z" fill="currentColor" fill-opacity=".25"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    hanger:'<path d="M12 8V6.5a2 2 0 1 0-2-2 M12 8L3 16h18z" fill="currentColor" fill-opacity=".2"/>',
    flame:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z" fill="currentColor" fill-opacity=".25"/>',
    cloud:'<path d="M7 18a4 4 0 0 1 0-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1 0 7z" fill="currentColor" fill-opacity=".2"/>',
    leaf:'<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z M5 19L14 10" fill="currentColor" fill-opacity=".2"/>',
    wings:'<ellipse cx="12" cy="4" rx="3.5" ry="1.3"/><path d="M12 9c-3-3-7-3-9 0 2 0 3 1 3 3 2-1 4-1 6 2 M12 9c3-3 7-3 9 0-2 0-3 1-3 3-2-1-4-1-6 2 M12 9v11"/>',
    flower:'<circle cx="12" cy="6" r="3"/><circle cx="18" cy="10.5" r="3"/><circle cx="16" cy="17.5" r="3"/><circle cx="8" cy="17.5" r="3"/><circle cx="6" cy="10.5" r="3"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
    dove:'<path d="M3 15c4 1 7-1 9-6 1 3 4 4 9 3-2 4-5 7-9 7-3 0-6-1-9-4z M12 9l1-5" fill="currentColor" fill-opacity=".2"/>',
    cup:'<path d="M4 10h13v3a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z M17 11h1.5a2 2 0 0 1 0 4H17 M8 4c0 2 2 2 2 4 M12 4c0 2 2 2 2 4"/>',
    bolt:'<path d="M13 2L5 14h6l-1 8 9-13h-6z" fill="currentColor" fill-opacity=".25"/>',
    hat:'<path d="M3 16h18 M6 16V8h12v8 M6 12h12"/>',
    bow:'<path d="M6 4c9 2 9 14 0 16 M6 4v16 M6 12h14 M16 8.5l4 3.5-4 3.5"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor" fill-opacity=".3"/>',
    spark:'<path d="M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z" fill="currentColor" fill-opacity=".25"/>',
    fox:'<path d="M3 4l5 4h8l5-4v9l-9 8-9-8z" fill="currentColor" fill-opacity=".2"/><circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/><path d="M11 16h2"/>',
    wink:'<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1" fill="currentColor"/><path d="M14 10h3 M8 14c2 3 6 3 8 0"/>',
    wand:'<path d="M4 20L15 9 M17 3l1.2 2.8L21 7l-2.8 1.2L17 11l-1.2-2.8L13 7l2.8-1.2z" fill="currentColor" fill-opacity=".2"/>',
    pawn:'<circle cx="12" cy="7" r="3"/><path d="M10 10l-1 5h6l-1-5 M7 20h10 M8 15l-1 5 M16 15l1 5"/>',
    clover:'<circle cx="9" cy="9" r="3.2"/><circle cx="15" cy="9" r="3.2"/><circle cx="9" cy="15" r="3.2"/><circle cx="15" cy="15" r="3.2"/><path d="M12 12l5 9"/>',
    medal:'<path d="M8 3l4 7 4-7"/><circle cx="12" cy="15" r="5.5" fill="currentColor" fill-opacity=".2"/><path d="M12 12.5v5"/>',
    horns:'<path d="M8 20c0-6 0-10 4-12 M16 20c0-6 0-10-4-12 M8 13c-3 0-4-3-3-7 M16 13c3 0 4-3 3-7"/>',
    sword:'<path d="M5 19L17 7l3-4-1 4-4 3z M7 13l4 4 M3 21l3-3" fill="currentColor" fill-opacity=".15"/>',
    shoe:'<path d="M3 15l3-1 3-6 3 3h4c3 0 4 2 5 3v3H3z M3 19h18" fill="currentColor" fill-opacity=".15"/>',
    shield:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z M12 8v9" fill="currentColor" fill-opacity=".15"/>',
  };

  let _uid = 0;
  /** Emblème rond : fond dégradé à la couleur de la stat aimée, glyphe, petit médaillon de la stat détestée. */
  function emblem(id, size = 44) {
    const c = BY_ID[id]; if (!c) return '';
    const u = 'cwc' + (++_uid), bad = STAT_COLOR[c.detestee];
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" role="img" aria-label="${c.name}" style="flex-shrink:0;display:block">
<defs><radialGradient id="${u}" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="${c.color}"/><stop offset="1" stop-color="#14293A"/></radialGradient></defs>
<circle cx="24" cy="24" r="22" fill="url(#${u})" stroke="#E2C078" stroke-width="2"/>
<circle cx="24" cy="24" r="18.5" fill="none" stroke="#F4ECDD" stroke-opacity=".25"/>
<g transform="translate(9 9) scale(1.25)" fill="none" stroke="#F4ECDD" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" color="#F4ECDD">${G[c.glyph]}</g>
<circle cx="39" cy="39" r="6.2" fill="#14293A" stroke="${bad}" stroke-width="1.6"/><path d="M36.3 39h5.4" stroke="${bad}" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;
  }

  return { TENUES_DEFAUT, TENUES_MAX, tenuesAuto, statDe: _statDe, RAR_ORDER, RAR_LABEL, tenueAuto, tenueEff, tenuesDe, condLabel, cibleLabel: _cibleLabel, RARETES, stats, STATS, STAT_LABEL, STAT_COLOR, STAT_ICON, PASSIFS, BONUS, LIST, BY_ID, of, tagEffet, tagEffetDefaut, TAG_STATS, emblem };
})();
