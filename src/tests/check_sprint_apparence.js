/* Repasse du Chang Sprint (2026-12-02, sprint.js) : le bandeau, les vies, la
   fenetre de depart et celle de fin, en anglais et en francais. */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, v, d) => { v ? ok++ : ko++; console.log((v ? "  ok  " : " FAIL ") + n + (v ? "" : "  -> " + d)); };
const dodo = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (const l of ["en", "fr"]) {
    const w = await ouvrir(l, { attente: 1500, fetch: true }), d = w.document, $ = id => d.getElementById(id), js = x => w.eval(x), fr = l === "fr";
    const net = s => s.replace(/ /g, " "), cache = id => $(id).classList.contains("hide");
    js("setMode('puzzles');prog.rushBest=14"); $("cardSolveSprint").click(); await dodo(500);
    T(l + " depart : tuiles et record", !cache("readySprint") && $("readyRecord").textContent === "14" && $("readyBanner").classList.contains("sprint"));
    T(l + " depart : le picto de la carte", !!$("readySprintPicto").querySelector("svg"));
    T(l + " la phrase en double n'est plus affichee", w.getComputedStyle($("readySub")).display === "none");
    $("readyStart").click(); await dodo(900);
    T(l + " trois vies pleines", $("rushStrikes").querySelectorAll(".vie").length === 3 && !$("rushStrikes").querySelector(".croix-ko"));
    for (const [k, mot] of [["b", fr ? "Les Noirs jouent" : "Black to play"], ["w", fr ? "Les Blancs jouent" : "White to play"]]) {
      js("for(let i=0;i<200&&game.turn!==(" + JSON.stringify(k) + "==='w'?W:1-W);i++)rushNext()");
      const e = $("sprintCouleur");
      T(l + " bande " + k + " : le mot, le roi, le fond", net(e.textContent) === mot && e.classList.contains("noirs") === (k === "b") && !!e.querySelector("svg[aria-hidden=true]"), e.outerHTML.slice(0, 200));
      T(l + " bande " + k + " : le bon roi", e.querySelector("svg").innerHTML === js("{const x=document.createElement('div');x.innerHTML=pieceSVG('k','" + k + "');x.firstElementChild.innerHTML}"));
      T(l + " bande " + k + " : annoncee", e.getAttribute("role") === "status");
    }
    T(l + " la bande est juste sous l'echiquier", $("sprintCouleur").previousElementSibling.classList.contains("board-wrap"));
    const avant = $("sprintCouleur").firstElementChild; js("sprintCouleur()");
    T(l + " bande reecrite meme si la couleur ne change pas", $("sprintCouleur").firstElementChild !== avant && !$("sprintCouleur").classList.contains("change"));
    js("rush.history=[];rush.score=0;rush.strikes=0;rushRender()");
    const fin = js("rush.endsAt");
    js("onPuzzleResult(true)"); js("rushRender()");
    T(l + " accord au singulier", net($("rushScoreMot").textContent) === (fr ? "résolu" : "solved"), $("rushScoreMot").textContent);
    await dodo(800); js("rush.score=2;rushRender()");
    T(l + " accord au pluriel", net($("rushScoreMot").textContent) === (fr ? "résolus" : "solved"), $("rushScoreMot").textContent);
    js("onPuzzleWrong()");
    T(l + " vie perdue : anneau a croix, pas seulement une couleur", $("rushStrikes").querySelectorAll(".croix-ko").length === 1);
    T(l + " message d'erreur", net($("exStatus").textContent) === (fr ? "Raté, au suivant." : "Missed, on to the next one."), $("exStatus").textContent);
    T(l + " annonce au lecteur d'ecran", $("rushAnnonce").getAttribute("role") === "status" && net($("rushAnnonce").textContent) === (fr ? "2 vies restantes" : "2 lives left"), $("rushAnnonce").textContent);
    T(l + " les vies ont un nom accessible", $("rushStrikes").getAttribute("role") === "img" && net($("rushStrikes").getAttribute("aria-label")) === (fr ? "2 vies restantes" : "2 lives left"));
    T(l + " rangee des exercices faits", $("rushSuite").children.length === 2 && $("rushSuite").getAttribute("aria-hidden") === "true");
    T(l + " la pendule n'a pas bouge", js("rush.endsAt") === fin);
    await dodo(900); js("onPuzzleWrong()");
    T(l + " une seule vie : singulier", net($("rushAnnonce").textContent) === (fr ? "1 vie restante" : "1 life left"), $("rushAnnonce").textContent);
    await dodo(900); js("onPuzzleWrong()"); await dodo(200);
    T(l + " fin a la troisieme erreur", js("rush===null") && !cache("resultBanner"));
    T(l + " score en grand et record", $("resultScore").textContent === "2" && net($("resultSub").textContent) === (fr ? "exercices résolus | record : 14" : "puzzles solved | best: 14"), $("resultSub").textContent);
    T(l + " bouton Revoir mes erreurs", !cache("resultErreurs"));
    $("resultErreurs").click(); await dodo(400);
    T(l + " il ouvre la premiere erreur", d.body.classList.contains("reviewing-rush") && js("reviewIdx") === 0);
    js("lastRushHistory=lastRushHistory.filter(h=>h.correct)"); $("btnRushSummary").click();
    T(l + " sans erreur, pas de bouton", cache("resultErreurs"));
    $("resultClose").click();
    /* Le bouton Abandonner ne manque jamais (2026-12-02) : apres Rejouer, puis quand les exercices arrivent apres le clic. */
    const abandon = () => !cache("btnGoRush") && net($("btnGoRush").textContent) === (fr ? "Abandonner le Sprint" : "Give up the Sprint");
    $("btnRushAgain").click(); await dodo(300); if (!cache("readyBanner")) { $("readyStart").click(); await dodo(700); }
    T(l + " Relancer : Abandonner present", js("rush!==null") && abandon(), $("btnGoRush").outerHTML);
    js("rushEnd('x')"); $("resultNew").click(); await dodo(700);
    T(l + " Rejouer : Abandonner present", js("rush!==null") && abandon(), $("btnGoRush").outerHTML);
    js("rushEnd('x')"); $("resultClose").click();
    js("window.__pool=RUSH_POOL;RUSH_POOL=null;window.__lrp=loadRushPool;loadRushPool=f=>{window.__suite=f}");
    $("btnRushAgain").click(); await dodo(300); if (!cache("readyBanner")) { $("readyStart").click(); await dodo(700); }
    T(l + " exercices en retard : la partie attend", js("rush===null&&typeof window.__suite==='function'"));
    js("RUSH_POOL=window.__pool;loadRushPool=window.__lrp;window.__suite()");
    T(l + " exercices en retard : Abandonner present", js("rush!==null") && abandon(), $("btnGoRush").outerHTML);
    js("rushEnd('x')"); $("resultClose").click();
    js("showFin('x','y','z',()=>{})");
    T(l + " une autre fin ne garde rien du Sprint", !$("resultBanner").classList.contains("sprint") && cache("resultScore") && cache("resultErreurs"));
    js("showReadyFor('a',()=>{})");
    T(l + " une autre fenetre de depart non plus", !$("readyBanner").classList.contains("sprint") && cache("readySprint"));
    w.close();
  }
  const src = fs.readFileSync(path.join(__dirname, "..", "sprint.js"), "utf8");
  T("sprint.js n'envoie rien et ne touche pas a la pendule", !/fetch\(|sendBeacon|setInterval|clearInterval|endsAt/.test(src));
  T("le bandeau du tournoi n'est pas vise", !/\.rushbar|tnBandeau/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
  const page = fs.readFileSync(path.join(__dirname, "..", "template.html"), "utf8");
  T("les morceaux du Sprint ne pesent plus dans la page", !/readySprint|resultErreurs|rushSuite|sprintCol|sprintCouleur/.test(page));
  T("la bande ne glisse pas en mouvement reduit", src.includes('data-mouvement="calme"] #sprintCouleur>*{animation:none}') && src.includes("prefers-reduced-motion:reduce){#sprintCouleur>*{animation:none!important}"));
  T("mouvement reduit : pas de fil", src.includes("prefers-reduced-motion:reduce){#rushFil{display:none}}") && src.includes('data-mouvement="calme"] #rushFil{display:none}'));
  console.log(ok + " OK, " + ko + " FAIL"); process.exit(ko ? 1 : 0);
})();
