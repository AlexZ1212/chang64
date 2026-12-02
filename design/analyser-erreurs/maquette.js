/* Maquette « revoir les erreurs » dans Analyser (2026-12-02). Rien n'est code
   dans le site : le DOM est pose dans une page deja construite, avec les
   classes existantes seulement (.jouer-carte, .tn-carte, .erreurs-carte, .tc-cats).
   node maquette.js <site construit> <dossier des captures> */
const http = require("http"), fs = require("fs"), path = require("path");
const { ouvrir } = require("../../src/tests/outils/chrome_sans_fenetre.js");
const M = require("../../src/badges-medailles.json");
const R = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]);
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]); let x = path.join(R, u);
  if (u.startsWith("/api/")) { r.writeHead(404); return r.end("{}"); }
  if (fs.existsSync(x) && fs.statSync(x).isDirectory()) x = path.join(x, "index.html");
  if (!fs.existsSync(x)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": T[path.extname(x)] || "application/octet-stream" }); fs.createReadStream(x).pipe(r);
});
/* Le dessin de la medaille « Erreurs a revoir », en aplat : pas deux fois le picto de « Tes parties ». */
const ERR = M.err_1 ? M.err_1[1].replace(/<g data-cale="1" transform="[^"]*">/, "<g>") : "";
const OUTILS = `
PICTOS.mqErr=${JSON.stringify(ERR ? '<g transform="scale(.96)">' + ERR + "</g>" : "")}||PICTOS.erreurs;
PICTOS.mqEx='<g transform="scale(1.08)">'+PICTOS.exercices+'</g>';PICTOS.mqSp='<g transform="scale(1.25)">'+PICTOS.sprint+'</g>';
window.carte=(picto,titre,desc,go,cls)=>'<button type="button" class="jouer-carte '+(cls||'')+'"><span>'+pictoHtml(picto,'grand')+'</span><span class="jouer-texte"><b>'+titre+'</b><span class="jouer-desc">'+desc+'</span><span class="jouer-go">'+go+'</span></span></button>';
window.trois=(pre,suf)=>carte('ana_parties',pre+'parties','Les moments où tu as perdu du terrain, gardés par le coach. Rejoue-les et trouve mieux.','Revoir les 4 \u2192')+
 carte('mqEx',pre+'exercices','Les exercices ratés reviennent, de plus en plus espacés, jusqu\u2019à ce que tu les saches.','Revoir les 7 \u2192')+
 carte('mqSp',pre+(pre==='Erreurs\u00a0: '?'Chang Sprint':'Chang Sprint'),'Les exercices ratés au Sprint, à refaire sans la pendule.','Revoir les 3 \u2192');
window.poser=h=>document.querySelector('#pane-analyser .jouer-cartes').insertAdjacentHTML('beforeend',h);
window.retour=()=>{const p=document.getElementById('pane-analyser');p.insertAdjacentHTML('afterbegin','<button type="button" class="retour-ecran" id="mqRetour">\u2039 Analyser</button>');};
for(const id of ["bravo","bilan"])if(document.getElementById(id))document.getElementById(id).hidden=true;
checkBadges=()=>{};0`;
const MENU = `document.querySelector('#pane-analyser .jouer-cartes')`;
const VARIANTES = {
  "0-aujourdhui": ``,
  /* A : une 4e carte, large (forme de la carte des tournois dans Jouer), puis un ecran de trois cartes. */
  "A1-menu": `poser(carte('mqErr','Tes erreurs','Revois ce que tu as raté dans tes parties, tes exercices et au Chang Sprint.','Revoir mes erreurs \u2192','tn-carte'))`,
  "A2-ecran": `${MENU}.innerHTML=trois('Dans tes ').replace('Dans tes Chang Sprint','Au Chang Sprint')`,
  /* B : trois cartes de plus dans le menu. */
  "B-menu": `poser(trois('Erreurs\u00a0: '))`,
  /* C : une 4e carte, puis le bloc actuel d'« Erreurs a revoir » avec les puces de Tes parties. */
  "C2-ecran": `ensureProgFields();prog.mistakeQueue=[];for(let i=0;i<14;i++)prog.mistakeQueue.push({id:'p'+i,theme:i<6?'Knight fork':['Pin','Skewer','Deflection','Double attack'][i%4],ts:Date.now(),box:1,due:0});
   for(let i=0;i<5;i++)prog.mistakeQueue.push({id:'q'+i,theme:'Pin',ts:Date.now(),box:2,due:Date.now()+9e8});
   prog.bx=prog.bx||{};prog.bx.c=prog.bx.c||{};prog.bx.c.errSues=6;prog.badges=(prog.badges||[]).concat('err_1');renderMistakeQueue();
   document.getElementById('pane-analyser').innerHTML='<div class="panel" id="mqC"><div class="eyebrow">Tes erreurs</div><div class="defile" id="mqD"><div class="tc-cats history-filtres" id="historyFiltres2">'+['Toutes','Parties','Exercices','Chang Sprint'].map((x,i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+x+'</button>').join('')+'</div></div></div>';
   document.getElementById('mqC').appendChild(document.getElementById('mistakeGrid'));if(typeof defileBrancher==='function')defileBrancher(document.getElementById('historyFiltres2'))`
};
(async () => {
  await new Promise(k => srv.listen(8097, k)); fs.mkdirSync(OUT, { recursive: true });
  for (const [l, h] of [[360, 1280], [768, 1024], [1280, 900]]) {
    const c = await ouvrir({ largeur: l, hauteur: h, echelle: l === 360 ? 2 : 1 });
    for (const v in VARIANTES) {
      await c.aller("http://127.0.0.1:8097/fr/"); await c.attendre(900);
      await c.js("{" + OUTILS + "}"); await c.js("setMode('analyser');0"); await c.attendre(300);
      const e = await c.js(`(()=>{try{${VARIANTES[v]};${/2-ecran/.test(v) ? "retour();" : ""}window.scrollTo(0,0);return ''}catch(x){return String(x)}})()`);
      await c.attendre(900);
      const m = await c.js(`[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight,innerHeight,[...document.querySelectorAll('#pane-analyser *')].filter(e=>e.offsetParent&&!e.closest('.defile')&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.className).join()].join(' ')`);
      console.log(l, v, e, m);
      await c.capture(path.join(OUT, v + "-" + l + ".png"));
    }
    await c.fermer();
  }
  srv.close();
})().catch(e => { console.error(e); process.exit(1); });
