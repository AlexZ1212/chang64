/* Maquette B (choix d'Alexandre, 2026-12-02) : trois cartes de plus dans Analyser, six dessins differents.
   node maquette-b.js <site construit> <module sharp> */
const http = require("http"), fs = require("fs"), path = require("path");
const { ouvrir } = require("../../src/tests/outils/chrome_sans_fenetre.js");
const M = require("../../src/badges-medailles.json"), sharp = require(process.argv[3]);
const R = path.resolve(process.argv[2]), D = __dirname;
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]); let x = path.join(R, u);
  if (u.startsWith("/api/")) { r.writeHead(404); return r.end("{}"); }
  if (fs.existsSync(x) && fs.statSync(x).isDirectory()) x = path.join(x, "index.html");
  if (!fs.existsSync(x)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": T[path.extname(x)] || "application/octet-stream" }); fs.createReadStream(x).pipe(r);
});
const nu = k => M[k][1].replace(/<g data-cale="1" transform="[^"]*">/, "<g>");
const SERIES = { 1: [nu("lec_analyse"), nu("solved_1"), nu("sprint_10")], 2: [nu("lec_sot"), nu("err_1"), nu("solved_10")] };
const TXT = [["Erreurs en partie", "Tes coups ratés, un par un. Retrouve le bon coup, comme dans un exercice.", "Revoir les 4 →"],
  ["Erreurs d’exercices", "Les exercices ratés reviennent, de plus en plus espacés, jusqu’à ce que tu les saches.", "Revoir les 7 →"],
  ["Erreurs au Sprint", "Les exercices ratés au Chang Sprint, à refaire sans la pendule.", "Revoir les 3 →"]];
const poser = s => `(()=>{checkBadges=()=>{};for(const id of ["bravo","bilan"])if(document.getElementById(id))document.getElementById(id).hidden=true;
  const g=${JSON.stringify(SERIES[s])},x=${JSON.stringify(TXT)},b=document.querySelector('#pane-analyser .jouer-cartes');
  const titre=(q,o)=>b.insertAdjacentHTML(q,'<div class="eyebrow" style="grid-column:1/-1;margin:'+(q==="beforeend"?"10px":"0")+' 0 0">'+o+'</div>');
  titre('afterbegin','Parties et positions');titre('beforeend','Tes erreurs à revoir');
  g.forEach((d,i)=>{b.insertAdjacentHTML('beforeend','<button type="button" class="jouer-carte mq"><span><span class="picto grand"><svg viewBox="-24 -24 48 48"><g>'+d+'</g></svg></span></span><span class="jouer-texte"><b>'+x[i][0]+'</b><span class="jouer-desc">'+x[i][1]+'</span><span class="jouer-go">'+x[i][2]+'</span></span></button>');});
  /* Le plus grand dessin qui tienne entier dans sa boite : 44 sur 48, centre. */
  b.querySelectorAll('.mq svg>g').forEach(e=>{const r=e.getBBox(),k=44/Math.max(r.width,r.height);e.setAttribute('transform','scale('+k+') translate('+(-r.x-r.width/2)+' '+(-r.y-r.height/2)+')');});
  return [...b.querySelectorAll('.mq svg')].map(s=>{const a=s.getBoundingClientRect(),c=s.firstChild.getBoundingClientRect();return [c.left-a.left,a.right-c.right,c.top-a.top,a.bottom-c.bottom].map(v=>v.toFixed(1)).join('/')}).join(' | ')+' deborde '+(document.documentElement.scrollWidth-innerWidth)})()`;
(async () => {
  await new Promise(k => srv.listen(8098, k));
  for (const [l, h] of [[360, 1370], [768, 960], [1280, 860]]) {
    const c = await ouvrir({ largeur: l, hauteur: h, echelle: 2 }), ims = [];
    for (const s of [1]) {
      await c.aller("http://127.0.0.1:8098/fr/"); await c.attendre(900);
      await c.js("setMode('analyser');0"); await c.attendre(400); console.log(l, s, await c.js(poser(s))); await c.attendre(900);
      const f = path.join(D, "B" + s + "-" + l + ".png"); await c.capture(f); ims.push(f);
    }
    await c.fermer();
    const w = l === 360 ? 520 : 900, g = 24, e = 44, bs = [];
    for (const f of ims) bs.push(await sharp(f).resize({ width: w }).png().toBuffer({ resolveWithObject: true }));
    const hh = bs[0].info.height, cote = l === 360, comp = [];
    bs.forEach((b, i) => { const x = g + (cote ? i * (w + g) : 0), y = g + (cote ? 0 : i * (hh + e + g));
      comp.push({ input: Buffer.from(`<svg width="${w}" height="${e}"><text x="0" y="30" font-family="Arial" font-weight="700" font-size="24" fill="#222">Version retenue (${l} px)</text></svg>`), left: x, top: y }, { input: b.data, left: x, top: y + e }); });
    await sharp({ create: { width: cote ? w + 2 * g : w + 2 * g, height: cote ? hh + e + 2 * g : hh + e + 2 * g, channels: 3, background: "#f2f2f2" } }).composite(comp).png().toFile(path.join(D, "B-retenue-" + l + ".png"));
  }
  srv.close();
})().catch(e => { console.error(e); process.exit(1); });
