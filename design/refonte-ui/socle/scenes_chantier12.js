/* Refonte UI, etape 5 (socle) : les ecrans du chantier 12, publies le 6/12 et
   absents des familles du banc (src/mesure_planche_ui.js). Ils sont captures
   ici pour que la comparaison avant/apres les couvre aussi.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/socle/scenes_chantier12.js
        --sortie=../design/refonte-ui/captures/socle-avant-c12

   Jouer sans voir l'echiquier (exercice, partie), finales jouables, entraineur
   d'ouvertures (liste, ligne en cours), carte du rappel de l'exercice du jour
   (forcee : le navigateur du banc n'a pas de notifications). */
const voir = q => `(function(){const e=document.querySelector(${JSON.stringify(q)});if(e)e.scrollIntoView({block:"center"});})()`;
const essai = code => `(function(){try{${code}}catch(e){}})()`;
module.exports = (S, PARTIE) => ({
  c12: {
    titre: "Chantier 12 : sans voir, finales jouables, ouvertures, rappel du jour",
    scenes: [
      ["c12-sansvoir-exo", "Sans voir, exercice", "habitue", [essai("svAllumer(true)"), S.ecran("puzzles", { screen: "puzzles" })], { entier: true }],
      ["c12-sansvoir-partie", "Sans voir, partie", "habitue", [essai("svAllumer(true)"), ...PARTIE], { entier: true }],
      ["c12-finales", "Finales, avec les finales jouables", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveEndgames")], { entier: true }],
      ["c12-ouvertures", "Entraineur d'ouvertures, la liste", "habitue", [S.clic("#tab-puzzles"), [S.clic("#cardSolveOuvertures"), 3000]], { entier: true }],
      ["c12-ouvertures-ligne", "Entraineur d'ouvertures, une ligne", "habitue", [S.clic("#tab-puzzles"), [S.clic("#cardSolveOuvertures"), 3000], [essai("ouvDemarrer(Object.keys(OUV_LIGNES)[0])"), 2500]], { entier: true }],
      ["c12-rappel", "Exercice du jour : la ligne et la carte du rappel (forcees)", "membre", [S.clic("#tab-puzzles"), [S.clic("#cardSolveDaily"), 1500], [essai('rjCarteVoulue=true;rjCas=function(){return "pret"};rjCarte();var l=document.getElementById("rjLigne");if(l)l.classList.remove("hide");var c=document.getElementById("rjCarte");if(c){c.classList.remove("hide");c.parentNode.classList.remove("hide");}'), 800]], { entier: true }]
    ]
  }
});
