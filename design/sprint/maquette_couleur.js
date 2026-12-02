/* Maquette : la couleur a jouer pendant le Chang Sprint (2026-12-02). node maquette_couleur.js (site construit) */
const http=require("http"),fs=require("fs"),path=require("path"),sharp=require("../../src/node_modules/sharp");
const {ouvrir}=require("../../src/tests/outils/chrome_sans_fenetre.js");
const R=path.join(__dirname,"../../src/site"),OUT=path.join(__dirname,"couleur");fs.mkdirSync(OUT,{recursive:true});
const T={".html":"text/html; charset=utf-8",".js":"text/javascript",".json":"application/json",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split("?")[0]),x=path.join(R,u);if(u.startsWith("/api/")){r.writeHead(404);return r.end("{}");}if(fs.existsSync(x)&&fs.statSync(x).isDirectory())x=path.join(x,"index.html");if(!fs.existsSync(x)){r.writeHead(404);return r.end();}r.writeHead(200,{"Content-Type":T[path.extname(x)]||"application/octet-stream"});fs.createReadStream(x).pipe(r);});
const CSS=`
#mqC{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:10px;height:44px;box-sizing:border-box;border-radius:var(--r);font:600 16px Archivo,sans-serif;border:1px solid #8b9696}
#mqC svg,.mqTuile svg{width:34px;height:34px;display:block}
.mqB{background:#EDE3D5;color:#14181a}.mqN{background:#14181a;color:#EDE3D5}
.mqN svg{background:#EDE3D5;border-radius:4px}.mqB svg{background:#4A6A68;border-radius:4px}
.mqTuile{flex:none;width:44px;height:44px;box-sizing:border-box;border-radius:var(--r);display:grid;place-items:center;border:1px solid #8b9696;margin-right:12px}
.rush-on .mqLigne::before{display:none!important}
.rush-on .mqLigne{font-size:16px;font-weight:600}
body[data-entrainement="sprint"] .mqA.board-frame{}
@media(min-width:861px){body[data-entrainement="sprint"].mqa #appLayout[data-mode="train"] .board-frame{max-width:calc(100svh - 250px)}
 body.mqa #mqC{width:calc(100svh - 250px);align-self:center}}
`;
(async()=>{await new Promise(k=>srv.listen(8073,k));
for(const [n,l,h] of [["360",360,740],["768",768,1024],["1280",1280,860]])for(const v of ["A","B"]){
 const c=await ouvrir({largeur:l,hauteur:h,echelle:1.5});
 await c.aller("http://127.0.0.1:8073/fr/");
 await c.js("checkBadges=()=>{};setMode('puzzles');document.getElementById('cardSolveSprint').click();0");await c.attendre(900);await c.js("document.getElementById('readyStart').click();0");await c.attendre(1300);
 await c.js("{const s=document.createElement('style');s.textContent="+JSON.stringify(CSS)+";document.head.append(s);}0");
 for(const coul of ["w","b"]){
  await c.js("for(let i=0;i<60&&(game.turn===W?'w':'b')!=='"+coul+"';i++)rushNext();rush.score=7;rush.history=[1,1,1,0,1,1,1,1].map((x,i)=>({id:RUSH_POOL[i].id,correct:!!x}));rush.strikes=1;rush.endsAt=Date.now()+97000;rushRender();0");
  await c.js(`{const b=${JSON.stringify(coul)}==="b",svg=pieceSVG("k",b?"b":"w"),mot=b?"Les Noirs jouent":"Les Blancs jouent";
   const s=document.getElementById("exStatus");
   if(${JSON.stringify(v)}==="A"){document.body.classList.add("mqa");let e=document.getElementById("mqC");if(!e){e=document.createElement("div");e.id="mqC";document.querySelector(".board-wrap").after(e);}e.className=b?"mqN":"mqB";e.innerHTML=svg+"<span>"+mot+"</span>";}
   else{s.classList.add("mqLigne");s.innerHTML='<span class="mqTuile '+(b?"mqN":"mqB")+'">'+svg+"</span><span>"+mot+".<br><small style='font-weight:400;font-size:13px'>Trouve le coup gagnant.</small></span>";}
  }0`);
  await c.attendre(700);await c.capture(path.join(OUT,v+"-"+coul+"-"+n+".png"));
  console.log(n,v,coul,await c.js("game.turn+' bas '+Math.round(document.querySelector('#board').getBoundingClientRect().bottom)+' deb '+(document.documentElement.scrollWidth-innerWidth)"));
 }
 await c.fermer();}
for(const [n,W] of [["360",330],["768",420],["1280",760]]){const ims=[];for(const v of ["A","B"])for(const k of ["w","b"])ims.push(await sharp(path.join(OUT,v+"-"+k+"-"+n+".png")).resize({width:W}).toBuffer({resolveWithObject:true}));
 const C=n==="1280"?2:4,H=ims[0].info.height+34,comp=[];ims.forEach((m,i)=>{const X=(i%C)*(W+12)+12,Y=Math.floor(i/C)*(H+10);comp.push({input:Buffer.from('<svg width="'+W+'" height="34"><text x="4" y="24" font-family="Arial" font-size="18" font-weight="700">'+(i<2?"Proposition A":"Proposition B")+'</text></svg>'),left:X,top:Y},{input:m.data,left:X,top:Y+34});});
 await sharp({create:{width:C*(W+12)+12,height:Math.ceil(4/C)*(H+10),channels:3,background:"#d9d9d9"}}).composite(comp).png().toFile(path.join(__dirname,"couleur-"+n+".png"));}
fs.rmSync(OUT,{recursive:true});process.exit(0);})().catch(e=>{console.error(e);process.exit(1)});
