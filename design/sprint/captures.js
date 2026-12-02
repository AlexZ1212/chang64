/* Captures du Chang Sprint sur le site construit (src/site). node captures.js <dossier> [feuille.css] [script.js] */
const http=require("http"),fs=require("fs"),path=require("path");
const {ouvrir}=require("../../src/tests/outils/chrome_sans_fenetre.js");
const R=path.join(__dirname,"../../src/site"),OUT=path.resolve(process.argv[2]);fs.mkdirSync(OUT,{recursive:true});
const T={".html":"text/html; charset=utf-8",".js":"text/javascript",".json":"application/json",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split("?")[0]);let x=path.join(R,u);if(u.startsWith("/api/")){r.writeHead(404);return r.end("{}");}
 if(fs.existsSync(x)&&fs.statSync(x).isDirectory())x=path.join(x,"index.html");else if(!fs.existsSync(x)&&fs.existsSync(x+".html"))x+=".html";
 if(!fs.existsSync(x)){r.writeHead(404);return r.end();}r.writeHead(200,{"Content-Type":T[path.extname(x)]||"application/octet-stream"});fs.createReadStream(x).pipe(r);});
(async()=>{await new Promise(k=>srv.listen(8071,k));
 for(const [n,l,h] of [["360",360,740],["768",768,1024],["1280",1280,860]]){
  const c=await ouvrir({largeur:l,hauteur:h,echelle:1.5});
  const cap=async f=>{await c.attendre(900);await c.capture(path.join(OUT,f+"-"+n+".png"));};
  await c.aller("http://127.0.0.1:8071/fr/");await c.js("try{localStorage.setItem('chang64-intro','1')}catch(e){}");
  await c.js("window.checkBadges=()=>{};window.bxVerifier=()=>{};setMode('puzzles');prog.rushBest=14;renderExtraStats();document.getElementById('subSolveSprint').textContent='Record : 14';0");
  if(process.argv[3])await c.js("{const s=document.createElement('style');s.textContent="+JSON.stringify(fs.readFileSync(process.argv[3],"utf8"))+";document.head.append(s);0}");
  if(process.argv[5])await c.js("document.body.classList.add('mq-b');0");
  if(process.argv[4])await c.js(fs.readFileSync(process.argv[4],"utf8")+";0");
  await c.attendre(800);
  const ferme="for(const id of ['bravo','bilan'])if(document.getElementById(id))document.getElementById(id).hidden=true;";
  await c.js(ferme+"document.getElementById('cardSolveSprint').scrollIntoView({block:'center'});0");await c.js("document.getElementById('subSolveSprint').textContent='Record : 14';0");await cap("1-entree");
  await c.js("document.getElementById('cardSolveSprint').click();0");await cap("2-depart");
  await c.js("document.getElementById('readyStart').click();0");await c.attendre(1500);
  await c.js("rush.score=7;rush.strikes=0;rush.history=[1,1,1,0,1,1,1,1].map((x,i)=>({id:RUSH_POOL[i].id,correct:!!x}));rush.endsAt=Date.now()+97000;rush.strikes=1;rushRender();0");await cap("3-partie");
  await c.js("{const m=game.moves().find(x=>!puzzle.sol.includes(game.uci(x))&&!x.promo);handlePuzzleClick(m.from);handlePuzzleClick(m.to);}0").catch(e=>console.log(e.message));await c.attendre(450);await c.capture(path.join(OUT,"4-erreur-"+n+".png"));
  await c.js("if(rush){rush.endsAt=Date.now()+8600;rushRender()}0");await c.attendre(1000);await c.capture(path.join(OUT,"5-dernieres-secondes-"+n+".png"));
  await c.js("rush&&document.getElementById('btnGoRush').click();0");await c.attendre(600);await c.capture(path.join(OUT,"5b-abandon-"+n+".png"));
  await c.js("rush&&rushEnd(t('Time is up.'));"+ferme+"0");await cap("6-fin");
  await c.js("document.querySelector('#rushHistory .loss').click();"+ferme+"0");await cap("7-revue-erreur");
  await c.js("document.getElementById('btnRushSummary').click();0");await c.js("document.getElementById('resultClose').click();0");await cap("8-apres-fermeture");
  await c.js("startRushTest=()=>{moveExPanelToRush();setMode('train');startRush();};startRushTest();0");await c.attendre(800);
  await c.js("rush.score=19;rush.history=Array.from({length:21},(_,i)=>({id:RUSH_POOL[i].id,correct:i!=8&&i!=15}));rush.strikes=2;rushEnd(t('Time is up.'));"+ferme+"0");await cap("9-record");
  console.log(n,await c.js("document.documentElement.scrollWidth"));
  await c.fermer();}
 srv.close();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
