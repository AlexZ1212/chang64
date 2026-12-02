/* Verification automatique de chang64.
   Lancement : node tests/check_parties_analyser.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-11-29, chantier 28, decisions d'Alexandre du
   28/11 et du 29/11), parties.js :
   - Analyser s'ouvre sur trois cartes, comme Jouer : « Tes parties »,
     « Charger une partie », « Editeur de position » ; chaque ecran a
     « ‹ Analyser » en haut ; l'onglet Analyser reste allume partout ;
   - « Tes parties » montre toute la liste (filtres, « Effacer », le « i ») ;
   - une partie ouverte depuis Analyser garde l'onglet Analyser allume, et
     « ‹ Tes parties » en haut de la revue y ramene ;
   - Jouer : « Tes parties en cours » reste en haut ; sous les trois cartes,
     le raccourci « Ta derniere partie », absent tant qu'aucune partie n'est
     finie ;
   - une partie en cours : la liste laisse la place a « Retour a la partie ». */
const { ouvrir } = require("./outils/page_langue.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const propre = s => String(s).replace(/[  ]/g, " ");

(async () => {
  const w = await ouvrir("fr");
  const d = w.document, $ = id => d.getElementById(id), cache = id => $(id).classList.contains("hide");
  const allume = id => $(id).getAttribute("aria-current") === "page";
  const lignes = () => [...d.querySelectorAll("#historyList .history-item")];
  const retour = () => $("retourEcran") && !$("retourEcran").hidden ? propre($("retourEcran").textContent) : "";

  console.log("Le menu d'Analyser");
  $("tab-edit").click(); await pause(200);
  T("l'onglet ouvre le menu, sans echiquier", w.eval("mode") === "analyser" && !cache("pane-analyser") && cache("appLayout") && allume("tab-edit"));
  const titres = [...d.querySelectorAll("#pane-analyser .jouer-carte b")].map(b => propre(b.textContent));
  T("trois cartes : Tes parties, Charger une partie, Editeur de position, puis les trois cartes d'erreurs (2026-12-02)", titres.join("|") === "Tes parties|Charger une partie|Éditeur de position|Erreurs en partie|Erreurs d'exercices|Erreurs au Sprint", titres.join("|"));
  T("chaque carte porte son picto", d.querySelectorAll("#pane-analyser .picto.grand svg").length === 6);
  T("les cartes sont traduites", /^Voir mes parties/.test(propre(d.querySelector("#anaCarteParties .jouer-go").textContent)) && /^Ouvrir l'éditeur/.test(propre(d.querySelector("#anaCarteEditeur .jouer-go").textContent)));

  console.log("Sans aucune partie");
  w.eval("history=[];amiHistory=[];renderHistory()");
  $("tab-jouer").click(); await pause(200);
  T("Jouer : pas de raccourci tant qu'aucune partie n'est finie", w.eval("mode") === "jouer" && cache("jouerDerniere"));
  $("tab-edit").click(); await pause(100); $("anaCarteParties").click(); await pause(200);
  T("« Tes parties » : le bloc et son message", w.eval("mode") === "parties" && !cache("pane-parties") && !cache("historyPanel") && !!$("historyList").querySelector(".history-empty") && allume("tab-edit"));
  T("« ‹ Analyser » en haut, qui ramene au menu", retour() === "‹ Analyser" && $("retourEcran").parentNode === $("historyPanel"), retour());
  $("retourEcran").click(); await pause(200);
  T("retour au menu", w.eval("mode") === "analyser");

  console.log("Les deux autres cartes");
  $("anaCarteCharger").click(); await pause(200);
  T("« Charger une partie » : PGN et Lichess, sans echiquier", w.eval("mode") === "charger" && !cache("pane-charger") && $("pgnImportPanel").parentNode === $("pane-charger") && cache("appLayout") && allume("tab-edit") && retour() === "‹ Analyser");
  $("retourEcran").click(); await pause(100);
  $("anaCarteEditeur").click(); await pause(200);
  T("« Editeur de position » : l'editeur, sans le bloc PGN", w.eval("mode") === "edit" && !cache("pane-edit") && !$("pane-edit").querySelector("#pgnImportPanel") && allume("tab-edit") && retour() === "‹ Analyser");
  $("retourEcran").click(); await pause(100);
  T("son « ‹ Analyser » ramene au menu", w.eval("mode") === "analyser");

  console.log("Tes parties, avec huit parties");
  const J = Date.UTC(2026, 10, 20, 12, 0, 0);
  w.eval("cp={pseudo:'Anna',cle:'anna',version:1,dev:'x',n:0,sync:0};history=[" +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => i === 1 ? "{t:" + (J - i * 1000) + ",k:'d',c:'b',r:'loss',tc:'5+3',adv:'Bob',m:'d2d4 d7d5 c2c4 e7e6',fen:null}"
      : "{t:" + (J - i * 1000) + ",k:'o',c:'w',r:'win',tc:'',lvl:2,elo:900,m:'e2e4 e7e5 g1f3 b8c6',fen:null}").join(",") + "];renderHistory();");
  $("anaCarteParties").click(); await pause(200);
  T("toute la liste, avec filtres, « Effacer l'historique » et le « i »", lignes().length === 8 && !!$("anaParties").querySelector("#historyFiltres") && !cache("historyActions") && !!$("anaParties").querySelector("[aria-controls='tipHistory']"));

  console.log("Une partie ouverte depuis « Tes parties »");
  lignes()[1].click(); await pause(300);
  T("elle s'ouvre dans la revue", w.eval("mode") === "play" && w.eval("isReviewGame") === true && w.eval("revueAdv") === "Bob");
  T("l'onglet Analyser reste allume", allume("tab-edit") && !allume("tab-jouer"));
  T("« ‹ Tes parties » en haut de la revue", retour() === "‹ Tes parties" && $("retourEcran").parentNode === $("statusPanel"), retour());
  $("retourEcran").click(); await pause(200);
  T("il ramene a la liste", w.eval("mode") === "parties" && allume("tab-edit") && !cache("pane-parties"));

  console.log("Une partie chargee en PGN");
  $("retourEcran").click(); await pause(100); $("anaCarteCharger").click(); await pause(200);
  $("pgnIn").value = "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6"; $("btnPgnLoad").click(); await pause(300);
  T("elle s'ouvre dans la revue, onglet Analyser allume", w.eval("mode") === "play" && w.eval("isReviewGame") === true && allume("tab-edit") && !allume("tab-jouer"));
  T("« ‹ Charger une partie » y ramene", retour() === "‹ Charger une partie", retour());
  $("retourEcran").click(); await pause(200);
  T("retour a l'ecran de chargement", w.eval("mode") === "charger");

  console.log("Le raccourci de Jouer");
  $("tab-jouer").click(); await pause(200);
  T("apres une partie revue, l'onglet Jouer ouvre ses cartes (accord d'Alexandre, 29/11)", w.eval("mode") === "jouer" && allume("tab-jouer"), w.eval("mode"));
  T("« Tes parties en cours » reste en tete, le raccourci est sous les trois cartes", $("pane-jouer").firstElementChild === $("corrPanel") && $("jouerDerniere").previousElementSibling === d.querySelector("#pane-jouer .jouer-cartes"));
  T("il montre la derniere partie", !cache("jouerDerniere") && propre($("jouerDerniereTitre").textContent) === "Ta dernière partie" && $("jouerDerniereLigne").querySelectorAll(".history-item").length === 1 && /^Chang/.test(propre($("jouerDerniereLigne").querySelector(".meta b").textContent)), $("jouerDerniereLigne").textContent + " / " + $("jouerDerniereTitre").textContent);
  T("et ses deux boutons", propre($("jouerDerniereRevoir").textContent) === "Revoir ta dernière partie" && propre($("jouerDerniereToutes").textContent) === "Toutes mes parties");
  $("jouerDerniereRevoir").click(); await pause(300);
  /* 2026-11-29 (decision d'Alexandre, « Toujours Analyser ») : une relecture
     allume Analyser d'ou qu'on l'ouvre, avec « ‹ Tes parties ». */
  T("« Revoir ta derniere partie » l'ouvre en revue, onglet Analyser allume", w.eval("mode") === "play" && w.eval("isReviewGame") === true && w.eval("revueAdv") !== "Bob" && allume("tab-edit") && !allume("tab-jouer"));
  T("avec « ‹ Tes parties » en haut", /Tes parties/.test(retour()), retour());
  w.eval("setMode('jouer')"); await pause(200);
  $("jouerDerniereToutes").click(); await pause(200);
  T("« Toutes mes parties » mene a « Tes parties », dans Analyser", w.eval("mode") === "parties" && allume("tab-edit") && !cache("pane-parties"));

  console.log("Une partie se joue");
  w.eval("colorMode='w';myColor=W;tcCat='none';skipReady=true;setMode('play',{fresh:true})"); await pause(200);
  if (!cache("readyBanner")) { $("readyStart").click(); await pause(200); }
  w.eval("playUser(game.moves().find(m=>game.uci(m)==='e2e4'))"); await pause(600);
  $("tab-edit").click(); await pause(100); $("anaCarteParties").click(); await pause(200);
  T("la liste laisse la place a une phrase", cache("historyPanel") && !cache("anaPartiesEnCours") && /partie en cours/.test(propre($("anaPartiesEnCoursTexte").textContent)));
  T("« ‹ Analyser » se pose au-dessus de la phrase", retour() === "‹ Analyser" && $("retourEcran").parentNode === $("anaPartiesEnCours"));
  d.querySelector("#anaPartiesEnCours [data-retour-jeu]").click(); await pause(200);
  T("« Retour a la partie » y ramene", w.eval("mode") === "play" && w.eval("isReviewGame") === false && w.eval("gameStarted") === true);

  console.log("Apprendre deplie toujours la meme liste");
  w.eval("resigned=myColor;"); $("tab-apprendre").click(); await pause(200);
  $("apParties").click(); await pause(200);
  T("le bloc va sous la carte", $("historyPanel").parentNode === $("apPartiesBloc") && !cache("historyPanel"));
  $("tab-edit").click(); await pause(200);
  T("puis revient dans « Tes parties »", $("historyPanel").parentNode === $("anaParties"));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  w.close();
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL exception : " + (e && e.stack || e)); process.exit(1); });
