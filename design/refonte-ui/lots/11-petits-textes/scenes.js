/* Lot 11 « petits textes » (2026-12-07) : un ecran par famille de petits textes,
   capture en entier (jusqu'a trois ecrans de haut), pour les planches avant/apres.
   Avant : le site tel qu'il est. Apres (maquette) : --style=essai-11.css.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/11-petits-textes/scenes.js
        --largeurs=360,1280 --langues=fr,de --sortie=../design/refonte-ui/captures/lot11-f-avant
   (puis la meme chose avec --style=../design/refonte-ui/lots/11-petits-textes/essai-11.css
    et --sortie=../design/refonte-ui/captures/lot11-f-essai) */
module.exports = (S, PARTIE) => ({
  familles: { titre: "Les petits textes, famille par famille", scenes: [
    ["f1-accueil", "Accueil : le bandeau de chiffres", "habitue", [], { entier: true }],
    /* Variante : le mot allemand trop long pour sa case, coupe par un trait d union discret (U+00AD), comme les noms de medailles. */
    ["f1b-accueil-coupe", "Accueil : mot long coupe", "habitue", [["(function(){for(const s of document.querySelectorAll(\"#homeStrip .stat span\"))s.innerHTML=s.innerHTML.replace(\"Aufgabenwertung\",\"Aufgaben&shy;wertung\");})()", 300]], { entier: true }],
    ["f2-exercices", "Exercices : l'encadre de chiffres", "habitue", [S.ecran("puzzles", { screen: "puzzles" })], { entier: true }],
    ["f3-du-jour", "Exercice du jour reussi", "habitue", [S.ecran("puzzles", { screen: "daily" }), S.exo(true), [S.fermerBravo, 800]], { entier: true }],
    ["f4-finales", "Finales", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveEndgames")], { entier: true }],
    ["f5-calendrier", "Calendrier", "habitue", [S.ecran("calendar")], { entier: true }],
    ["f6-feuille", "Partie finie : la feuille de partie", "habitue", [...PARTIE, `resignGame();resignGame()`, [S.fermerBravo, 500]], { entier: true }],
    ["f7-analyse", "Analyse : la barre d'evaluation", "habitue", [S.ecran("edit"), S.clic("#editAnalyse")], { entier: true }],
    ["f8-medailles", "Medailles dans le menu", "membre", [S.vue("badges")], { entier: true }],
    ["f9-sprint", "Sprint en cours", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveSprint"), [S.clic("#btnGoRush"), 5000]], { entier: true }],
    ["f10-coordonnees", "Coordonnees en cours", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveCoord"), ["startCoord()", 1500]], { entier: true }]
  ] }
});
