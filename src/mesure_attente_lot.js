#!/usr/bin/env node
/* Combien de temps attend-on un lot charge a la demande ? (2026-11-29, etape
   1C : question d'Alexandre avant de decouper l'onglet Apprendre)

   Usage : node mesure_attente_lot.js [essais]

   Page francaise, premiere visite (profil vide), reseau ralenti comme la
   mesure mobile de PageSpeed (150 ms, 1,6 Mbit/s, processeur ralenti 4 fois),
   reponses en brotli comme chez Cloudflare. Une fois la page chargee et au
   repos (4 s), on chronometre lotCharger(nom), de la demande a l'execution
   du lot, pour chaque lot existant : « coach » (8,7 Ko, le poids qu'aurait
   Apprendre) et « compte » (14,7 Ko). Medianes des essais, profil neuf a
   chaque essai. C'est l'attente qu'aurait le premier appui sur un onglet
   dont le programme viendrait a la demande, sans prechargement. */
const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "site");
const ESSAIS = +(process.argv[2] || 5);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon" };
const dodo = ms => new Promise(r => setTimeout(r, ms));
const PORT = 8196, brs = new Map();
const mediane = l => { const s = l.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

(async () => {
  const s = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
    let f = path.join(SITE, p);
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end("404"); }
    const type = TYPES[path.extname(f)] || "application/octet-stream";
    const h = { "Content-Type": type, "Cache-Control": p.startsWith("/prog/") ? "public, max-age=31536000, immutable" : "no-store" };
    if (/br/.test(q.headers["accept-encoding"] || "") && /text|javascript|json|svg/.test(type)) {
      if (!brs.has(f)) brs.set(f, zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }));
      h["Content-Encoding"] = "br"; r.writeHead(200, h); return r.end(brs.get(f));
    }
    r.writeHead(200, h); fs.createReadStream(f).pipe(r);
  }).listen(PORT);
  const lots = fs.readdirSync(path.join(SITE, "prog")).filter(f => f.startsWith("lot-")).map(f => f.split(".")[0].slice(4));
  const res = {};
  for (let i = 0; i < ESSAIS; i++) {
    for (const nom of lots) {
      const c = await ouvrir({ largeur: 360, hauteur: 740, sombre: false });
      try {
        await c.cdp("Network.enable", {});
        await c.cdp("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
        await c.cdp("Emulation.setCPUThrottlingRate", { rate: 4 });
        await c.aller("http://localhost:" + PORT + "/fr/");
        await dodo(4000);
        const deja = await c.js("lotPret(" + JSON.stringify(nom) + ")");
        const ms = await c.js("(async()=>{const t=performance.now();const ok=await lotCharger(" + JSON.stringify(nom) + ");return ok?Math.round(performance.now()-t):-1})()");
        if (!deja && ms >= 0) (res[nom] = res[nom] || []).push(ms);
        console.log("essai " + (i + 1) + " " + nom + " : " + (deja ? "deja la" : ms + " ms"));
      } catch (x) { console.log("plantage " + nom + " : " + (x && x.message)); }
      await c.fermer();
    }
  }
  s.close();
  for (const nom of Object.keys(res)) console.log("Lot « " + nom + " » (" + (fs.statSync(path.join(SITE, "prog", fs.readdirSync(path.join(SITE, "prog")).find(f => f.startsWith("lot-" + nom + ".")))).size / 1024).toFixed(0) + " Ko avant compression) : mediane " + mediane(res[nom]) + " ms, de " + Math.min(...res[nom]) + " a " + Math.max(...res[nom]) + " ms (" + res[nom].length + " essais)");
  process.exit(0);
})().catch(e => { console.log("plantage " + (e && e.stack || e)); process.exit(1); });
