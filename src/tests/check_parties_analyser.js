/* Verification automatique de chang64.
   Lancement : node tests/check_parties_analyser.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-11-29, chantier 28, decisions d'Alexandre du
   28/11) : « Tes parties » quitte le bas de Jouer pour le haut d'Analyser
   (parties.js).
   - Analyser : la liste vient d'abord, l'editeur de position dessous ; les
     5 dernieres parties, puis « Voir toutes mes parties (N) » ;
   - une partie ouverte depuis Analyser garde l'onglet Analyser allume, et
     « ‹ Tes parties » en haut de la revue y ramene ;
   - Jouer : « Tes parties en cours » reste en haut ; dessous, le raccourci
     « Ta derniere partie », « Revoir ta derniere partie » et « Toutes mes
     parties », absent tant qu'aucune partie n'est finie ;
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
  /* jsdom ne met rien en page : une ligne repliee l'est par la classe .replie
     et la regle CSS nth-child(n+6). */
  const repliees = () => $("historyList").classList.contains("replie") ? Math.max(0, lignes().length - 5) : 0;

  console.log("Sans aucune partie");
  w.eval("history=[];amiHistory=[];renderHistory()");
  $("tab-jouer").click(); await pause(200);
  T("Jouer : pas de raccourci tant qu'aucune partie n'est finie", w.eval("mode") === "jouer" && cache("jouerDerniere"));
  $("tab-edit").click(); await pause(200);
  T("Analyser : le bloc est la, avec son message", w.eval("mode") === "edit" && !cache("anaParties") && !cache("historyPanel") && !!$("historyList").querySelector(".history-empty"), $("historyList").textContent);
  T("pas de bouton « Voir toutes »", !$("partiesVoir") || $("partiesVoir").hidden);

  console.log("Analyser, avec huit parties");
  const J = Date.UTC(2026, 10, 20, 12, 0, 0);
  w.eval("cp={pseudo:'Anna',cle:'anna',version:1,dev:'x',n:0,sync:0};history=[" +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => i === 1 ? "{t:" + (J - i * 1000) + ",k:'d',c:'b',r:'loss',tc:'5+3',adv:'Bob',m:'d2d4 d7d5 c2c4 e7e6',fen:null}"
      : "{t:" + (J - i * 1000) + ",k:'o',c:'w',r:'win',tc:'',lvl:2,elo:900,m:'e2e4 e7e5 g1f3 b8c6',fen:null}").join(",") + "];renderHistory();");
  $("tab-jouer").click(); await pause(100);
  $("tab-edit").click(); await pause(200);
  T("la liste est un bloc de l'ecran Analyser", w.eval("AIG_ECRANS.edit.blocs.includes('anaParties')") && $("historyPanel").parentNode === $("anaParties"));
  T("elle vient d'abord, l'editeur de position dessous", !!($("anaParties").compareDocumentPosition($("editIntro")) & w.Node.DOCUMENT_POSITION_FOLLOWING) && !!($("anaParties").compareDocumentPosition($("appLayout")) & w.Node.DOCUMENT_POSITION_FOLLOWING));
  T("filtres, « Effacer l'historique » et le « i » la suivent", !!$("anaParties").querySelector("#historyFiltres") && !!$("anaParties").querySelector("#btnHistoryClear") && !cache("historyActions") && !!$("anaParties").querySelector("[aria-controls='tipHistory']"));
  T("les 5 dernieres, les autres repliees", lignes().length === 8 && repliees() === 3);
  T("« Voir toutes mes parties (8) » sous la liste", !!$("partiesVoir") && !$("partiesVoir").hidden && propre($("partiesVoir").textContent) === "Voir toutes mes parties (8)" && $("partiesVoir").previousElementSibling === $("historyList"), $("partiesVoir") && $("partiesVoir").textContent);
  $("partiesVoir").click(); await pause(50);
  T("le toucher deplie tout, et le bouton part", repliees() === 0 && $("partiesVoir").hidden);
  w.eval("partiesDeplie=false;partiesRepli()");
  d.querySelector('#historyFiltres [data-sorte="d"]').click(); await pause(50);
  T("un filtre a une ligne : pas de bouton", lignes().length === 1 && $("partiesVoir").hidden);
  d.querySelector('#historyFiltres [data-sorte=""]').click(); await pause(50);
  T("Toutes : le bouton revient", lignes().length === 8 && !$("partiesVoir").hidden);

  console.log("Une partie ouverte depuis Analyser");
  lignes()[1].click(); await pause(300);
  T("elle s'ouvre dans la revue", w.eval("mode") === "play" && w.eval("isReviewGame") === true && w.eval("revueAdv") === "Bob");
  T("l'onglet Analyser reste allume", allume("tab-edit") && !allume("tab-jouer"));
  T("« ‹ Tes parties » en haut de la revue", !!$("retourEcran") && !$("retourEcran").hidden && propre($("retourEcran").textContent) === "‹ Tes parties" && $("retourEcran").parentNode === $("statusPanel"), $("retourEcran") && $("retourEcran").textContent);
  $("retourEcran").click(); await pause(200);
  T("il ramene a la liste, dans Analyser", w.eval("mode") === "edit" && allume("tab-edit") && !cache("anaParties"));

  console.log("Le raccourci de Jouer");
  $("tab-jouer").click(); await pause(200);
  T("« Tes parties en cours » reste en tete, le raccourci est sous les trois cartes", $("pane-jouer").firstElementChild === $("corrPanel") && $("jouerDerniere").previousElementSibling === d.querySelector("#pane-jouer .jouer-cartes"));
  T("il montre la derniere partie", !cache("jouerDerniere") && propre($("jouerDerniereTitre").textContent) === "Ta dernière partie" && $("jouerDerniereLigne").querySelectorAll(".history-item").length === 1 && /^Chang/.test(propre($("jouerDerniereLigne").querySelector(".meta b").textContent)));
  T("et ses deux boutons", propre($("jouerDerniereRevoir").textContent) === "Revoir ta dernière partie" && propre($("jouerDerniereToutes").textContent) === "Toutes mes parties");
  $("jouerDerniereRevoir").click(); await pause(300);
  T("« Revoir ta derniere partie » l'ouvre en revue, onglet Jouer allume", w.eval("mode") === "play" && w.eval("isReviewGame") === true && w.eval("revueAdv") !== "Bob" && allume("tab-jouer") && !allume("tab-edit"));
  T("pas de « ‹ Tes parties » dans ce cas", !$("retourEcran") || $("retourEcran").hidden || propre($("retourEcran").textContent) !== "‹ Tes parties");
  $("tab-edit").click(); await pause(100); $("tab-jouer").click(); await pause(200);
  if (w.eval("mode") !== "jouer") { w.eval("setMode('jouer')"); await pause(100); }
  $("jouerDerniereToutes").click(); await pause(200);
  T("« Toutes mes parties » mene a Analyser", w.eval("mode") === "edit" && allume("tab-edit") && !cache("anaParties"));

  console.log("Une partie se joue");
  w.eval("colorMode='w';myColor=W;tcCat='none';skipReady=true;setMode('play',{fresh:true})"); await pause(200);
  if (!cache("readyBanner")) { $("readyStart").click(); await pause(200); }
  w.eval("playUser(game.moves().find(m=>game.uci(m)==='e2e4'))"); await pause(600);
  $("tab-edit").click(); await pause(200);
  T("Analyser : la liste laisse la place a une phrase", cache("historyPanel") && !cache("anaPartiesEnCours") && /partie en cours/.test(propre($("anaPartiesEnCoursTexte").textContent)));
  T("l'editeur reste dessous", !cache("pane-edit") && !cache("editIntro"));
  d.querySelector("#anaPartiesEnCours [data-retour-jeu]").click(); await pause(200);
  T("« Retour a la partie » y ramene", w.eval("mode") === "play" && w.eval("isReviewGame") === false && w.eval("gameStarted") === true);

  console.log("Apprendre deplie toujours la meme liste");
  w.eval("resigned=myColor;"); $("tab-apprendre").click(); await pause(200);
  $("apParties").click(); await pause(200);
  T("le bloc va sous la carte, sans repli ni bouton", $("historyPanel").parentNode === $("apPartiesBloc") && !$("historyList").classList.contains("replie") && $("partiesVoir").hidden, String(w.eval("partieOrdiEnAttente()")));
  $("tab-edit").click(); await pause(200);
  T("puis revient en haut d'Analyser", $("historyPanel").parentNode === $("anaParties") && !cache("historyPanel"));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  w.close();
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL exception : " + (e && e.stack || e)); process.exit(1); });
