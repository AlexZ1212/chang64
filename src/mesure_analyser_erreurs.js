/* Mesure des six cartes d'Analyser dans un vrai Chrome (2026-12-02) : 10 langues, 360, 768 et 1280 px.
   node mesure_analyser_erreurs.js <dossier des captures>      (site deja construit) */
const http = require("http"), fs = require("fs"), path = require("path");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const R = path.join(__dirname, "site"), OUT = path.resolve(process.argv[2] || "."); fs.mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]); let x = path.join(R, u);
  if (u.startsWith("/api/")) { r.writeHead(404); return r.end("{}"); }
  if (fs.existsSync(x) && fs.statSync(x).isDirectory()) x = path.join(x, "index.html");
  if (!fs.existsSync(x)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": T[path.extname(x)] || "application/octet-stream" }); fs.createReadStream(x).pipe(r);
});
let ok = 0, ko = 0;
const vu = (n, v, d) => { v ? ok++ : (ko++, console.log("FAIL " + n + " : " + JSON.stringify(d))); };
const MESURE = `(()=>{const p=document.getElementById("pane-analyser"),large=document.documentElement.clientWidth;
  return {deborde:document.documentElement.scrollWidth-large,
   coupe:[...p.querySelectorAll("*")].filter(e=>e.offsetParent&&!e.closest("svg")&&e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.className+" "+e.textContent.slice(0,30)),
   dehors:[...p.querySelectorAll(".jouer-carte *")].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>e.closest(".jouer-carte").getBoundingClientRect().right+.5).map(e=>e.textContent.slice(0,30)),
   dessins:[...p.querySelectorAll(".ana-err .picto svg")].map(s=>{const a=s.getBoundingClientRect(),c=s.firstElementChild.getBoundingClientRect();return Math.min(c.left-a.left,a.right-c.right,c.top-a.top,a.bottom-c.bottom)}),
   tailles:[...p.querySelectorAll(".picto")].map(s=>Math.round(s.getBoundingClientRect().width)),
   haut:[...p.querySelectorAll(".jouer-carte")].map(b=>Math.round(b.getBoundingClientRect().height)),
   titres:[...p.querySelectorAll(".ana-groupe")].map(h=>{const r=h.getBoundingClientRect();return [Math.round(r.height),getComputedStyle(h).fontSize,getComputedStyle(h).color,getComputedStyle(h).fontWeight].join(" ")}),
   ponct:[...p.querySelectorAll(".jouer-desc,.jouer-go")].map(e=>e.textContent).filter(s=>/ [:;!?]/.test(s))}})()`;
const FILE = f => `prog.mistakeQueue=${f};setMode("analyser");0`;
const PLEINE = `[1,2,3,4,5,6,7].map(i=>({id:"e"+i,theme:"Pin",ts:1,box:1,due:0})).concat([1,2,3].map(i=>({id:"s"+i,theme:"Pin",ts:1,box:1,due:0,sp:1})),[1,2,3,4].map(i=>({id:"pj"+i,theme:"Pin",ts:1,box:1,due:0,pj:{f:"x",s:"a1a2"}})))`;
(async () => {
  await new Promise(k => srv.listen(8074, k));
  for (const [l, h] of [[360, 1400], [768, 980], [1280, 860]]) {
    const c = await ouvrir({ largeur: l, hauteur: h, echelle: 1.5 });
    for (const lg of "en fr es pt de ru it tr pl id".split(" ")) {
      await c.aller("http://127.0.0.1:8074/" + (lg === "en" ? "" : lg + "/")); await c.attendre(700);
      await c.js("checkBadges=()=>{};ensureProgFields();0");
      for (const [nom, f] of [["vide", "[]"], ["pleine", PLEINE]]) {
        await c.js(FILE(f)); await c.js("window.scrollTo(0,0)"); await c.attendre(700);
        const m = await c.js(MESURE), ici = lg + " " + l + " " + nom;
        vu(ici + " deborde", m.deborde <= 0, m.deborde); vu(ici + " texte coupe", !m.coupe.length, m.coupe); vu(ici + " dehors", !m.dehors.length, m.dehors);
        vu(ici + " dessins entiers", m.dessins.length === 3 && m.dessins.every(x => x >= 0.5), m.dessins);
        vu(ici + " meme taille de cadre", new Set(m.tailles).size === 1 && m.tailles.length === 6, m.tailles);
        vu(ici + " deux titres d'une ligne", m.titres.length === 2 && m.titres.every(x => +x.split(" ")[0] < 24) && m.titres[0] === m.titres[1], m.titres);
        vu(ici + " ponctuation", !m.ponct.length, m.ponct);
        if (["fr", "de", "ru"].includes(lg)) await c.capture(path.join(OUT, lg + "-" + nom + "-" + l + ".png"));
      }
      if (lg === "fr") {
        /* Une vraie session, sur un vrai exercice. */
        await c.js(`(async()=>{const x=(await (await fetch("/data/level-1-0.json")).json()).slice(0,2);prog.mistakeQueue=x.map(p=>({id:p.id,theme:p.theme,code:"",ts:1,box:1,due:0}));setMode("analyser");document.getElementById("anaErrExercice").click()})();0`);
        await c.attendre(2000);
        const s = await c.js(`({m:mode,on:document.getElementById("tab-edit").getAttribute("aria-current"),res:document.getElementById("tab-puzzles").getAttribute("aria-current"),r:(document.getElementById("retourEcran")||{}).textContent,vis:!!document.getElementById("retourEcran").offsetParent,d:document.documentElement.scrollWidth-innerWidth})`);
        vu("fr " + l + " session", s.m === "puzzles" && s.on === "page" && !s.res && s.r.endsWith("Analyser") && s.vis && s.d <= 0, s);
        await c.js("window.scrollTo(0,0)"); await c.attendre(300);
        await c.capture(path.join(OUT, "fr-session-" + l + ".png"));
      }
    }
    await c.fermer();
  }
  srv.close(); console.log(ok + " OK, " + ko + " FAIL");
})().catch(e => { console.error(e); process.exit(1); });
