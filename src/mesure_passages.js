#!/usr/bin/env node
/* Les passages d'un ecran a l'autre (2026-12-08). Alexandre : apres un Chang
   Sprint ouvert mais pas lance, l'ecran Exercices avait perdu son enonce,
   ses boutons et sa colonne. « Verifie que ce genre de cas ne se reproduise
   pas ailleurs, lorsque l'on switch d'un mode a l'autre, dans tous les cas
   de figure. »

   mesure_aiguillage.js compare deja les grands ecrans entre eux (setMode).
   Ici, on part de SITUATIONS reelles (une partie en cours, un sprint pas
   lance, des coordonnees qui tournent, un duel, une lecon, une analyse...)
   et on va vers chaque ECRAN d'arrivee par les vrais boutons (onglet, puis
   carte). L'ecran d'arrivee doit montrer exactement ce qu'il montre quand on
   y va depuis l'accueil d'une page neuve : memes elements visibles, memes
   classes sur le corps de page, aucune erreur.

   Usage : node mesure_passages.js [travailleurs=4] [filtre de depart]
   Le site doit etre construit (site/). Rien n'est ecrit hors du dossier
   temporaire du navigateur. */
const fs = require("fs"), path = require("path"), http = require("http");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "site");
const TRAVAILLEURS = +(process.argv[2] || 4), FILTRE = process.argv[3] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".wasm": "application/wasm" };

function serveur() {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(SITE, p);
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
      if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" });
      fs.createReadStream(f).pipe(r);
    });
    s.listen(0, () => ok(s));
  });
}

/* Un pas : [javascript, attente en ms]. */
const clic = (sel, ms) => [`(function(){const e=document.querySelector(${JSON.stringify(sel)});if(!e)return "absent ${sel}";if(e.disabled)return "inactif ${sel}";e.click();return "clic ${sel}"})()`, ms || 700];
const js = (x, ms) => [`(function(){${x};return "js"})()`, ms || 700];
const FERMER = js(`for(let i=0;i<12;i++){const b=document.getElementById("bravo");if(b&&!b.hidden)document.getElementById("bravoOk").click();}`, 300);
const RESOUDRE = clic("#tab-puzzles");

/* Les situations de depart : tout ce qu'un joueur peut avoir a l'ecran. */
const DEPARTS = {
  "accueil": [],
  "onglet Jouer": [clic("#tab-jouer")],
  "partie : ecran de depart": [clic("#tab-jouer"), clic("#jouerOrdi", 1200)],
  "partie en cours": [js(`skipReady=true;setMode("play",{fresh:true})`, 1200), js(`if(game.turn===myColor)playUser(game.moves()[0])`, 1500)],
  "partie finie": [js(`skipReady=true;setMode("play",{fresh:true})`, 1200), js(`if(game.turn===myColor)playUser(game.moves()[0])`, 1500), js(`resignGame();resignGame()`, 800), FERMER],
  "revue d'une partie": [js(`skipReady=true;setMode("play",{fresh:true})`, 1200), js(`if(game.turn===myColor)playUser(game.moves()[0])`, 1500), js(`resignGame();resignGame()`, 800), FERMER, clic("#resultAnalyse", 1500), FERMER],
  "contre un ami": [js(`setMode("friend")`, 1000)],
  "onglet Apprendre": [clic("#tab-apprendre", 1000)],
  "une lecon": [js(`setMode("debut")`, 1200)],
  "menu Resoudre": [RESOUDRE],
  "exercice pose": [RESOUDRE, clic("#cardSolvePuzzles", 2000)],
  "exercice rate": [RESOUDRE, clic("#cardSolvePuzzles", 2000), js(`const l=game.moves(),s=currentSolutions().map(x=>game.uci(x));const m=l.find(x=>!s.includes(game.uci(x)));if(m)tryPuzzleMove(m)`, 1500), FERMER],
  "exercice reussi": [RESOUDRE, clic("#cardSolvePuzzles", 2000), js(`for(let i=0;i<4&&!puzzleDone;i++){const l=game.moves(),s=currentSolutions().map(x=>game.uci(x));const m=l.find(x=>s.includes(game.uci(x)));if(m)tryPuzzleMove(m)}`, 2000), FERMER],
  "solution montree": [RESOUDRE, clic("#cardSolvePuzzles", 2000), clic("#btnHintEx", 500), clic("#btnHintEx", 500), clic("#btnHintEx", 1200), FERMER],
  "exercice du jour": [RESOUDRE, clic("#cardSolveDaily", 2000)],
  "duel": [RESOUDRE, clic("#cardSolveDuel", 2000)],
  "sprint pas lance": [RESOUDRE, clic("#cardSolveSprint", 1200)],
  "sprint en cours": [RESOUDRE, clic("#cardSolveSprint", 1200), clic("#readyStart", 2000)],
  "sprint fini": [RESOUDRE, clic("#cardSolveSprint", 1200), clic("#readyStart", 2000), js(`rushEnd("x")`, 800), FERMER],
  "coordonnees pas lancees": [RESOUDRE, clic("#cardSolveCoord", 1200)],
  "coordonnees en cours": [RESOUDRE, clic("#cardSolveCoord", 1200), clic("#readyStart", 1500)],
  "coordonnees finies": [RESOUDRE, clic("#cardSolveCoord", 1200), clic("#readyStart", 1500), js(`stopCoord()`, 800), FERMER],
  "ouvertures": [RESOUDRE, clic("#cardSolveOuvertures", 1500)],
  "finales": [RESOUDRE, clic("#cardSolveEndgames", 1500)],
  "motifs": [RESOUDRE, clic("#cardSolveMotifs", 1200)],
  "un motif": [RESOUDRE, clic("#cardSolveMotifs", 1200), clic("#solveMotifsScreen button[data-theme], #solveMotifsScreen .motif-carte, #solveMotifsScreen button", 2000)],
  "onglet Analyser": [clic("#tab-edit", 1000)],
  "analyse ouverte": [clic("#tab-edit", 1000), clic("#editAnalyse", 1500)],
  "onglet Explorer": [clic("#tab-explore", 1000)],
  "menu ouvert": [clic("#btnMenu", 600)],
  "preferences": [js(`setMode("prefs")`, 800)],
  "pages legales": [js(`setMode("legal")`, 800)],
  "calendrier": [js(`setMode("calendar")`, 800)]
};

/* Les ecrans d'arrivee, par les vrais boutons. */
const ARRIVEES = {
  "Accueil": [clic("#brand", 1000)],
  "Jouer": [clic("#tab-jouer", 1000)],
  "Contre l'ordinateur": [clic("#tab-jouer", 800), clic("#jouerOrdi", 1500)],
  "Apprendre": [clic("#tab-apprendre", 1200)],
  "Resoudre": [clic("#tab-puzzles", 1000)],
  "Exercices": [clic("#tab-puzzles", 800), clic("#cardSolvePuzzles", 2200)],
  "Exercice du jour": [clic("#tab-puzzles", 800), clic("#cardSolveDaily", 2200)],
  "Duel": [clic("#tab-puzzles", 800), clic("#cardSolveDuel", 2200)],
  "Sprint": [clic("#tab-puzzles", 800), clic("#cardSolveSprint", 1500)],
  "Coordonnees": [clic("#tab-puzzles", 800), clic("#cardSolveCoord", 1500)],
  "Ouvertures": [clic("#tab-puzzles", 800), clic("#cardSolveOuvertures", 1500)],
  "Finales": [clic("#tab-puzzles", 800), clic("#cardSolveEndgames", 1800)],
  "Motifs": [clic("#tab-puzzles", 800), clic("#cardSolveMotifs", 1200)],
  "Analyser": [clic("#tab-edit", 1200)],
  "Explorer": [clic("#tab-explore", 1200)]
};

/* Ce que la progression ajoute ou retire (2026-12-09) : apres une partie ou
   un exercice, l'ecran d'arrivee montre logiquement plus que celui d'une page
   neuve (chiffres de l'accueil, resume de la semaine, badge gagne, erreurs a
   revoir, carre des parties). Ces elements ne comptent pas comme ecarts. */
const PROGRES = new Set(["carreParties", "carreDessin", "carreNombre", "badgeRecentGrid", "weeklyRecap", "mistakeSection", "mistakeGrid", "btnMistakes",
  "solveRevoir", "solveRevoirLien", "homeStrip", "hElo", "hRating", "hStreak", "homeStatsBtn", "homeStart", "homeStartBtn"]);
/* Les passages qui different de la page neuve par choix : une partie en cours
   contre l'ordinateur est retrouvee directement par l'onglet Jouer
   (check_onglet_jouer.js, 2026-11-19). */
const VOULUS = { "partie en cours|Jouer": "la partie en cours est retrouvee" };

/* Ce qu'on releve de l'ecran : chaque element a identifiant visible (hors
   medailles, qui changent avec les badges), les classes du corps de page et
   les reperes du programme. */
const RELEVE = `(function(){
  const vis=[];
  for(const e of document.querySelectorAll("body [id]")){
    if(/^(bxm|svg|mask|clip|grad|g-)|^c64-/.test(e.id)||e.closest("svg,#footerZone,footer,#bravo"))continue;
    if(!e.getClientRects().length)continue;
    const cs=getComputedStyle(e);if(cs.visibility==="hidden"||+cs.opacity===0)continue;
    vis.push(e.id);
  }
  const b=document.body,al=document.getElementById("appLayout");
  return JSON.stringify({vis,
    corps:[...b.classList].filter(c=>!/^(js|charge|anim|w-)/.test(c)).sort().join(" "),
    reperes:{mode:typeof mode!=="undefined"?mode:"",ecran:typeof solveScreen!=="undefined"?solveScreen:"",
      sprint:typeof rush!=="undefined"&&!!rush,coord:typeof coord!=="undefined"&&!!coord,
      entrainement:b.dataset.entrainement||"",corpsMode:b.dataset.mode||"",plateau:al?al.dataset.mode||"":""},
    erreurs:(window.__erreurs||[]).slice(0,5)});
})()`;

async function travailleur(base, taches, resultats) {
  const c = await ouvrir({ largeur: 390, hauteur: 844, echelle: 1 });
  try {
    while (taches.length) {
      const [dep, arr] = taches.shift();
      await c.aller(base + "/fr/"); await c.attendre(300);
      await c.js("localStorage.clear();sessionStorage.clear();1");
      await c.aller(base + "/fr/"); await c.attendre(1800);
      await c.js(`window.__erreurs=[];addEventListener("error",e=>__erreurs.push(e.message+" @"+String(e.filename).split("/").pop()+":"+e.lineno));addEventListener("unhandledrejection",e=>__erreurs.push("promesse : "+(e.reason&&e.reason.message||e.reason)));1`);
      const actions = [];
      for (const [x, ms] of DEPARTS[dep] || []) { actions.push(await c.js(x)); await c.attendre(ms); }
      /* Menu ouvert (2026-12-09) : son voile couvre tout l'ecran, un doigt ne
         peut pas atteindre un onglet sans le fermer d'abord. On le ferme donc
         comme un joueur, d'une touche sur le voile. */
      await c.js(`(function(){const v=document.querySelector("#menuTiroir:not([hidden]) .tiroir-voile");if(v)v.click();return 1})()`); await c.attendre(500);
      for (const [x, ms] of ARRIVEES[arr]) { actions.push(await c.js(x)); await c.attendre(ms); }
      await c.js("window.scrollTo(0,0);1");
      const r = JSON.parse(await c.js(RELEVE));
      r.actions = actions.filter(a => /absent|inactif/.test(a));
      resultats.push([dep, arr, r]);
      process.stdout.write(".");
    }
  } finally { await c.fermer(); }
}

(async () => {
  const s = await serveur(), base = "http://127.0.0.1:" + s.address().port;
  const deps = Object.keys(DEPARTS).filter(d => d === "accueil" || !FILTRE || d.includes(FILTRE));
  const taches = [];
  for (const d of deps) for (const a of Object.keys(ARRIVEES)) taches.push([d, a]);
  const resultats = [];
  try { await Promise.all(Array.from({ length: TRAVAILLEURS }, () => travailleur(base, taches, resultats))); }
  finally { s.close(); }
  console.log("");
  const ref = {}; for (const [d, a, r] of resultats) if (d === "accueil") ref[a] = r;
  let n = 0, voulus = 0;
  const lignes = [];
  for (const [d, a, r] of resultats.sort((x, y) => (x[0] + x[1]).localeCompare(y[0] + y[1]))) {
    const R = ref[a], ecarts = [];
    if (r.erreurs.length) ecarts.push("erreurs : " + r.erreurs.join(" | "));
    if (r.actions.length) ecarts.push("bouton manquant : " + r.actions.join(", "));
    const voulu = d !== "accueil" && !!VOULUS[d + "|" + a]; if (voulu) voulus++;
    if (d !== "accueil" && !voulu) {
      const manque = R.vis.filter(x => !r.vis.includes(x) && !PROGRES.has(x)), trop = r.vis.filter(x => !R.vis.includes(x) && !PROGRES.has(x));
      if (manque.length) ecarts.push("manquent : " + manque.join(", "));
      if (trop.length) ecarts.push("en trop : " + trop.join(", "));
      if (r.corps !== R.corps) ecarts.push("classes du corps : « " + r.corps + " » au lieu de « " + R.corps + " »");
      /* Deux reperes ne comptent que la ou ils servent (2026-12-09) : le nom
         du plateau (#appLayout) quand le plateau est a l'ecran -- trois ecrans
         (Sprint et Coordonnees, ouvertures, exploration libre) gardent EXPRES
         celui de l'ecran d'ou l'on vient --, et le dernier ecran de Resoudre
         (solveScreen) quand on est dans Resoudre. */
      const vu = { plateau: r.vis.includes("appLayout") || R.vis.includes("appLayout"), ecran: r.reperes.mode === "puzzles" || R.reperes.mode === "puzzles" };
      for (const k of Object.keys(R.reperes)) if (vu[k] !== false && r.reperes[k] !== R.reperes[k]) ecarts.push(k + " = " + JSON.stringify(r.reperes[k]) + " au lieu de " + JSON.stringify(R.reperes[k]));
    }
    if (ecarts.length) { n++; lignes.push(d + "  ->  " + a + "\n    " + ecarts.join("\n    ")); }
  }
  console.log(lignes.join("\n"));
  console.log("\n" + n + " passage(s) avec ecart sur " + resultats.length + (voulus ? " (" + voulus + " different(s) par choix, voir VOULUS)" : ""));
  if (process.env.SORTIE) fs.writeFileSync(process.env.SORTIE, JSON.stringify(resultats));
})().catch(e => { console.error(e); process.exit(1); });
