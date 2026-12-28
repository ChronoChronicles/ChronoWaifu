/* ═══════════════════════════════════════════════════════════════════════════
   prologue.js — Introduction du jeu (première partie)
   Cinématique d'histoire → registre (nom) → lettre de Madame Vance →
   choix des 2 premières mannequins → ouverture de l'agence.
   Expose window.CWPrologue = { start(done), letters, letterFor, showLetter }
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const IMG = {
    fracture: 'https://res.cloudinary.com/subframe/image/upload/v1798483458/uploads/64458/vzfztwcn7vfzcflqc78l.jpg',
    agence:   'https://res.cloudinary.com/subframe/image/upload/v1798483459/uploads/64458/jkkkyqracrc3qhhpjz31.jpg',
    portail:  'https://res.cloudinary.com/subframe/image/upload/v1798483461/uploads/64458/o0csdqxsd8lgdf8evl6h.jpg',
    hub:      'https://res.cloudinary.com/subframe/image/upload/v1798482420/uploads/64458/he2cmy7jvdndn3c3gyaf.jpg',
  };
  const GRAD = {
    fracture: 'linear-gradient(160deg,#1b1038,#3a1d5c 55%,#6b4a1f)',
    agence:   'linear-gradient(160deg,#241636,#3b2340 60%,#4a3418)',
    portail:  'linear-gradient(160deg,#1d1236,#4a2a6b 55%,#8a6a2c)',
    hub:      'linear-gradient(160deg,#241636,#150E24)',
  };

  /* ── Texte de l'histoire ─────────────────────────────────────────────── */
  const SLIDES = [
    { bg: 'fracture', kick: 'PROLOGUE', title: 'Le temps s\'est fissuré',
      lines: ['Il y a trois ans, une ligne de lumière a déchiré le ciel.', 'Pas de bruit, pas d\'explosion. Seulement toutes les époques qui tombent les unes dans les autres.'] },
    { bg: 'fracture', kick: 'LE NEXUS GLAMOUR', title: 'Un lieu sans date', zoom: 1.12,
      lines: ['Au cœur de la faille est né le Nexus Glamour. Les icônes de tous les temps s\'y sont retrouvées : actrices, idoles, mannequins.', 'Sans passé, sans souvenirs. Il ne leur reste qu\'une chose : leur éclat.'] },
    { bg: 'fracture', kick: 'LA SEULE LOI', title: 'L\'éclat', zoom: 1.2,
      lines: ['Quand une femme brille, la faille se resserre et le monde autour d\'elle redevient solide.', 'Quand son éclat s\'éteint, des quartiers entiers s\'effacent. Alors ceux qui savent faire briller les autres gouvernent le Nexus : les agences.'] },
    { bg: 'hub', kick: 'LES MAISONS', title: 'Cinq agences se partagent la lumière', rivals: true,
      lines: ['Elles raflent les talents, les contrats et les projecteurs.', 'Et il y en avait une sixième, dont plus personne ne prononce le nom.'] },
    { bg: 'agence', kick: 'L\'AGENCE LUMIÈRE', title: 'Madame Vance a disparu',
      lines: ['Madame Vance, la première à avoir compris que l\'éclat se cultive, avait révélé les plus grandes.', 'Il y a trois mois, elle s\'est évanouie le soir du Grand Casting. Son associé a fondé Studio Lumière en emportant les meilleurs dossiers.', 'Depuis, les portes de l\'agence sont restées closes.'] },
  ];

  const FEMME = (n) => n; // placeholder lisible

  const LETTRE = (nom) => `${nom},

Si tu lis ceci, c'est que je ne suis pas revenue, et que tu as eu le courage d'ouvrir la porte.

Je ne suis pas partie : j'ai traversé. Le soir du Grand Casting, la faille s'est ouverte plus grand que jamais et j'ai vu ce qu'il y avait de l'autre côté. Pour la rouvrir, il faudra un éclat plus fort que tout ce que le Nexus a connu.

Je ne te laisse que trois choses : les clés, un coffre de 400 dollars, et un loyer en retard. Et des femmes qui n'ont pas encore trouvé leur lumière.

Fais briller l'agence. Monte jusqu'à la légende. Alors tu me retrouveras.

Le Conseil du Nexus examinera l'agence au prochain Grand Casting. Ne les déçois pas.

— É. Vance`;

  /* Lettres suivantes : débloquées avec les niveaux d'agence (fil rouge) */
  const LETTERS = {
    2:  'Tu as tenu jusqu\'au Grand Casting. Écoute bien les arrivantes : certaines ne se souviennent de rien, mais leur lumière, elle, se souvient de tout.',
    4:  'Un détail que j\'ai mis des années à comprendre : l\'éclat ne se fabrique pas, il se révèle. Regarde ce qui les distingue et habille-le.',
    6:  'Chacune a un caractère, et aucun n\'est un défaut. Le plus fragile des caractères devient souvent le plus grand talent. Prends le temps de les connaître.',
    8:  'Les clients ne cherchent pas des visages : ils cherchent une promesse. Tiens-la, et ils reviendront. Tiens-la longtemps, et ils te suivront dans la faille.',
    10: 'Les autres maisons te prendront des offres et des filles. Ne leur en veux pas : elles ont peur de s\'effacer. Studio Lumière aussi, d\'ailleurs. Mon ancien associé n\'a jamais cru que je reviendrais.',
    12: 'Les saisons du Nexus ne suivent pas le calendrier : elles suivent l\'éclat. Quand la Fashion Week se lève, toute la faille tremble. C\'est là qu\'elle est la plus fine.',
    14: 'Tu y es presque. Ce que je n\'ai pas osé dire : l\'autre côté n\'est pas un endroit. C\'est la première fois que le Nexus a brillé, et il cherche à recommencer.',
    15: 'Tu as bâti la plus grande agence du Nexus. La faille tremble : elle t\'attend. Je suis là, derrière la lumière. Viens voir ce que tu as réveillé.',
  };

  /* ── Utilitaires ─────────────────────────────────────────────────────── */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const playerName = () => { try { return CWGameState.getPlayer().name || 'Directrice'; } catch (e) { return 'Directrice'; } };
  let _css = false;
  function css() {
    if (_css) return; _css = true;
    const st = document.createElement('style'); st.id = 'cwpr-css';
    st.textContent = `
#cwpr{position:fixed;inset:0;z-index:9500;background:#0d0818;color:#F6E7C6;font-family:'Figtree','Red Hat Display',sans-serif;overflow:hidden;opacity:0;transition:opacity .8s}
#cwpr.on{opacity:1}
#cwpr .bg{position:absolute;inset:-4%;background-size:cover;background-position:center;opacity:0;transition:opacity 1.4s;will-change:transform,opacity}
#cwpr .bg.on{opacity:1}
#cwpr .vg{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%,rgba(13,8,24,0) 0%,rgba(13,8,24,.45) 62%,rgba(13,8,24,.88) 100%),linear-gradient(180deg,rgba(13,8,24,.55),rgba(13,8,24,0) 26%,rgba(13,8,24,0) 40%,rgba(13,8,24,.93) 100%)}
#cwpr .dust{position:absolute;inset:0;pointer-events:none;opacity:.5;background-image:radial-gradient(2px 2px at 14% 28%,#F0D9A4 50%,transparent 51%),radial-gradient(1.5px 1.5px at 36% 64%,#F0D9A4 50%,transparent 51%),radial-gradient(2px 2px at 61% 20%,#F0D9A4 50%,transparent 51%),radial-gradient(1.5px 1.5px at 80% 52%,#F0D9A4 50%,transparent 51%),radial-gradient(2px 2px at 92% 16%,#F0D9A4 50%,transparent 51%);animation:prDust 12s linear infinite}
@keyframes prDust{from{transform:translateY(0);opacity:.15}50%{opacity:.7}to{transform:translateY(-46px);opacity:.15}}
#cwpr .bars{position:absolute;left:0;right:0;height:7%;background:#0d0818;z-index:3;transform:scaleY(1);transition:transform 1.2s cubic-bezier(.2,.8,.2,1)}
#cwpr .bars.t{top:0;transform-origin:top}#cwpr .bars.b{bottom:0;transform-origin:bottom}
#cwpr .skip{position:absolute;right:18px;top:calc(7% + 12px);z-index:6;background:rgba(21,14,36,.6);border:1px solid rgba(227,197,143,.35);color:#CBBFE0;border-radius:999px;padding:6px 14px;font-size:.74rem;cursor:pointer;transition:all .15s}
#cwpr .skip:hover{color:#F6E7C6;border-color:#E3C58F}
#cwpr .stage{position:absolute;left:50%;bottom:11%;transform:translateX(-50%);width:min(780px,90%);z-index:5;text-align:center}
#cwpr .kick{font-size:.68rem;letter-spacing:.38em;color:#E3C58F;opacity:0;animation:prUp .8s .1s both}
#cwpr h1{font-family:'Red Hat Display','Figtree',sans-serif;font-weight:800;font-size:clamp(1.5rem,4.2vw,2.5rem);line-height:1.15;margin:8px 0 14px;color:#F6E7C6;text-shadow:0 3px 26px rgba(0,0,0,.85);opacity:0;animation:prUp .9s .3s both}
#cwpr .ln{font-size:clamp(.88rem,1.9vw,1.06rem);line-height:1.65;color:#E8DDF3;margin:0 0 8px;text-shadow:0 2px 14px rgba(0,0,0,.9);opacity:0;animation:prUp .9s both}
#cwpr .riv{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:2px 0 12px}
#cwpr .riv span{border:1px solid rgba(227,197,143,.45);background:rgba(21,14,36,.7);border-radius:999px;padding:5px 12px;font-size:.78rem;opacity:0;animation:prUp .6s both}
@keyframes prUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
#cwpr .nx{margin-top:16px;display:inline-flex;align-items:center;gap:8px;border:2px solid #E3C58F;background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;border-radius:14px;padding:11px 28px;font-weight:800;font-size:.95rem;cursor:pointer;opacity:0;animation:prUp .6s 1s both;transition:transform .15s,filter .15s;font-family:inherit}
#cwpr .nx:hover{transform:translateY(-2px);filter:brightness(1.07)}
#cwpr .nx[disabled]{filter:grayscale(.8) brightness(.7);cursor:default;transform:none}
#cwpr .dots{display:flex;gap:6px;justify-content:center;margin-top:14px}
#cwpr .dots i{width:6px;height:6px;border-radius:50%;background:rgba(227,197,143,.25);transition:all .3s}
#cwpr .dots i.on{background:#E3C58F;width:18px;border-radius:9px}
#cwpr .card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;width:min(640px,92%);max-height:80%;overflow:auto;border-radius:20px;border:2px solid #E3C58F;background:linear-gradient(160deg,rgba(33,23,54,.96),rgba(21,14,36,.97));box-shadow:0 20px 70px rgba(0,0,0,.75),0 0 44px rgba(227,197,143,.25);padding:26px 30px;text-align:center;animation:prCard .8s both}
@keyframes prCard{from{opacity:0;transform:translate(-50%,-46%)}to{opacity:1;transform:translate(-50%,-50%)}}
#cwpr .card h2{font-family:'Red Hat Display','Figtree',sans-serif;font-size:1.35rem;margin:6px 0 8px}
#cwpr .card p{color:#CBBFE0;font-size:.9rem;line-height:1.55;margin:0 0 12px}
#cwpr .env{font-size:3.2rem;filter:drop-shadow(0 0 16px rgba(227,197,143,.55));animation:prFloat 3s ease-in-out infinite}
@keyframes prFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
#cwpr input.nm{width:min(320px,100%);box-sizing:border-box;background:rgba(10,6,20,.8);border:1px solid rgba(227,197,143,.55);border-radius:12px;padding:12px 16px;color:#F6E7C6;font-size:1.05rem;text-align:center;font-family:inherit;outline:none}
#cwpr input.nm:focus{border-color:#F6E7C6;box-shadow:0 0 0 3px rgba(227,197,143,.2)}
#cwpr .paper{background:linear-gradient(160deg,#f1e3c3,#e3cfa0);color:#3b2a18;text-align:left;font-family:Georgia,'Times New Roman',serif;white-space:pre-wrap;line-height:1.6;font-size:.95rem;border-radius:10px;padding:22px 26px;box-shadow:inset 0 0 40px rgba(120,80,30,.25);max-height:52vh;overflow:auto}
#cwpr .picks{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin:6px 0 4px}
#cwpr .pk{width:150px;border-radius:16px;border:2px solid rgba(227,197,143,.35);background:rgba(21,14,36,.9);overflow:hidden;cursor:pointer;transition:transform .16s,border-color .16s,box-shadow .16s;animation:prUp .6s both}
#cwpr .pk:hover{transform:translateY(-4px);border-color:#E3C58F}
#cwpr .pk.on{border-color:#E3C58F;box-shadow:0 0 28px rgba(227,197,143,.55);transform:translateY(-6px) scale(1.03)}
#cwpr .pk .im{height:170px;background:#2b1d44;display:flex;align-items:center;justify-content:center;font-size:2.6rem;position:relative}
#cwpr .pk .im img{width:100%;height:100%;object-fit:cover;object-position:top}
#cwpr .pk.on .im::after{content:'✓';position:absolute;right:8px;top:8px;width:26px;height:26px;border-radius:50%;background:#E3C58F;color:#150E24;font-weight:900;display:flex;align-items:center;justify-content:center}
#cwpr .pk b{display:block;padding:9px 6px;font-size:.88rem}
@media(max-height:620px){#cwpr .stage{bottom:9%}#cwpr .pk .im{height:120px}}
`;
    document.head.appendChild(st);
  }

  /* ── Lettres du fil rouge (affichées dans « Nouveauté ») ─────────────── */
  function letterFor(level) { return LETTERS[level] || null; }
  function showLetter(level, onClose) {
    const t = LETTERS[level]; if (!t) { onClose && onClose(); return; }
    css();
    const o = document.createElement('div'); o.id = 'cwpr-letter';
    o.style.cssText = 'position:fixed;inset:0;z-index:9400;background:rgba(10,6,20,.82);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .4s';
    o.innerHTML = `<div id="cwpr" style="position:relative;inset:auto;background:none;opacity:1;overflow:visible;z-index:auto"><div class="card" style="position:relative;left:auto;top:auto;transform:none"><div class="env">✉️</div><h2>Une lettre de Madame Vance</h2><div class="paper">${esc(t)}\n\n— É. Vance</div><button class="nx" style="opacity:1;animation:none">Refermer la lettre</button></div></div>`;
    document.body.appendChild(o); requestAnimationFrame(() => o.style.opacity = '1');
    o.querySelector('.nx').onclick = () => { o.style.opacity = '0'; setTimeout(() => { o.remove(); onClose && onClose(); }, 400); };
  }

  /* ── Cinématique d'introduction ──────────────────────────────────────── */
  function start(done) {
    css();
    // Précharge
    Object.values(IMG).forEach(u => { const i = new Image(); i.src = u; });

    const root = document.createElement('div'); root.id = 'cwpr';
    root.innerHTML = `<div class="bg" data-l="0"></div><div class="bg" data-l="1"></div><div class="vg"></div><div class="dust"></div><div class="bars t"></div><div class="bars b"></div><button class="skip">Passer l'histoire ⏭</button><div id="cwpr-body"></div>`;
    document.body.appendChild(root);
    requestAnimationFrame(() => root.classList.add('on'));
    const body = root.querySelector('#cwpr-body'); const bgs = [...root.querySelectorAll('.bg')];
    let cur = -1, curKey = null; let finished = false;
    const sfx = n => { try { window.CWFX && CWFX.sfx && CWFX.sfx(n); } catch (e) {} };

    function setBg(key, zoom) {
      if (key !== curKey) {
        cur = (cur + 1) % 2; const el = bgs[cur]; const other = bgs[(cur + 1) % 2];
        el.style.backgroundImage = `url(${IMG[key]}), ${GRAD[key]}`; el.style.transform = 'scale(1)';
        el.classList.add('on'); other.classList.remove('on'); curKey = key;
      }
      const el = bgs[cur];
      if (window.gsap) gsap.to(el, { scale: zoom || 1.06, duration: 14, ease: 'none', overwrite: true });
      else { el.style.transition = 'opacity 1.4s, transform 14s linear'; el.style.transform = `scale(${zoom || 1.06})`; }
    }
    const nextBtn = (txt, fn, delay) => { const b = document.createElement('button'); b.className = 'nx'; b.textContent = txt; if (delay != null) b.style.animationDelay = delay + 's'; b.onclick = fn; return b; };

    /* Diapositives de narration */
    let idx = 0;
    function slide() {
      if (idx >= SLIDES.length) { return registre(); }
      const s = SLIDES[idx]; setBg(s.bg, s.zoom);
      const dots = `<div class="dots">${SLIDES.map((_, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('')}</div>`;
      body.innerHTML = `<div class="stage"><div class="kick">${esc(s.kick)}</div><h1>${esc(s.title)}</h1>${
        s.rivals ? `<div class="riv">${['🌟 Agence Étoile', '👑 Maison Prestige', '🌅 Agence Zénith', '🌌 Collectif Aurore', '💡 Studio Lumière'].map((r, i) => `<span style="animation-delay:${.7 + i * .15}s">${r}</span>`).join('')}</div>` : ''}${
        s.lines.map((l, i) => `<p class="ln" style="animation-delay:${.7 + i * 1.1}s">${esc(l)}</p>`).join('')}<div id="cwpr-act"></div>${dots}</div>`;
      const act = body.querySelector('#cwpr-act');
      act.appendChild(nextBtn(idx === SLIDES.length - 1 ? 'Entrer dans l\'agence ›' : 'Continuer ›', () => { idx++; sfx('click'); fade(slide); }, .8 + s.lines.length * 1.1));
    }
    function fade(fn) { body.style.transition = 'opacity .45s'; body.style.opacity = '0'; setTimeout(() => { body.style.opacity = '1'; fn(); }, 460); }

    /* Registre : le joueur donne son nom */
    function registre() {
      setBg('agence', 1.1); root.querySelector('.skip').style.display = 'none';
      body.innerHTML = `<div class="card"><div class="env">✉️</div><h2>Une enveloppe vous attend</h2><p>Sur le comptoir, sous la poussière : une enveloppe crème. Une seule ligne, d'une écriture élégante : <i>« Pour celle qui oserait. »</i></p><p style="margin-bottom:6px">Avant de l'ouvrir, signez le registre de l'agence.</p><input class="nm" maxlength="20" placeholder="Votre nom…" value="${esc(CWGameState.getPlayer().name && CWGameState.getPlayer().name !== 'Joueuse' ? CWGameState.getPlayer().name : '')}"><div style="margin-top:14px"><button class="nx" style="opacity:1;animation:none" disabled>Ouvrir l'enveloppe</button></div></div>`;
      const inp = body.querySelector('input'), btn = body.querySelector('.nx');
      const upd = () => { btn.disabled = !inp.value.trim(); }; inp.addEventListener('input', upd); upd(); setTimeout(() => inp.focus(), 500);
      const go = () => { const n = inp.value.trim(); if (!n) return; try { CWGameState.updatePlayer({ name: n }); } catch (e) {} sfx('click'); fade(() => lettre(n)); };
      btn.onclick = go; inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    }

    /* Lettre de Madame Vance (machine à écrire) */
    function lettre(nom) {
      setBg('agence', 1.14);
      body.innerHTML = `<div class="card"><div class="paper" id="cwpr-paper" style="min-height:240px"></div><div style="margin-top:14px"><button class="nx" style="opacity:1;animation:none">Passer la lettre ›</button></div></div>`;
      const paper = body.querySelector('#cwpr-paper'), btn = body.querySelector('.nx'); const txt = LETTRE(nom);
      let i = 0, timer = 0, full = false;
      const finish = () => { clearInterval(timer); paper.textContent = txt; full = true; btn.textContent = 'Continuer ›'; };
      timer = setInterval(() => { i += 2; paper.textContent = txt.slice(0, i); paper.scrollTop = paper.scrollHeight; if (i >= txt.length) finish(); }, 22);
      btn.onclick = () => { if (!full) return finish(); sfx('click'); fade(portail); };
    }

    /* Le portail s'ouvre : choix des deux premières mannequins */
    function portail() {
      setBg('portail', 1.12); sfx('fanfare');
      try { if (window.CWFX) CWFX.burst(innerWidth / 2, innerHeight * .4, 'stars', 1.6); } catch (e) {}
      let pool = [];
      try { pool = CWGameState.get().characters.filter(c => c.evolutionStage === 0 && c.rarity === 'common'); } catch (e) {}
      const defs = pool.sort(() => Math.random() - .5).slice(0, 3);
      const sel = new Set();
      body.innerHTML = `<div class="card"><h2>La lumière s'ouvre dans le hall</h2><p>Trois silhouettes hésitent derrière le portail. Elles ne savent ni où elles sont, ni qui elles étaient. L'agence ne peut en accueillir que <b style="color:#F0D9A4">deux</b> pour l'instant.</p><div class="picks">${defs.map((d, i) => `<div class="pk" data-i="${i}" style="animation-delay:${.3 + i * .15}s"><div class="im">${d.portrait ? `<img src="${esc(d.portrait)}" alt="">` : '🎭'}</div><b>${esc(d.name)}</b></div>`).join('')}</div><div style="margin-top:12px"><button class="nx" style="opacity:1;animation:none" disabled>Accueillir (0/2)</button></div></div>`;
      const btn = body.querySelector('.nx');
      const upd = () => { btn.disabled = sel.size !== 2; btn.textContent = `Accueillir (${sel.size}/2)`; };
      body.querySelectorAll('.pk').forEach(el => el.onclick = () => { const i = +el.dataset.i; if (sel.has(i)) sel.delete(i); else { if (sel.size >= 2) return; sel.add(i); } el.classList.toggle('on', sel.has(i)); sfx('click'); upd(); });
      if (!defs.length) { btn.disabled = false; btn.textContent = 'Continuer ›'; }
      btn.onclick = () => {
        [...sel].forEach(i => { try { CWGameState.addCharacterToCollection(defs[i].id, 'tutorial'); } catch (e) {} });
        try { CWGameState.modifyResources({ gold: 400 }); } catch (e) {}
        sfx('fanfare'); fade(fin);
      };
    }

    /* Dernière carte : première semaine */
    function fin() {
      setBg('hub', 1.08);
      const nom = playerName();
      body.innerHTML = `<div class="stage"><div class="kick">SEMAINE 1</div><h1>L'Agence Lumière rouvre ses portes</h1><p class="ln" style="animation-delay:.7s">Le loyer et les salaires tombent à la fin de la semaine, le Conseil du Nexus vous observe et les rivales ont déjà pris de l'avance.</p><p class="ln" style="animation-delay:1.8s">Composez votre premier planning, ${esc(nom)}. Le Nexus a besoin de lumière.</p><div id="cwpr-act"></div></div>`;
      body.querySelector('#cwpr-act').appendChild(nextBtn('Ouvrir l\'agence ›', end, 2.6));
    }

    function end() {
      if (finished) return; finished = true;
      try { CWGameState.updatePlayer({ tutorialDone: true }); } catch (e) {}
      root.style.transition = 'opacity .9s'; root.style.opacity = '0';
      setTimeout(() => { root.remove(); try { done && done(); } catch (e) { console.error(e); } }, 900);
    }

    root.querySelector('.skip').onclick = () => { idx = SLIDES.length; fade(slide); };
    slide();
  }

  window.CWPrologue = { start, letterFor, showLetter, letters: LETTERS };
})();
