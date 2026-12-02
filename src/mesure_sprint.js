/* Mesure du Chang Sprint dans un vrai Chrome (2026-12-02, chantier 35) : les 10 langues a 360 (740 et 640 de haut), 768 et 1280 px, puis les themes.
   node mesure_sprint.js <dossier des captures>      (site deja construit) */
const http = require("http"), fs = require("fs"), path = require("path");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const R = path.join(__dirname, "site"), OUT = path.resolve(process.argv[2] || "."); fs.mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]); let x = path.join(R, u);
  if (u.startsWith("/api/")) { r.writeHead(404); return r.end("{}"); }
  if (fs.existsSync(x) && fs.statSync(x).isDirectory()) x = path.join(x, "index.html"); else if (!fs.existsSync(x) && fs.existsSync(x + ".html")) x += ".html";
  if (!fs.existsSync(x)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": T[path.extname(x)] || "application/octet-stream" }); fs.createReadStream(x).pipe(r);
});
let ok = 0, ko = 0;
const vu = (n, v, d) => { v ? ok++ : (ko++, console.log("FAIL " + n + " : " + JSON.stringify(d))); };
/* Dans la page : textes coupes, hors de l'ecran, sur deux lignes. */
const OUTILS = `
window.mq={
 deborde:()=>document.documentElement.scrollWidth-innerWidth,
 coupe:sel=>[...document.querySelectorAll(sel)].filter(e=>e.offsetParent&&(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=="inline")).map(e=>e.id+" "+e.textContent.trim()),
 lignes:sel=>[...document.querySelectorAll(sel)].filter(e=>e.offsetParent).map(e=>{const r=document.createRange();r.selectNodeContents(e);return [new Set([...r.getClientRects()].map(x=>Math.round(x.top/6))).size,e.textContent.trim()]}).filter(x=>x[0]>1).map(x=>x[1]),
 dans:(a,b)=>{const x=document.querySelector(a).getBoundingClientRect(),y=document.querySelector(b).getBoundingClientRect();return [x.left-y.left,y.right-x.right,x.top-y.top,y.bottom-x.bottom].map(Math.round)},
 haut:s=>Math.round(document.querySelector(s).getBoundingClientRect().top),
 bas:s=>Math.round(document.querySelector(s).getBoundingClientRect().bottom),
 ferme:()=>{for(const id of ["bravo","bilan"])if(document.getElementById(id))document.getElementById(id).hidden=true}
};checkBadges=()=>{};0`;
(async () => {
  await new Promise(k => srv.listen(8072, k));
  const langues = (process.env.LANGUES || "en fr es pt de ru it tr pl id").split(" ");
  for (const [n, l, h] of [["360", 360, 740], ["360x640", 360, 640], ["768", 768, 1024], ["1280", 1280, 860]]) {
    const c = await ouvrir({ largeur: l, hauteur: h, echelle: 1.5 });
    for (const lg of langues) {
      const ici = lg + " " + n + " ", cap = async f => { if (lg === "fr" || lg === "de" || lg === "ru" || lg === "id") await c.capture(path.join(OUT, f + "-" + lg + "-" + n + ".png")); };
      await c.aller("http://127.0.0.1:8072/" + (lg === "en" ? "" : lg + "/"));
      await c.js(OUTILS); await c.js("setMode('puzzles');prog.rushBest=14;0"); await c.attendre(500);
      await c.js("document.getElementById('cardSolveSprint').click();mq.ferme();0"); await c.attendre(800); await cap("2-depart");
      const PLACE = "(()=>{const b=document.querySelector('#board').getBoundingClientRect();return [b.left,b.top+scrollY,b.width].map(Math.round).join()})()", depart = await c.js(PLACE);
      const meme = async q => vu(ici + "echiquier immobile : " + q, await c.js(PLACE) === depart, [depart, await c.js(PLACE)]);
      vu(ici + "depart : pas de bande", await c.js("!document.getElementById('sprintCouleur').offsetParent"), 0);
      vu(ici + "depart : deborde", await c.js("mq.deborde()") <= 0, await c.js("mq.deborde()"));
      vu(ici + "depart : tuiles", !(await c.js("mq.coupe('.ready-tuiles em')")).length && !(await c.js("mq.lignes('.ready-tuiles em')")).length, await c.js("mq.lignes('.ready-tuiles em')"));
      vu(ici + "depart : dans l'echiquier", (await c.js("mq.dans('#readyBanner .result-card','#board')")).slice(h === 640 ? 2 : 0).every(x => x >= 0), await c.js("mq.dans('#readyBanner .result-card','#board')"));
      await c.js("document.getElementById('readyStart').click();0"); await c.attendre(1200);
      await c.js("rush.score=1;rushRender();0");
      const un = await c.js("document.getElementById('rushScoreMot').textContent");
      await c.js("rush.score=27;rush.history=Array.from({length:28},(_,i)=>({id:RUSH_POOL[i].id,correct:i!=20}));rush.strikes=1;rush.endsAt=Date.now()+97000;rushRender();0"); await c.attendre(300); await cap("3-partie");
      console.log(ici + "1 " + un + " | 27 " + await c.js("document.getElementById('rushScoreMot').textContent") + " | " + await c.js("document.getElementById('rushStrikes').getAttribute('aria-label')"));
      vu(ici + "partie : deborde", await c.js("mq.deborde()") <= 0, await c.js("mq.deborde()"));
      vu(ici + "bandeau : rien de coupe", !(await c.js("mq.coupe('#rushBar,#rushBar .rushitem')")).length, await c.js("mq.coupe('#rushBar,#rushBar .rushitem')"));
      vu(ici + "echiquier entier", await c.js("mq.bas('#board')") <= h, await c.js("mq.bas('#board')"));
      await meme("partie");
      for (const k of ["w", "b"]) {
        await c.js("for(let i=0;i<80&&(game.turn===W?'w':'b')!=='" + k + "';i++)rushNext();0"); await c.attendre(500); await cap("couleur-" + k);
        const b = await c.js("(()=>{const e=document.getElementById('sprintCouleur'),q=e.getBoundingClientRect(),p=document.querySelector('#board').getBoundingClientRect();return {noirs:e.className.includes('noirs'),haut:Math.round(q.top-p.bottom),bas:Math.round(q.bottom),h:q.height,coupe:e.scrollWidth>e.clientWidth+1,txt:e.textContent}})()");
        vu(ici + "bande " + k + " : couleur", b.noirs === (k === "b"), b);
        vu(ici + "bande " + k + " : sous l'echiquier, entiere", b.haut >= 0 && b.h === 36 && !b.coupe && b.bas <= h && !(await c.js("mq.lignes('#sprintCouleur span')")).length, b);
        if (l === 360) console.log(ici + b.txt);
        await meme("bande " + k);
        if (l === 360) vu(ici + "bande " + k + " : rangee au-dessus d'Abandonner", await c.js("mq.bas('#rushSuite')") <= await c.js("mq.haut('#rushLauncher .barre-actions:has(.btn:not(.hide))')"), [await c.js("mq.bas('#rushSuite')"), await c.js("mq.haut('#rushLauncher .barre-actions:has(.btn:not(.hide))')")]);
      }
      vu(ici + "Abandonner a l'ecran", await c.js("(()=>{const b=document.getElementById('btnGoRush');const q=b.getBoundingClientRect();return !!b.offsetParent&&q.bottom<=innerHeight&&q.height>=40})()"), await c.js("mq.bas('#btnGoRush')"));
      if (l === 360) vu(ici + "rangee au-dessus de la barre", await c.js("mq.bas('#rushSuite')") <= await c.js("mq.haut('#rushLauncher .barre-actions:has(.btn:not(.hide))')"), [await c.js("mq.bas('#rushSuite')"), await c.js("mq.haut('#rushLauncher .barre-actions:has(.btn:not(.hide))')")]);
      vu(ici + "rangee : fin visible", await c.js("{const s=document.getElementById('rushSuite');s.scrollLeft+s.clientWidth>=s.scrollWidth-2}"), 0);
      await c.js("{const m=game.moves().find(x=>!puzzle.sol.includes(game.uci(x))&&!x.promo);handlePuzzleClick(m.from);handlePuzzleClick(m.to);}0"); await c.attendre(450); await cap("4-erreur");
      vu(ici + "erreur : une ligne", !(await c.js("mq.lignes('#exStatus')")).length && await c.js("rush.strikes===2&&document.getElementById('exStatus').className==='status lose'"), await c.js("mq.lignes('#exStatus')"));
      if (l === 360) console.log(ici + await c.js("document.getElementById('exStatus').textContent") + " | " + await c.js("document.getElementById('rushAnnonce').textContent"));
      await c.attendre(900); await c.js("rush.endsAt=Date.now()+8600;rushRender();0"); await c.attendre(300); await cap("5-secondes");
      await c.js("rushEnd(t('Given up.'));mq.ferme();0"); await c.attendre(1200); await cap("9-record");
      await meme("fin"); vu(ici + "fin : pas de bande", await c.js("!document.getElementById('sprintCouleur').offsetParent"), 0);
      vu(ici + "record : phrase", !(await c.js("mq.lignes('#resultSub,#rushHistoryNote,#resultTitle')")).length, await c.js("mq.lignes('#resultSub,#rushHistoryNote,#resultTitle')"));
      vu(ici + "record : dans l'echiquier", (await c.js("mq.dans('#resultBanner .result-card','#board')")).slice(h === 640 ? 2 : 0).every(x => x >= 0), await c.js("mq.dans('#resultBanner .result-card','#board')"));
      vu(ici + "boutons non coupes", !(await c.js("mq.coupe('#resultBanner .btn')")).length, await c.js("mq.coupe('#resultBanner .btn')"));
      vu(ici + "boutons sur une ligne", !(await c.js("mq.lignes('#resultBanner .btn')")).length, await c.js("mq.lignes('#resultBanner .btn')"));
      await c.js("lastRushHistory=lastRushHistory.slice(0,1);lastRushSummary={titre:t('Sprint over'),sousTitre:'',score:1,record:false,best:14};document.getElementById('btnRushSummary').click();0"); await c.attendre(900); await cap("6-un");
      vu(ici + "sans erreur : pas de bouton", await c.js("document.getElementById('resultErreurs').classList.contains('hide')"), 0);
      vu(ici + "fin : phrase", !(await c.js("mq.lignes('#resultSub')")).length, await c.js("mq.lignes('#resultSub')"));
      if (l === 360) console.log(ici + await c.js("document.getElementById('resultSub').textContent"));
      await c.js("lastRushHistory=[1,0,0].map((x,i)=>({id:RUSH_POOL[i].id,correct:!!x}));document.getElementById('btnRushSummary').click();0"); await c.attendre(500);
      await c.js("document.getElementById('resultErreurs').click();0"); await c.attendre(700); await cap("7-revue");
      vu(ici + "revue : pas de bande", await c.js("!document.getElementById('sprintCouleur').offsetParent"), 0);
      vu(ici + "revue : deborde", await c.js("mq.deborde()") <= 0, await c.js("mq.deborde()"));
      vu(ici + "revue : erreur 1 sur 2", /1.*2/.test(await c.js("document.getElementById('reviewPos').textContent")), 0);
      vu(ici + "revue : 44 px", await c.js("[...document.querySelectorAll('.reviewNav button:not(.linkbtn)')].filter(b=>b.offsetParent).every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)"), 0);
      await c.js("document.getElementById('btnRushSummary').click();document.getElementById('resultClose').click();0"); await c.attendre(500); await cap("8-fermer"); await meme("fermee");
      if (l === 360) vu(ici + "Relancer a l'ecran", await c.js("mq.bas('#btnRushAgain')") <= h, await c.js("mq.bas('#btnRushAgain')"));
      /* Les autres fenetres partagees ne gardent rien du Sprint. */
      await c.js("document.getElementById('cardSolveCoord').click();0"); await c.attendre(400);
      vu(ici + "Coordonnees : ni bande ni bandeau", await c.js("!document.getElementById('sprintCouleur').offsetParent&&!document.getElementById('rushBar').offsetParent"), 0);
      vu(ici + "Coordonnees : fenetre d'origine", await c.js("!document.getElementById('readyBanner').classList.contains('sprint')&&document.getElementById('readySprint').classList.contains('hide')&&getComputedStyle(document.getElementById('readySub')).display!=='none'"), 0);
    }
    await c.fermer();
  }
  if (!process.env.LANGUES) {
    const c = await ouvrir({ largeur: 360, hauteur: 740, echelle: 1 });
    await c.aller("http://127.0.0.1:8072/fr/"); await c.js(OUTILS);
    const themes = [null].concat(await c.js("[...new Set([...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return[]}}).map(r=>(r.selectorText||'').match(/data-theme=[\"']?([a-z0-9_-]+)/i)).filter(Boolean).map(m=>m[1]))]"));
    await c.js("setMode('puzzles');prog.rushBest=14;0"); await c.attendre(500);
    await c.js("document.getElementById('cardSolveSprint').click();document.getElementById('readyStart').click();0"); await c.attendre(1200);
    await c.js("rush.score=7;rush.history=[1,1,0,1].map((x,i)=>({id:RUSH_POOL[i].id,correct:!!x}));rush.strikes=1;rush.endsAt=Date.now()+160000;rushRender();0");
    const CONTR = `(()=>{const cv=document.createElement("canvas").getContext("2d",{willReadFrequently:true});const rgb=s=>{cv.fillStyle=s;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data].slice(0,3)};
      const L=s=>{const v=rgb(s).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
      const ct=(a,b)=>{const x=L(a),y=L(b);return Math.round((Math.max(x,y)+.05)/(Math.min(x,y)+.05)*100)/100};
      const st=s=>getComputedStyle(document.querySelector(s)),f=st("#rushBar").backgroundColor;
      return {fond:f,temps:ct(st("#rushTime").color,f),mot:ct(st("#rushScoreMot").color,f),vie:ct(st("#rushStrikes .vie").backgroundColor,f),perdue:ct(st("#rushStrikes .croix-ko").borderTopColor,f),bande:ct(st("#sprintCouleur").color,st("#sprintCouleur").backgroundColor)}})()`;
    for (const th of themes) {
      await c.js(th ? "document.documentElement.setAttribute('data-theme','" + th + "');0" : "document.documentElement.removeAttribute('data-theme');0"); await c.attendre(400);
      const r = await c.js(CONTR);
      vu("theme " + th + " textes 4,5", r.temps >= 4.5 && r.mot >= 4.5, r);
      vu("theme " + th + " bande 7", r.bande >= 7, r);
      vu("theme " + th + " pastilles 3", r.vie >= 3 && r.perdue >= 3, r);
      await c.capture(path.join(OUT, "theme-" + th + ".png"));
    }
    console.log(themes.length + " themes : " + themes.join(", "));
    await c.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    vu("mouvement reduit : pas de fil", await c.js("getComputedStyle(document.getElementById('rushFil')).display==='none'"), 0);
    await c.fermer();
  }
  console.log(ok + " OK, " + ko + " FAIL"); srv.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
