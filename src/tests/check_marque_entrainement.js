/* La marque « sprint » / « coord » du corps de page (2026-12-09).
   Lancement : node tests/check_marque_entrainement.js (site construit).

   Posee par beginRushFlow / beginCoordFlow, elle restait sur tous les autres
   ecrans (mesure_passages.js la relevait partout). Elle est maintenant effacee
   en quittant l'ecran du Sprint et des Coordonnees (ecranOuvrir, ui.js), et
   reposee a chaque ouverture de cet ecran d'apres trainView (ui3.js) : sans
   cela, « Rejouer » depuis le bilan d'un Sprint, apres un passage ailleurs,
   relancait un Sprint sans sa marque, donc sans sa barre (#rushBar, sprint.js).
   Garde aussi les correctifs du 8/12 : un Sprint ouvert mais pas lance ne
   laisse pas rush-on derriere lui. */
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, v, d) => { v ? ok++ : ko++; console.log((v ? "  OK   " : "  FAIL ") + n + (v ? "" : "  -> " + d)); };
const dodo = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const w = await ouvrir("fr", { attente: 1500, fetch: true }), d = w.document, $ = id => d.getElementById(id), js = x => w.eval(x);
  const marque = () => d.body.dataset.entrainement || "";

  console.log("Sprint");
  js("setMode('puzzles')"); $("cardSolveSprint").click(); await dodo(500);
  T("la carte Sprint pose « sprint »", marque() === "sprint", marque());
  $("tab-puzzles").click(); await dodo(300);
  T("retour a Resoudre : plus de marque, plus de rush-on", marque() === "" && !d.body.classList.contains("rush-on"), marque() + " " + d.body.className);
  $("cardSolveSprint").click(); await dodo(500); $("readyStart").click(); await dodo(900);
  T("Sprint lance : « sprint »", marque() === "sprint" && !!js("rush"), marque());
  js("rushEnd('x')"); await dodo(400);
  js("try{bravoFermer();}catch(e){}bravoFile=[]");
  T("fin du Sprint : la marque reste tant qu'on est sur son ecran", marque() === "sprint" && js("mode") === "train", marque() + " " + js("mode"));
  $("tab-explore").click(); await dodo(300);
  T("Explorer : plus de marque", marque() === "", marque());
  T("le bilan du Sprint reste disponible", !!js("lastRushSummary"));
  js("btnRushSummary.click()"); await dodo(300);
  $("resultNew").click(); await dodo(900);
  T("« Rejouer » depuis le bilan : Sprint relance avec sa marque", js("mode") === "train" && !!js("rush") && marque() === "sprint", js("mode") + " " + marque());
  js("rushEnd('x')"); await dodo(300); js("try{bravoFermer();}catch(e){}bravoFile=[]");

  console.log("Coordonnees");
  $("tab-puzzles").click(); await dodo(300);
  $("cardSolveCoord").click(); await dodo(500);
  T("la carte Coordonnees pose « coord »", marque() === "coord", marque());
  $("tab-jouer").click(); await dodo(300);
  T("Jouer : plus de marque", marque() === "", marque());
  $("tab-puzzles").click(); await dodo(300);
  $("cardSolveSprint").click(); await dodo(500);
  /* Le lanceur du Sprint est cache par l ecran « Pret » (beginRushFlow) : seul celui des Coordonnees compte ici. */
  T("Sprint apres Coordonnees : « sprint », pas de lanceur des Coordonnees", marque() === "sprint" && $("coordLauncher").classList.contains("hide"), marque());

  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL exception : " + (e && e.stack || e)); process.exit(1); });
