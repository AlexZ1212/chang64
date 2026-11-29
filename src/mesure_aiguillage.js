#!/usr/bin/env node
/* L'aiguillage central (etape 1B, 2026-11-28) : comparaison dans un vrai
   Chrome entre le programme d'avant (enveloppes de setMode, finishPuzzle...)
   et celui d'apres (registre des ecrans, points d'aiguillage). Rien ne doit
   changer pour le joueur.

   Usage :
     node mesure_aiguillage.js <dossier d'avant> marche  [graines] [pas]
     node mesure_aiguillage.js <dossier d'avant> matrice
     node mesure_aiguillage.js <dossier d'avant> exercices
     node mesure_aiguillage.js <dossier d'avant> visite  [dossier des captures]
     node mesure_aiguillage.js <dossier d'avant> anomalies [avant|apres]
     node mesure_aiguillage.js <dossier d'avant> scenes <dossier des captures> [avant|apres]
   Le dossier d'avant est une copie de site/ limitee a ce qui change : les dix
   index.html et prog/ (les pages d'avant appellent leurs propres fichiers
   /prog/, nommes par leur empreinte). Tout le reste vient de site/.

   Pour que deux programmes differents soient comparables pas a pas, tout ce
   qui depend de l'instant est fige AVANT le premier script de la page :
   - le hasard (Math.random a graine fixe) ;
   - l'horloge (Date) et les minuteurs (setTimeout, setInterval,
     requestAnimationFrame), remplaces par une horloge que l'outil avance
     lui-meme d'un pas fixe apres chaque action ;
   - les animations et transitions CSS (duree nulle), Element.animate ;
   - le moteur d'analyse (Worker) et les fenetres du navigateur (confirm...).
   Apres chaque action, l'outil laisse retomber la page (requetes finies,
   minuteurs echus), puis releve une empreinte de TOUT : le HTML du corps de
   page (hors scripts), les champs de formulaire, l'element qui a le focus,
   le defilement, le stockage local, l'historique du navigateur et une liste
   de variables du programme (ecran, partie, exercice, progression...). Au
   premier ecart, les deux releves sont ecrits cote a cote.

   - marche  : marches au hasard (clics sur n'importe quel bouton visible,
     changements d'ecran directs, cases de l'echiquier, bouton Retour, liens
     a diese, exercices resolus ou rates), la meme des deux cotes.
   - matrice : chaque passage d'un ecran a un autre (14 x 14).
   - exercices : une longue seance d'exercices (reussis, rates, exercice du
     jour, duel, sprint, motif), pour finishPuzzle et ses abonnes.
   - visite  : dans les 10 langues, a 360 px, chaque onglet, le menu, une
     partie, un exercice reussi, la revue d'une partie ; captures comparees
     au pixel pres.
   - anomalies : sur un seul cote (avant), les passages qui laissent deux
     blocs a l'ecran, deux onglets allumes, un sprint qui tourne ailleurs... */
const fs = require("fs"), path = require("path"), http = require("http");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const SITE = path.join(__dirname, "site");
const AVANT = path.resolve(process.argv[2] || "");
const QUOI = process.argv[3] || "marche";
if (!process.argv[2] || !fs.existsSync(path.join(AVANT, "index.html"))) { console.error("Usage : node mesure_aiguillage.js <dossier d'avant> marche|matrice|visite|anomalies"); process.exit(2); }
const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const MODES = ["home", "jouer", "play", "friend", "apprendre", "debut", "puzzles", "train", "edit", "analyse", "explore", "calendar", "prefs", "legal"];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".wasm": "application/wasm" };
const dodo = ms => new Promise(r => setTimeout(r, ms));

/* Un seul serveur, une seule adresse : le cote (avant, apres) est dit par un
   en-tete que chaque Chrome ajoute a ses requetes. Deux ports differents
   donneraient deux adresses, donc deux QR codes et deux liens de partage. */
function serveur(port) {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const cote = q.headers["x-cote"] === "avant" ? "avant" : "apres";
      const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
      if (p.startsWith("/api/")) { r.writeHead(404, { "Content-Type": "application/json" }); return r.end("{}"); }
      let f = null;
      for (const racine of cote === "avant" ? [AVANT, SITE] : [SITE]) {
        let g = path.join(racine, p);
        if (fs.existsSync(g) && fs.statSync(g).isDirectory()) g = path.join(g, "index.html");
        else if (!fs.existsSync(g) && fs.existsSync(g + ".html")) g += ".html";
        if (fs.existsSync(g) && fs.statSync(g).isFile()) { f = g; break; }
      }
      if (!f) { r.writeHead(404); return r.end("404"); }
      r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
      fs.createReadStream(f).pipe(r);
    }).listen(port, () => ok(s));
  });
}

/* Avant tout script de la page. T0 : le meme instant des deux cotes. */
const preparer = (T0, anim) => `(function(){
  if(window.__aig)return;
  let a=42;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const VraiDate=Date,vraiST=window.setTimeout.bind(window),vraiRAF=window.requestAnimationFrame.bind(window);
  let maintenant=0,num=0;const file=new Map();
  class FauxDate extends VraiDate{constructor(...x){if(x.length)super(...x);else super(${T0}+maintenant);}static now(){return ${T0}+maintenant;}}
  window.Date=FauxDate;
  try{performance.now=()=>maintenant;}catch(e){}
  const poser=(f,d,rep,args)=>{const id=++num;file.set(id,{f,t:maintenant+Math.max(0,+d||0),rep:rep?Math.max(1,+d||0):0,args,id});return id;};
  window.setTimeout=(f,d,...x)=>poser(f,d,false,x);
  window.setInterval=(f,d,...x)=>poser(f,d,true,x);
  window.clearTimeout=window.clearInterval=id=>{file.delete(id);};
  window.requestAnimationFrame=f=>poser(()=>f(maintenant),16,false,[]);
  window.cancelAnimationFrame=id=>{file.delete(id);};
  window.confirm=()=>true;window.alert=()=>{};window.prompt=()=>null;window.open=()=>null;window.print=()=>{};
  try{Object.defineProperty(navigator,"share",{value:undefined,configurable:true});}catch(e){}
  window.Worker=class{constructor(){this.onmessage=null;}postMessage(){}terminate(){}addEventListener(){}removeEventListener(){}};
  ${anim ? "" : `try{if(!localStorage.getItem("chang64:prefs"))localStorage.setItem("chang64:prefs",JSON.stringify({anim:false}));}catch(e){}`}
  const anime=Element.prototype.animate;
  if(anime)Element.prototype.animate=function(k,o){const p=typeof o==="number"?{duration:1}:Object.assign({},o,{duration:1,delay:0});return anime.call(this,k,p);};
  document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.id="__fige";
    s.textContent="*,*::before,*::after{animation-duration:1ms!important;animation-delay:0s!important;transition-duration:1ms!important;transition-delay:0s!important;scroll-behavior:auto!important;caret-color:transparent!important}#footDate{visibility:hidden!important}";document.head.appendChild(s);});
  let vol=0;const vraiFetch=window.fetch.bind(window);
  const fin=()=>{vraiST(()=>{vol--;},0);};
  /* Une requete est « en vol » jusqu'a la lecture de sa reponse (json, text) :
     l'horloge n'avance pas pendant ce temps, sinon l'instant ou la page
     recoit ses donnees dependrait de la vitesse du disque. */
  window.fetch=function(){vol++;return vraiFetch.apply(this,arguments).then(r=>{
    for(const m of ["json","text","arrayBuffer","blob"]){const o=r[m].bind(r);r[m]=function(){vol++;return o().then(v=>{fin();return v;},e=>{fin();throw e;});};}
    fin();return r;},e=>{fin();throw e;});};
  /* Defilements : toujours immediats (un defilement anime dure un temps reel). */
  const net=o=>o&&typeof o==="object"?Object.assign({},o,{behavior:"instant"}):o;
  for(const n of ["scrollTo","scrollBy","scroll"]){const f=window[n];window[n]=function(a,b){return arguments.length>1?f.call(window,a,b):f.call(window,net(a));};
    const g=Element.prototype[n];Element.prototype[n]=function(a,b){return arguments.length>1?g.call(this,a,b):g.call(this,net(a));};}
  {const g=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(a){return g.call(this,net(a));};}
  const erreurs=[];
  addEventListener("error",e=>{const m=String(e.message||(e.target&&e.target.src)||e);if(!/cloudflareinsights/.test(m))erreurs.push(m)},true);
  addEventListener("unhandledrejection",e=>{erreurs.push("promesse : "+String(e.reason&&e.reason.message||e.reason))});
  const pause=()=>new Promise(r=>vraiST(r,0)),image=()=>new Promise(r=>vraiRAF(()=>r()));
  /* Avance l'horloge de ms : les minuteurs echus passent dans l'ordre de
     leur echeance, chacun suivi d'une vraie pause (promesses, requetes). */
  async function avancer(ms){
    const fin=maintenant+ms;let garde=0;
    for(;;){
      for(let i=0;i<200&&vol>0;i++)await new Promise(r=>vraiST(r,10));
      let p=null;for(const x of file.values())if(x.t<=fin&&(!p||x.t<p.t||(x.t===p.t&&x.id<p.id)))p=x;
      if(!p||++garde>4000)break;
      maintenant=Math.max(maintenant,p.t);
      if(p.rep)p.t=maintenant+p.rep;else file.delete(p.id);
      try{typeof p.f==="function"?p.f.apply(window,p.args):0;}catch(e){erreurs.push("minuteur : "+(e&&e.message||e));}
      await pause();
    }
    maintenant=fin;
    await pause();await image();await image();await pause();
    for(let i=0;i<200&&vol>0;i++)await new Promise(r=>vraiST(r,10));
    await pause();
  }
  const h=s=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
    h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(36);};
  window.__aig={avancer,erreurs,h,file,pause};
})();`;

/* Le releve, evalue dans la page (portee globale : les let et const du
   programme y sont visibles). complet : rend le detail, sinon l'empreinte. */
const VARIABLES = ["mode", "busy", "flipped", "gameStarted", "mainStarted", "!!mainGame", "mainFlipped", "!!editGame", "editTurnVal", "!!rush", "rush&&rush.score", "!!coord", "!!duel",
  "puzzleDone", "puzzleTries", "puzzle&&puzzle.id", "solveScreen", "trainView", "awaitingStart", "selected", "resigned", "!!resultInfo", "!!reviewGame", "reviewPly", "isReviewGame",
  "!!analysis", "game&&game.fen()", "sanList.join(' ')", "lastMove&&(lastMove.from+'-'+lastMove.to)", "JSON.stringify(fragmentSuivi)", "JSON.stringify(navDepuis)", "chiffresAJouer",
  "directId", "premoves.length", "fleches.length", "!!pendingPlaySave", "!!ordiEnSuspens", "test.actif", "myColor", "colorMode", "botLevel", "hintShown", "!!eg", "eg&&eg.type",
  "lastRatingDelta", "JSON.stringify(prog)", "JSON.stringify(bilanS)", "bilanAttente", "bxIndice", "JSON.stringify(typeof bxEtat==='function'?bxEtat():0)",
  "JSON.stringify(typeof objEtat==='function'?objEtat():0)", "gameSaved", "legalCache.length", "JSON.stringify(marks)", "analyseUci.join(' ')", "clock&&[clock.enabled,clock.w,clock.b].join()",
  "cpiAttente", "menuOuvert&&menuOuvert()", "JSON.stringify(typeof chemin!=='undefined'?chemin:0)", "JSON.stringify(typeof defiEtat==='function'?defiEtat():0)", "navRetour",
  "arriveePrete", "skipReady", "pendingStartFen", "editTool", "JSON.stringify(corrParties)", "corrMessage", "directMessage"];
const RELEVE = complet => `(function(){
  const A=window.__aig,o={};
  ${VARIABLES.map((v, i) => `try{o[${JSON.stringify(v)}]=String(${v});}catch(e){o[${JSON.stringify(v)}]="(absent)";}`).join("\n  ")}
  const c=document.body.cloneNode(true);
  for(const s of c.querySelectorAll("script"))s.remove();
  /* ECART CONNU, sans effet a l'ecran. Jouer et Apprendre s'ouvraient en
     passant par l'ecran Explorer : le bloc d'Explorer, masque aussitot,
     etait redessine a chaque fois et gardait la classe de son animation
     d'arrivee. Il n'est plus touche. On ne compare donc ce bloc que
     lorsqu'il est a l'ecran. */
  {const pe=c.querySelector("#pane-explore");if(pe&&pe.classList.contains("hide")){pe.classList.remove("arrivee","arrivee-d","arrivee-g");pe.removeAttribute("data-arrivee");pe.textContent="";}}
  /* ECART CONNU depuis les corrections du 2026-11-29, sans effet a l'ecran.
     Un ecran hors du plateau masque maintenant aussi les blocs du plateau,
     deja invisibles puisque le plateau entier est masque. On ne compare donc
     pas la classe « hide » de ces blocs tant que le plateau l'est. */
  {const al=c.querySelector("#appLayout");if(al&&al.classList.contains("hide"))for(const b of al.querySelectorAll('[id^="pane-"],#editIntro'))b.classList.remove("hide");}
  /* La date de mise a jour du pied de page est celle de la construction :
     elle change si le site d'apres est construit un autre jour que celui d'avant. */
  /* ECART CONNU, chantier 28 (voir CLIQUABLES). */
  for(const id of ["historyPanel","anaParties","jouerDerniere","pgnImportPanel","pane-analyser","pane-parties","pane-charger"]){const e=c.querySelector("#"+id);if(e)e.remove();}
  /* Et le bouton « ‹ Analyser » pose en haut de l'editeur (nouveau, voulu). */
  {const r=c.querySelector("#retourEcran");if(r&&(r.hasAttribute("hidden")||r.closest("#editIntro")))r.remove();}  /* masque, il reste la ou il a servi en dernier */
  {const fd=c.querySelector("#footDate");if(fd){fd.textContent="";fd.removeAttribute("data-modifiee");}}
  /* Attributs ranges par nom : leur ordre dans la page depend de l'ordre ou
     ils ont ete poses, pas de ce qu'on voit. */
  const ser=n=>{if(n.nodeType===3)return n.data;if(n.nodeType!==1)return "";
    let x="<"+n.localName;for(const at of [...n.attributes].sort((p,q)=>p.name<q.name?-1:1))x+=" "+at.name+'="'+at.value+'"';
    x+=">";for(const k of n.childNodes)x+=ser(k);return x+"</"+n.localName+">";};
  o.html=ser(c).replace(/\\/prog\\/[a-z0-9.\\-]+\\.js/g,"/prog/X.js");
  /* Chantier 28 : les blocs retires laissent des blancs de mise en forme, sans effet a l'ecran. */
  o.html=o.html.replace(/\\s+/g," ");
  o.champs=[...document.querySelectorAll("input,select,textarea")].map(e=>(e.id||e.name||e.type)+"="+(e.type==="checkbox"||e.type==="radio"?e.checked:e.value)).sort().join("|");
  /* Tries (chantier 28) : le bloc PGN a change de place dans la page, sans rien changer aux valeurs. */
  const f=document.activeElement;o.focus=f?(f.id||f.tagName+"."+f.className):"";
  /* La position de defilement n'est pas comparee : elle depend de l'instant
     ou les polices arrivent (constate en comparant l'avant a lui-meme). */
  o.adresse=location.pathname+location.hash;
  o.histo=window.history.length+" "+JSON.stringify(window.history.state);
  o.titre=document.title;
  const st={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);st[k]=localStorage.getItem(k);}}catch(e){}
  o.stockage=JSON.stringify(Object.keys(st).sort().map(k=>[k,st[k]]));
  o.erreurs=A.erreurs.join(" | ");
  /* Meme raison : la position gardee pour le bouton Retour. */
  for(const k of ["JSON.stringify(navDepuis)","histo"])o[k]=o[k].replace(/"y":[0-9.]+/g,'"y":0');
  window.__aigDernier=o;
  ${complet ? "return JSON.stringify(o);" : "return A.h(JSON.stringify(o));"}
})()`;
const VISIBLES = `(function(){
  const vu=e=>e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden";
  const blocs=[...document.querySelectorAll('[id^="pane-"]')].filter(vu).map(e=>e.id);
  const onglets=[...document.querySelectorAll('#tabsNav button[aria-current="page"]')].map(b=>b.id+(b.hidden?"(cache)":""));
  let m=null,r=null,c=null;try{m=mode;r=!!rush;c=!!coord;}catch(e){}
  return JSON.stringify({mode:m,corps:document.body.dataset.mode,plateau:vu(document.getElementById("appLayout"))?document.getElementById("appLayout").dataset.mode:null,blocs,onglets,sprint:r,coord:c,
    pret:vu(document.getElementById("readyBanner")),fin:vu(document.getElementById("resultBanner")),erreurs:window.__aig.erreurs.slice()});
})()`;

/* ---------- Actions ---------- */
const CLIQUABLES = `[...document.querySelectorAll('button,[role="button"],summary,input[type=checkbox],input[type=radio],a[href^="#"],.chip,.solveCard')].filter(e=>!e.disabled&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden"&&!e.closest(".sq")&&!e.closest("#langSwitch")&&!e.closest("#historyPanel,#anaParties,#jouerDerniere,#pgnImportPanel,#pane-analyser,#pane-parties,#pane-charger,#tab-edit,#editIntro"))`;
/* ECART CONNU, chantier 28 (2026-11-29) : « Tes parties » a quitte le bas de
   Jouer pour Analyser, qui s'ouvre sur un menu de trois cartes (l'onglet
   Analyser n'ouvre donc plus l'editeur : une marche qui le touche s'ecarte
   la, et c'est voulu), « Charger une partie » a quitte l'editeur, et Jouer a
   un raccourci. Leurs boutons ne
   sont pas proposes aux marches (ils ne sont pas aux memes endroits des deux
   cotes), et ces blocs ne sont pas compares (RELEVE). */
const A = {
  ecran: (m, o) => `(function(){setMode(${JSON.stringify(m)}${o ? "," + JSON.stringify(o) : ""});return "ecran ${m}"})()`,
  clic: sel => `(function(){const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.disabled||!e.getClientRects().length)return "absent ${sel}";e.click();return "clic ${sel}"})()`,
  bouton: k => `(function(){const l=${CLIQUABLES};if(!l.length)return "aucun bouton";const e=l[${k}%l.length];const n=(e.id?"#"+e.id:e.tagName.toLowerCase()+"."+String(e.className).split(" ")[0])+" « "+(e.textContent||"").trim().slice(0,24)+" »";e.click();return "bouton "+n})()`,
  case_: k => `(function(){const l=[...document.querySelectorAll("#board .sq")].filter(e=>e.getClientRects().length>0);if(!l.length)return "pas d'echiquier";const e=l[${k}%l.length];e.click();return "case "+(${k}%l.length)})()`,
  retour: () => `(function(){window.history.back();return "retour"})()`,
  avance: () => `(function(){window.history.forward();return "avance"})()`,
  echap: () => `(function(){document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));return "echap"})()`,
  diese: h => `(function(){location.hash=${JSON.stringify(h)};return "diese ${h}"})()`,
  /* Un coup legal, le k-ieme, en partie contre l'ordinateur ; sinon un bouton. */
  coup: k => `(function(){try{if(mode==="play"&&gameStarted&&!busy&&game.turn===myColor&&!resultInfo&&!reviewGame){const l=game.moves();if(l.length){playUser(l[${k}%l.length]);return "coup joue";}}}catch(e){return "coup : "+e.message}
    return ${A.bouton(k)}})()`,
  /* L'exercice a l'ecran, reussi (un coup de la solution) ou rate ; sinon un bouton. */
  exercice: (bon, k) => `(function(){try{if(typeof puzzle!=="undefined"&&puzzle&&!puzzleDone&&!busy&&(mode==="puzzles"||mode==="train")&&!coord&&document.getElementById("board").getClientRects().length){
    const l=game.moves(),sol=currentSolutions().map(x=>game.uci(x));
    if(l.length&&sol.length){
      const m=${bon}?l.find(x=>sol.includes(game.uci(x))):l.filter(x=>!sol.includes(game.uci(x)))[${k}%Math.max(1,l.length-sol.length)];
      if(m){tryPuzzleMove(m);return "exercice ${bon ? "bon coup" : "mauvais coup"}";}}}}catch(e){return "exercice : "+e.message}
    return ${A.bouton(k)}})()`
};

/* L'exercice a l'ecran, sans repli : un coup de la solution, ou un mauvais coup. */
A.exo = (bon, k) => `(function(){try{if(typeof puzzle==="undefined"||!puzzle||puzzleDone||busy)return "exercice : rien a jouer";
  const l=game.moves(),sol=currentSolutions().map(x=>game.uci(x));
  const m=${bon}?l.find(x=>sol.includes(game.uci(x))):l.filter(x=>!sol.includes(game.uci(x)))[${k}%Math.max(1,l.length-sol.length)];
  if(!m)return "exercice : pas de coup";
  tryPuzzleMove(m);return "exercice ${bon ? "bon coup" : "mauvais coup"} ("+puzzle.id+")";}catch(e){return "exercice : "+e.message}})()`;
const PORT = 8291 + (+process.env.PORT_PLUS || 0);
/* TEMOIN=1 : les deux cotes jouent le programme d'avant. Tout ecart vient
   alors de l'outil lui-meme (une action dont l'effet depend de l'instant). */
const SECOND = process.env.TEMOIN ? "avant" : "apres";
async function page(cote, lang, T0, o) {
  const port = PORT;
  o = o || {};
  const c = await ouvrir({ largeur: o.largeur || 360, hauteur: o.hauteur || 740, sombre: false, pause: 200 });
  await c.cdp("Network.enable");
  await c.cdp("Network.setExtraHTTPHeaders", { headers: { "X-Cote": cote } });
  await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: preparer(T0, !!o.anim) });
  const url = "http://localhost:" + port + (lang === "en" ? "/" : "/" + lang + "/");
  const charger = async () => {
    await c.aller(url);
    for (let i = 0; i < 100; i++) { if (await c.js(`typeof setMode==="function"&&!!window.__aig&&document.readyState==="complete"`).catch(() => false)) break; await dodo(100); }
    await c.js(`window.__aig.avancer(3000).then(()=>1)`);
  };
  await charger();
  return {
    c, cote, charger,
    async agir(js, ms) {
      let res;
      try { res = await c.js(js); } catch (e) { res = "erreur : " + e.message; }
      await dodo(15);
      /* Une action a pu quitter la page (lien, rechargement) : on y revient. */
      let ici = await c.js(`location.pathname+"|"+(typeof setMode==="function"&&!!window.__aig&&document.readyState==="complete")`).catch(() => "");
      if (!ici.endsWith("|true") || !url.endsWith(ici.split("|")[0])) { await dodo(400); await charger(); res += " (page rechargee)"; }
      await c.js(`window.__aig.avancer(${ms || 1500}).then(()=>1)`).catch(e => { res += " (avance : " + e.message + ")"; });
      return res;
    },
    empreinte: () => c.js(RELEVE(false)),
    detail: async () => JSON.parse(await c.js(RELEVE(true))),
    visibles: async () => JSON.parse(await c.js(VISIBLES)),
    fermer: () => c.fermer()
  };
}

/* Petit generateur a graine, cote outil : la meme marche des deux cotes. */
function hasard(graine) { let a = graine | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ECRANS_PUZZLES = ["menu", "puzzles", "daily", "endgames", "motifs", "mistakes"];
const BOUTONS = ["#tab-jouer", "#tab-apprendre", "#tab-puzzles", /* #tab-edit : ecart voulu (chantier 28), l'editeur reste joint par A.ecran("edit") */ "#tab-explore", "#brand", "#cardPlay", "#cardPuzzles", "#cardFriend", "#heroPuzzle", "#heroDebut", "#jouerOrdi", "#jouerAmi",
  "#jouerEnLigne", "#cardSolvePuzzles", "#cardSolveDaily", "#cardSolveSprint", "#cardSolveCoord", "#cardSolveEndgames", "#cardSolveMotifs", "#cardSolveMistakes", "#btnGoRush", "#btnCoord",
  "#editAnalyse", "#analyseBack", "#editPlay", "#btnStart", "#btnReady", "#btnNext", "#btnHint", "#btnMenu", "#btnNew", "#btnResign", "#btnUndo", "#btnAnalyse", "#btnFlip", "#carreParties", "#retourEcran", "#btnReglages"];
function action(r) {
  const x = r(), k = Math.floor(r() * 1e6);
  if (x < 0.16) return A.ecran(MODES[k % MODES.length]);
  if (x < 0.20) return A.ecran("puzzles", { screen: ECRANS_PUZZLES[k % ECRANS_PUZZLES.length] });
  if (x < 0.22) return A.ecran("play", { fresh: true });
  if (x < 0.36) return A.clic(BOUTONS[k % BOUTONS.length]);
  if (x < 0.62) return A.bouton(k);
  if (x < 0.70) return A.case_(k);
  if (x < 0.78) return A.coup(k);
  if (x < 0.88) return A.exercice(true, k);
  if (x < 0.91) return A.exercice(false, k);
  if (x < 0.95) return A.retour();
  if (x < 0.96) return A.avance();
  if (x < 0.98) return A.echap();
  return A.diese(["#start", "#daily", "#theme=pin", "#edit", "#play", "", "#puzzle=1"][k % 7]);
}

function ecartDe(a, b) {
  const l = [];
  for (const k of Object.keys(a)) if (a[k] !== b[k]) {
    if (k === "html" || k === "stockage" || a[k].length > 300) {
      let i = 0; while (i < a[k].length && a[k][i] === b[k][i]) i++;
      l.push(k + " (au caractere " + i + ")\n      avant : …" + a[k].slice(Math.max(0, i - 160), i + 240).replace(/\n/g, " ") + "\n      apres : …" + b[k].slice(Math.max(0, i - 160), i + 240).replace(/\n/g, " "));
    } else l.push(k + " : avant « " + a[k] + " » apres « " + b[k] + " »");
  }
  return l;
}

async function marche(graine, pas, lang, anim) {
  const T0 = 1795780800000 + graine * 86400000 * 0;   /* 28/11/2026 12 h UTC, le meme jour pour toutes les marches */
  const r = hasard(graine);
  const [P, Q] = await Promise.all([page("avant", lang, T0, { anim }), page(SECOND, lang, T0, { anim })]);
  const journal = [];
  let ecart = null;
  try {
    for (let i = 0; i < pas && !ecart; i++) {
      const js = i === 0 ? `"depart"` : action(r);
      const [ra, rb] = await Promise.all([P.agir(js), Q.agir(js)]);
      const [ea, eb] = await Promise.all([P.empreinte(), Q.empreinte()]);
      journal.push(i + " " + ra);
      if (ra !== rb || ea !== eb) {
        const [da, db] = await Promise.all([P.detail(), Q.detail()]);
        ecart = { pas: i, action: ra + (ra !== rb ? " / apres : " + rb : ""), details: ecartDe(da, db) };
      }
    }
  } finally { await P.fermer(); await Q.fermer(); }
  return { ecart, journal };
}

async function matrice(cotes, lang) {
  const T0 = 1795780800000;
  const P = [];
  for (const c of cotes) P.push(await page(c, lang, T0, { anim: true }));
  const res = [];
  try {
    for (const d of MODES) for (const m of MODES) {
      const ligne = { de: d, vers: m };
      /* Depart propre : accueil, puis l'ecran de depart, puis l'arrivee. */
      const r = await Promise.all(P.map(async p => { await p.agir(A.ecran("home"), 300); await p.agir(A.ecran(d), 300); await p.agir(A.ecran(m), 300); return [await p.visibles(), await p.empreinte(), p]; }));
      ligne.etats = r.map(x => x[0]); ligne.empreintes = r.map(x => x[1]);
      if (r.length === 2 && r[0][1] !== r[1][1]) { const [da, db] = await Promise.all([r[0][2].detail(), r[1][2].detail()]); ligne.ecart = ecartDe(da, db); }
      res.push(ligne);
    }
  } finally { for (const p of P) await p.fermer(); }
  return res;
}

/* Ce qu'on attend d'un ecran sain : un seul bloc, le sien ; un onglet visible allume. */
function anomalie(l, e) {
  const a = [];
  const dans = ["play", "puzzles", "friend", "debut", "train", "edit", "analyse"];
  const blocs = e.blocs.filter(b => b !== "pane-" + l.vers);
  if (blocs.length) a.push("blocs en trop : " + blocs.join(", "));
  if (!e.blocs.includes("pane-" + l.vers)) a.push("son bloc n'est pas a l'ecran");
  const allumes = e.onglets.filter(o => !/cache/.test(o));
  if (allumes.length !== 1 && l.vers !== "home" && l.vers !== "prefs" && l.vers !== "legal" && l.vers !== "calendar") a.push("onglets allumes : " + (allumes.join(", ") || "aucun"));
  if (e.mode !== l.vers) a.push("mode = " + e.mode);
  if (e.corps !== l.vers) a.push("body.dataset.mode = " + e.corps);
  if (dans.includes(l.vers) && e.plateau !== l.vers) a.push("appLayout.dataset.mode = " + e.plateau);
  if (e.erreurs.length) a.push("erreurs : " + e.erreurs.join(" | "));
  return a;
}

/* ---------- La visite en 10 langues ---------- */
/* Les fenetres « Felicitations » (un badge gagne) se referment une a une. */
const FERMER = `(function(){let n=0;for(let i=0;i<12;i++){const b=document.getElementById("bravo");if(b&&!b.hidden){document.getElementById("bravoOk").click();n++;}}return "fenetres fermees : "+n})()`;
const VISITE = [
  ["accueil", null],
  ["onglet Jouer", A.clic("#tab-jouer")],
  ["contre l'ordinateur", A.clic("#jouerOrdi")],
  ["onglet Apprendre", A.clic("#tab-apprendre")],
  ["onglet Resoudre", A.clic("#tab-puzzles")],
  ["onglet Analyser", A.clic("#tab-edit")],
  ["exploration", A.clic("#editAnalyse")],
  ["onglet Explorer", A.clic("#tab-explore")],
  ["menu ouvert", A.clic("#btnMenu")],
  ["menu ferme", A.echap()],
  ["preferences", A.ecran("prefs")],
  ["pages legales", A.ecran("legal")],
  ["calendrier", A.ecran("calendar")],
  ["une partie", `(function(){skipReady=true;setMode("play",{fresh:true});return "partie"})()`],
  ["un coup joue", `(function(){const m=game.moves().find(x=>game.uci(x)==="e2e4")||game.moves()[0];playUser(m);return "coup"})()`],
  ["abandon", `(function(){resignGame();resignGame();return "abandon "+(resigned!==null)})()`],
  ["fenetre de badge fermee (abandon)", FERMER],
  ["revue de la partie", A.clic("#resultAnalyse")],
  ["fenetre de badge fermee (revue)", FERMER],
  ["revue : le premier coup", `(function(){const c=document.querySelector("#navScroll .navchip[data-ply=\"1\"]");if(!c)return "pas de coup";c.click();return "coup 1"})()`],
  ["un exercice", `(function(){setMode("puzzles",{screen:"puzzles"});return "exercice"})()`],
  ["exercice rate", A.exercice(false, 3)],
  ["exercice reussi", A.exercice(true, 0)],
  ["fenetres de badge fermees", FERMER],
  ["exercice suivant", A.clic("#btnNext")],
  ["exercice du jour", A.ecran("puzzles", { screen: "daily" })],
  ["exercice du jour reussi", A.exercice(true, 0)],
  ["fenetres de badge fermees (2)", FERMER],
  ["sprint", `(function(){setMode("puzzles");const c=document.getElementById("cardSolveSprint");if(c)c.click();return "sprint"})()`],
  ["coordonnees", `(function(){setMode("puzzles");const c=document.getElementById("cardSolveCoord");if(c)c.click();return "coordonnees"})()`],
  ["lecon", A.ecran("debut")],
  ["contre un ami", A.ecran("friend")],
  ["retour a l'accueil", A.ecran("home")]
];
async function pixels(f) { const sharp = require("sharp"); return sharp(f).raw().toBuffer({ resolveWithObject: true }); }
async function differents(a, b) {
  const X = await pixels(a), Y = await pixels(b);
  if (X.info.width !== Y.info.width || X.info.height !== Y.info.height) return Infinity;
  let n = 0;
  for (let i = 0; i < X.data.length; i += X.info.channels) if (X.data[i] !== Y.data[i] || X.data[i + 1] !== Y.data[i + 1] || X.data[i + 2] !== Y.data[i + 2]) n++;
  return n;
}
async function visite(lang, capt) {
  const T0 = 1795780800000;
  const [P, Q] = await Promise.all([page("avant", lang, T0, {}), page("apres", lang, T0, {})]);
  const res = [];
  try {
    for (let i = 0; i < VISITE.length; i++) {
      const [nom, js] = VISITE[i];
      const [ra, rb] = js ? await Promise.all([P.agir(js, 2500), Q.agir(js, 2500)]) : ["ok", "ok"];
      await dodo(250);
      const [da, db] = await Promise.all([P.detail(), Q.detail()]);
      const fa = path.join(capt, "avant-" + lang + "-" + i + ".png"), fb = path.join(capt, "apres-" + lang + "-" + i + ".png");
      await Promise.all([P.c.capture(fa), Q.c.capture(fb)]);
      res.push({ nom, action: ra, memeAction: ra === rb, ecart: ecartDe(da, db), erreurs: db.erreurs, pixels: await differents(fa, fb), mode: db.mode });
    }
  } finally { await P.fermer(); await Q.fermer(); }
  return res;
}

/* ---------- Le parcours des exercices (finishPuzzle) ----------
   Une longue seance, la meme des deux cotes : trente exercices (reussis du
   premier coup, apres une faute, apres trois fautes), l'exercice du jour puis
   le meme rejoue, un duel de cinq exercices, un sprint mene jusqu'a ses trois
   erreurs, un motif. A chaque pas, l'etat complet est compare : progression,
   badges, objectif du jour, defis de la semaine, bilan de seance, stockage. */
function parcoursExercices() {
  const P = [];
  const resoudre = fautes => { for (let i = 0; i < fautes; i++) P.push(["mauvais coup", A.exo(false, 7 * i + 3)]); for (let i = 0; i < 4; i++) P.push(["bon coup", A.exo(true, 0)]); P.push(["fenetres fermees", FERMER]); };
  P.push(["Resoudre, les exercices", A.ecran("puzzles", { screen: "puzzles" })]);
  for (let i = 0; i < 30; i++) { resoudre(i % 4 === 1 ? 1 : i % 7 === 3 ? 3 : 0); P.push(["exercice suivant", A.clic("#btnNext")]); }
  P.push(["exercice du jour", A.ecran("puzzles", { screen: "daily" })]); resoudre(0);
  P.push(["exercice du jour, rejoue", A.ecran("puzzles", { screen: "daily" })]); resoudre(1);
  P.push(["Resoudre, le menu", A.ecran("puzzles")]); P.push(["carte du duel", A.clic("#cardSolveDuel")]);
  for (let i = 0; i < 5; i++) { resoudre(i === 2 ? 1 : 0); P.push(["exercice suivant", A.clic("#btnNext")]); }
  P.push(["fenetres fermees", FERMER]);
  P.push(["Resoudre, le menu", A.ecran("puzzles")]); P.push(["carte du sprint", A.clic("#cardSolveSprint")]); P.push(["depart du sprint", A.clic("#readyStart")]);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) P.push(["sprint, bon coup", A.exo(true, 0)]);
  for (let i = 0; i < 4; i++) P.push(["sprint, mauvais coup", A.exo(false, 5 * i + 1)]);
  P.push(["fenetres fermees", FERMER]);
  P.push(["un motif par son lien", A.diese("#theme=pin")]); resoudre(0); P.push(["exercice suivant", A.clic("#btnNext")]); resoudre(2);
  P.push(["retour a l'accueil", A.ecran("home")]);
  return P;
}
async function exercices(lang) {
  const T0 = 1795780800000;
  const [P, Q] = await Promise.all([page("avant", lang, T0, { anim: true }), page(SECOND, lang, T0, { anim: true })]);
  const pas = parcoursExercices(), ecarts = [];
  let joues = 0, finis = 0;
  try {
    for (let i = 0; i < pas.length && ecarts.length < 3; i++) {
      const [nom, js] = pas[i];
      const [ra, rb] = await Promise.all([P.agir(js, 2500), Q.agir(js, 2500)]);
      const [ea, eb] = await Promise.all([P.empreinte(), Q.empreinte()]);
      if (/bon coup|mauvais coup/.test(ra)) joues++;
      if (ra !== rb || ea !== eb) { const [da, db] = await Promise.all([P.detail(), Q.detail()]); ecarts.push({ pas: i, nom, action: ra + (ra !== rb ? " / apres : " + rb : ""), details: ecartDe(da, db) }); }
    }
    finis = JSON.parse(await Q.c.js(`JSON.stringify({resolus:prog.solved,note:prog.rating,badges:prog.badges.length,sprint:prog.rushBest,erreurs:window.__aig.erreurs})`));
  } finally { await P.fermer(); await Q.fermer(); }
  return { pas: pas.length, joues, finis, ecarts };
}

/* ---------- Les bizarreries d'origine, en images ---------- */
const SCENES = [
  ["partie-finie-puis-analyser", "Une partie finie (bandeau de fin a l'ecran), appui sur l'onglet Analyser", [`(function(){skipReady=true;setMode("play",{fresh:true});return "partie"})()`, `(function(){if(game.turn===myColor)playUser(game.moves()[0]);return "coup"})()`, `(function(){resignGame();resignGame();return "abandon "+(resigned!==null)})()`, FERMER, A.clic("#tab-edit")]],
  ["lecon-puis-analyser", "Dans une lecon, appui sur l'onglet Analyser", [A.ecran("debut"), A.clic("#tab-edit")]],
  ["sprint-puis-analyser", "Un sprint tourne, appui sur l'onglet Analyser", [A.ecran("puzzles"), A.clic("#cardSolveSprint"), A.clic("#readyStart"), A.clic("#tab-edit")]],
  ["coordonnees-puis-analyser", "Une seance de coordonnees tourne, appui sur l'onglet Analyser", [A.ecran("puzzles"), A.clic("#cardSolveCoord"), A.clic("#readyStart"), A.clic("#tab-edit")]],
  ["preferences-puis-retour-sprint", "Ecran du sprint, Preferences par le menu, puis bouton Retour du navigateur", [A.ecran("puzzles"), A.clic("#cardSolveSprint"), A.ecran("prefs"), A.retour()]],
  ["accueil-puis-sprint-rejouer", "Sprint ouvert depuis l'accueil (bouton « Rejouer » d'un bilan) : mise en page", [A.ecran("home"), A.ecran("train")]]
];
async function scenes(cote, capt) {
  for (const [nom, titre, pas] of SCENES) {
    const P = await page(cote, "fr", 1795780800000, {});
    try {
      const res = [];
      for (const js of pas) res.push(await P.agir(js, 1200));
      const v = await P.visibles();
      await dodo(300);
      const f = path.join(capt, cote + "-" + nom + ".png");
      await P.c.capture(f);
      console.log([titre, "    actions : " + res.join(" ; "),
        "    ecran « " + v.mode + " », blocs a l'ecran : " + v.blocs.join(", ") + " ; onglets allumes : " + v.onglets.join(", ") +
        " ; sprint en cours : " + (v.sprint ? "oui" : "non") + " ; coordonnees en cours : " + (v.coord ? "oui" : "non") + " ; mise en page : " + v.plateau + " ; bandeau de fin a l'ecran : " + (v.fin ? "oui" : "non"),
        "    capture : " + f].join(String.fromCharCode(10)));
    } finally { await P.fermer(); }
  }
}

(async () => {
  const sA = await serveur(PORT);
  let ko = 0, ok = 0;
  try {
    if (QUOI === "exercices") {
      for (const lang of process.env.LANGUES ? process.env.LANGUES.split(",") : ["fr", "en"]) {
        const r = await exercices(lang);
        if (!r.ecarts.length) { ok++; console.log("OK    " + lang + " : " + r.pas + " pas identiques, dont " + r.joues + " coups d'exercice ; a la fin " + JSON.stringify(r.finis)); }
        else { ko++; for (const e of r.ecarts) console.log("ECART " + lang + " au pas " + e.pas + " « " + e.nom + " » : " + e.action + String.fromCharCode(10) + "    " + e.details.join(String.fromCharCode(10) + "    ")); }
      }
      console.log(String.fromCharCode(10) + "Exercices : " + ok + " parcours identiques, " + ko + " avec ecart");
    } else if (QUOI === "scenes") {
      const capt = path.resolve(process.argv[4] || "."); fs.mkdirSync(capt, { recursive: true });
      await scenes(process.argv[5] || "avant", capt);
    } else if (QUOI === "anomalies") {
      const cote = process.argv[4] || "avant";
      const res = await matrice([cote], "fr");
      let n = 0;
      for (const l of res) { const a = anomalie(l, l.etats[0]); if (a.length) { n++; console.log(l.de.padEnd(10) + " -> " + l.vers.padEnd(10) + " : " + a.join(" ; ")); } }
      console.log("\n" + n + " passage(s) anormaux sur " + res.length + " (" + cote + ")");
    } else if (QUOI === "matrice") {
      const res = await matrice(["avant", "apres"], "fr");
      for (const l of res) {
        if (l.empreintes[0] === l.empreintes[1]) ok++;
        else { ko++; console.log("ECART " + l.de + " -> " + l.vers + "\n    " + (l.ecart || []).join("\n    ")); }
      }
      console.log("\nMatrice : " + ok + " passages identiques, " + ko + " ecart(s) sur " + res.length);
    } else if (QUOI === "visite") {
      const capt = process.argv[4] ? path.resolve(process.argv[4]) : fs.mkdtempSync(path.join(require("os").tmpdir(), "aiguillage-"));
      fs.mkdirSync(capt, { recursive: true });
      for (const lang of process.env.LANGUES ? process.env.LANGUES.split(",") : LANGUES) {
        const res = await visite(lang, capt);
        for (const e of res) {
          const bon = e.memeAction && !e.ecart.length && !e.erreurs && e.pixels === 0;
          if (bon) ok++; else { ko++; console.log("ECART " + lang + " « " + e.nom + " » (" + e.action + ") : " + (e.erreurs ? "erreurs " + e.erreurs + " ; " : "") + e.pixels + " pixel(s)\n    " + e.ecart.join("\n    ")); }
        }
        console.log(lang + " : " + res.length + " etapes (" + res.map(e => e.mode).join(" ") + ")");
      }
      console.log("\nVisite : " + ok + " etapes identiques (etat complet et capture au pixel pres), " + ko + " ecart(s). Captures : " + capt);
    } else {
      const graines = (process.argv[4] || "1,2,3").split(",").map(Number), pas = +(process.argv[5] || 150);
      for (const g of graines) {
        const lang = LANGUES[g % LANGUES.length], anim = g % 2 === 1;
        const { ecart, journal } = await marche(g, pas, lang, anim);
        if (!ecart) { ok++; console.log("OK    graine " + g + " (" + lang + (anim ? ", animations" : "") + ") : " + journal.length + " pas identiques"); if (process.env.JOURNAL) console.log("      " + journal.join("\n      ")); }
        else { ko++; console.log("ECART graine " + g + " (" + lang + (anim ? ", animations" : "") + ") au pas " + ecart.pas + " : " + ecart.action + "\n      derniers pas : " + journal.slice(-8).join(" ; ") + "\n    " + ecart.details.join("\n    ")); }
      }
      console.log("\nMarches : " + ok + " identiques, " + ko + " avec ecart");
    }
  } finally { sA.close(); }
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
