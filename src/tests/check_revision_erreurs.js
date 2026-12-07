/* Verification automatique de chang64.
   Lancement : node tests/check_revision_erreurs.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Erreurs a revoir (2026-10-26). La file de repetition espacee
   (prog.mistakeQueue) existait, mais seulement sous forme de croix dans la
   colonne de l'ecran Exercices, et Suivant y tirait un exercice au hasard.
   Verifie :
     - la carte du menu Resoudre : cachee si la file est vide, nombre
       d'erreurs echues, desactivee si aucune n'est echue ;
     - la session : elle ouvre la premiere erreur echue (marquee "Review"),
       Suivant passe a la suivante, puis ramene au menu ;
     - une erreur rejouee n'est pas envoyee a la mesure de la difficulte ;
     - les phrases traduites. */
const path = require("path"), fs = require("fs"), jd = require("jsdom");
const SITE = path.join(__dirname, "..", "site");
const { Game, allMatingMoves } = require(path.join(__dirname, "..", "engine.js"));
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));

function ouvrir(page, envois) {
  const html = require("./outils/page_langue.js").lire(path.join(SITE, page));
  return new jd.JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/",
    virtualConsole: new jd.VirtualConsole(),
    beforeParse(w) {
      w.fetch = (u, o) => {
        if (o && o.method === "POST") { envois && envois.push(o.body); return Promise.resolve({ ok: true, status: 204 }); }
        const f = path.join(SITE, new URL(u, "https://chang64.com/").pathname);
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return Promise.resolve({ ok: false, status: 404 });
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8"))) });
      };
      w.navigator.sendBeacon = (u, b) => { envois && envois.push(b); return true; };
    } }).window;
}

(async () => {
  const envois = [];
  const w = ouvrir("index.html", envois), d = w.document;
  const $ = id => d.getElementById(id);
  const clic = el => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  const cases = () => $("board").children;
  const retourne = () => { const c = cases()[0].querySelector(".co.r"); return c ? c.textContent.trim() === "1" : false; };
  const caseDe = sq => { const f = "abcdefgh".indexOf(sq[0]), r = 8 - +sq[1]; return retourne() ? (7 - r) * 8 + (7 - f) : r * 8 + f; };
  const jouer = async uci => { clic(cases()[caseDe(uci.slice(0, 2))]); await attendre(50); clic(cases()[caseDe(uci.slice(2, 4))]); await attendre(900); };
  const placement = () => {
    const flip = retourne(), grille = {};
    for (let i = 0; i < 64; i++) { const p = cases()[i].querySelector(".piece"); if (!p) continue;
      const r0 = Math.floor(i / 8), f0 = i % 8, r = flip ? 7 - r0 : r0, f = flip ? 7 - f0 : f0, dp = p.dataset.p;
      grille[r * 8 + f] = dp[0] === "w" ? dp[1].toUpperCase() : dp[1]; }
    let out = "";
    for (let r = 0; r < 8; r++) { let e = 0;
      for (let f = 0; f < 8; f++) { const p = grille[r * 8 + f]; if (!p) { e++; continue; } if (e) { out += e; e = 0; } out += p; }
      if (e) out += e; if (r < 7) out += "/"; }
    return out;
  };
  const gagne = () => $("exStatus").className.includes("win");
  const resoudre = async () => {
    const pz = w.eval("puzzle");
    for (let k = 0; k < pz.sol.length && !gagne(); k += 2) {
      await jouer(pz.sol[k]);
      if ($("promoModal").className.includes("on")) { clic($("promoBtns").children[0]); await attendre(400); }
    }
    if (!gagne() && pz.type === "mate") {
      const g = new Game(placement() + " " + pz.fen.split(" ")[1] + " - - 0 1"), mm = allMatingMoves(g, 1);
      if (mm.length) await jouer(g.uci(mm[0]));
    }
    await attendre(300);
    return gagne();
  };
  await attendre(1200);
  const menu = async () => { clic($("tab-puzzles")); await attendre(500); w.eval("showSolveScreen('menu')"); await attendre(200); };
  /* 2026-12-07 (choix A d'Alexandre) : la carte « Erreurs a revoir » est devenue
     une ligne en tete du menu, qui lance la revision et ramene a Analyser. */
  const carte = () => $("solveRevoir");

  console.log("\n--- La ligne du menu ---");
  await menu();
  T("cachee tant que la file est vide", carte().classList.contains("hide"));
  const lot = JSON.parse(fs.readFileSync(path.join(SITE, "data", "level-1-0.json"), "utf8"));
  const [a, b, c] = lot;
  w.eval(`ensureProgFields();prog.mistakeQueue=[
    {id:${JSON.stringify(a.id)},theme:"x",code:"",ts:0,box:1,due:0},
    {id:${JSON.stringify(b.id)},theme:"x",code:"",ts:0,box:2,due:0},
    {id:${JSON.stringify(c.id)},theme:"x",code:"",ts:0,box:3,due:Date.now()+864e5}];saveProg();`);
  await menu();
  T("affichee quand la file a des erreurs", !carte().classList.contains("hide"));
  T("annonce deux erreurs echues", $("solveRevoirLien").textContent === "Mistakes to review: 2 →", $("solveRevoirLien").textContent);
  T("plus de carte en double avec Analyser", !$("cardSolveMistakes"));

  console.log("\n--- Le bloc de l'ecran Exercices ---");
  w.eval("renderMistakeQueue()");
  const bloc = $("mistakeGrid");
  T("bloc visible quand des erreurs sont echues", !$("mistakeSection").classList.contains("hide"));
  T("plus de rangee de croix", !bloc.querySelector(".loss") && !/[✗✕]/.test(bloc.textContent), bloc.textContent);
  /* 2026-12-01 (chantier 20) : trois pastilles rondes ; celle du jour ne
     compte que les erreurs echues. Le detail : check_erreurs_lisibles.js. */
  const rond = k => bloc.querySelector(".erreurs-rond." + k + " .erreurs-rond-n").textContent;
  T("la pastille du jour ne compte que les erreurs echues", rond("maintenant") === "2" && rond("plus-tard") === "1", bloc.textContent);
  T("dit ce qu'elle compte", bloc.querySelector(".erreurs-rond.maintenant .erreurs-rond-nom").textContent === "to review today");
  T("un seul bouton, qui lance la session", bloc.querySelectorAll("button").length === 1 && $("btnMistakes").onclick === w.eval("lancerRevision"));
  T("la phrase qui dit a quoi sert l'ecran est la", /come back here/.test($("mistakeSection").textContent));
  T("la bulle ne parle plus de toucher une croix", !/Tap one/.test($("tipMistakes").textContent));

  console.log("\n--- La session ---");
  clic($("solveRevoirLien")); await attendre(1500);
  T("ouvre la premiere erreur echue", w.eval("puzzle.id") === a.id, w.eval("puzzle.id"));
  T("marquee comme revision", $("exTheme").textContent.startsWith("Review | "), $("exTheme").textContent);
  T("erreur rejouee resolue", await resoudre());
  T("pas envoyee a la mesure de la difficulte", envois.length === 0, envois.length);
  T("palier suivant apres la reussite", w.eval(`prog.mistakeQueue.find(m=>m.id===${JSON.stringify(a.id)}).box`) === 2);
  clic($("btnNext")); await attendre(1500);
  T("Suivant ouvre l'erreur echue suivante", w.eval("puzzle.id") === b.id, w.eval("puzzle.id"));
  T("pas l'erreur pas encore echue", w.eval("puzzle.id") !== c.id);
  clic($("btnNext")); await attendre(800);
  T("la file epuisee, retour a Analyser", w.eval("mode") === "analyser", w.eval("mode"));
  T("session terminee", w.eval("revisionEnCours") === false);
  await menu(); clic($("cardSolvePuzzles")); await attendre(2000);
  T("ensuite, Exercices reprend la file normale", !$("exTheme").textContent.startsWith("Review"), $("exTheme").textContent);
  w.close();

  console.log("\n--- Traductions ---");
  const attendu = { fr: "Erreurs à revoir", es: null, pt: null, de: null, ru: null, it: null, tr: null, pl: null, id: null };
  for (const l of ["fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"]) {
    const wl = ouvrir(l + "/index.html"); await attendre(800);
    const s = wl.eval("t(\"{n} to review now\",{n:3})"), r = wl.eval("t(\"Review | \")");
    T(l + " : phrases traduites", !/to review|Review/.test(s + r) && /3/.test(s), s + " | " + r);
    const ligne = wl.eval("t(\"Mistakes to review: {n} →\",{n:3})");
    T(l + " : la ligne du menu est traduite", !/Mistakes/.test(ligne) && /3 →$/.test(ligne) && (!attendu[l] || ligne.split(" ").join(" ").includes(attendu[l])), ligne);
    wl.close();
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + e.stack); console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL ==="); process.exit(1); });
