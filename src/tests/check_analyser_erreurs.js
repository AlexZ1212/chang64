/* Verification automatique de chang64.
   Lancement : node tests/check_analyser_erreurs.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-12-02, choix d'Alexandre), analyser_erreurs.js :
   - Analyser est classe en deux groupes titres ; trois cartes d'erreurs,
     chacune avec son dessin, tous differents ;
   - chaque carte ne compte et ne fait refaire que sa sorte d'erreurs ;
   - une erreur du Chang Sprint est marquee (sp), une autre non ;
   - une carte sans erreur reste visible ; celle des parties invite a en
     analyser une tant qu'aucune n'a donne d'erreur ;
   - pendant la session, Analyser reste allume et « ‹ Analyser » y ramene ;
     a la fin aussi ;
   - dans Resoudre, une ligne qui ne compte et ne lance que les exercices (07/12). */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const propre = s => String(s).replace(/[\u00a0\u202f]/g, " ");
const CARTES = ["anaErrPartie", "anaErrExercice", "anaErrSprint"];

(async () => {
  const w = await ouvrir("fr", { fetch: true, attente: 2500 });
  const d = w.document, $ = id => d.getElementById(id);
  const allume = id => $(id).getAttribute("aria-current") === "page";
  const retour = () => $("retourEcran") && !$("retourEcran").hidden ? propre($("retourEcran").textContent) : "";
  const bas = id => propre($(id).querySelector(".jouer-go").textContent);
  const menu = async () => { $("tab-edit").click(); await pause(150); };
  const exos = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "site", "data", "level-1-0.json"), "utf8"));
  const [A, B, C, D] = exos;
  const poser = f => w.eval("ensureProgFields();prog.mistakeQueue=" + JSON.stringify(f) + ";saveProg();1");
  const err = (x, plus) => Object.assign({ id: x.id, theme: "x", code: "", ts: 1, box: 1, due: 0 }, plus);
  const pj = { id: "pjtest1", theme: "Winning move", code: "", ts: 1, box: 1, due: 0, pj: { f: A.fen, s: A.sol[0], y: "g", n: 1, j: A.sol[0], d: 1, k: 3 } };

  console.log("Les deux groupes");
  poser([]); await menu();
  const groupes = [...d.querySelectorAll("#pane-analyser .ana-groupe")].map(e => propre(e.textContent));
  T("deux titres", groupes.join("|") === "Parties et positions|Tes erreurs à revoir", groupes.join("|"));
  const ordre = [...d.querySelector("#pane-analyser .jouer-cartes").children].map(e => e.id || e.tagName).join();
  T("l'ordre", ordre === "H2,anaCarteParties,anaCarteCharger,anaCarteEditeur,H2," + CARTES.join(), ordre);
  const dessins = [...d.querySelectorAll("#pane-analyser .jouer-carte .picto.grand svg")].map(s => s.innerHTML);
  T("six dessins, tous differents", dessins.length === 6 && new Set(dessins).size === 6, dessins.length);

  console.log("Sans erreur");
  T("les trois cartes restent visibles", CARTES.every(id => $(id) && !$(id).classList.contains("hide")));
  T("exercices et Sprint : rien a revoir, pas cliquables", ["anaErrExercice", "anaErrSprint"].every(id => $(id).disabled && bas(id) === "Rien à revoir pour l'instant"), bas("anaErrExercice"));
  T("parties : invite a en analyser une", !$("anaErrPartie").disabled && bas("anaErrPartie") === "Analyse une partie →", bas("anaErrPartie"));
  $("anaErrPartie").click(); await pause(150);
  T("et mene a Tes parties", w.eval("mode") === "parties");

  console.log("Les comptes");
  poser([err(A), err(B, { sp: 1 }), err(C), err(D, { sp: 1, due: Date.now() + 864e5 }), pj]);
  await menu();
  T("chaque carte compte sa sorte, echue seulement", bas("anaErrExercice") === "Revoir les 2 →" && bas("anaErrSprint") === "Le revoir →" && bas("anaErrPartie") === "Le revoir →", CARTES.map(bas).join(" | "));
  poser([err(A), Object.assign({}, pj, { due: Date.now() + 864e5 })]); await menu();
  T("parties : une erreur qui revient plus tard, rien a revoir", $("anaErrPartie").disabled && bas("anaErrPartie") === "Rien à revoir pour l'instant", bas("anaErrPartie"));
  T("le menu n'a pas ete pose deux fois", d.querySelectorAll("#anaErrPartie").length === 1 && d.querySelectorAll(".ana-groupe").length === 2);

  console.log("Une session d'exercices");
  poser([err(A), err(B, { sp: 1 }), err(C), pj]); await menu();
  $("anaErrExercice").click(); await pause(900);
  T("ouvre la premiere erreur d'exercice", w.eval("mode") === "puzzles" && w.eval("puzzle.id") === A.id, w.eval("puzzle&&puzzle.id"));
  T("Analyser reste allume, pas Resoudre", allume("tab-edit") && !allume("tab-puzzles"));
  T("« ‹ Analyser » en haut", retour() === "‹ Analyser" && $("retourEcran").parentNode === $("exPanel"), retour());
  w.eval("nextPuzzle()"); await pause(900);
  T("puis l'autre, sans celle du Sprint", w.eval("puzzle.id") === C.id, w.eval("puzzle.id"));
  w.eval("setMode('prefs')"); await pause(150);
  T("les Preferences ne l'arretent pas", w.eval("anaErr") === "exercice" && w.eval("revisionEnCours") === true);
  $("retourEcran").click(); await pause(400);
  T("retour a l'exercice, Analyser allume", w.eval("mode") === "puzzles" && w.eval("puzzle.id") === C.id && allume("tab-edit") && retour() === "‹ Analyser", retour());
  w.eval("nextPuzzle()"); await pause(400);
  T("a la fin, retour au menu d'Analyser", w.eval("mode") === "analyser" && w.eval("revisionEnCours") === false && w.eval("anaErr") === "", w.eval("mode"));

  console.log("Le Sprint, et quitter en route");
  $("anaErrSprint").click(); await pause(900);
  T("la carte Sprint ouvre l'erreur du Sprint", w.eval("puzzle.id") === B.id, w.eval("puzzle.id"));
  $("retourEcran").click(); await pause(200);
  T("« ‹ Analyser » ramene et arrete la session", w.eval("mode") === "analyser" && w.eval("revisionEnCours") === false);
  $("anaErrSprint").click(); await pause(700);
  $("tab-puzzles").click(); await pause(200);
  T("l'onglet Resoudre ouvre son menu, allume", w.eval("mode") === "puzzles" && w.eval("solveScreen") === "menu" && allume("tab-puzzles") && !allume("tab-edit") && w.eval("anaErr") === "");
  T("sans « ‹ Analyser »", retour() === "", retour());

  console.log("Une erreur tiree d'une partie");
  await menu(); $("anaErrPartie").click(); await pause(1500);
  T("la carte parties ouvre la position de la partie", w.eval("puzzle.id") === "pjtest1" && propre($("exTheme").textContent) === "Tiré de ta partie", w.eval("puzzle.id") + " " + $("exTheme").textContent);
  T("Analyser allume, « ‹ Analyser » en haut", allume("tab-edit") && retour() === "‹ Analyser", retour());
  w.eval("nextPuzzle()"); await pause(400);
  T("une seule position, puis retour au menu", w.eval("mode") === "analyser", w.eval("mode"));
  $("tab-puzzles").click(); await pause(200);

  /* 2026-12-07 (choix A d'Alexandre) : plus de carte en double dans Resoudre, une ligne
     qui ne compte que les exercices rates et lance leur revision, comme la carte d'Analyser. */
  console.log("Resoudre : une ligne vers les exercices a revoir");
  poser([err(A), err(B, { sp: 1 }), pj]);
  $("tab-puzzles").click(); await pause(200); w.eval("showSolveScreen('menu')"); await pause(200);
  T("la ligne ne compte que les exercices (ni Sprint ni parties)", !$("solveRevoir").classList.contains("hide") && propre($("solveRevoirLien").textContent) === "Erreurs à revoir : 1 →", $("solveRevoirLien").textContent);
  /* 2026-12-08 (choix C d'Alexandre, version accordee) : dans la carte Exercices, sous le palier. */
  T("la ligne est dans la carte Exercices, juste sous elle, hors du bouton de la carte",
    $("solveRevoir").parentNode.id === "solveExercices" && $("solveRevoir").previousElementSibling === $("cardSolvePuzzles") && !$("cardSolvePuzzles").contains($("solveRevoir")));
  $("solveRevoirLien").click(); await pause(700);
  T("un clic lance la revision, sous Analyser", w.eval("puzzle.id") === A.id && allume("tab-edit") && retour() === "‹ Analyser", retour());
  w.eval("nextPuzzle()"); await pause(700);
  T("puis ramene a Analyser", w.eval("mode") === "analyser", w.eval("mode"));
  poser([err(B, { sp: 1 }), pj]); $("tab-puzzles").click(); await pause(200); w.eval("showSolveScreen('menu')"); await pause(200);
  T("sans exercice rate, pas de ligne", $("solveRevoir").classList.contains("hide"));

  console.log("La marque du Sprint");
  poser([err(C)]);
  w.eval("puzzle=" + JSON.stringify(A) + ";registerWrong();1");
  T("hors Sprint : pas de marque", w.eval("prog.mistakeQueue.find(m=>m.id===" + JSON.stringify(A.id) + ").sp") === undefined);
  w.eval("rush={score:0,strikes:0,history:[],endsAt:Date.now()+9e4};puzzle=" + JSON.stringify(B) + ";registerWrong();puzzle=" + JSON.stringify(C) + ";registerWrong();rush=null;1");
  T("pendant un Sprint : marquee, nouvelle ou deja la", [B, C].every(x => w.eval("prog.mistakeQueue.find(m=>m.id===" + JSON.stringify(x.id) + ").sp") === 1));
  T("la fusion des appareils garde la marque", w.eval("cpFusionProg({mistakeQueue:[{id:1,box:1,ts:1,due:1,sp:1}]},{mistakeQueue:[]},{}).mistakeQueue[0].sp") === 1);
  w.close();

  console.log("Les dix langues");
  for (const l of ["en", "es", "pt", "de", "ru", "it", "tr", "pl", "id"]) {
    const x = await ouvrir(l); x.document.getElementById("tab-edit").click(); await pause(150);
    const tx = [...x.document.querySelectorAll("#pane-analyser .ana-groupe,#pane-analyser .ana-err")].map(e => e.textContent).join(" ");
    T(l + " : textes dans la langue", l === "en" ? /Mistakes in games/.test(tx) : !/Mistakes|mistakes|puzzles|Games and|right now/.test(tx), tx);
    x.close();
  }
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL exception : " + (e && e.stack || e)); process.exit(1); });
