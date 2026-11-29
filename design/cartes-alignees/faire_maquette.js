/* Fabrique la maquette « cartes alignées » (2026-11-29) a partir du vrai site
   construit : les cartes de Jouer, Résoudre et Apprendre, en français, avec
   leurs vrais pictos et la vraie feuille de style.
   Lancement, depuis src : node build_site.js, puis
   node ../design/cartes-alignees/faire_maquette.js
   Produit site.css et cartes.js a cote de ce fichier ; cadre.html et
   index.html s'en servent. */
const fs = require("fs"), path = require("path");
const { ouvrir } = require(path.join(__dirname, "..", "..", "src", "tests", "outils", "page_langue.js"));
const attendre = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const w = await ouvrir("fr", { attente: 2500 });
  const d = w.document;
  const css = [...d.querySelectorAll("style")].map(s => s.textContent).join("\n")
    .replace(/url\(\/fonts\//g, "url(../../src/fonts/");
  fs.writeFileSync(path.join(__dirname, "site.css"), css);

  w.eval("setMode('jouer')"); await attendre(400);
  const jouer = d.querySelector("#pane-jouer .jouer-cartes").outerHTML;
  w.eval("setMode('puzzles')"); await attendre(600);
  const solve = d.getElementById("solveMenu").cloneNode(true);
  /* La carte des erreurs n'apparait que s'il y en a : on la montre, c'est le
     cas le plus charge (huit cartes). */
  solve.querySelector("#cardSolveMistakes").classList.remove("hide");
  solve.querySelector("#subSolveDaily").textContent = "Série : 4 jours";
  w.eval("setMode('apprendre')"); await attendre(800);
  const ap = d.getElementById("pane-apprendre").cloneNode(true);
  ap.classList.remove("hide");
  w.eval("setMode('explore')"); await attendre(600);
  const ex = d.getElementById("pane-explore").cloneNode(true);
  ex.classList.remove("hide");
  const sortie = "window.CARTES=" + JSON.stringify({ jouer, solve: solve.outerHTML, apprendre: ap.outerHTML, explorer: ex.outerHTML,
    pictos: { ana_parties: w.pictoHtml("ana_parties"), exercices: w.pictoHtml("exercices") } }) + ";\n";
  fs.writeFileSync(path.join(__dirname, "cartes.js"), sortie);
  console.log("site.css", css.length, "car. ; cartes.js", sortie.length, "car.");
  w.close();
  process.exit(0);
})();
