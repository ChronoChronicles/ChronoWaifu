/**
 * ============================================================
 * UI.JS — Interface utilisateur du jeu
 * Gère tous les écrans : Collection, Équipe, Gacha, Combat, Catalogue
 * ============================================================
 */

'use strict';

const CWGameUI = (() => {

  // ─── ÉTAT UI ──────────────────────────────────────────────────────────────────
  let _currentScreen = 'collection';
  let _battle        = null;
  let _selectedLine  = null;       // ID de la lignée évolutive choisie en mode 'line'
  let _selectedArenaType = null;   // ID du type choisi en mode 'arena'
  let _equipCharId   = null;       // instanceId du perso sélectionné dans l'écran équip
  let _shopSelectedRarity = null;    // rareté choisie dans le salon d'une Maison (partagée entre les 4 vitrines)

  // Tri des listes de personnages (mémorisé indépendamment par écran)
  let _collectionSort   = 'name';
  let _collectionFilters = { search: '', rarity: '', type: '', statKey: 'level', statMin: '' };
  let _teamSort          = 'name';
  let _teamFilters       = { search: '', rarity: '', type: '', statKey: 'level', statMin: '' };
  let _equipSort         = 'name';   // tri du sélecteur de personnage (écran Équiper)
  let _equipSlotOpen     = null;     // slot actuellement ouvert dans le panneau inline (0/1/2 ou null)
  let _equipSlotSearch   = '';       // recherche texte dans le panneau inline de sélection de slot
  let _autoEquipResult   = null;     // résumé du dernier "Équipement auto" (affiché puis auto-effacé)
  let _autoEquipResultTimer = null;

  // Onglet d'équipement actif dans l'écran Équiper, et tri/filtre par onglet
  let _equipInvTab = 'atk';
  let _equipInvSort = { hp: 'name', atk: 'name', def: 'name', spd: 'name', accessory1: 'name', accessory2: 'name' };
  let _equipInvFilters = {
    hp:         { search: '', rarity: '', statKey: 'hp',  statMin: '' },
    atk:        { search: '', rarity: '', statKey: 'atk', statMin: '' },
    def:        { search: '', rarity: '', statKey: 'def', statMin: '' },
    spd:        { search: '', rarity: '', statKey: 'spd', statMin: '' },
    accessory1: { search: '', rarity: '', statKey: 'hp',  statMin: '' },
    accessory2: { search: '', rarity: '', statKey: 'hp',  statMin: '' },
  };
  let _equipUnequippedFilter = { hp: false, atk: false, def: false, spd: false, accessory1: false, accessory2: false }; // filtres "sans équipement" indépendants par catégorie

  const RARITY_ORDER  = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  const STAT_OPTIONS  = [
    { key: 'level', label: 'Niveau' },
    { key: 'hp',    label: 'PV' },
    { key: 'atk',   label: 'Charisme' },
    { key: 'def',   label: 'Prestance' },
    { key: 'spd',   label: 'Grace' },
  ];

  // Slots d'équipement : 3 emplacements fixes, dans l'ordre des index 0/1/2
  const EQUIP_SLOT_ORDER  = CWGameDatabase.EQUIP_SLOTS || ['weapon', 'armor', 'accessory'];
  const EQUIP_SLOT_LABELS = {
    hp: '👑 Tête', atk: '🧣 Épaule', def: '👗 Corps', spd: '👡 Pied',
    accessory1: '💍 Accessoire 1', accessory2: '💍 Accessoire 2',
  };
  // Icône seule par catégorie d'équipement — alignée sur les catégories de l'admin
  // (épées croisées / bouclier / bague), utilisée partout où un équipement doit
  // afficher un symbole automatique (ex: vignette dans le Shop).
  const EQUIP_SLOT_ICON = { weapon: '⚔️', armor: '🛡️', accessory: '💍' };

  
  
  
  
  
  
  
  const RARITY_LABELS_FR = {
    common: 'Commune', uncommon: 'Peu commune', rare: 'Rare',
    epic: 'Épique', legendary: 'Légendaire', mythic: 'Mythique',
  };

  // ─── INITIALISATION ──────────────────────────────────────────────────────────

  function init() {
    _renderNav();
    _bindNav();
    CWAudioSystem.init().then(() => CWAudioSystem.playGlobal());
    _bindMusicToggle();
    // Les navigateurs bloquent le son tant qu'il n'y a pas eu d'interaction :
    // on active donc le son (à 10%) dès le tout premier clic/touche/tap du joueur,
    // sans qu'il ait besoin de cliquer explicitement sur le bouton 🔊.
    const _autoEnableSound = (e) => {
      // Ne pas interférer si le joueur clique justement sur le bouton son / sa popup
      // de volume : son propre gestionnaire de clic sait déjà activer le son correctement.
      if (e.target.closest && e.target.closest('#music-toggle, #volume-popup')) return;
      CWAudioSystem.enableSound();
      _updateMusicToggle();
    };
    document.addEventListener('pointerdown', _autoEnableSound, { once: true });
    document.addEventListener('keydown',     _autoEnableSound, { once: true });
    showScreen('hub');
    _startResourceTicker();
    _initPlayerMenu();
    _refreshAvatarDisplays(); // affiche l'avatar sauvegardé dès le démarrage (pas seulement à l'ouverture du menu)

    CWGameState.checkDailyQuests();

    const player = CWGameState.getPlayer();
    const tutorialDone = player.tutorialDone;

    if (!tutorialDone) {
      // Première ouverture : écran titre → tutoriel → récompenses connexion
      (window.CWTitle ? (cb => cb()) : _showTitleScreen)(() => {
        if (window.CWPrologue) {
          // Nouvelle intro : histoire → nom → lettre → premières mannequins → agence
          CWPrologue.start(() => { showScreen('agence'); _updateHUD(); _launchDailyRewards(); });
        } else {
          showScreen('agence'); _launchDailyRewards();
        }
      });
    } else {
      // Joueur connu : récompenses de connexion directement
      _launchDailyRewards();
    }

    CWGameState.subscribe((event, data) => {
      _onStateChange(event, data);
    });
  }

  function _launchDailyRewards() {
    const claimableCycles = CWGameState.getDailyLoginClaimable?.() || [];
    if (claimableCycles.length > 0) {
      setTimeout(() => {
        claimableCycles.forEach(info => {
          _enqueueAnimation(() => new Promise(resolve => _showDailyLoginClaimPopup(info, resolve)));
        });
      }, 400);
    }
  }

  // ─── ÉCRAN TITRE ─────────────────────────────────────────────────────────────

  function _showTitleScreen(onStart) {
    const state  = CWGameState.get();
    const tplMsg = state.config.tutorial?.welcomeMessage || 'Le Nexus s\'efface. Une agence peut encore le sauver.';

    const el = document.getElementById('title-screen');
    const tagEl = document.getElementById('title-tagline');
    const btn = document.getElementById('title-start-btn');
    if (!el) { onStart?.(); return; }

    if (tagEl) tagEl.textContent = tplMsg;
    el.style.display = 'flex';

    btn?.addEventListener('click', () => {
      el.style.transition = 'opacity 400ms';
      el.style.opacity    = '0';
      setTimeout(() => { el.style.display = 'none'; onStart?.(); }, 400);
    }, { once: true });
  }

  
  
  let _tutorialCharDefs = null;
  
  
  
  /** Branche le bouton flottant de musique (présent une seule fois dans le DOM, jamais recréé) */
  function _bindMusicToggle() {
    const btn    = document.getElementById('music-toggle');
    const popup  = document.getElementById('volume-popup');
    const slider = document.getElementById('volume-slider');
    const valEl  = document.getElementById('volume-value');
    if (!btn) return;
    _updateMusicToggle();

    // Clic sur le bouton : mute/unmute + afficher/masquer la popup volume
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      CWAudioSystem.toggleMute();
      _updateMusicToggle();
      if (popup) popup.classList.toggle('open');
    });

    // Slider de volume
    if (slider) {
      slider.addEventListener('input', () => {
        const vol = parseInt(slider.value) / 100;
        CWAudioSystem.setVolume(vol);
        if (valEl) valEl.textContent = `${slider.value}%`;
        // Si on monte le volume et qu'on était muet, réactiver
        if (vol > 0 && CWAudioSystem.isMuted()) {
          CWAudioSystem.toggleMute();
          _updateMusicToggle();
        }
      });
    }

    // Fermer la popup si on clique ailleurs
    document.addEventListener('click', (e) => {
      if (popup && popup.classList.contains('open') && !popup.contains(e.target) && e.target !== btn) {
        popup.classList.remove('open');
      }
    });
  }

  /** Met à jour l'icône et l'état visuel du bouton musique selon l'état coupé/actif */
  function _updateMusicToggle() {
    const btn = document.getElementById('music-toggle');
    if (!btn) return;
    const muted = CWAudioSystem.isMuted();
    btn.textContent = muted ? '🔇' : '🔊';
    btn.classList.toggle('is-on', !muted);
  }

  function _onStateChange(event, data) {
    if (event === 'configChanged') {
      _refreshAllScreenBackgrounds();
    }

    // ── Évolution : l'affichage est entièrement géré par les appelants (combat,
    // utilisation d'objet) via _showEvolutionShowcase, qui passe par la file
    // d'animations commune. On ne déclenche plus rien ici directement, pour
    // éviter un double affichage et toute superposition.
    if (event === 'evolved') {
      return;
    }

    // ── Montée de niveau du JOUEUR : grosse animation plein écran, mise en file
    // pour ne jamais se superposer à une autre animation (évolution, etc.) ──────
    if (event === 'playerLevelUp') {
      _enqueueAnimation(() => new Promise(resolve => _showPlayerLevelUpShowcase(data, resolve)));
    }

    _updateHUD();
    if (_currentScreen === 'catalogue') renderCatalogue();
  }

  // ─── FILE D'ANIMATIONS PLEIN ÉCRAN (séquencées) ──────────────────────────────
  // Toute "grosse" animation plein écran (évolution, montée de niveau joueur, et
  // toute autre à venir) passe par cette file commune : elles se jouent une par
  // une, jamais simultanément, même si plusieurs évènements arrivent au même
  // moment (ex: un combat qui fait évoluer 2 créatures ET monter le joueur de
  // niveau au même instant).

  let _animQueue = [];
  let _animBusy  = false;

  // ── Queue spécifique aux animations de combat ──────────────────────────────
  // Distincte de la queue principale pour ne pas bloquer les popups de niveau/évolution.
  // Chaque animation de combat appelle _combatAnimDone() quand elle est terminée.
  let _combatAnimQueue = [];
  let _combatAnimBusy  = false;

  
  
  
  
  /**
   * Ajoute une animation plein écran à la file d'attente commune.
   * @param {Function} taskFn - () => Promise<void> ; doit se résoudre une fois
   *   l'animation entièrement fermée (clic ou délai automatique).
   */
  function _enqueueAnimation(taskFn) {
    _animQueue.push(taskFn);
    _runAnimQueue();
  }

  function _runAnimQueue() {
    if (_animBusy || _animQueue.length === 0) return;
    _animBusy = true;
    const taskFn = _animQueue.shift();
    Promise.resolve(taskFn()).then(() => {
      _animBusy = false;
      _runAnimQueue();
    });
  }

  // ─── FONDS D'ÉCRAN PERSONNALISÉS ─────────────────────────────────────────────
  // Une image hébergée (URL) par écran, définie depuis l'admin (config.backgrounds).
  // Appliquée en fond de l'écran concerné avec un léger voile sombre pour
  // conserver la lisibilité du contenu par-dessus.

  function _screenElForBg(screenId) {
    if (screenId === 'hub') return document.getElementById('screen-hub');
    if (screenId === 'combat-select') return document.getElementById('screen-combat-select');
    return document.getElementById(`screen-${screenId}`);
  }

  function _applyScreenBackground(screenId) {
    const el = _screenElForBg(screenId);
    if (!el) return;
    const bgCfg = CWGameState.get().config.backgrounds || {};
    const url = bgCfg[screenId];
    if (url) {
      el.style.backgroundImage = `linear-gradient(180deg, rgba(9,4,15,.6), rgba(9,4,15,.8)), url("${url}")`;
      el.style.backgroundSize = 'cover';
      el.style.backgroundPosition = 'center';
      el.style.backgroundRepeat = 'no-repeat';
    } else {
      el.style.backgroundImage = '';
      el.style.backgroundSize = '';
      el.style.backgroundPosition = '';
      el.style.backgroundRepeat = '';
    }
  }

  /** Réapplique le fond d'écran courant (et celui de la sélection combat) — utilisé après une modification en admin */
  function _refreshAllScreenBackgrounds() {
    const bgCfg = CWGameState.get().config.backgrounds || {};
    Object.keys(bgCfg).forEach(screenId => _applyScreenBackground(screenId));
  }

  
  function _renderNav() {
    const nav = document.getElementById('main-nav');
    if (!nav) return;
    nav.className = 'app-nav-new';
    nav.innerHTML = `
      <div class="nav-new-btn active" data-screen="hub">
        <span class="nav-ico">🏢</span><span class="nav-lbl">BUREAU</span>
      </div>
      <div class="nav-new-btn" data-screen="catalogue">
        <span class="nav-ico">🗂️</span><span class="nav-lbl">COLLECTION</span>
      </div>
      <!-- Débranchés pour la refonte des menus : Collection, Équipe, Combat, Affinités, Shop, Plus (voir sauvegarde ui.bak2) -->
    `;

    // Bouton Affinités — remplace le Contrat (Gacha), même condition de déblocage
    const gachaBtn = document.getElementById('nav-gacha-btn');
    const gachaUnlocked = CWGameState.isFeatureUnlocked?.('gacha') ?? true;
    if (!gachaUnlocked && gachaBtn) {
      gachaBtn.style.opacity = '.45';
      gachaBtn.title = 'Disponible au Chapitre 2, Stage 5';
    }
    gachaBtn?.addEventListener('click', () => {
      if (!CWGameState.isFeatureUnlocked?.('gacha')) {
        _showToast('🔒 Affinités disponibles au Chapitre 2, Stage 5', 'info');
        return;
      }
      showScreen('affinity');
      _setNavActive('affinity');
    });

    // Afficher/masquer le badge verrou sur la zone gacha du hub
    const lockBadge = document.getElementById('hub-gacha-lock');
    if (lockBadge) lockBadge.style.display = gachaUnlocked ? 'none' : 'flex';

    // Bouton Shop — verrouillé selon la même condition que le Gacha
    const shopBtn = document.getElementById('nav-shop-btn');
    const shopUnlocked = CWGameState.isFeatureUnlocked?.('shop') ?? true;
    if (!shopUnlocked && shopBtn) {
      shopBtn.style.opacity = '.45';
      shopBtn.title = 'Disponible au Chapitre 2, Stage 5';
    }

    // Hub zones
    document.querySelectorAll('.hub-zone').forEach(z => {
      z.addEventListener('click', () => {
        const t = z.dataset.target;
        if (t === 'gacha' && !CWGameState.isFeatureUnlocked?.('gacha')) {
          _showToast('🔒 Le Gacha se déverrouille au Chapitre 2, Stage 5', 'info');
          return;
        }
        showScreen(t);
      });
    });

    // Boutons nav
    nav.querySelectorAll('.nav-new-btn[data-screen]').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = btn.dataset.screen;
        if (s === 'hub')       { showScreen('hub');        _setNavActive('hub');        return; }
        if (s === 'catalogue') { showScreen('catalogue');  _setNavActive('catalogue');  return; }
        if (s === 'collection'){ showScreen('collection'); _setNavActive('collection'); return; }
        if (s === 'team-hub')  { showScreen('team-hub');  _setNavActive('team-hub');  return; }
        if (s === 'shop') {
          if (!CWGameState.isFeatureUnlocked?.('shop')) {
            _showToast('🔒 Shop disponible au Chapitre 2, Stage 5', 'info');
            return;
          }
          showScreen('shop'); _setNavActive('shop'); return;
        }
      });
    });

    // Bouton combat

    // Bouton Plus
    document.getElementById('nav-plus-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const m = document.getElementById('plus-menu');
      if (m) m.classList.toggle('open');
    });
    document.querySelectorAll('#plus-menu .plus-item').forEach(item => {
      item.addEventListener('click', () => {
        const t = item.dataset.target;
        document.getElementById('plus-menu')?.classList.remove('open');
        showScreen(t); _setNavActive(t);
      });
    });
    document.addEventListener('click', () => {
      document.getElementById('plus-menu')?.classList.remove('open');
    });

    // Bouton retour écran combat-select
    document.getElementById('cs-back-btn')?.addEventListener('click', () => {
      showScreen('hub');
    });
  }

  function _setNavActive(screenId) {
    document.querySelectorAll('.nav-new-btn').forEach(b => b.classList.remove('active'));
    const map = { hub:'hub', team:'team-hub', 'team-hub':'team-hub', shop:'shop' };
    const target = map[screenId];
    if (target) {
      document.querySelector(`.nav-new-btn[data-screen="${target}"]`)?.classList.add('active');
    }
  }

  
  function _bindNav() {
    document.getElementById('main-nav')?.addEventListener('click', e => {
      const btn = e.target.closest('.nav-btn');
      if (btn) showScreen(btn.dataset.screen);
    });
  }

  function showScreen(screenId) {
    // Combat en cours : impossible de changer d'écran tant qu'il n'est pas terminé
    _currentScreen = screenId;
    if (screenId === 'hub') { try { const st = CWAgence.catalogueStats(); const p = Math.round(st.pct || 0); const t = document.getElementById('hub-cat-stat'); if (t) t.textContent = `${p} % complété · ${st.mannequins.got}/${st.mannequins.total} mannequins`; const bar = document.getElementById('hub-cat-bar'); if (bar) bar.style.width = p + '%';
        try { const d = document.getElementById('hub-def-stat'), db = document.getElementById('hub-defile-btn'); if (d && window.CWDefileUI) { const ok = CWDefileUI.ouvert(); d.textContent = !ok ? `🔒 Niveau ${CWDefileUI.NIV_REQUIS} de l\u2019agence` : CWDefileUI.dejaFait() ? 'Déjà défilé cette semaine' : 'Un duel de mannequins contre une agence rivale'; if (db) db.style.opacity = ok ? '' : '.6'; } } catch (e) {}
        const ag = document.getElementById('hub-ag-stat'); if (ag) ag.textContent = `Semaine ${CWAgence.ensure().semaine} · planning, équipe, casting, clients, rivales…`; } catch (e) {} }

    // Restaurer la navigation (peut avoir été masquée par un combat précédent)
    const navEl = document.getElementById('main-nav');
    if (navEl) navEl.style.display = '';
    document.getElementById('plus-menu')?.classList.remove('open');

    // Masquer TOUS les écrans
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-hub')?.classList.remove('active');
    document.getElementById('screen-combat-select')?.classList.remove('active');

    if (screenId === 'hub') {
      document.getElementById('screen-hub')?.classList.add('active');
      _setNavActive('hub');
      _updateHUD();
      _applyScreenBackground('hub');
      return;
    }

    const el = document.getElementById(`screen-${screenId}`);
    if (el) el.classList.add('active');
    _applyScreenBackground(screenId);

    // Les écrans du Défilé gèrent eux-mêmes la musique de combat — ne jamais
    // la couper ici en relançant la musique globale par défaut.
    const DEFILE_SCREENS = ['defile', 'casting'];
    if (!DEFILE_SCREENS.includes(screenId)) {
      CWAudioSystem.playGlobal();
    }

    const renderers = {
      catalogue:        renderCatalogue,
      defile:           () => window.CWDefileUI && CWDefileUI.render(),
      casting:          () => window.CWCastingUI && CWCastingUI.render(),
      agence:           () => window.CWAgenceUI && CWAgenceUI.render(),
    };
    renderers[screenId]?.();
    _setNavActive(screenId);
    _updateHUD();
  }

  // ─── HUD (RESSOURCES) ─────────────────────────────────────────────────────────

  function _updateHUD() {
    CWGameState.regenEnergy();
    const player = CWGameState.getPlayer();
    const cfg    = CWGameState.getConfig();
    const hud    = document.getElementById('hud');
    const infoBar = document.getElementById('player-info-bar');
    if (!hud) return;

    if (infoBar) {
      const xpCurrent = Math.floor(player.experience || 0);
      const xpNeeded  = CWGameDatabase.xpForPlayerLevel(player.level + 1, cfg.playerLevel);
      const xpPct     = xpNeeded > 0 ? Math.min(100, Math.round((xpCurrent / xpNeeded) * 100)) : 0;
      infoBar.innerHTML = `
        <span class="player-info-name" title="${player.name}">${player.name}</span>
        <span class="player-info-level">Niv. ${player.level}</span>
        <div class="player-xp-bar-wrap" title="${xpCurrent} / ${xpNeeded} XP">
          <div class="player-xp-bar-fill" style="width:${xpPct}%"></div>
        </div>
      `;
    }

    // Bandeau d'indicateurs retiré (cristaux/énergie n'existent plus, $ et
    // victoires visibles ailleurs si besoin).
    hud.innerHTML = '';
    hud.style.display = 'none';
    _updateNavDots();
  }

  function _updateNavDots() {
    const player = CWGameState.getPlayer();
    const state  = CWGameState.get();
    const dq = player.dailyQuestState || {};
    const hasClaimable = (dq.activeQuestIds || []).some(qid => {
      const def = (state.dailyQuests || []).find(q => q.id === qid);
      return def && (dq.progress?.[qid] || 0) >= def.target && !dq.claimed?.[qid];
    });
    const ev = player.event?.current;
    const hasEventQuest = ev?.active && (ev.questConfig?.quests || []).some((q, i) =>
      (ev.questProgress?.[i] || 0) >= q.target && !ev.questClaimed?.[i]
    );
    const badge = document.getElementById('nav-combat-badge');
    if (badge) badge.style.display = ev?.active ? 'block' : 'none';
  }

  function _startResourceTicker() {
    setInterval(_updateHUD, 15000);
  }

  // ─── MODE HISTOIRE ───────────────────────────────────────────────────────────

  const NARRATIVE_STAGES = [1, 5, 8, 10];

  const STAGE_NARRATIVE_LABELS = {
    1:  { icon: '🌅', label: 'Découverte'    },
    5:  { icon: '🌀', label: 'Questionnement' },
    8:  { icon: '⚡', label: 'Compréhension'  },
    10: { icon: '🏁', label: 'Résolution'     },
  };

  let _storyCurrentChapter = 0; 
  
  
  
  
  let _storyPendingStage = null;

  let _playerMenuOpen = false;
  let _tutorialCombatEndCb = null;
  let _combatInProgress    = false;
  let _storyPostDialogue   = null;

  
  function _initPlayerMenu() {
    document.getElementById('player-avatar-btn')?.addEventListener('click', _openPlayerMenu);
    document.getElementById('pm-close-btn')?.addEventListener('click', _closePlayerMenu);
    document.getElementById('player-menu-backdrop')?.addEventListener('click', _closePlayerMenu);
    document.getElementById('pm-edit-name-btn')?.addEventListener('click', _editPlayerName);
    // Clic avatar large → aller sur l'onglet avatar
    document.getElementById('pm-avatar-wrap')?.addEventListener('click', () => _pmSwitchTab('avatar'));
    // Onglets
    document.querySelectorAll('.pm-tab').forEach(btn => {
      btn.addEventListener('click', () => _pmSwitchTab(btn.dataset.tab));
    });
  }

  function _pmSwitchTab(tabId) {
    document.querySelectorAll('.pm-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('.pm-tab-content').forEach(c => c.classList.toggle('active', c.id === `pm-tab-${tabId}`));
    if (tabId === 'avatar') _renderAvatarGrid();
  }

  function _openPlayerMenu() {
    _playerMenuOpen = true;
    document.getElementById('player-menu')?.classList.add('open');
    document.getElementById('player-menu-backdrop')?.classList.add('open');
    _renderPlayerMenu();
  }

  function _closePlayerMenu() {
    _playerMenuOpen = false;
    document.getElementById('player-menu')?.classList.remove('open');
    document.getElementById('player-menu-backdrop')?.classList.remove('open');
  }

  function _renderPlayerMenu() {
    const state  = CWGameState.get();
    const player = state.player;
    const stats  = player.stats || {};
    const cfg    = state.config;

    // Nom & niveau
    document.getElementById('pm-player-name').textContent = player.name || 'Joueuse';
    document.getElementById('pm-player-level').textContent = `Niveau ${player.level || 1}`;

    // Avatar
    _refreshAvatarDisplays();

    // ── Stats ────────────────────────────────────────────────────────────────
    const winRate = stats.totalBattles > 0
      ? Math.round((stats.totalVictories / stats.totalBattles) * 100) : 0;
    const ownedCount   = (player.collection || []).length;
    const galleryEntries = Object.keys(player.catalogue || {}).length;
    const catalogueTotal = (state.characters||[]).length; // toutes formes confondues, comme la Galerie
    const tourneeWorld    = player.story?.world    || 1;
    const tourneeSubLevel = player.story?.subLevel || 0;
    const tourneePerWorld = cfg.combat?.story?.subLevelsPerWorld || 25;

    // Bonus joueur total
    const bonusInfo = CWGameState.getPlayerStatBonus?.() || { bonus: 0, detail: [] };
    // Détail par clé de compteur, pour retrouver rapidement la progression de chacun
    const bonusByKey = {};
    (bonusInfo.detail || []).forEach(d => { bonusByKey[d.key] = d; });

    // Construit la barre de progression HTML vers le prochain palier de bonus de
    // stat, ET le nombre de points déjà gagnés grâce à CET item précis.
    const _progressBarHtml = (bonusKey) => {
      const d = bonusByKey[bonusKey];
      if (!d || !d.every) return '';
      const progress   = d.count % d.every;
      const pct        = Math.round((progress / d.every) * 100);
      const remaining  = d.every - progress;
      return `
        <div class="pm-stat-progress">
          <div class="pm-stat-progress-bar"><div class="pm-stat-progress-fill" style="width:${pct}%"></div></div>
          <div class="pm-stat-progress-label">${remaining} avant +1 aux stats — <strong>+${d.points}</strong> gagnés au total</div>
        </div>`;
    };

    // Carte dédiée au bonus par niveau joueur (jauge = XP vers le prochain niveau)
    const _levelBonusHtml = () => {
      const d = bonusByKey['playerLevel'];
      if (!d) return '';
      const pct = d.xpForNext ? Math.round((d.xpCurrent / d.xpForNext) * 100) : 0;
      return `
        <div class="pm-stat-progress">
          <div class="pm-stat-progress-bar"><div class="pm-stat-progress-fill" style="width:${pct}%"></div></div>
          <div class="pm-stat-progress-label">${d.xpRemaining.toLocaleString('fr-FR')} XP avant le niveau ${d.count + 1} — <strong>+${d.points}</strong> gagnés au total</div>
        </div>`;
    };

    const statCards = [
      // Carte bonus en pleine largeur en tête
      { label: '✨ Bonus stats (toutes)', value: `+${bonusInfo.bonus}`, highlight: true, full: true },
      { label: '👑 Niveau joueur',        value: `Niv. ${player.level || 1}`, highlight: true, progress: _levelBonusHtml() },
      { label: '🎭 Recrutées',            value: (stats.totalCaptures||0).toLocaleString('fr-FR'),    highlight: false, progress: _progressBarHtml('captures') },
      { label: '✨ Évolutions',           value: (stats.totalEvolutions||0).toLocaleString('fr-FR'), highlight: false, progress: _progressBarHtml('evolutions') },
      { label: '⭐ Sublimation',          value: (stats.totalAwakenings||0).toLocaleString('fr-FR'), highlight: false, progress: _progressBarHtml('awakenings') },
      { label: '🌸 Galerie',              value: `${galleryEntries} / ${catalogueTotal}`,             highlight: galleryEntries===catalogueTotal, progress: _progressBarHtml('galleryEntries') },
      { label: '💵 $ gagnés',             value: (stats.totalGoldEarned||0).toLocaleString('fr-FR'), highlight: false, progress: _progressBarHtml('goldEarned') },
      { label: '🎬 Réputation gagnée',    value: (stats.totalReputationEarned||0).toLocaleString('fr-FR'), highlight: false, progress: _progressBarHtml('reputationEarned') },
      { label: '💫 Aura totale',          value: (CWGameState.getPlayerAuraScoreTotal?.()||0).toLocaleString('fr-FR'), highlight: true, progress: _progressBarHtml('scoreTotal') },
      { label: '💃 Défilés',              value: (stats.totalDefiles||0).toLocaleString('fr-FR'), highlight: false, progress: _progressBarHtml('defiles') },
      { label: '🏆 Défilés Remportés',    value: (stats.totalDefilesWon||0).toLocaleString('fr-FR'), highlight: false, progress: _progressBarHtml('defilesWon') },
      { label: '🎬 Tournages Remportés',  value: (stats.totalPassagesWon||0).toLocaleString('fr-FR'), highlight: false, progress: _progressBarHtml('passagesWon') },
      { label: '🌟 Popularité',           value: (stats.totalPopularity||0).toLocaleString('fr-FR'), highlight: true, progress: _progressBarHtml('popularity') },
    ];
    const statsEl = document.getElementById('pm-stats-grid');
    if (statsEl) statsEl.innerHTML = statCards.map(s => `
      <div class="pm-stat-card${s.highlight?' highlight':''}${s.full?' pm-stat-full':''}">
        <div class="pm-stat-label">${s.label}</div>
        <div class="pm-stat-value">${s.value}</div>
        ${s.progress || ''}
      </div>`).join('');

    // ── Son ──────────────────────────────────────────────────────────────────
    const audioCfg = cfg.audio || {};
    const isMuted  = CWAudioSystem.isMuted?.() ?? false;
    const soundEl  = document.getElementById('pm-sound-controls');
    if (soundEl) soundEl.innerHTML = `
      <div class="pm-sound-row">
        <span class="pm-sound-label">🎵 Musique de fond</span>
        <button class="pm-toggle-btn${!isMuted?' active':''}" id="pm-btn-music" onclick="CWGameUI._pmToggleMusic()">
          ${!isMuted ? '🔊 Activée' : '🔇 Désactivée'}
        </button>
      </div>
      <div class="pm-sound-row">
        <span class="pm-sound-label">Volume musique</span>
        <input type="range" class="pm-sound-slider" id="pm-vol-music" min="0" max="100"
          value="${Math.round((audioCfg.musicVolume ?? 0.7)*100)}"
          oninput="CWGameUI._pmSetMusicVol(this.value)">
        <span id="pm-vol-music-lbl" style="font-size:.72rem;color:#888;min-width:32px">${Math.round((audioCfg.musicVolume??0.7)*100)}%</span>
      </div>
      <div class="pm-sound-row">
        <span class="pm-sound-label">🔔 Effets sonores</span>
        <button class="pm-toggle-btn${audioCfg.sfxEnabled!==false?' active':''}" id="pm-btn-sfx" onclick="CWGameUI._pmToggleSfx()">
          ${audioCfg.sfxEnabled!==false ? '🔊 Activés' : '🔇 Désactivés'}
        </button>
      </div>
      <div class="pm-sound-row">
        <span class="pm-sound-label">Volume effets</span>
        <input type="range" class="pm-sound-slider" id="pm-vol-sfx" min="0" max="100"
          value="${Math.round((audioCfg.sfxVolume ?? 0.8)*100)}"
          oninput="CWGameUI._pmSetSfxVol(this.value)">
        <span id="pm-vol-sfx-lbl" style="font-size:.72rem;color:#888;min-width:32px">${Math.round((audioCfg.sfxVolume??0.8)*100)}%</span>
      </div>
    `;

    // ── Préférences ───────────────────────────────────────────────────────────
    const prefsEl = document.getElementById('pm-prefs');
    if (prefsEl) prefsEl.innerHTML = `
      <div class="pm-pref-row">
        <div>
          <div class="pm-pref-label">🌙 Mode économie d'énergie</div>
          <div class="pm-pref-sub">Réduit les animations pour économiser la batterie</div>
        </div>
        <label class="pm-switch">
          <input type="checkbox" id="pm-pref-perf" ${player.prefs?.reducedMotion?'checked':''}
            onchange="CWGameUI._pmTogglePref('reducedMotion',this.checked)">
          <span class="pm-switch-slider"></span>
        </label>
      </div>
      <div class="pm-pref-row">
        <div>
          <div class="pm-pref-label">⚡ Afficher les coûts d'énergie</div>
          <div class="pm-pref-sub">Montre le coût en énergie sur chaque bouton de combat</div>
        </div>
        <label class="pm-switch">
          <input type="checkbox" id="pm-pref-energy" ${player.prefs?.showEnergyCost!==false?'checked':''}
            onchange="CWGameUI._pmTogglePref('showEnergyCost',this.checked)">
          <span class="pm-switch-slider"></span>
        </label>
      </div>
      <div class="pm-pref-row">
        <div>
          <div class="pm-pref-label">🔔 Notifications de quêtes</div>
          <div class="pm-pref-sub">Pastille rouge quand une quête est prête à réclamer</div>
        </div>
        <label class="pm-switch">
          <input type="checkbox" id="pm-pref-notif" ${player.prefs?.questNotifications!==false?'checked':''}
            onchange="CWGameUI._pmTogglePref('questNotifications',this.checked)">
          <span class="pm-switch-slider"></span>
        </label>
      </div>
    `;

    // ── Avatars disponibles ───────────────────────────────────────────────────
    _renderAvatarGrid();
  }

  function _refreshAvatarDisplays() {
    const player = CWGameState.getPlayer();
    const def    = player.avatarCharId ? CWGameState.getCharDef(player.avatarCharId) : null;

    const applyCombatCrop = (ringId, innerId) => {
      const ring = document.getElementById(ringId);
      if (!ring) return;
      if (def?.portrait) {
        const crop = def.combatCrop || CWGameDatabase.defaultCombatCrop();
        const cx = crop.cx ?? 50, cy = crop.cy ?? 38, r = Math.max(1, crop.r ?? 38);
        const w  = +(5000 / r).toFixed(2);
        const l  = +(50 - cx * 50 / r).toFixed(2);
        const t  = +(50 - cy * 50 / r).toFixed(2);
        ring.innerHTML = `<img src="${def.portrait}" alt="${def.name}"
          style="position:absolute;width:${w}%;height:${w}%;
                 left:${l}%;top:${t}%;max-width:none;max-height:none;
                 object-fit:cover;object-position:50% 0%;display:block">`;
      } else {
        ring.innerHTML = `<span class="${ringId==='player-avatar-ring'?'player-avatar-placeholder':'pm-avatar-inner'}" id="${innerId}">${def ? def.name.charAt(0) : '?'}</span>`;
      }
    };
    applyCombatCrop('player-avatar-ring', 'player-avatar-inner');
    applyCombatCrop('pm-avatar-large',    'pm-avatar-inner');
  }

  function _renderAvatarGrid() {
    const state   = CWGameState.get();
    const player  = state.player;
    const current = player.avatarCharId;
    const catalogue = player.catalogue || {};

    // Tous les personnages découverts dans la galerie (toutes évolutions),
    // triés comme le catalogue : par lignée puis par stade d'évolution
    const discovered = (state.characters || []).filter(def => catalogue[def.id]?.discovered);

    const el = document.getElementById('pm-avatar-grid');
    if (!el) return;
    if (!discovered.length) {
      el.innerHTML = '<p style="font-size:.78rem;color:#888;grid-column:1/-1;padding:12px 0">Invoque des personnages pour débloquer des avatars.</p>';
      return;
    }

    el.innerHTML = discovered.map(def => {
      const sel = def.id === current;
      let imgHtml;
      if (def.portrait) {
        const crop = def.combatCrop || CWGameDatabase.defaultCombatCrop();
        const cx = crop.cx ?? 50, cy = crop.cy ?? 38, r = Math.max(1, crop.r ?? 38);
        const w  = +(5000 / r).toFixed(2);
        const l  = +(50 - cx * 50 / r).toFixed(2);
        const t  = +(50 - cy * 50 / r).toFixed(2);
        imgHtml = `<img src="${def.portrait}" alt="${def.name}"
          style="position:absolute;width:${w}%;height:${w}%;
                 left:${l}%;top:${t}%;max-width:none;max-height:none;
                 object-fit:cover;object-position:50% 0%;display:block">`;
      } else {
        imgHtml = `<span class="pm-av-ph">${def.name.charAt(0)}</span>`;
      }
      return `<div class="pm-avatar-option${sel?' selected':''}"
                   onclick="CWGameUI._pmSelectAvatar('${def.id}')"
                   title="${def.name}">${imgHtml}</div>`;
    }).join('');
  }

  function _pmSelectAvatar(charId) {
    CWGameState.updatePlayer({ avatarCharId: charId });
    _refreshAvatarDisplays();
    _renderAvatarGrid();
  }

  function _editPlayerName() {
    const current = CWGameState.getPlayer().name || '';
    const input   = document.createElement('input');
    input.type    = 'text';
    input.value   = current;
    input.maxLength = 20;
    input.style.cssText = `
      font-family:var(--font-display); font-size:1.05rem; font-weight:800;
      background:rgba(167,139,250,.1); border:1px solid rgba(167,139,250,.4);
      border-radius:8px; padding:4px 10px; color:#e2d9f3;
      text-align:center; width:150px;
    `;
    const nameEl = document.getElementById('pm-player-name');
    if (!nameEl) return;
    nameEl.replaceWith(input);
    input.id = 'pm-player-name-input';
    input.focus(); input.select();
    const save = () => {
      const newName = input.value.trim() || current;
      CWGameState.updatePlayer({ name: newName });
      input.replaceWith(Object.assign(document.createElement('span'), {
        id: 'pm-player-name', className: 'pm-player-name', textContent: newName
      }));
      document.getElementById('pm-edit-name-btn')?.addEventListener('click', _editPlayerName);
    };
    input.addEventListener('blur', save);
    input.addEventListener('keydown', e => { if (e.key==='Enter') input.blur(); if (e.key==='Escape') { input.value=current; input.blur(); } });
  }

  function _pmToggleMusic() {
    CWAudioSystem.toggleMute?.();
    _renderPlayerMenu();
  }

  function _pmSetMusicVol(val) {
    const v = parseInt(val) / 100;
    CWAudioSystem.setMusicVolume?.(v);
    const lbl = document.getElementById('pm-vol-music-lbl');
    if (lbl) lbl.textContent = `${val}%`;
    const bgPlayer = document.getElementById('bg-audio-player');
    if (bgPlayer) bgPlayer.volume = v;
    CWGameState.updateConfig({ audio: { ...CWGameState.getConfig().audio, musicVolume: v } });
  }

  function _pmSetSfxVol(val) {
    const v = parseInt(val) / 100;
    CWAudioSystem.setSfxVolume?.(v);
    const lbl = document.getElementById('pm-vol-sfx-lbl');
    if (lbl) lbl.textContent = `${val}%`;
    CWGameState.updateConfig({ audio: { ...CWGameState.getConfig().audio, sfxVolume: v } });
  }

  function _pmToggleSfx() {
    const cfg = CWGameState.getConfig();
    const cur = cfg.audio?.sfxEnabled !== false;
    CWGameState.updateConfig({ audio: { ...cfg.audio, sfxEnabled: !cur } });
    _renderPlayerMenu();
  }

  function _pmTogglePref(key, value) {
    const player = CWGameState.getPlayer();
    CWGameState.updatePlayer({ prefs: { ...(player.prefs||{}), [key]: value } });
  }

  // ─── SYSTÈME DE BULLES D'AIDE CONTEXTUELLES ──────────────────────────────────

  const HELP_CONTENT = {
    collection: {
      title: '🎭 Ma Collection',
      text: `Toutes les actrices que tu as obtenues par invocations ou captures en combat.
Clique sur une carte pour voir sa fiche complète : stats, passif, affinités de types, historique.
Utilise les filtres et le tri en haut pour retrouver rapidement une actrice.
Les chiffres en surimpression indiquent le niveau d'Éveil (★) et le niveau actuel.`,
    },
    team: {
      title: '👥 Mon Casting',
      text: `Compose ton équipe de combat.<br>
Le casting est utilisé dans tous les modes sauf Caprice (équipe aléatoire) et Combat Event (actrices du Tag uniquement).<br>
L'ordre n'a pas d'importance — l'initiative dépend de la <b>Grace</b> de chaque actrice.<br><br>
<b>Conseil</b> : équilibre Endurance (tank), Charisme (dégâts) et Grace (vitesse d'action).`,
    },
    combat: {
      title: '⚔️ Modes de Combat',
      text: `<b>🌍 Tournée</b> — Progression par monde. Clé pour la montée en niveau.<br>
<b>🎬 Saga</b> — Affronte toute la lignée d'une actrice (toutes ses évolutions).<br>
<b>🎲 Caprice</b> — Équipe aléatoire tirée de ta collection.<br>
<b>🏛️ Arène</b> — Mode compétitif avec règles spéciales.<br>
<b>✨ Caprice de Star</b> — Équipe aléatoire, ennemies du Tag Event uniquement.<br>
<b>✨ Combat [Tag]</b> — Alliées ET ennemies du Tag Event uniquement. Récompenses bonifiées.`,
    },
    gacha: {
      title: '💎 Conquêtes — Invocations',
      text: `Dépense des Diamants pour rencontrer de nouvelles actrices.<br>
<b>×1</b> = 100 💎 &nbsp;|&nbsp; <b>×10</b> = 900 💎 (10% de réduction).<br><br>
<b>Pitié</b> : Rare garantie toutes les 10, Épique toutes les 50, Légendaire toutes les 100 invocations.<br><br>
La <b>Bannière Event</b> (si un Event est actif) propose uniquement des actrices du Tag avec des taux de rareté uniformes.`,
    },
    equip: {
      title: '💍 Parures — Équipements',
      text: `Équipe tes actrices avec 3 emplacements : <b>Arme</b>, <b>Armure</b> et <b>Accessoire</b>.<br>
Chaque parure booste Endurance, Charisme, Prestance et/ou Grace.<br>
Les parures mythiques ont les meilleurs bonus.<br><br>
Pour équiper : va dans <b>Ma Collection</b> → fiche d'une actrice → onglet Parures.`,
    },
    inventory: {
      title: '🎒 Inventaire',
      text: `Tes objets consommables et parures non équipées.<br><br>
<b>💊 Pilule de Prestige</b> — Permet à une actrice au niveau max de continuer à progresser (Éveil).<br>
<b>🧪 Nectar du Désir</b> — Restaure de l'Énergie immédiatement.<br><br>
Les objets s'utilisent depuis la fiche de l'actrice ou directement ici.`,
    },
    shop: {
      title: '🛍️ Shopping',
      text: `La boutique est organisée en 3 lignes :<br><br>
<b>Ligne 1 — Permanents</b> : Pilule de Prestige et Nectar du Désir, toujours disponibles.<br>
<b>Ligne 2 — Event</b> : Actrices du Tag Event en cours avec <b>-20%</b> (prix barré). Disponible uniquement pendant un Event.<br>
<b>Ligne 3 — Sélection du moment</b> : 9 articles renouvelés automatiquement chaque jour.`,
    },
    quests: {
      title: '📅 Escapades',
      text: `<b>✨ Missions Event</b> (bloc violet) — Quêtes liées au Tag Event. Remises à zéro à chaque nouvel Event. Récompenses en Diamants.<br><br>
<b>🗓️ Rituels Event</b> — Connexion quotidienne sur 10 jours. Le Jour 10 offre une actrice <b>Épique</b> du Tag !<br><br>
<b>📅 Rendez-vous du jour</b> — Quêtes quotidiennes classiques : vaincre, capturer, invoquer...`,
    },
    catalogue: {
      title: '📖 Catalogue',
      text: `Encyclopédie de toutes les actrices du jeu, découvertes ou non.<br>
Les silhouettes grises représentent des actrices non encore rencontrées.<br>
Une actrice est découverte quand tu l'as invoquée ou capturée au moins une fois.<br><br>
Le Catalogue affiche aussi les <b>lignées d'évolution</b> — une actrice peut évoluer en progressant en niveau.`,
    },
  };

  
  function showHelp(key) {
    document.getElementById('help-bubble')?.remove();
    const content = HELP_CONTENT[key];
    if (!content) return;

    const bubble = document.createElement('div');
    bubble.id = 'help-bubble';
    bubble.className = 'help-bubble';
    bubble.innerHTML = `
      <div class="help-bubble-header">
        <span class="help-bubble-title">${content.title}</span>
        <button class="help-bubble-close" onclick="document.getElementById('help-bubble')?.remove()" aria-label="Fermer">✕</button>
      </div>
      <div class="help-bubble-body">${content.text}</div>
    `;

    const shell = document.querySelector('.app-shell') || document.body;
    shell.appendChild(bubble);

    // Fermer en cliquant en dehors
    setTimeout(() => {
      const close = (e) => {
        if (!bubble.contains(e.target) && !e.target.classList.contains('help-btn')) {
          bubble.remove();
          document.removeEventListener('click', close);
        }
      };
      document.addEventListener('click', close);
    }, 50);
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function _closeModal() {
    const modal = document.getElementById('modal');
    if (modal) modal.style.display = 'none';
    if (typeof CWDefileStage !== 'undefined' && CWDefileStage.isMounted()) CWDefileStage.unmount();
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let _passiveBigBannerQueue = [];
  let _passiveBigBannerBusy  = false;

  
  
  
  
  
  
  
  
  
  /**
   * Affiche un écran de révélation plein écran lors d'une montée de niveau du
   * JOUEUR (distinct du niveau des créatures) : nom du joueur, mention "LVL UP",
   * gain d'énergie maximale, et confirmation du plein regain d'énergie.
   * Se ferme automatiquement après quelques secondes, ou au clic/tap.
   * @param {{levelUps:number[], newLevel:number, newMaxEnergy:number, energyGained:number}} data
   * @param {Function} [onDone] - Appelé une fois l'overlay refermé (clic ou délai)
   */
  function _showPlayerLevelUpShowcase(data, onDone) {
    if (!data || !data.levelUps || data.levelUps.length === 0) { onDone?.(); return; }

    let overlay = document.getElementById('player-levelup-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'player-levelup-overlay';
      overlay.className = 'player-levelup-overlay';
      document.body.appendChild(overlay);
    }

    const player = CWGameState.getPlayer();
    const plCfg = CWGameState.getConfig().playerLevel;
    const energyGained = data.energyGained ?? (data.levelUps.length * (plCfg?.energyPerLevel || 0));

    // Forcer le redémarrage de l'animation même si l'overlay existait déjà
    overlay.classList.remove('visible');
    overlay.innerHTML = `
      <div class="lvlup-burst"></div>
      <div class="lvlup-badge-wrap">
        <div class="lvlup-badge-level">${data.newLevel}</div>
      </div>
      <div class="lvlup-title">⭐ LVL UP ! ⭐</div>
      <div class="lvlup-name">${player.name}</div>
      <div class="lvlup-energy-line">⚡ Désir maximum +${energyGained}</div>
      <div class="lvlup-energy-line lvlup-energy-regen">🔋 Désir totalement restauré : ${data.newMaxEnergy}/${data.newMaxEnergy}</div>
      <div class="lvlup-hint">Touchez pour continuer</div>
    `;

    requestAnimationFrame(() => overlay.classList.add('visible'));
    CWAudioSystem.playSfx(CWAudioSystem.SFX_KEYS.levelUp);

    const close = () => {
      overlay.classList.remove('visible');
      setTimeout(() => overlay.remove(), 300);
      overlay.onclick = null;
      onDone?.();
    };
    clearTimeout(overlay._lvlupCloseTimer);
    overlay._lvlupCloseTimer = setTimeout(close, 3500);
    overlay.onclick = () => { clearTimeout(overlay._lvlupCloseTimer); close(); };
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  // ─── INVENTAIRE ─────────────────────────────────────────────────────────────

  let _inventoryTargetItemId = null; 
  
  
  
  // ─── BOUTIQUE ───────────────────────────────────────────────────────────────────

  let _shopTab = 'character'; 
  
  
  
  
  
  

  
  
  /** Formate une récompense générique en texte lisible (ou compact, pour les petites puces) */
  function _formatRewardLabel(reward, state, compact = false) {
    if (!reward) return '?';
    if (reward.type === 'gold') return `${reward.amount} 💵`;
    if (reward.type === 'crystals') return `${reward.amount} 💎`;
    if (reward.type === 'item') {
      const def = state.items.find(i => i.id === reward.refId);
      return compact ? `${def?.icon || '🎒'}×${reward.amount}` : `${def?.name || 'Objet'} ×${reward.amount}`;
    }
    if (reward.type === 'equipment') {
      const def = state.equipment.find(e => e.id === reward.refId);
      return compact ? `⚔️×${reward.amount}` : `${def?.name || 'Équipement'} ×${reward.amount}`;
    }
    if (reward.type === 'character') {
      const def = state.characters.find(c => c.id === reward.refId);
      return compact ? `🧝×${reward.amount}` : `${def?.name || 'Créature'} ×${reward.amount}`;
    }
    return '?';
  }

  /** Affiche l'écran Quêtes : récompenses de connexion (cycles actifs) + 3 quêtes du jour */
  // ─── CLASSEMENTS ──────────────────────────────────────────────────────────────

  let _leaderboardTab = 'aura_total'; // 'aura_total' | 'tournee_progress' | 'gallery_entries'

  const LEADERBOARD_TABS = [
    { col: 'aura_total',       label: '💫 Aura',    unit: '💫' },
    { col: 'tournee_progress', label: '🌍 Tournée', unit: '🌍 Niv.' },
    { col: 'gallery_entries',  label: '📖 Galerie', unit: '📖' },
    { col: 'record_best',      label: '📊 Performance', unit: 'pts' },
  ];

  
  
  
  
  // ─── MODE DÉFILÉ — PLANIFICATION ──────────────────────────────────────────────

  let _defileState = null; // { programme, playerTeam, assignment, usesPerChar }
  let _defileInProgress = false; // true dès la planification jusqu'à la fin des récompenses — verrouille la navigation

  const STAT_LABELS_SHORT = { atk: '✨ Charisme', def: '🌹 Prestance', spd: '🕊️ Grâce' };

  
  
  
  
  
  
  
  
  // ═══ GLISSER-DÉPOSER DE LA PLANIFICATION (version PC) ═══════════════════════════════════════
  // On glisse une carte de personnage sur un tournage, ou un Talent sur un tournage déjà occupé.
  // Événements "pointer" : fonctionne à la souris ET sur écran tactile. Cliquer/toucher les
  // boutons "Choisir…" reste possible (c'est la seule méthode sur téléphone : le glisser-déposer
  // n'est actif que lorsque la mise en page PC l'est).
  const DEFILE_DND_MIN_WIDTH = 900;  // même seuil que la mise en page PC (feuille de style d'index.html)
  const DEFILE_DND_THRESHOLD = 6;    // distance (px) avant qu'un appui devienne un glissement
  let _dfDrag = null;                // glissement en cours (null si aucun)
  let _dfLastDropRound = -1;         
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let _defileLastResult = null;
  let _dpbSkip = false;

  let _dpbSpeed = 1; // 1 = normal, 2 = accéléré
  const _sleep = (ms) => new Promise(r => setTimeout(r, _dpbSkip ? 0 : ms / _dpbSpeed));

  // ═══ DÉFILÉ — DÉROULÉ EN MODE ÉCRAN (scène féerique plein écran) ═══════════════════════════════
  // Sur PC (≥ 900px) le duel se joue dans une scène plein écran indépendante du reste de l'interface :
  // ciel enchanté, deux grandes cartes, sorts mis en scène. En dessous de 900px, le déroulé d'origine
  // (renderDefilePlayback ci-dessous) est conservé tel quel. Le rendu des effets (canvas) est dans
  // defile-stage.js ; ici on ne fait que la chorégraphie : QUAND déclencher QUOI.
  const DPBX_MIN_WIDTH = 900;
  let _dpbxRoot = null;             // conteneur plein écran (ajouté à <body>), null hors déroulé
  let _dpbxKeyHandler = null;
  let _dpbxFinishing = false;
  let _dpbxScoreVal = { player: 0, enemy: 0 };   // scores affichés (numériques)

  const _dpbxEnabled = () =>
    typeof CWDefileStage !== 'undefined' && window.matchMedia(`(min-width:${DPBX_MIN_WIDTH}px)`).matches;
  const _dpbxAlive = () => !!_dpbxRoot && _dpbxRoot.isConnected;
  /** Élément de la scène par id — un élément factice si la scène a déjà été fermée (évite tout plantage) */
  const _dpx = (id) => document.getElementById(id) || document.createElement('div');
  /** Attente qui suit la vitesse choisie (×1/×2/×3) et se réduit à zéro quand on passe */
  const _dpbxWait = (ms) => new Promise(r => setTimeout(r, _dpbSkip ? 0 : ms / _dpbSpeed));
  const _dpbxPal = (side) => side === 'player' ? 'rose' : side === 'enemy' ? 'blue' : 'gold';
  const _dpbxStatParts = (stat) => {
    const label = STAT_LABELS_SHORT[stat] || '';
    return { icon: label.split(/\s/)[0] || '✦', word: label.replace(/^[^\s]+\s/, '') };
  };

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let _defileRewardsPlan = null;

  
  
  // ─── ÉCRAN AFFINITÉS (remplace le Gacha) ────────────────────────────────────

  const _rewardSleep = (ms) => new Promise(r => setTimeout(r, ms));

  
  // ═══════════════════════════════════════════════════════════════════════════
  // ─── SEMAINE DE MODE ─────────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════

  let _fwRosterSelection = [];
  let _fwRosterSeen = [];

  
  
  
  const FW_DAY_NAMES = ['Jour 1', 'Jour 2', 'Jour 3', 'Jour 4', 'Jour 5', 'Jour 6', 'Jour 7'];
  const FW_STAT_LABEL = { atk: 'Charisme', def: 'Prestance', spd: 'Grâce' };
  const FW_CATEGORY_META = {
    defile:    { icon: '🎭', label: 'Défilé',    color: '#f87171' },
    shop:      { icon: '🛍️', label: 'Shop',      color: '#fbbf24' },
    dialogue:  { icon: '💬', label: 'Dialogue',  color: '#a78bfa' },
    heal:      { icon: '💗', label: 'Heal',      color: '#4ade80' },
    treasure:  { icon: '💰', label: 'Trésor',    color: '#fbbf24' },
    encounter: { icon: '🌟', label: 'Rencontre', color: '#f472b6' },
    evolve:    { icon: '🦋', label: 'Évolution', color: '#22d3ee' },
  };

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  /** Mise en scène du Boss : combat décisif, puis choix de buff ou game over */
  /** Affiche le choix de 3 buffs après une victoire de Boss */
  /** Applique les récompenses Semaine de Mode après un VRAI combat de Défilé, puis enchaîne correctement */
  let _fwPendingRewardData = null; 
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let _affinitySortMode = 'rarity'; // 'rarity' | 'name' | 'percent'
  let _affinityHideUndiscovered = false;

  const RARITY_ORDER_INDEX = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };

  
  
  
  // ═══ DÉFILÉ — RÉSULTAT & RÉCOMPENSES EN MODE ÉCRAN (même ambiance féerique) ═════════════════════
  // Réutilise _dpbxEnabled()/CWDefileStage/les décors .dpbx-bg déjà en place pour le déroulé animé.
  // Sous 900px, les écrans d'origine (renderDefileResult/renderDefileRewards ci-dessous) sont conservés.

  let _dprRoot = null, _dpwRoot = null, _dcRoot = null;
  const _dpwSleep = (ms) => new Promise(r => setTimeout(r, ms));

  
  
  
  
  
  
  
  
  
  
  
  
    
  
  
  
  
  
  
  
  
  
  
  // ═══ GRAND CASTING — SALLE DES VENTES EN PLEIN ÉCRAN (≥ 900px) ═══════════════════════════════════
  // Réutilise le décor et les utilitaires déjà en place pour le Défilé (CWDefileStage, _dpbxBurst,
  // _dprCount, _dpwSleep) : même univers visuel, ambiance réchauffée pour une salle des ventes.
  let _dcBusy = false; 
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  // ═══ ÉVOLUTION & SUBLIMATION — SCÈNES PLEIN ÉCRAN GRANDIOSES ═══════════════════════════════════
  // Overlays indépendants (PAS gérés par _dpFullscreenTeardownAll) : ils doivent pouvoir apparaître
  // PAR-DESSUS n'importe quel autre écran (y compris une scène de récompenses déjà en cours), la
  // mettre en pause visuellement, puis se refermer pour la laisser continuer. Même moteur de
  // particules (CWDefileStage) et même langage visuel doré que tout le reste du jeu.
  let _powRoot = null;

  
  
  
  
  const POW_STAT_META = {
    atk: { icon: '✨', label: 'Charisme' }, def: { icon: '🌹', label: 'Prestance' },
    spd: { icon: '🕊️', label: 'Grâce' },   hp:  { icon: '💗', label: 'Endurance' },
  };

  
  
  
  
  
  
  
  
  
  
  
  /**
   * Affiche le popup de réclamation d'un cycle de connexion quotidienne : vue
   * de TOUS les jours du cycle (faits / jour du jour / verrouillés), bouton
   * "🎁 Récompense" pour le jour courant. La récompense n'est accordée QUE
   * lorsque le joueur clique sur ce bouton. Une animation "✓ Validé" se joue
   * alors entièrement avant que le popup ne se ferme et que onDone() ne soit
   * appelé (ce qui laisse la file d'animations enchaîner le cycle suivant, le
   * cas échéant, ou revenir simplement à l'écran principal).
   * @param {{cycleId, cycleName, currentDay, cycle}} info
   * @param {Function} onDone - appelé une fois le popup fermé (réclamé ou non)
   */
  function _showDailyLoginClaimPopup(info, onDone) {
    const modal = document.getElementById('modal');
    if (!modal) { onDone?.(); return; }
    const state = CWGameState.get();
    const { cycleId, cycleName, currentDay, cycle } = info;
    const length = cycle.length || (cycle.rewards || []).length || 1;

    let closed = false;
    const finish = () => {
      if (closed) return;
      closed = true;
      _closeModal();
      onDone?.();
    };

    const buildDaysHtml = () => Array.from({ length }, (_, i) => {
      const day = i + 1;
      const entry = (cycle.rewards || []).find(r => r.day === day);
      const status = day < currentDay ? 'done' : day === currentDay ? 'current' : 'locked';
      return `
        <div class="login-day-chip ${status}">
          <div class="login-day-num">J${day}</div>
          <div class="login-day-reward">${entry ? _formatRewardLabel(entry.reward, state, true) : '—'}</div>
          ${status === 'done' ? '<div class="login-day-check">✓</div>' : ''}
          ${status === 'locked' ? '<div class="login-day-lock">🔒</div>' : ''}
        </div>
      `;
    }).join('');

    modal.style.display = 'block';
    modal.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-box daily-login-popup">
          <button class="modal-close" id="modal-close">✕</button>
          <h3 style="font-family:var(--font-display);margin:0 0 4px;text-align:center">🎁 ${cycleName}</h3>
          <p style="font-size:.8rem;color:var(--text-dim);margin:0 0 14px;text-align:center">Jour ${currentDay} sur ${length}</p>
          <div class="login-cycle-days login-cycle-days-popup">${buildDaysHtml()}</div>
          <div class="daily-claim-zone" id="daily-claim-zone">
            <button class="btn-primary btn-claim-daily-reward" id="btn-claim-daily-reward">🎁 Récompense</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('modal-close')?.addEventListener('click', finish);
    document.getElementById('modal-backdrop')?.addEventListener('click', e => { if (e.target === e.currentTarget) finish(); });

    document.getElementById('btn-claim-daily-reward')?.addEventListener('click', () => {
      const result = CWGameState.claimDailyLoginReward(cycleId);
      const zone = document.getElementById('daily-claim-zone');
      if (!zone) { finish(); return; }

      if (!result.success) {
        _showToast('Cette récompense a déjà été réclamée.', 'error');
        finish();
        return;
      }

      CWAudioSystem.playSfx(CWAudioSystem.SFX_KEYS.levelUp);
      // Empêcher toute fermeture anticipée (clic backdrop / croix) pendant l'animation
      document.getElementById('modal-close')?.remove();

      zone.innerHTML = `
        <div class="daily-claim-validated" id="daily-claim-validated">
          <div class="validated-checkmark">✓</div>
          <div class="validated-text">Validé !</div>
          <div class="validated-reward-label">${_formatRewardLabel(result.reward, state)}</div>
        </div>
      `;
      requestAnimationFrame(() => document.getElementById('daily-claim-validated')?.classList.add('visible'));

      // L'animation doit se jouer ENTIÈREMENT avant de fermer / passer au cycle suivant
      setTimeout(finish, 1600);
    });
  }

  // ─── CATALOGUE ─────────────────────────────────────────────────────────────────

  function renderCatalogue() {
    if (window.CWCatalogueUI) CWCatalogueUI.render();
  }

  
  // ─── TOAST ────────────────────────────────────────────────────────────────────

  function _showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('toast-show'), 10);
    setTimeout(() => {
      toast.classList.remove('toast-show');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ─── API PUBLIQUE ─────────────────────────────────────────────────────────────

  return {
    init, showScreen, showHelp,
    _openPlayerMenu, _closePlayerMenu, _pmSelectAvatar, _editPlayerName,
    _pmToggleMusic, _pmSetMusicVol, _pmSetSfxVol, _pmToggleSfx, _pmTogglePref,
  };
})();
