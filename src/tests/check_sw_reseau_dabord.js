/* Verification automatique de chang64.
   Lancement : node tests/check_sw_reseau_dabord.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-12-01, choix d'Alexandre) : les pages viennent du
   RESEAU d'abord. En cache d'abord, la visite qui suivait une publication
   montrait encore l'ancienne page (vu le 01/12 : une version du 24/11).
   Dans un vrai Chrome sans fenetre, avec le sw.js construit, deux
   « publications » A et B servies par un petit serveur local :
   1. A, deux visites : la page est sous le service worker ;
   2. B publiee : la premiere visite montre deja B ;
   3. hors ligne (le serveur coupe les connexions) : la page s'ouvre depuis le
      cache, et l'accueil « / » aussi (c'est lui qu'ouvre l'application
      installee sur l'ecran d'accueil, start_url du manifeste) ;
   4. reseau qui ne repond pas : la page du cache arrive apres 3 s environ,
      pas d'attente sans fin ;
   5. une erreur du serveur (500) ne remplace pas la bonne page du cache ;
   6. les textes de data/ (2026-12-02) : neufs des la premiere visite apres une
      publication, malgre dix minutes de cache HTTP, et lisibles hors ligne. */
const fs = require("fs"), path = require("path"), http = require("http");
const { ouvrir } = require("./outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "..", "site");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const dodo = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon" };
const SW = fs.readFileSync(path.join(SITE, "sw.js"), "utf8");
let version = "A", etat = "normal";   // normal | coupe | muet | erreur

const srv = http.createServer((q, s) => {
  if (etat === "coupe") { s.destroy(); return; }
  if (etat === "muet" && q.headers.accept && q.headers.accept.includes("text/html")) return;   // ne repond jamais
  if (etat === "erreur" && q.headers.accept && q.headers.accept.includes("text/html")) { s.writeHead(500, { "content-type": "text/plain" }); s.end("erreur"); return; }
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(SITE, p);
  if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  let b = fs.readFileSync(f);
  /* Les chapitres disent leur publication, avec le cache HTTP du vrai site. */
  if (p === "/data/chemin-fr.json") {
    s.writeHead(200, { "content-type": "application/json", "cache-control": "public, max-age=600", etag: '"' + version + '"' });
    s.end(JSON.stringify({ publication: version })); return;
  }
  /* Une publication = un nom de cache neuf et une page qui dit laquelle elle est. */
  if (p === "/sw.js") b = Buffer.from(SW.replace(/const CACHE="([^"]+)"/, (m, x) => `const CACHE="${x}-${version}"`));
  if (p.endsWith("index.html")) b = Buffer.from(b.toString().replace("</head>", `<meta name="publication" content="${version}"><script>navigator.serviceWorker&&navigator.serviceWorker.register("/sw.js")</script></head>`));
  s.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream", "cache-control": "no-cache" });
  s.end(b);
}).listen(0);

(async () => {
  T("sw.js : les pages en reseau d'abord, repli sur le cache apres 3 s", /if\(page\)\{/.test(SW) && /setTimeout\(\(\)=>\{depuisCache\(\)\.then\(rendre\);\},3000\)/.test(SW));
  const port = srv.address().port, U = "http://localhost:" + port + "/fr/", ACC = "http://localhost:" + port + "/";
  const c = await ouvrir({ largeur: 360, hauteur: 740, sombre: false, echelle: 1 });
  const pub = async () => c.js(`(document.querySelector('meta[name=publication]')||{}).content||"aucune"`);
  try {
    console.log("--- 1. Publication A ---");
    await c.aller(ACC); await c.js("navigator.serviceWorker.ready.then(()=>1)"); await dodo(1500);
    await c.aller(U); await dodo(600); await c.aller(ACC); await dodo(600); await c.aller(U); await dodo(600);
    const chap = () => c.js(`fetch("/data/chemin-fr.json").then(r=>r.json()).then(x=>x.publication).catch(()=>"echec")`);
    T("A : les chapitres viennent de A", (await chap()) === "A", await chap());
    await dodo(600);
    T("A : page sous le service worker", (await pub()) === "A" && await c.js("!!navigator.serviceWorker.controller"), await pub());

    console.log("--- 2. Publication B ---");
    version = "B";
    await c.aller(U); await dodo(800);
    T("premiere visite apres la publication : on voit B (avant : encore A)", (await pub()) === "B", await pub());
    T("premiere visite apres la publication : les chapitres aussi viennent de B", (await chap()) === "B", await chap());
    await c.js("navigator.serviceWorker.ready.then(()=>1)"); await dodo(2000);
    await c.aller(U); await dodo(600); await c.aller(ACC); await dodo(600);

    console.log("--- 3. Hors ligne ---");
    etat = "coupe";
    await c.aller(U); await dodo(800);
    T("hors ligne : les chapitres se lisent encore (B)", (await chap()) === "B", await chap());
    T("hors ligne : la page s'ouvre depuis le cache (B)", (await pub()) === "B" && (await c.js("document.body.innerText.length")) > 500, await pub());
    await c.aller(ACC); await dodo(800);
    T("hors ligne : l'accueil « / » (application installee) s'ouvre", (await pub()) === "B" && (await c.js("document.body.innerText.length")) > 500, await pub());

    console.log("--- 4. Reseau qui ne repond pas ---");
    etat = "muet";
    const t0 = Date.now();
    await c.cdp("Page.navigate", { url: U });
    let vu = "";
    for (let i = 0; i < 80 && vu !== "B"; i++) { await dodo(100); try { vu = await pub(); } catch (e) {} }
    const duree = Date.now() - t0;
    T("la page du cache arrive vers 3 s (" + duree + " ms), pas d'attente sans fin", vu === "B" && duree >= 2500 && duree < 6000, vu + " en " + duree + " ms");

    console.log("--- 5. Erreur du serveur ---");
    etat = "erreur";
    await c.aller(U); await dodo(800);
    T("une erreur 500 ne remplace pas la bonne page du cache", (await pub()) === "B", await pub());
  } finally {
    await c.fermer(); srv.close();
  }
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
