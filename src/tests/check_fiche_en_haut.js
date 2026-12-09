/* La fiche d'un joueur s'ouvre en haut (2026-12-09, retour d'Alexandre :
   « on arrive au milieu »). Chrome sans fenetre, 390 x 520 (fiche plus haute que l ecran), fiche bien
   remplie (lue par un faux cppLire) : la fenetre n'a pas defile et l'en-tete
   est visible ; le bouton Fermer a bien le focus. */
const path = require("path"), http = require("http"), fs = require("fs");
const { ouvrir } = require("./outils/chrome_sans_fenetre.js");
const dodo = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, ko = 0;
const T = (nom, v, d) => { if (v) { ok++; console.log("  OK   " + nom); } else { ko++; console.log("  FAIL " + nom + (d !== undefined ? " -> " + d : "")); } };
const RACINE = path.join(__dirname, "..", "site");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname); let f = path.join(RACINE, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(ok => srv.listen(0, ok));
  const c = await ouvrir({ largeur: 390, hauteur: 520 });
  await c.aller("http://localhost:" + srv.address().port + "/fr/"); await dodo(1500);
  const fiche = JSON.stringify({ p: "Joueur", depuis: "2026-11", s: 40, n: 1500, r: 232, j: 27, b: 142, k: 12, d: 11, u: 0,
    rangs: { s: 1, n: 1, r: 1, j: 1, b: 1, k: 1, d: 1 }, dir: { v: 11, n: 1, d: 2 }, eo: { r: 681, n: 5 }, bl: [] });
  const r = JSON.parse(await c.js(`(async()=>{
    await lotCharger("compte");
    cppLire=async()=>(${fiche});
    if(typeof bxCharger==="function")await bxCharger();
    await cppOuvrir("Joueur");await new Promise(r=>setTimeout(r,800));
    const f=document.getElementById("cpProfil"),w=document.getElementById("cpProfilContenu");
    const h=w.querySelector(".cpp-tete").getBoundingClientRect();
    return JSON.stringify({f:f.scrollTop,w:w.scrollTop,deborde:Math.max(f.scrollHeight-f.clientHeight,w.scrollHeight-w.clientHeight),tete:Math.round(h.top),
      focus:document.activeElement&&document.activeElement.hasAttribute("data-cpp-fermer")});})()`));
  T("la fiche est plus haute que l'ecran (le cas d'Alexandre)", r.deborde > 0, r.deborde);
  T("la fiche s'ouvre en haut (aucun defilement)", r.f === 0 && r.w === 0, JSON.stringify(r));
  T("l'en-tete de la fiche est visible", r.tete >= 0 && r.tete < 520, r.tete);
  T("le bouton Fermer a le focus (clavier)", r.focus === true);
  await c.fermer(); srv.close();
  console.log(ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})();
