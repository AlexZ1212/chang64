/* Verification automatique de chang64.
   Lancement : node tests/check_analyse_ferme_fin.js (site construit avant).

   Retour d'Alexandre du 9/12 (capture, boss perdu) : « Quand une fenetre de
   fin de partie est affichee et que je clique sur analyser la partie,
   l'analyse se charge mais la fenetre de fin de partie ne disparait pas. »
   Le bouton « Analyser la partie » sous l'echiquier (btnAnalyse) lancait
   l'analyse sans fermer la carte de fin ; seul le bouton de la carte le
   faisait. Partie contre un boss et partie ordinaire. */
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const BOSS = "rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const avec = o => ({ fetch: true, avant(w) { for (const k in o) w.localStorage.setItem(k, typeof o[k] === "string" ? o[k] : JSON.stringify(o[k])); } });
const AU_BOSS = { "chang64:debut": { e: 6, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c: { regles: { e: 5, x: 0, f: [0, 1, 2, 3, 4] } }, o: [], p: { x: 1 } } };
let w, $, ev;
const finir = async issue => {
  ev("(function(){const g=new Game(gameStartFen||undefined);for(const u of ['e2e4','e7e5','g1f3','b8c6']){g.makeMove(g.moves().find(x=>g.uci(x)===u));}game=g;gameUci=['e2e4','e7e5','g1f3','b8c6'];" +
    "gameStarted=true;resigned=myColor;resultInfo={kind:'" + issue + "',title:'Titre',sub:'Sous-titre'};gameSaved=false;resultDismissed=false;legalCache=game.moves();refreshGame();renderResult(true);})()");
  T("le bouton « Analyser la partie » est actif", $("btnAnalyse").disabled === false && !$("btnAnalyse").closest(".hide"), $("btnAnalyse").disabled);
  await pause(200);
};
const visible = () => !$("resultBanner").classList.contains("hide");
(async () => {
  w = await ouvrir("fr", avec(AU_BOSS)); $ = id => w.document.getElementById(id); ev = s => w.eval(s);
  ev("cheminLancerPartie('regles'," + JSON.stringify(BOSS) + ",1)"); await pause(300);
  await finir("lose");
  T("boss perdu : la carte de fin est affichee", visible() && $("resultBanner").classList.contains("boss-fin"));
  $("btnAnalyse").click(); await pause(400);
  T("boss perdu : « Analyser la partie » sous l'echiquier ferme la carte", !visible(), $("resultBanner").className);
  ev("renderResult(false)"); await pause(100);
  T("la carte ne revient pas quand l'ecran se redessine", !visible());

  w = await ouvrir("fr", avec({})); $ = id => w.document.getElementById(id); ev = s => w.eval(s);
  ev("setMode('play');gameStartFen=null"); await pause(200);
  await finir("win");
  T("partie ordinaire : la carte de fin est affichee", visible());
  $("btnAnalyse").click(); await pause(400);
  T("partie ordinaire : « Analyser la partie » ferme la carte", !visible(), $("resultBanner").className);
  /* Le bouton de la carte garde son role (ui2.js) : il ferme et analyse. */
  await finir("win");
  $("resultAnalyse").click(); await pause(400);
  T("le bouton « Revoir » de la carte ferme toujours la carte", !visible());
  console.log(ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})();
