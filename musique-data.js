/**
 * ChronoWaifu — Catalogue de musiques.
 *
 * 1) Dépose tes fichiers (.mp3 / .ogg) dans le dossier  music/  à côté de index.html.
 * 2) Ajoute-les ci-dessous, dans la liste de la scène voulue. Plusieurs pistes = lecture à la suite, en boucle, avec fondu enchaîné.
 * 3) Renseigne titre / auteur / licence / url : la fenêtre « Crédits » du jeu les affiche automatiquement.
 *
 * Scènes :
 *   titre    écran titre, prologue
 *   bureau   hub, agence (planning, briefing), catalogue  → musique de fond, discrète
 *   semaine  séquence de la semaine (jour par jour)        → plus rythmée
 *   vie      cartes de vie privée                          → intime (piano, cordes)
 *   fin      bilan de fin de semaine
 *   defaut   utilisée quand une scène n'a aucune piste
 * Une liste vide = silence (aucune erreur). Si deux scènes partagent la même piste en cours, elle n'est pas relancée.
 *
 * Exemple :
 *   bureau: [
 *     { file: 'lounge-1.mp3', titre: 'Vibing Over Venus', auteur: 'Kevin MacLeod (incompetech.com)', licence: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
 *   ],
 */
window.CW_MUSIC = {
  dossier: 'music/',
  volumeDefaut: 0.5,      // 0 → 1 (le joueur règle ensuite lui-même, c'est mémorisé)
  fondu: 1.8,             // secondes de fondu enchaîné entre deux pistes
  pistes: {
    titre:   [],
    bureau:  [],
    semaine: [],
    vie:     [],
    fin:     [],
    defaut:  []
  }
};
