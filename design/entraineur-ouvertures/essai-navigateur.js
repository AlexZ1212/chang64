/* Essai de l'entraineur dans Chrome sans fenetre (2026-12-06) : carte, nouveau coup, faute, autre bon coup, Montre-moi, fin de ligne, Noirs, liens, 360 et 1280 px, 4 langues.
   Usage, apres node build_site.js : node design/entraineur-ouvertures/essai-navigateur.js <dossier src> <dossier des captures> */
const path=require("path"),fs=require("fs"),http=require("http");
const SRC=process.argv[2],OUT=process.argv[3];fs.mkdirSync(OUT,{recursive:true});
const {ouvrir}=require(path.join(SRC,"tests","outils","chrome_sans_fenetre.js"));
const R=path.join(SRC,"site");
const TY={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
let ok=0,ko=0;const T=(n,c,d)=>{if(c){ok++;console.log("  OK   "+n);}else{ko++;console.log("  FAIL "+n+(d!==undefined?"  -> "+JSON.stringify(d):""));}};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);let x=path.join(R,u);if(fs.existsSync(x)&&fs.statSync(x).isDirectory())x=path.join(x,'index.html');else if(!fs.existsSync(x)&&fs.existsSync(x+'.html'))x+='.html';if(!fs.existsSync(x)){r.writeHead(404);return r.end('404');}r.writeHead(200,{'Content-Type':TY[path.extname(x)]||'application/octet-stream'});fs.createReadStream(x).pipe(r);}).listen(0,async()=>{
 const base="http://localhost:"+srv.address().port;
 const H=`window.__err=window.__err||[];
 window.dodo=ms=>new Promise(r=>setTimeout(r,ms));
 window.nsq=n=>(8-(+n[1]))*16+"abcdefgh".indexOf(n[0]);
 window.cliq=sq=>{cellOf(sq).click();};
 window.jouerSan=async san=>{const m=game.moves().find(x=>cleanSan(game.san(x))===san);if(!m)return "introuvable "+san;cliq(m.from);await dodo(30);cliq(m.to);return 1;};
 window.etat=()=>({mode,i:ouv&&ouv.i,n:ouv&&ouv.coups.length,f:ouv&&ouv.fautes,fini:ouv&&ouv.fini,st:document.getElementById("ouvStatut").textContent,cl:document.getElementById("ouvStatut").className,fl:fleches.length,flipped,fen:game.fen(),w:document.documentElement.scrollWidth});
 1`;
 for(const [L,Ht] of [[360,780],[1280,900]]){
  console.log("--- "+L+" px ---");
  const b=await ouvrir({largeur:L,hauteur:Ht});
  await b.aller(base+"/fr/");
  await b.js("localStorage.clear();localStorage.setItem('chang64:prefs',JSON.stringify({anim:false,son:false}));window.onerror=(m)=>{(window.__err=window.__err||[]).push(String(m))};1");
  await b.aller(base+"/fr/");await b.js("new Promise(r=>setTimeout(r,1200))");
  await b.js(H);
  /* La carte */
  await b.js("document.getElementById('tab-puzzles').click();dodo(500).then(()=>1)");
  const carte=await b.js("(()=>{const c=document.getElementById('cardSolveOuvertures');c.scrollIntoView({block:'center'});return {t:c.textContent.replace(/\\s+/g,' ').trim(),picto:!!c.querySelector('.picto'),avant:c.nextElementSibling&&c.nextElementSibling.id}})()");
  T("carte : texte, picto, juste avant Finales",/Ouvertures/.test(carte.t)&&/0\/19 lignes sues/.test(carte.t)&&carte.picto&&carte.avant==="cardSolveEndgames",carte);
  await b.capture(path.join(OUT,L+"-1-carte.png"));
  await b.js("document.getElementById('cardSolveOuvertures').click();dodo(1500).then(()=>1)");
  await b.js(H);
  let e=await b.js("etat()");
  T("ouvre l'italienne, Blancs en bas, fleche et nouveau coup",e.mode==="ouvertures"&&!e.flipped&&e.fl===1&&/Nouveau coup/.test(e.st),e);
  T("rien ne deborde",e.w<=L,e.w);
  await b.js("window.scrollTo(0,0);1");await b.capture(path.join(OUT,L+"-2-nouveau.png"));
  /* Le bon coup */
  await b.js("jouerSan(ouv.coups[0]).then(()=>dodo(1300)).then(()=>1)");
  e=await b.js("etat()");
  T("bon coup, l'ordinateur repond, nouveau coup suivant",e.i===2&&/Bien\. Les Noirs jouent/.test(e.st)&&e.fl===1,e);
  /* Une faute : a3 */
  await b.js("(async()=>{const m=game.moves().find(x=>game.san(x)==='a3');cliq(m.from);await dodo(30);cliq(m.to);await dodo(200);return 1})()");
  e=await b.js("etat()");
  T("faute : rouge, compte",e.cl.includes("lose")&&e.f===1&&/moins bon/.test(e.st),e);
  await b.js("window.scrollTo(0,0);1");await b.capture(path.join(OUT,L+"-3-faute.png"));
  await b.js("dodo(1400).then(()=>1)");
  e=await b.js("etat()");
  T("faute : coup repris, fleche vers le bon coup",e.i===2&&e.fl===1&&/ w /.test(e.fen),e);
  /* Un autre bon coup : se joue aussi */
  const aussi=await b.js("(ouv.o.aussi[ouv.coups.slice(0,ouv.i).join(' ')]||[])[0]||''");
  if(aussi){
   await b.js("jouerSan("+JSON.stringify(aussi)+").then(()=>dodo(200)).then(()=>1)");
   e=await b.js("etat()");
   T("autre bon coup ("+aussi+") : se joue aussi, sans rouge, sans faute",/se joue aussi/.test(e.st)&&!e.cl.includes("lose")&&e.f===1,e);
   await b.js("window.scrollTo(0,0);1");await b.capture(path.join(OUT,L+"-4-aussi.png"));
   await b.js("dodo(1400).then(()=>1)");
  }
  /* Montre-moi puis la fin de la ligne */
  await b.js("document.getElementById('btnOuvMontre').click();1");
  e=await b.js("etat()");
  T("Montre-moi : fleche et une faute",e.fl===1&&e.f===2&&/Ta ligne joue/.test(e.st),e);
  const fin=await b.js("(async()=>{for(let k=0;k<40&&!ouv.fini;k++){if(busy){await dodo(200);continue;}const r=await jouerSan(ouv.coups[ouv.i]);if(r!==1)return r;await dodo(900);}return etat()})()");
  T("ligne finie avec 2 fautes, revient demain",fin.fini&&/Ligne finie avec 2.fautes\. Elle revient demain\./.test(fin.st),fin);
  const mem=await b.js("JSON.parse(localStorage.getItem('chang64:ouvertures'))");
  const cles=Object.keys(mem.l);
  T("memoire : une ligne, palier 0, demain",cles.length===1&&mem.l[cles[0]].p===0&&mem.l[cles[0]].due>Date.now(),mem.l);
  await b.js("window.scrollTo(0,0);1");await b.capture(path.join(OUT,L+"-5-fin.png"));
  /* Ligne suivante, sans faute */
  await b.js("document.getElementById('btnOuvSuivante').click();dodo(300).then(()=>1)");
  const k2=await b.js("ouv.k");
  T("ligne suivante : une autre ligne",String(k2)!==cles[0].split(":")[1],{k2,cles});
  const fin2=await b.js("(async()=>{for(let k=0;k<40&&!ouv.fini;k++){if(busy){await dodo(200);continue;}const r=await jouerSan(ouv.coups[ouv.i]);if(r!==1)return r;await dodo(900);}return etat()})()");
  T("ligne sans faute : revient demain (palier 1)",fin2.fini&&fin2.f===0&&/sans faute\. Elle revient demain\./.test(fin2.st)&&fin2.cl.includes("win"),fin2);
  /* Les Noirs : la scandinave */
  await b.js("document.querySelector('#ouvPucesB .chip[data-id=scandinave]').click();dodo(1500).then(()=>1)");
  e=await b.js("etat()");
  T("scandinave : Noirs en bas, les Blancs ont joue e4, nouveau coup",e.flipped&&e.i===1&&/Les Blancs jouent/.test(e.st)&&e.fl===1,e);
  T("rien ne deborde (Noirs)",e.w<=L,e.w);
  await b.js("window.scrollTo(0,0);1");await b.capture(path.join(OUT,L+"-6-noirs.png"));
  /* Lien d'une fin de chapitre */
  const lien=await b.js("(async()=>{const d=document.createElement('div');d.innerHTML='<button class=\"lecon-ligne lecon-aller\" data-ouvertures=\"d5\">x</button>';document.body.appendChild(d);setMode('home');await dodo(200);d.firstChild.click();await dodo(900);d.remove();return {mode,id:ouv&&ouv.o.id,flipped}})()");
  T("lien de chapitre : ouvre d5 contre d4",lien.mode==="ouvertures"&&lien.id==="d5"&&lien.flipped,lien);
  /* Retour a Resoudre : la carte compte */
  await b.js("document.getElementById('tab-puzzles').click();dodo(500).then(()=>1)");
  const sub=await b.js("document.getElementById('subSolveOuvertures').textContent");
  T("carte apres : 0/19 lignes sues",/0\/19 lignes sues/.test(sub),sub);
  const flip=await b.js("flipped");
  T("en quittant, l'echiquier n'est plus retourne",flip===false,flip);
  /* Lien profond */
  await b.aller(base+"/fr/#ouvertures=londres");await b.js("new Promise(r=>setTimeout(r,2000))");
  const dl=await b.js("({mode,id:typeof ouv!=='undefined'&&ouv&&ouv.o.id,h:location.hash})");
  T("lien #ouvertures=londres",dl.mode==="ouvertures"&&dl.id==="londres",dl);
  const err=await b.js("window.__err||[]");
  T("aucune erreur dans la page",!err.length,err);
  await b.fermer();
 }
 /* Medaille : la derniere ligne de l'italienne devient sue en fin de ligne */
 {
  const b=await ouvrir({largeur:360,hauteur:780});
  await b.aller(base+"/fr/");
  await b.js("localStorage.clear();localStorage.setItem('chang64:prefs',JSON.stringify({anim:false,son:false}));const l={};for(let k=0;k<3;k++)l['italienne:'+k]={p:4,due:Date.now()+9e9};l['italienne:2']={p:3,due:Date.now()-1000};const m={};localStorage.setItem('chang64:ouvertures',JSON.stringify({v:1,l,m:{},d:'italienne'}));1");
  await b.aller(base+"/fr/#ouvertures=italienne");await b.js("new Promise(r=>setTimeout(r,2000))");
  await b.js(H);
  const avant=await b.js("({k:ouv.k,badge:prog.badges.includes('rep_1')})");
  T("medaille : la ligne a revoir est choisie, pas encore de medaille",avant.k===2&&!avant.badge,avant);
  const r=await b.js("(async()=>{for(let k=0;k<40&&!ouv.fini;k++){if(busy){await dodo(200);continue;}const r=await jouerSan(ouv.coups[ouv.i]);if(r!==1)return r;await dodo(900);}await dodo(600);return {st:etat().st,badge:prog.badges.includes('rep_1'),bravo:!!document.getElementById('bravo')&&!document.getElementById('bravo').hidden,texte:(document.getElementById('bravo')||{}).textContent||''}})()");
  T("medaille : « Premiere ouverture » gagnee en fin de ligne, fenetre Bravo",r.badge&&r.bravo&&/Première ouverture/.test(r.texte)&&/par cœur/.test(r.st),{st:r.st,badge:r.badge,bravo:r.bravo,t:r.texte.slice(0,80)});
  await b.capture(path.join(OUT,"360-medaille.png"));
  await b.fermer();
 }
 /* Autres langues : textes et debordement a 360 */
 for(const lg of ["de","ru","pl","id"]){
  const b=await ouvrir({largeur:360,hauteur:780});
  await b.aller(base+"/"+lg+"/#ouvertures=e5");await b.js("new Promise(r=>setTimeout(r,2000))");
  const r=await b.js("({mode,w:document.documentElement.scrollWidth,st:document.getElementById('ouvStatut').textContent,btn:[...document.querySelectorAll('#pane-ouvertures .btn')].map(x=>x.getBoundingClientRect().height)})");
  T(lg+" : ouvert, rien ne deborde, boutons sur une ligne",r.mode==="ouvertures"&&r.w<=360&&r.btn.every(h=>h<=50),r);
  await b.capture(path.join(OUT,"360-"+lg+".png"));
  await b.fermer();
 }
 console.log("=== "+ok+" OK, "+ko+" FAIL ===");
 srv.close();process.exit(0);});
