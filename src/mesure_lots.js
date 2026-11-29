#!/usr/bin/env node
/* Les lots charges a la demande (2026-11-29, etape 1C) : verification dans un
   vrai Chrome, avec la vraie politique de securite (CSP de site/_headers).

   Usage : node mesure_lots.js [dossier des captures]

   Pour chacune des dix langues, a 360 x 740, profil vierge (premiere
   visite) :
   1. la page s'ouvre sans demander le lot « coach » ;
   2. on ouvre une partie finie (mat du berger), on appuie sur
      « Analyser la partie » : le bouton attend le lot, puis l'analyse
      s'affiche avec le bloc « Le coach » ;
   3. aucune erreur JavaScript, aucune violation de la CSP, rien ne depasse
      les 360 px ; capture de la revue.
   Stockfish n'est pas telecharge (sfEnable rend « non ») : l'analyse du
   moteur integre suffit a montrer le coach, et la mesure reste courte. */
const fs = require("fs"), path = require("path"), http = require("http");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "site");
const CAPT = process.argv[2] ? path.resolve(process.argv[2]) : null;
if (CAPT) fs.mkdirSync(CAPT, { recursive: true });
const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".wasm": "application/wasm" };
const CSP = fs.readFileSync(path.join(SITE, "_headers"), "utf8").match(/Content-Security-Policy: ([^\n]+)/)[1];
const dodo = ms => new Promise(r => setTimeout(r, ms));
const PORT = 8197;

const PREPARER = `(function(){
  try{if(!localStorage.getItem("chang64:prefs"))localStorage.setItem("chang64:prefs",JSON.stringify({anim:false}));}catch(e){}
  window.__erreurs=[];
  addEventListener("error",e=>{const m=String(e.message||(e.target&&e.target.src)||e);if(!/cloudflareinsights/.test(m))window.__erreurs.push(m)},true);
  addEventListener("unhandledrejection",e=>{window.__erreurs.push("promesse : "+String(e.reason&&e.reason.message||e.reason))});
  addEventListener("securitypolicyviolation",e=>{if(!/cloudflareinsights/.test(e.blockedURI))window.__erreurs.push("CSP : "+e.violatedDirective+" "+e.blockedURI)});
})();`;
const LOT = `performance.getEntriesByType("resource").map(x=>new URL(x.name).pathname).filter(p=>p.startsWith("/prog/lot-")).length`;

(async () => {
  let ok = 0, ko = 0;
  const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
    let f = path.join(SITE, p);
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end("404"); }
    const type = TYPES[path.extname(f)] || "application/octet-stream", h = { "Content-Type": type, "Cache-Control": "no-store" };
    if (type.startsWith("text/html")) h["Content-Security-Policy"] = CSP;
    r.writeHead(200, h); fs.createReadStream(f).pipe(r);
  }).listen(PORT);
  for (const lang of LANGUES) {
    console.log("--- " + lang + " ---");
    const c = await ouvrir({ largeur: 360, hauteur: 740, sombre: false });
    try {
      await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: PREPARER });
      await c.aller("http://localhost:" + PORT + "/" + (lang === "en" ? "" : lang + "/"));
      await dodo(2500);
      T(lang + " : la page s'ouvre sans demander le lot", (await c.js(LOT)) === 0 && (await c.js("typeof COACH")) === "undefined");
      await c.js("sfEnable=async function(){return false;};ouvrirPartieGardee({m:'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7',c:'w',t:Date.UTC(2026,10,21,12),k:'o'},'jeu');1");
      await dodo(800);
      T(lang + " : toujours pas de lot en ouvrant la partie", (await c.js(LOT)) === 0);
      await c.js("document.getElementById('btnAnalyse').click();1");
      let fini = false;
      for (let i = 0; i < 100 && !fini; i++) { await dodo(100); fini = await c.js("!!(analysis&&analysis.coach)&&!document.getElementById('coachBloc').classList.contains('hide')"); }
      await dodo(600);
      T(lang + " : l'analyse s'affiche avec le bloc du coach", fini);
      T(lang + " : le lot est venu une fois", (await c.js(LOT)) === 1, await c.js(LOT));
      const e = await c.js("JSON.stringify(window.__erreurs)");
      T(lang + " : aucune erreur, aucune violation de la CSP", e === "[]", e);
      const large = await c.js("Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)");
      T(lang + " : rien ne depasse les 360 px", large <= 360, large);
      if (CAPT) {
        await c.js("document.getElementById('coachBloc').scrollIntoView({block:'start'});1"); await dodo(300);
        await c.capture(path.join(CAPT, "revue-coach-" + lang + ".png"));
      }
    } catch (x) { T(lang + " : plantage", false, x && x.message); }
    await c.fermer();
  }
  s.close();
  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); process.exit(1); });
