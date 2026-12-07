#!/usr/bin/env node
/* Banc de captures de la refonte UI/UX (2026-12-06, etape 1 du plan valide
   par Alexandre, design/refonte-ui/analyse-6-12.md).

   Il ouvre le site construit (node build_site.js, puis site/) dans le Chrome
   sans fenetre, passe chaque ecran et chacun de ses etats, a plusieurs
   largeurs et en plusieurs langues, et produit :
   - une capture PNG par etat, largeur et langue ;
   - un releve JSON par capture (tailles de texte, couleurs, boutons, cadres
     imbriques, debordements, pictos pleins ou en trait) : les chiffres de
     l'audit viennent de la, jamais de suppositions ;
   - une planche HTML par famille d'ecrans, et un sommaire.

   Usage :
     node mesure_planche_ui.js [--sortie=dossier] [--largeurs=360,768,1280]
                               [--langues=fr,de] [--familles=jouer,resoudre]
                               [--scenes=mot] [--sombre] [--style=essai.css] [--echelle=2]
                               [--scenes-de=fichier.js] [--mesure=releve.js]
     node mesure_planche_ui.js --comparer=<dossier d'avant> [--sortie=dossier d'apres]

   Par defaut : sortie dans design/refonte-ui/captures/avant, 360, 768 et
   1 280 px, francais et allemand, toutes les familles.

   --style : une feuille de style d'essai, posee apres celles du site dans
   le Chrome du banc seulement (maquettes des pistes et des principes, etape
   4). Le site n'est pas touche.

   --scenes-de : un fichier qui ajoute ses propres familles de scenes
   (module.exports = (S, PARTIE) => ({ famille: { titre, scenes } })). Seules
   ces familles passent alors, sauf --familles. Sert aux avant/apres des
   principes (design/refonte-ui/principes/scenes.js).

   --comparer : compare au pixel pres chaque PNG des deux dossiers et ecrit
   comparaison.html (les captures qui different, cote a cote, avec le nombre
   de pixels changes). C'est l'outil des etapes 5 et suivantes : « le systeme
   est branche sans changement visible » veut dire 0 pixel change partout.

   Rien ne part sur Internet. Les etats qui demandent le serveur (compte,
   classes, tournois, parties en direct) passent par serveur_local.js, lance
   ici sur un port libre : sa base est en memoire et disparait a l'arret.
   Le compte « Camille » cree pour les captures n'existe que la. Toute
   adresse qui n'est pas localhost est bloquee dans Chrome.

   Pour que deux passages donnent les memes pixels, tout ce qui depend de
   l'instant est fige avant le premier script de la page, comme dans
   mesure_aiguillage.js : hasard a graine fixe, horloge et minuteurs avances
   par l'outil, animations a duree nulle, moteur d'analyse (Worker) muet,
   service hors ligne non inscrit.

   Ce n'est pas un test de la suite : il lui faut le Chrome sans fenetre.
   Un seul Chrome a la fois (le PC sert aussi aux autres sessions). */
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");

const ARGS = {};
for (const a of process.argv.slice(2)) { const m = /^--([a-z-]+)(?:=(.*))?$/.exec(a); if (m) ARGS[m[1]] = m[2] === undefined ? true : m[2]; }
const RACINE_DEPOT = path.join(__dirname, "..");
const SORTIE = path.resolve(ARGS.sortie || path.join(RACINE_DEPOT, "design", "refonte-ui", "captures", "avant"));
const LARGEURS = (ARGS.largeurs || "360,768,1280").split(",").map(Number);
const LANGUES = (ARGS.langues || "fr,de").split(",");
const HAUTEUR = { 360: 740, 768: 1024, 1280: 800 };
/* Une capture couvre au plus ce nombre d'ecrans de haut : au-dela, la planche
   devient illisible et rien de nouveau n'apparait (listes longues). */
const ECRANS_MAX = 3;
const dodo = ms => new Promise(r => setTimeout(r, ms));
/* Mercredi 2 decembre 2026, 10 h a Paris : un jour sans tournoi. */
const T0 = Date.UTC(2026, 11, 2, 9, 0, 0);

/* ---------- Ce qui est pose avant tout script de la page ---------- */
const PREPARER = `(function(){
  if(window.__pl)return;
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
  try{if(navigator.serviceWorker)navigator.serviceWorker.register=()=>new Promise(()=>{});}catch(e){}
  try{Object.defineProperty(window,"Notification",{value:undefined,configurable:true});}catch(e){}
  window.Worker=class{constructor(){this.onmessage=null;}postMessage(){}terminate(){}addEventListener(){}removeEventListener(){}};
  try{if(!localStorage.getItem("chang64:prefs"))localStorage.setItem("chang64:prefs",JSON.stringify({anim:false}));}catch(e){}
  const anime=Element.prototype.animate;
  if(anime)Element.prototype.animate=function(k,o){const p=typeof o==="number"?{duration:1}:Object.assign({},o,{duration:1,delay:0});return anime.call(this,k,p);};
  document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.id="__fige";
    s.textContent="*,*::before,*::after{animation-duration:1ms!important;animation-delay:0s!important;transition-duration:1ms!important;transition-delay:0s!important;scroll-behavior:auto!important;caret-color:transparent!important}#footDate{visibility:hidden!important}";document.head.appendChild(s);});
  let vol=0;const vraiFetch=window.fetch.bind(window);
  const fin=()=>{vraiST(()=>{vol--;},0);};
  window.fetch=function(){vol++;return vraiFetch.apply(this,arguments).then(r=>{
    for(const m of ["json","text","arrayBuffer","blob"]){const o=r[m].bind(r);r[m]=function(){vol++;return o().then(v=>{fin();return v;},e=>{fin();throw e;});};}
    fin();return r;},e=>{fin();throw e;});};
  const net=o=>o&&typeof o==="object"?Object.assign({},o,{behavior:"instant"}):o;
  for(const n of ["scrollTo","scrollBy","scroll"]){const f=window[n];window[n]=function(a,b){return arguments.length>1?f.call(window,a,b):f.call(window,net(a));};
    const g=Element.prototype[n];Element.prototype[n]=function(a,b){return arguments.length>1?g.call(this,a,b):g.call(this,net(a));};}
  {const g=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(a){return g.call(this,net(a));};}
  const erreurs=[];
  addEventListener("error",e=>{const m=String(e.message||(e.target&&e.target.src)||e);if(!/cloudflareinsights/.test(m))erreurs.push(m)},true);
  addEventListener("unhandledrejection",e=>{erreurs.push("promesse : "+String(e.reason&&e.reason.message||e.reason))});
  const pause=()=>new Promise(r=>vraiST(r,0)),image=()=>new Promise(r=>vraiRAF(()=>r()));
  async function avancer(ms){
    const fin=maintenant+ms;let garde=0;
    for(;;){
      for(let i=0;i<300&&vol>0;i++)await new Promise(r=>vraiST(r,10));
      let p=null;for(const x of file.values())if(x.t<=fin&&(!p||x.t<p.t||(x.t===p.t&&x.id<p.id)))p=x;
      if(!p||++garde>4000)break;
      maintenant=Math.max(maintenant,p.t);
      if(p.rep)p.t=maintenant+p.rep;else file.delete(p.id);
      try{typeof p.f==="function"?p.f.apply(window,p.args):0;}catch(e){erreurs.push("minuteur : "+(e&&e.message||e));}
      await pause();
    }
    maintenant=fin;
    await pause();await image();await image();await pause();
    for(let i=0;i<300&&vol>0;i++)await new Promise(r=>vraiST(r,10));
    try{await document.fonts.ready;}catch(e){}
    await pause();
  }
  window.__pl={avancer,erreurs};
})();`;

/* ---------- Le releve, evalue dans la page ----------
   Seuls les elements visibles comptent. Un « cadre » est un element dont les
   quatre bords sont traces, ou qui porte une ombre : c'est ce que l'oeil lit
   comme une boite. */
const RELEVE = `(function(){
  const L=innerWidth,vu=e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;const s=getComputedStyle(e);return s.visibility!=="hidden"&&s.display!=="none"&&+s.opacity>0.05;};
  const nom=e=>{if(e.id)return "#"+e.id;let c=typeof e.className==="string"?e.className.trim().split(/\\s+/).filter(Boolean).slice(0,2).join("."):"";let p=e.parentElement,pid="";while(p&&!pid){if(p.id)pid="#"+p.id;p=p.parentElement;}return (pid?pid+" ":"")+e.localName+(c?"."+c:"");};
  const tous=[...document.body.querySelectorAll("*")].filter(e=>!/^(script|style|noscript|template|br)$/.test(e.localName)&&!e.closest("svg *")&&!e.closest(".board-frame,#heroBoard,.sq"));
  const visibles=tous.filter(vu);
  const o={largeur:L,hauteur:document.documentElement.scrollHeight,debordePage:document.documentElement.scrollWidth>L+1?document.documentElement.scrollWidth:0};
  /* Tailles de texte : elements qui portent eux-memes du texte. */
  const tailles={},familles={},graisses={},couleursTexte={},fonds={};
  const aTexte=e=>[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim());
  for(const e of visibles){
    const s=getComputedStyle(e);
    if(aTexte(e)){
      const t=s.fontSize;tailles[t]=(tailles[t]||0)+1;
      const f=s.fontFamily.split(",")[0].replace(/["']/g,"").trim();familles[f]=(familles[f]||0)+1;
      graisses[s.fontWeight]=(graisses[s.fontWeight]||0)+1;
      couleursTexte[s.color]=(couleursTexte[s.color]||0)+1;
    }
    if(s.backgroundColor!=="rgba(0, 0, 0, 0)"&&s.backgroundColor!=="transparent")fonds[s.backgroundColor]=(fonds[s.backgroundColor]||0)+1;
  }
  o.tailles=tailles;o.familles=familles;o.graisses=graisses;o.couleursTexte=couleursTexte;o.fonds=fonds;
  /* Boutons : signature visuelle (hauteur, rayon, taille, graisse, fond, bord). */
  const btn=visibles.filter(e=>e.matches('button,[role="button"],a.btn,a[class*="btn"],input[type="button"],input[type="submit"],.chip,summary'));
  const sig={};
  o.boutons=[];
  for(const e of btn){
    const s=getComputedStyle(e),r=e.getBoundingClientRect();
    const bord=s.borderTopWidth!=="0px"&&s.borderTopStyle!=="none"?s.borderTopWidth+" "+s.borderTopColor:"aucun";
    const k=[Math.round(r.height)+"px","rayon "+s.borderTopLeftRadius,s.fontSize,s.fontWeight,"fond "+s.backgroundColor+(s.backgroundImage!=="none"?" + degrade":""),"bord "+bord].join(" | ");
    (sig[k]=sig[k]||[]).push(nom(e));e.__sig=k;
    /* Libelle coupe ou sur plusieurs lignes alors qu'il est court. */
    const lh=parseFloat(s.lineHeight)||parseFloat(s.fontSize)*1.25;
    const txt=(e.innerText||"").trim();
    if(txt&&e.scrollWidth>e.clientWidth+1&&s.overflowX!=="visible")o.boutons.push({quoi:"libelle coupe",el:nom(e),txt:txt.slice(0,40)});
    else if(txt&&!/\\n/.test(txt)&&r.width>60&&txt.length<40&&e.querySelectorAll("*").length<3&&r.height>lh*2.2+parseFloat(s.paddingTop)+parseFloat(s.paddingBottom))o.boutons.push({quoi:"libelle sur deux lignes",el:nom(e),txt:txt.slice(0,40)});
  }
  o.signaturesBoutons=Object.entries(sig).map(([k,v])=>({k,n:v.length,ex:v.slice(0,4)})).sort((a,b)=>b.n-a.n);
  /* Cadres imbriques. */
  const cadre=e=>{const s=getComputedStyle(e);const b=["Top","Right","Bottom","Left"].every(c=>parseFloat(s["border"+c+"Width"])>0&&s["border"+c+"Style"]!=="none"&&!/rgba\\(\\d+, \\d+, \\d+, 0\\)/.test(s["border"+c+"Color"]));return b||s.boxShadow!=="none";};
  const cadres=visibles.filter(e=>!e.matches("button,input,select,textarea,a,label,summary,.sq,.sq *,svg,img")&&e.getBoundingClientRect().width>40&&cadre(e));
  const prof=e=>{let n=0,p=e.parentElement;while(p){if(cadres.includes(p))n++;p=p.parentElement;}return n;};
  o.cadres=cadres.length;o.ombres=cadres.filter(e=>getComputedStyle(e).boxShadow!=="none").length;
  o.imbriques=cadres.map(e=>({el:nom(e),niveau:prof(e)+1})).filter(x=>x.niveau>=3).slice(0,12);
  o.niveauMax=cadres.reduce((m,e)=>Math.max(m,prof(e)+1),0);
  /* Debordements : elements qui sortent de l'ecran sans conteneur qui les coupe. */
  const coupe=e=>{let p=e.parentElement;while(p&&p!==document.body){const s=getComputedStyle(p);if(s.overflowX!=="visible"||s.position==="fixed")return true;p=p.parentElement;}return false;};
  o.debordements=visibles.filter(e=>{const r=e.getBoundingClientRect();return (r.right>L+1||r.left<-1)&&r.right>0&&r.left<L&&r.width<L*3&&!coupe(e)&&!e.closest(".skiplink,.visually-hidden,.sr-only")&&getComputedStyle(e).position!=="fixed";}).slice(0,10).map(e=>{const r=e.getBoundingClientRect();return {el:nom(e),gauche:Math.round(r.left),droite:Math.round(r.right)};});
  /* Textes qui sortent de leur boite (ellipse ou coupure). */
  o.textesCoupes=visibles.filter(e=>aTexte(e)&&!e.closest(".visually-hidden,.sr-only,.skiplink")&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&getComputedStyle(e).overflowX!=="visible").slice(0,10).map(e=>({el:nom(e),txt:(e.innerText||"").trim().slice(0,40)}));
  /* Pictos : en trait (stroke) ou pleins (fill). */
  const pictos={trait:0,plein:0,mixte:0},exPlein=[];
  for(const s of document.querySelectorAll("svg")){if(!vu(s))continue;const r=s.getBoundingClientRect();if(r.width>48||s.closest("#board,.board,.mini-board,.sq"))continue;
    const fils=[...s.querySelectorAll("path,circle,rect,line,polyline,polygon,ellipse")];if(!fils.length)continue;
    let t=0,p=0;for(const f of fils){const cs=getComputedStyle(f);if(cs.stroke!=="none"&&parseFloat(cs.strokeWidth)>0&&(cs.fill==="none"||cs.fillOpacity==="0"))t++;else if(cs.fill!=="none")p++;}
    if(t&&!p)pictos.trait++;else if(p&&!t){pictos.plein++;const b=s.closest("button,a,[role=button],li,div");if(exPlein.length<8&&b)exPlein.push(nom(b));}else pictos.mixte++;}
  o.pictos=pictos;o.pictosPleins=exPlein;
  /* Couleurs ecrites dans l'attribut style (en dur dans le programme). */
  o.stylesEnLigne=visibles.filter(e=>/(#[0-9a-f]{3,8}|rgb)/i.test(e.getAttribute("style")||"")).slice(0,8).map(e=>({el:nom(e),style:(e.getAttribute("style")||"").slice(0,80)}));
  o.titres=[...document.querySelectorAll("h1,h2,h3,h4")].filter(vu).slice(0,14).map(e=>{const s=getComputedStyle(e);return {n:e.localName,taille:s.fontSize,graisse:s.fontWeight,police:s.fontFamily.split(",")[0].replace(/["']/g,""),txt:(e.innerText||"").trim().slice(0,40)};});
  /* Pictos du menu : une ligne par entree visible, en trait ou plein, et
     une empreinte du dessin pour reperer deux entrees au meme picto. */
  const tiroir=document.getElementById("menuTiroir");
  if(tiroir&&vu(tiroir)){
    o.pictosMenu=[...tiroir.querySelectorAll("button,a,[role=button]")].filter(vu).map(b=>{const g=b.querySelector("svg");if(!g)return null;
      const fils=[...g.querySelectorAll("path,circle,rect,line,polyline,polygon,ellipse")];let t=0,p=0;
      for(const f of fils){const cs=getComputedStyle(f);if(cs.stroke!=="none"&&parseFloat(cs.strokeWidth)>0&&(cs.fill==="none"||cs.fillOpacity==="0"))t++;else if(cs.fill!=="none")p++;}
      const d=g.innerHTML.replace(/\\s+/g," ");let h=0;for(let i=0;i<d.length;i++)h=(h*31+d.charCodeAt(i))|0;
      return {libelle:(b.innerText||b.getAttribute("aria-label")||"").trim().split("\\n")[0].slice(0,40),sorte:t&&!p?"trait":p&&!t?"plein":"mixte",dessin:(h>>>0).toString(36)};}).filter(Boolean);
  }
  /* Position de chaque bouton, cadre et texte (coordonnees de la page) :
     la planche annotee de l'audit s'en sert pour entourer ce dont elle parle. */
  const pos=e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top+scrollY),Math.round(r.width),Math.round(r.height)];};
  o.elements=[].concat(btn.map(e=>({el:nom(e),sorte:"bouton",r:pos(e),sig:e.__sig,txt:(e.innerText||"").trim().slice(0,30)})),
    cadres.map(e=>({el:nom(e),sorte:"cadre",r:pos(e),niveau:prof(e)+1})),
    visibles.filter(aTexte).slice(0,700).map(e=>({el:nom(e),sorte:"texte",r:pos(e),taille:getComputedStyle(e).fontSize,txt:(e.innerText||"").trim().slice(0,30)})));
  /* Petits textes (lot 11, 7/12, alerte « Very small text » de WAVE) : tout
     texte visible sous 11 points, sans limite de nombre, avec la classe de
     l'element et celles de ses deux parents pour retrouver la regle. */
  const cl=e=>e?(e.id?"#"+e.id:"")+(typeof e.className==="string"&&e.className.trim()?"."+e.className.trim().split(/\\s+/).join("."):""):"";
  o.petits=visibles.filter(e=>aTexte(e)&&parseFloat(getComputedStyle(e).fontSize)<11).map(e=>({el:nom(e),tag:e.localName,cl:cl(e),p1:cl(e.parentElement),p2:cl(e.parentElement&&e.parentElement.parentElement),taille:getComputedStyle(e).fontSize,txt:(e.innerText||"").trim().replace(/\\s+/g," ").slice(0,40),r:pos(e),sr:!!e.closest(".visually-hidden,.sr-only,.skiplink")}));
  o.defilement=Math.round(scrollY);
  o.erreurs=window.__pl?window.__pl.erreurs.slice():[];
  return JSON.stringify(o);
})()`;

/* Pictos du menu : chacun est dessine a part sur une petite toile, et l'on
   compte la part de la surface encree. Les pictos Phosphor « en trait »
   (regular) encrent environ un quart de leur carre, les « pleins » (fill)
   plus de la moitie : c'est ce qui separe les deux sortes que l'oeil voit,
   meme si les deux sont ecrits avec fill="currentColor". Deux entrees au
   meme dessin ont la meme empreinte. */
const PICTOS_MENU = `(async function(){
  const t=document.getElementById("menuTiroir");if(!t)return null;
  const vu=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=="hidden";};
  const l=[...t.querySelectorAll("button,a,[role=button]")].filter(vu).map(b=>({b,g:b.querySelector("svg")})).filter(x=>x.g);
  const out=[];
  for(const {b,g} of l){
    const c=g.cloneNode(true);c.setAttribute("width","64");c.setAttribute("height","64");c.setAttribute("xmlns","http://www.w3.org/2000/svg");c.style.color="#000";
    for(const e of c.querySelectorAll("[fill='currentColor']"))e.setAttribute("fill","#000");if(c.getAttribute("fill")==="currentColor")c.setAttribute("fill","#000");
    for(const e of c.querySelectorAll("[stroke='currentColor']"))e.setAttribute("stroke","#000");if(c.getAttribute("stroke")==="currentColor")c.setAttribute("stroke","#000");
    const src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(c.outerHTML);
    let encre=null;
    try{const im=new Image();await new Promise((ok,ko)=>{im.onload=ok;im.onerror=ko;im.src=src;});
      const cv=document.createElement("canvas");cv.width=cv.height=64;const x=cv.getContext("2d");x.drawImage(im,0,0,64,64);
      const d=x.getImageData(0,0,64,64).data;let n=0,minx=64,miny=64,maxx=0,maxy=0;
      for(let i=0;i<64*64;i++)if(d[i*4+3]>128){n++;const px=i%64,py=(i/64)|0;minx=Math.min(minx,px);maxx=Math.max(maxx,px);miny=Math.min(miny,py);maxy=Math.max(maxy,py);}
      const aire=Math.max(1,(maxx-minx+1)*(maxy-miny+1));encre=Math.round(100*n/aire);}catch(e){}
    const d=g.innerHTML.replace(/\\s+/g," ");let h=0;for(let i=0;i<d.length;i++)h=(h*31+d.charCodeAt(i))|0;
    const lib=[...b.querySelectorAll("span")].map(s=>s.textContent.trim()).filter(Boolean)[0]||(b.getAttribute("aria-label")||"").trim();
    out.push({libelle:lib.slice(0,40),encre,sorte:encre===null?"?":encre>=45?"plein":"trait",dessin:(h>>>0).toString(36)});
  }
  return JSON.stringify(out);
})()`;

/* ---------- Petits outils pour ecrire les scenes ---------- */
const S = {
  ecran: (m, o) => `setMode(${JSON.stringify(m)}${o ? "," + JSON.stringify(o) : ""})`,
  clic: sel => `(function(){const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error("absent ${sel.replace(/"/g, "'")}");e.click();})()`,
  vue: v => `(menuOuvrir(),menuVue(${JSON.stringify(v)}))`,
  echap: `document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))`,
  bas: `window.scrollTo(0,document.documentElement.scrollHeight)`,
  /* Ferme les fenetres « Felicitations » (badge gagne) qui s'empilent. */
  fermerBravo: `(function(){for(let i=0;i<12;i++){const b=document.getElementById("bravo");if(b&&!b.hidden&&getComputedStyle(b).display!=="none"){const k=document.getElementById("bravoOk");if(!k)break;k.click();}else break;}})()`,
  /* Un coup de la solution de l'exercice a l'ecran, ou un mauvais coup. */
  exo: bon => `(function(){const l=game.moves(),sol=currentSolutions().map(x=>game.uci(x));const m=${bon}?l.find(x=>sol.includes(game.uci(x))):l.find(x=>!sol.includes(game.uci(x)));if(!m)throw new Error("pas de coup");tryPuzzleMove(m);})()`,
  /* Un coup en partie contre l'ordinateur, par sa notation. */
  coup: san => `(function(){const m=game.moves().find(x=>game.san(x)===${JSON.stringify(san)})||game.moves()[0];playUser(m);})()`
};
const PARTIE = [[`colorMode="w";myColor=W;skipReady=true;${S.ecran("play", { fresh: true })}`, 800], [S.coup("e4"), 2500], [S.coup("Nf3"), 2500], [S.coup("Bc4"), 2500], [S.coup("c3"), 2500]];

/* ---------- Les scenes, par famille ----------
   [nom de fichier, titre, profil, etapes, options]
   profil : "neuf" (premiere visite), "habitue" (progression, parties),
            "membre" (habitue + compte sur le serveur local)
   etape  : [code JS, ms a avancer ensuite] ou code seul (1 500 ms)
   options: { page: adresse (pages editoriales), entier: capture jusqu'a
              ECRANS_MAX ecrans, coupe: adresses bloquees (etat d'erreur),
              brut: capture sans laisser retomber la page (chargement) } */
const FAMILLES = {
  "accueil-navigation": {
    titre: "Accueil, en-tete, menu et pied de page",
    scenes: [
      ["accueil-neuf", "Accueil, premiere visite", "neuf", [], { entier: true }],
      ["accueil-habitue", "Accueil, joueur habitue", "habitue", [], { entier: true }],
      ["accueil-membre", "Accueil, membre connecte", "membre", [], { entier: true }],
      ["pied-de-page", "Pied de page", "habitue", [S.bas]],
      ["menu-neuf", "Menu ouvert, premiere visite", "neuf", [S.clic("#btnMenu")], { entier: true }],
      ["menu-membre", "Menu ouvert, membre", "membre", [S.clic("#btnMenu")], { entier: true }],
      ["menu-stats", "Menu : Statistiques", "habitue", [S.vue("stats")], { entier: true }],
      ["menu-badges", "Menu : Medailles", "habitue", [S.vue("badges")], { entier: true }],
      ["menu-nouveautes", "Menu : Nouveautes", "habitue", [S.vue("nouveautes")], { entier: true }],
      ["menu-objectif", "Menu : Objectif du jour", "habitue", [S.vue("objectif")]],
      ["menu-langues", "Menu : Langues", "habitue", [S.vue("langues")]],
      ["menu-app", "Menu : Application et notifications", "habitue", [S.vue("app")]],
      ["menu-defis", "Menu : Defis", "habitue", [S.vue("defis")]],
      ["menu-inviter", "Menu : Inviter", "habitue", [S.vue("inviter")]],
      ["menu-transfert", "Menu : Transfert", "habitue", [S.vue("transfert")]],
      ["menu-reset", "Menu : Tout effacer", "habitue", [S.vue("reset")]],
      ["preferences", "Preferences", "habitue", [S.ecran("prefs")], { entier: true }],
      ["legal", "Mentions legales et confidentialite", "habitue", [S.ecran("legal")]],
      ["calendrier", "Calendrier et gels", "habitue", [S.ecran("calendar")], { entier: true }]
    ]
  },
  "jouer": {
    titre: "Jouer (ordinateur, ami, en ligne, correspondance)",
    scenes: [
      ["onglet-jouer", "Onglet Jouer", "habitue", [S.clic("#tab-jouer")], { entier: true }],
      ["onglet-jouer-membre", "Onglet Jouer, membre", "membre", [S.clic("#tab-jouer")], { entier: true }],
      ["ordi-reglages", "Contre l'ordinateur : avant de commencer", "habitue", [S.ecran("play", { fresh: true })]],
      ["ordi-partie", "Partie en cours contre l'ordinateur", "habitue", PARTIE],
      ["ordi-partie-bas", "Partie en cours, sous l'echiquier", "habitue", [...PARTIE, S.bas]],
      ["ordi-promotion", "Fenetre de promotion", "habitue", [...PARTIE, `askPromo([Q,R,BI,N].map(p=>({promo:p})),()=>{})`]],
      ["ordi-fin", "Partie finie (abandon)", "habitue", [...PARTIE, `resignGame();resignGame()`, [S.fermerBravo, 500]]],
      ["ordi-revue", "Revue de la partie", "habitue", [...PARTIE, `resignGame();resignGame()`, S.fermerBravo, S.clic("#resultAnalyse"), S.fermerBravo]],
      ["ami", "Contre un ami", "habitue", [S.ecran("friend")], { entier: true }],
      ["ami-membre", "Contre un ami, membre", "membre", [S.ecran("friend")], { entier: true }],
      ["ami-sans-compte", "Contre un ami : sans compte", "habitue", [S.ecran("friend"), `amiModeRegler("direct")`, S.clic("#btnAmiSansCompte")], { entier: true }],
      ["en-ligne-erreur", "Jouer en ligne, serveur injoignable", "membre", [S.clic("#tab-jouer"), S.clic("#jouerEnLigne")], { coupe: ["*/api/partie/*"] }]
    ]
  },
  "resoudre": {
    titre: "Resoudre (exercices, du jour, sprint, coordonnees, finales, motifs, erreurs)",
    scenes: [
      ["menu-resoudre", "Onglet Resoudre", "habitue", [S.clic("#tab-puzzles")], { entier: true }],
      ["exercice", "Un exercice", "habitue", [S.ecran("puzzles", { screen: "puzzles" })]],
      ["exercice-rate", "Exercice rate", "habitue", [S.ecran("puzzles", { screen: "puzzles" }), S.exo(false)]],
      ["exercice-reussi", "Exercice reussi", "habitue", [S.ecran("puzzles", { screen: "puzzles" }), S.exo(true), [S.fermerBravo, 800]]],
      ["exercice-du-jour", "Exercice du jour", "habitue", [S.ecran("puzzles", { screen: "daily" })]],
      ["exercice-du-jour-reussi", "Exercice du jour reussi", "habitue", [S.ecran("puzzles", { screen: "daily" }), S.exo(true), [S.fermerBravo, 800]], { entier: true }],
      ["sprint", "Chang Sprint, avant le depart", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveSprint")]],
      ["coordonnees", "Coordonnees", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveCoord")]],
      ["finales", "Finales", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveEndgames")], { entier: true }],
      ["motifs", "Motifs", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveMotifs")], { entier: true }],
      ["erreurs", "Erreurs a revoir (vide)", "habitue", [S.ecran("puzzles", { screen: "mistakes" })], { entier: true }],
      ["duel", "Duel d'exercices", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveDuel")], { entier: true }],
      ["exercice-medaille", "Fenetre Felicitations (premiere medaille)", "neuf", [S.ecran("puzzles", { screen: "puzzles" }), S.exo(true)], { bravo: true }],
      ["exercices-erreur", "Exercices, reseau coupe", "neuf", [[S.ecran("puzzles", { screen: "puzzles" }), 0]], { brut: true, coupe: ["*/data/level-*"] }]
    ]
  },
  "apprendre": {
    titre: "Apprendre (chemin, lecons, boss)",
    scenes: [
      ["apprendre-neuf", "Onglet Apprendre, premiere visite", "neuf", [S.clic("#tab-apprendre"), 2500], { entier: true }],
      ["apprendre-habitue", "Onglet Apprendre, en cours de chemin", "habitue", [S.clic("#tab-apprendre"), 2500], { entier: true }],
      ["apprendre-chapitre", "Un chapitre ouvert", "habitue", [[S.clic("#tab-apprendre"), 2500], `document.querySelector("#apChemin .ap-chap").click()`], { entier: true }],
      ["lecon-debut", "Lecon (debut)", "neuf", [S.ecran("debut")], { entier: true }]
    ]
  },
  "analyser": {
    titre: "Analyser, editeur, parties",
    scenes: [
      ["analyser", "Onglet Analyser", "habitue", [S.clic("#tab-edit")], { entier: true }],
      ["editeur", "Editeur de position", "habitue", [S.ecran("edit")], { entier: true }],
      ["analyse", "Analyse d'une position", "habitue", [S.ecran("edit"), S.clic("#editAnalyse")], { entier: true }],
      ["parties", "Tes parties", "habitue", [S.ecran("parties")], { entier: true }],
      ["charger", "Charger une partie", "habitue", [S.ecran("charger")], { entier: true }],
      ["explorer", "Explorer", "habitue", [S.clic("#tab-explore")], { entier: true }],
      ["entrainement", "Entrainement (train)", "habitue", [S.ecran("train")], { entier: true }]
    ]
  },
  "compte-social": {
    titre: "Compte, membres, classes, tournois",
    scenes: [
      ["compte-invite", "Mon compte, sans compte", "habitue", [S.vue("compte")], { entier: true }],
      ["compte-membre", "Mon compte, membre", "membre", [S.vue("compte")], { entier: true }],
      ["joueurs", "Meilleurs joueurs", "membre", [S.vue("joueurs")], { entier: true }],
      ["defis-membres", "Duels entre membres", "membre", [S.vue("defisMembres")], { entier: true }],
      ["classes", "Mes classes et clubs", "membre", [S.clic("#btnMenu"), S.clic("#menuClassesLigne")], { entier: true }],
      ["tournois", "Mes tournois", "membre", [S.clic("#btnMenu"), S.clic("#menuTournoisLigne")], { entier: true }],
      ["amis", "Mes amis", "membre", [S.clic("#btnMenu"), S.clic("#menuAmisLigne")], { entier: true }],
      ["invitation-compte", "Invitation a creer un compte", "habitue", [[`localStorage.removeItem("chang64:compteInvite");cpiProposer()`, 6000]], { bravo: true }],
      ["compte-erreur", "Mon compte, serveur injoignable", "membre", [S.vue("compte")], { coupe: ["*/api/*"] }]
    ]
  },
  "medailles": {
    titre: "Medailles (toutes, gagnees) et rangee du menu",
    scenes: [
      ["toutes-les-medailles", "Toutes les medailles, gagnees, avec leur nom", "habitue", [[`bxCharger().then(()=>{const ids=Object.keys(bxMedailles).filter(k=>k!=="_licence");
        document.body.innerHTML='<div id="plancheMedailles" style="display:grid;grid-template-columns:repeat(8,1fr);gap:10px 6px;padding:14px;background:#151b1b;color:#d8dcd8;font:12px/1.3 Archivo,sans-serif">'+ids.map(id=>'<div style="text-align:center"><div style="width:120px;height:120px;margin:0 auto">'+bxMedaille(id,true)+'</div><div style="margin-top:4px">'+(bxTextes&&bxTextes[id]?bxTextes[id][0]:id)+'</div><div style="opacity:.45;font-size:10px">'+id+'</div></div>').join("")+'</div>';
        document.body.style.background="#151b1b";})`, 2000]], { entier: true, ecrans: 40, largeurs: [1280], langues: ["fr"] }],
      ["medailles-menu", "Medailles dans le menu", "membre", [S.vue("badges")], { entier: true }]
    ]
  },
  "editorial": {
    titre: "Pages editoriales",
    scenes: [
      ["ouvertures-index", "Ouvertures : la liste", "neuf", [], { page: "/fr/ouvertures/", entier: true }],
      ["ouverture", "Une ouverture (partie italienne)", "neuf", [], { page: "/fr/ouvertures/partie-italienne", entier: true }],
      ["lexique-index", "Lexique : la liste", "neuf", [], { page: "/fr/lexique/", entier: true }],
      ["lexique", "Un terme (clouage)", "neuf", [], { page: "/fr/lexique/clouage", entier: true }],
      ["pieges", "Pieges : la liste", "neuf", [], { page: "/fr/pieges/", entier: true }],
      ["piege", "Un piege", "neuf", [], { page: "/fr/pieges/attaque-fegatello", entier: true }],
      ["finales-index", "Finales : la liste", "neuf", [], { page: "/fr/finales/", entier: true }],
      ["finale", "Une finale", "neuf", [], { page: "/fr/finales/dame-contre-roi", entier: true }],
      ["exercices-index", "Exercices : la liste", "neuf", [], { page: "/fr/exercices/", entier: true }],
      ["exercices-theme", "Exercices : un theme", "neuf", [], { page: "/fr/exercices/clouage", entier: true }],
      ["apprendre-index", "Regles : la liste", "neuf", [], { page: "/fr/apprendre/", entier: true }],
      ["apprendre-page", "Une regle (le roque)", "neuf", [], { page: "/fr/apprendre/le-roque", entier: true }],
      ["page-404", "Page introuvable", "neuf", [], { page: "/404.html", entier: true }]
    ]
  }
};

/* Les familles d'ecrans temoins des pistes de direction artistique (etape 4). */
FAMILLES.temoins = {
  titre: "Ecrans temoins (pistes de direction artistique)",
  scenes: [
    ["t1-jouer", "Onglet Jouer", "habitue", [S.clic("#tab-jouer")], { entier: true }],
    ["t2-partie", "Partie en cours", "habitue", [...PARTIE], { entier: true, ecrans: 2 }],
    ["t3-ouverture", "Page d'ouverture", "neuf", [], { page: "/fr/ouvertures/partie-italienne", entier: true, ecrans: 2 }]
  ]
};
if (ARGS["scenes-de"]) {
  const ajout = require(path.resolve(ARGS["scenes-de"]))(S, PARTIE);
  if (!ARGS.familles) ARGS.familles = Object.keys(ajout).join(",");
  Object.assign(FAMILLES, ajout);
} else if (!ARGS.familles) ARGS.familles = Object.keys(FAMILLES).filter(f => f !== "temoins").join(",");

/* ---------- Le serveur local ---------- */
function serveurLocal() {
  return new Promise((ok, ko) => {
    const p = spawn(process.execPath, [path.join(__dirname, "serveur_local.js"), "0"], { cwd: __dirname, env: Object.assign({}, process.env, { CHANG64_HORLOGE: new Date(T0).toISOString() }), stdio: ["ignore", "pipe", "inherit"] });
    let tampon = "";
    p.stdout.on("data", d => {
      tampon += d;
      const m = /localhost:(\d+)/.exec(tampon);
      if (m && tampon.includes("\n")) ok({ port: +m[1], arreter: () => p.kill() });
    });
    p.on("exit", c => ko(new Error("serveur_local.js s'est arrete (" + c + ")")));
  });
}

/* Adresse allemande d'une page editoriale : lue dans ses liens hreflang. */
function adresseLangue(page, lang) {
  if (lang === "fr" || !/^\/fr\//.test(page)) return page;
  const f = path.join(__dirname, "site", page.replace(/\/$/, "/index").replace(/^\//, "") + (/\/$/.test(page) ? ".html" : ".html"));
  if (!fs.existsSync(f)) return page.replace(/^\/fr\//, "/" + lang + "/");
  const m = new RegExp('hreflang="' + lang + '" href="https://chang64\\.com([^"]*)"').exec(fs.readFileSync(f, "utf8"));
  return m ? m[1] : page.replace(/^\/fr\//, "/" + lang + "/");
}

/* ---------- Les profils (stockage local) ---------- */
function profil(nom, lang, compte) {
  /* Les invitations (compte, application) sont deja passees : elles ont leur
     propre scene (compte-social/invitation-compte). */
  const st = { "chang64:lang": lang, "chang64:prefs": JSON.stringify({ anim: false }), "chang64:compteInvite": JSON.stringify({ n: 9, t: T0 }), "chang64:suggestionCompte": String(T0), "chang64:suggestionApp": String(T0) };
  if (nom !== "neuf") {
    st["chang64:progress"] = JSON.stringify({ level: 3, solved: 46, best: 7, rating: 980, days: 4 });
    st["chang64:debut"] = JSON.stringify({ e: 6, x: 0, f: [0, 1, 2, 3, 4, 5] });
  }
  if (nom === "membre" && compte) st["chang64:compte"] = JSON.stringify({ pseudo: compte.pseudo, cle: compte.pseudo.toLowerCase(), version: 1, dev: "banc01", n: 0, sync: 0 });
  return st;
}

async function capturer(c, fichier, entier, L, H, ecrans) {
  const haut = entier ? Math.min(await c.js("document.documentElement.scrollHeight"), H * (ecrans || ECRANS_MAX)) : H;
  const r = await c.cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!entier, clip: { x: 0, y: entier ? 0 : await c.js("scrollY"), width: L, height: haut, scale: 1 } });
  fs.writeFileSync(fichier, Buffer.from(r.data, "base64"));
}

async function passe(base, lang, L) {
  const H = HAUTEUR[L] || 800;
  const c = await ouvrir({ largeur: L, hauteur: H, sombre: !!ARGS.sombre, echelle: +ARGS.echelle || (L <= 400 ? 2 : 1), pause: 150 });
  await c.cdp("Network.enable");
  const BLOQUES = ["*chang64.com*", "*lichess.org*", "*bsky*", "*cloudflareinsights*", "*googleapis*", "*gstatic*", "*pages.dev*"];
  await c.cdp("Network.setBlockedURLs", { urls: BLOQUES });
  await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: PREPARER });
  if (ARGS.style) {
    const css = fs.readFileSync(path.resolve(ARGS.style), "utf8");
    await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.id="__essai";s.textContent=${JSON.stringify(css)};document.head.appendChild(s);});` });
  }
  const accueil = base + (lang === "en" ? "/" : "/" + lang + "/");
  const pret = async () => {
    for (let i = 0; i < 120; i++) { if (await c.js(`!!window.__pl&&document.readyState==="complete"&&(typeof setMode==="function"||!document.getElementById("appLayout"))`).catch(() => false)) break; await dodo(100); }
    await c.js(`window.__pl.avancer(2500).then(()=>1)`).catch(() => {});
  };
  /* Le compte du banc : cree sur le serveur local, une fois par Chrome. */
  await c.aller(accueil); await pret();
  const compte = { pseudo: "Camille" + L + lang };
  const cree = await c.js(`fetch("/api/compte/creer",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({pseudo:${JSON.stringify(compte.pseudo)},code:${JSON.stringify(Buffer.from(compte.pseudo.padStart(32, "x")).toString("base64url"))},donnees:{progress:{level:3,solved:46,best:7,rating:980,days:4}}})}).then(r=>r.status)`).catch(e => "erreur " + e.message);
  /* Les cookies du compte (session, sur /api/) : remis pour le profil
     « membre » seul. */
  const cookies = ((await c.cdp("Network.getAllCookies")).cookies || []).filter(k => /localhost/.test(k.domain));
  const origine = base;
  /* Stockage vide, sans qu'aucun script du site ne tourne : une page de donnees (JSON) de
     la meme origine. Les pages du site ecrivent leur etat en partant
     (pagehide) : vider pendant qu'elles sont ouvertes ne suffit pas. */
  const vider = async prof => {
    await c.aller("about:blank");
    await c.cdp("Storage.clearDataForOrigin", { origin: origine, storageTypes: "local_storage,session_storage,indexeddb,cache_storage,service_workers" });
    await c.cdp("Network.clearBrowserCookies");
    if (prof === "membre" && cookies.length) await c.cdp("Network.setCookies", { cookies: cookies.map(k => ({ name: k.name, value: k.value, domain: k.domain, path: k.path, httpOnly: k.httpOnly, secure: k.secure, sameSite: k.sameSite, expires: k.expires })) });
    await c.aller(base + "/data/jour.json");
  };
  const poser = async st => c.js(`(function(){localStorage.clear();sessionStorage.clear();const p=${JSON.stringify(st)};for(const k in p)localStorage.setItem(k,p[k]);})();1`);
  /* Un profil se « rode » une fois : la page s'ouvre, decerne les medailles
     que ce profil merite deja (fenetres « Felicitations »), on les ferme, et
     le stockage qui en sort sert ensuite a chaque scene. Sans cela, la
     fenetre du badge couvrirait la moitie des captures. */
  const rodes = {};
  for (const prof of ["neuf", "habitue", "membre"]) {
    await vider(prof); await poser(profil(prof, lang, compte));
    await c.aller(accueil); await pret();
    for (let i = 0; i < 4; i++) { await c.js(`(function(){${S.fermerBravo};})();1`).catch(() => {}); await c.js(`window.__pl.avancer(1500).then(()=>1)`).catch(() => {}); }
    rodes[prof] = JSON.parse(await c.js(`(function(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return JSON.stringify(o);})()`));
  }
  const bilan = [];
  for (const [fam, F] of Object.entries(FAMILLES)) {
    if (ARGS.familles && !ARGS.familles.split(",").includes(fam)) continue;
    const dossier = path.join(SORTIE, fam); fs.mkdirSync(dossier, { recursive: true });
    for (const [id, titre, prof, etapes, opt] of F.scenes) {
      if (ARGS.scenes && !ARGS.scenes.split(",").some(s => id.includes(s))) continue;
      const o = opt || {};
      if (o.largeurs && !o.largeurs.includes(L)) continue;
      if (o.langues && !o.langues.includes(lang)) continue;
      const nomf = id + "_" + lang + "_" + L;
      const notes = [];
      try {
        await c.cdp("Network.setBlockedURLs", { urls: BLOQUES });
        /* Stockage remis a zero, profil rode pose, puis la page voulue. */
        await vider(prof); await poser(o.brut0 ? profil(prof, lang, compte) : rodes[prof]);
        if (o.coupe) await c.cdp("Network.setBlockedURLs", { urls: BLOQUES.concat(o.coupe) });
        await c.aller(o.page ? base + adresseLangue(o.page, lang) : accueil); await pret();
        for (const e of etapes) {
          const [js, ms] = Array.isArray(e) ? e : [e, 1500];
          if (typeof js === "number") { await c.js(`window.__pl.avancer(${js}).then(()=>1)`); continue; }
          try { await c.js(`(function(){${js};})();1`); } catch (err) { notes.push("etape : " + err.message.split("\n")[0].slice(0, 160)); }
          if (!o.brut || ms) await c.js(`window.__pl.avancer(${ms === undefined ? 1500 : ms}).then(()=>1)`).catch(err => notes.push("avance : " + err.message));
        }
        /* Le tiroir du menu defile a l'interieur de l'ecran : pour le voir en
           entier, on capture l'ecran, on fait defiler le tiroir d'un ecran, on
           capture encore, et les vues sont posees l'une sous l'autre. */
        const tiroir = `(function(){const t=document.getElementById("menuTiroir");if(!t||t.hidden||!t.getClientRects().length)return null;
          const l=[t,...t.querySelectorAll("*")].filter(e=>/(auto|scroll)/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+2);
          if(!l.length)return null;const e=l[0];e.setAttribute("data-pl-defile","1");return [e.scrollHeight,e.clientHeight];})()`;
        if (!o.bravo) await c.js(`(function(){${S.fermerBravo};})();1`).catch(() => {});
        if (!o.brut) await c.js(`window.__pl.avancer(300).then(()=>1)`).catch(() => {});
        const rel = JSON.parse(await c.js(RELEVE));
        /* Une scene peut laisser son propre releve dans window.__releveScene (mesures d'un element precis). */
        try { const x = await c.js("JSON.stringify(window.__releveScene||null)"); if (x && x !== "null") rel.scene = JSON.parse(x); } catch (e) {}
        /* --mesure=fichier.js : un releve de plus, le meme apres chaque scene (lot 12 : les blocs a pastille glissante). Le fichier est une expression JS qui rend une valeur serialisable. */
        if (ARGS.mesure) { try { rel.mesure = JSON.parse(await c.js("JSON.stringify(" + fs.readFileSync(path.resolve(ARGS.mesure), "utf8") + ")")); } catch (e) { notes.push("mesure : " + e.message.split("\n")[0].slice(0, 160)); } }
        if (rel.pictosMenu) { try { rel.pictosMenu = JSON.parse(await c.js(PICTOS_MENU)); } catch (e) { notes.push("pictos du menu : " + e.message.split("\n")[0]); } }
        const td = o.entier ? await c.js(tiroir) : null;
        if (td) {
          const sharp = require("sharp"), vues = [], pas = td[1] - 60;
          for (let k = 0; k * pas < td[0] - td[1] + pas && k < 6; k++) {
            await c.js(`(function(){const e=document.querySelector("[data-pl-defile]");e.scrollTop=${k * pas};})();1`);
            await c.js(`window.__pl.avancer(50).then(()=>1)`);
            const f = path.join(dossier, nomf + "_vue" + k + ".png"); await capturer(c, f, false, L, H); vues.push(f);
            if (k * pas >= td[0] - td[1]) break;
          }
          const m = await sharp(vues[0]).metadata();
          await sharp({ create: { width: m.width, height: m.height * vues.length + 8 * (vues.length - 1), channels: 3, background: "#888" } })
            .composite(vues.map((f, k) => ({ input: f, left: 0, top: k * (m.height + 8) }))).png().toFile(path.join(dossier, nomf + ".png"));
          for (const f of vues) fs.unlinkSync(f);
        } else await capturer(c, path.join(dossier, nomf + ".png"), o.entier, L, H, o.ecrans);
        rel.empile = !!td; rel.echelle = +ARGS.echelle || (L <= 400 ? 2 : 1); rel.entier = !!o.entier;
        rel.notes = notes; rel.titre = titre; rel.adresse = await c.js("location.pathname+location.hash");
        fs.writeFileSync(path.join(dossier, nomf + ".json"), JSON.stringify(rel, null, 1));
        bilan.push(fam + "/" + nomf + (notes.length ? "  (" + notes.join(" | ") + ")" : "") + (rel.erreurs.length ? "  [erreurs page : " + rel.erreurs.length + "]" : ""));
      } catch (err) {
        bilan.push(fam + "/" + nomf + "  ECHEC : " + err.message.split("\n")[0]);
      }
    }
  }
  await c.fermer();
  return { bilan, cree };
}

/* ---------- Les planches ---------- */
const echap = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const STYLE_PLANCHE = `body{font:14px/1.45 system-ui,sans-serif;margin:0;padding:16px;background:#f4f2ee;color:#222}h1{font-size:20px;margin:0 0 4px}h2{font-size:16px;margin:28px 0 8px;border-top:1px solid #ccc;padding-top:12px}
.rang{display:flex;gap:14px;align-items:flex-start;overflow-x:auto;padding-bottom:6px}.case{flex:none}.case img{display:block;border:1px solid #bbb;background:#fff}.case p{margin:4px 0 0;font-size:12px;color:#555}
.m{font-size:12px;color:#444;max-width:360px}.m b{color:#a33}nav a{margin-right:10px}`;
function planches() {
  const familles = Object.keys(FAMILLES).filter(f => fs.existsSync(path.join(SORTIE, f)));
  const liens = familles.map(f => `<a href="${f}.html">${echap(FAMILLES[f].titre)}</a>`).join(" ");
  for (const fam of familles) {
    let h = `<!doctype html><meta charset="utf-8"><title>${echap(FAMILLES[fam].titre)}</title><style>${STYLE_PLANCHE}</style><nav><a href="index.html">Sommaire</a> ${liens}</nav><h1>${echap(FAMILLES[fam].titre)}</h1>`;
    for (const [id, titre] of FAMILLES[fam].scenes) {
      const imgs = fs.readdirSync(path.join(SORTIE, fam)).filter(f => f.startsWith(id + "_") && f.endsWith(".png"));
      if (!imgs.length) continue;
      h += `<h2>${echap(titre)}</h2>`;
      for (const lang of LANGUES) {
        h += `<div class="rang">`;
        for (const L of LARGEURS) {
          const f = id + "_" + lang + "_" + L;
          if (!fs.existsSync(path.join(SORTIE, fam, f + ".png"))) continue;
          let m = "";
          try {
            const r = JSON.parse(fs.readFileSync(path.join(SORTIE, fam, f + ".json"), "utf8"));
            const tailles = Object.keys(r.tailles).sort((a, b) => parseFloat(a) - parseFloat(b));
            m = `${tailles.length} tailles de texte (${tailles.join(", ")}) | ${r.signaturesBoutons.length} sortes de boutons | ${r.cadres} cadres, dont ${r.ombres} ombres, imbrication ${r.niveauMax}`;
            if (r.debordePage) m += ` | <b>page plus large que l'ecran : ${r.debordePage} px</b>`;
            if (r.debordements.length) m += ` | <b>deborde : ${r.debordements.map(d => echap(d.el)).join(", ")}</b>`;
            if (r.boutons.length) m += ` | <b>${r.boutons.map(b => echap(b.quoi + " " + b.el)).join(", ")}</b>`;
            if (r.notes.length) m += ` | note : ${echap(r.notes.join(" ; "))}`;
          } catch (e) {}
          h += `<div class="case"><img loading="lazy" src="${fam}/${f}.png" width="${Math.min(L, 400)}"><p>${lang} | ${L} px</p><div class="m">${m}</div></div>`;
        }
        h += `</div>`;
      }
    }
    fs.writeFileSync(path.join(SORTIE, fam + ".html"), h);
  }
  fs.writeFileSync(path.join(SORTIE, "index.html"), `<!doctype html><meta charset="utf-8"><title>Banc de captures</title><style>${STYLE_PLANCHE}</style><h1>Banc de captures de chang64</h1><p>${LARGEURS.join(", ")} px | ${LANGUES.join(", ")}</p><nav>${liens}</nav>`);
}

/* ---------- Comparaison avant/apres ---------- */
async function comparer(avant, apres) {
  const sharp = require("sharp");
  const lignes = []; let pareils = 0, total = 0;
  for (const fam of fs.readdirSync(apres).filter(f => fs.statSync(path.join(apres, f)).isDirectory())) {
    for (const f of fs.readdirSync(path.join(apres, fam)).filter(x => x.endsWith(".png"))) {
      const a = path.join(avant, fam, f), b = path.join(apres, fam, f);
      total++;
      if (!fs.existsSync(a)) { lignes.push([fam, f, "nouvelle"]); continue; }
      const X = await sharp(a).raw().toBuffer({ resolveWithObject: true }), Y = await sharp(b).raw().toBuffer({ resolveWithObject: true });
      if (X.info.width !== Y.info.width || X.info.height !== Y.info.height) { lignes.push([fam, f, "taille " + X.info.width + "x" + X.info.height + " -> " + Y.info.width + "x" + Y.info.height]); continue; }
      let n = 0; for (let i = 0; i < X.data.length; i += X.info.channels) if (X.data[i] !== Y.data[i] || X.data[i + 1] !== Y.data[i + 1] || X.data[i + 2] !== Y.data[i + 2]) n++;
      if (n) lignes.push([fam, f, n + " pixels"]); else pareils++;
    }
  }
  const rel = p => path.relative(apres, p).replace(/\\/g, "/");
  fs.writeFileSync(path.join(apres, "comparaison.html"), `<!doctype html><meta charset="utf-8"><title>Comparaison</title><style>${STYLE_PLANCHE}</style><h1>${pareils} captures identiques sur ${total}</h1>` +
    lignes.map(([fam, f, q]) => `<h2>${fam}/${f} : ${echap(q)}</h2><div class="rang"><div class="case"><img src="${rel(path.join(avant, fam, f))}" width="360"><p>avant</p></div><div class="case"><img src="${fam}/${f}" width="360"><p>apres</p></div></div>`).join(""));
  console.log(pareils + " captures identiques sur " + total + (lignes.length ? ", " + lignes.length + " differente(s) : voir " + path.join(apres, "comparaison.html") : ""));
  for (const l of lignes) console.log("  " + l.join(" | "));
}

(async () => {
  if (ARGS.comparer) return comparer(path.resolve(ARGS.comparer), SORTIE);
  if (!fs.existsSync(path.join(__dirname, "site", "fr", "index.html"))) { console.error("Construire le site d'abord : node build_site.js"); process.exit(2); }
  fs.mkdirSync(SORTIE, { recursive: true });
  const srv = await serveurLocal();
  const base = "http://localhost:" + srv.port;
  const debut = Date.now();
  try {
    for (const lang of LANGUES) for (const L of LARGEURS) {
      const { bilan, cree } = await passe(base, lang, L);
      console.log(`--- ${lang}, ${L} px (compte du banc : ${cree}) ---`);
      for (const b of bilan) console.log("  " + b);
    }
  } finally { srv.arreter(); }
  planches();
  console.log("Captures et planches : " + SORTIE + " (" + Math.round((Date.now() - debut) / 1000) + " s)");
})().catch(e => { console.error(e); process.exit(1); });
