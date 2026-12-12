/* chang64 offline cache
 *
 * chang64 - a free chess website
 * Copyright (C) 2026 AlexZ1212
 * https://github.com/AlexZ1212/chang64
 *
 * This program is free software: you can redistribute it and/or modify it
 * under the terms of the GNU General Public License as published by the Free
 * Software Foundation, either version 3 of the License, or (at your option)
 * any later version. See https://chang64.com/LICENSE
 *
 * La version du cache est calculee a la construction : chaque build invalide
 * automatiquement le cache des visiteurs. Ne pas figer cette valeur.
 */
/* Le nom porte aussi l'empreinte des fichiers du programme (2026-11-28) :
   une page gardee ici cite ses fichiers /prog/, et deux publications faites
   dans la meme minute ne doivent pas garder une page d'une version dont les
   fichiers ont ete retires depuis (voir PROG_CACHE). */
const CACHE="chang64-202612121249-5ad22b939b";
/* La banque d'exercices (2026-12-05) : son nom suit l'empreinte de ses seuls
   fichiers, jamais celle des textes. Une banque neuve repart d'un cache
   vide : un ancien index de niveau ne se melange jamais a de nouveaux
   morceaux. Les textes ont leur cache au nom fixe, rafraichi fichier par
   fichier en reseau d'abord : il survit a toutes les publications. */
const BANQUE_CACHE="chang64-banque-14adb0615f66";
const TEXTES_CACHE="chang64-textes";
/* Plafond du cache de donnees en OCTETS (2026-10-25), et non plus en nombre
   d'entrees. Les trois entrees du 2026-09-06 visaient des shards de 1 a 2 Mo,
   soit environ 5 Mo, loin des 17 Mo qui avaient fait sauter le quota iOS et
   evince le cache ENTIER, coquille de l'application comprise. Depuis le
   decoupage de la banque, les fichiers pesent 3 Ko a 1,2 Mo et une seance
   ordinaire en demande neuf (index et morceau du niveau, jour.json, ids/,
   theme-counts, rush-pool...) : les trois derniers chassaient ceux du niveau
   et, en mode avion, les exercices ne se chargeaient plus. On garde donc
   l'enveloppe de 5 Mo, mesuree fichier par fichier. */
const DATA_PLAFOND=5*1024*1024;
/* Partage de l'enveloppe entre les deux caches (2026-12-05). Les textes d'une
   langue pesent environ 600 Ko (chapitres, medailles, lecons...). */
const TEXTES_PLAFOND=3*512*1024;
const BANQUE_PLAFOND=DATA_PLAFOND-TEXTES_PLAFOND;
/* Les ecritures du cache de donnees sont mises a la queue leu leu. Mesure
   avant serialisation : cinq shards demandes en meme temps laissaient six
   entrees au lieu de trois, chaque requete lisant keys() avant qu'aucune
   ecriture n'ait atterri, donc aucune ne voyait de raison d'evincer. Le
   plafond ne tenait pas du tout. Ne pas remplacer cette chaine par des
   appels paralleles. */
let fileDeco=Promise.resolve();
/* Range une reponse en fin de file, puis evince par le debut tant que le
   total depasse le plafond. keys() rend les entrees dans leur ordre
   d'insertion : la premiere est la moins recemment utilisee, parce qu'une
   lecture dans le cache repasse aussi par ici (sinon l'index d'un niveau,
   charge une fois puis toujours lu depuis le cache, restait en tete et
   partait le premier). La taille est notee dans un en-tete a l'ecriture,
   pour ne pas relire chaque corps a chaque eviction. L'entree qu'on vient
   de ranger n'est jamais evincee. */
function ranger(c,r,resp,plafond){
  fileDeco=fileDeco.then(()=>resp.blob()).then(b=>{
    const h=new Headers(resp.headers);
    h.set("x-chang64-octets",String(b.size));
    return c.delete(r).then(()=>c.put(r,new Response(b,{status:resp.status,statusText:resp.statusText,headers:h})));
  }).then(()=>c.keys()).then(ks=>Promise.all(ks.map(k=>c.match(k).then(x=>x&&+x.headers.get("x-chang64-octets")||0))).then(tailles=>{
    let total=tailles.reduce((a,t)=>a+t,0);
    const vieux=[];
    for(let i=0;i<ks.length-1&&total>plafond;i++){total-=tailles[i];vieux.push(c.delete(ks[i]));}
    return Promise.all(vieux);
  })).catch(()=>{});
}
/* "/index.html" retire de CORE et du repli hors ligne (2026-10-24) : Pages le
   redirige en 308 vers "/", et une reponse redirigee servie a une navigation
   est refusee par le navigateur. Le repli tombait donc en erreur. */
const CORE=["/","/manifest.webmanifest","/favicon.svg","/favicon.ico","/icon-192.png","/icon-512.png","/openings/"];
/* Le programme hors de la page (2026-11-28) : ses fichiers (/prog/) portent
   l'empreinte de leur contenu dans leur nom, ils ne changent donc jamais.
   Cache a part, au nom fixe, qui survit aux publications : un fichier qui
   n'a pas change n'est pas retelecharge. A l'installation on y range ceux
   de cette version (la page doit marcher hors ligne des la premiere
   visite suivante). A l'activation on ne retire que ceux qui ne servent
   plus : ni a cette version, ni a la precedente. La precedente reste, pour
   une page deja ouverte ou servie juste avant la mise a jour : elle ne doit
   jamais recevoir un fichier neuf melange a ses anciens, ni un trou. */
const PROG_CACHE="chang64-prog";
const PROG=["/prog/app-fonctions-socle.e82d6c86fb.js","/prog/app-fonctions-ecrans.27e57771e4.js","/prog/app-fonctions-membres.108cfeb8c4.js","/prog/app-demarrage.3d0baf1f8e.js","/prog/lecons.fd52c6b8fe.js","/prog/lot-coach.c6828ac8cf.js","/prog/lot-compte.fb6423c0a7.js","/prog/lot-tournoi.2a71c51448.js","/prog/lot-ouvertures.5fa48acd6d.js"];
const PROG_LISTE="/prog/liste-precedente";
self.addEventListener("install",e=>{
  e.waitUntil(Promise.all([caches.open(CACHE).then(c=>c.addAll(CORE)),caches.open(PROG_CACHE).then(c=>c.addAll(PROG))]).then(()=>self.skipWaiting()).catch(()=>{}));
});
function rangerProgramme(){
  return caches.open(PROG_CACHE).then(c=>c.match(PROG_LISTE).then(r=>r?r.json():[]).catch(()=>[]).then(avant=>{
    const garder=new Set(PROG.concat(Array.isArray(avant)?avant:[]));
    return c.keys().then(ks=>Promise.all(ks.filter(k=>{const p=new URL(k.url).pathname;return p!==PROG_LISTE&&!garder.has(p);}).map(k=>c.delete(k))))
      .then(()=>c.put(PROG_LISTE,new Response(JSON.stringify(PROG),{headers:{"content-type":"application/json"}})));
  })).catch(()=>{});
}
/* Les pages de la version precedente (2026-12-05). La visite qui installe une
   version neuve passe encore par l'ancien service worker : sa page (/fr/...)
   est rangee dans l'ancien cache, que l'activation efface. Hors ligne, au
   lancement suivant, la page de langue manquait. On reprend donc les pages
   (adresses en « / ») du dernier ancien cache, s'il n'y a rien de plus neuf :
   leurs fichiers /prog/ sont gardes (rangerProgramme garde la version
   precedente). Une visite en ligne les remplace aussitot (reseau d'abord). */
function reprendrePages(){
  return caches.keys().then(ks=>{
    const vieux=ks.filter(k=>/^chang64-\d{12}-/.test(k)&&k!==CACHE).sort().pop();
    if(!vieux)return;
    return Promise.all([caches.open(vieux),caches.open(CACHE)]).then(([a,n])=>a.keys().then(rs=>Promise.all(rs
      .filter(r=>/\/$/.test(new URL(r.url).pathname))
      .map(r=>n.match(r).then(deja=>deja||a.match(r).then(x=>x&&n.put(r,x)))))));
  }).catch(()=>{});
}
self.addEventListener("activate",e=>{
  e.waitUntil(reprendrePages().then(()=>caches.keys()).then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==BANQUE_CACHE&&k!==TEXTES_CACHE&&k!==PROG_CACHE).map(k=>caches.delete(k)))).then(rangerProgramme).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET")return;
  const url=new URL(r.url);
  if(url.origin!==location.origin)return;
  if(url.pathname.startsWith("/engine/"))return;   // 7 MB engine stays out of the cache
  if(url.pathname.startsWith("/api/"))return;      // compteurs du serveur : jamais en cache
  /* Les shards d'exercices (17 Mo au total : level-1..10, rush-pool,
     puzzle-index) etaient mis en cache sans plafond. Sur iOS le quota par
     origine est etroit et son depassement evince le cache ENTIER, coquille
     de l'application comprise : le site tombait alors hors ligne d'un coup.
     Les exclure a mis la coquille a l'abri, mais au prix d'une perte seche :
     sans reseau, /data/ ne repondait plus du tout, exQuest restait sur
     "Loading…" et le site affichait "Impossible de charger les exercices".
     Un utilisateur en avion perdait donc les exercices, c'est-a-dire la
     moitie du site. Mesure faite en bloquant /data/ : l'echiquier restait
     affiche, vide, sous un message d'erreur.
     Depuis le 2026-09-06 ils reviennent dans un cache A PART, plafonne
     (DATA_PLAFOND). Le cache separe et le plafond traitent la vraie cause
     du probleme iOS, qui etait le volume, pas la mise en cache elle-meme.
     Ne pas remettre ces fichiers dans CACHE : c'est ce melange qui faisait
     tomber la coquille avec les donnees. */
  /* Programme (2026-11-28) : d'abord le cache du programme, sinon le reseau,
     range seulement si la reponse est bonne (jamais une page d'erreur a la
     place d'un script). */
  if(url.pathname.startsWith("/prog/")){
    e.respondWith(caches.open(PROG_CACHE).then(c=>c.match(r).then(hit=>hit||fetch(r).then(resp=>{
      if(resp&&resp.ok)c.put(r,resp.clone()).catch(()=>{});
      return resp;
    }))));
    return;
  }
  /* Les textes (chapitres, badges, nouveautes, lecons, fiches) : reseau
     d'abord, comme les pages (2026-12-02). La page est neuve des la premiere
     visite apres une publication ; ses textes, eux, sortaient encore du cache
     (vu le 02/12 : les chapitres 14 a 16 s'appelaient « … »). */
  const texte=/^\/data\/(chemin|badges|nouveautes|lecons|fiches|legaux|pieges|jour|entraineur)[-.]/.test(url.pathname);
  /* Toujours revalide aupres du serveur : le cache HTTP (dix minutes) rendait
     l'ancien fichier, range ensuite comme neuf jusqu'a la publication suivante. */
  const neuf=()=>fetch(r,{cache:"no-cache"});
  if(texte){
    e.respondWith(new Promise((ok,ko)=>{
      let fini=false;
      const rendre=x=>{if(!fini&&x){fini=true;clearTimeout(minuteur);ok(x);}};
      const depuisCache=()=>caches.open(TEXTES_CACHE).then(c=>c.match(r));
      const minuteur=setTimeout(()=>{depuisCache().then(rendre);},3000);
      neuf().then(resp=>{
        if(resp&&resp.ok){const copy=resp.clone();caches.open(TEXTES_CACHE).then(c=>ranger(c,r,copy,TEXTES_PLAFOND));rendre(resp);return;}
        depuisCache().then(h=>rendre(h||resp));
      }).catch(err=>depuisCache().then(h=>{rendre(h);if(!fini){fini=true;clearTimeout(minuteur);ko(err);}}));
    }));
    return;
  }
  if(url.pathname.startsWith("/data/")){
    e.respondWith(
      caches.open(BANQUE_CACHE).then(c=>c.match(r).then(hit=>{
        if(hit){ranger(c,r,hit.clone(),BANQUE_PLAFOND);return hit;}
        return neuf().then(resp=>{
          if(resp&&resp.ok)ranger(c,r,resp.clone(),BANQUE_PLAFOND);
          return resp;
        });
      }))
      /* Hors ligne et jamais mis en cache : on laisse l'echec remonter tel
         quel, fetchJSON le traduit en message lisible (puzzleDataError). */
    );
    return;
  }
  /* Pages HTML rangees sous leur seul chemin (2026-10-24). La cle etait la
     requete entiere, chaine de requete comprise : "/", "/?fbclid=..." et
     "/?utm_source=..." faisaient chacune une entree de la coquille, sans
     plafond, a chaque lien partage sur un reseau social. C'est exactement le
     gonflement qui fait sauter le quota iOS (voir DATA_PLAFOND plus haut). Aucune
     page ne lit sa chaine de requete cote serveur : le HTML est le meme, une
     seule entree suffit. Le reseau recoit toujours l'adresse complete. Les
     autres fichiers gardent leur requete pour cle. */
  const page=r.mode==="navigate"||(r.headers.get("accept")||"").includes("text/html");
  const cle=page?url.origin+url.pathname:r;
  /* Repli hors ligne dans la langue de la page demandee (2026-10-25) :
     l'accueil de cette langue s'il a deja ete visite, sinon "/". */
  const langue=/^\/(fr|es|pt|de|ru|it|tr|pl|id)\//.exec(url.pathname);
  const repli=()=>(langue?caches.match("/"+langue[1]+"/"):Promise.resolve()).then(h=>h||caches.match("/"));
  /* Les pages en RESEAU D'ABORD (2026-12-01, choix d'Alexandre). En cache
     d'abord, la visite qui suivait une publication montrait encore l'ancienne
     page : c'etait l'ancien service worker qui repondait, depuis son cache,
     pendant que le nouveau s'installait (une version du 24/11 vue le 01/12).
     La page vient maintenant du reseau, rangee au passage ; le cache ne sert
     que si le reseau ne repond pas en 3 s, s'il echoue (hors ligne) ou s'il
     rend une erreur. Une reponse redirigee n'est jamais rangee (le
     navigateur la refuse pour une navigation, voir CORE). Le reste
     (/prog/, /data/, images, polices) garde son cache, plus haut. */
  if(page){
    e.respondWith(new Promise(ok=>{
      let fini=false;
      const rendre=x=>{if(!fini&&x){fini=true;clearTimeout(minuteur);ok(x);}};
      const depuisCache=()=>caches.match(cle).then(h=>h||repli());
      const minuteur=setTimeout(()=>{depuisCache().then(rendre);},3000);
      fetch(r).then(resp=>{
        if(resp&&resp.ok&&!resp.redirected){const copy=resp.clone();caches.open(CACHE).then(c=>c.put(cle,copy)).catch(()=>{});rendre(resp);return;}
        depuisCache().then(h=>rendre(h||resp));
      }).catch(()=>depuisCache().then(h=>{rendre(h);if(!fini){fini=true;clearTimeout(minuteur);ok(Response.error());}}));
    }));
    return;
  }
  e.respondWith(
    caches.match(cle).then(hit=>hit||fetch(r).then(resp=>{
      const copy=resp.clone();
      caches.open(CACHE).then(c=>c.put(cle,copy)).catch(()=>{});
      return resp;
    }).catch(repli))
  );
});
/* Notifications de la correspondance (2026-11-28). Le serveur des parties
   envoie un message chiffre : { t: titre, c: texte, id: partie, g: genre,
   l: langue }. On l'affiche toujours (un navigateur retire la permission a
   un site qui recoit des messages sans rien montrer). Une notification par
   partie : la suivante remplace la precedente (tag). */
const LANGUES_APP=["en","fr","es","pt","de","ru","it","tr","pl","id"];
self.addEventListener("push",e=>{
  let d={};
  try{d=e.data?e.data.json():{};}catch(x){}
  if(!d||typeof d!=="object")d={};
  const id=typeof d.id==="string"&&/^[a-z2-9]{12}$/.test(d.id)?d.id:"";
  const l=LANGUES_APP.includes(d.l)?d.l:"en";
  e.waitUntil(self.registration.showNotification(typeof d.t==="string"&&d.t?d.t.slice(0,80):"chang64",{
    body:typeof d.c==="string"?d.c.slice(0,200):"",icon:"/icon-192.png",tag:"c64-"+(id||(d.g==="jour"?"jour":"parties")),renotify:true,lang:l,
    data:{id,g:typeof d.g==="string"?d.g.slice(0,12):"",l}
  }));
});
/* Un toucher : la partie s'ouvre dans l'application deja ouverte, sinon
   l'application s'ouvre dessus. Une invitation mene a la liste des parties,
   jamais dans la partie (y entrer, c'est l'accepter). */
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const d=e.notification.data||{};
  const id=typeof d.id==="string"&&/^[a-z2-9]{12}$/.test(d.id)?d.id:"";
  const base=LANGUES_APP.includes(d.l)&&d.l!=="en"?"/"+d.l+"/":"/";
  /* Rappel des tournois (2026-12-01) : l'arene. */
  /* Rappel de l'exercice du jour (2026-12-06) : l'exercice du jour. */
  /* Defis entre membres (2026-12-12) : les duels ; invitation en direct : la liste. */
  const url=base+(d.g==="jour"?"#daily":d.g==="tournoi"?"#tournoi":d.g==="defi"||d.g==="defiFini"?"#defis-membres":id&&d.g!=="invite"&&d.g!=="direct"?"#partie="+id:"#parties");
  const accueil=u=>{try{const p=new URL(u).pathname;return p==="/"||LANGUES_APP.some(x=>p==="/"+x+"/");}catch(x){return false;}};
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{
    const app=cs.filter(c=>accueil(c.url));
    const c=app.find(x=>x.visibilityState==="visible")||app[0];
    if(c){
      c.postMessage({c64:"notif",id,g:d.g||""});
      return c.focus?c.focus().catch(()=>{}):null;
    }
    return self.clients.openWindow(url);
  }));
});
