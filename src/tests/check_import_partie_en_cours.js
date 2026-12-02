/* Verification automatique de chang64.
   Lancement : node tests/check_import_partie_en_cours.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Defaut releve le 01/12 : dans Analyser, « Charger une partie » avec un PGN
   colle, alors qu'une partie contre l'ordinateur etait en cours (sauvegardee).
   La fenetre « Tu as une partie en cours » (Reprendre / Nouvelle partie) se
   posait sur l'echiquier de la partie importee et ne se fermait pas ;
   « Nouvelle partie » aurait abandonne la partie en cours. Cause : loadPgn
   ouvrait l'ecran Jouer AVANT de marquer la partie comme relue, et l'ecran
   Jouer proposait alors la reprise. Desormais :
   - pendant la relecture d'une partie importee ou gardee, pas de fenetre ;
   - la partie sauvegardee reste intacte (Jouer la propose toujours, temoin). */
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const SAUVEE = `{v:1,uci:["e2e4","e7e5","g1f3"],startFen:null,myColor:0,botLevel:3,elo:0,flipped:false,tcCat:"rapid",tcIdx:0,clock:{enabled:true,w:600000,b:600000,inc:0,active:null,last:0,flagged:null}}`;
const PGN = "1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7";

(async () => {
  console.log("--- Temoin ---");
  /* Temoin : sans import, l'ecran Jouer propose bien la reprise. */
  const w2 = await ouvrir("fr", { attente: 2000 });
  w2.eval(`pendingPlaySave=${SAUVEE};mainGame=null;mainStarted=false;setMode("home");setMode("play");1`); await attendre(200);
  T("temoin : sans partie importee, la fenetre de reprise s'ouvre comme avant", !w2.document.getElementById("readyBanner").classList.contains("hide") && /partie\sen\scours/.test(w2.document.getElementById("readyTitle").textContent), w2.eval('document.getElementById("readyBanner").className+" | "+document.getElementById("readyTitle").textContent+" | mode "+mode'));
  w2.close();
  const w = await ouvrir("fr", { attente: 2000 });
  const ev = s => w.eval(s), $ = id => w.document.getElementById(id);
  const fenetre = () => !$("readyBanner").classList.contains("hide");
  T("loadPgn et la reprise existent", ev("typeof loadPgn") === "function" && ev("typeof showResumeChoice") === "function");

  console.log("--- Une partie sauvegardee, puis un PGN charge depuis Analyser ---");
  ev(`pendingPlaySave=${SAUVEE};mainGame=null;mainStarted=false;setMode("charger");1`); await attendre(100);
  const lu = ev(`loadPgn(${JSON.stringify(PGN)})`); await attendre(200);
  T("le PGN est lu et la partie s'ouvre en relecture", lu !== false && ev("mode") === "play" && ev("isReviewGame") === true && ev("sanList.length") === 8, ev("mode") + " " + ev("isReviewGame") + " " + ev("sanList.length"));
  T("pas de fenetre « Tu as une partie en cours » sur la partie importee", !fenetre(), $("readyTitle").textContent);
  T("la partie sauvegardee n'est pas abandonnee", ev("!!pendingPlaySave&&pendingPlaySave.uci.length===3"));
  T("l'echiquier montre la partie importee", ev("game.history.length") === 8);

  console.log("--- Ensuite ---");
  $("tab-jouer").click(); await attendre(200);
  T("un appui sur l'onglet Jouer : l'ecran des cartes, sans fenetre, la partie sauvegardee toujours la", ev("mode") === "jouer" && !fenetre() && ev("!!pendingPlaySave"), ev("mode") + " " + fenetre());

  console.log("--- Une partie gardee, rouverte depuis Tes parties ---");
  ev(`hideReady();pendingPlaySave=${SAUVEE};setMode("parties");1`); await attendre(100);
  ev(`ouvrirPartieGardee({m:"e2e4 e7e5 g1f3 b8c6",c:"w",t:Date.now(),r:"1-0"},"jeu");1`); await attendre(200);
  T("partie gardee rouverte : pas de fenetre non plus", !fenetre() && ev("isReviewGame") === true, $("readyTitle").textContent);

  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
