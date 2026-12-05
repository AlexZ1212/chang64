/* Verification automatique de chang64.
   Lancement : node tests/check_service_worker.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (ajoute le 2026-09-06, apres un defaut trouve en
   audit) : les shards d'exercices avaient ete exclus du service worker pour
   proteger la coquille de l'application du quota iOS. La protection marchait,
   mais elle coutait tout l'acces hors ligne aux exercices : sans reseau, le
   site affichait "Impossible de charger les exercices".
   Ils sont revenus dans un cache separe et plafonne. Ce test verifie le
   contrat qui rend les deux choses vraies en meme temps, parce qu'il est
   facile de casser l'une en touchant a l'autre :
     - un cache DISTINCT pour les donnees, jamais melange a la coquille ;
     - un plafond d'entrees, sinon on retombe sur les 17 Mo d'origine ;
     - des ecritures serialisees, sans quoi le plafond ne tient pas du tout
       (mesure : six entrees au lieu de trois avec des ecritures paralleles) ;
     - les deux caches epargnes par le menage de l'activation.
   Le comportement reel hors ligne demande un vrai navigateur et n'est pas
   verifiable ici ; ce test garde la forme, pas le vecu. */
const SITE = require("path").join(__dirname, "..", "site");
const fs=require("fs");
const sw=fs.readFileSync(SITE+"/sw.js","utf8");
let ok=0,ko=0;
const T=(n,c,d)=>{if(c){ok++;console.log("  OK   "+n)}else{ko++;console.log("  FAIL "+n+(d?"  -> "+d:""))}};

console.log("\n--- Deux caches distincts ---");
/* Depuis le 2026-11-28 le nom porte aussi l'empreinte des fichiers du
   programme (/prog/), voir build_site.js ; le programme a son propre cache. */
T("cache de la coquille", /const CACHE="chang64-\d+-[0-9a-f]{10}"/.test(sw), (sw.match(/const CACHE="[^"]*"/)||[])[0]);
T("cache du programme a part, au nom fixe", /const PROG_CACHE="chang64-prog"/.test(sw));
/* Depuis le 2026-10-25, la version du cache de donnees est une empreinte
   du contenu de data/ (hexadecimale), plus l'heure du build. */
/* Depuis le 2026-12-05, deux caches de donnees : la banque, nommee par
   l'empreinte de ses seuls fichiers, et les textes, au nom fixe. Un texte
   publie ne vide plus les exercices gardes hors ligne. */
T("cache de la banque separe", /const BANQUE_CACHE="chang64-banque-[0-9a-f]{12}"/.test(sw));
T("cache des textes a part, au nom fixe", /const TEXTES_CACHE="chang64-textes"/.test(sw));
T("plus de cache de donnees unique", !/DATA_CACHE|chang64-data-/.test(sw));
T("les deux versionnes par la construction",
  (sw.match(/chang64-\d+/)||[])[0]&&(sw.match(/chang64-banque-[0-9a-f]+/)||[])[0]);
{
  /* L'empreinte suit la banque : on la recalcule ici sur site/data, sans
     les textes (meme liste que la regle « texte » de sw.js). */
  const liste=(sw.match(/const texte=\/\^\\\/data\\\/\(([a-z|]+)\)/)||[])[1]||"";
  T("la liste des textes est lue dans sw.js", liste.split("|").length>=8 && liste.includes("jour") && !/level|rush|ids|codes|theme/.test(liste), liste);
  const estTexte=rel=>new RegExp("^data/("+liste+")[-.]").test(rel);
  const h=require("crypto").createHash("sha1"), path=require("path");
  const parcourir=d=>{for(const n of fs.readdirSync(d).sort()){const f=path.join(d,n);
    if(fs.statSync(f).isDirectory())parcourir(f);
    else{const rel=path.relative(SITE,f).replace(/\\/g,"/");if(!estTexte(rel))h.update(rel+"\n").update(fs.readFileSync(f));}}};
  parcourir(path.join(SITE,"data"));
  const attendue=h.digest("hex").slice(0,12), lue=(sw.match(/chang64-banque-([0-9a-f]+)/)||[])[1];
  T("version de la banque = empreinte de data/ sans les textes", lue===attendue, lue+" / "+attendue);
  /* La vraie cause du 05/12 : rush-pool.json tire avec Math.random() a chaque
     construction, donc une empreinte neuve a chaque publication. */
  const b=fs.readFileSync(path.join(__dirname,"..","build_site.js"),"utf8");
  const rush=b.slice(b.indexOf("const RUSH_CAP_PER_THEME"),b.indexOf('"/data/rush-pool.json"'));
  T("le tirage du Sprint est fixe (pas de Math.random)", rush.length>200 && !/Math\.random/.test(rush));
}
T("les shards ne vont pas dans le cache de la coquille",
  !/\/data\/[\s\S]{0,400}caches\.open\(CACHE\)/.test(sw));

console.log("\n--- Les shards sont bien servis, plus exclus ---");
T("plus de sortie seche sur /data/", !/startsWith\("\/data\/"\)\)return;/.test(sw), "l'ancienne exclusion est revenue");
T("/data/ passe par le cache de la banque", /startsWith\("\/data\/"\)[\s\S]{0,200}BANQUE_CACHE/.test(sw));
T("les textes passent par le cache des textes", /const depuisCache=\(\)=>caches\.open\(TEXTES_CACHE\)/.test(sw));

console.log("\n--- Le plafond ---");
/* Plafond en octets depuis le 2026-10-25 (trois entrees ne gardaient plus
   les fichiers du niveau, voir le scenario de seance plus bas). */
const plafond=(sw.match(/const DATA_PLAFOND=([\d*]+);/)||[])[1];
const octets=plafond?plafond.split("*").reduce((a,x)=>a*+x,1):0;
T("un plafond en octets est defini", !!plafond, plafond);
T("plafond raisonnable (2 a 6 Mo)", octets>=2*1048576&&octets<=6*1048576, octets);
T("les ecritures sont serialisees", /fileDeco=fileDeco\.then/.test(sw),
  "sans file d'attente le plafond ne tient pas");

console.log("\n--- Le menage de l'activation ---");
T("l'activation epargne les deux caches",
  /k!==CACHE&&k!==BANQUE_CACHE&&k!==TEXTES_CACHE/.test(sw), "un des caches serait efface a chaque activation");
T("l'activation epargne aussi le cache du programme", /k!==PROG_CACHE/.test(sw));

console.log("\n--- Le moteur reste dehors ---");
T("les 7 Mo du moteur ne sont pas mis en cache", /startsWith\("\/engine\/"\)\)return;/.test(sw));

console.log("\n--- Les en-tetes des donnees sont explicites ---");
const h=fs.readFileSync(SITE+"/_headers","utf8");
T("/data/ a une regle de cache declaree", /\/data\/\*/.test(h)&&/Cache-Control/.test(h.split("/data/*")[1]||""));

/* Ajoute le 2026-10-24 (audit) : la coquille rangeait chaque page sous sa
   requete entiere, donc "/", "/?fbclid=..." et "/?utm_source=..." faisaient
   trois entrees, sans plafond. Cette partie-ci execute vraiment sw.js, dans
   un bac a sable avec un faux Cache API qui, comme le vrai, distingue les
   cles par adresse complete. On compte ce qui atterrit dans chaque cache. */
console.log("\n--- Les pages HTML ignorent la chaine de requete ---");
(async()=>{
  const vm=require("vm");
  const ORIGINE="https://chang64.com";
  const magasins=new Map();
  const cleDe=k=>typeof k==="string"?new URL(k,ORIGINE).href:k.url;
  const ouvrir=nom=>{
    if(!magasins.has(nom)){
      const m=new Map();
      magasins.set(nom,{
        m,
        match:k=>Promise.resolve(m.get(cleDe(k))),
        put:(k,v)=>{m.set(cleDe(k),v);return Promise.resolve();},
        keys:()=>Promise.resolve([...m.keys()].map(u=>({url:u}))),
        delete:k=>Promise.resolve(m.delete(cleDe(k))),
        addAll:()=>Promise.resolve()
      });
    }
    return Promise.resolve(magasins.get(nom));
  };
  const caches={
    open:ouvrir,
    keys:()=>Promise.resolve([...magasins.keys()]),
    delete:n=>Promise.resolve(magasins.delete(n)),
    match:async k=>{for(const c of magasins.values()){const v=c.m.get(cleDe(k));if(v)return v;}}
  };
  const ecouteurs={};
  /* Vraies Response de Node : sw.js lit blob() et les en-tetes pour peser
     les entrees. Le corps a la taille du fichier publie s'il existe. */
  let reseau=true;
  const taille=u=>{const f=SITE+new URL(u).pathname;return fs.existsSync(f)&&fs.statSync(f).isFile()?fs.statSync(f).size:10;};
  const bac={
    caches,URL,Promise,console,location:{origin:ORIGINE},Response,Headers,setTimeout,clearTimeout,   // un vrai service worker les a (minuteur des pages, 2026-12-01)
    fetch:r=>reseau?Promise.resolve(new Response(new Uint8Array(taille(r.url)),{status:200})):Promise.reject(new TypeError("hors ligne")),
    self:{addEventListener:(t,f)=>{ecouteurs[t]=f;},skipWaiting(){},clients:{claim(){}}}
  };
  vm.runInNewContext(sw,bac);
  const requete=(chemin,html)=>({method:"GET",url:ORIGINE+chemin,mode:html?"navigate":"cors",
    headers:{get:n=>n==="accept"?(html?"text/html,application/xhtml+xml":"*/*"):null}});
  const servir=async(chemin,html)=>{
    let p=null;
    ecouteurs.fetch({request:requete(chemin,html),respondWith:x=>{p=x;}});
    if(p)await p;
    await new Promise(r=>setTimeout(r,20));   // les put() partent apres la reponse
    return !!p;
  };
  const coquille=()=>{const n=[...magasins.keys()].find(k=>/^chang64-\d+-[0-9a-f]+$/.test(k));return n?[...magasins.get(n).m.keys()]:[];};
  const donnees=()=>{const n=[...magasins.keys()].find(k=>/^chang64-banque-/.test(k));return n?[...magasins.get(n).m.keys()]:[];};
  const textes=()=>magasins.has("chang64-textes")?[...magasins.get("chang64-textes").m.keys()]:[];

  for(const q of ["/","/?fbclid=IwAR0abc","/?utm_source=twitter&utm_medium=social"])await servir(q,true);
  const accueil=coquille().filter(u=>new URL(u).pathname==="/");
  T("trois visites de l'accueil, une seule entree", accueil.length===1, accueil.join(" | "));
  T("l'entree est rangee sans chaine de requete", accueil[0]===ORIGINE+"/", accueil[0]);
  for(const q of ["/openings/?ref=a","/openings/?ref=b"])await servir(q,true);
  T("idem pour une autre page", coquille().filter(u=>u.includes("/openings/")).length===1,
    coquille().filter(u=>u.includes("/openings/")).join(" | "));

  /* Ce qui ne doit pas bouger : /data/ garde sa propre cle et son cache,
     /engine/ n'est jamais intercepte. */
  await servir("/data/level-3.json?v=1",false);
  T("/data/ va toujours dans le cache de donnees", donnees().some(u=>u.endsWith("/data/level-3.json?v=1")), donnees().join(" | "));
  T("/data/ ne passe pas par la coquille", !coquille().some(u=>u.includes("/data/")));
  T("/engine/ n'est toujours pas intercepte", (await servir("/engine/stockfish.wasm",false))===false);
  await servir("/manifest.webmanifest?v=2",false);
  T("un fichier non HTML garde sa requete pour cle", coquille().includes(ORIGINE+"/manifest.webmanifest?v=2"));
  /* Programme hors de la page (2026-11-28) : /prog/ a son propre cache. */
  await servir("/prog/app-demarrage.0123456789.js",false);
  const prog=()=>magasins.has("chang64-prog")?[...magasins.get("chang64-prog").m.keys()]:[];
  T("/prog/ va dans le cache du programme", prog().some(u=>String(u).includes("/prog/app-demarrage.0123456789.js")), prog().join(" | "));
  T("/prog/ ne passe pas par la coquille", !coquille().some(u=>u.includes("/prog/")));

  /* Ajoute le 2026-10-25 : en mode avion sur iPhone, les exercices ne se
     chargeaient plus. Une seance ordinaire demande neuf fichiers (mesure
     dans jsdom : exercices, exercice du jour, motifs, Sprint) et les trois
     places du cache ne gardaient que les derniers. On rejoue cette seance
     avec les tailles reelles, puis on coupe le reseau. */
  console.log("\n--- Une seance, puis le mode avion ---");
  const nomDonnees=[...magasins.keys()].find(k=>/^chang64-banque-/.test(k));
  magasins.get(nomDonnees).m.clear();
  const seance=["/data/level-1.json","/data/level-1-0.json","/data/jour.json","/data/ids/12.json",
    "/data/level-2.json","/data/level-2-2.json","/data/theme-counts.json","/data/rush-pool.json"];
  for(const f of seance)await servir(f,false);
  await new Promise(r=>setTimeout(r,50));
  const garde=f=>donnees().includes(ORIGINE+f)||textes().includes(ORIGINE+f);
  T("toute la seance tient dans le cache", seance.every(garde), seance.filter(f=>!garde(f)).join(" "));
  T("jour.json va avec les textes, pas dans la banque", textes().includes(ORIGINE+"/data/jour.json") && !donnees().includes(ORIGINE+"/data/jour.json"));
  reseau=false;
  const horsLigne=async chemin=>{let p=null;
    ecouteurs.fetch({request:requete(chemin,false),respondWith:x=>{p=x;}});
    try{const rep=await p;return !!(rep&&rep.ok!==false);}catch(e){return false;}};
  T("hors ligne : index du niveau servi", await horsLigne("/data/level-1.json"));
  T("hors ligne : morceau du niveau servi", await horsLigne("/data/level-1-0.json"));

  /* Plafond : on enchaine des morceaux jusqu'a depasser 5 Mo. Le total doit
     rester sous le plafond, et l'index du niveau, relu a chaque seance, doit
     survivre a l'eviction. */
  reseau=true;
  const morceaux=fs.readdirSync(SITE+"/data").filter(n=>/^level-[3-9]-\d+\.json$/.test(n)).slice(0,40);
  for(const n of morceaux){await servir("/data/"+n,false);await servir("/data/level-1.json",false);}
  await new Promise(r=>setTimeout(r,100));
  const magasin=magasins.get(nomDonnees).m;
  let total=0;for(const v of magasin.values())total+=+v.headers.get("x-chang64-octets")||0;
  const textesPlafond=((sw.match(/const TEXTES_PLAFOND=([\d*]+);/)||[])[1]||"0").split("*").reduce((a,x)=>a*+x,1);
  T("le cache de la banque reste sous sa part du plafond", total<=octets-textesPlafond, total+" octets pour "+magasin.size+" entrees");
  T("des entrees ont bien ete evincees", !donnees().includes(ORIGINE+"/data/rush-pool.json"));
  T("l'index relu survit a l'eviction", donnees().includes(ORIGINE+"/data/level-1.json"));

  /* Les pages de la version precedente (2026-12-05) : la visite qui installe
     une version neuve range sa page dans l'ancien cache, efface a
     l'activation. Hors ligne, la page de langue manquait. */
  console.log("\n--- Activation : la page de langue de la version precedente est reprise ---");
  const ancien=await ouvrir("chang64-202601010000-0123456789");
  await ancien.put(ORIGINE+"/fr/",new Response("ancienne page"));
  await ancien.put(ORIGINE+"/fonts/x.woff2",new Response("x"));
  const nomCoquille=[...magasins.keys()].find(k=>/^chang64-\d+-[0-9a-f]+$/.test(k)&&k!=="chang64-202601010000-0123456789");
  await magasins.get(nomCoquille).put(ORIGINE+"/",new Response("accueil neuf"));
  let fin=null;ecouteurs.activate({waitUntil:p=>{fin=p;}});await fin;
  T("l'ancien cache de la coquille est efface", !magasins.has("chang64-202601010000-0123456789"));
  T("la page /fr/ est reprise dans le cache neuf", coquille().includes(ORIGINE+"/fr/"), coquille().join(" | "));
  T("rien d'autre n'est repris (pas de police)", !coquille().includes(ORIGINE+"/fonts/x.woff2"));
  T("une page deja neuve n'est pas ecrasee", (await (await magasins.get(nomCoquille).match(ORIGINE+"/")).text())==="accueil neuf");
  T("la banque et les textes survivent a l'activation", magasins.has(nomDonnees)&&magasins.has("chang64-textes"));
})().catch(e=>{ko++;console.log("  FAIL execution de sw.js  -> "+e.message);}).then(()=>{
  console.log("\n=== "+ok+" OK, "+ko+" FAIL ===");
  process.exit(ko?1:0);
});
