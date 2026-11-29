/* chang64 - les lots charges a la demande (2026-11-29, etape 1C du plan
 * « capacite a grandir », design/capacite/etat-des-lieux.md)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Un « lot », c'est un morceau du programme qui ne part plus avec le
 * demarrage : il est servi a part, sous /prog/, et n'est demande au serveur
 * que le jour ou on en a besoin. Le premier navigateur qui ne s'en sert pas
 * ne le telecharge jamais ; celui qui s'en sert l'attend une fois, puis le
 * garde (cache d'un an, service worker).
 *
 * LA LISTE DES LOTS est dans lots_build.js (fichiers de chaque lot). Ici, la
 * construction remplace le jeton de LOTS_ADRESSES par l'adresse de chaque lot :
 * { coach: "/prog/lot-coach.<empreinte>.js" }.
 *
 * COMMENT UN LOT ARRIVE. lotCharger(nom) ajoute une balise <script> (async)
 * vers son adresse et rend une promesse : vrai quand le lot a fini de
 * s'executer, faux s'il n'a pas pu venir (hors ligne sans cache, fichier
 * retire). La derniere ligne de chaque lot appelle lotArrive(nom), ecrite
 * par la construction. Un echec n'est pas retenu : la demande suivante
 * reessaie. Le secours du programme (programme_secours.js) ne recharge pas
 * la page pour un lot manque (balise marquee data-lot) : chaque entree a son
 * repli, ecrit a cote d'elle.
 *
 * UN LOT NE REMPLACE AUCUNE FONCTION. Il s'abonne a l'aiguillage
 * (aiguillage.js), et AIG_ORDRE lui donne son rang : arriver tard ne change
 * pas l'ordre. Toute fonction du lot appelee d'ailleurs l'est derriere une
 * garde (typeof ... === "function") ou apres lotCharger.
 *
 * LE LOT « coach » (coach.js puis pourquoi.js) : le coach de relecture et le
 * coach qui dit pourquoi. Il vient :
 *   1. a l'analyse d'une partie (analyseGame, ui3.js), bouton « Analyse en
 *      cours… » inactif le temps qu'il arrive ; s'il ne vient pas, analyse
 *      du moteur integre, sans coach ;
 *   2. pour un exercice tire d'une partie (identifiant « pj... », file
 *      « Erreurs a revoir », lien direct) : abonne « lots » du point
 *      « exercice:par-id » ci-dessous ;
 *   3. des qu'un exercice « coup silencieux » est pose (point
 *      « exercice:charge ») : l'explication du clouage (pourquoi.js) ne
 *      s'affiche qu'une fois l'exercice resolu ou la solution montree, le
 *      lot a donc le temps de venir. */
const LOTS_ADRESSES = __LOTS__;
const LOTS_VENUS = {}, LOTS_EN_ROUTE = {};

function lotArrive(nom) { LOTS_VENUS[nom] = true; }
function lotPret(nom) { return LOTS_VENUS[nom] === true; }
function lotCharger(nom) {
  if (lotPret(nom)) return Promise.resolve(true);
  if (LOTS_EN_ROUTE[nom]) return LOTS_EN_ROUTE[nom];
  const adresse = LOTS_ADRESSES[nom];
  if (!adresse || typeof document === "undefined") return Promise.resolve(false);
  const p = new Promise(fini => {
    const s = document.createElement("script");
    s.src = adresse;
    s.async = true;
    s.setAttribute("data-lot", nom);
    s.onload = () => fini(lotPret(nom));
    s.onerror = () => { try { s.remove(); } catch (e) {} fini(false); };
    (document.head || document.documentElement).appendChild(s);
  }).then(ok => { delete LOTS_EN_ROUTE[nom]; return ok; });
  LOTS_EN_ROUTE[nom] = p;
  return p;
}

/* Exercice tire d'une partie, demande avant l'arrivee du coach : on le fait
   venir, puis on redemande l'exercice (le coach, deja abonne, le sert). S'il
   ne vient pas : le coeur, qui ne connait pas « pj... » et repond « exercice
   introuvable », comme pour un lien vers un exercice qui n'existe plus. */
abonner("exercice:par-id", "lots", {
  avant(e) {
    const id = e.args[0];
    if (typeof id !== "string" || id.slice(0, 2) !== "pj" || lotPret("coach")) return;
    e.remplacer(undefined);
    const soi = this, args = e.args;
    lotCharger("coach").then(ok => { if (ok) loadPuzzleById.apply(soi, args); else exerciceParId.apply(soi, args); });
  }
});
/* Coup silencieux pose : le coach qui dit pourquoi en expliquera le clouage. */
abonner("exercice:charge", "lots", {
  apres() { if (!lotPret("coach") && typeof puzzle !== "undefined" && puzzle && puzzle.theme === "Quiet move") lotCharger("coach"); }
});
