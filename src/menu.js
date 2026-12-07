/* ==========================================================
   MENU (2026-11-15, demande d'Alexandre)
   ========================================================== */
/* Un tiroir qui glisse depuis la droite et reunit ce qui etait disperse :
   statistiques et badges (consultables sans quitter l'ecran en cours),
   nouveautes, preferences, accessibilite, langues, mentions. Colle apres
   badges.js par build_site.js ; le build pose le nombre de
   nouveautes publiees (data/nouveautes-<langue>.json). Un point laiton sur le
   bouton signale une nouveaute pas encore lue : on retient le NOMBRE de
   nouveautes deja vues (chang64:nouveautesLues), plus robuste qu'une date. */
const MENU_NOMBRE=__NOUVEAUTES_NOMBRE__;
let menuAvant=null,menuNouveautes=null;
function menuEl(id){return document.getElementById(id);}
function menuVu(){try{return Number(localStorage.getItem("chang64:nouveautesLues"))||0;}catch(e){return 0;}}
/* Point d'aiguillage « menu:point » (aiguillage.js, 2026-11-29) : le point
   des defis entre membres (compte.js) s'ajoute apres ; menuPointNouveautes est
   le coeur. */
function menuPoint(){return aiguiller("menu:point",this,arguments,menuPointNouveautes);}
function menuPointNouveautes(){
  const nouveau=MENU_NOMBRE>menuVu();
  const p=menuEl("btnMenuPoint"),q=menuEl("menuNouveau");
  if(p)p.hidden=!nouveau;
  if(q)q.hidden=!nouveau;
}
/* Libelles poses par t() au chargement (data-t = la phrase anglaise). */
function menuTraduire(){
  document.querySelectorAll("#menuTiroir [data-t],#btnMenu[data-t-label]").forEach(e=>{
    if(e.dataset.t)e.textContent=t(e.dataset.t);
    if(e.dataset.tLabel)e.setAttribute("aria-label",t(e.dataset.tLabel));
  });
  ["menuFermer","menuRetour"].forEach(id=>{const e=menuEl(id);if(e&&e.dataset.tLabel)e.setAttribute("aria-label",t(e.dataset.tLabel));});
  menuLangues();
}
/* Le selecteur de langue vit dans le tiroir : sa liste y reste ouverte, sans
   le bouton qui la depliait. ui3.js le referme a tout clic ailleurs (comme
   une liste deroulante) : on le rouvre aussitot tant que le tiroir est
   ouvert, et apres le clic qui vient d'ouvrir le tiroir. */
function menuLangues(){
  const ls=menuEl("langSwitch");if(!ls)return;
  if(!ls.dataset.menu){
    ls.dataset.menu="1";
    ls.addEventListener("toggle",()=>{const r=menuEl("menuTiroir");if(!ls.open&&r&&!r.hidden)ls.open=true;});
  }
  ls.open=true;setTimeout(()=>{ls.open=true;},0);
}
/* Vue du tiroir (point d'aiguillage « menu:vue », aiguillage.js, 2026-11-29) :
   les vues ajoutees par d'autres fichiers (objectif, defis, app, compte,
   joueurs, duels entre membres) s'abonnent ; menuVueMontrer est le coeur. */
function menuVue(nom){return aiguiller("menu:vue",this,arguments,menuVueMontrer);}
function menuVueMontrer(nom){
  const vues={accueil:"menuAccueil",stats:"menuStats",badges:"menuBadges",nouveautes:"menuNouveautes",inviter:"menuInviterVue",langues:"menuLanguesVue",transfert:"menuTransfertVue",reset:"menuResetVue"};
  for(const [k,id] of Object.entries(vues)){const e=menuEl(id);if(e)e.hidden=k!==nom;}
  const titres={accueil:"Menu",stats:"Statistics",badges:"Badges",nouveautes:"What's new",inviter:"Invite to chang64",langues:"Language",transfert:"Continue on another device",reset:"Reset my progress"};
  menuEl("menuTitre").textContent=t(titres[nom]);
  menuEl("menuRetour").hidden=nom==="accueil";
  if(nom==="stats")menuStats();
  if(nom==="badges")menuBadges();
  /* La remise a zero se rearme a chaque ouverture : la confirmation ne reste
     jamais deployee d'une visite a l'autre. */
  menuResetArmer(false);
  if(nom==="nouveautes")menuListeNouveautes();
  if(nom==="langues"){menuLangues();const a=document.querySelector('#menuTiroir .langmenu a[aria-current="true"]');if(a)setTimeout(()=>a.focus({preventScroll:true}),mouvementCalme()?0:280);}
  const v=menuEl(vues[nom]);if(v){v.scrollTop=0;if(nom!=="accueil"&&!mouvementCalme()&&v.animate)v.animate([{opacity:0,transform:"translateX(18px)"},{opacity:1,transform:"none"}],{duration:260,easing:"cubic-bezier(.22,.7,.3,1)"});}
}
/* Remise a zero en deux temps (2026-11-19) : depuis le menu, un seul appui
   au mauvais endroit ne doit rien effacer. #btnReset garde son role (ui.js,
   compte.js) ; il n'apparait qu'apres « Tout reinitialiser ». */
function menuResetArmer(oui){
  const d=menuEl("btnResetDemande"),c=menuEl("resetConfirme");
  if(d)d.hidden=!!oui;
  if(c)c.hidden=!oui;
}
/* Point d'aiguillage « menu:ouvrir » (aiguillage.js, 2026-11-29) : les defis
   entre membres (compte.js) se relisent apres ; menuDeplier est le coeur. */
function menuOuvrir(){return aiguiller("menu:ouvrir",this,arguments,menuDeplier);}
function menuDeplier(){
  const r=menuEl("menuTiroir");if(!r||!r.hidden)return;
  menuAvant=document.activeElement;
  menuTraduire();menuResume();
  menuVue("accueil");
  r.hidden=false;
  menuEl("btnMenu").setAttribute("aria-expanded","true");
  document.documentElement.classList.add("menu-ouvert");
  requestAnimationFrame(()=>r.classList.add("ouvert"));
  menuEl("menuFermer").focus();
}
/* Point d'aiguillage « menu:fermer » (aiguillage.js, 2026-11-29) : la fiche
   d'un membre et le grand tableau des joueurs (compte.js) se ferment avant ;
   menuReplier est le coeur. */
function menuFermer(){return aiguiller("menu:fermer",this,arguments,menuReplier);}
function menuReplier(){
  const r=menuEl("menuTiroir");if(!r||r.hidden)return;
  r.classList.remove("ouvert");
  menuEl("btnMenu").setAttribute("aria-expanded","false");
  document.documentElement.classList.remove("menu-ouvert");
  const fin=()=>{r.hidden=true;};
  if(mouvementCalme())fin();else setTimeout(fin,260);
  if(menuAvant&&menuAvant.focus&&document.contains(menuAvant))menuAvant.focus();
}
/* Raccourci sous chaque entree : la notation, le nombre de badges. */
function menuResume(){
  ensureProgFields();
  const s=menuEl("menuResume");if(s)s.textContent=String(prog.rating||800);
  /* Le code de transfert est la solution sans compte : un membre connecte
     n'en a pas besoin, sa progression suit son compte. */
  {const l=menuEl("menuTransfertLigne");if(l)l.hidden=typeof cp!=="undefined"&&!!cp;}
  {const l=menuEl("menuAmisLigne");if(l)l.hidden=!(typeof cp!=="undefined"&&cp);}
  if(typeof cpaPoint==="function")cpaPoint();
  if(typeof cpaCharger==="function"&&typeof cp!=="undefined"&&cp)cpaCharger();
  const la=document.querySelector('#menuTiroir .langmenu a[aria-current="true"]'),ld=menuEl("menuLangueActuelle");if(la&&ld)ld.textContent=la.textContent;
  const b=menuEl("menuBadgesCompte");
  if(b){const vis=BADGES.filter(bxVisible);b.textContent=prog.badges.filter(id=>vis.some(x=>x.id===id)).length+"/"+vis.length;}
  menuPoint();
}
/* Statistiques rangees par categorie (2026-11-22, demande d'Alexandre) :
   Exercices, Parties contre l'ordinateur, Parties entre membres, Activite.
   Chaque categorie a son titre (.stats-cat) ; a l'interieur, toujours les
   memes briques : des tuiles pour les chiffres (statsTuiles), un cadre pour
   chaque graphe (.menu-graphe) sous son petit titre (.tiroir-section), une
   barre pour gagnees / nulles / perdues (statsBilan), un depliant pour
   l'explication (.menu-explication). */
function statsCat(nom){return '<h3 class="stats-cat">'+echapper(t(nom))+"</h3>";}
function statsSous(nom){return '<p class="tiroir-section">'+echapper(t(nom))+"</p>";}
/* Le chiffre d'une tuile (27/11, « 114/286 » sortait de sa case sur l'iPhone
   d'Alexandre) : --n dit combien de signes il compte, et le CSS
   (.menu-tuile b) reduit la police pour qu'ils tiennent dans la largeur de
   la case. Chiffres a chasse fixe : la largeur se calcule sans mesurer. */
function tuileChiffre(v){const s=String(v);return '<b style="--n:'+Math.max(4,s.length)+'">'+echapper(s)+"</b>";}
function statsTuiles(tuiles,opt){
  return '<div class="menu-tuiles'+(opt&&opt.trois?" trois":"")+'"'+(opt&&opt.id?' id="'+opt.id+'"':"")+">"+tuiles.map(([l,v])=>
    '<div class="menu-tuile">'+tuileChiffre(v)+"<span>"+echapper(t(l))+"</span></div>").join("")+"</div>";
}
/* Gagnees, nulles, perdues en une barre : la part des victoires se lit d'un
   coup d'oeil, les trois nombres restent ecrits dessous. Rien sans partie. */
function statsBilan(v,n,d){
  const tot=v+n+d;
  if(!(tot>0))return "";
  const pc=pourcentTexte(v/tot);
  const cases=[["g","Won",v],["n","Drawn",n],["p","Lost",d]];
  return '<div class="stats-bilan"><p class="stats-bilan-tete">'+echapper(t("{pc} of games won",{pc:"\u0001"})).replace("\u0001","<b>"+echapper(pc)+"</b>")+"</p>"+
    '<div class="stats-barre" role="img" aria-label="'+echapper(cases.map(([,k,x])=>x+" "+t(k,{n:x})).join(", "))+'">'+
    cases.filter(c=>c[2]>0).map(([c,,x])=>'<i class="'+c+'" style="flex-grow:'+x+'"></i>').join("")+"</div>"+
    '<ul class="stats-legende">'+cases.map(([c,k,x])=>'<li class="'+c+'"><b>'+x+"</b> "+echapper(t(k,{n:x}))+"</li>").join("")+"</ul></div>";
}
/* Gagnees, nulles, perdues par cadence (2026-11-23, choix d'Alexandre sur
   maquette : une ligne de pastilles qui defile, une seule barre). Le serveur
   des parties range depuis ce jour chaque resultat dans sa famille (dir.f :
   b Blitz, r Rapide, c Classique, k Correspondance, chacune [gagnees, nulles,
   perdues]). Les parties jouees avant restent dans le total (« Toutes »),
   sans famille. Tant qu'aucune partie n'est rangee dans une famille, ou
   devant une fiche d'avant, la barre du total s'affiche seule, comme avant. */
function statsNb(x){return Math.max(0,Math.floor(+x||0));}
function statsFamillesLire(dir){
  const f=dir&&dir.f&&typeof dir.f==="object"?dir.f:null,out={};
  if(!f||typeof ELO_FAMILLES==="undefined")return null;
  let tot=0;
  for(const [c] of ELO_FAMILLES){
    const x=Array.isArray(f[c])?f[c]:[];
    out[c]=[statsNb(x[0]),statsNb(x[1]),statsNb(x[2])];
    tot+=out[c][0]+out[c][1]+out[c][2];
  }
  return tot>0?out:null;
}
function statsFamilles(dir){
  const d=dir&&typeof dir==="object"?dir:{},total=statsBilan(statsNb(d.v),statsNb(d.n),statsNb(d.d));
  if(!total)return "";
  /* « Resultats » (2026-11-23, choix d'Alexandre) : le sous-titre disait
     « Parties en direct », faux depuis que la pastille Correspondance est la. */
  if(!statsFamillesLire(d))return statsSous("Results")+total;
  return statsSous("Results")+
    '<div class="defile stats-cadences"><div class="tc-cats" role="group" aria-label="'+echapper(t("Time control"))+'">'+
    '<button type="button" data-f="" aria-pressed="true">'+echapper(t("All"))+"</button>"+
    ELO_FAMILLES.map(([c,nom])=>'<button type="button" data-f="'+c+'" aria-pressed="false">'+echapper(t(nom))+"</button>").join("")+
    '</div></div><div id="menuDirectBilan" aria-live="polite">'+total+"</div>";
}
/* Une pastille : la barre montre sa famille. Une famille sans partie le dit
   en une phrase, plutot qu'une pastille grisee qu'on ne peut pas toucher. */
function statsFamillesBrancher(e,dir){
  const f=statsFamillesLire(dir);
  if(!f)return;
  statsRangeeBrancher(e.querySelector(".tc-cats"),e.querySelector("#menuDirectBilan"),c=>c?f[c]:[statsNb(dir.v),statsNb(dir.n),statsNb(dir.d)]);
}
/* Une rangee de pastilles et sa zone : toucher une pastille montre la barre
   de sa sorte (lire(c) rend [gagnees, nulles, perdues] ; c vide : toutes). */
function statsRangeeBrancher(rangee,zone,lire){
  if(!rangee||!zone)return;
  rangee.addEventListener("click",ev=>{
    const b=ev.target&&ev.target.closest?ev.target.closest("button[data-f]"):null;
    if(!b||!rangee.contains(b))return;
    for(const x of rangee.querySelectorAll("button"))x.setAttribute("aria-pressed",String(x===b));
    /* Une pastille a moitie hors de la rangee se recentre, comme dans le choix des cadences. */
    if(rangee.clientWidth&&(b.offsetLeft<rangee.scrollLeft||b.offsetLeft+b.offsetWidth>rangee.scrollLeft+rangee.clientWidth))
      rangee.scrollLeft=Math.max(0,b.offsetLeft-(rangee.clientWidth-b.offsetWidth)/2);
    const x=lire(b.dataset.f);
    poserHtml(zone,statsBilan(x[0],x[1],x[2])||'<div class="stats-bilan"><p class="stats-vide">'+echapper(t("No game of this kind yet."))+"</p></div>");
  });
  if(typeof defileBrancher==="function")defileBrancher(rangee);
  /* Lot 12 (2026-12-07, planche 46) : la rangee, construite apres le chargement,
     rejoint les blocs a pastille glissante (meme pastille que Jouer en ligne,
     meme bout droit exact au bout du defilement). */
  if(typeof initGlisseurs==="function")initGlisseurs();
}
/* Contre l'ordinateur : les parties gardees dans « Tes parties » (30 au plus,
   toutes sortes confondues). Ni les parties d'entrainement du chemin, ni
   celles parties d'une position preparee : elles ne comptent pas non plus
   pour l'Elo. */
/* Par cadence (chantier 10, 2026-12-01, choix d'Alexandre sur maquette : A
   aux quatre questions) : la meme rangee de pastilles qu'entre membres, une
   seule barre, sans Elo par cadence. Les pastilles suivent le choix des
   cadences de Jouer (Bullet, Blitz, Rapide, Classique, Sans pendule ; « Par
   jour » ne se joue qu'entre amis). Rien de nouveau n'est garde : la cadence
   se lit sur le « 3+2 » de chaque partie (vide : Sans pendule). */
function statsOrdiCadences(){
  return typeof TC_CATS!=="undefined"?TC_CATS.filter(c=>c.id!=="daily").map(c=>[c.id,c.label]):[];
}
function statsOrdiCadence(g){
  const m=/^(\d+)\+(\d+)$/.exec(String(g&&g.tc||"").trim());
  if(!m)return "none";
  const a=+m[1],b=+m[2],c=typeof TC_CATS!=="undefined"?TC_CATS.find(x=>x.id!=="daily"&&x.id!=="none"&&x.items.some(it=>it[0]===a&&it[1]===b)):null;
  if(c)return c.id;
  /* Une cadence qui n'est plus proposee : rangee par sa duree estimee. */
  const min=a+b*2/3;
  return min<3?"bullet":min<8?"blitz":min<25?"rapid":"classical";
}
function statsOrdiCompter(cat){
  let v=0,n=0,d=0;
  const l=typeof history!=="undefined"&&Array.isArray(history)?history:[];
  for(const g of l){
    if(!g||g.ent||g.fen||(typeof partieSorte==="function"?partieSorte(g,"jeu"):g.k)!=="o")continue;
    if(cat&&statsOrdiCadence(g)!==cat)continue;
    if(g.r==="win")v++;else if(g.r==="draw")n++;else if(g.r==="loss")d++;
  }
  return [v,n,d];
}
function statsOrdiBilan(){
  const x=statsOrdiCompter(""),total=statsBilan(x[0],x[1],x[2]);
  if(!total)return "";
  return '<div class="defile stats-cadences"><div class="tc-cats" role="group" aria-label="'+echapper(t("Time control"))+'">'+
    '<button type="button" data-f="" aria-pressed="true">'+echapper(t("All"))+"</button>"+
    statsOrdiCadences().map(([c,nom])=>'<button type="button" data-f="'+c+'" aria-pressed="false">'+echapper(t(nom))+"</button>").join("")+
    '</div></div><div id="menuOrdiZone" aria-live="polite">'+total+"</div>";
}
function menuStats(){
  ensureProgFields();
  const bx=bxEtat(),vis=BADGES.filter(bxVisible),membre=estMembre();
  const finales=["kq","kr","krr","kbn","kp"].filter(e=>(prog.endgames||{})[e]!==undefined).length;
  const ordi=membre?statsOrdiBilan():"";
  poserHtml(menuEl("menuStats"),
    statsCat("Puzzles")+
    statsTuiles([
      ["Puzzle rating",prog.rating||800],
      ["Puzzles solved",prog.solved||0],
      ["Best streak",prog.best||0],
      ["Sprint record",prog.rushBest||0],
      ["Coordinates record",prog.coordBest||0],
      ["Endgames won",finales+"/5"]
    ])+
    statsSous("Puzzle rating over time")+
    '<div class="graph ratinggraph menu-graphe" id="menuRatingGraph"></div>'+
    '<details class="menu-explication"><summary>'+echapper(t("How does the puzzle rating work?"))+"</summary>"+
    ["Your puzzle rating estimates your strength at puzzles. You start at 800.",
     "Each puzzle has its own rating, set by its difficulty. Solving it on the first try earns points, more if it is harder than your level. A mistake, a hint or the solution costs points, once per puzzle, even if you move on.",
     "Only the puzzles in Puzzles count. The puzzle of the day and the Sprint do not change it.",
     "It is a chang64 measure: it cannot be compared directly with a FIDE rating or another site's."].map(x=>"<p>"+sansCoupure(echapper(t(x)))+"</p>").join("")+"</details>"+
    (membre?statsSous("Puzzles solved, last 30 days")+
    '<div class="graph menu-graphe" id="menuJoursGraph"></div>':"")+
    statsCat("Games against the computer")+
    (typeof eloBloc==="function"?eloBloc(ordi?statsSous("Your latest games")+'<div id="menuOrdiBilan">'+ordi+"</div>":""):"")+
    /* Parties entre membres : chiffres du serveur, lus sur la fiche du membre.
       La categorie reste cachee tant qu'il n'y a rien a y montrer. */
    '<div id="menuMembres" hidden>'+statsCat("Games between members")+
    (typeof eloMembresBloc==="function"?eloMembresBloc():"")+
    '<div id="menuDirect" hidden></div></div>'+
    statsCat("Activity")+
    statsTuiles([
      ["Days in a row",prog.days||0],
      ["Days played",Object.keys(bx.j).length],
      ["Badges",prog.badges.filter(id=>vis.some(x=>x.id===id)).length+"/"+vis.length]
    ],{trois:true}));
  if(membre&&typeof cppLire==="function"&&typeof cp!=="undefined"&&cp){
    cppLire(cp.pseudo).then(j=>{
      const bloc=menuEl("menuMembres");if(!bloc)return;
      if(typeof eloMembresRemplir==="function")eloMembresRemplir(j);
      const e=menuEl("menuDirect"),d=j&&j.dir&&typeof j.dir==="object"?j.dir:{};
      const h=statsFamilles(d);
      if(e&&h){poserHtml(e,h);e.hidden=false;}
      const elo=menuEl("menuEloMembres");
      bloc.hidden=!((elo&&!elo.hidden)||(e&&!e.hidden));
      /* Une fois le bloc montre : le chevron de la rangee se mesure a l'ecran. */
      if(e&&h)statsFamillesBrancher(e,d);
    }).catch(()=>{});
  }
  if(ordi){const e=menuEl("menuOrdiBilan");if(e)statsRangeeBrancher(e.querySelector(".tc-cats"),e.querySelector("#menuOrdiZone"),statsOrdiCompter);}
  drawRatingGraph(menuEl("menuRatingGraph"));
  if(typeof eloCourbe==="function")eloCourbe(menuEl("menuEloGraph"));
  if(membre)menuJoursGraphe(menuEl("menuJoursGraph"));
  menuChiffres();
}
/* Les chiffres des tuiles montent a l'ouverture des statistiques, comme ceux
   de l'accueil (2026-11-18, demande d'Alexandre). Seul le premier nombre
   d'une tuile bouge ("12/246" : le 12). Rien en mouvement reduit. */
let menuChiffresRaf=0;
function menuChiffres(){
  const tuiles=[...menuEl("menuStats").querySelectorAll(".menu-tuile b")].map(el=>{
    const m=/^(\d+)(.*)$/.exec(el.textContent);
    return m?{el:el,n:+m[1],suite:m[2],fin:el.textContent}:null;
  }).filter(Boolean);
  cancelAnimationFrame(menuChiffresRaf);
  if(!tuiles.length||(typeof mouvementCalme==="function"&&mouvementCalme())||!window.requestAnimationFrame)return;
  for(const x of tuiles)x.el.textContent="0"+x.suite;
  const t0=performance.now();
  const pas=now=>{
    let fini=true;
    tuiles.forEach((x,i)=>{
      const k=Math.max(0,Math.min(1,(now-t0-120-i*60)/800));
      if(k<1)fini=false;
      x.el.textContent=k<1?Math.round(x.n*(1-Math.pow(1-k,3)))+x.suite:x.fin;
    });
    menuChiffresRaf=fini?0:requestAnimationFrame(pas);
  };
  menuChiffresRaf=requestAnimationFrame(pas);
}
/* Exercices reussis par jour, 30 derniers jours (prog.solveLog : un
   horodatage par reussite, 500 au plus). Barres en laiton, aujourd'hui en
   plein ; trois dates sous l'axe ; le meilleur jour indique en haut. */
function menuJoursGraphe(el){
  if(!el)return;
  const N=30,w=300,h=90,padL=6,padR=6,padT=14,padB=16,plotW=w-padL-padR,plotH=h-padT-padB;
  const jour=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x.getTime();};
  const auj=jour(Date.now()),compte=new Array(N).fill(0);
  for(const ts of prog.solveLog||[]){const i=N-1-Math.round((auj-jour(ts))/864e5);if(i>=0&&i<N)compte[i]++;}
  const total=compte.reduce((a,b)=>a+b,0),max=Math.max(1,...compte);
  const fmt=i=>{const d=new Date(auj-(N-1-i)*864e5),mo=String(d.getMonth()+1).padStart(2,"0"),da=String(d.getDate()).padStart(2,"0");
    return LANG==="en"?mo+"/"+da:["de","ru","tr","pl"].includes(LANG)?da+"."+mo:da+"/"+mo;};
  let s="";
  if(!total){
    s='<line x1="10" y1="'+(h/2)+'" x2="'+(w-10)+'" y2="'+(h/2)+'" stroke="rgba(239,233,217,.18)" stroke-width="1" stroke-dasharray="4 4"/>'+
      '<text x="'+(w/2)+'" y="'+(h/2-10)+'" text-anchor="middle" fill="var(--sage)" font-size="10">'+echapper(t("Solve a few puzzles to see your progress here."))+"</text>";
  }else{
    const bw=plotW/N;
    compte.forEach((c,i)=>{
      if(!c)return;
      const bh=Math.max(2,c/max*plotH),x=padL+i*bw+bw*.15,y=padT+plotH-bh;
      s+='<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+(bw*.7).toFixed(1)+'" height="'+bh.toFixed(1)+'" rx="1.5" style="fill:var(--brass)" opacity="'+(i===N-1?1:.6)+'"><title>'+fmt(i)+" : "+c+"</title></rect>";
    });
    s+='<line x1="'+padL+'" y1="'+(padT+plotH)+'" x2="'+(w-padR)+'" y2="'+(padT+plotH)+'" stroke="rgba(239,233,217,.18)" stroke-width="1"/>';
    for(const [i,a] of [[0,"start"],[Math.floor(N/2),"middle"],[N-1,"end"]])
      s+='<text x="'+(a==="start"?padL:a==="end"?w-padR:padL+(i+.5)*plotW/N)+'" y="'+(h-3)+'" text-anchor="'+a+'" fill="var(--sage)" font-size="8.5">'+fmt(i)+"</text>";
    s+='<text x="'+(w-padR)+'" y="9" text-anchor="end" fill="var(--sage)" font-size="8.5">'+echapper(t("Best day: {n}",{n:max}))+"</text>"+
      '<text x="'+padL+'" y="9" text-anchor="start" fill="var(--chalk)" font-size="8.5">'+echapper(t("{n} in 30 days",{n:total}))+"</text>";
  }
  poserHtml(el,'<svg viewBox="0 0 '+w+" "+h+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+echapper(t("Puzzles solved, last 30 days")+" : "+total)+'">'+s+"</svg>");
  if(!total)menuJoursPhrase(el.querySelector("svg text"),w/2,h/2-10,w-20);
}
/* La phrase du graphique vide tient sur une ligne SVG, qui ne se coupe pas :
   en russe et en indonesien (police elargie, Safari) elle sortait du cadre.
   Trop large une fois dessinee (largeur mesuree par le navigateur, donc
   juste dans chaque police), elle passe sur deux lignes coupees a l'espace
   le plus proche du milieu, la seconde a la place de l'ancienne, au-dessus
   du pointille (2026-12-01). Non dessinee (largeur 0) : rien ne change. */
function menuJoursPhrase(x,cx,y,max){
  if(!x||typeof x.getBBox!=="function")return;
  let l=0;try{l=x.getBBox().width;}catch(e){return;}
  const txt=x.textContent;
  if(!(l>max)||txt.indexOf(" ")<0)return;
  let k=-1;
  for(let i=0;i<txt.length;i++)if(txt[i]===" "&&(k<0||Math.abs(i-txt.length/2)<Math.abs(k-txt.length/2)))k=i;
  const ns="http://www.w3.org/2000/svg";
  x.textContent="";
  [txt.slice(0,k),txt.slice(k+1)].forEach((m,i)=>{const s=document.createElementNS(ns,"tspan");s.setAttribute("x",cx);s.setAttribute("y",y-12*(1-i));s.textContent=m;x.appendChild(s);});
}
function menuBadges(){
  /* Meme grille que la collection de Resoudre (renderBadges), dessinee ici. */
  const g=menuEl("menuBadgeGrid");if(g)renderBadges(g);
}
/* Les mots a tiret (de « QR-Code », ru « по-русски », id « teka-teki ») ne se
   coupent pas sur leur tiret en fin de ligne : sansCoupure (ui2.js), comme
   dans les explications des Statistiques (2026-12-01). */
function menuListeNouveautes(){
  const el=menuEl("menuNouveautes");
  const dessiner=()=>{
    const vu=menuVu();
    poserHtml(el,(menuNouveautes||[]).map((n,i)=>
      '<article class="menu-nouveaute'+(i<MENU_NOMBRE-vu?" neuve":"")+'"><time datetime="'+n.d+'">'+echapper(fmtDayMonth(new Date(n.d+"T12:00:00"))+"/"+n.d.slice(0,4))+"</time>"+
      "<h3>"+sansCoupure(echapper(n.t))+"</h3><p>"+sansCoupure(echapper(n.x))+"</p></article>").join(""));
    try{localStorage.setItem("chang64:nouveautesLues",String(MENU_NOMBRE));}catch(e){}
    menuPoint();
  };
  if(menuNouveautes){dessiner();return;}
  if(typeof fetch!=="function")return;
  fetch("/data/nouveautes-"+bxLangue()+".json").then(r=>r.json()).then(l=>{menuNouveautes=l;dessiner();}).catch(()=>{});
}
/* Branchements. */
{
  const b=menuEl("btnMenu"),r=menuEl("menuTiroir");
  if(b&&r){
    b.addEventListener("click",()=>r.hidden?menuOuvrir():menuFermer());
    /* Le coeur, sans les abonnes de « menu:fermer » : ce bouton gardait la
       fonction d'origine, posee avant les enveloppes de compte.js (meme
       comportement, voir aiguillage.js). */
    menuEl("menuFermer").addEventListener("click",menuReplier);
    menuEl("menuRetour").addEventListener("click",()=>menuVue("accueil"));
    {const d=menuEl("btnResetDemande"),n=menuEl("btnResetNon"),o=menuEl("btnReset");
      if(d)d.addEventListener("click",()=>{menuResetArmer(true);if(n)n.focus();});
      if(n)n.addEventListener("click",()=>menuVue("accueil"));
      if(o)o.addEventListener("click",()=>setTimeout(menuFermer,0));}
    r.addEventListener("click",e=>{
      if(e.target.closest("[data-fermer]")){menuFermer();return;}
      const v=e.target.closest("[data-vue]");if(v){menuVue(v.dataset.vue);return;}
      const a=e.target.closest("[data-aller]");
      if(a){
        menuFermer();
        const cible={prefs:"footPrefs",access:"footAccess",legal:"footLegal",privacy:"footPrivacy"}[a.dataset.aller];
        const f=menuEl(cible);if(f)setTimeout(()=>f.click(),mouvementCalme()?0:200);
      }
    });
    /* Echap ferme ; Tab reste dans le tiroir tant qu'il est ouvert. */
    document.addEventListener("keydown",e=>{
      if(r.hidden)return;
      if(e.key==="Escape"){e.preventDefault();menuFermer();return;}
      if(e.key!=="Tab")return;
      const f=[...r.querySelectorAll("button,a[href],input,[tabindex]:not([tabindex='-1'])")].filter(x=>x.offsetParent);
      if(!f.length)return;
      const i=f.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}
      else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}
    });
    menuTraduire();
    /* Le coeur : ce rappel gardait la fonction d'origine, posee avant
       l'enveloppe de compte.js (meme comportement). */
    setTimeout(menuPointNouveautes,0);
  }
}
