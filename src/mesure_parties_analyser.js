#!/usr/bin/env node
/* Analyser en trois cartes, « Tes parties » et le raccourci de Jouer
   (2026-11-29, chantier 28) : mesure dans un vrai Chrome, a 360 px, dans les 10 langues.
   Rien ne deborde, aucune ligne ne commence par « : ; ! ? », les boutons ont
   44 px de haut. Captures de Jouer et d'Analyser (menu, Tes parties, Charger, editeur), avec et sans parties.

   Usage : node mesure_parties_analyser.js <dossier des captures> [port]
   Sert site/ lui-meme (construit au prealable : node build_site.js).
   Outil de mesure, pas un test : jsdom ne calcule pas les largeurs. */
const fs = require("fs"), path = require("path"), http = require("http");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "site");
const CAPT = path.resolve(process.argv[2] || "captures-parties");
const PORT = +(process.argv[3] || 8091);
const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm" };

const MESURE = `(function(racines){
  const defauts=[],large=document.documentElement.clientWidth;
  if(document.documentElement.scrollWidth>large)defauts.push("la page deborde ("+document.documentElement.scrollWidth+")");
  const debutDeLigne=el=>{const m=[];const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let n=w.nextNode();n;n=w.nextNode()){const s=n.textContent;for(let i=1;i<s.length;i++){if(!/[:;!?»]/.test(s[i])||!/\\s/.test(s[i-1]))continue;
      const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const a=r.getBoundingClientRect();r.setStart(n,Math.max(0,i-2));r.setEnd(n,Math.max(1,i-1));const b=r.getBoundingClientRect();
      if(a.width&&b.width&&a.top>b.top+4)m.push(s.slice(Math.max(0,i-12),i+1));}}return m;};
  for(const id of racines){const racine=document.getElementById(id);if(!racine||!racine.getClientRects().length){defauts.push(id+" : invisible");continue;}
    const cadre=racine.getBoundingClientRect();
    for(const el of [racine,...racine.querySelectorAll("*")]){
      if(!el.getClientRects().length||el.closest(".hide,[hidden]"))continue;
      /* Une ligne qui defile (filtres) : ses puces peuvent etre hors de l'ecran, c'est voulu. */
      if(el.parentElement&&el.parentElement.closest(".defile"))continue;
      const r=el.getBoundingClientRect();if(!r.width)continue;
      if(r.right>large+0.5||r.left<-0.5)defauts.push(id+" : sort de l'ecran : "+el.tagName+" "+(el.textContent||"").trim().slice(0,30));
      if(r.right>cadre.right+0.5)defauts.push(id+" : sort de son bloc : "+el.tagName+" "+(el.textContent||"").trim().slice(0,30));
      if(el.scrollWidth>el.clientWidth+1&&el.children.length===0&&getComputedStyle(el).textOverflow!=="ellipsis")defauts.push(id+" : texte coupe : "+(el.textContent||"").trim().slice(0,30));
      if(el.tagName==="BUTTON"&&!el.classList.contains("info-tip")&&!el.classList.contains("history-item")&&r.height<43.5)defauts.push(id+" : bouton de moins de 44 px : "+Math.round(r.height)+" "+(el.textContent||"").trim().slice(0,20));
    }
    for(const x of debutDeLigne(racine))defauts.push(id+" : ponctuation en debut de ligne : "+x);}
  return defauts;})`;
const PARTIES = n => `(function(){const J=Date.now(),L=[];
  for(let i=0;i<${n};i++)L.push(i%3===1?{t:J-i*864e5,k:"d",c:"b",r:"loss",tc:"5+3",adv:"Maximilien_du_74",m:"d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5",fen:null}
    :{t:J-i*864e5,k:"o",c:i%2?"b":"w",r:i%2?"draw":"win",tc:i%2?"10+0":"",lvl:(i%5),elo:900,m:"e2e4 e7e5 g1f3 b8c6 f1c4 g8f6",fen:null});
  history=L;amiHistory=[];cp={pseudo:"Anna",cle:"anna",version:1,dev:"x",n:0,sync:0};renderHistory();return L.length;})()`;

function serveur() {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let u = decodeURIComponent(q.url.split("?")[0]); let x = path.join(SITE, u);
      if (!x.startsWith(SITE)) { r.writeHead(403); return r.end(); }
      if (fs.existsSync(x) && fs.statSync(x).isDirectory()) x = path.join(x, "index.html");
      if (!fs.existsSync(x)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { "Content-Type": TYPES[path.extname(x)] || "application/octet-stream" }); fs.createReadStream(x).pipe(r);
    }).listen(PORT, () => ok(s));
  });
}

(async () => {
  fs.mkdirSync(CAPT, { recursive: true });
  const srv = await serveur();
  const c = await ouvrir({ largeur: 360, hauteur: 780, echelle: 2 });
  const tous = [];
  try {
    for (const l of LANGUES) {
      const url = "http://localhost:" + PORT + (l === "en" ? "/" : "/" + l + "/");
      const etape = async (nom, js, racines, capture) => {
        await c.aller(url); await c.attendre(1200);
        await c.js("{" + js + "}"); await c.attendre(500);
        const d = await c.js(MESURE + "(" + JSON.stringify(racines) + ")");
        for (const x of d) tous.push(l + " " + nom + " : " + x);
        if (capture) { await c.js(capture); await c.attendre(250); await c.capture(path.join(CAPT, l + "-" + nom + ".png")); }
      };
      const vers = id => `(document.getElementById("${id}")||document.body).scrollIntoView({block:"start"});window.scrollBy(0,-110);1`;
      await etape("jouer-sans-partie", `history=[];amiHistory=[];renderHistory();setMode("jouer");1`, ["pane-jouer"], l === "fr" || l === "de" || l === "ru" ? "window.scrollTo(0,document.body.scrollHeight);1" : null);
      await etape("jouer-avec-parties", PARTIES(8) + `;setMode("jouer");1`, ["jouerDerniere"], vers("jouerDerniere"));
      await etape("analyser-menu", `setMode("analyser");1`, ["pane-analyser"], "window.scrollTo(0,0);1");
      await etape("parties-sans-partie", `history=[];amiHistory=[];renderHistory();setMode("parties");1`, ["pane-parties"], l === "fr" || l === "de" || l === "ru" ? "window.scrollTo(0,0);1" : null);
      await etape("parties-avec-parties", PARTIES(8) + `;setMode("parties");1`, ["pane-parties"], "window.scrollTo(0,0);1");
      await etape("parties-partie-en-cours", PARTIES(8) + `;colorMode="w";myColor=W;tcCat="none";skipReady=true;setMode("play",{fresh:true});playUser(game.moves().find(m=>game.uci(m)==="e2e4"));setMode("parties");1`, ["pane-parties"], l === "fr" || l === "de" || l === "ru" ? "window.scrollTo(0,0);1" : null);
      await etape("charger", `setMode("charger");1`, ["pane-charger"], l === "fr" || l === "de" || l === "ru" ? "window.scrollTo(0,0);1" : null);
      await etape("editeur", `setMode("edit");1`, ["editIntro"], l === "fr" || l === "de" || l === "ru" ? "window.scrollTo(0,0);1" : null);
      await etape("revue-depuis-analyser", PARTIES(8) + `;setMode("parties");document.querySelectorAll("#historyList .history-item")[1].click();1`, ["statusPanel"], l === "fr" || l === "de" || l === "ru" ? vers("statusPanel") : null);
      console.log(l + " fait");
    }
  } finally { await c.fermer(); srv.close(); }
  console.log(tous.length ? "DEFAUTS :\n" + tous.join("\n") : "0 defaut");
})().catch(e => { console.error(e); process.exit(1); });
