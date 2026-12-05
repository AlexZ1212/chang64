/* Verification automatique de chang64.
   Lancement : node tests/check_hors_ligne_provision.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-12-05, essai d'Alexandre sur iPhone, application
   installee) : 1. application quittee, mode avion, ouverture : Resoudre
   n'avait aucun exercice ; 2. quelques exercices en ligne puis mode avion :
   trois ou quatre seulement (la montee de niveau allait chercher un niveau
   jamais charge).
   Causes : rush-pool.json etait tire au hasard a chaque construction, donc
   l'empreinte du cache de donnees changeait a chaque publication et le
   nouveau service worker effacait les exercices ; et rien n'etait range
   d'avance (provision.js).
   Dans un vrai Chrome sans fenetre, avec le sw.js construit :
   1. en ligne, niveau 3 : la provision est rangee sans rien ouvrir ;
   2. publication de textes (service worker neuf) : la banque reste ;
   3. application rouverte hors ligne : 50 exercices jouables, le niveau
      au-dessus aussi, Apprendre s'ouvre ; un niveau jamais range donne le
      message hors ligne dans le panneau de Resoudre ;
   4. publication d'une banque neuve : l'ancienne est effacee (pas de
      melange), la provision est refaite sous le nouveau service worker, et
      hors ligne on rejoue 50 exercices. */
const fs = require("fs"), path = require("path"), http = require("http");
const { ouvrir } = require("./outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "..", "site");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const dodo = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon" };
const SW = fs.readFileSync(path.join(SITE, "sw.js"), "utf8");
let version = "A", banque = "A", coupe = false;
const demandes = [];

const srv = http.createServer((q, s) => {
  if (coupe) { s.destroy(); return; }
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (p.startsWith("/data/")) demandes.push(p);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(SITE, p);
  if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  let b = fs.readFileSync(f);
  /* Une publication = un service worker neuf ; une banque neuve change en plus le nom de son cache. */
  if (p === "/sw.js") b = Buffer.from(SW.replace(/const CACHE="([^"]+)"/, (m, x) => `const CACHE="${x}-${version}"`)
    .replace(/const BANQUE_CACHE="([^"]+)"/, (m, x) => `const BANQUE_CACHE="${x}-${banque}"`));
  if (p.endsWith("index.html")) b = Buffer.from(b.toString().replace("</head>", `<script>navigator.serviceWorker&&navigator.serviceWorker.register("/sw.js")</script></head>`));
  s.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream", "cache-control": "no-cache" });
  s.end(b);
}).listen(0);

(async () => {
  T("sw.js : deux caches, la banque nommee par son empreinte, les textes au nom fixe",
    /const BANQUE_CACHE="chang64-banque-[0-9a-f]{12}"/.test(SW) && /const TEXTES_CACHE="chang64-textes"/.test(SW) && !/DATA_CACHE/.test(SW));
  const port = srv.address().port, U = "http://localhost:" + port + "/fr/", ACC = "http://localhost:" + port + "/";
  const c = await ouvrir({ largeur: 360, hauteur: 740, sombre: false, echelle: 1 });
  const ranges = () => c.js(`caches.keys().then(ks=>Promise.all(ks.filter(k=>/^chang64-(banque|textes)/.test(k)).map(k=>caches.open(k).then(x=>x.keys()).then(l=>l.map(r=>k.replace(/-[0-9a-f]{12}/,"")+" "+new URL(r.url).pathname))))).then(l=>[].concat(...l))`);
  const garde = async (f, cache) => (await ranges()).some(x => x.endsWith(" " + f) && (!cache || x.startsWith(cache)));
  const attendreProvision = async (f) => { for (let i = 0; i < 80; i++) { if (await garde(f)) return true; await dodo(250); } return false; };
  /* Joue n exercices de suite avec nextPuzzle, comme le bouton Suivant. */
  const jouer = async (n, niveau) => {
    await c.js(`setMode("puzzles"),1`);
    const vus = new Set();
    let erreur = "";
    for (let i = 0; i < n + 5 && vus.size < n; i++) {
      await c.js(`nextPuzzle(),1`);
      let e = null;
      for (let j = 0; j < 40; j++) {
        e = await c.js(`({id:puzzle&&puzzle.id,niv:puzzle&&puzzle.level,st:$("exStatus").className,txt:$("exStatus").textContent})`);
        if (e.id && !vus.has(e.id)) break;
        if (/lose/.test(e.st)) break;
        await dodo(100);
      }
      if (/lose/.test(e.st)) { erreur = e.txt; break; }
      if (e.id && e.niv === niveau) vus.add(e.id);
    }
    return { joues: vus.size, erreur };
  };
  try {
    console.log("--- 1. En ligne, niveau 3 ---");
    await c.aller(ACC); await c.js("navigator.serviceWorker.ready.then(()=>1)"); await dodo(1000);
    await c.aller(U); await dodo(500);
    await c.js(`(prog.level=3,saveProg()).then(()=>1)`);
    demandes.length = 0;
    await c.aller(U);   /* page rouverte, on n'ouvre pas Resoudre */
    T("la page est sous le service worker", await c.js("!!navigator.serviceWorker.controller"));
    T("la provision arrive sans ouvrir Resoudre", await attendreProvision("/data/fiches-fr.json"), (await ranges()).join(" | "));
    for (const f of ["/data/level-3.json", "/data/level-3-0.json", "/data/level-4-0.json", "/data/level-2-0.json", "/data/jour.json"])
      T("garde : " + f, await garde(f, "chang64-banque") || (f.includes("jour") && await garde(f, "chang64-textes")));
    for (const f of ["/data/chemin-fr.json", "/data/lecons-fr.json", "/data/fiches-fr.json"])
      T("garde dans les textes : " + f, await garde(f, "chang64-textes"));
    T("rien d'une autre langue", !(await ranges()).some(x => /-(en|de|es)\.json$/.test(x)));
    const bq = demandes.filter(x => /level-|theme-/.test(x));
    T("les fichiers de la banque ne sont demandes qu'une fois", bq.length >= 8 && new Set(bq).size === bq.length, bq.join(" "));

    console.log("--- 2. Publication de textes (service worker neuf) ---");
    version = "B";
    await c.aller(U); await c.js("navigator.serviceWorker.ready.then(()=>1)"); await dodo(2500);
    T("le nouveau service worker a pris la main", (await c.js(`caches.keys().then(k=>k.join())`)).includes("-B"), await c.js(`caches.keys().then(k=>k.join())`));
    T("la banque est toujours la (avant : effacee a chaque publication)", await garde("/data/level-3-0.json", "chang64-banque"));
    T("les textes aussi", await garde("/data/chemin-fr.json", "chang64-textes"));

    console.log("--- 3. Application rouverte hors ligne ---");
    coupe = true;
    await c.aller(U);
    for (let i = 0; i < 50 && !(await c.js("document.readyState==='complete'")); i++) await dodo(200);
    T("la page s'ouvre, en francais (avant : ecran blanc, renvoi en boucle)", (await c.js("document.body?document.body.innerText.length:0")) > 500 && (await c.js("document.documentElement.lang")) === "fr", await c.js("document.readyState+' '+document.documentElement.lang"));
    let r = await jouer(50, 3);
    T("50 exercices jouables hors ligne (" + r.joues + ")", r.joues >= 50, r.erreur);
    await c.js(`(prog.level=4,1)`);
    r = await jouer(10, 4);
    T("apres une montee de niveau, le niveau 4 se joue aussi (" + r.joues + ")", r.joues >= 10, r.erreur);
    await c.js(`(prog.level=3,1)`);
    T("Apprendre : le chemin se charge", await c.js(`(setMode("apprendre"),cheminCharger()).then(d=>!!d)`));
    await dodo(500);
    T("Apprendre s'affiche", (await c.js(`document.getElementById("pane-apprendre")?document.getElementById("pane-apprendre").innerText.length:0`)) > 200);
    T("Apprendre : les lecons se lisent", await c.js(`fetch("/data/lecons-fr.json").then(r=>r.ok).catch(()=>false)`));
    /* Hors ligne pour la page aussi (navigator.onLine faux, comme en mode avion). */
    await c.cdp("Network.enable");
    await c.cdp("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await c.js(`(prog.level=7,1)`);
    await c.js(`setMode("puzzles"),nextPuzzle(),1`); await dodo(1500);
    const st = await c.js(`({c:$("exStatus").className,t:$("exStatus").textContent,q:$("exQuest").textContent})`);
    T("niveau jamais range : message hors ligne dans le panneau de Resoudre", /lose/.test(st.c) && /hors ligne/.test(st.t) && /épuisés/.test(st.t), JSON.stringify(st));
    T("la consigne ne reste pas sur « Chargement… »", st.q !== "Chargement…", st.q);
    await c.cdp("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await c.js(`(prog.level=3,saveProg()).then(()=>1)`);

    console.log("--- 4. Publication d'une banque neuve ---");
    coupe = false; version = "C"; banque = "C";
    await c.aller(U); await c.js("navigator.serviceWorker.ready.then(()=>1)");
    let neuve = false;
    for (let i = 0; i < 120 && !neuve; i++) { await dodo(250); neuve = (await ranges()).some(x => x === "chang64-banque-C /data/level-3-0.json") && (await ranges()).some(x => x === "chang64-banque-C /data/level-4-0.json"); }
    const noms = await c.js(`caches.keys().then(k=>k.filter(x=>/banque/.test(x)).join())`);
    T("une seule banque, la neuve (pas de melange)", /^chang64-banque-[0-9a-f]{12}-C$/.test(noms), noms);
    T("la provision est refaite sous le nouveau service worker", neuve, (await ranges()).join(" | "));
    coupe = true;
    await c.aller(U); await dodo(500);
    r = await jouer(50, 3);
    T("hors ligne apres cette publication : 50 exercices (" + r.joues + ")", r.joues >= 50, r.erreur);
  } finally {
    await c.fermer(); srv.close();
  }
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
