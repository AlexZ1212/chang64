/* Verification automatique de chang64.
   Lancement : node tests/check_cartes_alignees.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Cartes de Resoudre et d'Apprendre alignees sur Jouer et Analyser
   (2026-11-29, choix d'Alexandre, maquette design/cartes-alignees) :
   - Resoudre : picto de 40 px dans un carre de 56 px, titre en Source Serif
     19 px ; deux colonnes sur ordinateur, une seule sous 760 px ;
   - Apprendre : « Revoir tes parties » a le meme carre, et le picto de la
     carte « Tes parties » d'Analyser ; rien d'autre ne change ;
   - Explorer (E1, meme soir) : comme Resoudre ;
   - aucun texte nouveau.
   Le debordement a 360 px dans les 10 langues se mesure dans un vrai
   navigateur (jsdom ne met rien en page) : voir le compte rendu. */
const path = require("path");
const { ouvrir, lire, SITE } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const net = x => String(x).replace(/\s+/g, " ").replace(/’/g, "'").trim();
const html = lire(path.join(SITE, "index.html"));
const css = html.replace(/\s+/g, "");
const a = s => css.includes(s.replace(/\s+/g, ""));
/* Socle de la refonte (2026-12-06) : les tailles, les polices et les
   espacements passent par des variables. Le test garde la meme exigence : la
   regle cite la variable ET la variable vaut la valeur attendue. */
const vaut = (nom, v) => a(nom + ":" + v + ";");

(async () => {
  console.log("--- Regles de style ---");
  T("Resoudre : deux colonnes", a("#solveMenu{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--s3)}") && vaut("--s3", "12px"));
  T("Resoudre : une seule colonne sous 760 px, comme Jouer", a("@media(max-width:760px){#solveMenu{grid-template-columns:1fr;gap:10px}}"));
  T("Resoudre : titre en Source Serif 19 px", a("#solveMenu .solveCard b{font-family:var(--serif);font-size:var(--t6);font-weight:600") && vaut("--serif", "'Source Serif 4',Georgia,serif") && vaut("--t6", "19px"));
  T("Resoudre : picto de 40 px dans un carre de 56 px", a("#solveMenu .solveCard .picto{width:56px;height:56px}") && a("#solveMenu .solveCard .picto svg{width:40px;height:40px}"));
  T("Jouer garde son carre de 56 px et son titre de 19 px sur telephone", a(".jouer-carte b{font-size:var(--t6)}") && vaut("--t6", "19px") && a(".jouer-carte .picto.grand{width:56px;height:56px;border-radius:var(--r)}"));
  T("Apprendre : « Revoir tes parties » dans le meme carre", a("#apPartiesPicto .picto{width:56px;height:56px}") && a("#apPartiesPicto .picto svg{width:40px;height:40px}"));
  T("la carte cachee « Erreurs a revoir » ne laisse pas de trou dans la grille", a(".solveCard.avec-picto.hide{display:none}"));
  T("Explorer : deux colonnes, une seule sous 760 px", a("#exploreLinks{grid-template-columns:repeat(2,1fr);gap:var(--s3)}") && vaut("--s3", "12px") && a("@media(max-width:760px){#exploreLinks{grid-template-columns:1fr;gap:10px}}"));
  T("Explorer : picto de 40 px dans un carre de 56 px", a("#exploreLinks a .picto{width:56px;height:56px}") && a("#exploreLinks a .picto svg{width:40px;height:40px}"));
  T("Explorer : titre en Source Serif 19 px, description en Archivo", a("#exploreLinks a .ex-t{font-family:var(--serif);font-size:var(--t6)") && a("#exploreLinks a .ex-t span{font-family:Archivo"));

  console.log("--- Page en francais ---");
  const w = await ouvrir("fr", { attente: 2400 });
  const d = w.document, $ = id => d.getElementById(id);
  w.eval("setMode('puzzles')"); await attendre(400);
  const cartes = [...d.querySelectorAll("#solveMenu > .solveCard")];
  T("neuf cartes dans Resoudre (Ouvertures depuis le 06/12), chacune avec son picto", cartes.length === 9 && cartes.every(c => !!c.querySelector(".picto svg")), cartes.length);
  T("les cartes de Resoudre sont des enfants directs de la grille", cartes.every(c => c.parentNode.id === "solveMenu"));
  T("leurs titres n'ont pas change", cartes.map(c => net(c.querySelector("b").textContent)).join("|") ===
    "Exercices|Exercice du jour|Duel d'exercices|Erreurs à revoir|Chang Sprint|Coordonnées|Ouvertures|Finales|Par motif",
    cartes.map(c => net(c.querySelector("b").textContent)).join("|"));
  w.eval("setMode('apprendre')"); await attendre(600);
  const p = $("apPartiesPicto");
  /* Meme passage par le parseur des deux cotes : <path/> devient <path></path>. */
  const ref = d.createElement("span"); ref.innerHTML = w.pictoHtml("ana_parties");
  T("« Revoir tes parties » porte le picto de « Tes parties » d'Analyser", !!p.querySelector(".picto svg") && p.innerHTML === ref.innerHTML && /scale\(1\.27\)/.test(p.innerHTML));
  T("son titre n'a pas change", net($("apParties").querySelector("b").textContent) === "Revoir tes parties");
  T("la carte du test reste sans picto", !$("apTest").querySelector(".picto"));
  w.eval("setMode('explore')"); await attendre(400);
  const ex = [...d.querySelectorAll("#exploreLinks > a")];
  T("Explorer : cinq cartes, chacune avec son picto", ex.length === 5 && ex.every(e => !!e.querySelector(".picto svg")), ex.length);
  /* Refonte UI, lot 4 (2026-12-06, choix d'Alexandre sur les planches 4 et
     18) : les cartes d'Explorer sont posees sur la page, comme celles de Jouer
     et de Resoudre, et non plus enfermees dans un grand cadre ; « Explorer »
     est un titre d'ecran, pas une petite etiquette en capitales. */
  {
    const pane = d.getElementById("pane-explore"), titre = d.getElementById("exploreTitle"), note = d.getElementById("exploreNote"), liens = d.getElementById("exploreLinks");
    T("Explorer : plus de grand cadre autour des cartes", !pane.querySelector(".panel") && liens.parentElement === pane && !liens.closest(".panel"));
    T("Explorer : « Explorer » est un titre d'ecran (h2), suivi de sa phrase puis des cartes", titre.tagName === "H2" && titre.classList.contains("ecran-titre") && !titre.classList.contains("eyebrow") && titre.nextElementSibling === note && note.classList.contains("ecran-sous") && note.nextElementSibling === liens && !note.getAttribute("style"));
    T("Explorer : le titre et la phrase sont remplis", titre.textContent.trim().length > 3 && note.textContent.trim().length > 20, titre.textContent);
    const fois = s => css.split(s).length - 1;
    T("le titre d'ecran sans cadre a les valeurs du titre d'un cadre, ecrites une seule fois", a(".panel h2,.ecran-titre{font-family:var(--serif);font-size:var(--t7);font-weight:600;") && vaut("--t7", "22px") && a(".panel .sub,.ecran-sous{color:var(--sage);font-size:12.5px;margin-bottom:14px}") && fois(".panelh2{") === 0 && fois("ecran-titre{") === 1 && fois("ecran-sous{") === 1, fois("ecran-titre{") + " et " + fois("ecran-sous{"));
    T("Explorer garde toute la largeur sur ordinateur, comme Jouer et Analyser (choix A)", !/#pane-explore\{[^}]*max-width/.test(css));
  }
  w.close();

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})();
