/* Avant/apres des principes (refonte UI, etape 3, 2026-12-06).

   node src/mesure_planche_ui.js --scenes-de=design/refonte-ui/principes/scenes.js
        --largeurs=360 --langues=fr --sortie=design/refonte-ui/captures/principes

   Chaque « apres » est le vrai ecran du site, retouche dans le Chrome du banc
   seulement (une feuille de style ou un petit script poses apres coup). Le
   code du site n'est pas touche : ce sont des maquettes. */
const fs = require("fs"), path = require("path");
const style = css => `(function(){const s=document.createElement("style");s.textContent=${JSON.stringify(css)};document.head.appendChild(s);})()`;
const voir = q => `(function(){const e=document.querySelector(${JSON.stringify(q)});if(e)e.scrollIntoView({block:"center"});})()`;
const page = f => fs.readFileSync(path.join(__dirname, f), "utf8");

/* P3 : chaque taille de texte est ramenee a la plus proche des sept de
   l'echelle (11, 12.5, 14, 16, 20, 26, 34). L'echiquier n'est pas touche. */
const ECHELLE = [11, 12.5, 14, 16, 20, 26, 34];
const echelle = `(function(){const E=${JSON.stringify(ECHELLE)};
  for(const e of document.body.querySelectorAll("*")){if(e.closest(".board-frame,#heroBoard,svg"))continue;
    if(![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;
    const t=parseFloat(getComputedStyle(e).fontSize);let b=E[0];for(const v of E)if(Math.abs(v-t)<Math.abs(b-t))b=v;
    e.style.setProperty("font-size",b+"px","important");}})()`;

/* P1 : un message n'est pas une boite. */
const P1 = `.status{background:none!important;border-radius:0!important;min-height:0!important;padding:2px 0 2px 12px!important;border-left-width:2px!important}`;
/* P2 : dans un panneau, pas de boite de plus pour ce qui ne se touche pas. */
const P2 = `.menu-tuile{background:none!important;border:0!important;border-top:1px solid var(--rule)!important;border-radius:0!important;padding:10px 2px 8px!important}
  .menu-tuiles{gap:0 16px!important}`;
/* P4 : l'accent cuivre pour l'action principale et l'etat qui compte ; un
   onglet actif est clair sur fond releve, sans cuivre. */
const P4 = `.tabs button[aria-current="page"]{background-color:var(--raise)!important;color:var(--chalk)!important;box-shadow:inset 0 0 0 1px var(--rule)!important}
  .opening,.opening a{color:var(--sage)!important}
  .status{border-left-color:var(--sage)!important}`;

module.exports = (S, PARTIE) => ({
  principes: {
    titre: "Principes : avant et apres",
    scenes: [
      ["p1-avant", "P1 avant : messages en boite", "habitue", [S.ecran("puzzles", { screen: "puzzles" }), voir(".status")]],
      ["p1-apres", "P1 apres : messages sans boite", "habitue", [S.ecran("puzzles", { screen: "puzzles" }), style(P1), voir(".status")]],
      ["p2-avant", "P2 avant : tuiles en boites dans le tiroir", "habitue", [S.vue("stats")]],
      ["p2-apres", "P2 apres : un seul niveau de boite", "habitue", [S.vue("stats"), style(P2)]],
      ["p3-avant", "P3 avant : tailles de texte de la partie", "habitue", [...PARTIE, S.bas]],
      ["p3-apres", "P3 apres : sept tailles", "habitue", [...PARTIE, S.bas, echelle]],
      ["p4-avant", "P4 avant : le cuivre partout", "habitue", [...PARTIE]],
      ["p4-apres", "P4 apres : le cuivre pour l'essentiel", "habitue", [...PARTIE, style(P4)]],
      ["p5-avant", "P5 avant : pictos du menu", "membre", [S.clic("#btnMenu")]],
      ["p5-apres", "P5 apres : un trait, un sens", "membre", [S.clic("#btnMenu"), page("menu_page.js")]],
      ["roi-carre", "Couleur qui joue : le petit carre des pendules", "habitue", [S.ecran("puzzles", { screen: "puzzles" }), "window.__roi=\"carre\"", [page("roi_page.js"), 400], voir(".status")]],
      ["roi-roi", "Couleur qui joue : le roi dans un carre", "habitue", [S.ecran("puzzles", { screen: "puzzles" }), "window.__roi=\"roi\"", [page("roi_page.js"), 400], voir(".status")]],
      ["p6-medailles", "P6 : medailles composees, avant et apres", "habitue", [[page("medailles_page.js"), 3000]], { entier: true, ecrans: 4, largeurs: [1280] }]
    ]
  }
});
