/* Rechargement de la web app au retour apres plus de 30 minutes d'absence
   (2026-12-09, webapp.js). Page construite (site/), Chrome sans fenetre.
   Quatre cas : absence courte, absence longue, site non installe, hors ligne. */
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
  const port = srv.address().port;
  const c = await ouvrir({ largeur: 390, hauteur: 844 });
  /* installee : navigator.standalone ; absence : document.hidden force puis
     visibilitychange ; la marque window.__ici disparait si la page se recharge. */
  const cas = async (nom, installee, horsLigne, minutes) => {
    await c.aller("http://localhost:" + port + "/fr/"); await dodo(1500);
    return c.js(`(async()=>{
      window.__ici=1;
      Object.defineProperty(navigator,"standalone",{configurable:true,get:()=>${installee}});
      Object.defineProperty(navigator,"onLine",{configurable:true,get:()=>${!horsLigne}});
      let cache=true;Object.defineProperty(document,"hidden",{configurable:true,get:()=>cache});
      document.dispatchEvent(new Event("visibilitychange"));
      appCacheeDepuis-=${minutes}*60e3;
      cache=false;document.dispatchEvent(new Event("visibilitychange"));
      return 1})()`).then(async () => { await dodo(1500); return c.js("window.__ici===1?'meme page':'rechargee'"); }, () => "rechargee");
  };
  T("absence de 5 minutes, app installee : pas de rechargement", await cas("court", true, false, 5) === "meme page");
  T("absence de 29 minutes : pas de rechargement", await cas("29", true, false, 29) === "meme page");
  T("absence de 31 minutes, app installee : la page se recharge", await cas("long", true, false, 31) === "rechargee");
  T("absence de 2 heures, dans le navigateur (non installee) : pas de rechargement", await cas("nav", false, false, 120) === "meme page");
  T("absence de 2 heures, hors ligne : pas de rechargement", await cas("off", true, true, 120) === "meme page");
  await c.fermer(); srv.close();
  console.log(ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})();
