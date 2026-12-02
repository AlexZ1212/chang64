/* Demo : page servie apres une publication, cache d'abord (actuel) contre reseau d'abord (proposition).
   node demo_sw.js <site> <sortie> [reseau] */
const fs=require("fs"),path=require("path"),http=require("http");
const {ouvrir}=require(path.join(process.argv[2],"..","tests","outils","chrome_sans_fenetre.js"));
const SITE=process.argv[2],OUT=process.argv[3],RESEAU=process.argv[4]==="reseau";
let version="A";
const TYPES={".html":"text/html; charset=utf-8",".js":"text/javascript",".json":"application/json",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2",".webmanifest":"application/manifest+json",".ico":"image/x-icon"};
let swBrut=fs.readFileSync(path.join(SITE,"sw.js"),"utf8");
if(RESEAU){
  const a=`    caches.match(cle).then(hit=>hit||fetch(r).then(resp=>{`;
  if(!swBrut.includes(a))throw new Error("motif sw introuvable");
  /* Prototype : pages en reseau d'abord, cache si pas de reponse en 3 s ou hors ligne. */
  swBrut=swBrut.replace(a,`    (page?Promise.race([fetch(r).then(resp=>{const copy=resp.clone();caches.open(CACHE).then(c=>c.put(cle,copy)).catch(()=>{});return resp;}),new Promise((_,ko)=>setTimeout(ko,3000))]).catch(()=>caches.match(cle).then(h=>h||Promise.reject())):Promise.reject()).catch(()=>caches.match(cle)).then(hit=>hit||fetch(r).then(resp=>{`);
}
const srv=http.createServer((q,s)=>{
  let p=decodeURIComponent(new URL(q.url,"http://x").pathname);
  if(p.endsWith("/"))p+="index.html";
  const f=path.join(SITE,p);
  if(!fs.existsSync(f)){s.writeHead(404);s.end();return;}
  let b=fs.readFileSync(f);
  if(p==="/sw.js")b=Buffer.from(swBrut.replace(/const CACHE="([^"]+)"/,(m,x)=>`const CACHE="${x}-${version}"`));
  if(p.endsWith("index.html"))b=Buffer.from(b.toString().replace("<body",`<div id="__v" style="position:fixed;z-index:99999;top:0;left:0;right:0;padding:14px;font:700 22px system-ui;text-align:center;background:${version==="A"?"#b33":"#2a7"};color:#fff">Page de la publication ${version}</div><body`).replace("</head>",`<script>navigator.serviceWorker&&navigator.serviceWorker.register("/sw.js")</script></head>`));
  s.writeHead(200,{"content-type":TYPES[path.extname(p)]||"application/octet-stream","cache-control":"no-cache"});s.end(b);
}).listen(0);
const dodo=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const port=srv.address().port,U="http://localhost:"+port+"/fr/";
  const c=await ouvrir({largeur:360,hauteur:300,sombre:false,echelle:1});
  const vu=async()=>c.js(`(document.getElementById("__v")||{}).textContent||"?"`);
  await c.aller(U);await c.js("navigator.serviceWorker.ready.then(()=>1)");await dodo(1500);
  await c.aller(U);await dodo(800);
  console.log("visite 1 (publication A) :",await vu());await c.capture(OUT+"-1.png");
  version="B";
  await c.aller(U);await dodo(800);
  console.log("visite 2 (B publiee) :",await vu());await c.capture(OUT+"-2.png");
  await dodo(2500);
  await c.aller(U);await dodo(800);
  console.log("visite 3 :",await vu());await c.capture(OUT+"-3.png");
  await c.fermer();srv.close();process.exit(0);
})();
