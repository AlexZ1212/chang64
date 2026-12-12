/* ==========================================================
   6. OPENING BOOK
   ========================================================== */
/* Le livre d'ouvertures pese 94 Ko sur les 360 du fichier, et ne sert qu'a
   afficher un libelle : le nom de l'ouverture en cours de partie, et celui
   des parties de l'historique. Il est donc charge a la demande, au premier
   besoin reel, puis mis en cache par le service worker.
   Tant qu'il n'est pas arrive, detectOpening renvoie null et le libelle
   reste vide : aucun blocage, aucune attente. */
let OPENING_DATA=null,OPENING_PENDING=false;
/* Adresse de la page de chaque famille, dans la langue de la page : posee
   par le build dans le bloc de langue (PAGE_LANGUE, i18n.js) depuis le
   2026-10-25. Avant, une table anglais/francais vivait dans le script, que
   chaque langue de plus aurait alourdi pour tous les visiteurs. */
const OPENING_SLUGS=PAGE_LANGUE.ouvertures||{};
const RUBRIQUES=PAGE_LANGUE.dirs||{openings:"openings",learn:"learn",glossary:"glossary",endgames:"endgames",puzzles:"puzzles",traps:"traps"};
let OPENINGS=null;
function loadOpeningBook(){
  if(OPENING_DATA||OPENING_PENDING)return;
  OPENING_PENDING=true;
  const done=d=>{
    OPENING_DATA=d;OPENING_PENDING=false;
    /* le libelle et l'historique se reaffichent une fois le livre arrive */
    try{renderOpening();}catch(e){}
    try{renderHistory();}catch(e){}
  };
  const fail=()=>{OPENING_PENDING=false;};
  chargerNomsOuvertures();
  /* repli sur XMLHttpRequest si fetch est absent : navigateurs anciens, et
     environnements de test qui n'exposent pas fetch. Sans ce garde-fou, la
     detection d'ouverture leverait une ReferenceError. */
  if(typeof fetch==="function"){
    fetch("/openings-book.json")
      .then(r=>r.ok?r.json():Promise.reject(r.status))
      .then(done).catch(fail);
  }else if(typeof XMLHttpRequest==="function"){
    try{
      const x=new XMLHttpRequest();
      x.open("GET","/openings-book.json",true);
      x.onload=()=>{try{x.status>=200&&x.status<300?done(JSON.parse(x.responseText)):fail();}catch(e){fail();}};
      x.onerror=fail;
      x.send();
    }catch(e){fail();}
  }else fail();
}
/* Noms traduits (2026-12-06) : familles dans l'ordre du livre, variantes
   par leur nom anglais, poses par le build pour chaque langue sauf
   l'anglais (PAGE_LANGUE.nomsOuvertures). Le livre garde les noms anglais,
   que les medailles d'ouvertures reconnaissent ; seul l'affichage passe
   par nomOuverture(). Tant que le fichier n'est pas arrive, ou s'il manque,
   le nom reste en anglais, comme avant. */
let NOMS_OUV=null,NOMS_OUV_PENDING=false;
function chargerNomsOuvertures(){
  const url=PAGE_LANGUE.nomsOuvertures;
  if(!url||NOMS_OUV||NOMS_OUV_PENDING||typeof fetch!=="function")return;
  NOMS_OUV_PENDING=true;
  fetch(url).then(r=>r.ok?r.json():Promise.reject(r.status))
    .then(d=>{NOMS_OUV=d;NOMS_OUV_PENDING=false;
      try{renderOpening();}catch(e){}
      try{renderHistory();}catch(e){}})
    .catch(()=>{NOMS_OUV_PENDING=false;});
}
function nomOuverture(o){
  if(!o)return "";
  if(!NOMS_OUV||o.fi==null)return o.name;
  const fam=NOMS_OUV.f&&NOMS_OUV.f[o.fi]||OPENING_DATA.f[o.fi];
  if(!o.v)return fam;
  const v=NOMS_OUV.v&&NOMS_OUV.v[o.v]||o.v;
  /* en francais, espace insecable avant les deux-points */
  return fam+(LANG==="fr"?" : ":": ")+v;
}
function openingMap(){
  if(OPENINGS)return OPENINGS;
  if(!OPENING_DATA){loadOpeningBook();return null;}
  OPENINGS=new Map();
  for(const line of OPENING_DATA.o.split("\n")){
    const p=line.split("\t");
    if(p.length<4)continue;
    const fam=OPENING_DATA.f[+p[1]];
    OPENINGS.set(p[0],{name:p[2]?fam+": "+p[2]:fam,eco:p[3],fi:+p[1],v:p[2]||""});
  }
  return OPENINGS;
}
function cleanSan(s){return s.replace(/[+#!?]/g,"");}
function detectOpening(list){
  if(!list||!list.length)return null;
  const map=openingMap();
  if(!map)return null;
  const moves=list.map(cleanSan);
  for(let n=Math.min(moves.length,8);n>=1;n--){
    const hit=map.get(moves.slice(0,n).join(" "));
    if(hit)return hit;
  }
  return null;
}
function openingHref(family){
  const e=OPENING_SLUGS[family];
  if(!e)return null;
  return "/"+RUBRIQUES.openings+"/"+e;
}
function renderOpening(){
  const el=$("opening"); if(!el)return;
  const o=detectOpening(sanList);
  if(!o){el.textContent="";return;}
  const family=o.name.split(":")[0].trim();
  const href=openingHref(family);
  const label=o.eco+" | "+nomOuverture(o);
  poserHtml(el,href
    ? '<a href="'+href+'">'+label.replace(/&/g,"&amp;").replace(/</g,"&lt;")+'</a>'
    : label.replace(/&/g,"&amp;").replace(/</g,"&lt;"));
}
/* Rubrique, titre et sous-titre de chaque tuile. Titres et sous-titres
   passent par t() depuis le 2026-10-25, et le dossier vient de RUBRIQUES :
   une langue de plus n'a rien a ajouter ici. */
const EXPLORE=[
  ["openings","Openings","{nf} families, {nl} named lines"],
  /* Les fiches de regles ont quitte cette liste pour l'onglet Apprendre
     (2026-11-22) : leurs pages gardent leur adresse, seul l'acces change. */
  ["glossary","Glossary","Forks, pins, zugzwang"],
  ["endgames","Endgames","The five you must know"],
  ["traps","Opening traps","Scholar's, Legal's, Fried Liver"],
  /* "10 motifs, 3 exemples chacun" plutot que "__NP__ positions verifiees"
     (2026-09-04) : cette tuile ne mene PAS a un parcours des 51619
     positions de la banque (approche abandonnee a cette echelle, voir la
     note dans content.js pres de THEME10) mais a une page de 10 motifs
     tactiques avec 3 exemples expliques chacun -- le grand nombre brut
     annoncait donc un contenu different de ce qui suit reellement le clic.
     Longueur calibree sur les autres sous-titres de ce bloc (24 a 33
     caracteres, ex. "Fourchettes, clouages, zugzwang") pour ne pas
     deborder sur deux lignes et desequilibrer la hauteur des tuiles
     voisines dans la meme rangee de la grille. */
  /* Titre aligne sur celui de la page elle-meme (2026-09-04, suite a la
     remarque d'Alexandre sur le libelle de nav des pages statiques,
     build_site.js/SECTIONS) : "Bibliotheque d'exercices"/"Puzzle library"
     ne correspondait deja plus a ce que la page dit d'elle-meme
     ("Bibliotheque d'exemples tactiques"/"Tactics example library", voir
     content.js) -- meme mot ("exercices") que celui qu'on vient de retirer
     du menu de navigation, pour la meme raison : ce n'est pas une liste
     d'exercices a resoudre. */
  ["puzzles","Tactics example library","10 patterns, 3 examples each"]
];
function renderExplore(){
  const box=$("exploreLinks"); if(!box)return;
  $("exploreTitle").textContent=t("Explore");
  $("exploreNote").textContent=t("Every page below is built from the same engine that runs the board.");
  /* Adresse assemblee par join : un litteral href="/'+... dans le script
     livre passait pour un lien casse aupres du controle des liens internes
     (check_seo_entete.js), qui lit aussi le HTML compose en JavaScript. */
  poserHtml(box,EXPLORE.map(([rub,title,sub])=>
    '<a class="avec-picto" href="'+["",RUBRIQUES[rub],""].join("/")+'">'+(typeof pictoHtml==="function"?pictoHtml(PICTOS_EXPLORER[rub],"petit"):"")+
    '<span class="ex-t">'+t(title)+'<span>'+t(sub,{nf:"__NF__",nl:"__NL__"})+'</span></span></a>'
  ).join(""));
}

/* ==========================================================
   7. MOVE NAVIGATION AND REVIEW
   ========================================================== */
let gameUci=[];          // moves of the current play-mode game, in UCI
let reviewPly=null;      // null = live position
let analysis=null;       // per-ply analysis once computed
/* FEN de depart de la partie Jouer en cours : null pour la position
   standard (l'immense majorite des cas), sinon la position composee dans
   l'editeur ("Jouer contre le bot depuis ici"). rebuildTo() en a besoin
   pour reconstruire correctement une position anterieure : sans ca, revenir
   en arriere dans le bandeau de coups d'une partie demarree depuis une
   position personnalisee repartait toujours du plateau standard, donnant
   un echiquier plein n'importe quoi au lieu de la position jouee. */
let gameStartFen=null;

function recordUci(m){gameUci.push(sqN(m.from)+sqN(m.to)+(m.promo?SYM[m.promo]:""));}
/* Les coups de la partie a l'ecran, quelle que soit sa sorte (2026-11-21) :
   contre l'ordinateur, entre amis par lien ou en direct. La partie elle-meme
   les porte (game.history), ce qui evite de tenir une liste par mode ; les
   parties entre humains partent toujours de la position de depart. */
function uciDe(m){return sqN(m.from)+sqN(m.to)+(m.promo?SYM[m.promo]:"");}
function vueUci(){
  try{return game.history.map(h=>uciDe(h.m));}catch(e){return [];}
}
function vueSan(){
  if(mode!=="friend")return sanList;
  return typeof directActif==="function"&&directActif()?directSan:amiSan;
}
function rebuildTo(ply){
  const uci=vueUci();
  const g=(mode==="play"&&gameStartFen)?new Game(gameStartFen):new Game();
  let last=null;
  for(let i=0;i<ply&&i<uci.length;i++){
    const mv=g.moves().find(x=>g.uci(x)===uci[i]);
    if(!mv)break;
    last=mv;g.makeMove(mv);
  }
  return {game:g,last:last};
}
const VERDICT={blunder:"Blunder",mistake:"Mistake",inacc:"Inaccuracy"};
function renderPlyInfo(){
  const box=$("plyInfo"); if(!box)return;
  /* Sur la position finale d'une partie analysee, le commentaire est celui
     du dernier coup (2026-11-22) : sans cela, la phrase du coach sur le coup
     qui finit la partie (un pat, par exemple) ne se voyait jamais sous
     l'echiquier. Une analyse n'existe que pour une partie finie. */
  const plyVu=reviewPly!==null?reviewPly:(analysis&&mode==="play"?analysis.plies.length:null);
  if(plyVu===null||!analysis||!analysis.plies[plyVu-1]){box.className="plyinfo hide";return;}
  const a=analysis.plies[plyVu-1];
  const played=sanList[plyVu-1];
  const isBest=!a.tag;
  box.className="plyinfo "+(a.tag||"best");
  let html='<span class="played">'+t("Played")+' <b>'+played+'</b></span>';
  /* Le coach (coach.js, 2026-11-22) : pour une gaffe ou une erreur du
     joueur, la phrase qui dit pourquoi, puis le coup conseille ; pour un bon
     coup qui punit une faute adverse, un compliment. Sinon, l'affichage
     d'avant. */
  const co=typeof coachPli==="function"?coachPli(plyVu-1):null;
  if(co){
    if(co.bien)box.className="plyinfo best";
    poserHtml(box,html+(a.tag&&!co.bien?' <span class="coach-verdict">'+t(VERDICT[a.tag])+'</span>':"")+co.html);
    /* « Conseil suivant → » (coach.js, 2026-12-08). */
    if(typeof coachSuivantPoser==="function")coachSuivantPoser(box,plyVu);
    return;
  }
  if(a.best){
    const g=rebuildTo(plyVu-1).game;
    const mv=g.moves().find(m=>g.uci(m)===a.best);
    const bestSan=mv?g.san(mv):a.best;
    if(isBest)html+=' <span class="verdict">'+t("The engine agrees: best move.")+'</span>';
    else html+=' <span class="better">'+t("Engine preferred")+' <b>'+bestSan+'</b></span>'+
      '<span class="verdict">'+t(VERDICT[a.tag])+" | "+t("{n} advantage lost.",{n:fmtNum(a.loss/100)})+'</span>';
  }
  poserHtml(box,html);
  if(typeof coachSuivantPoser==="function")coachSuivantPoser(box,plyVu);
}
function markBestMove(){
  if(reviewPly===null||!analysis)return;
  const a=analysis.plies[reviewPly-1];
  if(!a||!a.tag||!a.best)return;
  const from=a.best.slice(0,2),to=a.best.slice(2,4);
  marks[nSq(from)]="hint";marks[nSq(to)]="hint";
}
function evalFromAnalysis(){
  /* Renvoie {cp, cpTrue, mate} : cp reste la valeur ecretee (graphique,
     classement des coups), cpTrue la valeur reelle non tronquee pour
     l'affichage numerique, et mate la distance de mat forcee (perspective
     Blancs) quand le moteur en a trouve un a cette ply, sinon null.
     Mode "analyse" (exploration libre depuis l'editeur de position) : pas
     de partie/liste de coups a consulter, juste la derniere evaluation
     recue en direct (voir queueAnalyseEval, ui3.js), mise a jour a chaque
     coup ou changement de position dans le bandeau. */
  if(mode==="analyse")return analyseEvalCache;
  if(reviewPly===null||!analysis)return null;
  if(reviewPly===0)return {cp:0,cpTrue:0,mate:null};
  const a=analysis.plies[reviewPly-1];
  return a?{cp:a.cp,cpTrue:(a.cpTrue!=null?a.cpTrue:a.cp),mate:a.mate}:null;
}
/* Regarder un coup passe (2026-11-21, decision d'Alexandre) : possible en
   revue ET pendant une partie en cours, dans les trois sortes de parties. La
   pendule ne s'arrete jamais, l'echiquier ne joue pas tant qu'on n'est pas
   revenu (voir handleGameClick et handleAmiClick), et un coup adverse qui
   arrive ramene a la position actuelle (botMove, showAmi, directMontrer). */
function gotoPly(ply){
  const n=game.history.length;
  ply=Math.max(0,Math.min(n,ply));
  if(ply===n){exitReview();return;}
  reviewPly=ply;
  const r=rebuildTo(ply);
  reviewGame=r.game;reviewLast=r.last;
  selected=-1;marks={};
  markBestMove();
  render();updateEval();vueSuivre();
  direCoup(ply);
}
function exitReview(){
  const etait=reviewPly!==null;
  reviewPly=null;reviewGame=null;reviewLast=null;
  selected=-1;marks={};
  render();updateEval();vueSuivre();
  if(etait)direCoup(game.history.length);
}
/* Ce qui suit le coup affiche : feuille de partie, bandeau de coups, et pour
   une partie contre l'ordinateur le commentaire de l'analyse et les pendules. */
function vueSuivre(){
  /* renderSheetPlay redessine deja le bandeau de coups (renderNav) : une
     seule fois, sinon il se recentre deux fois de suite. */
  if(mode==="play"){renderSheetPlay();renderPlyInfo();renderClocks();}
  else if(mode==="friend"){const san=vueSan();renderSheetInto("amiSheet",san,reviewPly);renderNavLecture(san);}
}
/* Quitte le coup passe sans rien redessiner : pour qui s'apprete a montrer
   la position actuelle (coup de l'ordinateur, etat recu du serveur). */
function vueActuelle(){reviewPly=null;reviewGame=null;reviewLast=null;}
/* Le coup affiche est lu par le lecteur d'ecran : « Coup 12, Cavalier f3 ».
   La piece est dite en toutes lettres, la lettre anglaise seule ne dit rien. */
function sanEnMots(san){
  /* En toutes lettres, prises, roques, promotions et echecs compris
     (coupEnMots, sansvoir.js, 2026-12-06). */
  if(typeof coupEnMots==="function")return coupEnMots(san);
  const m=/^([NBRQK])(.*)$/.exec(san||"");
  if(!m)return san||"";
  let mot="";
  try{mot=pieceWord(m[1].toLowerCase());}catch(e){}
  if(!mot)return san;
  return mot.charAt(0).toUpperCase()+mot.slice(1)+" "+m[2];
}
function direCoup(ply){
  if(typeof announce!=="function")return;
  const san=vueSan()[ply-1];
  if(!ply||!san){announce(t("Game start"),"move");return;}
  /* La phrase du coach est lue avec le coup (2026-11-22) : pieces en toutes
     lettres, comme le coup lui-meme. */
  const co=mode==="play"&&(reviewPly===ply||(reviewPly===null&&ply===game.history.length))&&typeof coachPli==="function"?coachPli(ply-1,true):null;
  announce(t("Move {n}, {move}",{n:Math.ceil(ply/2),move:sanEnMots(san)})+(co&&co.texte?". "+co.texte:""),"move");
}
/* Une partie se joue-t-elle en ce moment sur l'echiquier ? */
function partieEnCours(){
  try{
    if(mode==="play")return !!gameStarted&&!isReviewGame&&!gameFinished();
    if(mode!=="friend")return false;
    if(typeof directActif==="function"&&directActif())return directOccupe();
    return !!amiStarted&&amiResigned===null&&amiGame.moves().length>0&&!amiGame.isDraw();
  }catch(e){return false;}
}
/* L'ecran de partie : c'est la seule place ou les touches du clavier
   parcourent les coups. Dans Jouer, des qu'une partie existe (en cours,
   finie, relue ou importee en PGN) ; contre un ami, des que l'echiquier est
   affiche (partie par lien creee, partie en direct commencee). L'ecran des
   reglages, avant toute partie, n'en est pas un. */
function ecranDePartie(){
  if(mode==="play")return !!gameStarted||!!isReviewGame;
  if(mode!=="friend")return false;
  const bw=document.querySelector(".board-wrap");
  return !!bw&&!bw.classList.contains("hide");
}
/* Bandeau « Retour à la partie » : seulement quand on regarde un coup passe
   d'une partie en cours. Appele a la fin de chaque render() (ui.js). */
function majRetourPartie(){
  const b=$("retourPartie");
  if(b)b.classList.toggle("hide",!(reviewGame&&partieEnCours()));
  const c=$("btnClavier");
  if(c)c.classList.toggle("hide",!ecranDePartie());
}
function renderNav(){
  const n=game.history.length;
  const at=reviewPly===null?n:reviewPly;
  const row=$("navRow");
  if(row)row.classList.toggle("hide",mode!=="play");
  renderNavStrip(at);
  $("navNote").textContent=reviewPly===null
    ? t(n?"Live position. Arrow keys step through the game.":"Use the arrow keys to step through the game.")
    : t("Reviewing move {i} of {n}. Play a move or press End to return.",{i:at,n:n});
}
/* Bandeau horizontal de coups (remplace les boutons |< et >| : taper la
   premiere ou la derniere puce fait la meme chose, et Origine/Fin au
   clavier restent disponibles). Reconstruit a chaque appel de renderNav :
   la partie reste courte (quelques dizaines de coups au grand maximum),
   donc pas besoin d'un rendu incrémental. */
function sanPieceType(san){
  const s=(san||"").replace(/[+#]/g,"");
  if(s.indexOf("O-O")===0)return "k";
  const c=s[0];
  return "NBRQK".indexOf(c)>=0?c.toLowerCase():"p";
}
/* Le bandeau dessine deja la piece devant le coup (notation figurine,
   2026-11-21) : la lettre anglaise qui la doublait est retiree (Nf3 -> f3). */
function sanSansPiece(san){return /^[NBRQK]/.test(san||"")?String(san).slice(1):san;}
/* UN SEUL rendu d'un coup pour le bandeau, la feuille de partie et la liste
   d'Analyser (2026-11-21, releve par Alexandre : la feuille dessinait toujours
   la piece blanche, meme pour un coup des Noirs, et rien pour un coup de pion).
   La piece du coup, pion compris, devant sa case ; les Noirs en retrait
   (opacite reduite, voir .navpiece.side-b). i : rang du demi-coup, 0 pour le
   premier coup des Blancs. Le pion est un simple decor ; les autres pieces
   sont dites aux lecteurs d'ecran sous leur nom. */
const COUP_NOMS={k:"King",q:"Queen",r:"Rook",b:"Bishop",n:"Knight"};
function coupPicto(san,i){
  if(typeof pieceSVG!=="function")return "";
  const ty=sanPieceType(san),nom=COUP_NOMS[ty];
  return '<i class="navpiece side-'+(i%2===0?"w":"b")+'"'+(nom?' role="img" aria-label="'+t(nom)+'"':' aria-hidden="true"')+'>'+pieceSVG(ty,"w",true)+"</i>";
}
function coupHtml(san,i){
  const picto=coupPicto(san,i);
  return picto+echapperSan(picto?sanSansPiece(san):san);
}
function renderNavStrip(at){
  const el=$("navScroll"); if(!el)return;
  /* aria-current : le coup affiche, pour qui ne voit pas la puce en avant. */
  let h='<span class="navchip start'+(at===0?" cur":"")+'" role="listitem" data-ply="0"'+(at===0?' aria-current="true"':"")+'>'+t("Game start")+'</span>';
  for(let i=0;i<sanList.length;i++){
    const a=analysis&&analysis.plies[i];
    const tag=a&&a.tag?TAGS[a.tag]:"";
    const cls=["navchip",(i===at-1?"cur":""),(a&&a.tag?"tag-"+a.tag:"")].filter(Boolean).join(" ");
    const num=i%2===0?'<span class="navnum">'+(i/2+1)+'.</span>':"";
    /* Petit picto de la piece jouee : reprend le jeu de pieces du site
       (pieces_browser.js), recadre sur sa boite englobante (serre=true,
       meme technique que les pieces prises au-dessus de la pendule).
       Toujours rendu avec le remplissage clair (memes contours) : le
       remplissage "noir" des pieces (#232b28) est quasi invisible sur le
       fond sombre du bandeau, contrairement a un vrai plateau ou les cases
       apportent le contraste. Blancs/Noirs restent distingues par le
       numero de coup (present uniquement cote Blancs) et une opacite
       reduite cote Noirs. */
    h+='<span class="'+cls+'" role="listitem" data-ply="'+(i+1)+'"'+(i===at-1?' aria-current="true"':"")+'>'+num+coupHtml(sanList[i],i)+tag+'</span>';
  }
  poserHtml(el,h);
  el.querySelectorAll("[data-ply]").forEach(sp=>{sp.onclick=()=>gotoPly(+sp.dataset.ply);});
  recenterNavChip(el);
  updateNavScrollHint();
}
/* Le meme bandeau entre deux humains (2026-11-21, signale par Alexandre) :
   Entre amis par lien et partie en direct n'en avaient pas, seule la feuille
   de partie suivait les coups. D'abord en lecture seule, il se parcourt
   depuis la decision du 21/11 au soir : toucher une puce ou presser une
   fleche montre ce coup, sans arreter la pendule ni rien jouer. Ni marque
   d'analyse ni evaluation : aucune aide pendant la partie. */
function renderNavLecture(san){
  const row=$("navRow"),el=$("navScroll"); if(!row||!el)return;
  row.classList.toggle("hide",!san.length);
  if(!san.length)return;
  const at=reviewPly===null?san.length:Math.min(reviewPly,san.length);
  let h='<span class="navchip start'+(at===0?" cur":"")+'" role="listitem" data-ply="0"'+(at===0?' aria-current="true"':"")+'>'+t("Game start")+'</span>';
  for(let i=0;i<san.length;i++){
    const num=i%2===0?'<span class="navnum">'+(i/2+1)+'.</span>':"";
    h+='<span class="navchip'+(i===at-1?" cur":"")+'" role="listitem" data-ply="'+(i+1)+'"'+(i===at-1?' aria-current="true"':"")+'>'+num+coupHtml(san[i],i)+'</span>';
  }
  poserHtml(el,h);
  el.querySelectorAll("[data-ply]").forEach(sp=>{sp.onclick=()=>gotoPly(+sp.dataset.ply);});
  recenterNavChip(el);
  updateNavScrollHint();
}
function echapperSan(s){return String(s).replace(/[<>&"]/g,"");}
/* Etat partage du defilement manuel du bandeau de coups (2026-09-04,
   demande d'Alexandre) : scroller/glisser #navScroll a la main doit mettre
   a jour l'echiquier sur la PREMIERE position que le bandeau affiche
   desormais, sans attendre un clic sur une puce precise. Deux soucis a
   eviter avec une simple ecoute de "scroll" :
   1. renderNavStrip()/renderAnalyseNav() recentrent deja la puce courante
      au clic ou au clavier (recenterNavChip) -- sans garde, ce recentrage
      programme declencherait a son tour la synchro, qui rappellerait
      gotoPly(), qui rappellerait renderNavStrip(), qui recentrerait a
      nouveau : boucle. navScrollSuppressed coupe la synchro pendant cette
      animation-la precisement (levee au scrollend, ou apres un delai de
      repli si le navigateur ne le supporte pas).
   2. Symetriquement, synchroniser depuis un scroll manuel ne doit PAS
      relancer le recentrage automatique : l'utilisateur vient de placer le
      bandeau exactement ou il le voulait, le repositionner de force sous
      lui annulerait son propre geste. navSyncFromScroll indique a
      renderNavStrip()/renderAnalyseNav() de sauter cette etape, une fois. */
let navScrollSuppressed=false;
let navSyncFromScroll=false;
let navScrollSyncTimer=null;
/* Premiere puce (au moins partiellement) visible depuis le bord gauche du
   bandeau -- "la premiere position affichee par la barre", telle que
   demandee. */
function firstVisibleNavPly(el){
  const chips=el.querySelectorAll("[data-ply]");
  const left=el.getBoundingClientRect().left;
  for(const c of chips){
    if(c.getBoundingClientRect().right>left+4)return +c.dataset.ply;
  }
  return null;
}
/* Une partie encore en cours ne doit JAMAIS etre deplacee par un defilement
   du bandeau (2026-09-06, signale par Alexandre). La synchro depuis le
   scroll avait ete demandee pour l'analyse, ou l'on parcourt une partie
   terminee ; appliquee a une partie vivante elle produit exactement
   l'inverse de ce qu'on veut : jouer un coup rallonge le bandeau, le
   navigateur emet des evenements de scroll pendant que la puce courante se
   recentre, la garde navScrollSuppressed retombe avant que tout soit stable,
   handleNavScroll lit alors la premiere puce visible -- souvent le coup 1 --
   et ramene l'echiquier au debut de la partie. La personne perd la position
   qu'elle etait en train de jouer.
   On ne bricole donc pas les delais de suppression, qui ne feraient que
   rendre le bug intermittent : on interdit la synchro tant que la partie est
   vivante. Parcourir les coups reste possible en cliquant une puce, ce qui
   passe par gotoPly() et pas par ici. */
/* 2026-11-23, signale par Alexandre : pendant une partie contre l'ordinateur
   sur son iPhone, l'echiquier est revenu en arriere tout seul. Reproduit :
   ce garde-fou melangeait l'etat des deux sortes de parties. Une vieille
   partie par lien ABANDONNEE, gardee en memoire sur l'appareil (amiResigned,
   relu au demarrage), le faisait tomber pour toutes les parties contre
   l'ordinateur ; sur un navigateur sans l'evenement scrollend (Safari avant
   la 26.2), le recentrage du bandeau apres chaque coup ramenait alors
   l'echiquier quelques coups en arriere, une douzaine de fois en seize coups.
   Deux protections independantes desormais :
   1. la question « une partie se joue-t-elle ? » est posee a partieEnCours(),
      qui ne regarde que l'etat du mode affiche ;
   2. le bandeau ne deplace l'echiquier que si c'est la MAIN de la personne
      qui le fait defiler (navGeste, plus bas), jamais un defilement lance par
      le site lui-meme. */
function partieVivante(){
  if(mode!=="play"&&mode!=="friend")return false;
  return partieEnCours();
}
/* Le bandeau est-il en train d'etre defile par la personne elle-meme ? Vrai
   depuis qu'elle l'a touche (doigt, molette, souris), faux des que le site le
   fait defiler de lui-meme (recenterNavChip). L'elan d'un glissement, apres
   que le doigt a quitte l'ecran, reste donc le sien ; le recentrage qui suit
   un coup joue, une touche ou une puce touchee ne l'est jamais, quelle que
   soit sa duree et que le navigateur connaisse scrollend ou non. */
let navGeste=false;
function navEcouterGeste(el){
  if(el.navGesteEcoute)return;
  el.navGesteEcoute=true;
  const prise=()=>{navGeste=true;};
  for(const ev of ["touchstart","wheel","mousedown"]){
    try{el.addEventListener(ev,prise,{passive:true});}catch(e){el.addEventListener(ev,prise);}
  }
}
function handleNavScroll(){
  updateNavScrollHint();
  if(!navGeste)return;
  if(navScrollSuppressed)return;
  if(partieVivante())return;
  clearTimeout(navScrollSyncTimer);
  /* Attend un court silence apres le dernier evenement de scroll plutot que
     de suivre chaque tick : recalculer la position (rebuildTo un coup par
     coup) a chaque pixel de defilement serait autant de travail inutile
     pendant un geste encore en cours. */
  navScrollSyncTimer=setTimeout(()=>{
    /* Tout est reverifie a l'echeance : entre-temps une partie a pu
       commencer, ou le site reprendre la main sur le bandeau. */
    if(!navGeste||navScrollSuppressed||partieVivante())return;
    const el=$("navScroll"); if(!el)return;
    const ply=firstVisibleNavPly(el); if(ply===null)return;
    if(mode==="play"){
      const at=reviewPly===null?sanList.length:reviewPly;
      if(ply!==at){navSyncFromScroll=true;gotoPly(ply);}
    }else if(mode==="edit"&&typeof analyseGoto==="function"){
      const at=analysePly===null?sanList.length:analysePly;
      if(ply!==at){navSyncFromScroll=true;analyseGoto(ply);}
    }
  },150);
}
/* Meme indice de defilement que la barre d'onglets (voir updateTabsScrollHint
   dans ui3.js) : degrade + chevron aux bords de #navScroll, visibles
   seulement quand il y a reellement plus a voir dans ce sens. Appelee ici
   et depuis renderAnalyseNav() (ui3.js), les deux constructions du meme
   bandeau. */
function updateNavScrollHint(){
  const el=$("navScroll"); if(!el)return;
  el.classList.toggle("sl",el.scrollLeft>2);
  el.classList.toggle("sr",el.scrollLeft<el.scrollWidth-el.clientWidth-2);
  el.onscroll=handleNavScroll;
  navEcouterGeste(el);
}
/* Centre la puce courante dans le bandeau, sauf juste apres une synchro
   partie depuis un defilement manuel (voir plus haut) : deplacer le
   bandeau sous les doigts de la personne qui vient tout juste de le
   positionner elle-meme annulerait son geste. Pose navScrollSuppressed
   pendant l'animation pour eviter la boucle de rappel decrite plus haut.
   Seul le bandeau defile, a l'horizontale (2026-11-21, signale par
   Alexandre) : scrollIntoView sur la puce faisait aussi defiler la PAGE.
   Sur telephone, toucher un coup de la feuille de partie, plus bas, la
   faisait remonter jusqu'au bandeau au lieu de montrer l'echiquier. On
   deplace donc le conteneur lui-meme ; la page ne bouge pas d'ici, c'est
   focusBoard() qui ramene l'echiquier sous les yeux quand il le faut. */
function navChipCible(el,curEl){
  const p=curEl.getBoundingClientRect(),c=el.getBoundingClientRect();
  const voulu=el.scrollLeft+(p.left-c.left)-(c.width-p.width)/2;
  return Math.max(0,Math.min(el.scrollWidth-el.clientWidth,voulu));
}
function recenterNavChip(el){
  if(navSyncFromScroll){navSyncFromScroll=false;return;}
  /* Le site reprend la main : ce qui defile a partir d'ici n'est plus le
     geste de la personne (voir navGeste), et une synchro en attente tombe. */
  navGeste=false;clearTimeout(navScrollSyncTimer);
  const curEl=el.querySelector(".cur");
  if(!curEl)return;
  const cible=navChipCible(el,curEl);
  /* Deja centree : rien ne defilera, donc aucun evenement a ignorer. */
  if(Math.abs(cible-el.scrollLeft)<1)return;
  navScrollSuppressed=true;
  try{
    if(typeof el.scrollTo==="function")el.scrollTo({left:cible,behavior:mouvementCalme()?"auto":"smooth"});
    else el.scrollLeft=cible;
  }catch(e){el.scrollLeft=cible;}
  if("onscrollend" in el)el.addEventListener("scrollend",()=>{navScrollSuppressed=false;},{once:true});
  else setTimeout(()=>{navScrollSuppressed=false;},400);
}
/* Meme mecanique, pour les rangees de pastilles ✓/✗ (bilan de Chang Sprint
   #rushHistory, et #mistakeGrid dans "Exercices a revoir") : element pris en
   parametre plutot qu'un id fixe comme updateNavScrollHint ci-dessus,
   puisqu'il y a ici deux rangees distinctes a couvrir avec la meme fonction. */
function updateRushHistoryScrollHint(el){
  if(!el)return;
  el.classList.toggle("sl",el.scrollLeft>2);
  el.classList.toggle("sr",el.scrollLeft<el.scrollWidth-el.clientWidth-2);
  el.onscroll=()=>updateRushHistoryScrollHint(el);
}
const TAGS={blunder:"??",mistake:"?",inacc:"?!"};
/* Fait defiler une feuille de partie (#sheet ou #amiSheet) pour amener la
   ligne du coup courant en haut de la zone visible, plutot qu'en bas
   (2026-09-04, signale par Alexandre) : "en bas" etait correct tant qu'on ne
   faisait QUE jouer (le dernier coup EST la derniere ligne), mais faux des
   qu'on revoit l'historique via gotoPly() (fleches du clavier/bandeau de
   coups, mode Jouer) -- le plateau changeait de position mais la feuille
   restait bloquee tout en bas, sur les DERNIERS coups plutot que celui
   affiche a l'ecran. Calcule via getBoundingClientRect() plutot que
   offsetTop : correct quelle que soit la chaine d'ancetres positionnes,
   sans dependre de la structure DOM autour de la feuille. rowEl absent
   (revue de la position de depart, avant le premier coup) -> haut de la
   feuille, deja "le coup courant" par convention dans ce cas. */
function scrollSheetToCurrent(el,rowEl){
  if(!rowEl){el.scrollTop=0;return;}
  const target=rowEl.getBoundingClientRect().top-el.getBoundingClientRect().top+el.scrollTop;
  el.scrollTop=Math.max(0,target);
}
function renderSheetPlay(){
  const el=$("sheet");
  if(!sanList.length){poserHtml(el,'<div class="sheet-empty">'+t("No moves yet")+'</div>');renderNav();return;}
  const at=reviewPly===null?sanList.length:reviewPly;
  let h="";
  for(let i=0;i<sanList.length;i+=2){
    h+='<div class="sheet-row"><span class="n">'+(i/2+1)+'</span>';
    for(const j of [i,i+1]){
      if(j>=sanList.length){h+='<span></span>';continue;}
      const a=analysis&&analysis.plies[j];
      const tag=a&&a.tag?TAGS[a.tag]:"";
      const cls=[(j===at-1?"view":""),(a&&a.tag?"tag-"+a.tag:"")].filter(Boolean).join(" ");
      h+='<span class="'+cls+'" data-ply="'+(j+1)+'">'+coupHtml(sanList[j],j)+tag+'</span>';
    }
    h+='</div>';
  }
  poserHtml(el,h);
  /* La feuille est sous l'echiquier sur telephone : apres avoir choisi un
     coup, on ramene l'echiquier sous les yeux pour voir sa position
     (focusBoard ne bouge rien quand il est deja bien visible). */
  el.querySelectorAll("[data-ply]").forEach(sp=>{
    sp.onclick=()=>{gotoPly(+sp.dataset.ply);if(typeof focusBoard==="function")focusBoard();};
  });
  const viewEl=el.querySelector(".view");
  scrollSheetToCurrent(el,viewEl?viewEl.closest(".sheet-row"):null);
  renderNav();
}
let resultDismissed=false;
/* Vrai uniquement entre un rushEnd()/reouverture du bilan (btnRushSummary)
   et la fermeture du bandeau qui suit : distingue "on vient de fermer un
   Chang Sprint" de toute autre fermeture de #resultBanner (fin de partie
   normale via renderResult, ou Coordonnees qui partage aussi showFin()).
   Sert uniquement a decider si btnRushAgain doit apparaitre au clic sur
   "Fermer" -- voir plus bas. */
let finWasRushSprint=false;
/* Partie dont la fin a deja sonne : renderResult repasse ici a chaque rendu
   et a chaque retour sur l'onglet. En partie entre amis l'objet game est
   reconstruit, le lien sert donc de repere. */
let finSonnee=null;
function renderResult(show){
  const b=$("resultBanner"); if(!b)return;
  /* La revanche n'appartient qu'aux parties en direct, qui la reposent juste apres (direct_ecran.js). */
  if(typeof directRevancheRaz==="function")directRevancheRaz();
  if(show&&resultInfo){
    if(mode==="play")saveFinishedGame();
    else if(typeof directActif==="function"&&directActif())directEnregistrer();
    else if(mode==="friend"&&typeof saveFinishedAmiGame==="function")saveFinishedAmiGame();
    const cleFin=typeof directActif==="function"&&directActif()?directCleFin():mode==="friend"?amiUrl():game;
    if((mode==="play"||mode==="friend")&&!isReviewGame&&finSonnee!==cleFin){
      finSonnee=cleFin;
      /* La partie finit pendant qu'on regardait un coup passe (abandon,
         temps) : la carte de fin se pose sur la position finale. */
      if(reviewGame){vueActuelle();render();updateEval();vueSuivre();}
      SON.fin(resultInfo.kind,game.isCheckmate()?0.62:(mode==="play"&&isFlagged())?0.3:0.1);
    }
  }
  /* Une partie relue (rouverte depuis Tes parties ou importee) ne rejoue pas
     sa carte de fin par-dessus l'echiquier (2026-11-21). */
  if(!show||!resultInfo||resultDismissed||isReviewGame){b.className="result hide";return;}
  /* Le bandeau est partage avec le bilan de Chang Sprint (showFin) : sans ce
     menage, une fin de partie jouee apres un sprint affichait encore ses
     pastilles et "Touche un ✓ ou un ✗..." (signale le 2026-10-25, capture
     d'Alexandre : defaite au temps en blitz). Et une fin de partie ne doit
     jamais declencher l'action laissee par un bilan (relancer un sprint). */
  effacerBilanSprint();
  finAction=null;finWasRushSprint=false;
  { const fs=$("finSide"); if(fs)fs.classList.add("hide"); }
  b.className="result "+resultInfo.kind;
  $("resultTitle").textContent=resultInfo.title;
  $("resultSub").textContent=resultInfo.sub;
  const enDirect=typeof directActif==="function"&&directActif();
  /* En direct aussi la partie se revoit (2026-11-21), des qu'elle est gardee
     dans « Tes parties » : pas une partie annulee ou sans coups. */
  $("resultAnalyse").classList.toggle("hide",(mode!=="play"&&mode!=="friend")||(enDirect&&!directPartieGardee()));
  /* Partie d'un tournoi du week-end : pas de revanche, retour a l'arene (2026-11-30). */
  const enTournoi=enDirect&&typeof directE!=="undefined"&&directE&&directE.ar;
  $("resultNew").textContent=enTournoi?t("Back to the tournament"):enDirect?t("Rematch"):mode==="friend"?t("Create game"):t("New game");
  $("resultAnalyse").textContent=t("Review");
  $("resultClose").textContent=t("Dismiss");
}
function afterGameRender(over){
  renderOpening();
  renderSheetPlay();
  applyEvalPref();
  renderResult(!!over);
}
$("resultNew").onclick=()=>{
  if(finAction){const f=finAction;finAction=null;$("resultBanner").className="result hide";f();return;}
  resultDismissed=false;
  /* Retour aux reglages plutot qu'une relance directe avec les memes choix :
     l'occasion de reconsiderer (couleur, force, cadence) avant de rejouer,
     plutot que d'etre embarque dans le meme parametrage sans le vouloir.
     Les reglages restent presorted sur le dernier choix (rien ne les
     reinitialise ailleurs), donc rejouer a l'identique ne demande qu'un tap
     de plus sur "Jouer". skipReady n'a alors plus lieu d'etre : reprendre
     depuis les reglages redevient un demarrage normal, l'overlay "Pret ?"
     d'une partie chronometree doit s'y proposer comme n'importe quelle
     autre fois. */
  if(typeof directActif==="function"&&directActif()){
    if(directE&&directE.ar&&typeof tnRetour==="function"){tnRetour();return;}
    $("btnDirectRevanche").click();return;
  }
  if(mode==="friend")newAmiGame();
  else setupGame();
};
$("resultClose").onclick=()=>{
  resultDismissed=true;
  $("resultBanner").className="result hide";
  finAction=null;
  /* btnRushAgain (voir template.html, pres d'exStatus) : discret, et ne
     survit qu'a CETTE fermeture-ci -- masque a nouveau des qu'un exercice
     normal se charge (loadPuzzle(), ui.js), donc jamais un bouton qui
     traine en permanence dans l'onglet Exercices. */
  if(finWasRushSprint){
    const ba=$("btnRushAgain"); if(ba)ba.classList.remove("hide");
  }
  finWasRushSprint=false;
  /* Fenetre masquee : ce qu'elle disait revient sous l'echiquier. */
  if(typeof directPanneau==="function")directPanneau();
};
/* Bandeau de fin generique, reutilise pour Chang Sprint et les coordonnees.
   Le message ne vivait que dans la barre de statut, facile a manquer, et le
   bloc repartait aussitot dans l'onglet Exercices : on se retrouvait ailleurs
   sans comprendre ce qui venait de se passer. */
let finAction=null;
/* Retire la rangee de bilan du sprint ET sa consigne. Seule la rangee etait
   videe dans showFin(), la consigne "Touche un ✓ ou un ✗..." restait. */
function effacerBilanSprint(){
  const rh=$("rushHistory"); if(rh){poserHtml(rh,"");rh.classList.add("hide");}
  const no=$("rushHistoryNote"); if(no)no.classList.add("hide");
  if(typeof sprintFinCache==="function")sprintFinCache();
}
function showFin(titre,sousTitre,libelleRejouer,action,sideChoice){
  const b=$("resultBanner"); if(!b)return;
  /* Choix de la vue (Coordonnees seulement, 2026-12-07) : il reprend celui de
     coordSide, que startCoord() lit, comme readySide dans showReadyFor. */
  const fs=$("finSide");
  if(fs){
    fs.classList.toggle("hide",!sideChoice);
    if(sideChoice){
      const cs=$("coordSide"),noir=cs&&cs.children[1].getAttribute("aria-pressed")==="true";
      for(const x of fs.children)x.setAttribute("aria-pressed",String((x.dataset.v==="b")===!!noir));
    }
  }
  finAction=action||null;
  /* Reset par defaut a chaque appel : showFin() est partagee par Chang
     Sprint (rushEnd/btnRushSummary, qui reposent ce drapeau a true juste
     apres) et les Coordonnees (stopCoord, ui3.js, qui ne le fait jamais).
     Sans ce reset ici, fermer un bilan de Coordonnees juste apres avoir
     ferme un Chang Sprint plus tot dans la session proposerait a tort de
     relancer un sprint. */
  finWasRushSprint=false;
  $("resultTitle").textContent=titre;
  $("resultSub").textContent=sousTitre;
  /* Generique aux fins de partie normales : la rangee de bilan du sprint
     n'a de sens que pour rushEnd(), qui la remplit juste apres cet appel. */
  effacerBilanSprint();
  $("resultNew").textContent=libelleRejouer;
  /* « Defier un ami » (duel_jeux.js) : seulement si rushEnd ou stopCoord le remontrent juste apres. */
  { const dj=$("resultDefier"); if(dj)dj.classList.add("hide"); }
  /* "Revoir la partie" n'a pas de sens pour une epreuve. */
  const an=$("resultAnalyse"); if(an)an.classList.toggle("hide",!!action);
  $("resultClose").textContent=t("Close");
  b.className="result win";
  resultDismissed=false;
  /* Meme conflit que readyStart : focus() sans preventScroll recadre tout
     seul la vue sur le bouton, et la fin naturelle d'un sprint (temps
     ecoule ou 3 erreurs) n'appelait ici aucun focusBoard() du tout. Le
     bandeau pouvait donc rester partiellement sous l'en-tete ancree. */
  try{$("resultNew").focus({preventScroll:true});}catch(e){try{$("resultNew").focus();}catch(e2){}}
  if(typeof focusBoard==="function")focusBoard();
}
$("resultAnalyse").onclick=()=>{
  resultDismissed=true;
  $("resultBanner").className="result hide";
  if(typeof directActif==="function"&&directActif()){
    /* La partie en direct qui vient de finir est dans « Tes parties »
       (directEnregistrer) : elle se rouvre en revue comme les autres. */
    const g=directPartieGardee();
    if(g)ouvrirPartieGardee(g,"jeu");
    return;
  }
  if(mode==="friend"){
    /* saveFinishedAmiGame() vient de s'executer (voir renderResult) : la
       partie qui se termine est deja en tete de l'historique Entre amis,
       on la rouvre directement plutot que de dupliquer sa logique ici. */
    if(typeof openAmiHistoryGame==="function")openAmiHistoryGame(0);
    return;
  }
  if($("btnAnalyse")){$("btnAnalyse").scrollIntoView&&$("btnAnalyse").scrollIntoView({block:"center"});analyseGame();}
};
/* ---------- clavier : parcourir les coups (2026-11-21) ----------
   Convention de Lichess et Chess.com, dans l'ecran de partie, en revue comme
   en partie en cours et dans les trois sortes de parties : ← coup precedent,
   → coup suivant, ↑ ou Origine debut de la partie, ↓ ou Fin position
   actuelle, Echap retour a la partie. Quand le focus est SUR l'echiquier,
   c'est lui qui prend les fleches (grille de ui3.js, qui arrete l'evenement) :
   elles y deplacent la case. Aucune touche n'agit dans un champ de texte, ni
   derriere une fenetre ouverte, ni avec Ctrl, Alt ou Cmd (Alt+← reste le
   retour du navigateur). « ? » et « F » sont des raccourcis a une seule
   touche : ils se coupent dans Accessibilite (WCAG 2.1.4, prefTouches). */
function champDeTexte(el){
  return !!el&&!!el.tagName&&(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||!!el.isContentEditable);
}
function fenetreOuverte(){
  for(const id of ["duel","bravo","bilan","cpInvite","cpProfil","menuTiroir","makruk","reglagesRapides"]){const e=$(id);if(e&&!e.hidden)return true;}
  for(const id of ["promoModal","amiColorModal"]){const e=$(id);if(e&&e.classList.contains("on"))return true;}
  return false;
}
document.addEventListener("keydown",e=>{
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return;
  if(!ecranDePartie()||champDeTexte(e.target)||fenetreOuverte())return;
  const k=e.key;
  if(k==="?"||k==="f"||k==="F"){
    if(typeof prefTouches!=="undefined"&&!prefTouches)return;
    if(k==="?"){e.preventDefault();if(typeof clavierOuvrir==="function")clavierOuvrir();return;}
    /* F suit le bouton de retournement : sans effet la ou il est masque. */
    const fb=$("btnFlip");
    if(fb&&!fb.hidden&&typeof toggleFlip==="function"){e.preventDefault();toggleFlip();}
    return;
  }
  const n=game.history.length,at=reviewPly===null?n:reviewPly;
  if(k==="Escape"){if(reviewPly!==null){e.preventDefault();exitReview();}return;}
  if(!n||e.shiftKey)return;
  if(k==="ArrowLeft"){e.preventDefault();if(at>0)gotoPly(at-1);}
  else if(k==="ArrowRight"){e.preventDefault();if(at<n)gotoPly(at+1);}
  else if(k==="ArrowUp"||k==="Home"){e.preventDefault();if(at>0)gotoPly(0);}
  else if(k==="ArrowDown"||k==="End"){e.preventDefault();if(at<n)exitReview();}
});
if($("btnRetourPartie"))$("btnRetourPartie").onclick=()=>exitReview();

/* ==========================================================
   8. GAME ANALYSIS
   ========================================================== */
function clearAnalysis(){
  analysis=null;gameUci=[];reviewPly=null;
  if(typeof coachEffacer==="function")coachEffacer();
  const o=$("analysisOut"); if(o)o.classList.add("hide");
  const p=$("anaProgress"); if(p)p.classList.add("hide");
}
function classify(loss,isBest){
  if(isBest)return null;
  if(loss>=250)return "blunder";
  if(loss>=120)return "mistake";
  if(loss>=55)return "inacc";
  return null;
}
function analyseGame(){
  if(mode==="play"&&!isReviewGame&&!gameFinished()&&!analysis)return;
  if(!gameUci.length){$("analysisNote").textContent=t("Play a few moves first.");$("analysisOut").classList.remove("hide");return;}
  const btn=$("btnAnalyse");btn.disabled=true;btn.textContent=t("Analysing…");
  const bar=$("anaProgress");bar.classList.remove("hide");bar.firstElementChild.style.width="0%";
  /* Meme regle que rebuildTo() plus haut : une partie lancee depuis Analyser
     part d'une position personnalisee, et la rejouer depuis le plateau
     standard ne retrouve aucun des coups joues. Le premier find() echouait,
     on sortait avec plies vide et finishAnalysis() rendait une analyse de
     zero coup, sans rien dire. */
  const g=gameStartFen?new Game(gameStartFen):new Game();
  const plies=[];
  let i=0;
  const CLAMP=1200;
  /* Le coach (coach.js) : sans Stockfish, il n'a ni la suite du moteur ni la
     mesure de l'ecart entre les deux meilleurs coups. Il explique donc moins
     de fautes (pas de fourchette) et ne tire des parties que les mats. */
  const finir=()=>finishAnalysis(plies,typeof coachPreparerSansMoteur==="function"?coachPreparerSansMoteur(plies):null);
  function step(){
    if(i>=gameUci.length){finir();return;}
    const r=search(g,2,140);
    const before=Math.max(-CLAMP,Math.min(CLAMP,r.score));
    const bestUci=r.move?g.uci(r.move):null;
    const mv=g.moves().find(x=>g.uci(x)===gameUci[i]);
    if(!mv){finir();return;}
    const mover=g.turn;
    g.makeMove(mv);
    const r2=search(g,2,140);
    const afterForMover=Math.max(-CLAMP,Math.min(CLAMP,-r2.score));
    const loss=Math.max(0,before-afterForMover);
    /* Detection de mat force par le moteur integre : alphabeta() renvoie
       MATE-ply (ou -MATE+ply) quand un mat est trouve dans l'arbre, ply
       etant le nombre de demi-coups depuis la racine de CETTE recherche
       (celle d'apres coup, donc perspective de l'adversaire du mover).
       Le seuil MATE-100 est le meme que celui deja utilise par search()
       pour arreter l'approfondissement iteratif des qu'un mat est trouve. */
    let mate=null;
    if(Math.abs(r2.score)>MATE-100){
      const plyDist=MATE-Math.abs(r2.score);
      const movesDist=Math.max(1,Math.ceil(plyDist/2));
      /* r2.score positif => l'adversaire (au trait apres le coup) mate =>
         defavorable au mover => signe oppose une fois ramene au mover. */
      const mateForMover=(r2.score>0?-1:1)*movesDist;
      mate=mover===W?mateForMover:-mateForMover;
    }
    const cpTrue=mate==null?(mover===W?afterForMover:-afterForMover):null;
    plies.push({cp:mover===W?afterForMover:-afterForMover,cpTrue:cpTrue,mate:mate,loss:loss,
      tag:classify(loss,bestUci===gameUci[i]),best:bestUci,mover:mover,
      /* rep : la meilleure reponse adverse apres le coup, pour le coach.
         mateAvant, mateApres : le mat que ce moteur annonce pour le camp au
         trait avant et apres le coup (null s'il n'en voit pas). Sans ces
         deux champs, le coach chercherait un mat en deux sur CHAQUE faute :
         0,4 s par faute sur un PC, plusieurs secondes de gel sur un
         telephone (mesure du 22/11). Ce moteur ne voit que le mat en un :
         en repli, le coach n'explique donc pas les mats en deux. */
      rep:r2.move?g.uci(r2.move):null,
      mateAvant:Math.abs(r.score)>MATE-100?(r.score>0?1:-1)*Math.max(1,Math.ceil((MATE-Math.abs(r.score))/2)):null,
      mateApres:Math.abs(r2.score)>MATE-100?(r2.score>0?1:-1)*Math.max(1,Math.ceil((MATE-Math.abs(r2.score))/2)):null});
    i++;
    bar.firstElementChild.style.width=(100*i/gameUci.length).toFixed(0)+"%";
    setTimeout(step,0);
  }
  setTimeout(step,30);
}
function finishAnalysis(plies,prep){
  analysis={plies:plies};
  /* prep : ce que le coach a prepare (phrases, exercices), voir coach.js. */
  if(prep){analysis.coach=prep.coach;analysis.exos=prep.exos||[];}
  const btn=$("btnAnalyse");btn.disabled=false;btn.textContent=t("Analyse this game");
  $("anaProgress").classList.add("hide");
  $("analysisOut").classList.remove("hide");
  const mine=plies.filter(p=>p.mover===myColor);
  const blunders=mine.filter(p=>p.tag==="blunder").length;
  const mistakes=mine.filter(p=>p.tag==="mistake").length;
  const inacc=mine.filter(p=>p.tag==="inacc").length;
  const avg=mine.length?mine.reduce((a,b)=>a+b.loss,0)/mine.length:0;
  const acc=Math.max(15,Math.min(99,Math.round(100-avg/3.2)));
  $("accScore").textContent=pourcentTexte(acc/100);
  $("accBlunders").textContent=blunders;
  $("accMistakes").textContent=mistakes;
  let note=t("Your side: {b} blunder(s), {m} mistake(s), {i} inaccuracy(ies).",{b:blunders,m:mistakes,i:inacc});
  /* Le coup le plus couteux n'est plus cite ici (2026-11-22) : le bloc « Le
     coach », juste au-dessus, le montre avec sa raison. La phrase d'avant
     donnait le coup prefere en notation brute (« g5h4 »). */
  if(!prep){
    const worst=mine.filter(p=>p.tag).sort((a,b)=>b.loss-a.loss)[0];
    if(worst){
      const idx=plies.indexOf(worst);
      note+=" "+t("The costliest was move {n} ({san}); the engine preferred {best}.",{n:Math.floor(idx/2+1),san:sanList[idx],best:worst.best});
    }
  }
  note+=" "+t("Accuracy here is a rough guide from a shallow search, not a rating.");
  $("analysisNote").textContent=note;
  drawGraph(plies);
  if(typeof coachAfficher==="function")coachAfficher();
  renderSheetPlay();
  /* Le coup regarde pendant l'analyse recoit sa phrase sans attendre qu'on
     en change. */
  if(typeof renderPlyInfo==="function")renderPlyInfo();
}
function drawGraph(plies){
  const w=300,h=96,mid=h/2,CLAMP=1200;
  let d="";
  plies.forEach((p,i)=>{
    const x=plies.length>1?(i/(plies.length-1))*w:w/2;
    const y=mid-(Math.max(-CLAMP,Math.min(CLAMP,p.cp))/CLAMP)*(mid-6);
    d+=(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1);
  });
  const area=d?d+"L"+w+" "+mid+"L0 "+mid+"Z":"";
  poserHtml($("evalGraph"),'<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" role="img" aria-label="'+t("Evaluation over the game")+'">'+
    '<line x1="0" y1="'+mid+'" x2="'+w+'" y2="'+mid+'" stroke="rgba(239,233,217,.25)" stroke-width="1"/>'+
    (area?'<path d="'+area+'" style="fill:rgba(var(--brass-rgb),.18)"/>':"")+
    (d?'<path d="'+d+'" fill="none" style="stroke:var(--brass)" stroke-width="2" stroke-linejoin="round"/>':"")+
    '</svg>');
}
/* Historique de notation (integration ELO, point 2). Meme principe que
   drawGraph() ci-dessus (SVG en ligne, viewBox proportionnel) mais avec une
   echelle DYNAMIQUE plutot que le CLAMP fixe de l'eval : la notation n'a
   pas de plage naturelle a l'avance (peut aller de 400 a plus de 2300),
   contrairement au centipawn deja borne par construction. Min/max calcules
   sur l'historique lui-meme a chaque rendu -- toujours a jour, jamais une
   plage codee en dur qui deviendrait fausse a mesure que la notation
   progresse au fil des mois.
   preserveAspectRatio="xMidYMid meet" (pas "none" comme drawGraph) : le
   texte des graduations serait deforme si le rendu ne matchait pas
   exactement le ratio du viewBox -- voir .graph.ratinggraph svg en CSS,
   qui fixe ce ratio via aspect-ratio plutot qu'une hauteur figee, pour que
   "meet" n'ait justement jamais besoin d'ajouter de bandes vides. */
/* Reserve aux inscrits (2026-11-18, accord d'Alexandre) : la collection de
   badges, les graphes des statistiques, l'application d'un theme gagne et
   l'historique au-dela des cinq dernieres parties. Rien du jeu n'est ferme et
   rien n'est efface : a la place, une invitation a creer un compte. cp est
   le compte ouvert (compte.js, charge apres) : d'ou le try. */
/* 2026-11-19 (signale par Alexandre : "Creer un compte" sous ses parties alors
   qu'il etait connecte). "cp" n'est lu par compte.js qu'une bonne seconde
   apres le chargement, et l'historique est dessine avant : on lit donc aussi
   la session gardee par le navigateur, que compte.js tient toujours a jour
   (ecrite a la connexion, retiree a la deconnexion). */
function estMembre(){
  try{if(cp)return true;}catch(e){}
  try{const c=JSON.parse(localStorage.getItem("chang64:compte"));return !!(c&&typeof c.pseudo==="string"&&typeof c.cle==="string");}catch(e){return false;}
}
function inviteMembre(texte){
  return '<div class="membre-invite"><p>'+echapper(t(texte))+'</p><button type="button" class="btn primary" data-vue-compte="1">'+echapper(t("Create an account"))+"</button></div>";
}
const HISTORIQUE_SANS_COMPTE=5;
function drawRatingGraph(cible){
  const el=cible&&cible.nodeType?cible:$("ratingGraph"); if(!el)return;
  if(!estMembre()){el.classList.add("graph-invite");poserHtml(el,inviteMembre("Create a free account to see your puzzle rating over time and your puzzles day by day."));return;}
  el.classList.remove("graph-invite");
  ensureProgFields();
  traceCourbe(el,prog.ratingHistory,t("Puzzle rating over time"),t("Solve a few puzzles to see your progress here."));
}
/* Courbe d'un classement dans le temps. hist : [{t,r}, ...] ; titre : le nom
   lu par les lecteurs d'ecran ; vide : la phrase montree tant qu'il n'y a pas
   deux points. Sert au classement d'exercices et a l'Elo contre l'ordinateur
   (elo.js, 2026-11-21). */
function traceCourbe(el,hist,titre,vide){
  const w=300,h=90,padL=30,padR=6,padT=8,padB=16;
  const plotW=w-padL-padR,plotH=h-padT-padB;
  /* Etat vide/quasi-vide (signale : "pas tres joli lorsqu'il est vide") :
     une ligne pointillee et un message plutot qu'un cadre nu qui se lit
     comme un bug -- meme esprit que "Rien de resolu, on propose de
     commencer" deja applique ailleurs dans l'app pour un premier
     visiteur. Il faut au moins 2 points pour tracer une ligne. */
  if(hist.length<2){
    /* Marges symetriques ici (pas padL/padR, reserves aux graduations du
       mode rempli) : signale, les pointilles n'etaient pas centres --
       cause exacte, padL (30, reserve aux libelles Elo) et padR (6)
       n'ont aucune raison d'etre asymetriques quand il n'y a justement
       aucun libelle a afficher en mode vide. */
    const ePad=10;
    /* Le message est du HTML pose sur le dessin, plus un <text> SVG (27/11) :
       un texte SVG ne va pas a la ligne, et en allemand, russe, italien ou
       indonesien la phrase sortait du cadre a 360 px. */
    poserHtml(el,'<div class="courbe-vide"><svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+echapper(titre)+'">'+
      '<line x1="'+ePad+'" y1="'+(h/2)+'" x2="'+(w-ePad)+'" y2="'+(h/2)+'" stroke="rgba(239,233,217,.18)" stroke-width="1" stroke-dasharray="4 4"/>'+
      '</svg><p>'+echapper(vide)+'</p></div>');
    return;
  }
  const values=hist.map(p=>p.r);
  const min=Math.min.apply(null,values),max=Math.max.apply(null,values);
  const range=Math.max(1,max-min);
  /* Graduations verticales : pas ROND (100/200/400/500...) adapte a
     l'etendue reelle de l'historique plutot qu'un nombre de lignes fixe --
     sinon on affiche des valeurs illisibles comme "1053, 1179, 1305" des
     que min/max ne tombent pas sur des ronds. Vise environ 3 intervalles. */
  const rawStep=range/3;
  const mag=Math.pow(10,Math.floor(Math.log10(rawStep||1)));
  const niceSteps=[1,2,5,10];
  let step=mag*10;
  for(const n of niceSteps){if(rawStep<=n*mag){step=n*mag;break;}}
  const gridVals=[];
  for(let v=Math.ceil(min/step)*step;v<=max+0.001;v+=step)gridVals.push(Math.round(v));
  let gridSvg="";
  for(const v of gridVals){
    const y=padT+plotH-((v-min)/range)*plotH;
    gridSvg+='<line x1="'+padL+'" y1="'+y.toFixed(1)+'" x2="'+(w-padR)+'" y2="'+y.toFixed(1)+'" stroke="rgba(239,233,217,.10)" stroke-width="1"/>'+
      '<text x="'+(padL-4)+'" y="'+(y+3).toFixed(1)+'" text-anchor="end" fill="var(--sage)" font-size="8.5">'+v+'</text>';
  }
  /* Graduation horizontale : la date du premier et du dernier point.
     Un historique construit un point par exercice resolu (pas un point
     par jour), donc des graduations intermediaires egalement espacees ne
     correspondraient a aucun intervalle de temps regulier -- seules les
     deux extremites ont une date sure a afficher sans supposer une
     repartition uniforme dans le temps. */
  /* Format americain (mois/jour) en anglais, francais (jour/mois) en
     francais -- nom distinct de fmtDate() plus haut dans ce fichier
     (utilisee pour l'historique des parties, portee locale ici donc pas
     de collision reelle), mais meme faille repartie a ne pas reproduire :
     un simple gabarit identique pour les deux langues afficherait "jour"
     partout sans jamais vraiment adapter l'ordre a la langue active. */
  const fmtDate=ts=>{
    const d=new Date(ts),mo=String(d.getMonth()+1).padStart(2,"0"),da=String(d.getDate()).padStart(2,"0");
    /* Jour avant le mois partout sauf en anglais ; point en allemand, en
       russe, en turc et en polonais, ou c'est l'usage (25.10). */
    return LANG==="en"?mo+"/"+da:["de","ru","tr","pl"].includes(LANG)?da+"."+mo:da+"/"+mo;
  };
  const dateSvg='<text x="'+padL+'" y="'+(h-3)+'" text-anchor="start" fill="var(--sage)" font-size="8.5">'+fmtDate(hist[0].t)+'</text>'+
    '<text x="'+(w-padR)+'" y="'+(h-3)+'" text-anchor="end" fill="var(--sage)" font-size="8.5">'+fmtDate(hist[hist.length-1].t)+'</text>'+
    /* Dates intermediaires (2026-11-16, demande d'Alexandre) : celles des
       points places au tiers et aux deux tiers de la courbe, chacune sous son
       propre point, donc exactes meme si le temps n'est pas regulier. Une
       date identique a sa voisine n'est pas repetee. */
    (()=>{
      const n=hist.length;if(n<4)return "";
      const idx=[0,Math.round((n-1)/3),Math.round(2*(n-1)/3),n-1],txt=idx.map(i=>fmtDate(hist[i].t));
      let s="";
      for(const k of [1,2]){
        if(txt[k]===txt[k-1]||txt[k]===txt[k+1])continue;
        const x=padL+(idx[k]/(n-1))*plotW;
        s+='<text x="'+x.toFixed(1)+'" y="'+(h-3)+'" text-anchor="middle" fill="var(--sage)" font-size="8.5">'+txt[k]+'</text>';
      }
      return s;
    })();
  let d="";
  hist.forEach((p,i)=>{
    const x=padL+(hist.length>1?(i/(hist.length-1))*plotW:plotW/2);
    const y=padT+plotH-((p.r-min)/range)*plotH;
    d+=(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1);
  });
  /* Couleur laiton du site (signale : "si la barre reste tout du long,
     autant la mettre dans le jaune du site") -- c'est un element permanent
     de l'interface, pas un accuse de reception ponctuel (contrairement au
     vert des badges debloques), donc coherent de reprendre l'accent
     principal du site plutot qu'une couleur secondaire. */
  poserHtml(el,'<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+titre+'">'+
    gridSvg+dateSvg+
    '<path d="'+d+'" fill="none" stroke="var(--brass)" stroke-width="2" stroke-linejoin="round"/>'+
    '</svg>');
}
$("btnAnalyse").onclick=analyseGame;

/* ==========================================================
   9. PGN
   ========================================================== */
function buildPgn(){
  const d=new Date();
  const date=d.getFullYear()+"."+String(d.getMonth()+1).padStart(2,"0")+"."+String(d.getDate()).padStart(2,"0");
  let result="*";
  const g=game;
  if(isFlagged())result=clock.flagged===W?"0-1":"1-0";
  else if(g.isCheckmate())result=g.turn===W?"0-1":"1-0";
  else if(g.isDraw())result="1/2-1/2";
  const {cat,item}=tcCurrent();
  const tc=cat==="none"||cat==="daily"?"-":(item[0]*60)+"+"+item[1];
  /* Meme nom que celui affiche a l'ecran, avec la force : une partie
     exportee doit dire contre quoi elle a ete jouee. */
  const bot=(typeof botLabel==="function")?botLabel():"Chang";
  const white=myColor===W?"You":bot;
  const black=myColor===W?bot:"You";
  let body="",line="";
  for(let i=0;i<sanList.length;i++){
    const tok=(i%2===0?(i/2+1)+". ":"")+sanList[i]+" ";
    if(line.length+tok.length>78){body+=line.trim()+"\n";line="";}
    line+=tok;
  }
  body+=line.trim();
  return '[Event "Casual game"]\n[Site "chang64"]\n[Date "'+date+'"]\n[Round "-"]\n[White "'+white+
    '"]\n[Black "'+black+'"]\n[Result "'+result+'"]\n[TimeControl "'+tc+'"]\n\n'+
    (body?body+" "+result:result)+"\n";
}
function loadPgn(text){
  const msg=$("pgnMsg");
  let raw=(text||"").replace(/\[[^\]]*\]/g,"").replace(/\{[^}]*\}/g,"").replace(/;[^\n]*/g,"");
  raw=raw.replace(/\$\d+/g,"").replace(/\d+\s*\.(\.\.)?/g," ").replace(/(1-0|0-1|1\/2-1\/2|\*)/g," ");
  const toks=raw.split(/\s+/).filter(Boolean);
  if(!toks.length){msg.textContent=t("No moves found in that PGN.");return false;}
  const g=new Game();const san=[],uci=[];let stopped=null;
  for(const tok of toks){
    const clean=tok.replace(/[!?]+$/,"");
    const mv=g.moves().find(m=>cleanSan(g.san(m))===cleanSan(clean));
    if(!mv){stopped=tok;break;}
    san.push(g.san(mv));uci.push(g.uci(mv));g.makeMove(mv);
  }
  if(!san.length){
    msg.textContent=stopped
      ? t("Could not read that PGN: \u201c{tok}\u201d is not a legal move from the start.",{tok:stopped})
      : t("Could not read any legal move from that PGN.");
    return false;
  }
  /* Le chargement se fait depuis Analyser (2026-11-22) : la partie lue
     s'ouvre dans l'ecran de revue, celui de Jouer. L'onglet Analyser reste
     allume, comme pour « Jouer contre l'ordinateur depuis cette position ». */
  /* Une partie contre l'ordinateur en cours (sauvegardee) ne doit pas ouvrir
     sa fenetre « Tu as une partie en cours » sur la partie importee (01/12) :
     l'ecran Jouer est ouvert en mode revue, il ne propose ni de reprendre ni
     de recommencer ; la partie sauvegardee reste intacte pour plus tard. */
  if(typeof awaitingStart!=="undefined")awaitingStart=false;
  if(mode!=="play"){
    setMode("play",{revue:true});
    markTab($("tab-play"),false);markTab($("tab-jouer"),false);markTab($("tab-edit"),true);
  }
  if(typeof hideReady==="function")hideReady();
  {const tb=$("tipResumeBtn");if(tb)tb.classList.add("hide");}
  clearAnalysis();
  isReviewGame=true;
  /* Une partie importee est une partie a l'ecran (2026-11-21) : sans cela,
     un import fait depuis les reglages, avant toute partie, annoncait « N
     demi-coups charges » sur un echiquier reste masque. Rien de la partie
     precedente ne doit s'y meler : ni abandon, ni carte de fin, ni nom. */
  if(typeof gameStarted!=="undefined")gameStarted=true;
  if(typeof resigned!=="undefined")resigned=null;
  resultInfo=null;gameSaved=true;
  /* Les deux camps sont nommes par leur couleur : on ne sait pas qui jouait. */
  revueAdv=t("Black");revueMoi=t("White");
  game=g;sanList=san;gameUci=uci;
  gameStartFen=null;
  lastMove=g.history.length?g.history[g.history.length-1].m:null;
  clock={enabled:false,w:0,b:0,inc:0,active:null,last:0,flagged:null};
  if(typeof clockHist!=="undefined")clockHist=[];
  myColor=W;flipped=false;mainGame=null;
  refreshGame();
  { const st=$("status"); if(st){st.className="status";st.textContent=t("Replaying a saved game. Step through it or run the review.");} }
  msg.textContent=stopped
    ? t("Loaded {n} half-moves, then stopped: \u201c{tok}\u201d is not legal in that position.",{n:san.length,tok:stopped})
    : t("Loaded {n} half-moves. Step through with the arrows, or analyse it.",{n:san.length});
  return true;
}
/* Les messages de l'export restent sous ses boutons, dans Jouer ; ceux du
   chargement (#pgnMsg) ont suivi le champ dans Analyser (2026-11-22). */
$("btnPgnCopy").onclick=()=>{copyText(buildPgn());$("pgnExportMsg").textContent=t("PGN copied to the clipboard.");};
$("btnPgnDownload").onclick=()=>{
  try{
    const blob=new Blob([buildPgn()],{type:"application/x-chess-pgn"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download="chang64-game.pgn";
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    $("pgnExportMsg").textContent=t("Download started.");
  }catch(e){copyText(buildPgn());$("pgnExportMsg").textContent=t("Download unavailable here, PGN copied instead.");}
};
$("btnPgnLoad").onclick=()=>loadPgn($("pgnIn").value);
/* Import Lichess (2026-11-01, demande d'Alexandre). Un pseudo donne les
   dix dernieres parties standard du joueur, a choisir dans une liste ; un
   lien de partie charge directement celle-ci. C'est le navigateur de la
   personne qui interroge lichess.org (CSP connect-src, page
   Confidentialite) : rien ne passe par chang64, rien n'y est garde. Les
   coups arrivent en SAN et passent par loadPgn(), comme un PGN colle. */
const LICHESS="https://lichess.org";
let lichessEnCours=false;
function nomJoueurLichess(j){
  if(j&&j.user&&j.user.name)return j.user.name;
  if(j&&j.aiLevel)return t("Stockfish level {n}",{n:j.aiLevel});
  return "?";
}
async function importerLichess(){
  if(lichessEnCours)return;
  const v=$("lichessIn").value.trim(),msg=$("lichessMsg"),liste=$("lichessGames");
  poserHtml(liste,"");
  if(!v){msg.textContent=t("Enter a Lichess username or a game link.");return;}
  const id=(/lichess\.org\/([A-Za-z0-9]{8})/.exec(v)||[])[1];
  if(!id&&!/^[A-Za-z0-9_-]{2,30}$/.test(v)){msg.textContent=t("That doesn't look like a Lichess username or game link.");return;}
  lichessEnCours=true;$("btnLichess").disabled=true;
  try{
    if(id){
      msg.textContent=t("Fetching the game from Lichess…");
      const r=await fetch(LICHESS+"/game/export/"+id+"?clocks=false&evals=false",{headers:{Accept:"application/x-chess-pgn"}});
      if(r.status===404){msg.textContent=t("No Lichess game at that link.");return;}
      if(!r.ok)throw new Error(String(r.status));
      if(loadPgn(await r.text())){msg.textContent=t("Game imported from Lichess.");if(typeof goTop==="function")goTop();}
      else msg.textContent=t("This game could not be read.");
      return;
    }
    msg.textContent=t("Fetching the last games of {name}…",{name:v});
    const r=await fetch(LICHESS+"/api/games/user/"+encodeURIComponent(v)+"?max=10",{headers:{Accept:"application/x-ndjson"}});
    if(r.status===404){msg.textContent=t("No Lichess player by that name.");return;}
    if(!r.ok)throw new Error(String(r.status));
    const parties=(await r.text()).split("\n").filter(Boolean).map(l=>{try{return JSON.parse(l);}catch(e){return null;}})
      .filter(p=>p&&p.variant==="standard"&&p.moves);
    if(!parties.length){msg.textContent=t("No standard games found for {name}.",{name:v});return;}
    msg.textContent=t("Choose a game to review:");
    for(const p of parties){
      const b=document.createElement("button");
      b.type="button";b.className="btn lichess-partie";
      const res=p.winner?(p.winner==="white"?"1-0":"0-1"):(p.status==="started"||p.status==="created"?"*":"½-½");
      b.textContent=nomJoueurLichess(p.players&&p.players.white)+" – "+nomJoueurLichess(p.players&&p.players.black)+
        " | "+res+" | "+new Date(p.createdAt).toLocaleDateString(LANG_INTL,{day:"numeric",month:"short",year:"numeric"});
      /* Partie chargee : on remonte a l'echiquier, sinon elle se charge
         hors de l'ecran, sous la liste. */
      b.onclick=()=>{if(loadPgn(p.moves)){msg.textContent=t("Game imported from Lichess.");poserHtml(liste,"");if(typeof goTop==="function")goTop();}};
      liste.appendChild(b);
    }
  }catch(e){
    msg.textContent=t("Lichess could not be reached. Try again in a moment.");
  }finally{
    lichessEnCours=false;$("btnLichess").disabled=false;
  }
}
$("btnLichess").onclick=importerLichess;
$("lichessIn").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();importerLichess();}});


/* ==========================================================
   9b. HISTORIQUE DES PARTIES (dans le navigateur)
   ========================================================== */
/* Un seul « Tes parties » (2026-11-21, decision d'Alexandre) : la meme liste,
   le meme bloc de page, pour les trois sortes de parties. Le bloc
   #historyPanel est en haut d'Analyser depuis le 2026-11-29 (parties.js).
   Deux rangements restent dans le navigateur, pour ne rien perdre de ce qui
   est deja garde ni changer la synchronisation du compte : chang64:games
   (ordinateur et direct) et chang64:friendgames (entre amis par lien). La
   liste les reunit, de la plus recente a la plus ancienne, 30 au plus.
   Sorte d'une partie, champ k : "o" ordinateur, "l" entre amis par lien,
   "d" en direct, "c" correspondance (2026-11-21). Les
   parties gardees avant ce champ sont reconnues a ce qu'elles portent :
   lvl pour l'ordinateur, adv pour le direct, le rangement pour le lien. */
let history=[],gameSaved=false;
const PARTIES_SORTES=[
  {k:"o",nom:"Computer"},
  {k:"l",nom:"Friends"},
  /* Cle a part : « Live » seul est le choix « En direct » de l'ecran Contre un
     ami ; ici le mot designe une sorte de partie (« Direct » en francais). */
  {k:"d",nom:"Live (games)"},
  {k:"c",nom:"Correspondence"}
];
const PARTIES_MAX=30;
let partiesFiltre="";   /* "" : toutes les sortes */
async function loadHistory(){
  try{
    const r=await window.storage.get("chang64:games");
    if(r&&r.value){const d=JSON.parse(r.value);if(Array.isArray(d))history=d;}
  }catch(e){}
}
async function saveHistory(){
  try{await window.storage.set("chang64:games",JSON.stringify(history.slice(0,30)));}catch(e){}
}
function resultCode(){
  if(typeof resigned!=="undefined"&&resigned!==null)return resigned===myColor?"loss":"win";
  if(isFlagged())return clock.flagged===myColor?"loss":"win";
  if(game.isCheckmate())return (game.turn===W?B:W)===myColor?"win":"loss";
  return "draw";
}
/* Point d'aiguillage « partie:enregistree » (aiguillage.js, 2026-11-29) :
   badges, defis, compte, elo et apprendre s'abonnent ; partieEnregistrer
   est le coeur. */
function saveFinishedGame(){return aiguiller("partie:enregistree",this,arguments,partieEnregistrer);}
function partieEnregistrer(){
  if(gameSaved||mode!=="play"||isReviewGame)return;
  if(gameUci.length<4)return;
  gameSaved=true;
  const {cat,item}=tcCurrent();
  history.unshift({
    t:Date.now(),
    k:"o",
    c:myColor===W?"w":"b",
    r:resultCode(),
    tc:cat==="none"?"":tcLabel(cat,item),
    lvl:botLevel,
    elo:eloPartie(),
    m:gameUci.join(" "),
    fen:gameStartFen||null,
    /* Entrainement (apprendre.js, 2026-11-22) : partie du chemin a handicap
       ou avec un coup repris. Elle ne compte ni pour l'Elo ni pour les badges. */
    ent:typeof partieEntrainement==="function"&&partieEntrainement()?1:undefined
  });
  history=history.slice(0,30);
  saveHistory();renderHistory();
}
function fmtDate(ts){
  const d=new Date(ts);
  const day=String(d.getDate()).padStart(2,"0"),mon=String(d.getMonth()+1).padStart(2,"0");
  const hh=String(d.getHours()).padStart(2,"0"),mm=String(d.getMinutes()).padStart(2,"0");
  return `${day}/${mon} ${hh}:${mm}`;
}
const RES_LABEL={win:"W",loss:"L",draw:"D"};
function partieSorte(g,source){
  if(g&&PARTIES_SORTES.some(s=>s.k===g.k))return g.k;
  if(source==="ami")return "l";
  return g&&g.adv?"d":"o";
}
/* Toutes les parties gardees, la plus recente d'abord. Chaque entree dit ou
   elle est rangee (source) pour pouvoir la rouvrir. */
function toutesParties(){
  const l=[];
  const prendre=(liste,source)=>{
    if(Array.isArray(liste))liste.forEach(g=>{if(g&&typeof g.m==="string")l.push({g,source,k:partieSorte(g,source)});});
  };
  prendre(history,"jeu");
  prendre(typeof amiHistory!=="undefined"?amiHistory:null,"ami");
  l.sort((a,b)=>(Number(b.g.t)||0)-(Number(a.g.t)||0));
  return l.slice(0,PARTIES_MAX);
}
/* L'adversaire, nomme : l'ordinateur avec sa force, le pseudo du membre en
   direct ; une partie par lien ne connait pas le nom de l'ami. */
function partieAdversaire(g,k){
  if(k==="o"){
    const b=g.lvl!=null&&document.querySelector('#segLevel [data-v="'+Number(g.lvl)+'"]');
    const force=b?b.textContent.trim():"";
    return force?"Chang | "+force:"Chang";
  }
  return g.adv?String(g.adv):t("A friend");
}
function partieCadence(g,k){
  if(g.tc)return String(g.tc);
  if(k==="l")return g.p?t(g.p===1?"{n} day/move":"{n} days/move",{n:g.p}):"";
  return k==="o"?t("No clock"):"";
}
/* Les filtres : Toutes, puis une puce par sorte proposee. */
function partiesFiltres(liste){
  const box=$("historyList"); if(!box)return;
  let f=$("historyFiltres");
  if(!f){
    f=document.createElement("div");
    f.id="historyFiltres";f.className="tc-cats history-filtres";
    f.setAttribute("role","group");f.setAttribute("aria-labelledby","historyTitleTxt");
    box.parentNode.insertBefore(f,box);
    /* Une ligne qui defile, comme les cadences (2026-11-29, choix d'Alexandre) :
       a 360 px, les cinq puces tenaient sur deux lignes. */
    if(typeof defileBrancher==="function")defileBrancher(f);
  }
  f.classList.toggle("hide",!liste.length);
  if(f.parentNode.classList.contains("defile"))f.parentNode.classList.toggle("hide",!liste.length);
  const choix=[{k:"",nom:"All (games)"}].concat(PARTIES_SORTES.filter(s=>!s.cache));
  if(!choix.some(s=>s.k===partiesFiltre))partiesFiltre="";
  poserHtml(f,"");
  for(const s of choix){
    const b=document.createElement("button");
    b.type="button";
    /* « Toutes » : cle a part, le mot s'accorde avec « parties » ; une langue
       sans cette cle, l'anglais compris, dit « All ». */
    const txt=t(s.nom);
    b.textContent=txt===s.nom?s.nom.replace(/ \(games\)$/,""):txt;
    b.dataset.sorte=s.k;
    b.setAttribute("aria-pressed",String(s.k===partiesFiltre));
    b.onclick=()=>{
      partiesFiltre=s.k;renderHistory();
      const a=$("historyFiltres").querySelector('[aria-pressed="true"]');if(a)a.focus();
    };
    f.appendChild(b);
  }
}
function renderHistory(){
  const box=$("historyList"); if(!box)return;
  const htt=$("historyTitleTxt"); if(htt)htt.textContent=t("Your games");
  const toutes=toutesParties();
  $("historyActions").classList.toggle("hide",toutes.length===0);
  partiesFiltres(toutes);
  if(!toutes.length){
    $("historyNote").textContent=t("Finished games are stored in this browser so you can replay and review them later.");
    poserHtml(box,'<p class="history-empty">'+t("No finished game yet.")+'</p>');
    return;
  }
  $("historyNote").textContent=t("{n} game(s) kept on this device. Pick one to replay and review it.",{n:toutes.length});
  poserHtml(box,"");
  const triees=partiesFiltre?toutes.filter(e=>e.k===partiesFiltre):toutes;
  if(!triees.length){poserHtml(box,'<p class="history-empty">'+t("No game of this kind yet.")+'</p>');return;}
  const montrees=estMembre()?triees:triees.slice(0,HISTORIQUE_SANS_COMPTE);
  montrees.forEach(e=>{
    const b=partieLigne(e);
    b.onclick=()=>ouvrirPartieGardee(e.g,e.source);
    box.appendChild(b);
  });
  if(montrees.length<triees.length)box.insertAdjacentHTML("beforeend",inviteMembre("Without an account, the last five games are shown. Create a free account to keep your whole history."));
}
/* Une ligne de la liste : le bouton d'une partie gardee, sans son action.
   Sortie de renderHistory (2026-11-29) : le raccourci de Jouer montre la
   meme ligne pour la derniere partie (parties.js). */
function partieLigne(e){
    const g=e.g;
    const b=document.createElement("button");
    b.className="history-item";b.type="button";
    b.dataset.sorte=e.k;
    const san=sanOf(g.m,g.fen);
    const op=detectOpening(san);
    const side=g.c==="w"?t("White"):t("Black");
    const moves=Math.ceil(g.m.split(" ").filter(Boolean).length/2);
    const cad=partieCadence(g,e.k);
    poserHtml(b,'<span class="res '+g.r+'">'+t(RES_LABEL[g.r])+'</span>'+
      '<span class="meta"><b>'+echapper(partieAdversaire(g,e.k))+'</b>'+
      '<span>'+fmtDate(g.t)+(cad?" | "+echapper(cad):"")+" | "+side+" | "+t(moves===1?"{n} move":"{n} moves",{n:moves})+'</span>'+
      (op?'<span class="ouv">'+echapper(nomOuverture(op))+'</span>':"")+'</span>');
    return b;
}
function sanOf(uciStr,fen){
  const g=fen?new Game(fen):new Game(),out=[];
  for(const u of uciStr.split(" ").filter(Boolean)){
    const mv=g.moves().find(x=>g.uci(x)===u);
    if(!mv)break;
    out.push(g.san(mv));g.makeMove(mv);
  }
  return out;
}
/* Rouvrir une partie gardee, quelle que soit sa sorte : toujours dans
   l'interface de revue de Jouer (bandeau de coups, jauge, panneau Revue avec
   l'analyse de Stockfish), la meme que juste apres une partie contre
   l'ordinateur. Depuis l'ecran contre un ami, on passe par le cache que
   setMode("play") restaure (mainGame, mainSan...) : meme chemin qu'un retour
   sur l'onglet, sans dupliquer setMode. */
let revueAdv="";   /* l'adversaire de la partie relue, pour le bandeau au-dessus de l'echiquier */
let revueMoi="";   /* le nom du bas quand ce n'est pas « Toi » : partie importee en PGN */
let revueDate=0;   /* quand la partie relue a ete jouee (exercices tires des parties, coach.js) */
function ouvrirPartieGardee(rec,source){
  if(!rec||typeof rec.m!=="string")return;
  const startFen=typeof rec.fen==="string"?rec.fen:null;
  const g=startFen?new Game(startFen):new Game(),san=[],uci=[];
  for(const u of rec.m.split(" ").filter(Boolean)){
    const mv=g.moves().find(x=>g.uci(x)===u);
    if(!mv)break;
    san.push(g.san(mv));uci.push(u);g.makeMove(mv);
  }
  if(!san.length)return;
  clearAnalysis();
  isReviewGame=true;gameSaved=true;
  gameUci=uci;gameStartFen=startFen;
  myColor=rec.c==="w"?W:B;
  revueAdv=partieAdversaire(rec,partieSorte(rec,source));revueMoi="";
  revueDate=typeof rec.t==="number"?rec.t:0;
  clock={enabled:false,w:0,b:0,inc:0,active:null,last:0,flagged:null};
  if(typeof clockHist!=="undefined")clockHist=[];
  if(typeof resigned!=="undefined")resigned=null;
  resultInfo=null;
  const dernier=g.history.length?g.history[g.history.length-1].m:null;
  if(mode==="play"){
    game=g;sanList=san;lastMove=dernier;flipped=myColor===B;
    if(typeof gameStarted!=="undefined")gameStarted=true;
    mainGame=null;
    refreshGame();
  }else{
    mainGame=g;mainSan=san;mainLast=dernier;mainStarted=true;mainFlipped=myColor===B;if(typeof mainFini!=="undefined")mainFini=false;
    setMode("play");
  }
  gotoPly(0);
  const st=$("status");
  if(st){st.className="status";st.textContent=t("Replaying a saved game. Step through it or run the review.");}
  if(typeof focusBoard==="function")focusBoard();
}
function openHistoryGame(i){ouvrirPartieGardee(history[i],"jeu");}
function openAmiHistoryGame(i){ouvrirPartieGardee(amiHistory[i],"ami");}
/* La partie en direct qui vient de finir, telle que gardee dans « Tes
   parties » (directEnregistrer, direct_ecran.js) ; null si elle ne l'est pas. */
function directPartieGardee(){
  try{
    const e=directE; if(!e||e.phase!=="fin")return null;
    const m=e.coups.join(" ");
    /* Meme chemin pour une partie par correspondance (sorte "c"). */
    return history.find(g=>g&&g.m===m&&(partieSorte(g,"jeu")==="d"||partieSorte(g,"jeu")==="c"))||null;
  }catch(x){return null;}
}
/* Une partie contre l'ordinateur attend-elle, en cours, pendant qu'on est sur
   un autre ecran ? Rouvrir une ancienne partie la remplacerait : la liste
   s'efface alors, comme sous une partie qui se joue. */
function partieOrdiEnAttente(){
  try{
    return mode!=="play"&&!!mainGame&&!!mainStarted&&!isReviewGame&&resigned===null&&!isFlagged()&&mainGame.moves().length>0&&!mainGame.isDraw();
  }catch(e){return false;}
}
/* Le bloc « Tes parties » ne suit plus l'ecran (2026-11-29, chantier 28,
   decision d'Alexandre) : il vit en haut d'Analyser (#anaParties, parties.js),
   et la carte « Revoir tes parties » d'Apprendre le deplie sur place. */
$("btnHistoryClear").onclick=()=>{
  const b=$("btnHistoryClear");
  if(!b.classList.contains("armed")){
    b.classList.add("armed");b.textContent=t("Confirm");
    setTimeout(()=>{b.classList.remove("armed");b.textContent=t("Clear history");},5000);
    return;
  }
  b.classList.remove("armed");b.textContent=t("Clear history");
  history=[];amiHistory=[];saveHistory();saveAmiHistory();renderHistory();
};

/* ==========================================================
   PARTIES ENTRE AMIS PAR LIEN : leur rangement
   ========================================================== */
/* Rangees a part (chang64:friendgames) depuis l'origine, et montrees depuis
   le 21/11/2026 dans la liste unique « Tes parties » ci-dessus : il n'y a plus
   de seconde liste a l'ecran. */
let amiHistory=[],amiGameSaved=false;
async function loadAmiHistory(){
  try{const r=await window.storage.get("chang64:friendgames");
    if(r&&r.value){const d=JSON.parse(r.value);if(Array.isArray(d))amiHistory=d;}}catch(e){}
}
async function saveAmiHistory(){
  try{await window.storage.set("chang64:friendgames",JSON.stringify(amiHistory.slice(0,30)));}catch(e){}
}
function amiResultCode(){
  if(amiResigned!==null)return amiResigned===amiColor?"loss":"win";
  if(game.isCheckmate())return (game.turn===W?B:W)===amiColor?"win":"loss";
  return "draw";
}
function saveFinishedAmiGame(){
  if(amiGameSaved||mode!=="friend")return;
  if(amiMoves.length<2)return;
  /* amiMoves stocke des objets {from64,to64,promo} (voir rebuildAmi), pas
     des chaines UCI comme gameUci en mode Jouer : il faut rejouer la partie
     pour en tirer la liste UCI reellement utilisable par gotoPly()/
     rebuildTo() une fois la partie rouverte depuis l'historique. */
  const g=new Game(),uci=[];
  for(const m of amiMoves){
    const mv=g.moves().find(x=>sq64(x.from)===m.from64&&sq64(x.to)===m.to64&&(x.promo||0)===(m.promo||0));
    if(!mv)break;
    uci.push(sqN(mv.from)+sqN(mv.to)+(mv.promo?SYM[mv.promo]:""));
    g.makeMove(mv);
  }
  if(uci.length<2)return;
  amiGameSaved=true;
  amiHistory.unshift({t:Date.now(),k:"l",c:amiColor===W?"w":"b",r:amiResultCode(),p:amiPace,m:uci.join(" ")});
  amiHistory=amiHistory.slice(0,30);
  saveAmiHistory();renderHistory();
}
/* L'ancienne seconde liste n'existe plus : son nom reste pour qui l'appelle
   encore (setMode, synchronisation du compte). */
function renderAmiHistory(){renderHistory();}

/* ==========================================================
   10. PUZZLE RATING, DAY STREAK, PUZZLE RUSH
   ========================================================== */
/* Un point par palier de LEVELS (voir ui.js) : dix valeurs desormais, dans
   le meme esprit qu'un classement Elo approximatif par niveau, pour que
   updateRating() sache a quoi comparer une victoire ou une defaite. */
const LEVEL_RATING=[800,1000,1150,1300,1450,1600,1750,1900,2100,2300];
/* Badges de constance/volume/notation (session gamification) : construits
   sur des compteurs deja suivis (prog.solved/days/rating), pas de nouvel
   etat a inventer pour ceux-la. Le seuil, une fois franchi, reste acquis
   pour toujours meme si le compteur redescend ensuite (rating qui baisse
   apres une mauvaise serie, streak de jours qui se casse) -- prog.badges
   n'enregistre que les ids deja debloques, jamais retires. Pas de badges
   thematiques ici volontairement : ils demandent un historique par motif
   qui n'existe pas encore (a construire une fois la banque de puzzles
   stabilisee, cf. classify() corrige cette semaine). Noms factuels plutot
   que des titres ronflants ("Centurion" etc.) : coherent avec le ton
   "No account. No ads. No distractions." du reste du site. */
const BADGES=[
  {id:"solved_10",type:"solved",n:10,label:"10 solved"},
  {id:"solved_25",type:"solved",n:25,label:"25 solved"},
  {id:"solved_50",type:"solved",n:50,label:"50 solved"},
  {id:"solved_100",type:"solved",n:100,label:"100 solved"},
  {id:"solved_250",type:"solved",n:250,label:"250 solved"},
  {id:"solved_500",type:"solved",n:500,label:"500 solved"},
  {id:"solved_1000",type:"solved",n:1000,label:"1000 solved"},
  {id:"solved_2000",type:"solved",n:2000,label:"2000 solved"},
  {id:"solved_5000",type:"solved",n:5000,label:"5000 solved"},
  {id:"days_1",type:"days",n:1,label:"First day"},
  {id:"days_3",type:"days",n:3,label:"3-day streak"},
  {id:"days_7",type:"days",n:7,label:"7-day streak"},
  {id:"days_14",type:"days",n:14,label:"14-day streak"},
  {id:"days_30",type:"days",n:30,label:"30-day streak"},
  {id:"days_60",type:"days",n:60,label:"60-day streak"},
  {id:"days_100",type:"days",n:100,label:"100-day streak"},
  {id:"days_365",type:"days",n:365,label:"365-day streak"},
  {id:"rating_900",type:"rating",n:900,label:"900 rating"},
  {id:"rating_1000",type:"rating",n:1000,label:"1000 rating"},
  {id:"rating_1100",type:"rating",n:1100,label:"1100 rating"},
  {id:"rating_1200",type:"rating",n:1200,label:"1200 rating"},
  {id:"rating_1350",type:"rating",n:1350,label:"1350 rating"},
  {id:"rating_1500",type:"rating",n:1500,label:"1500 rating"},
  {id:"rating_1650",type:"rating",n:1650,label:"1650 rating"},
  {id:"rating_1800",type:"rating",n:1800,label:"1800 rating"},
  {id:"rating_2000",type:"rating",n:2000,label:"2000 rating"},
  {id:"rating_2100",type:"rating",n:2100,label:"2100 rating"},
  {id:"rating_2300",type:"rating",n:2300,label:"2300 rating"},
  /* Badges thematiques (item logue "pour plus tard" dans les sessions
     precedentes, deferré jusqu'a stabilisation des 13 categories -- fait
     maintenant). Un seul palier par theme (25, comme l'exemple donne :
     "Pin: 25 solved") plutot que plusieurs paliers comme solved/days/rating
     : au nombre de 13 themes, multiplier les paliers gonflerait vite la
     grille de badges pour un gain de lisibilite douteux. Facile a etendre
     a plusieurs paliers plus tard si besoin. label est un gabarit
     {theme}/{n}, pas une chaine figee -- voir renderBadges() qui construit
     le texte final via t(b.label,{theme:t(b.theme),n:b.n}), et checkBadges()
     qui compare a prog.themeSolved[b.theme] plutot qu'a un champ de stat
     plat. theme reprend exactement les 13 libellés de content.js/THEME10,
     pas de nouvelle liste a maintenir en parallele. */
  {id:"theme_winning_capture",type:"theme",theme:"Winning capture",n:25,label:"{theme}: {n} solved"},
  {id:"theme_double_attack",type:"theme",theme:"Double attack",n:25,label:"{theme}: {n} solved"},
  {id:"theme_skewer",type:"theme",theme:"Skewer",n:25,label:"{theme}: {n} solved"},
  {id:"theme_mate_in_two",type:"theme",theme:"Mate in two",n:25,label:"{theme}: {n} solved"},
  {id:"theme_winning_move",type:"theme",theme:"Winning move",n:25,label:"{theme}: {n} solved"},
  {id:"theme_knight_fork",type:"theme",theme:"Knight fork",n:25,label:"{theme}: {n} solved"},
  {id:"theme_mate_in_one",type:"theme",theme:"Mate in one",n:25,label:"{theme}: {n} solved"},
  {id:"theme_back_rank_mate",type:"theme",theme:"Back-rank mate",n:25,label:"{theme}: {n} solved"},
  {id:"theme_pin",type:"theme",theme:"Pin",n:25,label:"{theme}: {n} solved"},
  {id:"theme_pawn_fork",type:"theme",theme:"Pawn fork",n:25,label:"{theme}: {n} solved"},
  {id:"theme_deflection",type:"theme",theme:"Deflection",n:25,label:"{theme}: {n} solved"},
  {id:"theme_quiet_move",type:"theme",theme:"Quiet move",n:25,label:"{theme}: {n} solved"},
  {id:"theme_mate_in_three",type:"theme",theme:"Mate in three",n:25,label:"{theme}: {n} solved"},
  /* Sprint et Coordonnees (2026-09-03, "allons-y tant qu'on y est") : un
     seul palier chacun, meme logique minimale que les badges thematiques
     ci-dessus -- pas une echelle complete comme solved/days/rating, ce
     sont des defis courts et rejouables, pas une progression a collectionner.
     Seuils estimes (pas de donnees de jeu reelles pour calibrer) : a
     ajuster si l'un des deux se revele trop facile ou trop dur une fois
     essaye en conditions reelles, meme esprit que les seuils de poids de
     page ailleurs dans le projet -- des reperes vivants, pas graves dans
     le marbre. type compare directement a prog.rushBest/prog.coordBest
     (deja suivis, rien de nouveau a journaliser) -- voir checkBadges(). */
  {id:"sprint_15",type:"rushBest",n:15,label:"Chang Sprint: {n} solved"},
  {id:"coord_20",type:"coordBest",n:20,label:"Coordinates: {n} correct"},
  /* Parcours "Je debute" (2026-11-08) : voir debutFini(), ui3.js. */
  {id:"debut_fini",type:"debut",n:1,label:"Beginner course completed"}
];
/* Point d'aiguillage « badges:verifier » (aiguillage.js, 2026-11-29) :
   badges.js remplace ce coeur par la detection complete, compte.js note le
   badge du compte avant. */
function checkBadges(){return aiguiller("badges:verifier",this,arguments,badgesVerifierBase);}
function badgesVerifierBase(){
  ensureProgFields();
  const stat={solved:prog.solved||0,days:prog.days||0,rating:prog.rating||0,
    rushBest:prog.rushBest||0,coordBest:prog.coordBest||0,
    debut:typeof debutFini==="function"&&debutFini()?1:0};
  let gained=null;
  const nouveaux=[];
  for(const b of BADGES){
    if(prog.badges.includes(b.id))continue;
    /* type "theme" compare a un compteur par theme (prog.themeSolved), pas
       au flat "stat" ci-dessus -- seul type qui a besoin d'une cle
       supplementaire (b.theme) plutot que juste b.n. */
    const val=b.type==="theme"?(prog.themeSolved[b.theme]||0):stat[b.type];
    if(val>=b.n){prog.badges.push(b.id);prog.badgeDates[b.id]=Date.now();gained=b;nouveaux.push(b);}
  }
  if(nouveaux.length)bravoAnnoncer(nouveaux);
  return gained;
}
/* Popin de felicitations (2026-11-08, demande d'Alexandre). Plusieurs badges
   gagnes d'un coup partagent la meme fenetre. On attend un instant pour laisser
   voir le coup qui vient d'etre joue, et on ne coupe jamais un exercice chrono
   ni une partie a la pendule : la fenetre attend la fin. var plutot que let :
   checkBadges() peut tourner avant que le script soit lu en entier. */
var bravoFile,bravoMinuteur,bravoPret,bravoAvant;
function bravoAnnoncer(liste){
  bravoFile=(bravoFile||[]).concat(liste);
  const r=$("bravo");
  if(r&&!r.hidden){bravoRemplir();return;}
  clearTimeout(bravoMinuteur);
  bravoMinuteur=setTimeout(bravoTenter,900);
}
function bravoOccupe(){
  if(rush||coord)return true;
  /* Partie en direct : aucune fenetre avant la fin (2026-11-19). */
  if(typeof directOccupe==="function"&&directOccupe())return true;
  /* Tournoi du week-end : rien avant la fin du tournoi, puis apres sa
     fenetre de fin (2026-11-30, tournoi_ecrans.js). */
  if(typeof tnBravoAttend==="function"&&tnBravoAttend())return true;
  if((mode==="play"||mode==="friend")&&clock.enabled&&clock.active!==null)return true;
  const mk=$("makruk");if(mk&&!mk.hidden)return true;
  return $("promoModal").className.includes("on");
}
function bravoTenter(){
  if(bravoOccupe()){bravoMinuteur=setTimeout(bravoTenter,1000);return;}
  const r=$("bravo");
  if(!r||!bravoFile||!bravoFile.length)return;
  if(!bravoPret){
    bravoPret=true;
    $("bravoOk").onclick=bravoFermer;
    r.addEventListener("click",e=>{if(e.target===r)bravoFermer();});
    document.addEventListener("keydown",bravoTouche,true);
  }
  bravoRemplir();
  bravoAvant=document.activeElement;
  r.hidden=false;
  $("bravoOk").focus();
}
function bravoRemplir(){
  const el=$("bravoNoms");poserHtml(el,"");
  for(const b of bravoFile){
    const d=document.createElement("div");
    d.textContent=badgeLabel(b);
    el.appendChild(d);
  }
}
function bravoFermer(){
  const r=$("bravo");if(!r||r.hidden)return;
  r.hidden=true;bravoFile=[];
  if(bravoAvant&&bravoAvant.focus&&document.contains(bravoAvant))bravoAvant.focus();
  bravoAvant=null;
}
/* Tant que la fenetre est ouverte, le clavier ne doit pas jouer sur l'echiquier
   derriere. Entree et Espace restent sur le bouton, seul element de la fenetre. */
function bravoTouche(e){
  const r=$("bravo");if(!r||r.hidden)return;
  e.stopPropagation();
  if(e.key==="Escape"){e.preventDefault();bravoFermer();}
  else if(e.key==="Tab")e.preventDefault();
}
function renderBadges(){
  const el=$("badgeGrid");if(!el)return;
  ensureProgFields();
  /* Un badge de motif n'est affiche que si le motif est propose
     (SEUIL_MOTIF, ui.js), ou s'il a deja ete gagne : un badge acquis ne
     disparait jamais. */
  const visibles=BADGES.filter(b=>b.type!=="theme"||motifPropose(b.theme)||prog.badges.includes(b.id));
  poserHtml(el,visibles.map(b=>{
    const unlocked=prog.badges.includes(b.id);
    const label=badgeLabel(b);
    return '<div class="badge'+(unlocked?' unlocked':'')+'">'+label+'</div>';
  }).join(""));
}
function badgeLabel(b){
  /* {n} passe desormais a tous les types, pas seulement "theme" : les
     badges Sprint/Coordonnees (2026-09-03) en ont besoin pour leur
     gabarit "Chang Sprint: {n} solved". Inoffensif pour les anciens
     libelles fixes ("10 solved") qui n'ont pas de {n} a remplacer. */
  return b.type==="theme"?t(b.label,{theme:t(b.theme),n:b.n}):t(b.label,{n:b.n});
}
/* JJ/MM, sans heure -- juste le jour de deblocage, pas le moment precis
   (contrairement a fmtDate(), pense pour l'historique de parties). Meme
   convention deux chiffres/deux chiffres que fmtDate() par coherence, et
   parce qu'un format nomme (ex: "3 Sep") demanderait sa propre table de
   traduction FR alors que ce format-la n'en a pas besoin. */
function fmtDayMonth(ts){
  const d=new Date(ts);
  return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0");
}
/* Resume compact des badges (2026-09-03) : la grille complete (41 badges,
   la plupart grises pour un nouveau venu) restait lourde meme repliee dans
   "Mon historique". Affiche "X/41 debloques" et les quelques plus
   recents avec leur date -- la grille complete reste disponible juste en
   dessous, dans son propre repli imbrique (voir template.html). */
function renderBadgeSummary(){
  const sum=$("badgeSummary"),recent=$("badgeRecentGrid");
  if(!sum||!recent)return;
  ensureProgFields();
  /* Accord singulier/pluriel de "debloque(s)" : le francais exige l'accord
     ("1/43 debloque" vs "2/43 debloques"), que l'anglais n'a pas. Depuis
     le 2026-10-25, la traduction porte ses formes plurielles (voir
     formePlurielle, i18n.js), choisies sur n. */
  sum.textContent=t("{n}/{total} unlocked",{n:prog.badges.length,total:BADGES.length});
  const ids=prog.badges.slice().sort((a,b)=>(prog.badgeDates[b]||0)-(prog.badgeDates[a]||0)).slice(0,4);
  poserHtml(recent,ids.map(id=>{
    const b=BADGES.find(x=>x.id===id); if(!b)return "";
    const d=prog.badgeDates[id];
    return '<div class="badge unlocked">'+badgeLabel(b)+(d?' | <span class="badge-date">'+fmtDayMonth(d)+'</span>':'')+'</div>';
  }).join(""));
}
function ensureProgFields(){
  if(typeof prog.showEval!=="boolean")prog.showEval=false;
  if(typeof prog.theme!=="string")prog.theme="";
  if(typeof prog.usedHint!=="boolean")prog.usedHint=false;
  if(typeof prog.rating!=="number")prog.rating=800;
  if(typeof prog.days!=="number")prog.days=0;
  if(typeof prog.rushBest!=="number")prog.rushBest=0;
  if(typeof prog.coordBest!=="number")prog.coordBest=0;
  if(!prog.endgames)prog.endgames={};
  if(!prog.lastDay)prog.lastDay="";
  if(!Array.isArray(prog.badges))prog.badges=[];
  if(!Array.isArray(prog.ratingHistory))prog.ratingHistory=[];
  if(!prog.dailyLog||typeof prog.dailyLog!=="object")prog.dailyLog={};
  /* Compteur par theme (badges thematiques) : {"Pin":12,"Skewer":3,...},
     incremente dans finishPuzzle() (ui.js) a chaque exercice reussi, tous
     modes confondus SAUF Chang Sprint (onPuzzleResult() y court-circuite
     finishPuzzle avant d'atteindre ce code, comme pour prog.solved). */
  if(!prog.themeSolved||typeof prog.themeSolved!=="object")prog.themeSolved={};
  /* Recap hebdo (item 3 de la liste "pour plus tard") : deux journaux
     timestampes de plus, meme logique de plafonnement que
     prog.ratingHistory (shift() des plus anciens au-dela de 500 entrees --
     largement plus que 7 jours d'usage normal, la fenetre glissante ne lit
     jamais que la queue recente). solveLog : un timestamp par exercice
     REUSSI (pas par tentative, contrairement a prog.ratingHistory qui logge
     aussi les echecs) -- c'est "solved" au sens ou le reste du site
     l'entend deja (prog.solved, badges "solved_N"). badgeDates : date de
     deblocage de chaque badge, cle=id du badge -- absent avant cette
     session, prog.badges ne contenait que les ids sans horodatage. */
  if(!Array.isArray(prog.solveLog))prog.solveLog=[];
  if(!prog.badgeDates||typeof prog.badgeDates!=="object")prog.badgeDates={};
  /* Records personnels au-dela du Sprint (item 3, "pour plus tard") :
     - fastestSolveMs : record absolu, jamais recalcule a la baisse -- meme
       philosophie que prog.best (streak) et les badges, un record acquis
       reste acquis. undefined tant qu'aucun exercice n'a ete resolu du
       premier coup (voir finishPuzzle) : distinct de 0, qui serait un
       temps reel (impossible mais on evite l'ambiguite).
     - dayCount/dayCountDate : compteur du jour EN COURS uniquement (remis a
       zero au changement de date, meme mecanique que prog.lastDay dans
       bumpStreak()) -- pas destine a etre lu directement, sert juste a
       calculer bestDay ci-dessous sans dependre de prog.solveLog (qui est
       plafonne a 500 entrees et perdrait un record ancien avec le temps).
     - bestDay : record absolu du nombre d'exercices resolus en une seule
       journee, derive de dayCount mais persistant independamment de lui. */
  if(typeof prog.fastestSolveMs!=="number")prog.fastestSolveMs=undefined;
  if(typeof prog.dayCount!=="number")prog.dayCount=0;
  if(!prog.dayCountDate)prog.dayCountDate="";
  if(typeof prog.bestDay!=="number")prog.bestDay=0;
  /* File de revision des erreurs (item 4, "pour plus tard") : jusqu'ici,
     la revision (reviewMistakes/loadAndRevealSolution) n'existait que pour
     le Sprint et seulement pendant la session en cours (lastRushHistory,
     variable JS non persistee). Ici : une file PERSISTANTE, alimentee
     depuis TOUS les modes (registerWrong(), ui.js), disponible n'importe
     quand apres -- pas de fenetre de 3 minutes. {id,theme,code,ts,box,due}
     par entree, dedupliquee par id (un exercice rate plusieurs fois de
     suite n'apparait qu'une fois), plafonnee a 200 comme les autres
     journaux. box/due : repetition espacee (item 5, ajoutee dans la meme
     session) -- voir SRS_DELAYS_DAYS plus bas pour le barème. Une entree
     n'est retiree qu'apres 5 reussites espacees (finishPuzzle, ui.js), pas
     des la premiere : contrairement a une simple liste "a corriger", elle
     doit reapparaitre plusieurs fois avant de se vider pour de bon. */
  if(!Array.isArray(prog.mistakeQueue))prog.mistakeQueue=[];
}
function todayKey(){
  const d=new Date();
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function bumpStreak(){
  ensureProgFields();
  const day=todayKey();
  if(prog.lastDay===day)return;
  const y=new Date();y.setDate(y.getDate()-1);
  const yk=y.getFullYear()+"-"+String(y.getMonth()+1).padStart(2,"0")+"-"+String(y.getDate()).padStart(2,"0");
  prog.days=prog.lastDay===yk?prog.days+1:1;
  prog.lastDay=day;
  if(typeof checkBadges==="function")checkBadges();
}
/* ==========================================================
   CALENDRIER DE COMPLETION (exercices du jour)
   ========================================================== */
/* Pas d'Intl.DateTimeFormat pour les noms de mois/jours : meme choix que
   fmtDate() plus haut (graphique de notation), un gabarit fige par langue
   plutot qu'une API dont la disponibilite des locales varie selon le
   navigateur. */
const MONTH_NAMES={
  en:["January","February","March","April","May","June","July","August","September","October","November","December"],
  fr:["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"],
  es:["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"],
  pt:["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],
  de:["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"],
  /* Nominatif : le mois s'affiche seul, en titre du calendrier. */
  ru:["январь","февраль","март","апрель","май","июнь","июль","август","сентябрь","октябрь","ноябрь","декабрь"],
  it:["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"],
  tr:["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"],
  pl:["styczeń","luty","marzec","kwiecień","maj","czerwiec","lipiec","sierpień","wrzesień","październik","listopad","grudzień"],
  id:["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"]
};
const WEEKDAY_SHORT={en:["Mo","Tu","We","Th","Fr","Sa","Su"],fr:["L","M","M","J","V","S","D"],
  es:["L","M","X","J","V","S","D"],pt:["S","T","Q","Q","S","S","D"],de:["Mo","Di","Mi","Do","Fr","Sa","So"],
  ru:["Пн","Вт","Ср","Чт","Пт","Сб","Вс"],it:["L","M","M","G","V","S","D"],
  tr:["Pt","Sa","Ça","Pe","Cu","Ct","Pz"],pl:["Pn","Wt","Śr","Cz","Pt","So","Nd"],id:["Sn","Sl","Rb","Km","Jm","Sb","Mg"]};
function calDateKey(y,m,d){return y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");}
/* Meme formule que dailyPuzzle() (ui.js), mais pour une date donnee plutot
   que "aujourd'hui" -- doit rester EXACTEMENT synchronisee avec elle (meme
   epoch, meme modulo) sinon le calendrier pointerait vers un autre
   exercice que celui reellement resolu ce jour-la. */
function dateToDailyId(key){
  const [y,m,d]=key.split("-").map(Number);
  const n=Math.floor(Date.UTC(y,m-1,d)/86400000);
  return idDuJour(n);
}
/* Duel du jour (item 6) : le lien pointe vers #puzzle=<id du jour>, deja
   compris par applyDeepLink() (ui.js) -- l'ami qui l'ouvre tombe
   directement sur l'exercice, quel que soit le jour ou il clique (l'id est
   calcule a partir de la date d'AUJOURD'HUI au moment du partage, pas
   recalcule cote destinataire ; s'il ouvre le lien un autre jour, il joue
   quand meme LE bon exercice, celui du jour ou son ami l'a envoye -- pas
   forcement celui de SON propre jour). {n} coups : longueur de puzzle.sol,
   propriete de l'exercice lui-meme, pas une performance personnelle a
   suivre -- rien de nouveau a stocker. */
function openDailyChallenge(){
  const panel=$("dailyChallengePanel"),link=$("dailyChallengeLink"),share=$("dailyChallengeShare");
  if(!panel||!link||!share||!puzzle)return;
  /* L'exercice du jour, ou l'exercice ordinaire qu'on vient de reussir (2026-11-18). */
  const duJour=!!puzzle.daily&&!puzzle.dailyCatchupKey;
  const url=baseUrl()+"#puzzle="+(duJour?dateToDailyId(todayKey()):puzzle.id);
  link.value=url;
  panel.classList.remove("hide");
  const autre=$("dailyResultPanel");if(autre)autre.classList.add("hide");
  shareButtons(share,url,duJour?t("I solved today's puzzle in {n} moves. Your turn:",{n:(puzzle.sol||[]).length}):t("I solved this puzzle on chang64. Your turn:"),true,$("dailyShareNote"));
}
/* Un exercice ordinaire reussi propose le meme bloc de partage que
   l'exercice du jour (2026-11-18, retour d'Alexandre), sans "Partager mon
   resultat", qui parle de l'exercice du jour. Ni en Sprint, ni pendant un
   defi : le premier ne s'arrete pas, le second a son propre partage. */
function exoPartageMaj(won){
  const bloc=$("dailyChallengeBlock"),res=$("btnShareDaily");
  if(!bloc||!res||!puzzle)return;
  const duJour=!!puzzle.daily&&!puzzle.dailyCatchupKey;
  res.classList.toggle("hide",!duJour);
  if(won&&!duJour&&!rush&&/^p\d+$/.test(String(puzzle.id))&&!(typeof duel!=="undefined"&&duel))bloc.classList.remove("hide");
}
abonner("exercice:fini","partage",e=>{exoPartageMaj(e.args[0]);});
if($("btnChallengeDaily"))$("btnChallengeDaily").onclick=openDailyChallenge;
/* Partage du resultat de l'exercice du jour (2026-11-01, demande
   d'Alexandre). Rien de la solution ne transparait, on peut le poster sans
   gacher l'exercice des autres. Le lien mene au meme exercice, comme celui
   du defi.
   Depuis le 2026-11-07 (les carres verts et jaunes facon Wordle ne
   plaisaient pas a Alexandre) : une note en etoiles (3 sans aide, 2 avec
   une erreur ou un indice, 1 au-dela), le detail en symboles (❌ erreurs,
   💡 indices) plutot qu'en phrase, pour n'avoir aucun accord a construire
   dans dix langues, et la difficulte du jour sur 7 points : facile le
   lundi, de plus en plus dur jusqu'au dimanche (voir tirage, exercice du
   jour). */
function texteResultatDuJour(){
  const date=new Date().toLocaleDateString(LANG_INTL,{weekday:"long",day:"numeric",month:"long"});
  /* Le premier essai du jour fait foi (prog.dailyRes, pose par finishPuzzle) :
     en revenant sur l'exercice, le partage montre ce resultat-la. */
  const r=prog.dailyRes&&prog.dailyRes.k===todayKey()?prog.dailyRes:{f:fautesExo,i:indicesExo};
  const aides=r.f+r.i,etoiles=aides===0?3:aides===1?2:1;
  const detail=aides===0?t("solved without help")
    :[r.f?"❌ "+r.f:"",r.i?"\u{1F4A1} "+r.i:""].filter(Boolean).join("  ");
  const jour=new Date().getDay()||7;   /* lundi 1 ... dimanche 7 */
  return "\u{1F418} "+t("chang64 | Puzzle of the day | {date}",{date:date})+"\n"+
    "⭐".repeat(etoiles)+"☆".repeat(3-etoiles)+"  "+detail+"\n"+
    t("Difficulty")+" "+"●".repeat(jour)+"○".repeat(7-jour)+"\n"+
    baseUrl()+"#puzzle="+dateToDailyId(todayKey());
}
/* Le resultat se partage par le bloc commun du site (2026-11-18, accord
   d'Alexandre) : le texte dans son champ, puis les memes boutons que pour le
   defi. La derniere ligne du texte est le lien ; "Copier" prend le tout. */
if($("btnShareDaily"))$("btnShareDaily").onclick=()=>{
  const panel=$("dailyResultPanel"),champ=$("dailyResultText"),share=$("dailyResultShare"),note=$("dailyShareNote");
  if(!panel||!champ||!share)return;
  const texte=texteResultatDuJour(),lignes=texte.split("\n"),url=lignes.pop();
  champ.value=texte;
  panel.classList.remove("hide");
  const autre=$("dailyChallengePanel");if(autre)autre.classList.add("hide");
  if(note)note.textContent="";
  shareButtons(share,url,lignes.join("\n"),true,note,texte);
};
/* ==========================================================
   MENU A 5 CARTES DE "RESOUDRE" (discussion UX, 2026-09-03)
   ========================================================== */
/* Routeur interne a l'onglet "puzzles", independant des couches de
   setMode() (voir ui.js/ui3.js) -- Puzzles/Puzzle du jour/Finales sont de
   nouveaux "ecrans" geres ici ; Sprint et Coordonnees restent geres par
   setMode("train") comme avant (ce mode partage deja le meme plateau et
   sait deja router les clics vers l'entrainement, pas de raison de le
   dupliquer), juste selectionnes via trainView (ui3.js) avant d'y entrer. */
let solveScreen="menu";
/* Vrai quand l'ecran Finales est a l'affichage. Declaree en fonction et non
   lue directement depuis ui.js : solveScreen est un "let" de ce fichier,
   charge APRES ui.js, alors qu'une declaration de fonction est hissee sur
   tout le script concatene et donc appelable de partout au moment utile.
   Meme precaution que pour "rush" (voir onSquare, ui.js). */
function enFinales(){
  return typeof mode!=="undefined"&&mode==="puzzles"&&solveScreen==="endgames";
}
/* Drapeau anti-course (bug trouve en corrigeant le rattrapage des jours
   manques, item 1) : showSolveScreen("puzzles"|"daily") declenche en
   interne nextPuzzle()/dailyPuzzle(), qui chargent chacun un exercice de
   facon ASYNCHRONE (niveau pas encore en cache -> loadLevel(cb)). Un
   appelant qui veut charger LUI-MEME un exercice precis (rattrapage d'un
   jour, revision d'une erreur, revisite d'un jour deja fait) doit d'abord
   passer par setMode()/showSolveScreen() pour amener le bon ecran a
   l'affichage -- mais si on laisse faire, ce chargement interne demarre sa
   propre chaine asynchrone en parallele de celle de l'appelant, et peut
   ecraser silencieusement le puzzle voulu si elle termine APRES la
   sienne (l'ordre des deux chaines n'est pas garanti, ca depend de ce qui
   est deja en cache). Ce drapeau, leve juste autour de l'appel a
   setMode()/showSolveScreen() puis aussitot redescendu (lecture/ecriture
   synchrones, aucun risque d'entrelacement), supprime purement et
   simplement le chargement interne concurrent -- l'appelant reste seul
   maitre du puzzle charge. Touche attemptDailyArchive() (ci-dessous),
   viewDailyArchive() et retryMistake() : les trois amenent un exercice
   precis vers l'ecran "puzzles"/"daily". */
let solveScreenSuppressAutoload=false;
/* "Exercice suivant" reste desactive tant que l'exercice en cours n'est pas
   termine (2026-09-06, demande d'Alexandre). Sans cela on peut enchainer les
   exercices sans jamais en resoudre un : la file perd son sens et la
   progression ne mesure plus rien.
   Le critere n'est PAS puzzleDone, et c'est le point important. Un mauvais
   coup n'est pas terminal : il incremente puzzleTries, affiche "Pas tout a
   fait" et rend la main pour un nouvel essai. Et rien ne clot un exercice en
   echec, meme solvePuzzle() se contente d'afficher la reponse en demandant
   de la jouer. Bloquer sur puzzleDone enfermerait donc pour de bon quelqu'un
   qui ne veut pas jouer le coup qu'on vient de lui montrer : le seul moyen
   de sortir serait de recharger la page.
   On bloque donc tant que rien n'a ete TENTE, et on libere des le premier
   essai, indice ou solution compris (ils posent puzzleTries a 1). On ne peut
   plus enchainer les exercices sans les regarder, ce qui etait la demande, et
   personne ne se retrouve coince, ce qui etait la contrainte.
   A appeler partout ou puzzle, puzzleDone ou puzzleTries changent. */
function majBoutonSuivant(){
  const nb=$("btnNext"); if(!nb)return;
  const enCours=!!puzzle&&!puzzleDone&&(typeof puzzleTries==="undefined"||puzzleTries===0);
  nb.disabled=enCours;
  if(enCours)nb.setAttribute("title",t("Try this puzzle first."));
  else nb.removeAttribute("title");
  /* Un bouton grise sans explication laisse la personne devant un mur, et
     l'infobulle n'existe pas au doigt. On dit donc sous l'echiquier ce qui
     debloque, en nommant l'indice : un second clic dessus donne la solution,
     c'est la sortie pour qui ne trouve pas. */
  const vl=$("nextLock");
  if(vl){
    vl.textContent=t("Play a move, or use Hint, to unlock the next puzzle.");
    vl.classList.toggle("hide",!enCours);
  }
}
function showSolveScreen(screen){
  solveScreen=screen;
  /* Sprint ouvert mais jamais lance (2026-12-08, Alexandre : « dans les
     exercices, on a perdu une tres bonne partie de l'interface », en venant
     du Sprint). beginRushFlow() pose rush-on des l'ecran « Chang Sprint »,
     avant « Commencer » ; seul rushEnd() le retirait. En repartant vers le
     menu ou Exercices sans avoir lance le sprint, rush-on restait : titre,
     enonce, boutons et colonne d'Exercices masques. Pas de sprint en cours :
     on retire la classe et on rend exPanel a Exercices. */
  if(typeof rush!=="undefined"&&!rush&&document.body.classList.contains("rush-on")){
    document.body.classList.remove("rush-on");
    if(typeof rushRestore==="function")rushRestore();
  }
  /* "egEcran" et non "eg" : "eg" est la partie de finale en cours (ui3.js),
     et un const local du meme nom la masquait dans toute cette fonction. */
  const menu=$("solveMenu"),ex=$("exPanel"),pzSide=$("solvePuzzlesSidebar"),
    daySide=$("solveDailySidebar"),egEcran=$("solveEndgamesScreen"),
    motifsEcran=$("solveMotifsScreen");
  /* Quitter l'ecran des exercices ferme l'aparte. Le motif ne doit jamais
     survivre en arriere-plan : c'est ce qui rendait l'ancien filtre par menu
     deroulant piegeux, il restait pose sans qu'on s'en souvienne. Le seul
     ecran qui le conserve est celui ou on resout, et startMotif() le repose
     juste apres cet appel. */
  if(screen!=="puzzles")stopMotif();
  /* Quitter l'ecran des exercices termine la session de revision. */
  if(screen!=="puzzles"&&typeof revisionEnCours!=="undefined"){revisionEnCours=false;revisionId=null;}
  if(menu)menu.classList.toggle("hide",screen!=="menu");
  if(motifsEcran)motifsEcran.classList.toggle("hide",screen!=="motifs");
  if(ex)ex.classList.toggle("hide",screen!=="puzzles"&&screen!=="daily");
  if(pzSide)pzSide.classList.toggle("hide",screen!=="puzzles");
  if(daySide)daySide.classList.toggle("hide",screen!=="daily");
  if(egEcran)egEcran.classList.toggle("hide",screen!=="endgames");
  /* "Exercice suivant" n'a de sens que sur l'ecran Puzzles (file classique) :
     il n'existe pas de "prochain" puzzle du jour, il n'y en a qu'un par
     jour. Le laisser visible sur l'ecran "daily" chargeait silencieusement
     un exercice de la file classique tout en gardant affichee la barre
     laterale du jour (serie + calendrier) -- rien a voir l'un avec
     l'autre. Indice et Recommencer restent utiles sur les deux ecrans,
     donc seul ce bouton est cache, pas toute la rangee. */
  { const nb=$("btnNext"); if(nb)nb.classList.toggle("hide",screen==="daily"); }
  majBoutonSuivant();
  /* setMode() (ui.js) force le plateau partage visible pour tout mode
     autre que Jouer/Entre amis, juste avant d'arriver ici -- le menu est
     le seul ecran de "puzzles" qui n'a rien a y montrer, donc on le
     masque apres coup plutot que de contredire setMode() avant. */
  const bw=document.querySelector(".board-wrap");
  if(bw)bw.classList.toggle("hide",screen==="menu"||screen==="motifs");
  if(typeof majLayoutSolo==="function")majLayoutSolo();
  if(screen==="menu"){renderSolveMenu();return;}
  if(screen==="motifs"){renderMotifsMenu();return;}
  if(screen==="puzzles"){if(!solveScreenSuppressAutoload)nextPuzzle();return;}
  if(screen==="daily"){if(!solveScreenSuppressAutoload)dailyPuzzle();return;}
  /* "endgames" : l'ecran ne touchait pas au plateau, qui restait donc sur
     la position de l'exercice tactique precedent -- on arrivait sur les
     finales devant un puzzle. Deux cas distincts :
     - une finale existe deja (commencee, ou terminee et pas encore rejouee)
       : on remet SA position, comme stopCoord() le fait en quittant les
       coordonnees ;
     - aucune : on en ouvre une. L'auto-demarrage qui avait pose probleme
       par le passe (voir la branche "train" dans ui3.js) se declenchait au
       simple survol de l'onglet ; ici on ne vient que d'un clic explicite
       sur la carte "Finales" ou d'un lien profond, ou ouvrir une position
       est precisement ce qui est demande. */
  if(screen==="endgames"){
    if(typeof eg!=="undefined"&&eg&&eg.g){
      game=eg.g;legalCache=game.moves();selected=-1;marks={};
      if(typeof render==="function")render();
      if(typeof renderEndgame==="function")renderEndgame();
    } else if(typeof startEndgame==="function"){
      startEndgame("kq","chip");
    }
    return;
  }
}
/* Sous-texte d'etat par carte : contexte de reprise sans bouton
   "Continuer" a part (aurait recree une hierarchie entre les 5 cartes,
   voir la discussion). Donnees deja stockees, juste affichees ici. */
function renderSolveMenu(){
  ensureProgFields();
  const set=(id,v)=>{const el=$(id);if(el)el.textContent=v;};
  set("subSolvePuzzles",t("Level {n} | puzzle rating {r}",{n:prog.level,r:prog.rating}));
  const doneToday=!!(prog.dailyLog&&prog.dailyLog[todayKey()]);
  { const e=$("subSolveDaily"); if(e)poserHtml(e,symbolesHtml(echapper(t(doneToday?"Done today ✓ | {n}-day streak":"Not done yet | {n}-day streak",{n:prog.days||0})))); }
  set("subSolveSprint",t("Best: {n}",{n:prog.rushBest||0}));
  set("subSolveCoord",t("Best: {n}",{n:prog.coordBest||0}));
  /* "Reussies" plutot que "tentees" (2026-09-03) : une finale tentee sans
     jamais tenir l'objectif de coups ne dit pas grand-chose sur la maitrise
     reelle. prog.endgames[id] est le meilleur nombre de coups obtenu ; on
     compare a scenario.budget (ENDGAMES, ui3.js) pour savoir si ce record
     tient effectivement l'objectif, pas seulement si la finale a ete
     essayee au moins une fois. */
  const egDone=typeof ENDGAMES!=="undefined"?ENDGAMES.filter(sc=>{
    const best=(prog.endgames||{})[sc.id];
    return typeof best==="number"&&best<=sc.budget;
  }).length:0;
  set("subSolveEndgames",t("{n}/5 mastered",{n:egDone}));
  /* Compte les motifs deja travailles, pas les exercices : "3/12 motifs" dit
     quelque chose, "1 847 exercices" ne dit rien sur soi. prog.themeSolved
     existe depuis les badges par theme, on le reutilise plutot que d'ajouter
     un compteur. */
  /* Seuls les motifs proposes comptent (SEUIL_MOTIF, ui.js) : "3/12" ne doit
     pas compter une tuile qui n'est pas affichee. */
  const proposes=MOTIFS_ENTRAINEMENT.filter(m=>motifPropose(m.theme));
  const motifsFaits=proposes.filter(m=>(prog.themeSolved||{})[m.theme]>0).length;
  set("subSolveMotifs",t("{n}/{total} patterns started",{n:motifsFaits,total:proposes.length}));
  /* Erreurs a revoir (2026-12-07) : une ligne, seulement quand des exercices
     rates sont echus (ni les positions de parties ni le Sprint, qui ont leur
     carte dans Analyser). */
  const sr=$("solveRevoir");
  if(sr){
    const n=erreursEchues().filter(m=>!m.pj&&!m.sp).length;
    sr.classList.toggle("hide",!n);
    if(n)$("solveRevoirLien").textContent=t("Mistakes to review: {n} →",{n});
  }
}
/* Grille des motifs. Les decomptes viennent de THEME_COUNTS, donc du fichier
   reellement produit par le build : une tuile ne peut pas annoncer plus
   d'exercices que la banque n'en contient, quelle que soit la fournee de
   minage. Un motif absent des donnees n'est pas affiche du tout plutot que
   d'etre affiche a zero -- une tuile qu'on ne peut pas ouvrir est pire
   qu'une tuile absente. */
function renderMotifsMenu(){
  const box=$("motifsGrid"); if(!box)return;
  if(!THEME_COUNTS){loadThemeCounts(renderMotifsMenu);return;}
  ensureProgFields();
  const faits=prog.themeSolved||{};
  const groupes=[["motifs",t("Tactical patterns")],["mats",t("Checkmates")]];
  let h="";
  for(const [cle,titre] of groupes){
    const lignes=MOTIFS_ENTRAINEMENT.filter(m=>m.groupe===cle&&motifPropose(m.theme));
    if(!lignes.length)continue;
    h+='<div class="motif-groupe"><div class="eyebrow">'+echappe(titre)+'</div><div class="motif-grille">';
    for(const m of lignes){
      const n=THEME_COUNTS[m.theme],f=faits[m.theme]||0;
      /* Picto du motif a gauche (2026-11-24) : le dessin de sa medaille. */
      const cle="motif_"+String(m.theme).toLowerCase().replace(/[^a-z]+/g,"_");
      const picto=typeof pictoHtml==="function"?pictoHtml(cle,"petit"):"";
      h+='<button type="button" class="motif-tuile'+(picto?" avec-picto":"")+'" data-motif="'+echappe(m.theme)+'"'
        +(motifEnCours===m.theme?' aria-current="true"':"")+'>'
        +picto+'<span class="motif-texte">'
        +"<b>"+echappe(t(m.theme))+"</b>"
        +'<span class="motif-compte">'+t("{n} puzzles",{n:n})
        +(f?' | <span class="motif-fait">'+t("{n} solved",{n:f})+"</span>":"")
        +"</span></span></button>";
    }
    h+="</div></div>";
  }
  poserHtml(box,h);
  for(const b of box.querySelectorAll("button[data-motif]"))
    b.onclick=()=>startMotif(b.getAttribute("data-motif"));
}
/* Entree dans l'aparte. On note le niveau qui heberge le motif pour savoir
   quels morceaux charger, mais on ne touche PAS a prog.level : c'est toute
   la difference avec l'ancien filtre. */
function startMotif(theme){
  loadThemeLevels(map=>{
    if(!map||!Object.prototype.hasOwnProperty.call(map,theme))return;
    /* showSolveScreen() remet motifEnCours a null en entrant sur un ecran
       (voir le stopMotif() qui l'ouvre) : on pose donc le motif APRES, pas
       avant, sinon il serait efface aussitot. */
    showSolveScreen("puzzles");
    motifEnCours=theme;
    /* La table publie desormais une LISTE de niveaux, du plus fourni au
       moins fourni. On tolere l'ancien format, un nombre seul : une table
       servie par un build plus ancien ne doit pas casser l'ecran. */
    const niv=map[theme];
    motifNiveaux=Array.isArray(niv)?niv.slice():[niv];
    motifNiveau=motifNiveaux[0];
    if(typeof nextPuzzle==="function")nextPuzzle();
  });
}
/* Sortie. Le motif ne survit pas a la session ni au changement d'ecran :
   il n'est pas enregistre dans prog, justement pour qu'on ne puisse pas se
   retrouver dedans sans l'avoir demande. */
function stopMotif(){ motifEnCours=null; }
/* Sortie explicite : on revient au choix des motifs, pas au menu general.
   Quelqu'un qui quitte un motif veut le plus souvent en prendre un autre. */
if($("btnMotifSortie"))$("btnMotifSortie").onclick=()=>showSolveScreen("motifs");
if($("cardSolveMotifs"))$("cardSolveMotifs").onclick=()=>showSolveScreen("motifs");
if($("cardSolvePuzzles"))$("cardSolvePuzzles").onclick=()=>showSolveScreen("puzzles");
if($("cardSolveDaily"))$("cardSolveDaily").onclick=()=>showSolveScreen("daily");
if($("cardSolveEndgames"))$("cardSolveEndgames").onclick=()=>showSolveScreen("endgames");
if($("cardSolveSprint"))$("cardSolveSprint").onclick=()=>{
  trainView="sprint";setMode("train");
  /* Precharge le pool en tache de fond des le clic sur la carte : le temps
     que l'utilisateur lise "Ready when you are" et clique sur "Start", il
     est generalement deja arrive -- evite que startRush() (ui2.js) n'ait
     a afficher "Chargement des exercices..." juste apres avoir dit qu'on
     etait pret, contradiction qui n'avait aucun sens a l'ecran. */
  if(!RUSH_POOL&&typeof loadRushPool==="function")loadRushPool();
  /* Va directement a l'ecran "Ready when you are" (beginRushFlow, plus
     bas) : cliquer la carte exprime deja l'intention de demarrer, pas la
     peine de repasser par le bouton "Start Chang Sprint" du panneau
     -- sauf si un sprint est deja en cours (repli sur ce meme panneau
     pour l'abandonner, pas de demarrage force par-dessus). */
  if(!(typeof rush!=="undefined"&&rush)&&typeof beginRushFlow==="function")beginRushFlow();
  goTop();
};
if($("cardSolveCoord"))$("cardSolveCoord").onclick=()=>{
  trainView="coord";setMode("train");
  /* Meme logique que la carte Chang Sprint (ui2.js) : va directement a
     l'ecran "Ready", saute le bouton intermediaire "Start 30 seconds" du
     panneau. Ne force rien si des coordonnees tournent deja (repli sur le
     panneau pour arreter). coordSide reste toujours present dans le DOM
     (juste cache par CSS, jamais retire), donc beginCoordFlow() peut le
     lire sans attendre quoi que ce soit. */
  if(!coord&&typeof beginCoordFlow==="function")beginCoordFlow();
  goTop();
};
/* Rouvre l'exercice du jour d'une date passee, solution deja jouee et
   affichee (mode consultation) -- reutilise loadAndRevealSolution(), deja
   ecrit pour la revision des erreurs de Sprint, meme mecanique. */
function viewDailyArchive(key){
  if(!JOUR){loadJour(()=>viewDailyArchive(key));return;}
  const id=dateToDailyId(key);
  if(!id)return;
  /* Depuis le decoupage en morceaux, LEVEL_CACHE[lvl] ne garantit plus que
     CET exercice est charge : loadPuzzleById va chercher le bon morceau. */
  if(!PUZZLE_CACHE[id]){loadPuzzleById(id,p=>{if(p)viewDailyArchive(key);});return;}
  const p=PUZZLE_CACHE[id];
  if(!p)return;
  /* Voir solveScreenSuppressAutoload plus haut : sans ce drapeau,
     showSolveScreen("daily") lancait sa propre chaine asynchrone
     (dailyPuzzle(), exercice d'AUJOURD'HUI) qui pouvait ecraser p apres
     coup, silencieusement -- bug de course trouve en corrigeant le
     rattrapage (item 1), touchait deja ce code existant. */
  solveScreenSuppressAutoload=true;
  if(typeof setMode==="function")setMode("puzzles",{screen:"daily"});
  solveScreenSuppressAutoload=false;
  loadAndRevealSolution(p);
  /* loadAndRevealSolution() pose puzzle.daily=false (ecrit pour le Sprint,
     qui n'a pas ce concept) : on le remet a true ici pour que l'etiquette
     "Puzzle of the day" reste correcte sur un exercice archive, et on
     rafraichit le texte deja pose par loadPuzzle() avec l'ancienne valeur. */
  puzzle.daily=true;
  puzzle.dailyCatchupKey=null; /* consultation d'un jour deja fait, pas un rattrapage */
  const et=$("exTheme"); if(et)et.textContent=t("Puzzle of the day | ")+t(puzzle.theme);
}
/* Rattrapage d'un jour PASSE et MANQUE (item 1) : contrairement a
   viewDailyArchive() ci-dessus (qui rejoue la solution DEJA connue), on
   charge l'exercice en vraie tentative -- meme mecanique que dailyPuzzle(),
   juste pour une date choisie plutot que celle du jour. puzzle.dailyCatchupKey
   indique a finishPuzzle() (ui.js) de cocher CE jour-la dans le calendrier
   (pas aujourd'hui), de ne pas faire avancer la serie, et de ne pas
   reveler "Defier un ami" (qui affirme resoudre le puzzle du jour ACTUEL). */
function attemptDailyArchive(key){
  if(!JOUR){loadJour(()=>attemptDailyArchive(key));return;}
  const id=dateToDailyId(key);
  if(!id)return;
  /* Depuis le decoupage en morceaux, LEVEL_CACHE[lvl] ne garantit plus que
     CET exercice est charge : loadPuzzleById va chercher le bon morceau. */
  if(!PUZZLE_CACHE[id]){loadPuzzleById(id,p=>{if(p)attemptDailyArchive(key);});return;}
  const p=PUZZLE_CACHE[id];
  if(!p)return;
  solveScreenSuppressAutoload=true;
  if(typeof setMode==="function")setMode("puzzles",{screen:"daily"});
  solveScreenSuppressAutoload=false;
  puzzle=p;
  puzzle.daily=true;
  puzzle.dailyCatchupKey=key;
  loadPuzzle();
}
/* opts.nav=true : fleches mois precedent/suivant (page a part). Sans nav :
   mois courant fixe, pas de bouton (widget compact de l'ecran de
   progression). monthOffset=0 est toujours le mois en cours ; on empeche
   d'avancer au-dela (les exercices futurs n'existent pas encore a jouer). */
/* Serie en cours : suite de jours coches consecutifs qui se termine
   aujourd'hui, ou hier tant que l'exercice du jour n'est pas fait. Sans ce
   report sur hier, la serie paraitrait rompue toute la journee jusqu'a ce
   qu'on resolve l'exercice, ce qui est exactement le contraire de ce qu'un
   compteur de serie doit dire.
   Seuls comptent les jours faits LE JOUR MEME (demande d'Alexandre le
   01/11) : un rattrapage coche sa case dans prog.dailyLog mais ne fait pas
   avancer la serie (pas de bumpStreak(), voir finishPuzzle dans ui.js).
   prog.dailyLog ne distingue pas les deux, prog.days et prog.lastDay si :
   la serie, ce sont les prog.days jours qui finissent a prog.lastDay. On
   garde quand meme la condition sur dailyLog, pour ne pas entourer une case
   vide (series anterieures au calendrier, journal abime). */
function serieEnCours(){
  const vus=new Set();
  if(!prog.dailyLog||!prog.lastDay||!(prog.days>0))return vus;
  const d=new Date();
  const cle=n=>calDateKey(n.getFullYear(),n.getMonth(),n.getDate());
  if(prog.lastDay!==cle(d))d.setDate(d.getDate()-1);
  /* Des jours manques que les gels vont couvrir (2026-12-01) : la serie n'est
     pas rompue, elle finit toujours a prog.lastDay. */
  if(prog.lastDay!==cle(d)&&typeof gelAttente==="function"&&gelAttente().prets.length)d.setTime(new Date(prog.lastDay+"T12:00:00").getTime());
  if(prog.lastDay!==cle(d))return vus;
  /* Un jour sauve par un gel (2026-12-01) ne compte pas dans prog.days mais
     ne coupe pas la serie : on le saute, sans l'entourer (il garde son bleu). */
  const geles=new Set(typeof gelJours==="function"?gelJours():[]);
  for(let i=0,garde=0;i<prog.days&&garde<800;garde++){
    const k=cle(d);
    if(prog.dailyLog[k]){vus.add(k);i++;}
    else if(!geles.has(k))break;
    d.setDate(d.getDate()-1);
  }
  return vus;
}
function renderCalendarGrid(containerId,monthOffset,opts){
  const el=$(containerId); if(!el)return;
  ensureProgFields();
  const now=new Date();
  const base=new Date(now.getFullYear(),now.getMonth()+monthOffset,1);
  const y=base.getFullYear(),m=base.getMonth();
  const daysInMonth=new Date(y,m+1,0).getDate();
  let startWeekday=new Date(y,m,1).getDay();
  startWeekday=(startWeekday+6)%7; /* dimanche=0 -> lundi=0 */
  const todayStr=calDateKey(now.getFullYear(),now.getMonth(),now.getDate());
  const wk=WEEKDAY_SHORT[LANG]||WEEKDAY_SHORT.en;
  const mo=MONTH_NAMES[LANG]||MONTH_NAMES.en;
  const nav=opts&&opts.nav;
  let html="";
  if(nav){
    /* "Mois precedent" borne au premier jour reellement enregistre dans
       prog.dailyLog (2026-09-03) : sans limite, on pouvait remonter
       indefiniment vers des mois forcement vides, puisque le calendrier
       n'existait pas avant. Pas de date de lancement fixe a coder en dur
       (site sans compte, chaque appareil a sa propre premiere utilisation) :
       on se base sur les propres donnees de la personne. Aucune donnee du
       tout -> rien d'utile a voir en arriere, le bouton est desactive des
       le mois courant. */
    const keys=Object.keys(prog.dailyLog||{});
    let prevDisabled=true;
    if(keys.length){
      keys.sort();
      const [ey,emRaw]=keys[0].split("-").map(Number);
      const em=emRaw-1;
      const prevBase=new Date(y,m-1,1);
      prevDisabled=prevBase.getFullYear()<ey||(prevBase.getFullYear()===ey&&prevBase.getMonth()<em);
    }
    html+='<div class="cal-head"><button type="button" class="cal-nav" data-dir="-1" aria-label="'+t("Previous month")+'"'+(prevDisabled?" disabled":"")+'>\u2039</button>'+
      '<span class="cal-title">'+mo[m]+" "+y+'</span>'+
      '<button type="button" class="cal-nav" data-dir="1" aria-label="'+t("Next month")+'"'+(monthOffset>=0?" disabled":"")+'>\u203a</button></div>';
  } else {
    html+='<div class="cal-head"><span class="cal-title">'+mo[m]+" "+y+"</span></div>";
  }
  html+='<div class="cal-grid">';
  for(const d of wk)html+='<div class="cal-dow">'+d+"</div>";
  for(let i=0;i<startWeekday;i++)html+='<div class="cal-day empty"></div>';
  const serie=serieEnCours();
  /* Gels (2026-12-01) : jour sauve par un gel (bleu plein, ne se rattrape
     pas, le gel n'est pas rendu), ou jour manque qu'un gel couvrira des que
     l'Exercice du jour d'aujourd'hui sera reussi (pointille bleu). */
  const geles=new Set(typeof gelJours==="function"?gelJours():[]);
  const prets=new Set(typeof gelAttente==="function"?gelAttente().prets:[]);
  const flocon=typeof gelFlocon==="function"?gelFlocon():"";
  for(let d=1;d<=daysInMonth;d++){
    const key=calDateKey(y,m,d);
    const done=!!prog.dailyLog[key];
    const isFuture=key>todayStr;
    const isToday=key===todayStr;
    const gele=!done&&!isFuture&&!isToday&&geles.has(key);
    const pret=!done&&!gele&&!isFuture&&!isToday&&prets.has(key);
    if(gele||pret){
      html+='<div class="cal-day '+(gele?"gele":"gel-pret")+'" role="img" aria-label="'+t(gele?"{d}, saved by a freeze":"{d}, a freeze will save it",{d:key})+'">'+flocon+d+"</div>";
      continue;
    }
    /* "Manque, mais rattrapable" (item 1) : jour PASSE (pas aujourd'hui,
       pas futur -- inutile de proposer un rattrapage pour un jour qui
       n'est pas encore termine) et jamais coche. Style distinct de "done"
       (voir CSS .cal-day.missed) -- contour pointille plutot que fond plein,
       pour ne pas laisser croire que le jour a ete resolu. */
    const missed=!done&&!isFuture&&!isToday;
    /* Aujourd'hui pas encore fait. Cette case n'etait rattachee a rien : ni
       "done" ni "missed", donc ni data-date, ni role, ni gestionnaire. Elle
       ressemblait aux autres et ne repondait pas, ce qui se lit comme un jour
       desactive. L'intention d'origine etait qu'on y accede par la carte
       "Puzzle du jour", mais rien dans le calendrier ne le disait. Elle mene
       donc maintenant a ce meme ecran. */
    const todo=isToday&&!done;
    const cls=["cal-day"];
    if(done)cls.push("done");
    if(missed)cls.push("missed");
    if(todo)cls.push("todo");
    if(isToday)cls.push("today");
    if(isFuture)cls.push("future");
    /* La serie est une deuxieme dimension, pas un sixieme etat : elle se
       superpose a "fait" (un jour de serie est forcement coche) au lieu de
       le remplacer, d'ou une classe a part et un anneau plutot qu'un fond. */
    if(serie.has(key))cls.push("streak");
    const clickable=(done||missed||todo)&&!isFuture;
    /* Sans libelle explicite, un lecteur d'ecran n'annoncait que la date : la
       distinction fond plein / pointille / anneau, elle, ne s'entend pas. */
    const label=done?t("{d}, solved",{d:key})
      :todo?t("{d}, today's puzzle, tap to solve it",{d:key})
      :t("{d}, not solved, tap to catch up",{d:key});
    html+='<div class="'+cls.join(" ")+'"'+(clickable?' data-date="'+key+'" role="button" tabindex="0" aria-label="'+label+'"':"")+">"+d+"</div>";
  }
  html+="</div>";
  poserHtml(el,html);
  el.querySelectorAll(".cal-day.done[data-date]").forEach(cell=>{
    cell.addEventListener("click",()=>viewDailyArchive(cell.getAttribute("data-date")));
    cell.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();viewDailyArchive(cell.getAttribute("data-date"));}});
  });
  el.querySelectorAll(".cal-day.missed[data-date]").forEach(cell=>{
    cell.addEventListener("click",()=>attemptDailyArchive(cell.getAttribute("data-date")));
    cell.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();attemptDailyArchive(cell.getAttribute("data-date"));}});
  });
  /* Pas attemptDailyArchive() ici : ce chemin-la pose dailyCatchupKey, qui
     sert a cocher un jour PASSE. Pour aujourd'hui on veut l'ecran normal, le
     meme que la carte "Puzzle du jour", donc setMode sans le drapeau de
     suppression -- c'est lui qui declenche dailyPuzzle(). */
  el.querySelectorAll(".cal-day.todo").forEach(cell=>{
    const ouvrir=()=>{if(typeof setMode==="function")setMode("puzzles",{screen:"daily"});};
    cell.addEventListener("click",ouvrir);
    cell.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();ouvrir();}});
  });
  if(nav){
    el.querySelectorAll(".cal-nav").forEach(btn=>{
      if(btn.disabled)return;
      btn.addEventListener("click",()=>{
        const next=monthOffset+parseInt(btn.dataset.dir,10);
        if(opts.onNav)opts.onNav(next);
        renderCalendarGrid(containerId,next,opts);
      });
    });
  }
}
function renderCalendarLegend(){
  const box=$("calLegend"); if(!box)return;
  /* Les pastilles portent les memes classes que les cases du calendrier :
     toute retouche de style s'applique aux deux d'un coup, la legende ne
     peut pas se mettre a decrire un affichage qui n'existe plus. */
  const items=[
    ["cal-day todo today",t("Today, still to do")],
    ["cal-day done today",t("Solved today")],
    /* "Solved" tout court servait deja de libelle a la bande de progression
       de l'accueil, ou il compte des exercices et se traduit au pluriel. Le
       meme mot anglais ne peut pas porter les deux sens : la pastille dit
       donc de quel jour elle parle, ce qui la distingue aussi de la pastille
       juste au-dessus ("Solved today"). */
    ["cal-day done",t("Solved, earlier day")],
    ["cal-day missed",t("Not solved")],
    ["cal-day gel-pret",t("A freeze will save it")],
    ["cal-day gele",t("Saved by a freeze")],
    ["cal-day done streak",t("Current streak")],
    ["cal-day future",t("Upcoming")]
  ];
  poserHtml(box,items.map(([c,l])=>'<span><i class="'+c+'" aria-hidden="true"></i>'+l+"</span>").join(""));
}
let calFullOffset=0;
function renderCalendarWidget(){
  const eb=$("tipCalendar"); if(eb)eb.textContent=t("Highlighted days are puzzles of the day you've solved. Tap one to see it again with the solution shown.");
  const fl=$("calFullLink"); if(fl)fl.textContent=t("See full calendar");
  renderCalendarGrid("calWidget",0,{nav:false});
}
function renderFullCalendar(){
  const ti=$("calendarTitle"); if(ti)ti.textContent=t("Daily puzzle calendar");
  const su=$("calendarSub"); if(su)su.textContent=t("Every day you've solved the puzzle of the day. Tap a highlighted day to see it again.");
  const bl=$("calBackLink"); if(bl)bl.textContent=t("Back to your progress");
  /* Conserve le mois affiche lors d'un changement de langue en cours de
     navigation (refreshCurrentMode rappelle cette fonction) : sans ca, on
     etait systematiquement ramene au mois courant. */
  renderCalendarGrid("calFull",calFullOffset,{nav:true,onNav:o=>{calFullOffset=o;}});
  renderCalendarLegend();
  /* Sous la legende, tant que des jours manques attendent l'Exercice du jour
     (2026-12-01) : ce que les gels vont faire, ou pourquoi ils ne serviront pas. */
  const gn=$("calGelNote");
  if(gn){
    const a=typeof gelAttente==="function"?gelAttente():{prets:[],manques:0,gels:0};
    let x="";
    if(a.prets.length)x=t(a.manques===1?"You missed 1 day. Solve today's puzzle and a freeze will save your streak.":"You missed {n} days. Solve today's puzzle and {n} freezes will save your streak.",{n:a.manques});
    else if(a.manques>a.gels&&a.gels>0)x=t(a.gels===1?"You missed {n} days and have only 1 freeze. Your streak will start over, your freeze is kept.":"You missed {n} days and have only {g} freezes. Your streak will start over, your freezes are kept.",{n:a.manques,g:a.gels});
    gn.textContent=x;gn.hidden=!x;
  }
}
/* Classement : un exercice rate compte des la premiere erreur, le premier
   indice ou la solution demandee (2026-11-16). Avant, il ne comptait qu'a la
   fin de l'exercice : passer a l'exercice suivant apres une erreur evitait
   la perte de points, et on pouvait "sauter" les exercices difficiles sans
   que le classement le voie. Une fois par exercice ; ni l'exercice du jour
   ni le Sprint ne comptent (meme regle qu'onPuzzleResult). */
function eloEchec(){
  if(rush||!puzzle||puzzle.daily||puzzle.eloNote||puzzleDone)return;
  puzzle.eloNote=true;
  updateRating(puzzle.level,false);
  saveProg();if(typeof renderExtraStats==="function")renderExtraStats();
}
function updateRating(puzzleLevel,won){

  ensureProgFields();
  const pr=LEVEL_RATING[(puzzleLevel||1)-1];
  const e=1/(1+Math.pow(10,(pr-prog.rating)/400));
  const oldRating=prog.rating;
  /* Delta reellement applique, pas le delta "brut" : pres du plancher a
     400, l'arrondi + le Math.max ecretent parfois le changement reel
     (ex: -11 de calcul brut mais seulement -4 realises si on etait deja a
     404). Recalculer newRating-oldRating APRES le clamp, plutot que de
     stocker le delta brut, garantit que le nombre affiche a l'ecran
     correspond exactement a ce qui vient de se passer. */
  const newRating=Math.round(Math.max(400,oldRating+28*((won?1:0)-e)));
  prog.rating=newRating;
  lastRatingDelta=newRating-oldRating;
  /* Historique de notation (integration ELO, point 2) : un point par
     resolution, plafonne pour ne jamais grossir sans limite -- 500 points
     couvrent des mois d'usage normal (quelques exercices par jour) sans
     jamais peser sur le stockage local. On garde les PLUS RECENTS (shift
     en tete) plutot que les plus anciens : la courbe recente est ce qui
     interesse, pas le tout debut de l'historique si la limite est atteinte.
     prog.ratingHistory deja initialise par ensureProgFields() ci-dessus. */
  prog.ratingHistory.push({t:Date.now(),r:newRating});
  if(prog.ratingHistory.length>500)prog.ratingHistory.shift();
  if(typeof checkBadges==="function")checkBadges();
  return lastRatingDelta;
}
/* Ma progression, accueil (27/11) : les libelles ne se coupent plus au
   milieu d'un mot. Si un mot ne tient pas dans sa case (« AUFGABENWERTUNG »
   a 360 px), on reduit la police de CE libelle, par demi-pixel, jusqu'a 11 px
   (7/12, planche 43 : plus de texte sous 11 points ; le mot se coupe ensuite).
   Recalcule quand la bande change de taille (elle est cachee au depart). */
/* Un mot compose (« teka-teki », « FIDE-Wertung ») ne se coupe pas sur son
   tiret : html deja echappe, chaque mot a tiret dans un span insecable (28/11). */
function sansCoupure(h){return h.replace(/(\S+-\S+)/g,'<span class="sans-coupure">$1</span>');}
function homeStripAjuster(){
  const strip=$("homeStrip");if(!strip||!strip.offsetWidth)return;
  strip.querySelectorAll(".stat span,.stat em").forEach(e=>{
    /* Un mot compose (« teka-teki ») ne se coupe pas non plus sur son tiret. */
    if(!e.children.length&&/\S-\S/.test(e.textContent))poserHtml(e,sansCoupure(echapper(e.textContent)));
    e.style.fontSize="";
    let f=parseFloat(getComputedStyle(e).fontSize)||10;
    /* Jamais sous 11 points (lot 11, 7/12, planche 43) : au-dela, le mot se coupe (trait d union discret, ou overflow-wrap). */
    while(e.scrollWidth>e.clientWidth+.5&&f>11){f-=.5;e.style.fontSize=f+"px";}
  });
}
if(typeof ResizeObserver==="function"){
  const ro=new ResizeObserver(()=>homeStripAjuster());
  const go=()=>{const s=$("homeStrip");if(s)ro.observe(s);};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();
}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>homeStripAjuster()).catch(()=>{});
function renderExtraStats(){
  ensureProgFields();
  const set=(id,v)=>{const el=$(id);if(el)el.textContent=v;};
  set("stRating",prog.rating);set("stDays",prog.days);
  set("hRating",prog.rating);set("hStreak",prog.days);
  /* L'Elo contre l'ordinateur (elo.js) : un tiret tant qu'aucune partie n'a compte. */
  { const e=typeof eloEtat==="function"?eloEtat():null; set("hElo",e?Math.round(e.r):"–"); }
  set("rushBestTrain",prog.rushBest);   /* meme record, affiche dans Defis */
  /* Records personnels : "–" tant qu'aucun record n'existe encore (distinct
     d'un vrai "0:00", qui laisserait croire a un exercice resolu en temps
     nul), fmtTime() deja ecrit pour les pendules de partie -- meme format
     mm:ss.d, pas de nouveau formateur a maintenir. */
  set("stFastest",typeof prog.fastestSolveMs==="number"?fmtTime(prog.fastestSolveMs):"–");
  set("stBestDay",prog.bestDay||0);
  if(typeof renderBadges==="function")renderBadges();
  if(typeof renderBadgeSummary==="function")renderBadgeSummary();
  if(typeof renderCalendarWidget==="function")renderCalendarWidget();
  if(typeof drawRatingGraph==="function")drawRatingGraph();
  if(typeof renderWeeklyRecap==="function")renderWeeklyRecap();
  if(typeof renderMistakeQueue==="function")renderMistakeQueue();
  /* Rien de resolu : la bande n'afficherait que des zeros, ce qu'un premier
     visiteur lit comme "le site est vide" plutot que comme sa propre
     progression encore vierge. On lui propose de commencer a la place. */
  /* 2026-11-22 : la bande porte aussi l'Elo ; une partie classee suffit a la montrer. */
  const vierge=!prog.solved&&!(typeof eloEtat==="function"&&eloEtat());
  const strip=$("homeStrip"), start=$("homeStart");
  if(strip)strip.classList.toggle("hide",vierge);
  if(start)start.classList.toggle("hide",!vierge);
  { const l=$("homeStatsBtn"); if(l&&l.parentNode)l.parentNode.classList.toggle("hide",vierge); }
}
/* Recap hebdo (item 3, "pour plus tard") : une ligne discrete sur l'ecran
   d'accueil, pas de popup -- coherent avec "No account. No ads. No distractions."
   deja affiche dans le code. Fenetre GLISSANTE de 7 jours (Date.now()-7j),
   pas la semaine calendaire (lundi-dimanche) : plus simple, et evite l'
   effet de bord d'un recap qui se vide brutalement chaque lundi matin.
   Masquee entierement si 0 exercice cette semaine plutot que d'afficher
   "0 exercices" -- meme logique que le refus du streak-freeze : rien qui
   ressemble a une relance culpabilisante. */
function renderWeeklyRecap(){
  ensureProgFields();
  const el=$("weeklyRecap"); if(!el)return;
  const since=Date.now()-7*86400000;
  const n=prog.solveLog.filter(ts=>ts>=since).length;
  const badgesThisWeek=Object.values(prog.badgeDates).filter(ts=>ts>=since).length;
  /* Corrige le 2026-09-03 : la condition d'affichage ne regardait QUE "n"
     (puzzles classiques cette semaine), donc une semaine passee entierement
     sur Chang Sprint/Coordonnees -- badges Sprint/Coordonnees ajoutes ce
     meme jour inclus -- laissait le recap entierement invisible, alors
     qu'il y avait bien quelque chose a montrer. Le declencheur est
     desormais "y a-t-il au moins une clause a dire", pas seulement des
     puzzles resolus. */
  if(!n&&!badgesThisWeek){el.classList.add("hide");el.textContent="";return;}
  const parts=[];
  if(n)parts.push(t(n===1?"{n} puzzle":"{n} puzzles",{n:n}));
  /* Delta de notation sur la fenetre : rating actuel moins le rating juste
     AVANT le premier point de la fenetre (le point precedent le premier
     "recent", pas le premier point recent lui-meme -- sinon on rate le
     changement du tout debut de la fenetre). Si toute l'historique est
     dans la fenetre (compte recent depuis moins de 7 jours), 800 (rating de
     depart, meme valeur que ensureProgFields()) sert de reference. Omis si
     delta nul : pas plus parlant qu'un "+0", juste du bruit. Reste
     conditionne a "n" : la notation ne bouge que par la resolution
     classique (Sprint et Coordonnees n'y touchent jamais), donc un delta
     sans aucun puzzle cette semaine n'a pas de sens a chercher. */
  if(n){
    const hist=prog.ratingHistory;
    const idx=hist.findIndex(h=>h.t>=since);
    if(idx!==-1){
      const baseline=idx>0?hist[idx-1].r:800;
      const delta=prog.rating-baseline;
      if(delta!==0)parts.push(t("{d} puzzle rating",{d:(delta>=0?"+":"\u2212")+Math.abs(delta)}));
    }
  }
  if(badgesThisWeek===1)parts.push(t("{n} new badge",{n:badgesThisWeek}));
  else if(badgesThisWeek>1)parts.push(t("{n} new badges",{n:badgesThisWeek}));
  el.textContent=t("This week:")+" "+parts.join(", ")+".";
  el.classList.remove("hide");
}
/* File de revision des erreurs, etendue a tous les modes (item 4, "pour
   plus tard") : reprend le meme langage visuel que le bilan de fin de
   sprint (.rushHistory/.loss, pastilles rouges scrollables), mais persiste
   au-dela d'une session et se vide au fur et a mesure des reussites
   (prog.mistakeQueue, alimentee dans registerWrong() et videe dans
   finishPuzzle(), toutes deux dans ui.js). Section entiere masquee si la
   file est vide : un "aucune erreur a revoir" en permanence pour un
   nouveau visiteur serait juste du bruit, meme logique que le recap hebdo
   masque au premier passage. */
/* Repetition espacee (item 5, "pour plus tard") : barème de type Leitner,
   valide avec l'utilisateur avant codage. 5 reussites pour maitriser un
   exercice, avec un ecart croissant entre chacune -- delays[box-1] est le
   delai APRES la reussite au palier "box" (palier 1->2 : 1 jour ; 2->3 :
   3 jours ; 3->4 : 7 jours ; 4->5 : 16 jours). La 5e reussite (palier 5)
   maitrise l'exercice et le retire directement : le 5e delai (35 jours)
   n'est donc jamais reellement applique comme une attente -- il marque le
   seuil au-dela duquel on a juge inutile de programmer un 6e passage,
   plutot qu'un vrai palier supplementaire. */
const SRS_DELAYS_DAYS=[1,3,7,16,35];
function renderMistakeQueue(){
  ensureProgFields();
  const sec=$("mistakeSection"),box=$("mistakeGrid");
  if(!sec||!box)return;
  /* Refait le 2026-12-01 (chantier 20, choix d'Alexandre par QCM, « A »
     partout) : une phrase qui dit a quoi sert l'ecran, trois pastilles
     rondes (a revoir aujourd'hui | reviendront plus tard | sus par coeur),
     le bouton qui les enchaine, le mot du coach sur le motif qui revient le
     plus, et les trois medailles err_* avec la prochaine a gagner. La rangee
     des motifs « x n » et la barre de maitrise (2026-11-24) sont retirees.
     Seules les entrees ECHUES (due<=maintenant) se refont ; (m.due||0) :
     une entree plus ancienne sans champ due est echue tout de suite.
     « Sus par coeur » : compteur bx.c.errSues (badges.js, bxErreurSue),
     pose a la 5e reussite espacee ; il part de 0 au 01/12, les exercices
     sus avant n'etant connus nulle part. */
  const now=Date.now(),tout=prog.mistakeQueue;
  const due=tout.filter(m=>(m.due||0)<=now),attente=tout.length-due.length;
  const sues=(prog.bx&&prog.bx.c&&typeof prog.bx.c.errSues==="number")?prog.bx.c.errSues:0;
  /* Section cachee tant qu'il n'y a rien a dire : un « aucune erreur » en
     permanence pour un nouveau visiteur serait du bruit. */
  if(!tout.length&&!sues){sec.classList.add("hide");poserHtml(box,"");return;}
  poserHtml(box,"");
  const el=(balise,classe,texte)=>{const e=document.createElement(balise);if(classe)e.className=classe;if(texte!==undefined)e.textContent=texte;return e;};
  box.appendChild(el("p","erreurs-phrase",t("The puzzles you got wrong come back here. Solve one five times, a few days apart, and you know it by heart.")));
  /* Trois pastilles rondes, le nombre dedans, ce qu'il compte dessous. */
  const ronds=el("div","erreurs-ronds");
  [["maintenant",due.length,"to review today"],["plus-tard",attente,"will come back later"],["sues",sues,"known by heart"]].forEach(([k,n,cle])=>{
    const p=el("div","erreurs-rond "+k);
    p.appendChild(el("span","erreurs-rond-n",String(n)));
    p.appendChild(el("span","erreurs-rond-nom",t(cle,{n:n})));
    ronds.appendChild(p);
  });
  box.appendChild(ronds);
  if(due.length){
    const b=el("button","btn primary",due.length===1?t("Review it"):t("Review all {n}",{n:due.length}));
    b.type="button";b.id="btnMistakes";
    b.onclick=lancerRevision;
    box.appendChild(b);
  }
  /* Mot du coach (choix d'Alexandre : des 3 erreurs dans la file, si un
     motif en compte au moins 2 et plus que chacun des autres ; rien en cas
     d'egalite). Il ne dit que ce qui est compte ici. La lecon du motif, s'il
     en a une, est posee dedans par lecons.js (data-motif). */
  const par={};
  tout.forEach(m=>{if(m.theme)par[m.theme]=(par[m.theme]||0)+1;});
  const rang=Object.keys(par).sort((a,b)=>par[b]-par[a]);
  const motif=rang[0];
  if(tout.length>=3&&motif&&par[motif]>=2&&(rang.length<2||par[motif]>par[rang[1]])){
    const c=el("div","erreurs-coach");
    c.dataset.motif=motif;
    /* L'elephant du logo, avec son oeil : copie du signe de l'en-tete SANS
       sa paupiere (l'animation du clin d'oeil), qui cacherait l'oeil ici. */
    const signe=document.querySelector("svg.brandmark");
    if(signe){const s=signe.cloneNode(true);s.querySelectorAll(".paupiere").forEach(x=>x.remove());s.setAttribute("class","erreurs-coach-signe");c.appendChild(s);}
    const tx=el("div","erreurs-coach-texte");
    tx.appendChild(el("b","",t("The coach's word")));
    tx.appendChild(el("p","",t("What comes back most often: {pattern}, {n} of your {total} mistakes.",{pattern:t(motif),n:par[motif],total:tout.length})));
    c.appendChild(tx);
    box.appendChild(c);
  }
  /* Les trois medailles, gagnees en couleur, les autres dans le metal
     « ombre » de la collection ; puis la prochaine a gagner. */
  if(typeof bxMedaille==="function"){
    /* Un titre dit ce que comptent les medailles, et la ligne du dessous ce
       qu'il reste a faire (9/12, retour d'Alexandre : « 0 sur 1 » sous trois
       medailles ne se comprenait pas ; version B). */
    box.appendChild(el("p","erreurs-medailles-titre",t("Medals for puzzles known by heart")));
    const PALIERS=[1,10,50],med=el("div","erreurs-medailles");
    med.setAttribute("aria-hidden","true");
    PALIERS.forEach(n=>{
      const id="err_"+n,gagne=Array.isArray(prog.badges)&&prog.badges.includes(id);
      const d=el("div","erreurs-medaille"+(gagne?" gagnee":""));
      poserHtml(d,bxMedaille(id,gagne));
      d.appendChild(el("span","",String(n)));
      med.appendChild(d);
    });
    box.appendChild(med);
    /* Les dessins des medailles arrivent a la demande (badges.js, bxCharger) :
       pas encore la, on redessine le bloc des qu'ils le sont. */
    if(typeof bxMedailles!=="undefined"&&!bxMedailles&&typeof bxCharger==="function")bxCharger().then(ok=>{if(ok)renderMistakeQueue();});
    const prochain=PALIERS.find(n=>sues<n);
    if(prochain){const reste=prochain-sues;box.appendChild(el("p","erreurs-prochaine",reste===1?t("1 more puzzle to know by heart for the next medal"):t("{n} more puzzles to know by heart for the next medal",{n:reste})));}
  }
  box.setAttribute("aria-label",t("Mistakes to review"));
  sec.classList.remove("hide");
}
/* Recharge l'exercice rate EN MODE TENTATIVE normal (pas loadAndRevealSolution,
   qui ne fait que rejouer et montrer la solution) -- "rejouer ce qu'on a
   rate", explicitement demande, pas juste le revoir. Une reussite ici
   passe par le chemin habituel (tryPuzzleMove -> finishPuzzle) et retire
   donc l'entree de la file normalement, sans code special. */
/* Session de revision (2026-10-26). Le bouton Suivant d'une erreur rejouee
   tirait un exercice au hasard : on revenait a la grille pour chaque erreur.
   Lancee depuis la carte "Erreurs a revoir", la session enchaine les erreurs
   echues une a une (une seule fois chacune, meme ratee de nouveau, sinon
   deux erreurs ratees en alternance ne finiraient jamais), puis ramene au
   menu. revisionId marque l'exercice rejoue : il ne compte pas dans la
   mesure de la difficulte (noterPremierEssai), on le connait deja. */
let revisionEnCours=false,revisionId=null;
const revisionVus=new Set();
function erreursEchues(){
  ensureProgFields();
  const now=Date.now();
  return prog.mistakeQueue.filter(m=>(m.due||0)<=now);
}
function lancerRevision(){
  revisionEnCours=true;revisionVus.clear();
  suiteRevision();
}
function suiteRevision(){
  const m=erreursEchues().find(x=>!revisionVus.has(x.id));
  if(!m){
    revisionEnCours=false;revisionId=null;revisionVus.clear();
    if(typeof anaErrFin==="function"&&anaErrFin())return;
    if(typeof setMode==="function")setMode("puzzles",{screen:"menu"});
    return;
  }
  revisionVus.add(m.id);
  retryMistake(m.id);
}
if($("solveRevoirLien"))$("solveRevoirLien").onclick=()=>{if(typeof anaErrOuvrir==="function")anaErrOuvrir("exercice");else lancerRevision();};
function retryMistake(id){
  revisionId=id;
  /* Meme drapeau anti-course qu'attemptDailyArchive()/viewDailyArchive()
     (voir solveScreenSuppressAutoload plus haut) : showSolveScreen("puzzles")
     lancait sa propre chaine asynchrone (nextPuzzle(), exercice au hasard)
     qui pouvait ecraser l'erreur qu'on voulait rejouer -- deuxieme endroit
     deja en production touche par le meme defaut latent (item 1). */
  solveScreenSuppressAutoload=true;
  if(typeof setMode==="function")setMode("puzzles",{screen:"puzzles"});
  solveScreenSuppressAutoload=false;
  loadPuzzleById(id,p=>{
    if(!p)return;
    puzzle=p;puzzle.daily=false;puzzle.dailyCatchupKey=null;
    loadPuzzle();
    if(typeof focusBoard==="function")focusBoard();
  });
}

/* --- Chang Sprint : le mode chronometre. Anciennement "Puzzle Rush",
   renomme pour ne pas reprendre le nom d'une fonctionnalite existante
   ailleurs. Les identifiants internes (rush, rushBest) sont conserves :
   les renommer casserait la progression deja enregistree chez les
   visiteurs, dont la cle rushBest. Un seul point d'entree desormais,
   btnGoRush dans Defis : l'ancien bouton btnRush (Exercices) laissait le
   panneau theme/Puzzle du jour/Restart actif pendant un sprint en cours,
   sans aucun garde-fou contre un clic qui aurait charge un exercice hors
   file et desynchronise le score. --- */
let rush=null;
let lastRushHistory=[];
let lastRushSummary=null;
function rushRender(){
  if(!rush)return;
  const left=Math.max(0,rush.endsAt-Date.now());
  /* Dixiemes de seconde dans les dix dernieres : sur trois minutes, les
     afficher tout du long distrairait de l'echiquier (1800 changements),
     mais a la fin ils signalent l'urgence, comme sur les coordonnees. */
  const el=$("rushTime");
  if(left<10000){
    el.textContent=(left/1000).toFixed(1);
    el.classList.add("urgent");
  } else {
    const m=Math.floor(left/60000),s=Math.floor((left%60000)/1000);
    el.textContent=m+":"+String(s).padStart(2,"0");
    el.classList.remove("urgent");
  }
  $("rushScore").textContent=rush.score;
  sprintBandeau(left);
  if(left<=0)rushEnd(t("Time is up."));
}
function startRush(){
  ensureProgFields();
  /* Le pool dedie n'est pas encore en cache : on le charge puis on se
     rappelle soi-meme, meme mecanique que nextPuzzle/dailyPuzzle (ui.js). */
  if(!RUSH_POOL){
    const s=$("exStatus"); if(s){s.className="status";s.textContent=t("Loading puzzles…");}
    /* Le pool peut arriver apres qu'on a quitte Defis : le sprint
       demarrerait alors, pendule comprise, sur un autre onglet. */
    loadRushPool(()=>{if(mode==="train")startRush();});
    return;
  }
  rush={score:0,strikes:0,endsAt:Date.now()+180000,queue:[],history:[]};
  /* La file etait ordonnee par niveau : le niveau 1 etant compose a 97% de
     mats en un coup, on en enchainait 90 avant de voir autre chose. Un defi
     de trois minutes n'a pas de progression a respecter, il doit varier.
     On alterne donc les themes et on melange les niveaux, en gardant une
     difficulte moyenne croissante pour que ca monte doucement. */
  /* Seuls les exercices resolus en un coup entrent dans le sprint : le
     statut affiche "Trouve LE coup gagnant" (singulier) et le rythme du
     mode repose sur un jugement instantane par position. Les mats en 2
     (188 sur 1000) demandent de jouer un coup, attendre la reponse du
     moteur, puis en trouver un second : un joueur s'y retrouvait a jouer
     plusieurs coups alors qu'on lui avait promis d'en chercher un seul.
     Filtre etendu de "type mat a plus d'un coup" a "solution a plus d'un
     coup" tout court : gen_puzzles_v2.js introduit des gains materiels a
     2-3 coups (deviation, suite forcee), invisibles pour ce garde-fou tant
     qu'il ne regardait que le type -- 113 exercices du nouveau lot
     seraient passes au travers sans ce changement.
     Puise desormais dans RUSH_POOL (echantillon dedie, voir loadRushPool
     dans ui.js) plutot que dans la banque complete -- deja filtre a la
     construction du site, mais le garde-fou reste ici par prudence, au cas
     ou le fichier serait un jour genere autrement. */
  const parTheme={};
  for(const p of RUSH_POOL){
    if(p.sol.length>1)continue;
    (parTheme[p.theme]=parTheme[p.theme]||[]).push(p);
  }
  for(const k in parTheme)parTheme[k].sort(()=>Math.random()-0.5);
  const themes=Object.keys(parTheme).sort(()=>Math.random()-0.5);
  const file=[];
  let reste=true;
  while(reste){
    reste=false;
    for(const th of themes){
      const lot=parTheme[th];
      if(lot.length){file.push(lot.shift());reste=true;}
    }
  }
  /* Duel de Sprint (duel_jeux.js, 2026-12-12) : la serie de l'autre joueur,
     dans son ordre ; et, pour toute partie, les exercices a proposer en duel. */
  if(typeof duelJeuSprint==="function")duelJeuSprint(rush,file);
  rush.queue=file;
  $("rushBar").classList.remove("hide");
  document.body.classList.add("rush-on");
  rushNext();
  /* 100 ms : sans cela, les dixiemes sauteraient de 3 en 3. */
  rush.timer=setInterval(rushRender,100);
  rushRender();
  /* Aussi ici : quand la file arrivait apres le clic sur Commencer, le bouton Abandonner ne s'affichait pas. */
  if(typeof desarmerRush==="function")desarmerRush();
}
function rushNext(){
  if(!rush)return;
  if(!rush.queue.length){rushEnd(t("You cleared every puzzle."));return;}
  puzzle=rush.queue.shift();puzzle.daily=false;
  loadPuzzle();
  $("exStatus").className="status";
  /* La regle est deja dite deux fois, dans la description du bloc et dans
     l'overlay de lancement : la repeter ici a chaque exercice n'apprend rien.
     Le statut sert donc a ce qu'il fait le reste du temps, indiquer quoi
     chercher. */
  sprintConsigne();
}
function rushEnd(why){
  if(!rush)return;
  clearInterval(rush.timer);
  const score=rush.score;
  /* Un duel ne change pas le record (duel_jeux.js, decision d'Alexandre). */
  const duelS=rush.duel||null,erreursS=rush.strikes,idsS=rush.ids||null;
  const best=!duelS&&score>prog.rushBest;
  if(best)prog.rushBest=score;
  /* Badge de score (2026-09-03) : verifie sur prog.rushBest, pas sur
     "score" directement -- meme si ce n'est pas un nouveau record, le
     score du jour peut suffire a depasser le seuil du badge la premiere
     fois qu'on l'atteint. */
  if(typeof checkBadges==="function")checkBadges();
  lastRushHistory=rush.history.slice();
  rush=null;
  $("rushBar").classList.add("hide");
  document.body.classList.remove("rush-on");
  /* Le bloc de l'exercice retourne dans l'onglet Exercices : sans cela il
     resterait coince dans Defis, et l'onglet Exercices serait vide. */
  if(typeof rushRestore==="function")rushRestore();
  if(typeof desarmerRush==="function")desarmerRush();
  saveProg();renderExtraStats();
  if(duelS&&typeof duelJeuFini==="function"){
    renderRushHistory(lastRushHistory);
    const st=$("exStatus");st.className="status";st.textContent=why;
    puzzleDone=true;majBoutonSuivant();
    duelJeuFini(duelS,{n:score,e:erreursS});
    return;
  }
  /* Bandeau de fin : le score, le record eventuel, et de quoi relancer ou
     clore sans chercher. Garde aussi de quoi le rouvrir depuis
     btnRushSummary, pour revenir au bilan complet (reussis+rates) apres
     avoir consulte une ou plusieurs erreurs. */
  const titre=best?t("New personal best"):t("Sprint over");
  const sousTitre=best?t("Score: {score}. Your best yet.",{score:score})
      :t("Score: {score}. Your best is {best}.",{score:score,best:prog.rushBest});
  lastRushSummary={titre,sousTitre,score,record:best,best:prog.rushBest};
  showFin(titre,sousTitre,t("Play again"),()=>{
    moveExPanelToRush();
    if(typeof setMode==="function")setMode("train");
    startRush();
  });
  /* Apres showFin() : showFin() remet ce drapeau a false a chaque appel
     (voir renderResult), donc il faut le reposer a true ICI, une fois
     qu'on sait vraiment qu'il s'agit d'une fin de Chang Sprint. */
  finWasRushSprint=true;
  renderRushHistory(lastRushHistory);
  sprintFin(lastRushSummary);
  /* « Defier un ami » : ces exercices, ce score (duel_jeux.js). */
  if(typeof duelJeuNoter==="function")duelJeuNoter("s",idsS&&idsS.length?{ids:idsS,n:score,e:erreursS}:null);
  const st=$("exStatus");st.className="status "+(best?"win":"");
  st.textContent=best?t("{why} Score: {score}, a new personal best.",{why:why,score:score}):t("{why} Score: {score} (best: {best}).",{why:why,score:score,best:prog.rushBest});
  puzzleDone=true;majBoutonSuivant();
}
/* Bilan de fin de sprint : une pastille par exercice tente, dans l'ordre,
   verte ou rouge. Cliquer dessus rejoue directement le coup gagnant et
   affiche l'explication (voir explainSentence dans ui.js) : l'objectif est
   de comprendre l'erreur, pas de retenter pour le score. */
function renderRushHistory(history){
  const box=$("rushHistory"); if(!box)return;
  const note=$("rushHistoryNote");
  poserHtml(box,"");
  if(!history||!history.length){
    box.classList.add("hide");
    if(note)note.classList.add("hide");
    return;
  }
  history.forEach((h,i)=>{
    const b=document.createElement("button");
    b.className=h.correct?"win":"loss";
    b.textContent=h.correct?"✓":"✗";   /* cache par la feuille de style : la pastille dessine sa coche ou sa croix */
    b.setAttribute("aria-label",t(h.correct?"Exercise {n}, solved":"Exercise {n}, missed",{n:i+1}));
    b.onclick=()=>reviewRushPuzzle(h.id);
    box.appendChild(b);
  });
  box.classList.remove("hide");
  if(note){note.textContent=t("Tap a dot to see that puzzle again.");note.classList.remove("hide");}
  updateRushHistoryScrollHint(box);
}
/* Curseur de la revue : les coups de la solution, leur SAN, et le nombre de
   demi-coups actuellement poses sur l'echiquier. */
let solMoves=[],solSan=[],solPly=0;
/* Pose la position apres n demi-coups de la solution. On avance et on recule
   sur le meme objet Game plutot que de le reconstruire : les objets de coup
   restent valides d'un pas a l'autre, et render() anime le coup courant
   exactement comme un coup joue, en partant de sa case d'origine.
   L'echiquier reste inerte pendant la revue (puzzleDone est vrai, et
   handlePuzzleClick sort aussitot), donc aucun clic ne peut desynchroniser
   le curseur de la pile d'annulation. */
function montreSolutionPly(n){
  n=Math.max(0,Math.min(n,solMoves.length));
  while(solPly<n){game.makeMove(solMoves[solPly]);solPly++;}
  while(solPly>n){game.undoMove();solPly--;}
  lastMove=solPly?solMoves[solPly-1]:null;
  legalCache=game.moves();
  selected=-1;marks={};
  render();
  majSolutionNav();
}
function majSolutionNav(){
  const nav=$("solutionNav");if(!nav)return;
  if(!solMoves.length){nav.classList.add("hide");return;}
  nav.classList.remove("hide");
  $("solPrev").disabled=solPly<=0;
  $("solNext").disabled=solPly>=solMoves.length;
  $("solPos").textContent=solPly===0
    ? t("Starting position")
    : t("Move {a} of {b}: {san}",{a:solPly,b:solMoves.length,san:solSan[solPly-1]});
}
if($("solPrev"))$("solPrev").onclick=()=>montreSolutionPly(solPly-1);
if($("solNext"))$("solNext").onclick=()=>montreSolutionPly(solPly+1);
/* Charge un exercice deja joue avec sa solution disponible sur l'echiquier
   et l'explication affichee, sans repasser par une tentative. */
function loadAndRevealSolution(p){
  /* Meme garde que loadPuzzle() : appelee depuis un rappel de chargement,
     la suite rejouerait la solution sur la partie de l'onglet Jouer. */
  if(!ecranExercice())return;
  puzzle=p;puzzle.daily=false;
  loadPuzzle();
  /* loadPuzzle() vient d'effacer cette classe (chargement normal) : on la
     repose ici pour masquer l'enonce perime ("Les Blancs jouent...", faux
     puisque le coup est deja joue) et les boutons Exercice suivant/Indice,
     qui n'ont aucun sens sur un exercice deja resolu et revele. */
  document.body.classList.add("reviewing-rush");
  /* Rejoue TOUTE la sequence stockee (puzzle.sol), pas seulement le premier
     coup : necessaire depuis la Deviation (gain a plusieurs coups,
     sol.length>1) -- s'arreter au premier coup y laissait le plateau a
     mi-chemin, sans jamais montrer la prise finale qui est pourtant le
     point de l'exercice. Rejoue directement depuis puzzle.sol (pas
     currentSolutions()/puzzleSolPly, qui suivent l'etat d'une partie EN
     COURS de resolution par le joueur -- ici on affiche une reponse toute
     faite, sans lien avec cet etat). */
  /* La sequence est PREPAREE, plus jouee d'emblee (2026-09-09). Jouer les
     coups au chargement rendait la revue inutilisable des qu'il y avait une
     prise : le rendu partait deja de la position finale, donc la piece prise
     avait disparu, et la seule animation visible glissait sur une case dont
     on ne saurait jamais ce qu'elle contenait. Sur #UCYR0 (Cxe2+) on voyait
     le cavalier arriver en e2 sans avoir jamais vu la tour qui s'y trouvait,
     et c'est pourtant elle le gain de l'exercice.
     Le plateau reste donc sur la position de depart et on avance demi-coup
     par demi-coup. Le texte du bandeau annonce toujours la solution
     complete : rien n'est cache, c'est l'ordre d'apparition qui change.
     Rejoue depuis puzzle.sol et non currentSolutions()/puzzleSolPly, qui
     suivent l'etat d'une resolution EN COURS par le joueur. */
  solMoves=[];solSan=[];
  for(const uci of puzzle.sol){
    const mv=game.moves().find(x=>game.uci(x)===uci);
    if(!mv)break;
    /* Le SAN depend de la position ou le coup est joue : on ne peut le
       relever qu'en avancant. On revient ensuite au depart. */
    solSan.push(game.san(mv));solMoves.push(mv);
    game.makeMove(mv);
  }
  for(let i=0;i<solMoves.length;i++)game.undoMove();
  solPly=0;
  puzzleDone=true;majBoutonSuivant();
  montreSolutionPly(0);
  const st=$("exStatus");st.className="status win";
  st.textContent=t("The winning move was {san}.",{san:solSan.join(" ")});
  const ex=$("exExplain");if(ex)ex.textContent=typeof explainSentence==="function"?explainSentence(puzzle):"";
  const pg=$("exPedagogy");if(pg)pg.textContent=typeof pedagogySentence==="function"?pedagogySentence(puzzle):"";
}
/* Les exercices rates d'un meme sprint, pour les enchainer sans revenir au
   bandeau a chaque fois. Cliquer une pastille reussie affiche l'exercice
   mais ne propose pas ce cycle : il n'y a rien a corriger dessus. */
let reviewMistakes=[];
let reviewIdx=-1;
function updateReviewNav(){
  const nav=$("reviewNav"); if(!nav)return;
  if(reviewIdx<0||!reviewMistakes.length){nav.classList.add("hide");return;}
  nav.classList.remove("hide");
  $("reviewPos").textContent=t("Mistake {a} of {b}",{a:reviewIdx+1,b:reviewMistakes.length});
  $("reviewPrev").disabled=reviewIdx<=0;
  $("reviewNext").disabled=reviewIdx>=reviewMistakes.length-1;
}
function reviewRushPuzzle(id){
  resultDismissed=true;
  $("resultBanner").className="result hide";
  /* rushEnd() a deja renvoye exPanel dans Exercices via rushRestore() : on
     le ramene ici, dans Defis, plutot que de changer d'onglet pour aller le
     chercher. L'utilisateur est deja sur Defis en consultant ce bilan, il
     n'a aucune raison d'en repartir pour revoir une erreur. */
  moveExPanelToRush();
  if(typeof setMode==="function")setMode("train");
  reviewMistakes=lastRushHistory.filter(h=>!h.correct).map(h=>h.id);
  const idx=reviewMistakes.indexOf(id);
  /* loadAndRevealSolution() appelle loadPuzzle(), qui remet reviewIdx a -1
     pour tout chargement normal : on ne fixe la vraie valeur qu'apres.
     Deja en cache dans l'immense majorite des cas (l'exercice vient d'etre
     joue), donc resolu sans latence visible ; loadPuzzleById ne refait une
     requete que si necessaire. */
  loadPuzzleById(id,p=>{if(p)loadAndRevealSolution(p);});
  reviewIdx=idx;
  updateReviewNav();
  if(typeof focusBoard==="function")focusBoard();
}
if($("reviewPrev"))$("reviewPrev").onclick=()=>{
  if(reviewIdx<=0)return;
  const idx=reviewIdx-1;
  loadPuzzleById(reviewMistakes[idx],p=>{if(p)loadAndRevealSolution(p);});
  reviewIdx=idx;
  updateReviewNav();
  if(typeof focusBoard==="function")focusBoard();
};
if($("reviewNext"))$("reviewNext").onclick=()=>{
  if(reviewIdx>=reviewMistakes.length-1)return;
  const idx=reviewIdx+1;
  loadPuzzleById(reviewMistakes[idx],p=>{if(p)loadAndRevealSolution(p);});
  reviewIdx=idx;
  updateReviewNav();
  if(typeof focusBoard==="function")focusBoard();
};
if($("btnRushSummary"))$("btnRushSummary").onclick=()=>{
  if(!lastRushSummary)return;
  /* focusBoard() n'est plus necessaire ici : showFin() l'appelle desormais
     elle-meme pour tous ses appelants (voir plus haut). */
  showFin(lastRushSummary.titre,lastRushSummary.sousTitre,t("Play again"),()=>{
    moveExPanelToRush();
    if(typeof setMode==="function")setMode("train");
    startRush();
  });
  finWasRushSprint=true;
  renderRushHistory(lastRushHistory);
  sprintFin(lastRushSummary);
  if(typeof duelJeuNoter==="function"&&typeof djDernier!=="undefined")duelJeuNoter("s",djDernier.s);
};
/* Meme action que "Play again" dans le bandeau de fin (voir rushEnd) :
   relance directement, sans repasser par le menu Resoudre ni l'ecran
   "Ready" -- l'intention est deja claire, on vient de fermer un sprint et
   de dire qu'on veut en relancer un. */
if($("btnRushAgain"))$("btnRushAgain").onclick=()=>{
  $("btnRushAgain").classList.add("hide");
  moveExPanelToRush();
  if(typeof setMode==="function")setMode("train");
  startRush();
};
function onPuzzleResult(won){
  /* Pendant un sprint, rien ne doit toucher a la progression : ce n'est pas
     un entrainement mais un defi de trois minutes. Annoncer "Tu passes au
     niveau 2" au milieu casse le rythme et n'a aucun sens ici. */
  if(rush){
    if(won){rush.score++;rush.history.push({id:puzzle.id,correct:true});rushRender();setTimeout(()=>{if(rush)rushNext();},650);}
    /* true interrompt finishPuzzle : sans cela, la progression continuait de
       s'incrementer et le message "Tu passes au niveau 2" s'affichait au
       milieu du sprint. */
    return true;
  }
  /* bumpStreak() ne s'appelle plus ici depuis le 2026-09-03 : la serie de
     jours est desormais strictement liee au Puzzle du jour (voir
     finishPuzzle(), ui.js), pas a n'importe quel exercice reussi.
     Symetriquement : la notation (ELO) ne doit bouger QUE par la
     resolution classique (l'echelle de niveaux de l'ecran "Puzzles"),
     jamais par le Puzzle du jour (puzzle.daily, y compris un rattrapage
     via attemptDailyArchive -- meme drapeau) ni par Sprint/Coordonnees
     (deja exclus plus haut). Chaque categorie du menu a sa propre mesure
     de progres (niveau/ELO, serie de jours, meilleur score, record de
     coups) ; avant cette correction, resoudre UNIQUEMENT le puzzle du
     jour, jour apres jour, faisait quand meme progresser le classement
     sans jamais toucher a l'echelle de niveaux -- incoherent avec
     l'affichage "Niveau {n}" juste a cote, qui ne bougeait pas lui. */
  /* Une seule note par exercice : si une erreur, un indice ou la solution
     l'a deja comptee comme perdue (eloEchec), la fin n'y touche plus. */
  if(!puzzle.daily&&!puzzle.eloNote){puzzle.eloNote=true;updateRating(puzzle.level,won&&puzzleTries===0);}
  noterPremierEssai(won&&puzzleTries===0);
  saveProg();renderExtraStats();
  return false;
}
/* Mesure de la difficulte reelle (2026-10-25, accord d'Alexandre). La
   difficulte d'un exercice etait estimee a la generation, sans jamais etre
   confrontee aux joueurs. Chaque exercice termine envoie desormais son
   numero et un seul renseignement : reussi du premier coup, ou non. Rien
   d'autre ne part (ni identifiant, ni progression, ni cookie), et le
   serveur (functions/api/resultat.js) n'en garde que deux compteurs par
   exercice. La page Confidentialite le dit.
   L'issue est tranchee des la premiere erreur, le premier indice ou la
   solution affichee : on envoie alors l'echec tout de suite, sans attendre
   la fin. Un joueur qui abandonne apres avoir rate compte ainsi comme un
   echec ; sans cela les exercices durs, plus souvent abandonnes, auraient
   paru plus faciles qu'ils ne sont. Un exercice ne part qu'une fois par
   chargement de page. Le Sprint est exclu : on y joue contre la montre,
   ce n'est pas la meme mesure. */
const PREMIERS_ESSAIS_NOTES=new Set();
function noterPremierEssai(reussi){
  if(rush||!puzzle||!/^p\d+$/.test(String(puzzle.id||""))||PREMIERS_ESSAIS_NOTES.has(puzzle.id))return;
  /* Une erreur rejouee est deja connue du joueur : ce n'est plus un premier
     essai, elle fausserait la mesure (2026-10-26). */
  if(typeof revisionId!=="undefined"&&puzzle.id===revisionId)return;
  PREMIERS_ESSAIS_NOTES.add(puzzle.id);
  /* Lot 5A (2026-11-29) : les resultats partent ensemble a la sortie de la
     page (resultats_lot.js). L'envoi immediat ne sert plus que si ce
     fichier manquait. */
  if(typeof resultatNoter==="function"){resultatNoter(puzzle.id,reussi);return;}
  const corps=JSON.stringify({id:puzzle.id,ok:reussi?1:0});
  try{
    if(navigator.sendBeacon&&navigator.sendBeacon("/api/resultat",new Blob([corps],{type:"application/json"})))return;
    if(typeof fetch==="function")fetch("/api/resultat",{method:"POST",body:corps,headers:{"Content-Type":"application/json"},keepalive:true}).catch(()=>{});
  }catch(e){}
}
function onPuzzleWrong(){
  ensureProgFields();
  if(rush){
    rush.strikes++;rush.history.push({id:puzzle.id,correct:false});rushRender();
    if(!rush)return;   /* la pendule vient de tomber a zero */
    sprintErreur();
    if(rush.strikes>=3){rushEnd(t("Three misses."));return;}
    setTimeout(()=>{if(rush)rushNext();},750);
  }
}

/* ==========================================================
   12. LEGAL
   ========================================================== */
const PUBLISHER={name:"AlexZ1212",email:"contact@chang64.com"};
const HOST={name:"Cloudflare, Inc.",address:"101 Townsend Street, San Francisco, CA 94107, United States",site:"cloudflare.com"};
const REGISTRAR={name:"OVH SAS",address:"2 rue Kellermann, 59100 Roubaix, France"};
/* Textes legaux (2026-10-25) : gabarits a variables, pour que chaque langue
   n'ait qu'a traduire le texte sans toucher a l'identite de l'editeur ni de
   l'hebergeur, qui restent definis ici une seule fois. Sources : cles "@legal"
   et "@privacy" de langues/<code>/app.js, legal_en.json pour l'anglais.
   Hors de la page depuis le 2026-12-02 (data/legaux-<langue>.json, adresse
   dans PAGE_LANGUE.legaux) : lus a l'ouverture de l'ecran, et d'avance au
   repos pour rester lisibles hors ligne (le service worker les garde). */
let legauxTextes=null,legauxAttente=null;
function legauxCharger(){
  if(legauxTextes)return Promise.resolve(legauxTextes);
  if(!legauxAttente)legauxAttente=fetch(PAGE_LANGUE.legaux).then(r=>{if(!r.ok)throw new Error("legaux");return r.json();})
    .then(x=>{if(!x||!x.legal||!x.privacy)throw new Error("legaux");legauxTextes=x;return x;})
    .finally(()=>{legauxAttente=null;});
  return legauxAttente;
}
/* D'avance, quand la page est au repos : une fois, jamais en economie de donnees. */
setTimeout(()=>{
  if(legauxTextes||!PAGE_LANGUE.legaux||(navigator.connection&&navigator.connection.saveData))return;
  (window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>{legauxCharger().catch(()=>{});});
},8000);
function renderLegal(){
  if(!legauxTextes){
    const dire=x=>{for(const id of ["legalBody","privacyBody"])poserHtml($(id),"<p>"+echapper(x)+"</p>");};
    dire(t("Loading…"));
    legauxCharger().then(()=>{
      renderLegal();
      /* Le texte du dessus vient d'arriver : on remet en vue le titre demande. */
      if(mode==="legal"&&document.activeElement===$("privacyTitle"))goToSection("privacyTitle");
    }).catch(()=>{
      dire(t("No connection. Check your network and try again."));
      window.addEventListener("online",()=>{if(mode==="legal")renderLegal();},{once:true});
    });
    return;
  }
  const v={name:PUBLISHER.name,email:PUBLISHER.email,host:HOST.name,hostAddress:HOST.address,hostSite:HOST.site,
    registrar:REGISTRAR.name,registrarAddress:REGISTRAR.address};
  poserHtml($("legalBody"),lierHtml(rendreGabarit(legauxTextes.legal,v)));
  poserHtml($("privacyBody"),lierHtml(rendreGabarit(legauxTextes.privacy,v)));
}

let isReviewGame=false;
function gameFinished(){
  if(mode!=="play")return false;
  if(typeof gameStarted!=="undefined"&&!gameStarted)return false;
  if(typeof resigned!=="undefined"&&resigned!==null)return true;
  if(isFlagged())return true;
  if(!legalCache.length)return true;
  return game.isDraw();
}
function applyEvalPref(){
  const unlocked=mode==="play"&&(isReviewGame||gameFinished());
  const el=$("evalwrap");
  if(el)el.classList.toggle("hide",!(unlocked||(mode==="play"&&!!analysis)));
  const ba=$("btnAnalyse");
  if(ba)ba.disabled=!unlocked&&!analysis;
  const bh=$("btnHint");
  if(bh&&mode==="play")bh.disabled=!unlocked;
  const note=$("reviewLock");
  if(note)note.textContent=unlocked||analysis
    ? t("Review your game move by move. The engine flags what went wrong.")+(prog.usedHint?"":" "+t("Tip: “Suggest a move” shows what the engine would play in the position you are looking at."))
    : t("Review, move suggestions and the evaluation bar unlock once the game is over. No engine help while you play.");
}

/* ==========================================================
   13. NAVIGATION EXTENSIONS
   ========================================================== */
/* Les ecrans hors du plateau (2026-11-28, registre des ecrans, aiguillage.js) :
   pages legales, preferences, Explorer, calendrier. Ils masquent le plateau
   entier ; body seul recoit data-mode ("corps"), sans quoi l'en-tete
   resterait compact hors partie, et #appLayout garde celui du dernier ecran
   du plateau. L'ancienne enveloppe arretait aussi le sprint au changement
   d'ecran et redessinait les statistiques apres l'ouverture d'un ecran du
   plateau : c'est dans ecranOuvrir et ecranPlateauFin (ui.js). */
ecranDeclarer("legal",{blocs:["pane-legal"],habille:"corps",ouvrir(){renderLegal();}});
ecranDeclarer("prefs",{blocs:["pane-prefs"],habille:"corps",ouvrir(){if(typeof renderPrefs==="function")renderPrefs();}});
ecranDeclarer("explore",{onglets:["tab-explore"],blocs:["pane-explore"],habille:"corps",ouvrir(){if(typeof renderExplore==="function")renderExplore();}});
ecranDeclarer("calendar",{blocs:["pane-calendar"],habille:"corps",ouvrir(){calFullOffset=0;if(typeof renderFullCalendar==="function")renderFullCalendar();}});
/* Chang Sprint se joue sur l'echiquier des exercices : on y bascule puis on
   lance le mode, plutot que de dupliquer la logique dans l'onglet Defis. */
/* Le sprint se joue desormais sans quitter Defis : on y deplace le bloc de
   l'exercice, l'echiquier etant deja partage entre les onglets. */
/* Pendant un sprint, le bouton devient un abandon, avec les memes codes que
   "Abandonner la partie" : couleur d'alerte et confirmation en deux temps,
   pour ne pas perdre trois minutes sur un clic malheureux. */
let rushArmTimer=null;
function desarmerRush(){
  const b=$("btnGoRush"); if(!b)return;
  const enCours=!!(typeof rush!=="undefined"&&rush);
  b.classList.remove("armed");
  b.textContent=enCours?t("Give up the Sprint"):t("Start Chang Sprint");
  b.classList.toggle("danger",enCours);
  b.classList.toggle("primary",!enCours);
  /* Item 5 : visible seulement pendant un sprint actif (ou son role
     redevient "abandonner"). Hors sprint, la carte du menu emmene deja
     directement vers l'ecran "Ready" (beginRushFlow) -- ce bouton en
     double, sous le panneau, n'a plus rien a faire tant que rien n'est
     lance. "Record personnel" (rushBestTrain, hors-sprint) n'est pas
     concerne, il reste toujours affiche. */
  b.classList.toggle("hide",!enCours);
  if(rushArmTimer){clearTimeout(rushArmTimer);rushArmTimer=null;}
  /* rushLauncher lui-meme (2026-09-04) : vide pendant l'ecran "Ready" (voir
     beginRushFlow, qui le masque), le cadre disparait avec son contenu
     plutot que de rester vide -- redevient legitime des qu'un sprint
     demarre pour de bon (b, juste au-dessus, devient "Abandonner") ou que
     rush-on est retire (retour a l'etat normal hors sprint, ou eyebrow et
     "Personal best" redeviennent visibles par eux-memes). */
  const rl=$("rushLauncher");
  if(rl)rl.classList.toggle("hide",document.body.classList.contains("rush-on")&&!enCours);
}
/* Extrait le 2026-09-03 : ce bloc etait uniquement dans le clic de
   btnGoRush (bouton "Start Chang Sprint" du panneau Defis). Avec le menu a
   5 cartes, cliquer sur la carte "Chang Sprint" passait D'ABORD par ce
   panneau et son propre bouton "Start", avant l'ecran "Ready when you
   are" -- redondant, la carte du menu exprime deja l'intention de
   demarrer un sprint. La carte appelle maintenant cette fonction
   directement, sautant le clic intermediaire ; btnGoRush.onclick continue
   de l'appeler aussi (il reste necessaire une fois un sprint en cours,
   pour abandonner -- voir plus bas, ce n'est pas un bouton mort). */
function beginRushFlow(){
  document.body.dataset.entrainement="sprint";
  if(typeof coord!=="undefined"&&coord&&typeof stopCoord==="function")stopCoord();
  /* Si Defis est visite avant Exercices, aucun exercice n'a jamais ete
     charge : exPanel affichait alors ses valeurs brutes du HTML ("Back-rank
     mate", "Loading…", code vide) sous l'ecran "Ready", au lieu d'un vrai
     exercice. Meme chose si un exercice VIENT d'etre resolu dans Resoudre
     juste avant de cliquer la carte Chang Sprint (puzzle non nul mais
     puzzleDone=true) : exStatus ("Bien joue ! (+n rating)") et la position
     deja jouee restaient visibles sous l'ecran "Ready", puisque seul
     exExplain/exTheme/exQuest sont masques par hors-sprint -- exStatus et
     le plateau ne le sont pas. Recharger un exercice frais (non resolu)
     dans les deux cas dissipe ce residu ; le VRAI premier exercice du
     sprint est de toute facon charge separement par rushNext() (ui2.js)
     au clic sur "Commencer", cet appel-ci ne sert qu'a l'aperçu affiche
     avant le lancement. */
  if((!puzzle||puzzleDone)&&typeof nextPuzzle==="function")nextPuzzle();
  moveExPanelToRush();
  /* exPanel n'a pour l'instant plus rien a montrer : tout son contenu est
     soit hors-sprint (masque des que rush-on est actif, pose juste plus
     bas), soit le statut/code de l'exercice-apercu ci-dessus, sans rapport
     avec le sprint qui va reellement commencer (2026-09-04). Une boite
     vide (cadre + padding, sans rien dedans) sous l'ecran "Ready" n'apporte
     rien : masquee ici, elle redevient legitime des que loadPuzzle()
     (ui.js) charge un vrai exercice -- le premier exercice reel du sprint
     y compris, via rushNext() au clic sur "Commencer". */
  /* 2026-12-08 : la carte n'est plus masquee. Depuis la refonte, une regle de
     template.html (« Avant un Sprint ») n'y montre que #sprintIntro (titre et
     explication du Sprint) tant que l'ecran « Chang Sprint » est a l'ecran.
     Masquee ici, elle ne revenait que si nextPuzzle() venait de charger un
     exercice : un sprint ouvert apres un exercice (encore ouvert, rate, duel,
     exercice du jour) perdait sa presentation. */
  const ep=$("exPanel"); if(ep)ep.classList.remove("hide");
  /* btnRushAgain (rushLauncher, template.html) : si on relance un sprint
     par un autre chemin que ce bouton lui-meme (la carte du menu, par
     exemple), il doit disparaitre comme si on l'avait clique -- jamais
     laisse affiche pendant qu'un sprint tourne a nouveau. */
  const bra=$("btnRushAgain");if(bra)bra.classList.add("hide");
  /* rushLauncher lui-meme : vide au meme instant, pour la meme raison --
     eyebrow/"Personal best" sont hors-sprint (masques par rush-on juste
     plus bas), et btnGoRush ne redevient visible qu'une fois le sprint
     REELLEMENT lance (desarmerRush(), plus bas dans ce fichier, qui leve
     ce masquage des que "rush" existe). Un cadre vide de plus, evite de la
     meme facon. */
  const rl=$("rushLauncher"); if(rl)rl.classList.add("hide");
  /* Sans ceci, la vue reduite du sprint ne s'activait qu'au clic sur
     "Start" dans l'ecran "Ready when you are" : en attendant, l'ecran
     "Ready" (qui ne recouvre que l'echiquier) laissait voir l'enonce
     complet, les boutons Exercice suivant/Indice et le niveau/statistiques
     d'Exercices juste en dessous. */
  document.body.classList.add("rush-on");
  /* goTop() ramenait le tout haut de la page, sans tenir compte de l'en-tete
     ancree ni de la position reelle de l'echiquier : selon d'ou partait le
     clic, l'ecran "Ready" pouvait rester hors champ. focusBoard() vise
     l'echiquier lui-meme et tient compte de scroll-padding-top. */
  if(typeof focusBoard==="function")focusBoard();
  /* Trois minutes chronometrees et une erreur suffit a tout arreter : on
     annonce la regle et on attend le feu vert, comme pour une partie.
     Titre "Chang Sprint" plutot que le "Ready when you are" generique
     (2026-09-03) : la carte du menu a deja dit "clic = je veux demarrer",
     inutile de re-demander confirmation d'un ton neutre -- autant nommer
     directement ce qui va commencer. */
  showReadyFor(t("Three minutes | three misses and it stops"),
    ()=>{
      if(typeof startRush==="function")startRush();
      if(typeof desarmerRush==="function")desarmerRush();   /* passe en abandon */
    },
    t("Start"),t("Chang Sprint"));
  sprintDepart();
}
if($("btnGoRush"))$("btnGoRush").onclick=()=>{
  /* sprint en cours : le bouton abandonne, apres confirmation */
  if(typeof rush!=="undefined"&&rush){
    const b=$("btnGoRush");
    if(!b.classList.contains("armed")){
      b.classList.add("armed");
      b.textContent=t("Confirm give up");
      rushArmTimer=setTimeout(desarmerRush,5000);
      return;
    }
    desarmerRush();
    rushEnd(t("Given up."));
    return;
  }
  /* Le bouton descend sous l'echiquier pendant le sprint : place au-dessus,
     il sortait de l'ecran des qu'on regardait le plateau, et on ne trouvait
     plus comment abandonner. */
  beginRushFlow();
};
/* Remise en place a la fin du sprint. */
/* Deplace exPanel dans #rushSlot (Defis) en s'assurant qu'il est visible.
   Ajoute le 2026-09-03 avec le menu a 5 cartes : exPanel porte desormais
   une classe "hide" par defaut (seul showSolveScreen() la retire, pour
   les ecrans Puzzles/Puzzle du jour) -- sans ce retrait explicite ici,
   arriver sur un Sprint depuis le menu (exPanel encore cache a ce moment)
   laissait l'enonce et le statut invisibles pendant tout le sprint. Les 4
   endroits qui deplacaient exPanel vers rushSlot utilisent desormais
   cette fonction plutot que de repeter la logique. */
function moveExPanelToRush(){
  const p=$("exPanel"),slot=$("rushSlot");
  if(p&&slot&&!slot.contains(p))slot.appendChild(p);
  if(p)p.classList.remove("hide");
}
function rushRestore(){
  const p=$("exPanel"), pane=$("pane-puzzles");
  if(!p||!pane||pane.contains(p))return;
  pane.insertBefore(p,pane.firstElementChild);
  /* De retour dans Exercices : exPanel ne doit rester visible que si
     l'ecran courant en a besoin (Puzzles ou Puzzle du jour), pas sur le
     menu -- sinon la carte d'exercice resterait affichee au-dessus du
     menu apres un sprint lance depuis Defis. */
  if(typeof solveScreen!=="undefined")
    p.classList.toggle("hide",solveScreen!=="puzzles"&&solveScreen!=="daily");
}
/* Le code de reprise n'etait genere qu'au clic sur "Copier" : dans un bloc
   replie, on ouvre pour le lire, pas pour le copier a l'aveugle. On le
   remplit donc a l'ouverture. */
(function(){
  const blocs=document.querySelectorAll("details.repliable");
  for(const b of blocs){
    if(!b.querySelector("#codeOut"))continue;
    b.addEventListener("toggle",()=>{
      if(b.open&&typeof showCode==="function"&&!$("codeOut").value)showCode();
    });
  }
})();
if($("tab-explore"))$("tab-explore").onclick=()=>{setMode("explore");goTop();};
if($("calFullLink"))$("calFullLink").onclick=(e)=>{e.preventDefault();setMode("calendar");goTop();};
/* "Retour a ta progression" (item 2) : le seul point d'entree vers le
   calendrier complet est "Voir le calendrier complet" (calFullLink),
   dans l'ecran "Puzzle du jour" (voir juste au-dessus) -- le retour doit y
   ramener, pas a l'accueil general dont ce lien n'est jamais parti. */
if($("calBackLink"))$("calBackLink").onclick=(e)=>{e.preventDefault();setMode("puzzles",{screen:"daily"});goTop();};
/* Les deux liens ouvrent le meme panneau : sans cible, "Confidentialite"
   amenait sur les mentions legales. On amene chacun a sa propre section. */
/* Les pages de contenu renvoient vers /#legal et /#privacy : ces panneaux
   sont ouverts par bouton, pas par URL, donc sans ce relais les liens du pied
   de page des pages claires ne meneraient nulle part. */
(function(){
  const versFragment=()=>{
    const f=(location.hash||"").replace("#","");
    if(f==="legal"){setMode("legal");goToSection("legalTitle");}
    else if(f==="privacy"){setMode("legal");goToSection("privacyTitle");}
    else if(f==="prefs"){setMode("prefs");}
    else if(f==="accessibilite"){setMode("prefs");goToSection("accessibilite");}
    else return;
    noterFragment();   /* voir ui.js : efface en quittant l'ecran */
  };
  window.addEventListener("hashchange",versFragment);
  setTimeout(versFragment,60);
})();
$("footLegal").onclick=()=>{setMode("legal");goToSection("legalTitle");};
$("footPrivacy").onclick=()=>{setMode("legal");goToSection("privacyTitle");};
$("footHome").onclick=()=>{setMode("home");goTop();};   /* meme mecanique que les onglets */

/* keep the UCI move list in step with the played game */
const basePlayUser=playUser,baseBotMove=botMove,baseUndoGame=undoGame;
playUser=function(m){recordUci(m);analysis=null;basePlayUser(m);};
botMove=function(){
  const before=game.history.length;
  baseBotMove();
  if(game.history.length>before){
    const h=game.history[game.history.length-1];
    recordUci(h.m);analysis=null;
    /* baseBotMove() a deja appele refreshGame() (donc mon crochet de
       sauvegarde de la partie en cours, voir plus bas) AVANT que gameUci
       soit mis a jour ici : sans ce second appel explicite, le coup du bot
       n'atteignait jamais la sauvegarde -- seuls les coups du joueur
       (recordUci avant basePlayUser, lui, l'ordre inverse) etaient captures.
       Meme logique de garde qu'a l'interieur de refreshGame() : un mat livre
       par le bot doit effacer la sauvegarde, pas la reecrire perimee. */
    if(gameStarted&&typeof gameOver==="function"&&!gameOver()){if(typeof savePlay==="function")savePlay();}
    else if(gameStarted&&typeof clearPlaySave==="function")clearPlaySave();
  }
};
undoGame=function(){
  const before=game.history.length;
  baseUndoGame();
  if(game.history.length<before){
    gameUci.splice(-2);analysis=null;
    if(gameStarted&&typeof gameOver==="function"&&!gameOver()){if(typeof savePlay==="function")savePlay();}
    else if(gameStarted&&typeof clearPlaySave==="function")clearPlaySave();
  }
};
$("btnHint").onclick=()=>hintGame();

ensureProgFields();
renderExtraStats();
applyEvalPref();

/* ==========================================================
   OVERLAY DE PREPARATION
   ==========================================================
   Sur une partie chronometree, la pendule partait en meme temps que la
   partie. Quelqu'un qui arrivait depuis l'accueil par "Jouer maintenant"
   decouvrait l'echiquier alors que son temps s'ecoulait deja, ce qui coute
   cher en bullet. L'overlay montre d'abord la cadence, la force et la
   couleur, et rien ne demarre avant qu'il le decide.

   Il n'apparait que sur les cadences chronometrees : sans pendule ou en
   correspondance, il n'y a rien a proteger et ce serait un clic de trop.
   ========================================================== */
/* Le francais ecrit 2,8 et non 2.8. Sans cela, le verdict d'analyse melange
   deux conventions dans la meme phrase. */
function fmtNum(x){
  const s=Number(x).toFixed(1);
  /* Virgule decimale dans toutes les langues du site sauf l'anglais. */
  return (typeof LANG!=="undefined"&&LANG!=="en")?s.replace(".",","):s;
}
/* Overlay generique : sert aux parties chronometrees, a Chang Sprint et aux
   coordonnees. Les trois partagent le meme besoin, rien ne doit demarrer
   avant que le joueur soit pret, donc autant reutiliser le meme motif plutot
   que d'en inventer un second.
   sousTitre : ce qui est annonce, action : ce que fait le bouton principal,
   libelle : son texte. Sans action, on retombe sur le comportement d'origine,
   celui des parties. */
let readyAction=null;
/* readySecondaryAction : meme principe que readyAction, mais pour le bouton
   "readySettings". Sert au choix de reprise d'une partie sauvegardee (voir
   showResumeChoice plus bas) : ce bouton propose alors "Nouvelle partie"
   plutot que son role habituel de reglages. */
let readySecondaryAction=null;
function showReadyFor(sousTitre,action,libelle,titre,secondaryLibelle,secondaryAction,sideChoice){
  const b=$("readyBanner"); if(!b)return;
  /* On enchaine sur une nouvelle epreuve : le bandeau de fin de la
     precedente n'a plus lieu d'etre, et deux panneaux superposes seraient
     illisibles. */
  const fin=$("resultBanner");
  if(fin&&!fin.classList.contains("hide")){fin.className="result hide";finAction=null;}
  readyAction=action||null;
  if(typeof sprintDepartCache==="function")sprintDepartCache();
  readySecondaryAction=secondaryAction||null;
  /* La bulle "sauvegarde automatique" n'a de sens que pour le choix de
     reprise (showResumeChoice, qui la reactive juste apres cet appel) :
     partout ailleurs (Chang Sprint, coordonnees...), elle doit rester
     masquee par defaut. */
  const tb=$("tipResumeBtn");
  if(tb){tb.classList.add("hide");tb.setAttribute("aria-expanded","false");}
  const tp=$("tipResume"); if(tp)tp.classList.add("hide");
  $("readyTitle").textContent=titre||t("Ready when you are");
  $("readySub").textContent=sousTitre;
  $("readyStart").textContent=libelle||t("Start");
  /* "Changer les reglages" n'a pas de sens ici : les epreuves n'en ont pas.
     Exception : un secondaryAction explicite (choix de reprise), qui
     reutilise ce bouton pour une action alternative dediee. */
  const st=$("readySettings");
  if(st){
    if(secondaryAction){st.classList.remove("hide");st.textContent=secondaryLibelle||t("Change settings");}
    else st.classList.toggle("hide",!!action);
  }
  /* Choix de couleur (Coordonnees uniquement) : reprend l'etat deja choisi
     dans coordSide (panneau Defis) plutot que de repartir a "Blancs" a
     chaque overlay -- change de camp puis relancer par la carte du menu
     ne devait pas oublier le choix precedent. Les deux controles restent
     synchronises (voir le gestionnaire de clic plus bas) : startCoord()
     (ui3.js) continue de lire coordSide sans modification. */
  const rs=$("readySide");
  if(rs){
    rs.classList.toggle("hide",!sideChoice);
    if(sideChoice){
      const cs=$("coordSide");
      const black=cs&&cs.children[1].getAttribute("aria-pressed")==="true";
      for(const x of rs.children)x.setAttribute("aria-pressed",String((x.dataset.v==="b")===!!black));
      /* L'echiquier montre deja la vue choisie, avant « Commencer » (27/11). */
      if(typeof render==="function"){flipped=!!black;render();}
    }
  }
  b.classList.remove("hide");
  /* preventScroll : sans lui, focus() recadre lui-meme la vue sur le
     bouton, en concurrence avec le defilement deja pose par focusBoard()
     juste avant (voir btnGoRush). Le second finit par gagner au hasard,
     laissant parfois l'echiquier hors champ malgre focusBoard(). */
  try{$("readyStart").focus({preventScroll:true});}catch(e){try{$("readyStart").focus();}catch(e2){}}
}
function showReady(tcTxt){
  if(typeof sprintDepartCache==="function")sprintDepartCache();
  readyAction=null;
  readySecondaryAction=null;
  const tb=$("tipResumeBtn");
  if(tb){tb.classList.add("hide");tb.setAttribute("aria-expanded","false");}
  const tp=$("tipResume"); if(tp)tp.classList.add("hide");
  const st=$("readySettings"); if(st)st.classList.remove("hide");
  const b=$("readyBanner"); if(!b)return;
  /* Le libelle de force est lu directement sur le selecteur : il est deja
     traduit par applyI18n, inutile de maintenir une seconde liste qui
     divergerait. */
  const force=forceNom();
  $("readyTitle").textContent=t("Ready when you are");
  $("readySub").textContent=
    tcTxt+(force?" | "+force+(botLevel===NIVEAU_MESURE?" ≈ "+eloPartie()+" Elo":""):"")+" | "+
    /* Reglage « Entrainement » allume : la fenetre le rappelle avant chaque partie. */
    (typeof partieEntrainement==="function"&&partieEntrainement()?t("Training")+" | ":"")+
    (myColor===W?t("You play White."):t("You play Black."));
  $("readyStart").textContent=t("Start the game");
  $("readySettings").textContent=t("Change settings");
  /* 2026-11-18 : le choix de vue des Coordonnees restait affiche ici quand on
     lancait une partie juste apres ; la partie a deja sa couleur. */
  { const rs=$("readySide"); if(rs)rs.classList.add("hide"); }
  b.classList.remove("hide");
  /* Cite desormais le vrai libelle du bouton juste au-dessus (texte) :
     "Commencer" seul ne correspondait a aucun bouton reel de cet ecran,
     qui affiche "Commencer la partie" (readyStart.textContent, ligne
     precedente) -- ce statut n'est utilise que pour Jouer (voir grep, un
     seul site d'appel), donc pas de risque de desynchronisation avec un
     autre libelle de bouton partage ailleurs (Sprint dit juste "Start"). */
  const s=$("status"); if(s)s.textContent=t("Press \u201cStart the game\u201d when you are ready.");
  try{$("readyStart").focus({preventScroll:true});}catch(e){try{$("readyStart").focus();}catch(e2){}}
}
function hideReady(){
  const b=$("readyBanner"); if(b)b.classList.add("hide");
}
function startReadyGame(){
  hideReady();
  awaitingStart=false;
  SON.debut();
  /* La pendule a ete armee au moment du newGame : sans cette remise a
     l'heure, tout le temps passe sur l'overlay serait decompte d'un coup. */
  if(clock&&clock.enabled)clock.last=Date.now();
  const s=$("status");
  if(s)s.textContent=myColor===B?t("The computer is thinking…"):(readyStatus||t("Your move."));
  if(myColor===B)lancerOrdi();
  /* refreshGame est ce qui verrouille les reglages pendant une partie. Sans
     cet appel, une partie lancee depuis l'overlay laissait couleur, force et
     cadence modifiables, alors qu'une partie relancee apres un abandon les
     verrouillait correctement : newGame, lui, passe par refreshGame. */
  refreshGame();
  if(typeof focusBoard==="function")focusBoard();
}
if($("readyStart"))$("readyStart").onclick=()=>{
  if(readyAction){const f=readyAction;readyAction=null;readySecondaryAction=null;hideReady();f();return;}
  startReadyGame();
};
if($("readySettings"))$("readySettings").onclick=()=>{
  if(readySecondaryAction){const f=readySecondaryAction;readyAction=null;readySecondaryAction=null;hideReady();f();return;}
  /* La partie n'a pas commence : on l'annule pour de bon, sinon le
     verrouillage en cours de partie garde les reglages desactives et le
     bouton menait a des reglages intouchables. */
  hideReady();
  awaitingStart=false;
  gameStarted=false;
  if(typeof setupGame==="function")setupGame();
  refreshGame();
  const p=$("gameSettings")||$("segLevel");
  if(p){try{p.scrollIntoView({behavior:"smooth",block:"center"});}catch(e){p.scrollIntoView();}}
  const s=$("status");
  if(s)s.textContent=t("Pick a colour, pick a strength, and off you go.");
};

/* ==========================================================
   20. SAUVEGARDE DE LA PARTIE EN COURS (mode Jouer, contre le bot)
   ==========================================================
   Contrairement a "Entre amis" (deja persistant via chang64:friend) et a
   l'historique des parties terminees (chang64:games), une partie "Jouer"
   en cours ne survivait jusqu'ici a aucun rechargement : fermer l'onglet
   ou recharger la perdait purement et simplement.

   Choix retenus (discussion du 24/08/2026) :
   - la pendule continue de s'ecouler pendant l'absence, comme une horloge
     reelle : on sauvegarde clock.last tel quel (l'horodatage n'est PAS
     remis a l'heure au moment de la sauvegarde), et clockDrain() -- deja
     appele par la boucle setInterval existante -- decompte naturellement
     tout le temps ecoule des le retour, drapeau compris si le depassement
     est deja consomme.
   - au retour sur l'onglet Jouer, pas de reprise automatique et
     silencieuse : un choix explicite est propose ("Reprendre" / "Nouvelle
     partie"), pour ne pas surprendre quelqu'un qui voulait repartir a
     zero et avait oublie sa partie en cours.
   - perimetre : uniquement le mode Jouer contre le bot. */
let pendingPlaySave=null;
async function savePlay(){
  try{
    await window.storage.set("chang64:play",JSON.stringify({
      v:1,
      uci:gameUci,
      startFen:gameStartFen,
      myColor:myColor===B?1:0,
      botLevel:botLevel,
      elo:eloPartieFixe,
      flipped:!!flipped,
      tcCat:tcCat,tcIdx:tcIdx,
      clock:clock
    }));
  }catch(e){}
}
async function clearPlaySave(){
  pendingPlaySave=null;
  try{await window.storage.delete("chang64:play");}catch(e){}
}
async function loadPlaySave(){
  try{
    const r=await window.storage.get("chang64:play");
    if(r&&r.value){
      const d=JSON.parse(r.value);
      if(d&&d.v===1&&Array.isArray(d.uci)&&d.uci.length)pendingPlaySave=d;
    }
  }catch(e){}
}
/* Rejoue la liste de coups UCI sauvegardee sur une position vierge : meme
   principe defensif que loadPgn(), on s'arrete au premier coup qui ne
   validerait plus (donnees corrompues, ou regle du moteur qui aurait
   change entre-temps) plutot que de planter. */
function resumeSavedPlay(){
  const d=pendingPlaySave; pendingPlaySave=null;
  if(!d){setupGame();return;}
  const startFen=typeof d.startFen==="string"?d.startFen:null;
  const g=startFen?new Game(startFen):new Game(),san=[];
  for(const u of d.uci){
    const mv=g.moves().find(x=>g.uci(x)===u);
    if(!mv)break;
    san.push(g.san(mv));g.makeMove(mv);
  }
  if(!san.length){clearPlaySave();setupGame();return;}
  /* clearAnalysis() remet gameUci a [] (elle sert normalement a repartir
     d'une partie vierge) : elle doit donc s'executer AVANT de restaurer
     gameUci ci-dessous, jamais apres. */
  if(typeof clearAnalysis==="function")clearAnalysis();
  game=g;sanList=san;gameUci=d.uci.slice(0,san.length);
  gameStartFen=startFen;
  myColor=d.myColor===1?B:W;
  if(TC_CATS.some(c=>c.id===d.tcCat)){tcCat=d.tcCat;tcIdx=d.tcIdx||0;}
  if(typeof d.botLevel==="number")botLevel=d.botLevel;
  if(typeof syncForce==="function")syncForce();
  eloPartieFixe=typeof d.elo==="number"?d.elo:null;
  flipped=!!d.flipped;
  gameStarted=true;
  if(typeof isReviewGame!=="undefined")isReviewGame=false;
  resultInfo=null;resultDismissed=false;resigned=null;disarmResign();
  reviewGame=null;reviewLast=null;selected=-1;marks={};busy=false;
  lastMove=g.history.length?g.history[g.history.length-1].m:null;
  /* La pendule reprend telle quelle : "last" reste l'ancien horodatage,
     donc le prochain passage de clockDrain() (boucle setInterval deja en
     place, toutes les 100ms) decompte tout seul le temps ecoule pendant
     l'absence, drapeau compris s'il est deja depasse -- cette meme boucle
     gere alors la fin de partie normalement, sans rien de plus a faire ici. */
  clock=d.clock||{enabled:false,w:0,b:0,inc:0,active:null,last:0,flagged:null};
  clockHist=[{w:clock.w,b:clock.b}];
  awaitingStart=false;
  mainGame=null;
  /* refreshGame() recalcule legalCache pour CETTE position avant toute
     verification de fin de partie : l'appeler avant, comme gameOver() le
     ferait sur l'ancien legalCache (celui d'avant la reprise, potentiellement
     vide), donnerait un faux mat/pat. On fixe donc un statut neutre ici, et
     c'est refreshGame() -- puis, le cas echeant, la boucle de pendule
     100ms -- qui etablit l'etat reel. */
  const s=$("status");
  if(s){s.className="status";s.textContent=game.turn===myColor?t("Your move."):t("The computer is thinking…");}
  refreshGame();
  if(typeof focusBoard==="function")focusBoard();
  if(!gameFinished_safe()&&game.turn!==myColor)lancerOrdi();
}
function gameFinished_safe(){
  try{return (typeof gameOver==="function")&&gameOver();}catch(e){return false;}
}
function discardSavedPlayAndSetup(){
  clearPlaySave();
  hideReady();
  awaitingStart=false;
  gameStarted=false;
  if(typeof setupGame==="function")setupGame();
  refreshGame();
}
/* Choix explicite affiche a l'arrivee sur l'onglet Jouer quand une partie
   non terminee a ete retrouvee (voir setMode). Reutilise le bandeau
   "readyBanner" comme les autres epreuves chronometrees, avec un titre
   dedie et le bouton secondaire repurpose en "Nouvelle partie". */
function showResumeChoice(){
  const d=pendingPlaySave;
  if(!d){setupGame();return;}
  if(TC_CATS.some(c=>c.id===d.tcCat)){tcCat=d.tcCat;tcIdx=d.tcIdx||0;}
  const {cat,item}=tcCurrent();
  const tcTxt=cat==="none"?t("No clock"):tcLabel(cat,item)+" "+t(cat.charAt(0).toUpperCase()+cat.slice(1));
  const nMoves=Math.ceil((d.uci||[]).length/2);
  const sousTitre=tcTxt+" | "+(d.myColor===1?t("You play Black."):t("You play White."))+
    " | "+t("Move {n}",{n:nMoves});
  showReadyFor(sousTitre,resumeSavedPlay,t("Resume the game"),
    t("You have an unfinished game"),t("New game instead"),discardSavedPlayAndSetup);
  const tb=$("tipResumeBtn"); if(tb)tb.classList.remove("hide");
  /* pendingPlaySave est encore renseigne ici (resumeSavedPlay() ne le vide
     qu'au moment reel de la reprise) : le plateau doit rester visible pour
     que ce choix, qui vit dedans (readyBanner), soit seulement lisible. */
  if(typeof updatePlayBoardVisibility==="function")updatePlayBoardVisibility();
}
