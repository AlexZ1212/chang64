#!/usr/bin/env node
/* Le programme hors de la page (2026-11-28) : le service worker et le
   passage d'une publication a la suivante, dans un vrai Chrome.

   Usage :
     node mesure_programme_versions.js <v1> <v2> <v3> [ancienne]
   [ancienne] : releve d'une construction d'avant le changement (les dix
   index.html et son sw.js) ; le visiteur commence alors par elle (etape 0),
   comme tous les habitues le jour de la publication.
   Chaque dossier vN est un releve d'une construction : les dix index.html,
   sw.js et prog/ (le reste, data/, polices..., est servi depuis site/). Les
   trois constructions ne different que par une ligne de demarrage
   window.__versionTest="N" (ajoutee le temps de la mesure dans ui.js), pour
   que la page dise quelle version de programme elle execute.

   Le site n'enregistre son service worker qu'en https ; ici, en
   http://localhost, la mesure l'enregistre elle-meme, avec le meme fichier.

   Ce qui est verifie :
   1. v1 : premiere visite, le service worker range les fichiers du programme ;
   2. hors ligne (serveur arrete) : la page s'ouvre, le programme tourne ;
   3. v2 publiee, page gardee par le service worker : la page v1 s'ouvre
      entiere, avec ses fichiers v1, aucun fichier v2 melange ;
   4. apres la mise a jour du service worker : la page v2 et ses fichiers ;
      les fichiers v1 sont gardes (version precedente) ;
   5. v3 publiee : les fichiers que seule v1 utilisait sont retires, ceux de
      v2 et v3 restent ;
   6. une page qui cite un fichier du programme disparu se recharge une
      fois, pas plus (programme_secours.js). */
const fs = require("fs"), path = require("path"), http = require("http");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "site");
const V = process.argv.slice(2, 5).map(d => path.resolve(d));
if (V.length !== 3 || !V.every(d => fs.existsSync(path.join(d, "sw.js")))) { console.error("Usage : node mesure_programme_versions.js <v1> <v2> <v3> [ancienne]"); process.exit(2); }
/* Facultatif : un releve de la version d'avant le changement (programme dans
   la page, avec son sw.js). Le visiteur commence alors par elle, comme tous
   les habitues le jour de la publication. */
const ANCIENNE = process.argv[5] ? path.resolve(process.argv[5]) : null;
if (ANCIENNE && !fs.existsSync(path.join(ANCIENNE, "sw.js"))) { console.error("Version ancienne sans sw.js : " + ANCIENNE); process.exit(2); }
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon" };
const dodo = ms => new Promise(r => setTimeout(r, ms));
const PORT = 8193;
let version = 0, serveurActif = null;

function demarrer() {
  return new Promise(ok => {
    serveurActif = http.createServer((q, r) => {
      const u = new URL(q.url, "http://x");
      let p = decodeURIComponent(u.pathname);
      /* version -1 : l'ancienne (programme dans la page). Elle chargeait
         /lecons.js et /pourquoi.js a la racine : meme contenu que sous /prog/. */
      const racine = version < 0 ? ANCIENNE : V[version];
      let f = null;
      if (version < 0 && /^\/(lecons|pourquoi)\.js$/.test(p)) {
        const nom = p.slice(1, -3);
        f = path.join(V[0], "prog", fs.readdirSync(path.join(V[0], "prog")).find(x => x.startsWith(nom + ".")));
      }
      /* Page d'essai du secours : la page francaise de la version servie,
         avec un fichier du programme inexistant. Pas la page anglaise : elle
         renvoie aussitot vers la langue retenue (/fr/ ici). */
      if (p === "/essai-secours/") {
        const h = fs.readFileSync(path.join(racine, "fr", "index.html"), "utf8").replace(/\/prog\/app-demarrage\.[0-9a-f]+\.js/, "/prog/app-demarrage.0000000000.js");
        r.writeHead(200, { "Content-Type": TYPES[".html"], "Cache-Control": "no-store" }); return r.end(h);
      }
      const rel = p.replace(/^\//, "");
      if (p.endsWith("/")) { if (fs.existsSync(path.join(racine, rel, "index.html"))) f = path.join(racine, rel, "index.html"); }
      else if (p === "/sw.js" || p.startsWith("/prog/")) f = path.join(racine, rel);
      if (!f) { f = path.join(SITE, p); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); }
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404, { "Content-Type": "text/html" }); return r.end("<!doctype html><title>404</title>404"); }
      r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": p.startsWith("/prog/") ? "public, max-age=31536000, immutable" : "no-cache" });
      fs.createReadStream(f).pipe(r);
    }).listen(PORT, ok);
  });
}
const arreter = () => new Promise(ok => { serveurActif.closeAllConnections && serveurActif.closeAllConnections(); serveurActif.close(() => ok()); });

const PREPARER = `(function(){
  window.__erreurs=[];
  addEventListener("error",e=>{const m=String(e.message||(e.target&&e.target.src)||e);if(!/cloudflareinsights/.test(m))window.__erreurs.push(m)},true);
  addEventListener("unhandledrejection",e=>{window.__erreurs.push("promesse : "+String(e.reason&&e.reason.message||e.reason))});
  try{if(location.pathname==="/essai-secours/")sessionStorage.setItem("__chargements",String(+(sessionStorage.getItem("__chargements")||0)+1));}catch(e){}
  if(location.protocol==="http:"&&navigator.serviceWorker)navigator.serviceWorker.register("/sw.js").catch(e=>window.__erreurs.push("sw : "+e.message));
})();`;
const ETAT = `(async function(){
  const prog=[...document.querySelectorAll('script[src^="/prog/"]')].map(s=>s.getAttribute("src"));
  const charges=performance.getEntriesByType("resource").map(x=>new URL(x.name).pathname).filter(x=>x.startsWith("/prog/"));
  let cache=[];try{const c=await caches.open("chang64-prog");cache=(await c.keys()).map(k=>new URL(k.url).pathname).sort();}catch(e){}
  const sw=navigator.serviceWorker&&navigator.serviceWorker.controller?navigator.serviceWorker.controller.scriptURL:null;
  return JSON.stringify({version:window.__versionTest||null,prog,charges,cache,sw,texte:document.body.innerText.length,
    pret:typeof setMode==="function"&&typeof renderProgress==="function",mode:typeof mode!=="undefined"?mode:null,erreurs:window.__erreurs});
})()`;

(async () => {
  let ok = 0, ko = 0;
  const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
  const progDe = d => fs.readdirSync(path.join(d, "prog")).map(f => "/prog/" + f).sort();
  const P = V.map(progDe);
  const demarrageDe = i => P[i].find(f => /app-demarrage\./.test(f));
  T("les trois versions ne different que par leur fichier de demarrage", P[0].filter(f => !/demarrage/.test(f)).join() === P[1].filter(f => !/demarrage/.test(f)).join() && new Set([demarrageDe(0), demarrageDe(1), demarrageDe(2)]).size === 3, P.map(p => p.join(" ")).join(" / "));

  await demarrer();
  const c = await ouvrir({ largeur: 360, hauteur: 740, sombre: false });
  await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: PREPARER });
  const etat = async () => JSON.parse(await c.js(ETAT));
  const URL_FR = "http://localhost:" + PORT + "/fr/";
  const attendreSw = async () => { await c.js("navigator.serviceWorker.ready.then(()=>1)"); await dodo(1500); };
  const sansBlanc = (n, e) => T(n + " : page entiere, programme en marche, aucune erreur", e.texte > 1000 && e.pret && e.erreurs.length === 0, JSON.stringify({ texte: e.texte, pret: e.pret, erreurs: e.erreurs }));
  try {
    if (ANCIENNE) {
      console.log("--- 0. Un habitue de l'ancienne version (programme dans la page) ---");
      version = -1;
      await c.aller(URL_FR); await attendreSw();
      await c.aller(URL_FR); await dodo(1200);
      let e = await etat();
      /* L'ancienne version peut avoir son programme dans la page (avant
         l'etape 1A) ou deja sous /prog/ (depuis) : peu importe ici. */
      T("ancienne version : page entiere, programme en marche, sous son service worker", e.texte > 1000 && e.pret && e.erreurs.length === 0 && !!e.sw, JSON.stringify({ texte: e.texte, pret: e.pret, sw: e.sw, prog: e.prog, erreurs: e.erreurs }));
      version = 0;
      await c.aller(URL_FR); await dodo(1500);
      e = await etat();
      sansBlanc("v1 publiee, premiere ouverture (l'ancien service worker sert encore son ancienne page)", e);
      await attendreSw(); await dodo(2500);
    }
    console.log("--- 1. Version 1, premiere visite" + (ANCIENNE ? " apres la mise a jour du service worker" : "") + " ---");
    version = 0;
    await c.aller(URL_FR); await attendreSw();
    let e = await etat();
    sansBlanc("v1, premiere visite", e);
    T("v1 : le programme v1 s'execute", e.version === "1", e.version);
    T("v1 : le service worker a range les six fichiers du programme", P[0].every(f => e.cache.includes(f)), e.cache.join(" "));
    await c.aller(URL_FR); await dodo(1200);
    e = await etat();
    sansBlanc("v1, deuxieme visite (sous le service worker)", e);
    T("v1, deuxieme visite : page controlee par le service worker", !!e.sw, e.sw);

    console.log("--- 2. Hors ligne ---");
    await arreter();
    await c.aller(URL_FR); await dodo(1500);
    e = await etat();
    sansBlanc("hors ligne", e);
    T("hors ligne : toujours le programme v1", e.version === "1", e.version);
    await c.js("setMode('puzzles');1"); await dodo(800);
    e = await etat();
    T("hors ligne : l'onglet Resoudre s'ouvre", e.mode === "puzzles" && e.erreurs.length === 0, JSON.stringify([e.mode, e.erreurs]));
    /* Etape 1C (2026-11-29) : un lot charge a la demande, que la page ne
       cite pas, vient lui aussi du service worker (range a l'installation). */
    if (P[0].some(f => /\/prog\/lot-coach\./.test(f))) {
      const lot = await c.js("lotCharger('coach').then(ok=>ok&&typeof COACH!=='undefined'&&typeof COACH.clouage==='function')");
      T("hors ligne : le lot « coach » vient du service worker, coach et pourquoi en place", lot === true, lot);
    }
    /* Deuxieme lot (2026-11-29) : les ecrans du compte, demandes a
       l'ouverture du menu, viennent aussi du service worker. */
    if (P[0].some(f => /\/prog\/lot-compte\./.test(f))) {
      await c.js("menuOuvrir();menuVue('compte');1");
      let vu = false;
      for (let i = 0; i < 30 && !vu; i++) { await dodo(100); vu = await c.js("lotPret('compte')&&!!document.querySelector('#menuCompteVue button')"); }
      T("hors ligne : le lot « compte » vient du service worker, Mon compte se dessine", vu === true, vu);
      await c.js("menuFermer();1"); await dodo(400);
    }

    console.log("--- 3. Version 2 publiee, page encore gardee par le service worker ---");
    version = 1; await demarrer();
    await c.aller(URL_FR); await dodo(1500);
    e = await etat();
    sansBlanc("v2 publiee, premiere ouverture", e);
    const v = e.version, attendus = P[v === "1" ? 0 : 1];
    T("la page et son programme sont de la meme version (page v" + v + ")", e.prog.every(f => attendus.includes(f)) && e.charges.every(f => attendus.includes(f)), JSON.stringify({ prog: e.prog, charges: e.charges }));
    T("aucun fichier de l'autre version charge", !e.charges.some(f => !attendus.includes(f)), e.charges.join(" "));

    console.log("--- 4. Apres la mise a jour du service worker ---");
    await attendreSw(); await dodo(2500);
    await c.aller(URL_FR); await dodo(1500);
    e = await etat();
    sansBlanc("v2, apres mise a jour", e);
    T("v2 : le programme v2 s'execute", e.version === "2", e.version);
    T("v2 : seuls les fichiers v2 sont charges", e.charges.every(f => P[1].includes(f)) && e.prog.every(f => P[1].includes(f)), e.charges.join(" "));
    T("v2 : le cache garde v2 et la version precedente (v1)", P[1].every(f => e.cache.includes(f)) && e.cache.includes(demarrageDe(0)), e.cache.join(" "));

    console.log("--- 5. Version 3 publiee : le menage ---");
    await arreter(); version = 2; await demarrer();
    await c.aller(URL_FR); await dodo(1500); await attendreSw(); await dodo(2500);
    await c.aller(URL_FR); await dodo(1500);
    e = await etat();
    sansBlanc("v3, apres mise a jour", e);
    T("v3 : le programme v3 s'execute", e.version === "3", e.version);
    T("v3 : le cache garde v3 et v2", P[2].every(f => e.cache.includes(f)) && e.cache.includes(demarrageDe(1)), e.cache.join(" "));
    T("v3 : le fichier que seule v1 utilisait est retire", !e.cache.includes(demarrageDe(0)), e.cache.join(" "));

    console.log("--- 6. Un fichier du programme manque ---");
    await c.js("sessionStorage.removeItem('chang64:prog-recharge');1");
    const avant = Date.now();
    await c.aller("http://localhost:" + PORT + "/essai-secours/"); await dodo(4000);
    const navigations = await c.js("performance.getEntriesByType('navigation')[0].type");
    const cle = await c.js("sessionStorage.getItem('chang64:prog-recharge')");
    const chargements = await c.js("sessionStorage.getItem('__chargements')");
    T("la page s'est rechargee une fois, puis s'est arretee (deux chargements en tout)", navigations === "reload" && chargements === "2" && /app-demarrage\.0000000000\.js/.test(cle || ""), JSON.stringify({ navigations, chargements, cle, ms: Date.now() - avant }));
  } finally {
    await c.fermer();
    try { await arreter(); } catch (e) {}
  }
  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); process.exit(1); });
