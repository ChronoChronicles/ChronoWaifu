/* ChronoWaifu — progression.js : déblocage progressif des fonctionnalités (CWProg)
   - 15 niveaux d'agence, une nouveauté par niveau, plafond d'équipe, raretés recrutables
   - écran « Nouveauté », tutoriels jouables (halo + bulle + action demandée), guides écrits, menu Aide
   Les réglages de rythme sont tous dans FEATS / CAP / RAR_LVL ci-dessous. */
(function () {
  'use strict';
  const A = () => window.CWAgence;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const $ = (s, r = document) => r.querySelector(s);

  /* ── Tables de réglage ───────────────────────────────────────────────── */
  const CAP = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 10, 10, 12, 12];                       // mannequins actives par niveau d'agence
  const RAR_LVL = { common: 1, uncommon: 2, rare: 5, epic: 8, legendary: 11, mythic: 14 };
  const RAR_NAME = { common: 'Figurante', uncommon: 'Starlette', rare: 'Vedette', epic: 'Star', legendary: 'Icône', mythic: 'Divine' };
  const RAR_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

  const byTitle = t => () => [...document.querySelectorAll('.ag-o')].find(e => (e.title || '').startsWith(t));
  const FEATS = [
    { id: 'core', level: 1, icon: '📅', title: 'Le planning de l\'agence', pitch: 'Compose la semaine de tes mannequins, valide, et regarde le résultat jour par jour.', reward: { or: 0, rep: 0 },
      steps: [
        { sel: '.ag-o', text: 'Voici la frise de la semaine : chaque bloc est une activité (shooting, défilé…). Clique sur l\'une d\'elles.', wait: 'click' },
        { sel: '.ag-mc', text: 'Choisis une mannequin dans la colonne de gauche : tu vois son énergie, ses stats et ce qu\'elle gagnerait ici.', wait: 'click' },
        { sel: '#ag-envoyer', text: 'Envoie-la sur cette activité.', wait: 'click' },
        { sel: null, text: 'À toi de remplir le reste de la semaine : plus tu planifies, plus tu gagnes. Varie les métiers et surveille l\'énergie et l\'humeur de chaque mannequin.', wait: 'next' },
        { sel: '#ag-recap', text: 'Quand tout te convient, ouvre le récapitulatif.', wait: 'click' },
        { sel: '#ag-go', text: 'Dernière vérification faite : lance la semaine !', wait: 'click' }],
      guide: [
        { h: 'Le principe', t: 'Chaque semaine, une frise de 6 jours propose des activités rémunérées. Tu y envoies tes mannequins ; le résultat dépend de leurs statistiques, de leur énergie et de leur humeur.' },
        { h: 'Énergie et humeur', t: 'Chaque activité fatigue la mannequin. Une mannequin épuisée ou de mauvaise humeur rapporte moins et risque davantage. Laisse-lui des soirées de repos.' },
        { h: 'Lancer la semaine', t: '« Récap & valider » affiche un dernier résumé. Ensuite la semaine se déroule jour par jour, puis le bilan arrive. Tu peux passer la séquence avec Échap.' },
        { h: 'Plafonds', t: 'Une mannequin travaille au maximum 6 h par jour et 30 h par semaine. Chaque fin de semaine, l\'agence paie son loyer et le salaire de chaque mannequin de l\'équipe active (selon sa rareté et son niveau).' }] },

    { id: 'casting', level: 2, icon: '🎬', title: 'Le Grand Casting', pitch: 'Tous les 4 semaines, de nouvelles mannequins se présentent. Remporte les enchères face aux agences rivales.', reward: { or: 400, rep: 0 }, grant: { or: 400 },
      auto: true,
      steps: [
        { before: 'banner' },
        { sel: '#ag-casting', crit: true, text: 'Le Grand Casting vient d\'ouvrir ! Clique sur le bouton doré pour entrer dans la salle des enchères.', wait: 'click' },
        { sel: '.ct-fm', crit: true, text: () => 'Voici la première candidate : sa rareté, son caractère et le potentiel de ses stats au niveau maximum.' + (castingRarete() === 'uncommon' ? ' C\'est une Peu Commune : une excellente première recrue.' : ''), wait: 'next' },
        { sel: '.ct-side', crit: true, text: 'Quatre candidates se présentent ce mois-ci. Elles se dévoilent une par une, dans l\'ordre.', wait: 'next' },
        { sel: '.ct-riv', crit: true, text: 'Les agences rivales convoitent les mêmes mannequins. Chacune a son caractère : certaines montent très haut, d\'autres abandonnent vite.', wait: 'next' },
        { sel: '.ct-bid', crit: true, text: 'Le prix se paie en Réputation 🎬 (en haut à droite). Chaque surenchère l\'augmente de 10 % ; la somme n\'est dépensée que si tu remportes la candidate.', wait: 'next' },
        { sel: '#ct-bid', crit: true, text: 'À toi ! Surenchéris. Pour cette première fois, les rivales te laissent la place : la candidate sera à toi.', wait: 'click' },
        { sel: '.ct-card', crit: true, text: 'Adjugé ! Ta première recrue rejoint l\'agence. Les trois autres candidates, elles, partent chez les agences rivales : aux prochaines éditions, accumule de la Réputation pour surenchérir plus haut.', wait: 'next' },
        { sel: '#ct-next', crit: true, text: 'Termine le casting pour voir le récapitulatif.', wait: 'click' },
        { sel: '.ct-card', crit: true, text: 'Voici le récapitulatif : ta nouvelle recrue, la Réputation dépensée et ce qu\'il te reste. Le prochain Grand Casting aura lieu dans 4 semaines. Compose ensuite ton équipe depuis l\'agence.', wait: 'next' }],
      stepsReplay: [
        { text: 'Le Grand Casting s\'ouvre en fin de semaine, toutes les 4 semaines. Un bouton doré apparaît alors dans le planning.' },
        { text: 'Chaque candidate a un prix de départ en Réputation. Surenchéris pour l\'emporter : les agences rivales feront de même, chacune avec son caractère.' },
        { text: 'La Réputation dépensée est perdue, mais la mannequin remportée rejoint ta collection. Compose ensuite ton équipe depuis l\'agence.' }],
      guide: [
        { h: 'Un casting tous les 4 semaines', t: 'Le Grand Casting est la seule source de nouvelles mannequins. Il s\'ouvre en fin de semaine, toutes les 4 semaines.' },
        { h: 'Les enchères', t: 'Surenchéris pour l\'emporter. Les agences rivales ont chacune un caractère : certaines montent haut sur les raretés, d\'autres abandonnent vite.' },
        { h: 'Les raretés', t: 'Au début, seules les Figurantes et les Starlettes sont à ta portée. Les mannequins plus rares apparaissent aussi, mais toujours remportées par une autre agence tant que ta réputation ne les attire pas.' },
        { h: 'Équipe limitée', t: 'Ton équipe active est plafonnée par le niveau de l\'agence. Tu composes ton équipe au briefing, au début de chaque semaine.' }] },

    { id: 'formation', level: 3, icon: '🎓', title: 'Les formations', pitch: 'Investis de l\'argent pour faire progresser durablement une statistique de tes mannequins.', reward: { or: 300, rep: 0 }, grant: { or: 300 },
      steps: [
        { sel: byTitle('Formation'), text: 'Cette activité 🎓 est une formation : elle coûte de l\'or mais fait progresser une statistique. Clique dessus.', wait: 'click', before: 'formation', fallback: 'Aucune formation cette semaine : elles apparaissent régulièrement dans la frise.' },
        { sel: '#ag-envoyer', text: 'Envoie une mannequin se former.', wait: 'click' }],
      guide: [
        { h: 'À quoi ça sert', t: 'Une formation augmente une statistique de façon permanente. C\'est le moyen de rattraper les points faibles d\'une mannequin.' },
        { h: 'Le coût', t: 'La formation se paie à la validation de la semaine. Elle fatigue peu mais occupe un créneau.' },
        { h: 'Astuce', t: 'Forme une mannequin dans la statistique que demandent ses activités préférées. Plus tard, une salle de formation réduira les coûts.' }] },

    { id: 'tags', level: 4, icon: '🏷️', title: 'Tags et tenues', pitch: 'Les tags à l\'honneur et les tenues influencent tes gains : choisis bien qui envoyer et comment l\'habiller.', reward: { or: 400, rep: 5 }, grant: {},
      steps: [
        { sel: '.ag-chips .hon', text: 'Ces « tags à l\'honneur » changent chaque semaine. Une mannequin qui en possède gagne un bonus.', wait: 'next', fallback: 'Les tags à l\'honneur sont listés ici quand aucune activité n\'est sélectionnée.' },
        { sel: '.ag-o', text: 'Sélectionne une activité pour voir les tenues possibles.', wait: 'click' },
        { sel: '.ag-tn', text: 'Chaque activité est mieux réussie avec la bonne tenue. Débloque-les en progressant.', wait: 'next', fallback: 'Les tenues s\'affichent dans la fiche de la mannequin.' }],
      guide: [
        { h: 'Tags à l\'honneur', t: 'Quelques tags sont mis en avant chaque semaine. Chaque tag en commun apporte +5 % de gain, plafonné à ±10 %.' },
        { h: 'Tenues', t: 'Les tenues se débloquent avec l\'expérience de la mannequin. Certaines conviennent mieux à un type d\'activité ou aux goûts d\'un client.' },
        { h: 'Astuce', t: 'Regarde les tags de tes mannequins avant de planifier : une bonne correspondance rapporte plus que quelques points de stat.' }] },

    { id: 'scandales', level: 5, icon: '💥', title: 'Scandales et bonnes surprises', pitch: 'Les prestations peuvent mal tourner… ou très bien. Tu tranches avec des choix, chacun a ses conséquences.', reward: { or: 500, rep: 10 }, force: 'scandale',
      steps: [
        { sel: null, text: 'Désormais, une prestation peut déclencher un scandale. Pendant la séquence de la semaine, tu devras choisir l\'issue : argent, énergie, réputation, statistiques… Planifie une semaine et lance-la : un scandale t\'attend pour l\'apprendre.', wait: 'next' },
        { sel: '#ag-recap', text: 'Planifie quelques activités (clique sur un bloc, choisis une mannequin, envoie-la), puis ouvre le récapitulatif.', wait: 'click' },
        { sel: '#ag-go', text: 'Lance la semaine. Choisis calmement lors du scandale !', wait: 'click' }],
      guide: [
        { h: 'Les scandales', t: 'Une activité risquée, une mannequin fatiguée ou audacieuse augmentent la probabilité d\'un scandale. Sa gravité (mineur, moyen, majeur) fixe l\'ampleur des conséquences.' },
        { h: 'Tu tranches', t: 'Pendant la séquence de la semaine, un scénario s\'affiche avec 3 ou 4 choix. Chacun indique ses effets : argent, énergie, humeur, réputation, stat ou indisponibilité.' },
        { h: 'Les bonnes surprises', t: 'Une belle prestation peut aussi déclencher une bonne surprise : un mécène, un journaliste, une nomination… Tu choisis comment en profiter.' },
        { h: 'Réduire les risques', t: 'Une mannequin reposée, la statistique Malice et plus tard le cabinet juridique réduisent les risques.' }] },

    { id: 'caracteres', level: 6, icon: '🎭', title: 'Caractères et personnalités', pitch: 'Chaque mannequin a un caractère : il change ses réactions aux scandales et ses affinités.', reward: { or: 400, rep: 10 },
      steps: [
        { sel: '#ag-brief', text: 'Ouvre le Briefing : le caractère de chaque mannequin s\'y affiche sous son nom.', wait: 'click' },
        { sel: '.ag-box', text: 'Chaque caractère a des forces (et des faiblesses). Il module aussi l\'effet des scandales sur la mannequin.', wait: 'next' },
        { sel: '#ag-brief-ok', text: 'Referme le Briefing quand tu as terminé.', wait: 'click', fallback: 'Referme le Briefing avec la croix.' }],
      guide: [
        { h: 'Les caractères', t: 'Charme, Sensualité, Candeur, Audace, Malice, Endurance : le caractère d\'une mannequin décide de ses points forts et de sa manière de réagir.' },
        { h: 'Face aux scandales', t: 'Une mannequin Candide encaisse mal l\'humeur mais protège sa réputation ; une Audacieuse gagne en réputation mais s\'épuise. La ligne 🎭 te l\'indique à chaque scandale.' },
        { h: 'Composer l\'équipe', t: 'Mélange les caractères : une équipe variée résiste mieux aux imprévus.' }] },

    { id: 'vie', level: 6, icon: '💬', title: 'Vie privée', pitch: 'Tes mannequins ont une vie en dehors des shootings. Leurs imprévus te demandent des décisions.', reward: { or: 200, rep: 10 },
      steps: [
        { sel: () => [...document.querySelectorAll('#screen-agence [data-book]')].find(e => e.offsetParent), text: 'Clique sur le portrait d\'une mannequin pour ouvrir son book.', wait: 'click', fallback: 'Ouvre le book d\'une mannequin en cliquant sur son portrait.' },
        { sel: '#cw-book .bk-tab[data-tab="4"]', text: 'Ouvre l\'onglet « Vie privée » : sa situation, son affection pour l\'agence et son journal.', wait: 'click', fallback: 'Ouvre l\'onglet « Vie privée » du book.' },
        { sel: '#cw-book .bk-sec', text: 'L\'affection monte quand tu prends soin d\'elle et baisse si elle est délaissée. Plus elle est haute, plus elle te rapporte et moins elle songe à partir.', wait: 'next' },
        { sel: '#bk-x', text: 'Ferme le book. Les imprévus de leur vie te demanderont des choix pendant les semaines.', wait: 'click', fallback: 'Ferme le book avec la croix.' }],
      guide: [
        { h: 'Des évènements marquants', t: 'Une ou deux fois par semaine, il arrive quelque chose à l\'une de tes mannequins : une rupture, une fête, un coup de fatigue… L\'évènement se déroule pendant la semaine et tu choisis comment réagir.' },
        { h: 'La loyauté', t: 'Chaque mannequin a une loyauté envers ton agence (visible dans son book, onglet Carrière). Tes choix la font monter ou baisser. Une loyauté très basse la rend vulnérable aux offres des agences rivales.' },
        { h: 'Elles sont toutes différentes', t: 'L\'âge, le pays d\'origine, l\'énergie et l\'humeur d\'une mannequin influencent ce qui lui arrive.' }] },
    { id: 'locaux', level: 7, icon: '🏗️', title: 'Les locaux de l\'agence', pitch: 'Investis dans des équipements permanents : studio photo, détente, formation, juridique.', reward: { or: 0, rep: 0 }, grant: { or: 1500 },
      steps: [
        { sel: '#ag-locaux', text: 'Ouvre le menu des locaux.', wait: 'click' },
        { sel: '[data-loc="studio"]', text: 'Un cadeau de lancement vient d\'être versé : achète le studio photo (+5 % de gains photo).', wait: 'click', fallback: 'Choisis un local à améliorer.' },
        { sel: '#ag-locaux-ok', text: 'Ferme la fenêtre pour continuer.', wait: 'click', fallback: 'Ferme la fenêtre.' }],
      guide: [
        { h: 'Un investissement durable', t: 'Chaque local s\'améliore sur trois niveaux : studio photo (gains photo), espace détente (énergie et humeur), salle de formation (progression), cabinet juridique (moins de scandales).' },
        { h: 'Coût', t: 'L\'achat est unique, puis chaque niveau ajoute 40 de charges par semaine au loyer.' },
        { h: 'Paliers', t: 'Les niveaux 2 et 3 des locaux s\'ouvrent plus tard, avec la progression de l\'agence.' }] },

    { id: 'clients', level: 8, icon: '📇', title: 'Clients récurrents', pitch: 'Des clients reviennent si tu les satisfais : fidélité, bonus de gains, goûts à découvrir.', reward: { or: 500, rep: 15 },
      steps: [
        { sel: '#ag-clients', text: 'Ouvre le carnet de clients.', wait: 'click' },
        { sel: '.ag-box', text: 'Chaque client a une fidélité. Bien le servir la fait monter ; un scandale la fait chuter. Ses goûts se révèlent peu à peu.', wait: 'next' },
        { sel: '#ag-clients-ok', text: 'Referme le carnet.', wait: 'click', fallback: 'Referme le carnet.' }],
      guide: [
        { h: 'La fidélité', t: 'Chaque prestation pour un client modifie sa fidélité : superbe +8, réussie +4, correcte +2, échec −4. Un scandale la fait chuter ; un client non servi s\'éloigne doucement.' },
        { h: 'Les niveaux', t: 'Inconnu, Connaissance, Habitué, Partenaire, Légende. Chaque niveau ajoute 3 % de gains pour ses offres ; les Partenaires proposent des offres VIP.' },
        { h: 'Les goûts', t: 'Un tag, une tenue ou un caractère qui plaît à un client améliore la fidélité gagnée. Tu les découvres au fil des prestations.' }] },

    { id: 'monde', level: 9, icon: '📰', title: 'Actualité du monde', pitch: 'Crise, tendances, salons, grèves : l\'actualité du secteur change les règles de la semaine.', reward: { or: 300, rep: 15 },
      guide: [
        { h: 'Une actualité par période', t: 'Environ une semaine sur trois est marquée par un évènement du monde, qui dure de une à trois semaines. Il est annoncé dans le briefing et rappelé en haut du planning.' },
        { h: 'Bonne ou mauvaise nouvelle', t: 'Certains évènements dopent un type de métier (photo, vidéo, digital…), d\'autres le font chuter. D\'autres changent la réputation gagnée, les scandales, l\'humeur ou les charges de l\'agence.' },
        { h: 'S\'adapter', t: 'Compose ton équipe et ton planning en fonction : envoie tes meilleures mannequins là où l\'actualité souffle dans ton sens.' }] },
    { id: 'rivales', level: 9, icon: '🏆', title: 'Agences rivales', pitch: 'Un classement permanent : dépasse les autres agences pour toucher des récompenses.', reward: { or: 500, rep: 20 },
      steps: [
        { sel: '#ag-rivales', text: 'Ouvre le classement des agences.', wait: 'click' },
        { sel: '.ag-box', text: 'Chaque agence a sa spécialité. Tous les 4 semaines, les meilleures reçoivent une récompense.', wait: 'next' },
        { sel: '#ag-rivales-ok', text: 'Referme le classement.', wait: 'click', fallback: 'Referme le classement.' }],
      guide: [
        { h: 'Le classement', t: 'Ton agence est classée selon sa renommée, face à plusieurs agences rivales qui progressent en continu.' },
        { h: 'Récompenses', t: 'Tous les 4 semaines, le classement est arrêté : le 1er touche de l\'or et de la réputation, le 2e et le 3e une récompense réduite.' },
        { h: 'Mannequins phares', t: 'Chaque rivale a une mannequin phare. Certaines sont d\'une rareté que tu ne peux pas encore recruter.' }] },

    { id: 'contrats', level: 10, icon: '📝', title: 'Contrats de plusieurs semaines', pitch: 'Engage une mannequin sur un contrat de 2 à 4 semaines : bien payé, mais elle est bloquée.', reward: { or: 800, rep: 25 },
      steps: [
        { sel: '.ag-tab.long', text: 'Ouvre l\'onglet « Plusieurs jours » : les contrats de plusieurs semaines y figurent, avec un cadenas.', wait: 'click' },
        { sel: '.ag-o.contrat', text: 'Un contrat dure plusieurs semaines : la mannequin est engagée du lundi au mercredi chaque semaine, et payée 30 % de plus. Clique dessus.', wait: 'click', fallback: 'Les contrats de plusieurs semaines apparaissent dans « Plusieurs jours ».' }],
      guide: [
        { h: 'Un engagement', t: 'Une mannequin sous contrat travaille automatiquement du lundi au mercredi pendant 2 à 4 semaines (21 h par semaine). Il lui reste le jeudi, le vendredi et le samedi.' },
        { h: '+30 % de gains', t: 'Chaque semaine de contrat rapporte 30 % de plus que la même activité hors contrat.' },
        { h: 'Une limite', t: 'Tu peux avoir un contrat en cours pour 4 places d\'équipe. Une mannequin sous contrat ne peut pas quitter l\'équipe avant le terme.' }] },
    { id: 'vols', level: 10, icon: '🕵️', title: 'Offres volées et débauchage', pitch: 'Les rivales peuvent te souffler des offres, voire tenter de débaucher une mannequin mécontente.', reward: { or: 600, rep: 20 }, force: 'vol',
      steps: [
        { sel: '.ag-o.stolen', text: 'Une rivale vient de te piquer cette offre ! Clique dessus.', wait: 'click', before: 'vol', fallback: 'Aucune offre volée cette semaine : cela arrive régulièrement.' },
        { sel: '#ag-recup', text: 'Tu peux la récupérer contre un peu de réputation (un geste de bienvenue t\'est offert).', wait: 'click', fallback: 'Tu peux récupérer une offre volée contre de la réputation.' }],
      guide: [
        { h: 'Offres volées', t: 'Les rivales les plus fortes piquent 1 à 3 offres en début de semaine. Elles apparaissent hachurées dans la frise.' },
        { h: 'Les récupérer', t: 'Récupérer une offre coûte de la réputation, proportionnelle à son prestige. À toi de juger si elle en vaut la peine.' },
        { h: 'Débauchage', t: 'Une mannequin de mauvaise humeur peut être approchée par une rivale puissante. Tu auras 4 choix : retenir, négocier, la laisser filer… Prends soin de leur humeur !' }] },

    { id: 'duos', level: 11, icon: '👭', title: 'Binômes et ententes', pitch: 'Certaines offres demandent deux mannequins : leur entente change les gains et les risques.', reward: { or: 600, rep: 25 },
      steps: [
        { sel: () => [...document.querySelectorAll('.ag-o')].find(e => e.textContent.includes('👭')), text: 'Ce bloc marqué 👭 est un contrat à deux. Clique dessus.', wait: 'click', before: 'duo', fallback: 'Les contrats à deux sont marqués 👭 dans la frise.' },
        { sel: '.ag-fj', text: 'La fiche indique l\'entente des deux mannequins : Complices (+20 % de gains) ou Tendues (−10 %, scandales plus probables).', wait: 'next', fallback: 'La fiche d\'un contrat à deux précise l\'entente des deux mannequins.' }],
      guide: [
        { h: 'Contrats à deux', t: 'Jusqu\'à 2 par semaine : deux places sur le même créneau. Si la partenaire est absente, le gain chute de 30 %.' },
        { h: 'L\'entente', t: 'Elle dépend des caractères, des goûts et des tags en commun. Complices : +20 % de gains et moins de scandales. Tendues : −10 % et plus de scandales.' },
        { h: 'Événements', t: 'Une paire tendue peut se disputer, une paire complice peut créer de belles opportunités. Tu choisis comment réagir.' }] },

    { id: 'saisons', level: 12, icon: '🍂', title: 'Saisons et temps forts', pitch: 'Fashion Week, saison des maillots, fêtes… Le calendrier influence les gains selon les métiers.', reward: { or: 800, rep: 30 },
      steps: [
        { sel: '#ag-cal', text: 'Ce bandeau annonce l\'événement en cours. Clique pour voir le calendrier.', wait: 'click' },
        { sel: '.ag-box', text: 'Chaque mois de 4 semaines : une semaine d\'annonce, deux semaines de temps fort, une semaine calme. Prépare ton équipe !', wait: 'next' },
        { sel: '#ag-cal-ok', text: 'Referme le calendrier.', wait: 'click', fallback: 'Referme le calendrier.' }],
      guide: [
        { h: 'Le cycle', t: 'Un événement dure un mois : annonce, deux semaines actives, une semaine calme. Huit événements se succèdent.' },
        { h: 'Les effets', t: 'Chaque temps fort valorise certains métiers (gains), peut modifier les scandales, et rend jusqu\'à 2 offres événementielles (✨, prestige +1).' },
        { h: 'Anticiper', t: 'Pendant l\'annonce, forme et repose les mannequins adaptées à l\'événement à venir.' }] },

    { id: 'locaux2', level: 13, icon: '💎', title: 'Locaux avancés et offres VIP', pitch: 'Le niveau 2 des locaux et des offres VIP très bien payées pour tes meilleurs clients.', reward: { or: 1000, rep: 30 },
      steps: [
        { sel: '#ag-locaux', text: 'Ouvre les locaux : les améliorations de niveau 2 sont disponibles.', wait: 'click' },
        { sel: '.ag-box', text: 'Chaque amélioration coûte plus cher mais apporte plus. Les offres VIP (+25 %) viennent de clients Partenaires.', wait: 'next' },
        { sel: '#ag-locaux-ok', text: 'Referme la fenêtre.', wait: 'click', fallback: 'Referme la fenêtre.' }],
      guide: [
        { h: 'Locaux niveau 2', t: 'Les équipements du niveau 2 donnent des bonus doublés. Pense à garder une réserve d\'or pour les charges hebdomadaires.' },
        { h: 'Offres VIP', t: 'Un client de niveau Partenaire ou plus peut te proposer une offre VIP : +25 % de gains, mais un standing exigeant.' }] },

    { id: 'locaux3', level: 14, icon: '🏛️', title: 'Locaux d\'excellence', pitch: 'Le niveau 3 des locaux : l\'agence atteint son plein potentiel.', reward: { or: 1500, rep: 40 },
      steps: [
        { sel: '#ag-locaux', text: 'Ouvre les locaux : le niveau 3 est maintenant accessible.', wait: 'click' },
        { sel: '#ag-locaux-ok', text: 'Referme la fenêtre.', wait: 'click', fallback: 'Referme la fenêtre.' }],
      guide: [
        { h: 'Excellence', t: 'Le niveau 3 est l\'investissement le plus cher, mais aussi le plus puissant : studio photo +15 %, juridique −30 % de scandales, formation +75 %, détente maximale.' },
        { h: 'Rareté Divine', t: 'À ce niveau, ta réputation attire les mannequins de rareté Divine, les plus rares du jeu.' }] },

    { id: 'legende', level: 15, icon: '🏅', title: 'Objectifs Légende', pitch: 'Le sommet : des objectifs de long terme pour entrer dans la légende de l\'agence.', reward: { or: 3000, rep: 100 },
      steps: [
        { sel: '#cwp-goals', text: 'Ce bouton ouvre tes objectifs de légende.', wait: 'click', fallback: 'Les objectifs sont dans le menu Aide.' }],
      guide: [
        { h: 'Plus de limite', t: 'Tu as tout débloqué ! L\'agence continue sans fin : saisons, rivales, nouvelles mannequins.' },
        { h: 'Objectifs Légende', t: 'Une liste d\'objectifs de long terme (numéro 1, locaux maximum, clients légendaires, une Divine dans l\'équipe…) pour suivre ta progression.' }] }
  ];
  const BY = {}; FEATS.forEach(f => { BY[f.id] = f; });

  /* ── Etat ────────────────────────────────────────────────────────────── */
  function prog() {
    const a = A().ensure();
    if (!a.prog) {                                              // première fois : les features déjà atteintes sont considérées comme vues
      a.prog = { seen: {}, done: {}, force: {}, all: false, hint: {} };
      const lv = A().niveauAgence(a.renommee); FEATS.forEach(f => { if (f.level <= lv && f.level > 1 && a.semaine > 1) a.prog.seen[f.id] = true; });
    }
    return a.prog;
  }
  const raw = () => { try { return CWGameState.getPlayer().agence || {}; } catch (e) { return {}; } };     // lecture sans créer l'état (évite toute récursion)
  const level = () => A().niveauAgence(raw().renommee || 0);
  const all = () => !!(raw().prog && raw().prog.all);
  const has = id => { try { const f = BY[id]; if (!f || !A()) return true; return all() || level() >= f.level; } catch (e) { return true; } };
  const cap = (lv = level()) => (all() ? 12 : CAP[Math.max(0, Math.min(CAP.length, lv) - 1)]);
  const rarityOk = r => { try { return all() || level() >= (RAR_LVL[r] || 1); } catch (e) { return true; } };
  const rarityLevel = r => RAR_LVL[r] || 1;
  const allRaritiesOk = () => RAR_ORDER.every(rarityOk);
  const setAll = v => { prog().all = !!v; CWGameState.save && CWGameState.save(); };
  function consumeForce(k) { const p = prog(); if (p.force[k]) { delete p.force[k]; return true; } return false; }

  /* Mannequin « phare » d'une rivale : une rareté encore verrouillée → on ne la voit que chez la rivale. */
  function vitrine(rivalId) {
    try {
      const chars = CWGameState.get().characters || CWGameState.getCharDefs(); const lvl = level();
      let h = 0; String(rivalId + ':' + Math.floor((A().ensure().semaine - 1) / 12)).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
      const locked = RAR_ORDER.filter(r => !rarityOk(r)); const pool0 = locked.length ? locked : ['legendary', 'mythic'];
      const rar = pool0[Math.min(pool0.length - 1, h % Math.min(2, pool0.length))];
      const list = chars.filter(c => c.rarity === rar && c.evolutionStage === 0 && !(CWGameState.getPlayer().collection || []).some(x => x.charId === c.id));
      if (!list.length) return null; const c = list[h % list.length];
      return { charId: c.id, name: c.name, rarity: c.rarity, rarityName: RAR_NAME[c.rarity], locked: !rarityOk(c.rarity), portrait: c.portrait };
    } catch (e) { return null; }
  }

  /* ── CSS ─────────────────────────────────────────────────────────────── */
  function css() {
    if ($('#cwp-css')) return; const st = document.createElement('style'); st.id = 'cwp-css'; st.textContent = `
    .cwp-ov{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(40,24,70,.78),rgba(10,6,20,.93));font-family:'Figtree',sans-serif;color:#F4EEFF}
    .cwp-card{width:min(620px,92vw);max-height:88vh;overflow:auto;background:linear-gradient(160deg,#231838,#150E24);border:1px solid rgba(227,197,143,.55);border-radius:22px;box-shadow:0 20px 70px rgba(0,0,0,.6),0 0 40px rgba(227,197,143,.15);padding:26px 30px;text-align:center;position:relative}
    .cwp-card .ic{font-size:3.6rem;line-height:1;filter:drop-shadow(0 0 18px rgba(227,197,143,.6))}
    .cwp-card .tag{display:inline-block;margin-top:10px;padding:3px 14px;border-radius:99px;background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;font:800 .72rem 'Figtree';letter-spacing:.14em}
    .cwp-card h2{font:700 1.7rem 'Red Hat Display','Figtree',sans-serif;margin:10px 0 6px;color:#F0D9A4}
    .cwp-card p{color:#C9BEDD;line-height:1.5;margin:6px 0}
    .cwp-perks{display:flex;flex-direction:column;gap:6px;margin:14px 0;text-align:left}
    .cwp-perks div{background:rgba(227,197,143,.08);border:1px solid rgba(227,197,143,.25);border-radius:12px;padding:8px 12px;font-size:.88rem}
    .cwp-acts{display:flex;gap:10px;justify-content:center;margin-top:16px;flex-wrap:wrap}
    .cwp-btn{border:1px solid rgba(227,197,143,.5);background:rgba(227,197,143,.08);color:#F4EEFF;border-radius:99px;padding:9px 20px;font:700 .9rem 'Figtree';cursor:pointer}
    .cwp-btn.go{background:linear-gradient(135deg,#F0D9A4,#D4AC66);color:#150E24;border-color:transparent}
    .cwp-btn:hover{filter:brightness(1.12)}
    .cwp-sec{text-align:left;margin:10px 0;padding:10px 14px;border-left:3px solid #D4AC66;background:rgba(255,255,255,.03);border-radius:0 12px 12px 0}
    .cwp-sec b{color:#F0D9A4;display:block;margin-bottom:3px}.cwp-sec span{color:#C9BEDD;font-size:.9rem;line-height:1.45}
    .cwp-help{width:min(860px,94vw);text-align:left}
    .cwp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-top:12px}
    .cwp-it{border:1px solid rgba(227,197,143,.3);border-radius:14px;padding:11px 13px;background:rgba(255,255,255,.03);cursor:pointer;display:flex;gap:10px;align-items:flex-start;text-align:left;color:inherit;font:inherit}
    .cwp-it:hover{border-color:#E3C58F;background:rgba(227,197,143,.08)}
    .cwp-it.lock{opacity:.5;cursor:default}.cwp-it .i{font-size:1.6rem}.cwp-it small{display:block;color:#A79CC0;font-size:.74rem;margin-top:2px}
    .cwp-new{display:inline-block;white-space:nowrap;background:#EE8A97;color:#150E24;border-radius:99px;padding:1px 8px;font:800 .62rem 'Figtree';margin-left:6px}
    /* tutoriel */
    .cwt{position:fixed;inset:0;z-index:9600;pointer-events:none;font-family:'Figtree',sans-serif}
    .cwt .bl{position:fixed;background:rgba(8,4,18,.72);pointer-events:auto;transition:all .25s;z-index:1}
    .cwt .ring{z-index:2;position:fixed;border:2px solid #F0D9A4;border-radius:12px;box-shadow:0 0 0 4px rgba(227,197,143,.25),0 0 28px rgba(227,197,143,.7);pointer-events:none;animation:cwtP 1.3s ease-in-out infinite;transition:all .25s}
    @keyframes cwtP{50%{box-shadow:0 0 0 9px rgba(227,197,143,.12),0 0 40px rgba(227,197,143,.9)}}
    .cwt .tip{z-index:3;position:fixed;width:min(340px,86vw);background:linear-gradient(160deg,#2A1D45,#1B1230);border:1px solid #E3C58F;border-radius:16px;padding:14px 16px;color:#F4EEFF;box-shadow:0 12px 40px rgba(0,0,0,.6);pointer-events:auto;font-size:.92rem;line-height:1.45}
    .cwt .tip .hd{display:flex;justify-content:space-between;color:#E3C58F;font:800 .7rem 'Figtree';letter-spacing:.12em;margin-bottom:6px}
    .cwt .tip .sk{background:none;border:0;color:#A79CC0;cursor:pointer;font:600 .74rem 'Figtree';text-decoration:underline;padding:0}
    .cwt .tip .nx{margin-top:10px;float:right}
    .cwp-aid{position:relative}
    .cwp-aid.pulse::after{content:'';position:absolute;inset:-3px;border-radius:99px;border:2px solid #EE8A97;animation:cwtP 1.2s infinite}
    `; document.head.appendChild(st);
  }

  /* ── Fenêtres ────────────────────────────────────────────────────────── */
  function _overlay(html) { css(); const o = document.createElement('div'); o.className = 'cwp-ov'; o.innerHTML = html; document.body.appendChild(o); if (window.gsap) { gsap.fromTo(o, { opacity: 0 }, { opacity: 1, duration: .25 }); gsap.fromTo(o.firstElementChild, { y: 40, scale: .92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .55, ease: 'back.out(1.5)' }); } return o; }
  const _close = o => { if (!o || !o.parentNode) return; if (window.gsap) gsap.to(o, { opacity: 0, duration: .2, onComplete: () => o.remove() }); else o.remove(); };
  const busy = () => !!($('.cwp-ov') || $('.cwt') || $('#cwseq') || $('.ag-modal'));

  function perksOf(f) {
    const out = []; const L = f.level, prev = CAP[L - 2] || 0, now = CAP[L - 1];
    if (now > prev) out.push(`👥 Équipe active : <b>${now} mannequins</b>`);
    Object.entries(RAR_LVL).forEach(([r, l]) => { if (l === L && L > 1) out.push(`🌟 Nouvelle rareté recrutable : <b>${RAR_NAME[r]}</b>`); });
    if (f.grant && f.grant.or) out.push(`🎁 Cadeau de lancement : <b>${f.grant.or} or</b>`);
    return out;
  }
  function showNouveaute(f) {
    return new Promise(res => {
      const lv = f.level; const p = perksOf(f);
      if (f.grant && f.grant.or && !prog().done['g_' + f.id]) { prog().done['g_' + f.id] = true; try { CWGameState.modifyResources({ gold: f.grant.or }); } catch (er) {} }
      const o = _overlay(`<div class="cwp-card"><div class="ic">${f.icon}</div><div><span class="tag">${lv > 1 ? `L'AGENCE PASSE NIVEAU ${lv}` : 'BIENVENUE'} · NOUVEAUTÉ</span></div><h2>${esc(f.title)}</h2><p>${esc(f.pitch)}</p>${p.length ? `<div class="cwp-perks">${p.map(x => `<div>${x}</div>`).join('')}</div>` : ''}
        <div class="cwp-acts">${f.auto ? '<button class="cwp-btn go" data-a="play">Continuer ▶</button>' : '<button class="cwp-btn go" data-a="play">▶ Lancer le tutoriel</button><button class="cwp-btn" data-a="later">Plus tard</button>'}</div></div>`);
      if (window.CWFX) { setTimeout(() => { CWFX.burst(innerWidth / 2, innerHeight * .35, 'stars', 1.4); CWFX.burst(innerWidth * .2, innerHeight * .9, 'conf', .8); CWFX.burst(innerWidth * .8, innerHeight * .9, 'conf', .8); CWFX.sfx && CWFX.sfx('fanfare'); }, 250); }
      o.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const act = b.dataset.a; _close(o); res(act); });
    });
  }
  function showGuide(id, after) {
    const f = BY[id]; if (!f) return; const rew = f.reward || {};
    const o = _overlay(`<div class="cwp-card cwp-help" style="text-align:left"><div style="text-align:center"><div class="ic">${f.icon}</div><span class="tag">GUIDE</span><h2>${esc(f.title)}</h2></div>
      ${f.guide.map(s => `<div class="cwp-sec"><b>${esc(s.h)}</b><span>${esc(s.t)}</span></div>`).join('')}
      ${after && (rew.or || rew.rep) ? `<p style="text-align:center;color:#9CC9AE">🎓 Tutoriel terminé : ${rew.or ? `<b>+${rew.or} or</b>` : ''} ${rew.rep ? `<b>+${rew.rep} réputation</b>` : ''}</p>` : ''}
      <div class="cwp-acts"><button class="cwp-btn go" data-a="ok">${after ? 'Compris !' : 'Fermer'}</button>${after ? '' : (f.steps && f.id !== 'core' ? '<button class="cwp-btn" data-a="replay">↻ Rejouer le tutoriel</button>' : '')}</div></div>`);
    o.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; _close(o); if (b.dataset.a === 'replay') setTimeout(() => startTuto(id, true), 300); });
  }

  /* ── Casting scripté du tutoriel ─────────────────────────────────────── */
  const castingRarete = () => { try { const c = CWGameState.getPlayer().currentCasting; return c && c.candidates[0] ? c.candidates[0].rarity : null; } catch (e) { return null; } };
  /** Transforme (ou crée) le casting en cours : la 1re candidate est une Peu Commune abordable que les rivales ne contestent pas ; les autres partiront chez les rivales. */
  function prepareCastingTuto() {
    const P = CWGameState.getPlayer(); let c = P.currentCasting;
    if (!c) { CWGameState.openMonthlyCasting(Math.max(1, Math.round(A().ensure().semaine / 4))); c = P.currentCasting; }
    if (!c || c.tuto || c.candidates.some(x => x.status !== 'active' && !x.locked)) return;
    const defs = CWGameState.getCharDefs(); const ownedLines = new Set((P.collection || []).map(i => (CWGameState.getCharDef(i.charId) || {}).evolutionLine).filter(Boolean));
    const dispo = x => !x.locked && x.status === 'active' && !x.isOwnedLineage;
    let T0 = c.candidates.find(x => dispo(x) && x.rarity === 'uncommon');
    if (!T0) {
      const pool = defs.filter(d => d.evolutionStage === 0 && d.rarity === 'uncommon' && !ownedLines.has(d.evolutionLine));
      if (pool.length) { const d = pool[Math.floor(Math.random() * pool.length)]; const bp = (CWGameState.get().config.combat.castingBasePriceByRarity || {}).uncommon || 200;
        T0 = { id: 'cand_tuto', charId: d.id, rarity: 'uncommon', isOwnedLineage: false, basePrice: bp, currentBid: bp, currentLeader: null, status: 'active' }; }
      else T0 = c.candidates.find(dispo);
    }
    if (!T0) return;
    c.candidates = [T0].concat(c.candidates.filter(x => x !== T0 && x.charId !== T0.charId));
    c.activeIndex = 0; c.tuto = true;
    c.rivals.forEach(r => { r.ceilingMult = 0; r.capriceChance = 0; });           // elles abandonnent dès la première surenchère
    const rep = P.reputation || 0; const price = Math.max(40, Math.min(T0.basePrice || 100, Math.floor(rep * 0.5)));
    T0.basePrice = price; T0.currentBid = price; const next = Math.ceil(price * 1.2) + 2; if (rep < next) P.reputation = next + 5;
    try { CWGameState.updatePlayer({}); } catch (e) {}
  }

  /** Filet de sécurité : fabrique un casting complet sans passer par le tirage du moteur. */
  function fallbackCasting() {
    const P = CWGameState.getPlayer(); const defs = CWGameState.getCharDefs();
    const owned = new Set((P.collection || []).map(i => (CWGameState.getCharDef(i.charId) || {}).evolutionLine).filter(Boolean));
    const base = defs.filter(d => d.evolutionStage === 0 && !owned.has(d.evolutionLine));
    const shuffle = a => a.slice().sort(() => Math.random() - .5);
    const pick = [].concat(shuffle(base.filter(d => d.rarity === 'uncommon')).slice(0, 1), shuffle(base.filter(d => d.rarity !== 'uncommon')).slice(0, 3));
    if (!pick.length) throw new Error('aucune mannequin disponible pour le casting');
    const price = r => ((CWGameState.get().config.combat.castingBasePriceByRarity || {})[r]) || 100;
    const arch = (window.CWGameDatabase && CWGameDatabase.CASTING_RIVAL_ARCHETYPES || []).slice(0, 3);
    const rivals = (arch.length ? arch : [{ name: 'Maison Prestige', icon: '👑', color: '#E3C58F', tagline: '', ceilingMult: 2, capriceChance: 0 }]).map((x, i) => ({ id: 'rival_' + i, name: x.name, icon: x.icon, color: x.color, tagline: x.tagline, ceilingMult: x.ceilingMult, capriceChance: x.capriceChance, rarityFocus: !!x.rarityFocus, aggression: .8 }));
    P.currentCasting = { id: 'casting_' + Date.now(), openedAt: Date.now(), activeIndex: 0, rivals,
      candidates: pick.map((d, i) => ({ id: 'cand_' + Date.now() + '_' + i, charId: d.id, rarity: d.rarity, isOwnedLineage: false, basePrice: price(d.rarity), currentBid: price(d.rarity), currentLeader: null, status: 'active' })) };
  }
  function ensureCastingTuto() {
    const P = CWGameState.getPlayer();
    try { prepareCastingTuto(); } catch (e) { window.__tutoErr = 'prepare: ' + (e && e.message || e); console.error('[Tuto casting]', e); }
    if (!P.currentCasting || !P.currentCasting.candidates || !P.currentCasting.candidates.length) {
      try { fallbackCasting(); prepareCastingTuto(); } catch (e) { window.__tutoErr = 'secours: ' + (e && e.message || e); console.error('[Tuto casting secours]', e); }
    }
    try { if (window.CWAgenceUI && document.getElementById('ag-casting') == null) CWAgenceUI.render(); } catch (e) {}
    return !!P.currentCasting;
  }

  /* ── Moteur de tutoriel ──────────────────────────────────────────────── */
  let T = null;
  function startTuto(id, replay) {
    const f = BY[id]; if (!f || T) return; css();
    if (!((replay && f.stepsReplay) || f.steps || []).length) { try { showGuide(id, false); } catch (e) {} return; }
    T = { f, i: -1, steps: (replay && f.stepsReplay) ? f.stepsReplay : f.steps, replay: !!replay, root: document.createElement('div'), poll: 0, cleanup: [] }; T.root.className = 'cwt';
    T.root.innerHTML = '<div class="bl" data-b="t"></div><div class="bl" data-b="l"></div><div class="bl" data-b="r"></div><div class="bl" data-b="b"></div><div class="ring"></div><div class="tip"></div>';
    document.body.appendChild(T.root);
    if (f.force && !replay) prog().force[f.force] = true;
    nextStep();
    T.poll = setInterval(tick, 160);
  }
  function endTuto(done) {
    if (!T) return; clearInterval(T.poll); T.root.remove(); const { f, replay } = T; T = null;
    if (done) { const p = prog(); const first = !p.done[f.id]; p.done[f.id] = true;
      if (first && !replay && f.reward) { try { CWGameState.modifyResources({ gold: f.reward.or || 0 }); const P = CWGameState.getPlayer(); P.reputation = (P.reputation || 0) + (f.reward.rep || 0); } catch (e) {} }
      pending.push({ id: f.id, reward: first && !replay }); if (window.CWFX) CWFX.sfx && CWFX.sfx('chime'); }
    try { CWGameState.save && CWGameState.save(); } catch (e) {}
    refreshAid();
  }
  function nextStep() { T.i++; T.waitStart = Date.now(); T.click = false;
    const f = T.f; const s = T.steps[T.i]; if (!s) { endTuto(true); return; }
    if (s.before === 'banner') {                                              // casting scripté + bandeau d'ouverture, puis étape suivante
      T.step = null; const myT = T;
      try { ensureCastingTuto(); if (window.CWAgenceUI) CWAgenceUI.render(); } catch (e) { console.error('[Tuto casting]', e); }
      const go = () => { if (T === myT) nextStep(); };
      try { (window.CWAgenceUI && CWAgenceUI.annoncerCasting ? CWAgenceUI.annoncerCasting() : Promise.resolve()).then(go, go); } catch (e) { go(); }
      return;
    }
    if (s.before) { try { const a = A().ensure(); if (s.before === 'vol') A().forceVol && A().forceVol();
        const o = a.offres.find(x => s.before === 'vol' ? x.volee : s.before === 'formation' ? x.kind === 'formation' : s.before === 'duo' ? x.duo : false);
        if (o && window.CWAgenceUI && CWAgenceUI.focusDay) CWAgenceUI.focusDay(o.long ? 0 : o.jour); else if (window.CWAgenceUI) CWAgenceUI.render(); } catch (e) {} }
    T.step = s; T.shown = -1; tick();
  }
  const targetOf = s => { if (!s.sel) return null; try { return typeof s.sel === 'function' ? s.sel() : $(s.sel); } catch (e) { return null; } };
  function tick() {
    if (!T || !T.step) return; const s = T.step; let el = targetOf(s); const tip = $('.tip', T.root);
    const missing = !el || !el.offsetParent && el.tagName !== 'BODY'; let waitedLong = Date.now() - T.waitStart > 1600;
    if (missing && s.crit && T.f.id === 'casting') {                       // étape qui exige l'écran du casting : on ne passe JAMAIS en simple texte
      const onCast = !!document.querySelector('#screen-casting.active');
      if (s.sel === '#ag-casting') { if (Date.now() - (T.lastEnsure || 0) > 700) { T.lastEnsure = Date.now(); ensureCastingTuto(); } }
      else if (!onCast && Date.now() - T.waitStart > 1200) { T.i = Math.max(0, T.steps.findIndex(x => x.sel === '#ag-casting') - 1); return nextStep(); }   // retour au bouton doré
      if (Date.now() - T.waitStart > 5000 && tip) { tip.style.display = ''; tip.innerHTML = '<div class="hd"><span>🎬 LE GRAND CASTING</span></div>Le casting ne s\'ouvre pas. Diagnostic : ' + esc(window.__tutoErr || 'aucune erreur') + '<br><button class="cwp-btn go nx" data-n="2">Fermer</button>'; tip.onclick = e => { if (e.target.closest('[data-n]')) endTuto(false); }; }
      return;
    }
    if (missing && s.sel && !waitedLong) { tip.style.display = 'none'; $('.ring', T.root).style.display = 'none'; layoutBlock(null); return; }
    const needNext = s.wait === 'next' || !s.sel || missing || (el && el.disabled === true);                   // pas de cible : message à lire
    if (typeof s.wait === 'function' && s.wait()) { return nextStep(); }
    if (T.step !== s) return;
    const key = s.sel + ':' + needNext + ':' + (missing ? 'm' : 'o'); const rect = (!missing && el) ? el.getBoundingClientRect() : null;
    layoutBlock(rect, needNext);
    if (T.shown !== key) {
      T.shown = key; const total = T.steps.length;
      tip.style.display = ''; tip.innerHTML = `<div class="hd"><span>${esc(T.f.icon)} ${esc(T.f.title.toUpperCase())}</span><span>${T.i + 1}/${total}</span></div>${esc(missing && s.fallback ? s.fallback : (typeof s.text === 'function' ? s.text() : s.text))}<br>${needNext ? '<button class="cwp-btn go nx" data-n="1">Compris →</button>' : ''}<button class="sk" data-s="1">Passer le tutoriel</button><div style="clear:both"></div>`;
      if (window.gsap) gsap.fromTo(tip, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .3 });
      tip.onclick = e => { if (e.target.closest('[data-n]')) nextStep(); else if (e.target.closest('[data-s]')) endTuto(false); };
      if (!needNext && el) { const h = () => { T.click = true; setTimeout(() => { if (T && T.step === s) nextStep(); }, 60); }; el.addEventListener('click', h, { once: true, capture: true }); T.cleanup.push(() => el.removeEventListener('click', h, true)); }
    }
    if (rect) placeTip(tip, rect); else { tip.style.left = (innerWidth / 2 - tip.offsetWidth / 2) + 'px'; tip.style.top = (innerHeight / 2 - tip.offsetHeight / 2) + 'px'; }
  }
  function layoutBlock(rect, solid) {
    const r = $('.ring', T.root); const B = k => $(`[data-b="${k}"]`, T.root); const W = innerWidth, H = innerHeight;
    if (!rect) { r.style.display = 'none'; const bl = [['t', 0, 0, W, H], ['l', 0, 0, 0, 0], ['r', 0, 0, 0, 0], ['b', 0, 0, 0, 0]]; bl.forEach(([k, x, y, w, h]) => { const e = B(k); e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; }); return; }
    const p = 6; const x = rect.left - p, y = rect.top - p, w = rect.width + 2 * p, h = rect.height + 2 * p;
    r.style.display = ''; r.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    B('t').style.cssText = `left:0;top:0;width:${W}px;height:${Math.max(0, y)}px`; B('b').style.cssText = `left:0;top:${y + h}px;width:${W}px;height:${Math.max(0, H - y - h)}px`;
    B('l').style.cssText = `left:0;top:${y}px;width:${Math.max(0, x)}px;height:${h}px`; B('r').style.cssText = `left:${x + w}px;top:${y}px;width:${Math.max(0, W - x - w)}px;height:${h}px`;
    if (solid) { const hole = document.createElement('div'); }
    let cov = $('.cov', T.root); if (!cov) { cov = document.createElement('div'); cov.className = 'bl cov'; cov.style.background = 'transparent'; T.root.appendChild(cov); } cov.style.cssText = solid ? `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:transparent;pointer-events:auto` : 'display:none';
  }
  function placeTip(tip, r) {
    const tw = tip.offsetWidth || 320, th = tip.offsetHeight || 110; let x = r.left + r.width / 2 - tw / 2, y = r.bottom + 16;
    if (y + th > innerHeight - 8) y = r.top - th - 16; if (y < 8) { y = Math.min(innerHeight - th - 8, r.top + r.height / 2 - th / 2); x = r.right + 16; if (x + tw > innerWidth - 8) x = r.left - tw - 16; }
    tip.style.left = Math.max(8, Math.min(innerWidth - tw - 8, x)) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }

  /* ── Boucle d'inactivité : nouveautés puis guides ─────────────────────── */
  const pending = [];
  let running = false;
  async function tickIdle() {
    if (running || T || busy()) return; let a; try { a = A().ensure(); } catch (e) { return; }
    if (pending.length) { running = true; try { const q = pending.shift(); showGuide(q.id, q.reward); await wait(300); } finally { running = false; } return; }
    if (!document.querySelector('#screen-agence') || !$('#screen-agence').offsetParent || !$('#screen-agence .ag-foot')) return;
    running = true;
    try {
      const p = prog(); const lv = level();
      const f = FEATS.find(x => x.level <= lv && x.level > 1 && !p.seen[x.id]);
      if (f) { if (!f.auto) p.seen[f.id] = true;
        const act = await showNouveaute(f); await readLetter(f.level);              // 1) niveau atteint et options débloquées  2) lettre  3) tutoriel
        if (f.auto) p.seen[f.id] = true;
        if (act === 'play' || f.auto) { await wait(300); startTuto(f.id); } else refreshAid(); }
      else if (p.seen.casting && has('casting') && CWGameState.getPlayer().currentCasting && a.castingAnnonce !== CWGameState.getPlayer().currentCasting.id && window.CWAgenceUI && CWAgenceUI.annoncerCasting) { await CWAgenceUI.annoncerCasting(); }
      else if (!p.seen.core && a.semaine <= 1) { p.seen.core = true; const act = await showNouveaute({ ...BY.core, level: 1 }); if (act === 'play') { await wait(300); startTuto('core'); } }
    } finally { running = false; }
  }
  setInterval(tickIdle, 900);

  /* ── Menu Aide + Objectifs ───────────────────────────────────────────── */
  const GOALS = [
    { id: 'n1', icon: '👑', t: 'Numéro 1 du classement', f: () => { const c = A().classement(); const me = c.find(x => x.joueur); return [me.rang === 1 ? 1 : 0, 1, me.rang === 1 ? 'Rang 1' : 'Rang ' + me.rang]; } },
    { id: 'loc', icon: '🏗️', t: 'Tous les locaux au niveau 3', f: () => { const l = A().locauxInfo(); const s = l.reduce((x, y) => x + (y.niveau || 0), 0); return [s, l.length * 3, s + ' / ' + l.length * 3]; } },
    { id: 'cli', icon: '📇', t: '4 clients Légende', f: () => { const n = A().clientsInfo().filter(c => c.niveau >= 4).length; return [n, 4, n + ' / 4']; } },
    { id: 'ren', icon: '⭐', t: 'Renommée de 20 000', f: () => { const r = Math.round(A().ensure().renommee); return [Math.min(r, 20000), 20000, r + ' / 20 000']; } },
    { id: 'div', icon: '🌹', t: 'Une Divine dans l\'agence', f: () => { const n = (CWGameState.getPlayer().collection || []).filter(c => (CWGameState.getCharDef(c.charId) || {}).rarity === 'mythic').length; return [Math.min(n, 1), 1, n ? 'Obtenue' : 'À recruter']; } }
  ];
  function openGoals() {
    const rows = GOALS.map(g => { let v = [0, 1, '?']; try { v = g.f(); } catch (e) {} const pc = Math.min(100, Math.round(100 * v[0] / v[1]));
      return `<div class="cwp-sec" style="border-color:${pc >= 100 ? '#9CC9AE' : '#D4AC66'}"><b>${g.icon} ${esc(g.t)} ${pc >= 100 ? '✅' : ''}</b><span>${esc(v[2])}</span><div style="height:6px;background:rgba(255,255,255,.1);border-radius:99px;margin-top:6px"><i style="display:block;height:100%;width:${pc}%;background:linear-gradient(90deg,#D4AC66,#F0D9A4);border-radius:99px"></i></div></div>`; }).join('');
    const o = _overlay(`<div class="cwp-card cwp-help" style="text-align:left"><div style="text-align:center"><div class="ic">🏅</div><span class="tag">LÉGENDE</span><h2>Objectifs de l'agence</h2></div>${rows}<div class="cwp-acts"><button class="cwp-btn go" data-a="ok">Fermer</button></div></div>`);
    o.addEventListener('click', e => { if (e.target.closest('[data-a]') || e.target === o) _close(o); });
  }
  function readLetter(lvl, force) {
    return new Promise(res => { try { const p = prog(); if (!window.CWPrologue || !CWPrologue.letterFor(lvl) || (!force && p.done['l_' + lvl])) return res(); p.done['l_' + lvl] = true; CWPrologue.showLetter(lvl, res); } catch (e) { res(); } });
  }
  function openHelp() {
    const lv = level(); const p = prog();
    const item = f => { const ok = has(f.id); const todo = ok && !p.done[f.id] && f.id !== 'core' && p.seen[f.id];
      return `<button class="cwp-it ${ok ? '' : 'lock'}" data-g="${ok ? f.id : ''}"><span class="i">${ok ? f.icon : '🔒'}</span><span><b>${esc(ok ? f.title : 'Niveau ' + f.level)}</b>${todo ? '<span class="cwp-new">TUTO À FAIRE</span>' : ''}<small>${ok ? esc(f.pitch) : 'Se débloque au niveau ' + f.level + ' de l\'agence'}</small></span></button>`; };
    const raret = RAR_ORDER.map(r => `<span style="padding:2px 9px;border-radius:99px;border:1px solid rgba(227,197,143,.35);margin-right:5px;display:inline-block;margin-top:5px;${rarityOk(r) ? '' : 'opacity:.4'}">${rarityOk(r) ? '✓' : '🔒 niv. ' + RAR_LVL[r]} ${RAR_NAME[r]}</span>`).join('');
    const o = _overlay(`<div class="cwp-card cwp-help"><div style="text-align:center"><div class="ic">📖</div><span class="tag">AIDE</span><h2>Guide de l'agence</h2><p>Niveau ${lv} · équipe active : ${cap()} mannequins</p></div>
      <div class="cwp-grid">${FEATS.map(item).join('')}</div>
      <div class="cwp-sec" style="margin-top:14px"><b>Raretés recrutables</b><span>Ta réputation attire des mannequins de plus en plus confirmées.</span><div style="margin-top:4px">${raret}</div></div>
      ${(() => { const L = window.CWPrologue ? Object.keys(CWPrologue.letters).map(Number).filter(n => p.done['l_' + n]) : []; return L.length ? `<div class="cwp-sec" style="margin-top:14px"><b>✉️ Lettres de Madame Vance</b><span>Relis les messages laissés pour toi.</span><div style="margin-top:6px">${L.map(n => `<button class="cwp-btn" data-l="${n}" style="margin:3px 5px 0 0;padding:4px 12px;font-size:.75rem">Niveau ${n}</button>`).join('')}</div></div>` : ''; })()}
      <div style="margin-top:10px;font-size:.78rem;color:#A79CC0"><label><input type="checkbox" id="cwp-all" ${p.all ? 'checked' : ''}> Mode test : tout débloquer</label></div>
      <div class="cwp-acts"><button class="cwp-btn go" data-a="ok">Fermer</button></div></div>`);
    o.addEventListener('click', e => { const lt = e.target.closest('[data-l]'); if (lt) return CWPrologue.showLetter(+lt.dataset.l); if (e.target === o || e.target.closest('[data-a]')) return _close(o); const g = e.target.closest('[data-g]'); if (g && g.dataset.g) { _close(o); setTimeout(() => showGuide(g.dataset.g, false), 250); } });
    o.querySelector('#cwp-all').addEventListener('change', e => { setAll(e.target.checked); _close(o); window.CWAgenceUI && CWAgenceUI.render && CWAgenceUI.render(); });
  }
  function aidButton() {
    const bar = $('#screen-agence .ag-stats'); if (!bar || $('#cwp-aid')) return;
    const b = document.createElement('button'); b.id = 'cwp-aid'; b.className = 'ag-btn cwp-aid'; b.style.padding = '5px 13px'; b.textContent = '📖 Aide'; b.onclick = openHelp;
    const back = $('#ag-back', bar); bar.insertBefore(b, back || null);
    if (has('legende')) { const g = document.createElement('button'); g.id = 'cwp-goals'; g.className = 'ag-btn'; g.style.padding = '5px 13px'; g.textContent = '🏅 Objectifs'; g.onclick = openGoals; bar.insertBefore(g, b); }
    refreshAid();
  }
  function refreshAid() { const b = $('#cwp-aid'); if (!b) return; const p = prog(); const todo = FEATS.some(f => f.id !== 'core' && has(f.id) && p.seen[f.id] && !p.done[f.id]); b.classList.toggle('pulse', todo); }
  new MutationObserver(() => aidButton()).observe(document.body, { childList: true, subtree: true });

  window.CWProg = { BUILD: 'tuto-e', FEATS, CAP, RAR_LVL, RAR_NAME, has, cap, rarityOk, rarityLevel, allRaritiesOk, consumeForce, vitrine, startTuto, showGuide, openHelp, openGoals, setAll, level, prog, tickIdle, locked: id => !has(id) };
})();
