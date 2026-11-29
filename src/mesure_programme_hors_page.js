#!/usr/bin/env node
/* Le programme hors de la page (2026-11-28) : comparaison dans un vrai Chrome
   entre la page d'avant (programme dans la page) et celle d'apres (programme
   sous /prog/). Rien ne doit changer pour le joueur, sauf la vitesse.

   Usage :
     node mesure_programme_hors_page.js <dossier des pages d'avant> [captures]
   Le dossier d'avant contient les dix index.html d'une construction faite
   avant le changement (index.html, fr/index.html...). Tout le reste (data/,
   polices, images...) est servi depuis site/, identique des deux cotes.

   Trois parties :
   1. Comparaison. Pour chaque langue, la meme suite d'actions des deux cotes
      (accueil, les cinq onglets, le menu, une partie, un exercice), avec le
      meme hasard (Math.random graine fixe) et les animations coupees. A
      chaque pas : erreurs JavaScript, titre, langue, ecran, texte visible,
      capture a 360 px, police telle quelle puis elargie (letter-spacing
      .05em, comme mesure_correctifs_2711.js). Les captures doivent etre
      identiques au pixel pres.
   2. Premier affichage. Page francaise, premier passage (profil vide),
      reseau ralenti comme la mesure mobile de PageSpeed (150 ms, 1,6 Mbit/s,
      processeur ralenti 4 fois), reponses compressees en brotli comme chez
      Cloudflare. Premier rendu, plus grand rendu (et son element), fin du
      chargement du programme.
   3. Rien d'autre : le service worker et le passage d'une version a l'autre
      ont leur outil, mesure_programme_versions.js. */
const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib"), crypto = require("crypto");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "site");
const AVANT = path.resolve(process.argv[2] || "");
const CAPTURES = process.argv[3] ? path.resolve(process.argv[3]) : null;
if (!process.argv[2] || !fs.existsSync(path.join(AVANT, "index.html"))) { console.error("Usage : node mesure_programme_hors_page.js <dossier des pages d'avant> [captures]"); process.exit(2); }
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".wasm": "application/wasm" };
const dodo = ms => new Promise(r => setTimeout(r, ms));

const csp = cote => {
  const f = cote === "avant" ? path.join(AVANT, "_headers") : path.join(SITE, "_headers");
  if (!fs.existsSync(f)) throw new Error("_headers introuvable : " + f);
  return fs.readFileSync(f, "utf8").match(/Content-Security-Policy: ([^\n]+)/)[1];
};
/* Serveur statique : site/, avec pour « avant » les pages d'avant et
   /lecons.js, /pourquoi.js (meme contenu que sous /prog/). Brotli a la
   demande, garde en memoire. */
function serveur(cote, port) {
  const brs = new Map();
  const prog = nom => path.join(SITE, "prog", fs.readdirSync(path.join(SITE, "prog")).find(f => f.startsWith(nom + ".")));
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const u = new URL(q.url, "http://x");
      let p = decodeURIComponent(u.pathname);
      let f = null;
      if (cote === "avant" && (p.endsWith("/") || p.endsWith("/index.html"))) {
        const rel = p.replace(/index\.html$/, "").replace(/^\//, "");
        if (fs.existsSync(path.join(AVANT, rel, "index.html"))) f = path.join(AVANT, rel, "index.html");
      }
      if (cote === "avant" && (p === "/lecons.js" || p === "/pourquoi.js")) f = prog(p.slice(1, -3));
      /* Etape 1C (2026-11-29) : le releve d'avant peut porter son propre
         dossier prog/ (programme deja hors de la page, mais d'une autre
         version) ; ses fichiers sont servis depuis lui. */
      if (cote === "avant" && p.startsWith("/prog/") && fs.existsSync(path.join(AVANT, p))) f = path.join(AVANT, p);
      if (!f) {
        f = path.join(SITE, p);
        if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
        else if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
      }
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end("404"); }
      const type = TYPES[path.extname(f)] || "application/octet-stream";
      /* Memes durees de cache que _headers : un an pour /prog/ (le nom porte
         l'empreinte), la page a revalider a chaque visite. */
      const entetes = { "Content-Type": type, "Cache-Control": p.startsWith("/prog/") ? "public, max-age=31536000, immutable" : type.startsWith("text/html") ? "public, max-age=0, must-revalidate" : "no-store" };
      /* La vraie politique de securite (CSP) de chaque cote, lue dans son
         _headers : les scripts en ligne doivent passer par leur empreinte,
         les fichiers du programme par 'self'. */
      if (type.startsWith("text/html")) entetes["Content-Security-Policy"] = csp(cote);
      if (/br/.test(q.headers["accept-encoding"] || "") && /text|javascript|json|svg/.test(type)) {
        if (!brs.has(f)) brs.set(f, zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }));
        entetes["Content-Encoding"] = "br";
        r.writeHead(200, entetes); return r.end(brs.get(f));
      }
      r.writeHead(200, entetes); fs.createReadStream(f).pipe(r);
    }).listen(port, () => ok(s));
  });
}

/* Avant tout script de la page : hasard a graine fixe, animations coupees,
   et releve des erreurs et du plus grand rendu. */
const PREPARER = `(function(){
  let a=42;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  try{if(!localStorage.getItem("chang64:prefs"))localStorage.setItem("chang64:prefs",JSON.stringify({anim:false}));}catch(e){}
  window.__erreurs=[];
  /* La balise d'audience (static.cloudflareinsights.com) est detournee vers
     127.0.0.1 par chrome_sans_fenetre.js : son echec n'est pas une erreur. */
  addEventListener("error",e=>{const m=String(e.message||(e.target&&e.target.src)||e);if(!/cloudflareinsights/.test(m))window.__erreurs.push(m)},true);
  addEventListener("unhandledrejection",e=>{window.__erreurs.push("promesse : "+String(e.reason&&e.reason.message||e.reason))});
  addEventListener("securitypolicyviolation",e=>{if(!/cloudflareinsights/.test(e.blockedURI))window.__erreurs.push("CSP : "+e.violatedDirective+" "+e.blockedURI)});
  window.__lcp=null;
  try{new PerformanceObserver(l=>{for(const x of l.getEntries()){const el=x.element;window.__lcp={t:Math.round(x.startTime),el:el?(el.tagName.toLowerCase()+(el.id?"#"+el.id:"")+(el.className&&typeof el.className==="string"?"."+el.className.trim().split(/\\s+/).join("."):"")+(el.parentElement&&el.parentElement.closest("[id]")?" dans #"+el.parentElement.closest("[id]").id:"")+" « "+(el.textContent||"").trim().slice(0,40)+" »"):"?",taille:x.size};}}).observe({type:"largest-contentful-paint",buffered:true});}catch(e){}
})();`;
const ETAT = `(function(){
  const vis=e=>e&&!e.hidden&&getComputedStyle(e).display!=="none";
  const actif=[...document.querySelectorAll("#tabsNav button")].filter(b=>b.getAttribute("aria-current")==="page"||b.classList.contains("active")).map(b=>b.id);
  const texte=document.body.innerText;
  return JSON.stringify({titre:document.title,lang:document.documentElement.lang,mode:typeof mode!=="undefined"?mode:null,onglets:actif,
    erreurs:window.__erreurs,texte:texte.length,empreinte:texte});
})()`;
const ELARGIR = `(function(){let s=document.getElementById("__elargi");if(!s){s=document.createElement("style");s.id="__elargi";document.head.appendChild(s);}s.textContent="*{letter-spacing:.05em!important}";return 1})()`;
const RETRECIR = `(function(){const s=document.getElementById("__elargi");if(s)s.remove();return 1})()`;
const clic = sel => `(function(){const e=document.querySelector(${JSON.stringify(sel)});if(!e)return "absent";e.click();return "ok"})()`;

/* La suite d'actions, identique des deux cotes. */
const ACTIONS = [
  ["accueil", null],
  ["onglet Jouer", clic("#tab-jouer")],
  ["onglet Apprendre", clic("#tab-apprendre")],
  ["onglet Resoudre", clic("#tab-puzzles")],
  ["onglet Analyser", clic("#tab-edit")],
  ["onglet Explorer", clic("#tab-explore")],
  ["menu ouvert", clic("#btnMenu")],
  ["menu ferme", `(function(){document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));return "ok"})()`],
  ["une partie contre l'ordinateur", `(function(){setMode("play");newGame();return "ok"})()`],
  ["un coup joue", `(function(){const m=game.moves().find(x=>game.uci(x)==="e2e4");if(!m)return "e2e4 introuvable";playUser(m);return "ok"})()`],
  ["un exercice", `(function(){setMode("puzzles");const c=document.getElementById("cardSolvePuzzles");if(c)c.click();return c?"ok":"absent"})()`],
  ["retour a l'accueil", `(function(){setMode("home");return "ok"})()`]
];

async function suite(cote, port, lang, capt) {
  const c = await ouvrir({ largeur: 360, hauteur: 740, sombre: false });
  const rep = [];
  try {
    await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: PREPARER });
    await c.aller("http://localhost:" + port + (lang === "en" ? "/" : "/" + lang + "/"));
    await dodo(2500);
    for (const [nom, js] of ACTIONS) {
      const res = js ? await c.js(js).catch(e => "erreur : " + e.message) : "ok";
      await dodo(1200);
      const e = JSON.parse(await c.js(ETAT));
      const img = [];
      for (const elargi of [false, true]) {
        if (elargi) await c.js(ELARGIR);
        await dodo(150);
        const f = path.join(capt, cote + "-" + lang + "-" + rep.length + (elargi ? "-elargi" : "") + ".png");
        await c.capture(f);
        img.push(f);
        if (elargi) await c.js(RETRECIR);
      }
      rep.push({ nom, res, etat: e, img });
    }
  } finally { await c.fermer(); }
  return rep;
}

async function pixels(f) {
  const sharp = require("sharp");
  const { data, info } = await sharp(f).raw().toBuffer({ resolveWithObject: true });
  return { data, info };
}
async function differents(a, b) {
  const A = await pixels(a), B = await pixels(b);
  if (A.info.width !== B.info.width || A.info.height !== B.info.height) return Infinity;
  let n = 0;
  for (let i = 0; i < A.data.length; i += A.info.channels) if (A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2]) n++;
  return n;
}

async function premierAffichage(cote, port) {
  const c = await ouvrir({ largeur: 412, hauteur: 823, sombre: false, echelle: 1.75 });
  try {
    await c.cdp("Network.enable");
    await c.cdp("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await c.cdp("Emulation.setCPUThrottlingRate", { rate: 4 });
    await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: PREPARER });
    /* Premiere visite (profil vide), puis deuxieme visite, cache du
       navigateur garde : un habitue, ou un changement de langue. */
    const visites = [];
    for (const url of ["/fr/", "/fr/"]) {
      await c.aller("http://localhost:" + port + url);
      await dodo(4000);
      visites.push(JSON.parse(await c.js(`JSON.stringify((function(){const n=performance.getEntriesByType("navigation")[0],p={};for(const x of performance.getEntriesByType("paint"))p[x.name]=Math.round(x.startTime);
        const res=performance.getEntriesByType("resource");
        const prog=res.filter(x=>/\\/prog\\/|lecons|pourquoi/.test(x.name)).map(x=>({f:x.name.replace(/^.*\\//,""),fin:Math.round(x.responseEnd),octets:x.transferSize}));
        return {fcp:p["first-contentful-paint"],lcp:window.__lcp,dcl:Math.round(n.domContentLoadedEventEnd),charge:Math.round(n.loadEventEnd),html:n.transferSize,
          transmis:n.transferSize+res.reduce((a,x)=>a+(x.transferSize||0),0),prog,erreurs:window.__erreurs};})())`)));
    }
    return visites;
  } finally { await c.fermer(); }
}

(async () => {
  const sA = await serveur("avant", 8191), sB = await serveur("apres", 8192);
  const capt = CAPTURES || fs.mkdtempSync(path.join(require("os").tmpdir(), "prog-hors-page-"));
  let ok = 0, ko = 0;
  const T = (n, cond, d) => { if (cond) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
  const seule = process.env.LANGUES ? process.env.LANGUES.split(",") : LANGUES;
  if (!process.env.SANS_COMPARAISON) for (const lang of seule) {
    console.log("--- " + lang + " ---");
    const A = await suite("avant", 8191, lang, capt), B = await suite("apres", 8192, lang, capt);
    for (let i = 0; i < A.length; i++) {
      const a = A[i], b = B[i];
      T(lang + " " + a.nom + " : aucune erreur JavaScript apres", b.etat.erreurs.length === 0, b.etat.erreurs.join(" | "));
      const pareil = ["titre", "lang", "mode"].every(k => a.etat[k] === b.etat[k]) && a.etat.onglets.join() === b.etat.onglets.join() && a.res === b.res;
      T(lang + " " + a.nom + " : meme ecran (titre, langue, mode, onglet, action « " + b.res + " »)", pareil,
        JSON.stringify({ avant: [a.etat.titre, a.etat.mode, a.etat.onglets, a.res], apres: [b.etat.titre, b.etat.mode, b.etat.onglets, b.res] }));
      T(lang + " " + a.nom + " : meme texte visible", a.etat.empreinte === b.etat.empreinte,
        (() => { const x = a.etat.empreinte, y = b.etat.empreinte; let k = 0; while (k < x.length && x[k] === y[k]) k++; return "ecart vers « " + x.slice(Math.max(0, k - 30), k + 40).replace(/\s+/g, " ") + " » / « " + y.slice(Math.max(0, k - 30), k + 40).replace(/\s+/g, " ") + " »"; })());
      for (let j = 0; j < 2; j++) {
        const n = await differents(a.img[j], b.img[j]);
        T(lang + " " + a.nom + (j ? " (police elargie)" : "") + " : capture identique", n === 0, n + " pixels differents (" + path.basename(b.img[j]) + ")");
      }
    }
  }
  console.log("--- Premier affichage, page francaise, 4G lente simulee ---");
  for (const [cote, port] of [["avant", 8191], ["apres", 8192]]) {
    const series = [];
    for (let i = 0; i < 5; i++) series.push(await premierAffichage(cote, port));
    for (const [v, nom] of [[0, "premiere visite"], [1, "deuxieme visite"]]) {
      const mesures = series.map(s => s[v]);
      const med = k => mesures.map(m => k(m)).sort((x, y) => x - y)[2];
      console.log("  " + cote + ", " + nom + " : premier rendu " + med(m => m.fcp) + " ms, plus grand rendu " + med(m => m.lcp && m.lcp.t) + " ms, programme pret (DOMContentLoaded) " + med(m => m.dcl) + " ms, chargement " + med(m => m.charge) + " ms, page " + Math.round(med(m => m.html) / 1024) + " Ko, total transmis " + Math.round(med(m => m.transmis) / 1024) + " Ko (medianes de 5)");
      console.log("        plus grand rendu : " + [...new Set(mesures.map(m => m.lcp && m.lcp.el))].join(" | "));
      console.log("        fichiers a part : " + mesures[2].prog.map(x => x.f + " fini a " + x.fin + " ms (" + Math.round(x.octets / 1024) + " Ko transmis)").join(", "));
      T(cote + ", " + nom + " : aucune erreur JavaScript", mesures.every(m => !m.erreurs.length), mesures.map(m => m.erreurs.join(" | ")).join(" / "));
    }
  }
  sA.close(); sB.close();
  console.log("\nCaptures : " + capt);
  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); process.exit(1); });
