#!/usr/bin/env node
/* La page arrive deja traduite (etape 1A bis, 2026-11-29) : mesure du
   premier affichage dans un vrai Chrome, avant et apres.

   Usage :
     node mesure_page_traduite.js [dossier d'avant]
   Sans dossier, seul site/ (la construction du moment) est mesure. Le dossier
   d'avant contient les dix index.html d'une autre construction (index.html,
   fr/index.html...), son _headers et son prog/ ; le reste (data/, polices,
   images...) est servi depuis site/.
   Variables : LANGUES=fr,de (par defaut fr, de, ru, en), FOIS=5,
   DEBORDEMENT=1 (seulement le controle a 360 px, voir plus bas).

   Pour chaque langue, premiere visite (profil vide), reseau ralenti comme la
   mesure mobile de PageSpeed (150 ms, 1,6 Mbit/s, processeur ralenti 4 fois),
   reponses en brotli 11 comme chez Cloudflare. Releves :
   - premier rendu, plus grand rendu et son element ;
   - poids de la page et total transmis ;
   - « anglais remplace » : le premier moment ou un texte anglais deja dans la
     page est remplace par sa traduction (MutationObserver sur les textes).
     S'il tombe apres le premier rendu, la page a d'abord ete peinte en
     anglais pendant l'ecart. Plus aucun remplacement : la page est arrivee
     dans sa langue ;
   - programme pret (DOMContentLoaded). */
const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "site");
const AVANT = process.argv[2] ? path.resolve(process.argv[2]) : null;
if (AVANT && !fs.existsSync(path.join(AVANT, "index.html"))) { console.error("Usage : node mesure_page_traduite.js [dossier d'avant]"); process.exit(2); }
const LANGUES = process.env.LANGUES ? process.env.LANGUES.split(",") : ["fr", "de", "ru", "en"];
const FOIS = +process.env.FOIS || 5;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".wasm": "application/wasm" };
const dodo = ms => new Promise(r => setTimeout(r, ms));

function serveur(racine, port) {
  const brs = new Map();
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
      let f = null;
      if (racine) {
        if (p.endsWith("/")) { const g = path.join(racine, p, "index.html"); if (fs.existsSync(g)) f = g; }
        if (p.startsWith("/prog/") && fs.existsSync(path.join(racine, p))) f = path.join(racine, p);
      }
      if (!f) {
        f = path.join(SITE, p);
        if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
      }
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end("404"); }
      const type = TYPES[path.extname(f)] || "application/octet-stream";
      const entetes = { "Content-Type": type, "Cache-Control": p.startsWith("/prog/") ? "public, max-age=31536000, immutable" : type.startsWith("text/html") ? "public, max-age=0, must-revalidate" : "no-store" };
      if (type.startsWith("text/html")) entetes["Content-Security-Policy"] = fs.readFileSync(path.join(racine || SITE, "_headers"), "utf8").match(/Content-Security-Policy: ([^\n]+)/)[1];
      if (/br/.test(q.headers["accept-encoding"] || "") && /text|javascript|json|svg/.test(type)) {
        if (!brs.has(f)) brs.set(f, zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }));
        entetes["Content-Encoding"] = "br";
        r.writeHead(200, entetes); return r.end(brs.get(f));
      }
      r.writeHead(200, entetes); fs.createReadStream(f).pipe(r);
    }).listen(port, () => ok(s));
  });
}

const PREPARER = `(function(){
  window.__erreurs=[];
  addEventListener("error",e=>{const m=String(e.message||(e.target&&e.target.src)||e);if(!/cloudflareinsights/.test(m))window.__erreurs.push(m)},true);
  addEventListener("securitypolicyviolation",e=>{if(!/cloudflareinsights/.test(e.blockedURI))window.__erreurs.push("CSP : "+e.violatedDirective+" "+e.blockedURI)});
  window.__lcp=null;window.__trad=null;
  try{new PerformanceObserver(l=>{for(const x of l.getEntries()){const el=x.element;window.__lcp={t:Math.round(x.startTime),el:el?(el.tagName.toLowerCase()+(el.id?"#"+el.id:"")+(el.parentElement&&el.parentElement.closest("[id]")?" dans #"+el.parentElement.closest("[id]").id:"")):"?",texte:el?(el.textContent||"").trim().slice(0,50):""};}}).observe({type:"largest-contentful-paint",buffered:true});}catch(e){}
  /* Un texte anglais remplace par sa traduction : un noeud de texte du corps
     dont l'ancienne valeur avait trois lettres latines et qui change. */
  new MutationObserver(l=>{if(window.__trad)return;for(const m of l){if(m.type==="characterData"&&/[A-Za-z]{3}/.test(m.oldValue||"")&&m.target.nodeValue!==m.oldValue&&document.body&&document.body.contains(m.target)){window.__trad={t:Math.round(performance.now()),de:m.oldValue.trim().slice(0,40),vers:m.target.nodeValue.trim().slice(0,40)};return;}}})
    .observe(document,{subtree:true,characterData:true,characterDataOldValue:true});
})();`;

async function visite(port, lang) {
  const c = await ouvrir({ largeur: 412, hauteur: 823, sombre: false, echelle: 1.75 });
  try {
    await c.cdp("Network.enable");
    await c.cdp("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await c.cdp("Emulation.setCPUThrottlingRate", { rate: 4 });
    await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: PREPARER });
    await c.aller("http://localhost:" + port + (lang === "en" ? "/" : "/" + lang + "/"));
    await dodo(4000);
    return JSON.parse(await c.js(`JSON.stringify((function(){const n=performance.getEntriesByType("navigation")[0],p={};for(const x of performance.getEntriesByType("paint"))p[x.name]=Math.round(x.startTime);
      const res=performance.getEntriesByType("resource");
      return {fcp:p["first-contentful-paint"],lcp:window.__lcp,trad:window.__trad,dcl:Math.round(n.domContentLoadedEventEnd),html:n.transferSize,
        transmis:n.transferSize+res.reduce((a,x)=>a+(x.transferSize||0),0),erreurs:window.__erreurs,lang:document.documentElement.lang};})())`));
  } finally { await c.fermer(); }
}

/* Debordement a 360 px (DEBORDEMENT=1), dix langues : la page telle qu'elle
   est peinte avant l'arrivee du programme (fichiers /prog/ bloques : seuls
   les scripts en ligne tournent), puis la page complete, sur l'accueil et
   les cinq onglets. Un element visible qui depasse le bord droit, ou une page
   plus large que l'ecran, est un debordement. */
const DEBORDE = `(function(){
  const L=document.documentElement.clientWidth,out=[];
  for(const e of document.body.querySelectorAll("*")){
    const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;
    const s=getComputedStyle(e);if(s.visibility==="hidden"||s.position==="fixed")continue;
    let x=e.parentElement,coupe=false;
    for(;x&&x!==document.body;x=x.parentElement){const o=getComputedStyle(x);if(/(hidden|auto|scroll|clip)/.test(o.overflowX)){coupe=true;break;}}
    /* Un element range tout entier a gauche (lien d'evitement, cache expres) ne compte pas. */
    if(!coupe&&(r.right>L+0.5||(r.left<-0.5&&r.right>0)))out.push(e.tagName.toLowerCase()+(e.id?"#"+e.id:"")+(e.className&&typeof e.className==="string"?"."+e.className.trim().split(/\\s+/)[0]:"")+" ["+Math.round(r.left)+","+Math.round(r.right)+"]");
  }
  return JSON.stringify({large:document.documentElement.scrollWidth,ecran:L,out:out.slice(0,6),n:out.length,lang:document.documentElement.lang,
    para:((document.querySelector("#pane-home p")||{}).textContent||"").trim().slice(0,40)});
})()`;
async function debordements(port) {
  let ko = 0;
  for (const lang of ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"]) {
    for (const sansProg of [true, false]) {
      const c = await ouvrir({ largeur: 360, hauteur: 740, sombre: false });
      try {
        await c.cdp("Network.enable");
        if (sansProg) await c.cdp("Network.setBlockedURLs", { urls: ["*/prog/*"] });
        await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `try{sessionStorage.setItem("chang64:prog-recharge","x")}catch(e){};window.addEventListener("error",e=>{if(e.target&&e.target.tagName==="SCRIPT")e.stopImmediatePropagation()},true);` });
        await c.aller("http://localhost:" + port + (lang === "en" ? "/" : "/" + lang + "/"));
        await dodo(sansProg ? 800 : 2500);
        const etapes = sansProg ? [["accueil sans programme", null]] : [["accueil", null], ["Jouer", "#tab-jouer"], ["Apprendre", "#tab-apprendre"], ["Resoudre", "#tab-puzzles"], ["Analyser", "#tab-edit"], ["Explorer", "#tab-explore"]];
        for (const [nom, sel] of etapes) {
          if (sel) { await c.js(`(function(){const e=document.querySelector(${JSON.stringify(sel)});if(e)e.click();return 1})()`); await dodo(900); }
          const r = JSON.parse(await c.js(DEBORDE));
          const bon = r.large <= r.ecran && r.n === 0;
          if (!bon) ko++;
          console.log((bon ? "  OK   " : "  FAIL ") + lang + " " + nom + " : largeur " + r.large + "/" + r.ecran + (r.n ? ", " + r.n + " element(s) hors de l'ecran : " + r.out.join(", ") : "") + (sansProg ? " ; accueil : « " + r.para + " »" : ""));
        }
      } finally { await c.fermer(); }
    }
  }
  return ko;
}

(async () => {
  if (process.env.DEBORDEMENT) {
    const s = await serveur(null, 8293);
    const ko = await debordements(8293);
    s.close();
    console.log("\n=== debordements : " + (ko ? ko + " FAIL" : "aucun") + " ===");
    process.exit(ko ? 1 : 0);
  }
  const cotes = [];
  if (AVANT) cotes.push(["avant", await serveur(AVANT, 8291), 8291]);
  cotes.push([AVANT ? "apres" : "site", await serveur(null, 8292), 8292]);
  let ko = 0;
  for (const lang of LANGUES) for (const [nom, , port] of cotes) {
    const m = [];
    for (let i = 0; i < FOIS; i++) m.push(await visite(port, lang));
    const med = k => { const v = m.map(k).filter(x => x !== null && x !== undefined).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
    const trad = m.filter(x => x.trad);
    const anglais = m.map(x => x.trad ? Math.max(0, x.trad.t - x.fcp) : 0);
    console.log(lang + " " + nom + " : premier rendu " + med(x => x.fcp) + " ms, plus grand rendu " + med(x => x.lcp && x.lcp.t) + " ms, programme pret " + med(x => x.dcl) + " ms, page " + (med(x => x.html) / 1024).toFixed(1) + " Ko, transmis " + Math.round(med(x => x.transmis) / 1024) + " Ko (medianes de " + FOIS + ")");
    console.log("    anglais remplace : " + (trad.length ? trad.length + "/" + FOIS + " visites, a " + med(x => x.trad && x.trad.t) + " ms (« " + trad[0].trad.de + " » -> « " + trad[0].trad.vers + " ») ; anglais a l'ecran apres le premier rendu : " + anglais.sort((a, b) => a - b)[Math.floor(FOIS / 2)] + " ms (mediane), " + anglais.filter(x => x > 0).length + "/" + FOIS + " visites" : "jamais, la page arrive dans sa langue"));
    console.log("    plus grand rendu : " + [...new Set(m.map(x => x.lcp && (x.lcp.el + " « " + x.lcp.texte + " »")))].join(" | "));
    const err = m.flatMap(x => x.erreurs);
    if (err.length) { ko++; console.log("    ERREURS : " + err.join(" | ")); }
  }
  for (const [, s] of cotes) s.close();
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("plantage : " + (e && e.stack || e)); process.exit(1); });
