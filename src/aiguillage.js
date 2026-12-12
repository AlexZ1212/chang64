/* chang64 - l'aiguillage central (2026-11-28, etape 1B du plan « capacite a
 * grandir », design/capacite/etat-des-lieux.md)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * AVANT. Un fichier qui voulait reagir a un evenement (on change d'ecran, un
 * exercice est fini) remplacait la fonction d'origine par la sienne, qui
 * appelait l'ancienne : `const av=setMode; setMode=function(){...av()...}`.
 * 78 fonctions enveloppees 149 fois ; l'ordre de chargement des fichiers
 * faisait partie du comportement sans que rien ne le dise ni ne le verifie.
 *
 * MAINTENANT. Deux outils, et plus aucune fonction remplacee.
 *
 * 1. LES POINTS D'AIGUILLAGE. Une fonction du socle qui a des abonnes passe
 *    par aiguiller() :
 *
 *      function finishPuzzle(won,msg){return aiguiller("exercice:fini",this,arguments,exerciceFini);}
 *
 *    et chaque fichier s'abonne par son nom :
 *
 *      abonner("exercice:fini","defis",{
 *        avant(e){ return { pz: puzzle }; },        // avant le coeur ; ce qu'il rend...
 *        apres(e,g){ if(e.args[0]) ...g.pz... }     // ...lui revient apres le coeur
 *      });
 *
 *    L'ORDRE est ecrit ici, dans AIG_ORDRE, et nulle part ailleurs : pour
 *    chaque point, la liste des abonnes de l'exterieur vers l'interieur. Le
 *    premier de la liste passe son « avant » en premier et son « apres » en
 *    dernier, exactement comme la derniere enveloppe posee autrefois. L'ordre
 *    ne depend donc plus de l'ordre de chargement : un fichier charge plus
 *    tard (etape 1C) prend sa place dans la liste au moment ou il s'abonne.
 *    Un abonne absent de la liste est signale dans la console et range tout a
 *    l'interieur ; le test check_aiguillage.js le refuse.
 *
 *    Les trois sortes d'enveloppes d'autrefois :
 *    - AJOUTER : avant(e) et/ou apres(e,g). Une simple fonction vaut « apres ».
 *    - MODIFIER : avant(e) peut changer e.args (ce que recevront les suivants
 *      et le coeur) ; apres(e,g) peut changer e.resultat (ce que recoit
 *      l'appelant).
 *    - REMPLACER : avant(e) appelle e.remplacer(valeur). Ni les abonnes plus a
 *      l'interieur ni le coeur ne tournent ; les « apres » des abonnes plus a
 *      l'exterieur tournent, pas celui de l'abonne qui remplace.
 *    Et une quatrieme, pour les enveloppes en try/finally (un etat pose avant
 *    et remis quoi qu'il arrive, comme duelSansEchelle) :
 *    - ENFIN : enfin(e,g) passe apres « apres », et passe aussi quand le coeur
 *      ou un abonne plus a l'interieur a leve une erreur (les « apres », eux,
 *      ne passent pas ; l'erreur continue ensuite son chemin vers l'appelant).
 *    e = { point, args, resultat, remplace, remplacer(v) }.
 *
 * 2. LE REGISTRE DES ECRANS. Chaque ecran se declare, dans le fichier qui le
 *    dessine :
 *
 *      ecranDeclarer("explore",{
 *        onglets:["tab-explore"],   // les onglets allumes (aucun : [])
 *        blocs:["pane-explore"],    // les blocs montres ; tous les autres sont masques
 *        plateau:false,             // vit dans #appLayout, avec l'echiquier partage
 *        habille:"corps",           // qui recoit data-mode : "tout" (body et #appLayout), "corps", "non"
 *        ouvrir(opts,de,m){...},    // ce qu'il fait en s'ouvrant (de : l'ecran d'avant)
 *        fermer(vers){...},         // ce qu'il fait quand on le quitte pour un autre
 *        fichier:null               // reserve a l'etape 1C : le fichier a charger s'il n'est
 *      });                          // pas encore la. Rien ne lit encore ce champ (le premier
 *                                   // lot, le coach, n'a pas d'ecran a lui : voir lots.js).
 *
 *    setMode (ui.js) ne fait plus que consulter ce registre : lui seul allume
 *    un onglet et montre un bloc. Jouer et Apprendre n'empruntent plus l'ecran
 *    d'Explorer. Champs plus rares, lus par ecranOuvrir (ui.js) :
 *        commun:true         un des cinq ecrans d'origine (accueil, ordinateur,
 *                            exercices, lecon, ami) : menage du plateau avant,
 *                            statistiques apres
 *        libere:true         remet « busy » a faux en s'ouvrant
 *        sprint:true         y arriver n'arrete pas un sprint en cours
 *
 * REGLES POUR LA SUITE.
 * - Ne plus jamais ecrire `x=function(){...av()...}` sur une fonction du
 *   programme : tests/check_cliquet_enveloppes.js compte les enveloppes et
 *   echoue si leur nombre remonte.
 * - Faire migrer une fonction : son corps devient le coeur (nouveau nom), son
 *   nom d'origine appelle aiguiller(), chaque enveloppe devient un abonne, et
 *   la liste de AIG_ORDRE reprend l'ordre des enveloppes, la derniere posee en
 *   premier. Comportement identique a chaque pas (mesure_aiguillage.js).
 *
 * Ce fichier est le premier morceau du programme : ses declarations existent
 * avant toute ligne de ui.js. Rien ici ne touche a la page. */

/* De l'exterieur vers l'interieur. */
const AIG_ORDRE = {
  /* Changement d'ecran (setMode, ui.js). avant = on va quitter l'ecran
     courant (mode n'a pas encore change) ; apres = le nouvel ecran est ouvert. */
  "ecran": ["reglages_rapides", "navigation", "signaler", "apprendre", "premove", "corr", "duel", "duel_jeux", "parties", "analyser_erreurs", "arrivee", "guet", "tournoi", "sansvoir", "ouvertures"],
  /* Exercice fini, reussi ou non (finishPuzzle, ui.js ; e.args = [reussi,
     message]). avant = rien n'est encore compte (essais, sprint en cours,
     exercice deja reussi aujourd'hui) ; apres = tout est compte et affiche.
     Le coeur s'arrete tot pendant un sprint (onPuzzleResult) : les « apres »
     passent quand meme, comme autrefois. */
  "exercice:fini": ["rappel_jour", "lecons", "coach", "compte", "duel", "bilan", "defis", "objectif", "badges", "compagnon", "partage"],
  /* Vue du tiroir du menu (menuVue, menu.js ; e.args = [nom de la vue]).
     Chaque abonne masque sa vue, ou la montre et remplace le coeur. Les
     trois abonnes de compte_ecrans.js (le lot « compte ») changent e.args en
     ["accueil"] pour montrer leur vue : les abonnes plus a l'interieur et le
     coeur voient « accueil ». Tant que ce lot n'est pas venu, compte_lot
     (compte.js) ouvre ces trois vues de la meme facon, sur « Chargement… »,
     et fait venir le lot. « tournoi » (tournoi.js, 2026-12-01) ouvre de la
     meme facon « Mes tournois » et fait venir le lot « tournoi ». */
  "menu:vue": ["compte_duels", "compte_joueurs", "compte", "classes", "tournoi", "compte_lot", "webapp", "defis", "objectif"],
  /* Partie contre l'ordinateur enregistree (saveFinishedGame, ui2.js). Chaque
     abonne note gameSaved dans « avant » : il ne reagit dans « apres » que si
     la partie vient d'etre enregistree par cet appel. */
  "partie:enregistree": ["apprendre", "elo", "compte", "defis", "badges"],
  /* Progression affichee (renderProgress, ui.js). Tous les abonnes passent
     apres le coeur, qui a pose les vraies valeurs. Appele aussi pendant le
     chargement : seuls les abonnes deja inscrits passent, comme autrefois
     seules les enveloppes deja posees. */
  "progression": ["themes", "pastilles", "echelle", "chiffres"],
  /* Exercice rate (registerWrong, ui.js). duel et coach gelent l'echelle
     dans « avant » et la degelent dans « enfin » (leurs anciennes enveloppes
     en try/finally) ; badges et bilan remettent une suite a zero avant le
     coeur ; compagnon penche la tete apres. */
  "exercice:rate": ["coach", "duel", "bilan", "badges", "compagnon"],
  /* Exercice pose sur l'echiquier (loadPuzzle, ui.js). Le bouton « Reessayer »
     (btnRetry, ui.js) appelle le coeur seul, sans ces abonnes, comme avant. */
  /* provision (provision.js, 2026-12-05) : apres le coeur, range d'avance les
     exercices du nouveau niveau quand il vient de changer. */
  "exercice:charge": ["lecons", "coach", "duel", "badges", "lots", "provision"],
  /* --- Etape 1C (2026-11-29) : le lot « coach » (coach.js et pourquoi.js)
     se charge a la demande (lots.js) ; ses anciennes enveloppes deviennent
     ces points. « lots » (lots.js) est l'abonne qui fait venir le lot. --- */
  /* Exercice demande par son identifiant (loadPuzzleById, ui.js ; e.args =
     [id, pret]). coach sert les positions tirees des parties (« pj... ») et
     remplace le coeur ; s'il n'est pas encore la, lots le fait venir, puis
     rappelle loadPuzzleById. */
  "exercice:par-id": ["coach", "lots"],
  /* Exercice reussi du premier coup, ou apres des essais (registerSolved,
     registerPartial, ui.js). Gel de l'echelle dans « avant », degel dans
     « enfin », comme pour « exercice:rate » : coach a l'exterieur (il etait
     colle apres duel.js). */
  "exercice:resolu": ["coach", "duel"],
  "exercice:partiel": ["coach", "duel"],
  /* La phrase qui explique un exercice (explainSentence, ui.js) : pourquoi
     y ajoute le clouage des coups silencieux, dans « apres ». */
  "exercice:explication": ["pourquoi"],
  /* La phrase du coach pour une faute (coachPhrase, coach.js) : pourquoi
     remplace le coeur pour ses propres cas. */
  "coach:phrase": ["pourquoi"],
  /* Le bloc « Le coach » de la revue (coachAfficher, coach.js) : lecons y
     ajoute ses liens apres le coeur. */
  "coach:affiche": ["lecons"],
  /* --- Etape 1C, deuxieme lot (2026-11-29) : les fonctions que compte.js
     enveloppait passent par ces points, pour que les ecrans du compte
     puissent venir plus tard (lots.js). --- */
  /* Bilan de seance ouvert (bilanOuvrir, bilan.js). Tous les abonnes passent
     apres le coeur : la suggestion de l'app d'abord, puis celle du compte (qui
     ne se montre pas si celle de l'app est la), puis l'enquete. */
  "bilan:ouvrir": ["compte_enquete", "compte", "webapp"],
  /* Detection des badges gagnes (checkBadges, ui2.js). badges remplace le
     coeur (les 42 premiers badges) par la detection complete ; compte note
     avant elle le badge « avoir un compte ». */
  "badges:verifier": ["compte", "badges"],
  /* Tiroir du menu referme (menuFermer, menu.js). Avant le coeur : la fiche
     d'un membre, puis le grand tableau des joueurs. */
  "menu:fermer": ["compte_fiche", "compte_joueurs", "classes"],
  /* Point du bouton de menu (menuPoint, menu.js) : le coeur le pose pour une
     nouveaute ; compte_duels l'allume aussi pour un defi qui attend. */
  "menu:point": ["compte_duels", "classes"],
  /* Tiroir du menu ouvert (menuOuvrir, menu.js). Apres le coeur :
     compte_lot fait venir les ecrans du compte en fond, compte_duels relit
     les defis entre membres ; tournoi montre ou cache « Mes tournois ». */
  "menu:ouvrir": ["compte_duels", "compte_lot", "classes", "tournoi"],
  /* Un ecran de « Mon compte » dessine (cpVue, compte.js ; e.args = [ecran,
     donnees]). Apres le coeur : pays relit le pays et la fiche privee du
     serveur sur l'ecran « connecte ». */
  "compte:vue": ["pays", "classes"],
  /* Fin d'un duel d'exercices cree (duelVueCree, duel.js ; e.args = [ids,
     moi]). Apres le coeur : compte_duels propose de l'envoyer a un membre. */
  "duel:cree": ["compte_duels"],
  /* Fin d'un duel releve (duelVueReponse, duel.js ; e.args = [ids, adv,
     moi]). compte_duels remplace le coeur pour un defi venu d'un membre : la
     reponse part au serveur, pas dans un lien. */
  "duel:reponse": ["classes", "compte_duels"],
  /* Classes et clubs (2026-11-30, classes_ecrans.js, dans le lot « compte ») :
     « classes » ouvre ses vues du menu (Mes classes, Ma classe) comme le compte,
     relit la liste des classes a l ouverture du menu, allume le point pour
     une epreuve a jouer, ajoute sa rubrique a Mon compte (apres « pays ») et,
     tout a l exterieur de duel:reponse, remplace la fin d un duel quand ce
     duel est une epreuve de classe (adv.epreuve). */
  /* Tournois du week-end (2026-11-30, tournoi_ecrans.js, lot « tournoi ») :
     « tournoi » ferme le fil de l'arene, dans « apres » du point « ecran »,
     quand on quitte l'arene pour un autre ecran que sa partie de tournoi
     (on n'est apparie que la page du tournoi ouverte). */
  /* --- Liens profonds (2026-11-29) : leurs enveloppes deviennent des points,
     pour les lots suivants de 1C. --- */
  /* Lecture du lien de la page (readDeepLink, ui.js). duel lit son lien
     (#duel=...) avant les autres routes et remplace le coeur. */
  "lien:lire": ["duel", "duel_jeux", "ouvertures"],
  /* Le lien lu, applique (applyDeepLink, ui.js ; e.args = [lien lu]).
     apprendre remet le chemin au chapitre 1 pour #start, avant ; duel ouvre
     son defi et remplace le coeur ; badges note, apres, une ligne d'ouverture
     jouee depuis un lien (#line=). */
  "lien:appliquer": ["apprendre", "duel", "duel_jeux", "badges", "ouvertures"],
  /* L'onglet Apprendre dessine (apRendre, apprendre.js, 2026-12-02). Apres le
     coeur : chemin_sections pose les titres des sections et replie celles
     qui sont finies. */
  "apprendre:rendu": ["chemin_sections"],
  /* Un coup joue dans une lecon du chemin (debutEssai, ui3.js, 2026-12-05).
     Avant le coeur : chemin_aussi accepte, au milieu d'une suite, un autre
     coup releve par Stockfish (ex.suiteAussi), et remplace le coeur. */
  "lecon:essai": ["chemin_aussi"]
};
const AIG_COUCHES = {};
const AIG_ECRANS = {};
let AIG_ONGLETS = [], AIG_BLOCS = [];

function abonner(point, nom, couche) {
  if (typeof couche === "function") couche = { apres: couche };
  let rang = (AIG_ORDRE[point] || []).indexOf(nom);
  if (rang < 0) {
    rang = 1e6;
    try { console.error("aiguillage : l'abonne « " + nom + " » n'a pas de rang pour « " + point + " » (AIG_ORDRE, aiguillage.js)"); } catch (e) {}
  }
  const l = (AIG_COUCHES[point] || []).filter(c => c.nom !== nom);
  l.push({ nom: nom, rang: rang, avant: couche.avant || null, apres: couche.apres || null, enfin: couche.enfin || null });
  /* Tri stable : a rang egal (abonnes sans rang), l'ordre d'arrivee. */
  l.sort((a, b) => a.rang - b.rang);
  AIG_COUCHES[point] = l;
}

function aiguiller(point, soi, args, coeur) {
  const couches = AIG_COUCHES[point] || [];
  const e = { point: point, args: Array.prototype.slice.call(args), resultat: undefined, remplace: false,
    remplacer: function (v) { e.remplace = true; e.resultat = v; } };
  const gardes = [];
  /* n : le nombre d'abonnes dont l'« avant » est alle au bout sans remplacer.
     Eux seuls ont un « apres » et un « enfin », de l'interieur vers l'exterieur. */
  let n = 0, leve = false, erreur;
  try {
    for (; n < couches.length; n++) {
      const c = couches[n];
      gardes[n] = c.avant ? c.avant.call(soi, e) : undefined;
      if (e.remplace) break;
    }
    if (!e.remplace) e.resultat = coeur.apply(soi, e.args);
  } catch (x) { leve = true; erreur = x; }
  for (let i = n - 1; i >= 0; i--) {
    const c = couches[i];
    if (c.apres && !leve) { try { c.apres.call(soi, e, gardes[i]); } catch (x) { leve = true; erreur = x; } }
    if (c.enfin) { try { c.enfin.call(soi, e, gardes[i]); } catch (x) { leve = true; erreur = x; } }
  }
  if (leve) throw erreur;
  return e.resultat;
}

/* ---------- Le registre des ecrans ---------- */
function ecranDeclarer(nom, fiche) {
  const f = Object.assign({ nom: nom, onglets: [], blocs: [], plateau: false, habille: "tout", ouvrir: null, fermer: null, fichier: null }, fiche);
  AIG_ECRANS[nom] = f;
  for (const id of f.onglets) if (!AIG_ONGLETS.includes(id)) AIG_ONGLETS.push(id);
  for (const id of f.blocs) if (!AIG_BLOCS.includes(id)) AIG_BLOCS.push(id);
  return f;
}
function ecranConnu(nom) { return Object.prototype.hasOwnProperty.call(AIG_ECRANS, nom); }
