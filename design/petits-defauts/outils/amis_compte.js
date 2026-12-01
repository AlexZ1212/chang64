/* Nombre de requetes /api/compte/amis : chargement d'un membre (7 s), puis Jouer > Contre un ami. */
const path=require("path"),fs=require("fs");const {ouvrir}=require(path.join(process.argv[2],"tests/outils/chrome_sans_fenetre.js"));
const BASE=process.argv[3],AVANT=process.argv[4]?fs.readFileSync(process.argv[4],"utf8"):"";
const SIMU=fs.readFileSync(path.join(__dirname,"simu_amis.js"),"utf8");
const MEMBRE=`localStorage.setItem("chang64:compte",JSON.stringify({pseudo:"Moi",cle:"moi",version:1,dev:"abc123",n:0,sync:0}));`;
(async()=>{const c=await ouvrir({largeur:360,hauteur:740});
await c.aller(BASE+"/fr/");await c.js(`localStorage.clear();${MEMBRE}1`);
await c.aller(BASE+"/fr/");await c.js(SIMU+";1");
if(AVANT)await c.js(`(0,eval)(${JSON.stringify(AVANT)});1`);
await c.attendre(4500);await c.js(`setMode("friend");setTimeout(()=>{if(typeof menuOuvrir==="function")menuOuvrir();},30);setTimeout(()=>{if(typeof directPanneau==="function")directPanneau();},60);1`);await c.attendre(3000);
const a=await c.js("JSON.stringify(window.__amis)");
await c.js(`menuFermer&&menuFermer();setMode("jouer");cpaT=0;window.__amis.length=0;setMode("friend");setTimeout(()=>{if(typeof menuOuvrir==="function")menuOuvrir();},20);setTimeout(()=>directPanneau(),40);1`);await c.attendre(1500);
console.log((AVANT?"AVANT":"APRES")+" | chargement (7 s) : "+a+" | liste perimee, Contre un ami + menu + panneau dans la meme seconde : "+await c.js("JSON.stringify(window.__amis)"));
await c.fermer();process.exit(0);})();
