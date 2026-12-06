/* chang64 - la liste des lots charges a la demande (2026-11-29, etape 1C du
   plan « capacite a grandir »). Voir lots.js pour le fonctionnement dans la
   page.

   Chaque lot : son nom (celui que lotCharger() recoit) et ses fichiers
   sources, dans l'ordre ou ils s'executent. La construction (build_site.js)
   minifie chaque fichier a part, les met bout a bout, ajoute
   lotArrive("<nom>") a la fin, et ecrit le tout sous
   /prog/lot-<nom>.<empreinte>.js. Les tests (check_cliquet_enveloppes.js,
   check_aiguillage.js, check_lots.js) lisent cette meme liste.

   Un fichier qui entre dans un lot sort du lot de badges_build.js (sinon il
   serait aussi dans le demarrage) et ne doit plus rien remplacer
   (`x = function` sur une fonction du programme) : il s'abonne a
   l'aiguillage. */
const LOTS = [
  /* Le coach de relecture et le coach qui dit pourquoi (pourquoi.js, qui
     complete COACH : il passe donc apres coach.js). */
  ["coach", ["coach.js", "pourquoi.js"]],
  /* Les ecrans du compte (2026-11-29, deuxieme lot) : Mon compte, Meilleurs
     joueurs, Mes amis, fiche d'un membre, duels entre membres, presentation
     du compte, enquete. Le socle du compte (session, synchronisation) reste
     dans compte.js, au demarrage ; voir son en-tete « Les ecrans du compte ». */
  ["compte", ["compte_ecrans.js", "classes_ecrans.js"]],
  /* Tournois du week-end (2026-11-30, phase 4) : la carte de Jouer, l'arene,
     le bandeau de la partie, la fin. Demande par tournoi.js (demarrage) le
     samedi et le dimanche seulement, et par « Mes tournois » dans le menu
     (mes_tournois.js, 2026-12-01). */
  ["tournoi", ["tournoi_ecrans.js", "mes_tournois.js"]],
  /* L'entraineur d'ouvertures (2026-12-06, chantier 12) : l'ecran, demande
     par ouvOuvrir (ouvertures.js, demarrage) au premier clic sur la carte de
     Resoudre ou sur un lien. */
  ["ouvertures", ["ouvertures_ecran.js"]]
];
const PREFIXE = "/prog/lot-";
/* Ce que la construction ajoute a la fin d'un lot. */
const fin = nom => "\nif(typeof lotArrive===\"function\")lotArrive(" + JSON.stringify(nom) + ");\n";
function fichiers() { return LOTS.flatMap(l => l[1]); }
module.exports = { LOTS, PREFIXE, fin, fichiers };
