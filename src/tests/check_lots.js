/* Verification automatique de chang64.
   Lancement : node tests/check_lots.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-11-29, etape 1C du plan « capacite a grandir ») :
   LES LOTS CHARGES A LA DEMANDE (lots.js, lots_build.js). Le premier, le lot
   « coach » (coach.js et pourquoi.js), ne part plus avec le demarrage ; la
   page le fait venir a la premiere revue, au premier exercice tire d'une
   partie, au premier coup silencieux.

   Les autres suites ouvrent la page avec ses lots deja la (lire() les
   recolle, comme pour un habitue). Celle-ci l'ouvre comme a une premiere
   visite : sans les lots, et avec un vrai chargement des scripts par jsdom
   (un « ResourceLoader » qui sert site/ et note chaque demande). On verifie :
   1. la page part sans le lot, et ne le demande pas d'elle-meme ;
   2. lotCharger le fait venir une seule fois, meme demande deux fois ;
   3. arrive tard, chaque abonne prend son rang ecrit (AIG_ORDRE) ;
   4. les trois entrees : analyse d'une partie, exercice « pj... », coup
      silencieux ;
   5. lot introuvable : chaque entree a son repli, et la page ne se recharge
      pas (secours du programme). */
const fs = require("fs"), path = require("path");
const { JSDOM, VirtualConsole, requestInterceptor } = require("jsdom");
const { lire, SITE } = require("./outils/page_langue.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  ok  " + n); } else { ko++; console.log(" FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const ORDRE = require("vm").runInNewContext(fs.readFileSync(path.join(__dirname, "..", "aiguillage.js"), "utf8") + "\nAIG_ORDRE;");

/* La page francaise d'une premiere visite. demandes : les adresses servies
   par le chargeur ; casse : une adresse a refuser (404). */
function ouvrir(o) {
  o = o || {};
  const demandes = [], erreurs = [];
  /* jsdom 30 : un intercepteur sert chaque demande depuis site/, rien ne
     sort sur le reseau. */
  const chargeur = requestInterceptor(request => {
    const p = new URL(request.url).pathname;
    demandes.push(p);
    const f = path.join(SITE, p);
    if ((o.casse && p.startsWith(o.casse)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response("absent", { status: 404 });
    return new Response(fs.readFileSync(f), { headers: { "Content-Type": p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : "application/octet-stream" } });
  });
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => { if (!/Not implemented|Could not load (img|link)/.test(String(e.message))) erreurs.push(String(e.message).slice(0, 200)); });
  vc.on("error", e => erreurs.push(String(e).slice(0, 200)));
  const dom = new JSDOM(lire(path.join(SITE, "fr", "index.html"), { sansLots: true }), {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/fr/",
    resources: { interceptors: [chargeur] }, virtualConsole: vc,
    beforeParse(w) {
      w.fetch = u => {
        const f = path.join(SITE, String(u).replace(/^https?:\/\/[^/]+/, "").split("?")[0]);
        return fs.existsSync(f)
          ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8"))) })
          : Promise.resolve({ ok: false, status: 404 });
      };
      w.__rechargee = 0;
      try { Object.defineProperty(w.location, "reload", { value: () => { w.__rechargee++; } }); } catch (e) {}
    }
  });
  return { w: dom.window, demandes, erreurs, lot: () => demandes.filter(d => d.startsWith("/prog/lot-coach.")).length };
}
const attendre = async (w, cond, ms) => { for (let i = 0; i < (ms || 4000) / 50; i++) { if (w.eval(cond)) return true; await pause(50); } return false; };

(async () => {
  console.log("--- 1. Premiere visite : la page part sans le coach ---");
  {
    const { w, erreurs, lot } = ouvrir();
    await pause(2000);
    const adr = w.eval("LOTS_ADRESSES.coach");
    T("le programme connait l'adresse du lot, avec son empreinte", /^\/prog\/lot-coach\.[0-9a-f]{10}\.js$/.test(adr) && fs.existsSync(path.join(SITE, adr)), adr);
    T("le coach n'est pas la au demarrage", w.eval("typeof COACH") === "undefined" && w.eval("typeof coachPli") === "undefined" && w.eval("lotPret('coach')") === false);
    T("et la page ne le demande pas d'elle-meme (accueil, puis Resoudre, puis Analyser)", lot() === 0);
    w.eval("setMode('puzzles')"); await pause(300); w.eval("setMode('analyser')"); await pause(300);
    T("toujours pas apres quelques ecrans", lot() === 0 && !w.document.querySelector("script[data-lot]"));
    T("lecons.js est bien venu, lui, et s'est abonne au bloc du coach", w.eval("(AIG_COUCHES['coach:affiche']||[]).map(c=>c.nom).join()") === "lecons");
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));

    console.log("--- 2. lotCharger le fait venir, une seule fois ---");
    const r = await w.eval("Promise.all([lotCharger('coach'),lotCharger('coach')])");
    T("deux demandes en meme temps : un seul telechargement, deux « oui »", r.join() === "true,true" && lot() === 1, r.join() + " / " + lot());
    T("le coach est la, avec les cas de pourquoi.js", w.eval("typeof COACH.plis") === "function" && w.eval("typeof COACH.clouage") === "function" && w.eval("lotPret('coach')") === true);
    T("une demande de plus ne retelecharge rien", (await w.eval("lotCharger('coach')")) === true && lot() === 1);
    T("la balise du lot est marquee data-lot", !!w.document.querySelector('script[data-lot="coach"]'));

    console.log("--- 3. Arrive tard, chaque abonne a son rang ecrit ---");
    for (const p of ["exercice:par-id", "exercice:resolu", "exercice:partiel", "exercice:rate", "exercice:charge", "exercice:fini", "exercice:explication", "coach:phrase", "coach:affiche"]) {
      const vus = w.eval("(AIG_COUCHES[" + JSON.stringify(p) + "]||[]).map(c=>c.nom).join()");
      T("« " + p + " » : " + vus, vus === ORDRE[p].join(), ORDRE[p].join());
    }
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }

  console.log("--- 4a. Analyse d'une partie : on attend le coach, bouton inactif ---");
  {
    const { w, erreurs, lot } = ouvrir();
    await pause(1500);
    w.eval("sfEnable=async function(){return false;};ouvrirPartieGardee({m:'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7',c:'w',t:Date.UTC(2026,10,21,12),k:'o'},'jeu')");
    await pause(200);
    const avant = lot() + " " + w.eval("JSON.stringify(analysis&&Object.keys(analysis))") + " " + w.eval("lotPret('coach')");
    w.eval("analyseGame()");
    const b = w.document.getElementById("btnAnalyse");
    const c1 = b.disabled === true, c2 = /^Analyse.en.cours/.test(b.textContent), c3 = w.eval("!!(analysis&&analysis.coach)");
    T("le bouton dit « Analyse en cours… » et attend", c1 && c2 && c3 === false, [c1, c2, c3, avant].join(" "));
    T("l'analyse finit, avec le coach", await attendre(w, "!!(analysis&&analysis.coach)", 8000), w.eval("JSON.stringify(analysis&&Object.keys(analysis))"));
    T("le lot est venu une fois", lot() === 1, lot());
    T("le coach a vu la faute de la partie (bloc du coach montre)", !w.document.getElementById("coachBloc").classList.contains("hide"));
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }

  console.log("--- 4b. Exercice tire d'une partie, demande avant le coach ---");
  {
    const { w, erreurs, lot } = ouvrir();
    await pause(1500);
    w.eval("prog.mistakeQueue.push({id:'pjtest1',theme:'Winning move',code:'',ts:Date.now(),box:1,due:Date.now()," +
      "pj:{f:'r1bqkb1r/pppp1pp1/2n2n1p/4p1B1/2B1P3/3P4/PPP2PPP/RN1QK1NR w KQkq - 0 5',s:'g5h4',y:'g',n:1,j:'b1c3',d:Date.now(),k:5," +
      "e:{cas:'en_prise',de:'apres',variante:'libre',deja:true,piece:{p:'b',sq:'g5'},attaquant:{p:'p',sq:'h6'},coup:'h6g5',mieux:'g5h4'}}});retryMistake('pjtest1')");
    T("l'exercice se pose une fois le coach venu", await attendre(w, "!!(puzzle&&puzzle.id==='pjtest1')", 4000), w.eval("puzzle&&puzzle.id"));
    T("habille par le coach : « Tiré de ta partie »", /ta partie/i.test(w.document.getElementById("exTheme").textContent), w.document.getElementById("exTheme").textContent);
    T("le lot est venu une fois", lot() === 1, lot());
    T("un identifiant « pj » inconnu repond « introuvable », comme avant", await new Promise(r => w.loadPuzzleById("pjinconnu", p => r(p === null))));
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }

  console.log("--- 4c. Coup silencieux : le lot vient des que l'exercice est pose ---");
  {
    const { w, erreurs, lot } = ouvrir();
    await pause(1500);
    w.eval("setMode('puzzles',{screen:'puzzles'})"); await pause(300);
    const avant = lot();
    w.eval("puzzle={id:'p240908',code:'D82T0',fen:'8/4bk2/1p6/1P1RR1pp/p7/1r4PP/5PK1/8 w - - 2 50',type:'gain',n:1,sol:['d5d7'],theme:'Quiet move',level:6,explain:{from:'d5',to:'d7'}};loadPuzzle()");
    T("le lot est demande au chargement de l'exercice", await attendre(w, "lotPret('coach')", 4000) && lot() === 1 && avant === 0, avant + " -> " + lot());
    const s = String(w.eval("explainSentence(puzzle)")).replace(/[\u00a0\u202f]/g, " ");
    T("l'explication dit le clouage", /cloue le fou en e7/.test(s), s);
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }

  console.log("--- 5. Lot introuvable : les replis, et pas de rechargement ---");
  {
    const { w, erreurs, lot } = ouvrir({ casse: "/prog/lot-" });
    await pause(1500);
    T("lotCharger repond « non »", (await w.eval("lotCharger('coach')")) === false && w.eval("lotPret('coach')") === false);
    T("la page ne se recharge pas (secours du programme)", w.eval("__rechargee") === 0, w.eval("__rechargee"));
    T("une nouvelle demande reessaie", (await w.eval("lotCharger('coach')")) === false && lot() === 2, lot());
    T("exercice « pj » : « introuvable », sans erreur", await new Promise(r => w.loadPuzzleById("pjtest1", p => r(p === null))));
    w.eval("sfEnable=async function(){return false;};ouvrirPartieGardee({m:'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7',c:'w',t:Date.UTC(2026,10,21,12),k:'o'},'jeu')");
    await pause(200);
    w.eval("analyseGame()");
    T("analyse : celle du moteur integre, sans coach", await attendre(w, "!!(analysis&&analysis.plies&&analysis.plies.length)", 8000) && !w.eval("analysis.coach"));
    T("la page ne s'est toujours pas rechargee", w.eval("__rechargee") === 0);
    const autres = erreurs.filter(e => !e.startsWith('Could not load script: "https://chang64.com/prog/lot-coach.'));
    T("aucune autre erreur que le lot manquant (vu " + (erreurs.length - autres.length) + " fois)", autres.length === 0, autres.join(" | "));
    w.close();
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("ERREUR " + (e && e.stack || e)); process.exit(1); });
