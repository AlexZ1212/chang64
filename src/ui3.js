/* --- ramener l'échiquier sous les yeux quand l'action part d'un bouton situé plus bas --- */
function focusBoard(){
  try{
    const el=document.querySelector(".board-side");
    if(!el||typeof el.scrollIntoView!=="function")return;
    const r=el.getBoundingClientRect?el.getBoundingClientRect():null;
    const vh=window.innerHeight||document.documentElement.clientHeight||0;
    /* L'en-tete est ancree (position:sticky) et occupe en permanence le
       haut du viewport : un calcul de visibilite qui part de y=0 pouvait
       croire l'echiquier deja bien visible alors qu'une partie de son haut
       restait recouverte par l'en-tete opaque, et sautait le defilement a
       tort. On mesure sa hauteur reelle plutot que de deviner un chiffre
       fixe, pour rester juste quel que soit la largeur d'ecran. */
    const header=document.querySelector("header");
    const headerH=header&&header.getBoundingClientRect?header.getBoundingClientRect().height:0;
    if(r&&r.height>0&&vh>headerH){
      const visible=Math.min(r.bottom,vh)-Math.max(r.top,headerH);
      /* Deja bien visible : on ne bouge pas. « Bien visible » veut dire aussi
         que le HAUT de l'echiquier n'est pas glisse sous l'en-tete (mesure
         du 2026-11-22 : il pouvait en rester 15 a 110 px dessous, les 70 %
         visibles suffisant a ne rien faire). */
      if(r.top>=headerH-2&&visible>=Math.min(r.height,vh-headerH)*0.7)return;
    }
    const smooth=!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    /* La marge se mesure a l'instant du defilement : l'ecran vient souvent de changer. */
    if(typeof majMargeDefilement==="function")majMargeDefilement();
    el.scrollIntoView(smooth?{behavior:"smooth",block:"start"}:{block:"start"});
  }catch(e){}
}

/* --- amener une section sous les yeux, et lui donner le focus ---
   Plusieurs boutons ouvrent un panneau qui contient plusieurs sections :
   sans cela, on arrivait systematiquement en haut, donc au mauvais endroit.
   Le focus compte autant que le defilement : un lecteur d'ecran continue
   sinon a lire depuis le debut du document. */
/* Revenir en haut de la nouvelle vue. Sans cela, cliquer sur un onglet
   depuis le bas de la page laissait a la meme hauteur, donc au milieu d'un
   contenu sans rapport. Volontairement limite aux clics de navigation : le
   declencher dans setMode ferait sauter la page a chaque rafraichissement
   interne, par exemple un changement de langue. */
function goTop(){
  const calme=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try{window.scrollTo(calme?{top:0}:{top:0,behavior:"smooth"});}
  catch(e){try{window.scrollTo(0,0);}catch(e2){}}
}
function goToSection(id){
  const el=document.getElementById(id);
  if(!el)return;
  try{el.focus({preventScroll:true});}catch(e){try{el.focus();}catch(e2){}}
  if(typeof el.scrollIntoView!=="function")return;
  const calme=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* La marge se mesure a l'instant du defilement : l'ecran vient de changer. */
  if(typeof majMargeDefilement==="function")majMargeDefilement();
  try{el.scrollIntoView(calme?{block:"start"}:{behavior:"smooth",block:"start"});}
  catch(e){el.scrollIntoView();}
}

/* ==========================================================
   14. ENDGAME TRAINER
   ========================================================== */
/* Les budgets etaient cales sur le jeu PARFAIT : 34 coups pour Fou+Cavalier,
   c'est exactement l'optimum theorique, 12 pour Dame contre Roi en est a un
   coup. Un exercice dont la reussite exige de ne jamais devier n'est pas
   atteignable pour qui l'apprend, et c'est bien la ce qu'on lui demande
   d'apprendre. Marge ajoutee : la contrainte reste reelle (on ne peut pas
   errer), le mat reste possible sans jouer comme une table de finales. */
const ENDGAMES=[
  {id:"kq",name:"Queen vs King",budget:16,white:["Q"],black:[],
   brief:"Push the lone king to the edge with the queen, then bring your own king up. Watch for stalemate."},
  {id:"kr",name:"Rook vs King",budget:26,white:["R"],black:[],
   brief:"Cut the king off with the rook and shrink the box one rank at a time."},
  {id:"krr",name:"Two rooks vs King",budget:14,white:["R","R"],black:[],
   brief:"The ladder: one rook cuts, the other checks, and they alternate."},
  {id:"kbn",name:"Bishop and knight",budget:45,white:["B","N"],black:[],
   brief:"The hard one. Mate only happens in a corner your bishop controls."},
  {id:"kp",name:"King and pawn",budget:32,white:["P"],black:[],
   brief:"Promote the pawn, then mate. Opposition decides it."}
];
/* Roi et pion : une position tiree au hasard est nulle une bonne partie du
   temps (roi noir devant le pion, opposition du mauvais cote). L'exercice
   demande un mat : la position doit donc etre gagnante, sinon on demande
   l'impossible. Deux configurations sures, verifiees plutot que devinees :
   - le roi noir est hors du carre du pion, qui passe alors tout seul ;
   - le roi blanc est devant son pion et a portee, le roi noir strictement
     plus loin de la case de promotion que lui.
   Ce n'est pas une table KPK, c'est un filtre conservateur : il ecarte les
   positions douteuses, quitte a refuser des positions qui seraient gagnantes.
   Le generateur retire jusqu'a 400 fois, il a de la marge. */
function kpGagnable(wk,bk,pion){
  const pr=rOf(pion),pf=fOf(pion);      /* rangee 0 = case de promotion */
  const dPromo=sq=>Math.max(rOf(sq),Math.abs(fOf(sq)-pf));
  if(dPromo(bk)>pr)return true;
  const devant=rOf(wk)<pr&&Math.abs(fOf(wk)-pf)<=1&&pr-rOf(wk)<=2;
  return devant&&dPromo(bk)>dPromo(wk)+1;
}
let eg=null;   // {scen, moves, done}

function randEndgame(scen){
  for(let tries=0;tries<400;tries++){
    const used=new Set(),place=()=>{
      let s;do{s=Math.floor(Math.random()*8)*16+Math.floor(Math.random()*8);}while(used.has(s));
      used.add(s);return s;
    };
    const wk=place(),bk=place();
    if(Math.abs(rOf(wk)-rOf(bk))<=1&&Math.abs(fOf(wk)-fOf(bk))<=1)continue;
    const board={};board[wk]="K";board[bk]="k";
    let ok=true,pion=-1;
    for(const p of scen.white){
      let s;
      if(p==="P"){
        let g=0;
        do{s=(1+Math.floor(Math.random()*5))*16+Math.floor(Math.random()*8);g++;}while(used.has(s)&&g<40);
        if(used.has(s)){ok=false;break;}
        pion=s;
      } else s=place();
      used.add(s);board[s]=p;
    }
    if(!ok)continue;
    if(pion>=0&&!kpGagnable(wk,bk,pion))continue;
    let fen="";
    for(let r=0;r<8;r++){
      let e=0;
      for(let f=0;f<8;f++){
        const p=board[r*16+f];
        if(!p){e++;continue;}
        if(e){fen+=e;e=0;}
        fen+=p;
      }
      if(e)fen+=e;
      if(r<7)fen+="/";
    }
    fen+=" w - - 0 1";
    let g;
    try{g=new Game(fen);}catch(e){continue;}
    if(g.attacked(g.kingSq[B],W))continue;
    if(g.inCheck())continue;
    if(g.moves().length<5)continue;
    // aucune pièce blanche ne doit pouvoir être croquée par le roi noir au premier coup
    let fragile=false;
    for(let sq=0;sq<128;sq++){
      if(sq&0x88){sq+=7;continue;}
      const pc=g.board[sq];
      if(!pc||pC(pc)!==W||pT(pc)===K)continue;
      const bk=g.kingSq[B];
      const near=Math.abs(rOf(bk)-rOf(sq))<=1&&Math.abs(fOf(bk)-fOf(sq))<=1;
      if(near&&!g.attacked(sq,W)){fragile=true;break;}
    }
    if(fragile)continue;
    return fen;
  }
  return null;
}
function startEndgame(scenId,statusKind){
  const scen=ENDGAMES.find(s=>s.id===scenId)||ENDGAMES[0];
  const fen=randEndgame(scen);
  if(!fen){$("egStatus").textContent=t("Could not build a position, try again.");return;}
  eg={scen:scen,moves:0,done:false,statusKind:statusKind||"chip"};
  game=new Game(fen);
  eg.g=game;
  flipped=false;selected=-1;marks={};lastMove=null;busy=false;
  legalCache=game.moves();
  render();
  renderEndgame();
  focusBoard();
}
/* Le libelle de statut ("Trait aux Blancs...", "Echec et mat en N coups...")
   est recalcule a chaque appel a partir de eg.statusKind plutot que fige au
   moment du clic : sans ca, un changement de langue pendant ou apres une
   tentative laissait ce texte precis dans l'ancienne langue jusqu'au coup
   ou clic suivant, alors que le titre, le descriptif et les puces se
   retraduisaient correctement (eux passent par un nouvel appel a t() a
   chaque renderEndgame, pas ce libelle-la qui n'etait ecrit qu'a la main). */
function renderEgStatus(){
  if(!eg||!eg.statusKind)return;
  const st=$("egStatus");
  const MSG={
    "new":()=>t("New position. White to play."),
    "chip":()=>t("White to play. Mate within {n} moves.",{n:eg.scen.budget}),
    "your-move":()=>t("Your move. {n} moves left.",{n:eg.scen.budget-eg.moves}),
    "checkmate":()=>t("Checkmate in {n} moves. Well done.",{n:eg.moves}),
    "stalemate-lone":()=>t("Stalemate. The lone king escaped with a draw."),
    "no-material":()=>t("You lost your material. Draw."),
    "out-of-moves":()=>t("Out of moves. The target was {n}.",{n:eg.scen.budget}),
    "mated-wrong":()=>t("You are mated. That should not happen here."),
    "stalemate-defence":()=>t("Stalemate. The defence held.")
  };
  st.className="status"+(eg.done?(eg.statusKind==="checkmate"?" win":" lose"):"");
  st.textContent=MSG[eg.statusKind]();
}
function renderEndgame(){
  if(!eg)return;
  /* Finales a jouer jusqu'au bout (finales_jouables.js, 2026-12-06) : la liste sous les mats, et leur propre ecran. */
  if(typeof fjRendre==="function"&&fjRendre())return;
  $("egName").textContent=t(eg.scen.name);
  $("egBrief").textContent=t(eg.scen.brief);
  /* L'article de la finale, dans la langue de la page (adresses posees par la
     construction du site : PAGE_LANGUE.finales). */
  {
    const a=$("egArticle"),href=(PAGE_LANGUE.finales||{})[eg.scen.id];
    if(a)poserHtml(a,href?'<a href="'+href+'">'+echapper(t("Read the article on this endgame"))+"</a>":"");
  }
  $("egMoves").textContent=eg.moves;
  $("egBudget").textContent=eg.scen.budget;
  const best=(prog.endgames||{})[eg.scen.id];
  $("egBest").textContent=best?best:"–";
  for(const b of $("egChips").children)b.setAttribute("aria-pressed",b.dataset.id===eg.scen.id);
  renderEgStatus();
}
function endEndgame(kind){
  eg.done=true;
  eg.statusKind=kind;
  /* Son de fin (2026-11-14, signale par Alexandre : une finale se
     terminait en silence). Les finales sont un ecran d'exercice : le coup
     du mat n'y joue pas l'accord de mat (render, etat 0), comme pour les
     exercices ; c'est donc ici que sonne la reussite, ou l'erreur pour un
     pat, un manque de materiel ou des coups epuises. */
  if(kind==="checkmate")SON.reussite();else SON.erreur();
  if(kind==="checkmate"){
    prog.endgames=prog.endgames||{};
    const cur=prog.endgames[eg.scen.id];
    if(!cur||eg.moves<cur)prog.endgames[eg.scen.id]=eg.moves;
    saveProg();
  }
  renderEndgame();
}
function handleEndgameClick(sq){
  if(!eg||eg.done||busy)return;
  const p=game.board[sq];
  if(selected>=0){
    const r=pickMove(selected,sq);
    if(r){
      marks={};
      if(r.promo){askPromo(r.promo,m=>playEndgame(m));selected=-1;render();return;}
      playEndgame(r.move);return;
    }
  }
  if(p&&pC(p)===game.turn){selected=sq;marks={};}else selected=-1;
  render();
}
function playEndgame(m){
  if(eg&&eg.scen&&eg.scen.fj&&typeof fjJouer==="function"){fjJouer(m);return;}
  game.makeMove(m);lastMove=m;selected=-1;marks={};
  eg.moves++;
  legalCache=game.moves();
  render();renderEndgame();
  if(!legalCache.length){
    if(game.inCheck())endEndgame("checkmate");
    else endEndgame("stalemate-lone");
    return;
  }
  // matériel perdu ?
  let heavy=0;
  for(let sq=0;sq<128;sq++){if(sq&0x88){sq+=7;continue;}
    const p=game.board[sq];
    if(p&&pC(p)===W&&pT(p)!==K)heavy++;}
  if(heavy===0){endEndgame("no-material");return;}
  if(eg.moves>=eg.scen.budget){endEndgame("out-of-moves");return;}
  busy=true;
  $("egStatus").className="status";
  $("egStatus").textContent=t("The defending king replies…");
  setTimeout(()=>{
    const rep=search(game,3,450).move||game.moves()[0];
    game.makeMove(rep);lastMove=rep;busy=false;
    legalCache=game.moves();
    render();
    if(!legalCache.length){
      endEndgame(game.inCheck()?"mated-wrong":"stalemate-defence");
      return;
    }
    eg.statusKind="your-move";
    renderEgStatus();
  },380);
}

/* ==========================================================
   15. COORDINATE TRAINER
   ========================================================== */
let coord=null;
function coordSquareName(){
  return "abcdefgh"[Math.floor(Math.random()*8)]+(1+Math.floor(Math.random()*8));
}
function startCoord(){
  coord={score:0,misses:0,endsAt:Date.now()+30000,target:coordSquareName()};
  game=new Game("8/8/8/8/8/8/8/8 w - - 0 1");
  flipped=$("coordSide").children[1].getAttribute("aria-pressed")==="true";
  selected=-1;marks={};lastMove=null;legalCache=[];
  render();
  $("coordHud").classList.remove("hide");
  $("btnCoord").textContent=t("Stop");
  coord.timer=setInterval(coordTick,200);
  coordTick();
  focusBoard();
}
function coordTick(){
  if(!coord)return;
  const left=Math.max(0,coord.endsAt-Date.now());
  /* Temps, fil et mot du score : coordBandeau (coord_bandeau.js, 2026-12-09). */
  if(typeof coordBandeau==="function")coordBandeau(left,coord.score);
  else $("chudTime").textContent=(left/1000).toFixed(1);
  $("chudScore").textContent=coord.score;
  $("chudMiss").textContent=coord.misses;
  $("chudSquare").textContent=coord.target;
  $("coordHud").classList.toggle("low",left<10000);
  /* Fin du temps : petite melodie de reussite (2026-11-14), seulement quand
     le chrono s'epuise, pas quand on quitte l'ecran en cours de route. */
  if(left<=0){SON.reussite();stopCoord();}
}
function stopCoord(){
  if(!coord)return;
  clearInterval(coord.timer);
  const s=coord.score;
  prog.coordBest=Math.max(prog.coordBest||0,s);
  if(typeof checkBadges==="function")checkBadges();
  coord=null;
  $("coordHud").classList.add("hide");
  $("chudSquare").textContent="\u2013";
  if(eg&&eg.g){game=eg.g;legalCache=game.moves();selected=-1;marks={};}
  render();
  $("btnCoord").textContent=t("Start 30 seconds");
  if(typeof showFin==="function"){
    const record=s>=(prog.coordBest||0)&&s>0;
    showFin(
      record?t("New personal best"):t("Time's up"),
      record?t("Score: {score}. Your best yet.",{score:s})
            :t("Score: {score}. Your best is {best}.",{score:s,best:prog.coordBest||0}),
      t("Play again"),
      ()=>startCoord(),true);
  }
  saveProg();
  $("coordBest").textContent=prog.coordBest;
  const st=$("egStatus");st.className="status win";
  st.textContent=t("Coordinates: {n} correct in 30 seconds. Best: {best}.",{n:s,best:prog.coordBest});
}
function handleCoordClick(sq){
  if(!coord)return;
  const name=sqN(sq);
  /* Sons (2026-11-14) : le "toc" d'un coup pose pour une bonne case, le
     son d'erreur des exercices pour une mauvaise. */
  if(name===coord.target){
    coord.score++;
    marks={};marks[sq]="good";
    coord.target=coordSquareName();
    SON.coup(null,0);
  } else {
    coord.misses++;
    marks={};marks[sq]="bad";
    SON.erreur();
  }
  render();coordTick();
  setTimeout(()=>{marks={};render();},220);
}

/* ==========================================================
   16. TRAIN TAB WIRING
   ========================================================== */
function handleTrainClick(sq){
  if(coord)handleCoordClick(sq);
  else handleEndgameClick(sq);
}
function renderEgChips(){
  const box=$("egChips");poserHtml(box,"");
  for(const s of ENDGAMES){
    const b=document.createElement("button");
    b.className="chip";b.textContent=t(s.name);b.dataset.id=s.id;
    b.setAttribute("aria-pressed",eg&&eg.scen.id===s.id);
    b.onclick=()=>{if(coord)stopCoord();startEndgame(s.id,"chip");};
    box.appendChild(b);
  }
}
$("btnEgNew").onclick=()=>{if(coord)stopCoord();startEndgame(eg?eg.scen.id:"kq","new");};
/* Extrait le 2026-09-03, meme raison que beginRushFlow() (ui2.js) : le clic
   sur la carte "Coordonnees" du menu peut desormais aller droit a l'ecran
   "Ready" plutot que de repasser par le bouton "Start 30 seconds" du
   panneau Defis. sideChoice=true reste specifique aux coordonnees : c'est
   la seule des epreuves chronometrees ou le point de vue se choisit avant
   de commencer (voir showReadyFor, ui2.js). */
function beginCoordFlow(){
  document.body.dataset.entrainement="coord";
  /* Une seule epreuve a la fois : sans cela, un sprint en cours continuait de
     tourner en arriere-plan, son chronometre decomptait et son bandeau restait
     affiche au-dessus de celui des coordonnees. */
  if(typeof rush!=="undefined"&&rush&&typeof rushEnd==="function")
    rushEnd(t("Stopped."));
  /* Trente secondes seulement : perdre les deux premieres a comprendre ou on
     est, ca compte. Meme overlay que les parties chronometrees. */
  /* Manquait ici (signale) : sans focusBoard(), l'ecran "Ready" pouvait
     s'afficher presque entierement hors champ si le clic partait d'un
     endroit scrolle plus bas, par exemple juste apres avoir lu la
     description de ce meme bloc. */
  if(typeof focusBoard==="function")focusBoard();
  /* Echiquier vide des le voile (2026-11-19, choix d'Alexandre) : sans cela
     on devinait dessous les pieces de l'exercice ou de la partie d'avant. */
  game=new Game("8/8/8/8/8/8/8/8 w - - 0 1");
  selected=-1;marks={};lastMove=null;legalCache=[];
  render();
  if(typeof coordBandeauDepart==="function")coordBandeauDepart();
  /* Titre "Coordinates" plutot que le "Ready when you are" generique
     (2026-09-03), meme raison que beginRushFlow() (ui2.js). */
  if(typeof showReadyFor==="function")
    showReadyFor(t("Thirty seconds | tap the square that is named"),
      ()=>startCoord(), t("Start"), t("Coordinates"), null, null, true);
  else startCoord();
}
$("btnCoord").onclick=()=>{
  if(coord){stopCoord();return;}
  beginCoordFlow();
};
$("coordSide").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  for(const x of e.currentTarget.children)x.setAttribute("aria-pressed",x===b);
  if(coord){flipped=b.dataset.v==="b";render();}
});
/* Le meme choix dans la fenetre de fin (finSide, 2026-12-07) : il recopie
   dans coordSide, que startCoord() lit, et retourne l'echiquier derriere. */
{ const fs=$("finSide");
  if(fs)fs.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    for(const x of e.currentTarget.children)x.setAttribute("aria-pressed",x===b);
    const cs=$("coordSide");
    if(cs)for(const x of cs.children)x.setAttribute("aria-pressed",x.dataset.v===b.dataset.v);
    flipped=b.dataset.v==="b";render();
  });
}
/* Le choix de couleur de l'overlay (readySide, template.html) reste
   synchronise avec coordSide plutot que d'etre une source separee :
   startCoord() (plus haut) continue de lire coordSide sans modification,
   et rouvrir le panneau Defis (abandon en cours, etc.) retrouve le meme
   choix que celui fait dans l'overlay. */
{ const rs=$("readySide");
  if(rs)rs.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    for(const x of e.currentTarget.children)x.setAttribute("aria-pressed",x===b);
    const cs=$("coordSide");
    if(cs)for(const x of cs.children)x.setAttribute("aria-pressed",x.dataset.v===b.dataset.v);
    /* L'echiquier derriere la fenetre se retourne tout de suite (27/11 :
       « Vue des Noirs » choisie, il montrait encore la vue des Blancs). */
    flipped=b.dataset.v==="b";render();
  });
}

/* ==========================================================
   17. DRAG AND DROP
   ========================================================== */
let drag=null,suppressClick=false;
function squareFromPoint(x,y){
  const r=boardEl.getBoundingClientRect();
  if(x<r.left||x>r.right||y<r.top||y>r.bottom)return -1;
  const f=Math.floor((x-r.left)/(r.width/8)),k=Math.floor((y-r.top)/(r.height/8));
  const i=Math.max(0,Math.min(63,k*8+f));
  return idxToSq(i);
}
function modeClick(sq){
  /* Meme cas que dans onSquare (ui.js) : les finales vivent dans l'onglet
     Resoudre, donc avec mode==="puzzles". Sans ce test, le glisser-deposer
     comme le clic partaient vers handlePuzzleClick. */
  if(typeof enFinales==="function"&&enFinales()){handleEndgameClick(sq);return;}
  if(mode==="play")handleGameClick(sq);
  else if(mode==="friend")handleAmiClick(sq);
  else if(mode==="puzzles")handlePuzzleClick(sq);
  else if(mode==="train")handleTrainClick(sq);
  else if(mode==="debut")handleDebutClick(sq);
  else if(mode==="ouvertures"){if(typeof ouvClic==="function")ouvClic(sq);}
}
boardEl.addEventListener("pointerdown",e=>{
  if(busy||pendingPromo||coord)return;
  if(e.button>0)return;
  if(mode==="debut"&&(typeof leconBloquee==="function"?leconBloquee():(lecon.ok||lecon.occupe)))return;
  const sq=squareFromPoint(e.clientX,e.clientY);
  if(sq<0)return;
  const g=viewGame();
  const p=g.board[sq];
  if(!p||pC(p)!==g.turn)return;
  drag={from:sq,x:e.clientX,y:e.clientY,moved:false,ghost:null};
});
boardEl.addEventListener("pointermove",e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<6)return;
  if(!drag.moved){
    drag.moved=true;
    /* Capture posee ici et pas au pointerdown, ou elle detournerait le clic
       simple vers l'echiquier : sans elle, relacher hors du plateau laissait
       la piece fantome accrochee au pointeur. */
    try{boardEl.setPointerCapture(e.pointerId);}catch(err){}
    const g=viewGame(),p=g.board[drag.from];
    const el=document.createElement("div");
    el.className="dragghost";
    const r=boardEl.getBoundingClientRect();
    el.style.cssText="position:fixed;pointer-events:none;z-index:60;width:"+(r.width/8*0.86)+"px;height:"+(r.height/8*0.86)+"px;transform:translate(-50%,-50%)";
    poserHtml(el,pieceSVG(SYM[pT(p)],pC(p)===W?"w":"b"));
    document.body.appendChild(el);
    drag.ghost=el;
    if(selected!==drag.from){selected=drag.from;render();}
  }
  if(drag.ghost){drag.ghost.style.left=e.clientX+"px";drag.ghost.style.top=e.clientY+"px";}
});
function endDrag(e){
  if(!drag)return;
  const d=drag;drag=null;
  if(d.ghost&&d.ghost.parentNode)d.ghost.parentNode.removeChild(d.ghost);
  if(!d.moved)return;
  suppressClick=true;
  setTimeout(()=>{suppressClick=false;},60);
  const to=squareFromPoint(e.clientX,e.clientY);
  if(to<0||to===d.from){selected=-1;render();return;}
  selected=d.from;
  modeClick(to);
}
boardEl.addEventListener("pointerup",endDrag);
boardEl.addEventListener("pointercancel",()=>{
  if(drag&&drag.ghost&&drag.ghost.parentNode)drag.ghost.parentNode.removeChild(drag.ghost);
  drag=null;
});

/* ==========================================================
   18. STOCKFISH (optional, GPL v3)
   ========================================================== */
/* Chemin depuis la racine (2026-10-25) : relatif, il pointait vers
   /fr/engine/... depuis la page francaise, qui n'existe pas. */
const SF_PATH="/engine/stockfish-18-lite-single.js";
let sf={worker:null,ready:false,busy:false};
function sfStatus(msg){const el=$("sfStatus");if(el)el.textContent=msg;}
/* Charge Stockfish si besoin et renvoie une promesse resolue a true (pret)
   ou false (echec, on continuera avec le moteur integre). Un seul point
   d'entree desormais : "Analyser la partie" l'appelle lui-meme au premier
   clic, il n'y a plus de bouton "Activer Stockfish" separe a cote. Le
   telechargement ne demarre donc qu'une fois, meme si l'analyse est lancee
   plusieurs fois de suite pendant qu'il est en cours. */
let sfLoading=null;
function sfEnable(){
  if(sf.ready)return Promise.resolve(true);
  if(sfLoading)return sfLoading;
  sfStatus(t("Fetching the engine, this can take a moment on a first visit."));
  sfLoading=new Promise(resolve=>{
    let settled=false;
    const fail=why=>{
      if(settled)return;settled=true;sfLoading=null;
      sf.worker=null;sf.ready=false;
      sfStatus(t("Stockfish could not start ({why}); this review uses the built-in engine instead.",{why:t(why)}));
      resolve(false);
    };
    try{
      const w=new Worker(SF_PATH);
      const timer=setTimeout(()=>fail("timed out"),25000);
      w.onerror=()=>{clearTimeout(timer);fail("file not found");};
      w.onmessage=ev=>{
        const line=typeof ev.data==="string"?ev.data:(ev.data&&ev.data.data)||"";
        if(/uciok/.test(line)){w.postMessage("isready");}
        else if(/readyok/.test(line)&&!settled){
          settled=true;clearTimeout(timer);sfLoading=null;
          sf.worker=w;sf.ready=true;
          sfStatus(t("Stockfish is ready."));
          resolve(true);
        }
      };
      w.postMessage("uci");
    }catch(e){fail(e.message||"blocked");}
  });
  return sfLoading;
}
function sfEvalFen(fen,depth){
  return new Promise(resolve=>{
    if(!sf.ready){resolve(null);return;}
    /* score : toujours rempli, y compris sur un mat force (grande valeur
       synthetique +-20000, uniquement pour comparer avant/apres et classer
       la qualite du coup). mate : rempli UNIQUEMENT sur un mat force, avec
       la distance signee telle que rendue par Stockfish (positif = le
       camp au trait mate en n coups, negatif = il est mate en n coups) :
       c'est cette valeur, et non score, qui doit atteindre l'affichage. */
    /* pv (2026-11-22) : la suite que le moteur prevoit, en coups UCI. Le
       coach de relecture (coach.js) s'en sert pour savoir quel coup compte,
       jamais pour affirmer un fait. */
    let score=null,mate=null,best=null,pv=null,done=false;
    const finish=()=>{if(!done){done=true;clearTimeout(timer);clearTimeout(secours);sf.worker.onmessage=prev;resolve({cp:score,mate:mate,best:best,pv:pv});}};
    const prev=sf.worker.onmessage;
    /* Delai depasse (telephone lent) : on demande au moteur de s'arreter et on
       attend son bestmove, au lieu de le laisser chercher pendant que la
       position suivante lui est deja envoyee. */
    let secours=null;
    const timer=setTimeout(()=>{try{sf.worker.postMessage("stop");}catch(e){}secours=setTimeout(finish,1500);},4000);
    sf.worker.onmessage=ev=>{
      const line=typeof ev.data==="string"?ev.data:(ev.data&&ev.data.data)||"";
      let m=line.match(/score cp (-?\d+)/);
      if(m){score=parseInt(m[1],10);mate=null;}
      m=line.match(/score mate (-?\d+)/);
      if(m){
        const n=parseInt(m[1],10);
        mate=n;
        score=(n>0?1:-1)*(20000-Math.abs(n)*100);
      }
      if(/ score /.test(line)){m=line.match(/ pv (.+)$/);if(m)pv=m[1].trim().split(/\s+/);}
      m=line.match(/^bestmove (\S+)/);
      if(m){best=m[1]==="(none)"?null:m[1];finish();}
    };
    sf.worker.postMessage("position fen "+fen);
    sf.worker.postMessage("go depth "+(depth||12));
  });
}
/* Les deux meilleures lignes d'une position (2026-11-22), pour l'exigence
   stricte des exercices tires des parties : un seul bon coup, nettement
   au-dessus du deuxieme (COACH.net, meme marge que filtre_stockfish.js).
   Rend [{cp, mate, coup}, {…} ou null], vus du camp au trait, ou null si le
   moteur n'a pas repondu. MultiPV est remis a 1 aussitot. */
function sfDeuxLignes(fen,depth){
  return new Promise(resolve=>{
    if(!sf.ready){resolve(null);return;}
    const out=[null,null];let done=false,secours=null;
    const prev=sf.worker.onmessage;
    const finish=ok=>{if(done)return;done=true;clearTimeout(timer);clearTimeout(secours);sf.worker.onmessage=prev;
      try{sf.worker.postMessage("setoption name MultiPV value 1");}catch(e){}
      resolve(ok?out:null);};
    const timer=setTimeout(()=>{try{sf.worker.postMessage("stop");}catch(e){}secours=setTimeout(()=>finish(false),1500);},6000);
    sf.worker.onmessage=ev=>{
      const line=typeof ev.data==="string"?ev.data:(ev.data&&ev.data.data)||"";
      const k=line.match(/ multipv (\d) /),sc=line.match(/score (cp|mate) (-?\d+)/),v=line.match(/ pv (\S+)/);
      if(k&&sc&&+k[1]<=2)out[+k[1]-1]=sc[1]==="mate"?{cp:null,mate:parseInt(sc[2],10),coup:v?v[1]:null}:{cp:parseInt(sc[2],10),mate:null,coup:v?v[1]:null};
      /* Un bestmove apres un arret force ne vaut pas mesure. */
      if(/^bestmove /.test(line))finish(secours===null);
    };
    sf.worker.postMessage("setoption name MultiPV value 2");
    sf.worker.postMessage("position fen "+fen);
    sf.worker.postMessage("go depth "+(depth||12));
  });
}
async function analyseWithStockfish(){
  const btn=$("btnAnalyse");btn.disabled=true;btn.textContent=t("Analysing with Stockfish…");
  const bar=$("anaProgress");bar.classList.remove("hide");bar.firstElementChild.style.width="0%";
  /* gameStartFen, sinon une partie lancee depuis Analyser (position
     personnalisee) sortait de la boucle des le premier coup, et la liste
     vide etait lue comme "le moteur n'a pas repondu" : on affichait
     "Stockfish ne repond plus" alors que Stockfish allait tres bien. */
  /* Chaque position n'est evaluee qu'UNE fois (2026-11-22) : l'evaluation
     d'apres un coup est celle d'avant le coup suivant. Avant, la meme
     position etait calculee deux fois de suite, d'ou une relecture deux fois
     plus longue. Une position sans coup legal (mat, pat) ne passe pas par le
     moteur : il n'a rien a y chercher. Le calcul des plis (perte, etiquette,
     mat annonce) est dans COACH.plis (coach.js), le meme code que le controle
     du coach sur un lot de parties (coach_controle.js). */
  /* La partie analysee : si une autre est ouverte pendant le calcul, son
     resultat ne doit pas se poser sur elle (2026-11-22). */
  const partie=gameUci;
  const abandon=()=>{btn.disabled=false;btn.textContent=t("Analyse this game");bar.classList.add("hide");};
  const g=gameStartFen?new Game(gameStartFen):new Game(),fens=[g.fen()];
  for(let i=0;i<gameUci.length;i++){
    const mv=g.moves().find(x=>g.uci(x)===gameUci[i]);
    if(!mv)break;
    g.makeMove(mv);fens.push(g.fen());
  }
  const evals=[];
  for(let k=0;k<fens.length;k++){
    const gk=new Game(fens[k]);
    let e;
    if(!gk.moves().length)e=gk.inCheck()?{cp:-20000,mate:0,best:null,pv:null}:{cp:0,mate:null,best:null,pv:null};
    else e=await sfEvalFen(fens[k],12);
    if(gameUci!==partie){abandon();return;}
    if(!e||(e.cp===null&&e.mate===null))break;
    evals.push(e);
    bar.firstElementChild.style.width=(100*(k+1)/fens.length).toFixed(0)+"%";
  }
  const plies=COACH.plis(Game,gameStartFen,gameUci,evals);
  if(!plies.length){btn.disabled=false;btn.textContent=t("Analyse this game");bar.classList.add("hide");
    /* baseAnalyseGame(), pas analyseGame() : sf.ready=false ferait sinon
       relancer un telechargement de Stockfish au lieu du repli immediat sur
       le moteur integre qu'annonce le message. */
    sfStatus(t("Stockfish stopped responding, falling back to the built-in engine."));sf.ready=false;baseAnalyseGame();return;}
  /* Le coach et ses exercices se preparent ici, pendant que le bouton est
     encore inactif : le controle de l'exigence stricte demande Stockfish, qui
     ne sert qu'une demande a la fois. */
  const prep=typeof coachPreparer==="function"?await coachPreparer(plies,true):null;
  if(gameUci!==partie){abandon();return;}
  finishAnalysis(plies,prep);
  $("analysisNote").textContent=$("analysisNote").textContent.replace(
    t("Accuracy here is a rough guide from a shallow search, not a rating."),
    t("Analysed with Stockfish at depth 12."));
}
/* Un seul bouton, "Analyser la partie" : il utilise Stockfish s'il est deja
   pret, sinon il le telecharge d'abord (silencieusement, avec un libelle de
   progression), et se rabat sur le moteur integre si le telechargement
   echoue. Avant la fusion, il fallait cliquer "Activer Stockfish" puis
   "Analyser la partie" pour obtenir la meilleure analyse : deux moteurs,
   deux boutons, pour un seul geste ("analyser ma partie"). */
const baseAnalyseGame=analyseGame;
analyseGame=async function(){
  if(mode==="play"&&!isReviewGame&&!gameFinished()&&!analysis)return;
  if(!gameUci.length){$("analysisNote").textContent=t("Play a few moves first.");$("analysisOut").classList.remove("hide");return;}
  /* La carte de fin se ferme, comme avec son propre bouton (resultAnalyse,
     ui2.js) : « Analyser la partie » sous l'echiquier la laissait posee sur
     l'analyse (retour d'Alexandre du 9/12, boss perdu). */
  {const rb=$("resultBanner");if(rb&&!rb.classList.contains("hide")&&(mode==="play"||mode==="friend")){resultDismissed=true;rb.className="result hide";}}
  if(typeof focusBoard==="function")focusBoard();
  /* Le coach de relecture (COACH.plis, coachPreparer) est un lot charge a la
     demande (lots.js, 2026-11-29, etape 1C) : on l'attend ici, bouton
     inactif. S'il ne vient pas, l'analyse du moteur integre, qui s'en passe,
     comme quand Stockfish ne se telecharge pas. */
  if(!lotPret("coach")){
    const b=$("btnAnalyse");b.disabled=true;b.textContent=t("Analysing…");
    if(!(await lotCharger("coach"))){b.disabled=false;b.textContent=t("Analyse this game");baseAnalyseGame();return;}
  }
  if(sf.ready){analyseWithStockfish();return;}
  const btn=$("btnAnalyse");
  btn.disabled=true;btn.textContent=t("Downloading the engine…");
  const ok=await sfEnable();
  if(!ok){
    btn.disabled=false;btn.textContent=t("Analyse this game");
    baseAnalyseGame();
    return;
  }
  analyseWithStockfish();
};
$("btnAnalyse").onclick=()=>analyseGame();

/* ==========================================================
   19. INSTALL AS AN APP
   ========================================================== */
let installEvent=null;
/* Chromium bureau envoie encore beforeinstallprompt dans la fenetre d'une
   application deja installee : le bouton "Installer l'application"
   apparaissait donc DANS l'application, et pas dans le navigateur, ou
   l'evenement ne part plus une fois l'installation faite. Exactement
   l'inverse de ce qu'il faut. On ne se fie donc pas a la seule presence de
   l'evenement, on regarde le mode d'affichage reel. window-controls-overlay
   couvre les fenetres d'application de bureau, navigator.standalone iOS. */
function estDejaInstallee(){
  if(navigator.standalone===true)return true;
  if(!window.matchMedia)return false;
  return ["standalone","window-controls-overlay","minimal-ui","fullscreen"]
    .some(m=>matchMedia("(display-mode: "+m+")").matches);
}
window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();installEvent=e;
  if(estDejaInstallee())return;
  const b=$("btnInstall");if(b)b.classList.remove("hide");
});
/* Le navigateur qui vient de faire l'installation garde l'onglet ouvert :
   sans ceci le bouton resterait propose alors qu'il n'a plus d'objet. */
window.addEventListener("appinstalled",()=>{
  installEvent=null;
  const b=$("btnInstall");if(b)b.classList.add("hide");
});
const bi=$("btnInstall");
if(bi)bi.onclick=async()=>{
  if(!installEvent){bi.textContent=t("Use your browser menu: Add to home screen");return;}
  installEvent.prompt();
  try{await installEvent.userChoice;}catch(e){}
  installEvent=null;bi.classList.add("hide");
};
if("serviceWorker" in navigator&&location.protocol==="https:"){
  window.addEventListener("load",()=>{
    /* "/sw.js" et non "sw.js" (2026-10-25) : depuis /fr/, le chemin relatif
       visait /fr/sw.js, introuvable, et la page francaise restait sans
       cache hors ligne. */
    navigator.serviceWorker.register("/sw.js").catch(()=>{});
  });
}

/* ==========================================================
   19c. ECHIQUIER ANIME DE L'ACCUEIL
   ========================================================== */
/* Partie de l'Opera : Morphy contre le duc de Brunswick et le comte
   Isouard, Paris 1858. Choisie pour trois raisons : 33 demi-coups, donc une
   boucle d'une quarantaine de secondes et non de plusieurs minutes ; elle
   finit sur un vrai mat et pas sur un abandon, donc la boucle a une fin
   nette ; et elle est assez connue pour etre reconnue par une partie des
   visiteurs. Les coups d'une partie sont des faits, pas une oeuvre.
   Stockee en UCI, 164 octets. Le moteur du site la rejoue a la volee : rien
   n'est precalcule, aucune position n'est stockee, aucune image n'est
   chargee. Les cases et les pieces reprennent les classes du vrai plateau,
   donc le visuel suit aussi le theme d'echiquier choisi dans les
   preferences, sans une ligne de CSS en plus. Verifiee contre engine.js :
   les 33 coups sont legaux et le dernier est bien mat. */
const COUPS_ACCUEIL=("e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 "+
  "b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 "+
  "b3b8 d7b8 d1d8").split(" ");
const CADENCE_ACCUEIL=1100;   /* un demi-coup toutes les 1,1 s */
const PAUSE_MAT_ACCUEIL=3400; /* le mat reste affiche avant de reboucler */
let partieAccueil=null,plyAccueil=0,minuteurAccueil=null,accueilVisible=false;
function cellulesAccueil(){
  const el=$("heroBoard"); if(!el)return null;
  if(!el.childElementCount){
    for(let i=0;i<64;i++){
      const c=document.createElement("div");
      /* Meme calcul que idxToSq() (ui.js) mais sans "flipped" : ce plateau
         n'est jamais retourne, il ne depend pas de l'etat de la partie en
         cours de la personne. */
      const r=Math.floor(i/8),f=i%8;
      c.className="sq "+(((r+f)%2===1)?"d":"l");
      c.dataset.sq=String(r*16+f);
      el.appendChild(c);
    }
  }
  return el;
}
function dessinerAccueil(coup){
  const el=cellulesAccueil(); if(!el||!partieAccueil)return;
  const cells=el.children;
  for(let i=0;i<64;i++){
    const r=Math.floor(i/8),f=i%8,sq=r*16+f;
    const c=cells[i],p=partieAccueil.board[sq];
    let cls="sq "+(((r+f)%2===1)?"d":"l");
    if(coup&&(sq===coup.from||sq===coup.to))cls+=" last";
    c.className=cls;
    poserHtml(c,p?'<span class="piece">'+pieceSVG(SYM[pT(p)],pC(p)===W?"w":"b")+"</span>":"");
  }
  if(!coup)return;
  /* Glissement : la piece est deja dessinee sur sa case d'arrivee, on la
     repart visuellement de sa case de depart puis on relache au cadre
     suivant. Le decalage se calcule en cases et non en pixels mesures, ce
     qui reste juste quelle que soit la taille du plateau et n'oblige a lire
     aucune geometrie (donc aucun reflow force). */
  const dep=cells[(coup.from>>4)*8+(coup.from&7)];
  const arr=cells[(coup.to>>4)*8+(coup.to&7)];
  const piece=arr&&arr.firstElementChild;
  if(!dep||!piece)return;
  const dx=((coup.from&7)-(coup.to&7))*100,dy=(((coup.from>>4))-((coup.to>>4)))*100;
  piece.style.transform="translate("+dx+"%,"+dy+"%)";
  requestAnimationFrame(()=>{
    piece.classList.add("slide");
    piece.style.transform="";
  });
}
function coupSuivantAccueil(){
  if(!partieAccueil)return;
  if(plyAccueil>=COUPS_ACCUEIL.length){
    /* Fin de boucle : on repart de zero. dessinerAccueil() sans coup, donc
       sans glissement, sinon les 32 pieces glisseraient toutes a la fois. */
    partieAccueil=new Game();plyAccueil=0;dessinerAccueil(null);
    minuteurAccueil=setTimeout(coupSuivantAccueil,CADENCE_ACCUEIL);
    return;
  }
  const u=COUPS_ACCUEIL[plyAccueil++];
  const mv=partieAccueil.moves().find(m=>partieAccueil.uci(m)===u);
  /* Un coup introuvable ne devrait pas arriver (la suite est verifiee), mais
     on s'arrete proprement plutot que de boucler sur une position figee. */
  if(!mv){arreterAccueil();return;}
  partieAccueil.makeMove(mv);
  dessinerAccueil(mv);
  const fini=plyAccueil>=COUPS_ACCUEIL.length;
  minuteurAccueil=setTimeout(coupSuivantAccueil,fini?PAUSE_MAT_ACCUEIL:CADENCE_ACCUEIL);
}
function arreterAccueil(){
  if(minuteurAccueil){clearTimeout(minuteurAccueil);minuteurAccueil=null;}
}
/* Position finale, immobile (2026-11-14) : ce que montre le bloc quand le
   systeme demande moins de mouvement ou que les animations sont coupees
   dans les Preferences. Le but du bloc est de montrer l'echiquier, pas le
   mouvement. accueilFige evite de la redessiner a chaque passage a l'ecran,
   et permet a appliquerMouvement() de relancer la partie si on rallume. */
let accueilFige=false;
function figerAccueil(){
  arreterAccueil();
  if(accueilFige)return;
  accueilFige=true;
  partieAccueil=new Game();plyAccueil=0;
  for(const u of COUPS_ACCUEIL){
    const mv=partieAccueil.moves().find(m=>partieAccueil.uci(m)===u);
    if(!mv)break;
    partieAccueil.makeMove(mv);plyAccueil++;
  }
  dessinerAccueil(null);
}
function demarrerAccueil(){
  /* Animations coupees : on montre la position finale. La preference est
     lue apres le premier affichage (loadPrefs est asynchrone) : c'est
     appliquerMouvement() qui fige alors le bloc s'il tournait deja. */
  if(mouvementCalme()){if(accueilPret)figerAccueil();return;}
  if(minuteurAccueil||!accueilVisible||document.hidden)return;
  if(!partieAccueil){partieAccueil=new Game();plyAccueil=0;dessinerAccueil(null);}
  minuteurAccueil=setTimeout(coupSuivantAccueil,CADENCE_ACCUEIL);
}
/* Doit rester alignee sur la media query de .hero-visual dans
   template.html : en dessous de ce seuil le bloc est en display:none, et il
   ne s'agit pas seulement de ne pas l'animer mais de ne rien construire du
   tout. Dessiner 32 pieces SVG dans un element invisible serait du travail
   pur perte sur chaque chargement mobile, c'est-a-dire sur la majorite. */
const REQUETE_ACCUEIL="(min-width:700px)";
let accueilPret=false,ecouteAccueil=false;
function initAccueilAnime(){
  const el=$("heroBoard"); if(!el)return;
  const mq=window.matchMedia?matchMedia(REQUETE_ACCUEIL):null;
  /* Une rotation en paysage franchit le seuil : on construit a ce
     moment-la plutot que jamais. Une seule inscription, quel que soit le
     nombre d'allers-retours. */
  if(mq&&mq.addEventListener&&!ecouteAccueil){
    ecouteAccueil=true;
    mq.addEventListener("change",()=>initAccueilAnime());
  }
  if(mq&&!mq.matches){arreterAccueil();return;}
  if(accueilPret)return;
  accueilPret=true;
  cellulesAccueil();
  partieAccueil=new Game();plyAccueil=0;dessinerAccueil(null);
  /* Mouvement reduit : on montre la position finale, immobile. Le but du
     bloc est de montrer l'echiquier, pas le mouvement ; le supprimer
     entierement priverait ces personnes du visuel pour rien. */
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches){
    figerAccueil();
    return;
  }
  /* Ne tourner que quand le bloc est reellement a l'ecran. Cela couvre d'un
     coup les trois cas ou l'animation ne servirait a rien et couterait du
     processeur : onglet du site quitte (le panneau d'accueil passe en
     display:none, donc plus d'intersection), page defilee plus bas, et
     onglet du navigateur en arriere-plan (visibilitychange ci-dessous). */
  if(window.IntersectionObserver){
    new IntersectionObserver(entries=>{
      accueilVisible=entries.some(e=>e.isIntersecting);
      if(accueilVisible)demarrerAccueil();else arreterAccueil();
    },{threshold:.15}).observe(el);
  } else {
    accueilVisible=true;demarrerAccueil();
  }
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)arreterAccueil();else demarrerAccueil();
  });
}
initAccueilAnime();

/* ==========================================================
   19b. LANGUAGE SWITCH
   ========================================================== */
function renderCoordHud(){
  const set=(id,k)=>{const el=$(id); if(el)el.textContent=t(k);};
  set("chudLabel","Find");set("chudTimeLabel","Seconds");
  set("chudScoreLabel","Correct");set("chudMissLabel","Missed");
}
/* Changer de langue = aller sur la page de cette langue (2026-10-25).
   Chaque langue a sa page d'accueil (/, /fr/, /es/...) ; le selecteur est une
   liste de liens posee par le build. La bascule en direct qui vivait ici
   (refreshCurrentMode) devait redessiner chaque ecran compose en JavaScript,
   et chaque oubli laissait un bloc dans l'ancienne langue : une famille de
   defauts documentee de septembre a octobre. Une navigation n'en a aucun.
   La partie en cours est deja enregistree (loadPlaySave), et le # suit le
   lien : un lien vers un exercice ou une partie entre amis reste ouvert.
   Ce # n'est plus dans l'adresse une fois l'ecran quitte (noterFragment,
   ui.js) : de l'accueil, on arrive donc sur l'accueil de l'autre langue.
   La langue choisie est notee avant de partir : sans cela, la page anglaise
   "/" relirait l'ancienne langue et renverrait aussitot vers elle. */
$("langSwitch").addEventListener("click",e=>{
  const lien=e.target.closest("a[data-lang]");if(!lien)return;
  try{window.storage.set("chang64:lang",lien.dataset.lang);}catch(err){}
  /* Pas de # mais un onglet ouvert (Resoudre, Apprendre...) : on le note, pour
     rouvrir le meme onglet dans l'autre langue (#onglet=, ui.js). */
  let frag=location.hash;
  /* Un # d'arrivee reste dans l'adresse quand on quitte son ecran par un
     onglet qui ne passe pas par le setMode de base (Apprendre, Explorer,
     Jouer) : il ne vaut plus pour l'ecran affiche, on l'ignore. */
  if(frag&&typeof fragmentSuivi!=="undefined"&&fragmentSuivi&&fragmentSuivi.hash===frag&&fragmentSuivi.mode!==mode)frag="";
  if(!frag&&mode!=="home"){const ong=document.querySelector('#tabsNav button[aria-current="page"]');if(ong&&/^tab-(jouer|apprendre|puzzles|edit|explore)$/.test(ong.id))frag="#onglet="+ong.id.slice(4);}
  lien.setAttribute("href",lien.getAttribute("href").split("#")[0]+frag);
});
/* Le menu se referme quand on clique ailleurs ou qu'on appuie sur Echap,
   comme une liste deroulante. */
document.addEventListener("click",e=>{
  const m=$("langSwitch");
  if(m&&m.open&&!m.contains(e.target))m.open=false;
});
document.addEventListener("keydown",e=>{
  const m=$("langSwitch");
  if(e.key==="Escape"&&m&&m.open){m.open=false;const s=m.querySelector("summary");if(s)s.focus();}
});

/* ==========================================================
   20. MODE EXTENSION FOR TRAIN
   ========================================================== */
/* Sprint et Coordonnees partagent toujours ce mode ("train" en interne,
   plus d'onglet dedie dans la nav depuis le menu a 5 cartes du
   2026-09-03) -- trainView dit lequel des deux lanceurs afficher.
   Defaut "sprint" : au cas ou quelque chose appellerait setMode("train")
   sans etre passe par une carte du menu (lien profond, etc.). */
let trainView="sprint";
/* L'ecran du sprint et des coordonnees (2026-11-28, registre des ecrans,
   aiguillage.js). */
/* "Resoudre" reste surligne pendant Chang Sprint/Coordonnees (bug
   trouve en verifiant les autres endroits touches par la disparition
   de l'onglet "S'entrainer") : ce tableau ne referencait plus "train"
   du tout depuis que tab-train a ete retire du HTML (2026-09-03,
   remplace par le menu a 5 cartes) -- aucune cle ne valait jamais m
   ("train"), donc AUCUN onglet ne restait marque selectionne des
   qu'on lancait un sprint ou une seance de coordonnees. Or les deux
   s'atteignent desormais depuis les cartes du menu de "Resoudre"
   (cardSolveSprint/cardSolveCoord, voir ui2.js) : tab-puzzles doit
   donc rester actif tant que mode==="train", pas seulement quand
   m==="puzzles" a la lettre. */
/* sprint : y arriver n'arrete pas un sprint en cours (ecranOuvrir, ui.js).
   habille "non" : ni body ni #appLayout ne recoivent data-mode, l'ecran
   garde la mise en page de celui d'ou l'on vient (Resoudre, en pratique). */
ecranDeclarer("train",{onglets:["tab-puzzles"],blocs:["pane-train"],plateau:true,habille:"non",sprint:true,ouvrir(){
  /* Un seul des deux lanceurs visible a la fois : Sprint et Coordonnees
     sont deux cartes distinctes du menu desormais (2026-09-03), plus
     une paire toujours affichee ensemble comme du temps de l'onglet
     "Entrainement". */
  /* 2026-12-09 : la marque du corps de page est effacee en quittant cet
     ecran (ecranOuvrir, ui.js). « Rejouer » apres un Sprint (showFin,
     btnRushAgain, btnRushSummary, ui2.js) revient ici sans repasser par
     beginRushFlow : elle est donc reposee a chaque ouverture, d'apres
     trainView, sinon la barre du Sprint (#rushBar, sprint.js) resterait
     cachee. */
  document.body.dataset.entrainement=trainView==="coord"?"coord":"sprint";
  { const rl=$("rushLauncher"); if(rl)rl.classList.toggle("hide",trainView!=="sprint"); }
  { const cl=$("coordLauncher"); if(cl)cl.classList.toggle("hide",trainView!=="coord"); }
  /* Resynchronise l'etat (visible/cache, texte, couleur) du bouton
     "Start Chang Sprint" a chaque entree sur Defis (item 5) : couvre le
     tout premier arrivage (avant meme un clic sur la carte), et evite
     tout residu visuel d'un etat precedent si on revient ici entre deux
     ecrans sans etre passe par rushEnd()/beginRushFlow(). */
  if(typeof desarmerRush==="function")desarmerRush();
  /* Le plateau reste cache tant que la partie Jouer n'a pas demarre (voir
     updatePlayBoardVisibility) : cette branche gerant elle-meme son
     propre mode, sans jamais redescendre vers la logique centrale de
     setMode() (ui.js) qui s'en charge d'habitude, cet etat "cache"
     restait colle en arrivant ici depuis l'ecran de reglages de Jouer --
     alors que Chang Sprint/coordonnees en ont besoin des l'entree. */
  { const bw=document.querySelector(".board-wrap"); if(bw)bw.classList.remove("hide"); }
  if(typeof majLayoutSolo==="function")majLayoutSolo();
  $("evalwrap").classList.add("hide");
  $("clockTop").classList.add("hide");$("clockBottom").classList.add("hide");
  $("coordHud").classList.add("hide");
  renderCoordHud();
  $("coordBest").textContent=prog.coordBest||0;
  /* Les finales ont demenage dans Exercices (voir refreshCurrentMode et
     setMode("puzzles") dans ui.js), et ont depuis leur propre ecran dans
     le menu a 5 cartes (2026-09-03) : elles ne vivent plus ici. Ce bloc
     appelait auparavant startEndgame("kq") a chaque arrivee sur Defis,
     ce qui ecrasait silencieusement l'echiquier partage avec une
     position Dame+Roi generee au hasard, sans aucune puce ni statut
     visible pour l'expliquer. On ne touche plus a l'echiquier ici (ni
     startEndgame, ni reassignation de game) : il garde son dernier
     contenu jusqu'a ce que Sprint ou Coordonnees le remplacent
     explicitement au demarrage. render() reste necessaire quand Defis
     est le tout premier ecran visite dans la session (avant Jouer ou
     Resoudre) : sans lui, l'echiquier serait construit mais jamais
     peint. */
  render();
}});

/* clics du plateau : router vers l'entraînement, et ignorer le clic issu d'un glisser */
const baseOnSquare=onSquare;
onSquare=function(e){
  if(suppressClick)return;
  /* Un Chang Sprint lance depuis Defis tourne avec mode==="train" : sans ce
     garde, les clics partaient vers handleTrainClick, qui gere les finales et
     les coordonnees, et l'exercice ne passait jamais au suivant. Le sprint
     prime donc sur l'onglet courant. */
  if(mode==="train"&&!(typeof rush!=="undefined"&&rush)){
    const i=Array.prototype.indexOf.call(boardEl.children,e.currentTarget);
    handleTrainClick(idxToSq(i));
    return;
  }
  baseOnSquare(e);
};
buildBoard();

/* le plateau vide du drill de coordonnées */
const baseRender2=render;
render=function(){
  baseRender2();
  if(coord){
    for(const p of boardEl.querySelectorAll(".piece"))p.remove();
    for(const c of boardEl.querySelectorAll(".co"))c.remove();
  }
};

/* ==========================================================
   PREFERENCES : themes d'echiquier, annonces, clavier
   ==========================================================
   Deux reglages, tous deux enregistres sur l'appareil :
   - la couleur du damier, posee en attribut data-board sur <html>
   - les annonces aux lecteurs d'ecran, desactivees par defaut

   Les annonces sont volontairement en opt-in. Une zone aria-live qui
   parle sans qu'on l'ait demande est penible pour qui utilise un lecteur
   d'ecran sur un site ou il ne s'y attend pas, et inutile pour tous les
   autres. Trois niveaux : rien, les coups seuls, les coups et l'etat.
   ========================================================== */
const BOARD_THEMES=[
  {id:"olive", en:"Olive",  fr:"Olive"},
  {id:"walnut",en:"Walnut", fr:"Noyer"},
  {id:"slate", en:"Slate",  fr:"Ardoise"},
  {id:"ink",   en:"Ink",    fr:"Encre"},
  {id:"moss",  en:"Moss",   fr:"Mousse"}
];
let prefBoard="olive",prefAnnounce="off";
/* Raccourcis a une seule touche (« ? » et « F », 2026-11-21) : actifs tant
   qu'on ne les a pas coupes dans Accessibilite (WCAG 2.1.4). */
let prefTouches=true;

async function loadPrefs(){
  try{
    const r=await window.storage.get("chang64:prefs");
    if(r&&r.value){
      const d=JSON.parse(r.value);
      if(BOARD_THEMES.some(x=>x.id===d.board))prefBoard=d.board;
      if(["off","moves","full"].includes(d.announce))prefAnnounce=d.announce;
      /* Animation activee par defaut : seule une valeur explicitement fausse
         la desactive, pour qu'une preference absente ne la coupe pas. */
      if(typeof d.anim==="boolean")animOn=d.anim;
      /* Sons : meme regle, actives tant qu'on ne les a pas coupes. */
      if(typeof d.son==="boolean")sonOn=d.son;
      if(typeof d.touches==="boolean")prefTouches=d.touches;
    }
  }catch(e){}
  applyBoardTheme();
  appliquerMouvement();
}
/* Reglage "Animations" (2026-11-14) : l'attribut sur <html> coupe tout le
   mouvement CSS (voir html[data-mouvement="calme"] dans template.html), et
   l'echiquier de l'accueil, anime par script, se fige ou repart. */
function appliquerMouvement(){
  document.documentElement.setAttribute("data-mouvement",animOn?"normal":"calme");
  if(!accueilPret)return;
  if(mouvementCalme())figerAccueil();
  else if(accueilFige){accueilFige=false;partieAccueil=null;demarrerAccueil();}
}
async function savePrefs(){
  try{await window.storage.set("chang64:prefs",JSON.stringify({board:prefBoard,announce:prefAnnounce,anim:animOn,son:sonOn,touches:prefTouches}));}catch(e){}
}
function applyBoardTheme(){
  document.documentElement.setAttribute("data-board",prefBoard);
}

/* ---------- annonces ---------- */
let lastAnnounce="";
function announce(msg,level){
  /* Jouer sans voir l'echiquier (sansvoir.js, 2026-12-06) : tout est dit. */
  const niveau=typeof sansVoirActif==="function"&&sansVoirActif()?"full":prefAnnounce;
  if(niveau==="off")return;
  if(level==="status"&&niveau!=="full")return;
  const el=$("srAnnounce");
  if(!el||!msg)return;
  /* un texte identique au precedent n'est pas relu : on force le changement */
  el.textContent = msg===lastAnnounce ? msg+"\u00a0" : msg;
  lastAnnounce=el.textContent;
}
/* Corrige le 2026-09-06 : la rangee etait calculee 1+(s>>4) alors que tout le
   reste du projet utilise 8-(s>>4) -- engine_browser.js l.11 (sqN, la
   reference du moteur) et sqLabel() dans ui.js. Les deux formules sont
   l'image miroir l'une de l'autre et ne coincident pour aucune rangee, donc
   les 64 cases etaient annoncees a l'envers : la tour noire en a8 etait
   annoncee "a1". Mesure avant correction : 0 case sur 64 ou le nom accessible
   et l'annonce concordaient. Ne pas "simplifier" en 1+(s>>4) : c'est la
   numerotation interne du damier 0x88, pas le nom lu par un humain. */
const SQ_NAMES=(()=>{
  const o={};
  for(let s=0;s<128;s++){
    if(s&0x88)continue;
    o[s]="abcdefgh"[s&7]+(8-(s>>4));
  }
  return o;
})();
function sqName(s){return SQ_NAMES[s]||"";}
/* Noms des pieces de chaque langue : GRAMMAIRE (grammaire.js), depuis le
   2026-10-25. */
function pieceWord(ch){return GRAMMAIRE.mot(LANG,ch);}
/* "tour" et "dame" sont feminins, les quatre autres pieces masculines : sans
   cet accord, une annonce disait "tour blanc en h1" et "dame noir en d8"
   (2026-09-05). Ce n'est pas un detail de style pour un lecteur d'ecran,
   c'est la seule information qu'il prononce a voix haute. */
function sideWord(ch,isWhite){return GRAMMAIRE.couleur(LANG,ch,isWhite);}

/* ---------- navigation clavier sur l'echiquier ----------
   Une seule case est atteignable a la tabulation (tabindex roulant) :
   sans cela, traverser l'echiquier demanderait 64 pressions de Tab.
   Une fois dedans, les fleches deplacent le curseur case par case. */
let kbdIdx=56;   /* a1 : la case que buildBoard rend atteignable au Tab */
function boardCells(){return boardEl?boardEl.children:[];}
function setRoving(i){
  const cells=boardCells();
  if(!cells.length)return;
  i=Math.max(0,Math.min(63,i));
  for(let k=0;k<cells.length;k++)cells[k].tabIndex = k===i?0:-1;
  kbdIdx=i;
}
/* Plus d'annonce de case dans la region live (2026-09-06).
   Deux fonctions decrivaient la meme case et avaient fini par se contredire :
   sqLabel() posait le nom accessible que le lecteur d'ecran lit quand le
   focus arrive sur la case, announceCell() ecrivait sa propre phrase dans la
   region live. Une fois les deux remises d'accord, le defaut restant sautait
   aux yeux : elles disaient exactement la meme chose, donc l'utilisateur
   l'entendait deux fois.
   On garde le nom accessible et on retire l'annonce. Le focus est le bon
   canal ici : la navigation aux fleches n'existe que quand une case a le
   focus (voir le gestionnaire keydown plus bas, qui exige que e.target soit
   une case), donc le lecteur d'ecran annonce forcement le nom au moment ou
   le curseur bouge. La region live n'ajoutait rien.
   Elle reste utilisee pour ce que le focus ne dit jamais : les coups joues,
   le statut de la partie, l'annulation d'une selection. Le reglage
   "Annonces aux lecteurs d'ecran" continue donc de servir.
   Une case vide n'est plus dite "case vide e6" mais "e6", ce qui reste sans
   ambiguite : une case occupee nomme toujours sa piece. */
function focusCell(i){
  setRoving(i);
  const c=boardCells()[i];
  if(c)c.focus();
}
/* Le curseur de l'echiquier n'existe que pour qui y arrive au clavier
   (2026-11-24, remarque d'Alexandre : « je ne peux toujours pas naviguer au
   clavier dans le bandeau des coups […] Accessibilite oui mais pas au
   detriment des joueurs valides »). Une case cliquee a la souris recoit le
   focus (tabindex) : avant, les fleches deplacaient alors un curseur invisible
   au lieu de parcourir les coups, comme sur Chess.com et Lichess. Desormais :
   arrivee a la souris ou au doigt, les fleches parcourent les coups ; arrivee
   par Tab (ou Entree / Espace sur une case), elles deplacent le curseur. */
let curseurPlateau=true;
if(typeof boardEl!=="undefined"&&boardEl){
  boardEl.addEventListener("pointerdown",()=>{curseurPlateau=false;},true);
  boardEl.addEventListener("keydown",e=>{
    const cells=boardCells();
    if(!cells.length)return;
    let i=Array.prototype.indexOf.call(cells,e.target);
    if(i<0)return;
    if(e.key==="Enter"||e.key===" ")curseurPlateau=true;
    if(!curseurPlateau&&/^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(e.key)){
      /* La case perd le focus : le contour du curseur n'apparait pas, et les
         touches suivantes vont droit au bandeau des coups (ui2.js). */
      try{e.target.blur();}catch(err){}
      return;
    }
    let n=null;
    switch(e.key){
      case "ArrowRight": n=(i%8===7)?i:i+1; break;
      case "ArrowLeft":  n=(i%8===0)?i:i-1; break;
      case "ArrowUp":    n=(i<8)?i:i-8;     break;
      case "ArrowDown":  n=(i>55)?i:i+8;    break;
      case "Home":       n=i-(i%8);         break;
      case "End":        n=i-(i%8)+7;       break;
      case "PageUp":     n=i%8;             break;
      case "PageDown":   n=56+(i%8);        break;
      case "Escape":
        if(typeof selected!=="undefined"&&selected>=0){
          e.preventDefault();
          selected=-1;
          try{render();}catch(err){}
          announce(t("selection cleared"),"cell");
        }
        return;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();   /* ne pas declencher la navigation dans la partie */
    focusCell(n);
  });
  boardEl.addEventListener("focusin",e=>{
    const i=Array.prototype.indexOf.call(boardCells(),e.target);
    if(i>=0)setRoving(i);
    /* Focus venu du clavier (Tab) ou d'un appel du code : le curseur sert. */
    if(document.documentElement.dataset.saisie!=="pointeur")curseurPlateau=true;
  });
}
/* Le tabindex roulant est pose directement dans buildBoard (ui.js) : une
   surcharge ici ne fonctionnerait pas, buildBoard etant une declaration de
   fonction dont les appels internes ne passent pas par la reassignation. */

/* ---------- avertissement de stockage ---------- */
/* Pose ici et pas dans ui.js : le texte doit passer par t(), qui vit dans
   i18n.js, et suivre un changement de langue comme le reste de l'interface.
   collectI18n() ne peut pas s'en charger, l'element etant vide au chargement
   et rempli seulement si le stockage lache. */
function majAvertissementStockage(){
  const el=$("storageWarn");
  if(!el)return;
  if(!window.storageMemoireSeule){el.classList.add("hide");el.textContent="";return;}
  el.textContent=t("This browser isn't keeping your progress: it will be lost when you close the tab. Private browsing or a full storage can cause this.");
  el.classList.remove("hide");
}
window.addEventListener("chang64:stockage-memoire",majAvertissementStockage);
majAvertissementStockage();
/* Retraduit avec le reste quand la langue change. */
if(typeof applyI18n==="function"){
  const baseApply=applyI18n;
  applyI18n=function(){baseApply.apply(this,arguments);majAvertissementStockage();};
}

/* ---------- annonce des coups joues ---------- */
if(typeof playUser==="function"){
  const basePlayUser3=playUser;
  playUser=function(m){
    basePlayUser3(m);
    try{
      const san=sanList&&sanList.length?sanList[sanList.length-1]:"";
      /* En toutes lettres (2026-12-06) : « Cavalier prend e5, echec ». */
      if(san)announce(t("You: {move}",{move:sanEnMots(san)}),"move");
    }catch(e){}
  };
}
if(typeof botMove==="function"){
  const baseBotMove3=botMove;
  botMove=function(){
    const before=(typeof sanList!=="undefined"&&sanList)?sanList.length:0;
    baseBotMove3.apply(this,arguments);
    try{
      if(sanList&&sanList.length>before){
        const san=sanList[sanList.length-1];
        /* L'echec et le mat sont dits avec le coup, en toutes lettres
           (2026-12-06) : une seconde annonce juste derriere remplacait la
           premiere avant qu'elle soit lue. */
        announce(t("Opponent: {move}",{move:sanEnMots(san)}),"move");
      }
    }catch(e){}
  };
}

/* ---------- contour de focus : au clavier seulement (2026-11-22) ----------
   Le contour cuivre qui entoure un bouton est le repere de qui navigue au
   clavier. Quand une fenetre donne elle-meme le focus a son bouton principal
   juste apres un clic, le navigateur peut l'entourer aussi : on note donc le
   dernier moyen de saisie sur <html>, et la feuille de style retire le
   contour apres un clic ou un appui (voir html[data-saisie="pointeur"]). */
{
  const racine=document.documentElement;
  document.addEventListener("keydown",e=>{if(!/^(Shift|Control|Alt|Meta)$/.test(e.key))racine.dataset.saisie="clavier";},true);
  for(const ev of ["pointerdown","mousedown","touchstart"])
    document.addEventListener(ev,()=>{racine.dataset.saisie="pointeur";},{capture:true,passive:true});
}

/* ---------- raccourcis clavier de l'ecran de partie (2026-11-21) ----------
   Une seule liste, pour la fenetre « Raccourcis clavier » (lien « Clavier »
   sous l'echiquier, touche « ? ») et pour la section Accessibilite. Les
   touches elles-memes sont ecoutees dans ui2.js. Le nom d'une touche se
   traduit par une cle a part ("Home (key)") : « Home » seul veut deja dire
   « Accueil ». */
/* La convention de tout le site, dite en tete de l'aide (2026-11-22, question
   d'Alexandre) : Tab passe d'un bouton au suivant, Entree ou Espace l'active. */
const RACCOURCIS_NAV=[
  [["Tab"],"Move from one button to the next"],
  [["Enter","Space"],"Press the selected button"]
];
const RACCOURCIS=[
  [["←","→"],"Previous move, next move"],
  [["↑","Home"],"Start of the game"],
  [["↓","End"],"Current position"],
  [["Esc"],"Back to the game"],
  [["F"],"Flip the board",true],
  [["?"],"Show this list",true]
];
/* Sur l'echiquier (2026-11-24, demande d'Alexandre) : les touches de la
   grille, sous la meme forme que les autres listes (une touche par case
   <kbd>), au lieu d'une phrase ou elles etaient seulement en gras. */
const RACCOURCIS_ECHIQUIER=[
  [["←","→","↑","↓"],"Move the cursor from square to square"],
  [["Enter","Space"],"Pick a piece, then its destination square"],
  [["Esc"],"Clear the selection"],
  [["Home","End"],"Go to the edge of the rank"],
  [["Page Up","Page Down"],"Go to the ends of the file"]
];
function toucheNom(k){const s=t(k+" (key)");return s===k+" (key)"?k:s;}
/* quoi : "nav" (Tab, Entree, Espace), "partie" (les touches de la partie), ou
   rien pour les deux a la suite. */
function clavierListeHtml(quoi){
  const l=quoi==="nav"?RACCOURCIS_NAV:quoi==="partie"?RACCOURCIS:quoi==="echiquier"?RACCOURCIS_ECHIQUIER:RACCOURCIS_NAV.concat(RACCOURCIS);
  return '<dl class="clavier-liste" data-sans-figurines>'+l.filter(r=>!r[2]||prefTouches).map(r=>
    "<div><dt>"+r[0].map(k=>"<kbd>"+echapper(toucheNom(k))+"</kbd>").join("")+"</dt><dd>"+echapper(t(r[1]))+"</dd></div>").join("")+"</dl>";
}
/* Fenetre qui informe : le modele commun (medaille gravee, petit titre,
   titre, texte, filet, bouton), dans la fenetre partagee de duel.js. */
function clavierOuvrir(){
  const r=$("duel");
  if(!r||typeof duelOuvrir!=="function"||!r.hidden)return;
  duelOuvrir(duelMedaille("_clavier")+'<p class="bilan-entete">'+echapper(t("Keyboard"))+'</p><h2 id="duelTitre">'+echapper(t("Keyboard shortcuts"))+"</h2>"+
    '<p class="bilan-sous">'+echapper(t("During a game and in review. The clock keeps running while you look at an earlier move."))+"</p>"+
    clavierListeHtml()+
    '<p class="clavier-note">'+echapper(t("When the cursor is on the board, the arrows move it from square to square."))+"</p>"+
    DUEL_FILET+'<div class="duel-boutons"><button type="button" class="btn primary" data-duel-fermer data-duel-premier>'+echapper(t("Close"))+"</button></div>");
  /* La fenetre partagee s'appelle « Défier un ami » pour un lecteur d'ecran :
     on lui donne le bon nom le temps qu'elle montre cette liste. */
  const avant=r.getAttribute("aria-label");
  r.setAttribute("aria-label",t("Keyboard shortcuts"));
  if(typeof MutationObserver==="function"){
    const mo=new MutationObserver(()=>{
      if(!r.hidden&&r.querySelector(".clavier-liste"))return;
      if(avant!==null)r.setAttribute("aria-label",avant);
      mo.disconnect();
    });
    mo.observe(r,{attributes:true,attributeFilter:["hidden"],childList:true,subtree:true});
  }
}
if($("btnClavier"))$("btnClavier").onclick=clavierOuvrir;

/* ---------- interface des preferences ---------- */
function renderPrefs(){
  const set=(id,txt)=>{const e=$(id);if(e)e.textContent=txt;};
  set("prefsTitle",t("Preferences"));
  set("prefsSub",t("Kept on this device. Nothing is sent anywhere."));
  set("prefsBoardLabel",t("Board colours"));
  set("accessibilite",t("Accessibility"));
  set("prefsA11yIntro",t("Two settings, to play without a mouse and to have the game read aloud."));
  set("prefsA11yLabel",t("Screen reader announcements"));
  set("prefsA11yNote",t("Off by default. Once on, moves and game state are read aloud by your screen reader."));
  set("prefsKbdLabel",t("Keyboard"));
  set("prefsTouchesLabel",t("Single-key shortcuts"));
  set("prefsTouchesNote",t("The ? and F keys. Turn them off if they get in the way of your screen reader or voice control."));
  set("footAccess",t("Accessibility"));
  set("footPrefs",t("Preferences"));

  const box=$("boardThemes");
  if(box){
    poserHtml(box,"");
    for(const th of BOARD_THEMES){
      const b=document.createElement("button");
      b.className="chip";
      b.type="button";
      b.setAttribute("role","radio");
      /* aria-checked seul, comme segAnnounce : aria-pressed n'est pas valide
         sur role="radio". Le style suit desormais les deux attributs (voir
         .chip[aria-checked] dans la feuille), donc plus rien n'oblige a
         porter le doublon. */
      b.setAttribute("aria-checked",String(th.id===prefBoard));
      b.textContent=t(th.en);
      b.onclick=()=>{
        prefBoard=th.id;applyBoardTheme();savePrefs();renderPrefs();
        announce(t("Board {name}",{name:t(th.en)}),"cell");
      };
      box.appendChild(b);
    }
  }
  const prev=$("themePreview");
  if(prev&&!prev.childElementCount){
    for(let r=0;r<4;r++)for(let f=0;f<8;f++){
      const i=document.createElement("i");
      i.className=((r+f)%2===0)?"l":"d";
      prev.appendChild(i);
    }
  }
  const segA=$("segAnim");
  if(segA){
    /* "Animations" est au pluriel depuis le 2026-11-14 : cles a part
       ("Activees" en francais), comme pour les sons. Une langue sans ces
       cles retombe sur "On"/"Off". */
    const tAnim=k=>{const s=t(k+" (animations)");return s===k+" (animations)"?t(k):s;};
    const lab={on:tAnim("On"),off:tAnim("Off")};
    poserHtml(segA,"");
    for(const v of ["on","off"]){
      const b=document.createElement("button");
      b.type="button";
      b.setAttribute("data-v",v);
      b.setAttribute("role","radio");
      const actif=(v==="on")===animOn;
      /* Idem : aria-checked seul sur un role="radio". */
      b.setAttribute("aria-checked",String(actif));
      b.textContent=lab[v];
      b.onclick=()=>{animOn=(v==="on");savePrefs();appliquerMouvement();renderPrefs();};
      segA.appendChild(b);
    }
  }
  const segS=$("segSon");
  if(segS){
    /* "On"/"Off" sont traduits au feminin pour l'animation ("Activee") :
       les sons ont leurs cles a part ("Actives" en francais). Une langue
       sans ces cles, l'anglais compris, retombe sur "On"/"Off". */
    const tSon=k=>{const s=t(k+" (sounds)");return s===k+" (sounds)"?t(k):s;};
    const lab={on:tSon("On"),off:tSon("Off")};
    poserHtml(segS,"");
    for(const v of ["on","off"]){
      const b=document.createElement("button");
      b.type="button";
      b.setAttribute("data-v",v);
      b.setAttribute("role","radio");
      b.setAttribute("aria-checked",String((v==="on")===sonOn));
      b.textContent=lab[v];
      /* En les activant, on fait entendre un coup : le reglage se verifie
         a l'oreille. Le clic a deja reveille le contexte audio. */
      b.onclick=()=>{sonOn=(v==="on");savePrefs();renderPrefs();if(sonOn){SON.reveiller();SON.coup(null,0);}else SON.couper();};
      segS.appendChild(b);
    }
  }
  const seg=$("segAnnounce");
  if(seg){
    /* "Off" vaut ici "Aucune" en francais, pas "Desactivee" comme pour
       l'animation : cle a part, avec son contexte. */
    const labels={off:t("Off (announcements)"),moves:t("Moves"),full:t("Moves and status")};
    poserHtml(seg,"");
    for(const v of ["off","moves","full"]){
      const b=document.createElement("button");
      b.type="button";
      b.setAttribute("data-v",v);
      b.setAttribute("role","radio");
      /* aria-checked seul (2026-09-06) : aria-pressed n'est pas valide sur
         role="radio", il appartient au patron bouton bascule. Les porter tous
         les deux fait annoncer deux etats concurrents pour un seul controle
         par certains lecteurs d'ecran. Le groupe est bien un radiogroup, voir
         le conteneur segAnnounce dans le gabarit. */
      b.setAttribute("aria-checked",String(v===prefAnnounce));
      b.textContent=labels[v];
      b.onclick=()=>{
        prefAnnounce=v;savePrefs();renderPrefs();
        if(v!=="off")announce(t("Announcements on"),"cell");
      };
      seg.appendChild(b);
    }
  }
  const segT=$("segTouches");
  if(segT){
    /* « Raccourcis » est au masculin pluriel, comme « Sons » : memes cles. */
    const tT=k=>{const s=t(k+" (sounds)");return s===k+" (sounds)"?t(k):s;};
    poserHtml(segT,"");
    for(const v of ["on","off"]){
      const b=document.createElement("button");
      b.type="button";
      b.setAttribute("data-v",v);
      b.setAttribute("role","radio");
      b.setAttribute("aria-checked",String((v==="on")===prefTouches));
      b.textContent=tT(v==="on"?"On":"Off");
      b.onclick=()=>{prefTouches=(v==="on");savePrefs();renderPrefs();};
      segT.appendChild(b);
    }
  }
  const help=$("kbdHelp");
  if(help){
    /* La meme liste que la fenetre « Raccourcis clavier », puis l'usage au
       lecteur d'ecran (2026-11-21). */
    poserHtml(help,clavierListeHtml("nav")+"<p>"+echapper(t("On the board:"))+"</p>"+clavierListeHtml("echiquier")+
      "<p>"+echapper(t("During a game or in review, the keys step through the moves, unless the cursor is on the board:"))+"</p>"+clavierListeHtml("partie")+
      "<p>"+echapper(t("With a screen reader, turn on the announcements above: each move you step to is read aloud, with its number, its piece and its square."))+"</p>");
  }
}
if($("homeStartBtn"))$("homeStartBtn").onclick=()=>setMode("puzzles");
/* « Toutes mes statistiques » : le menu, ouvert sur ses statistiques. */
if($("homeStatsBtn"))$("homeStatsBtn").onclick=()=>{if(typeof menuOuvrir==="function"){menuOuvrir();menuVue("stats");}};
if($("footPrefs"))$("footPrefs").onclick=()=>{setMode("prefs");goTop();};
/* Lien dedie : "Preferences" est trop generique pour qui cherche des reglages
   d'accessibilite. Le second lien mene au meme panneau mais amene directement
   a la section, et lui donne le focus pour les lecteurs d'ecran. */
if($("footAccess"))$("footAccess").onclick=()=>{
  setMode("prefs");
  goToSection("accessibilite");   /* meme mecanique que les autres sections */
};
loadPrefs();

/* ==========================================================
   BULLES D'INFO PEDAGOGIQUES
   ========================================================== */
/* Gestionnaire delegue unique : chaque bulle est un simple couple bouton
   (.info-tip, aria-controls -> id du texte) + texte (.info-tip-pop, cache
   par defaut). Pas de re-branchement necessaire quand un panneau est
   recree ou reaffiche dynamiquement (Entre amis, banniere de reprise...),
   puisque la delegation se fait sur le document entier. Une seule bulle
   ouverte a la fois, pour rester discret : en ouvrir une referme les
   autres. */
function closeAllInfoTips(){
  document.querySelectorAll(".info-tip-pop:not(.hide)").forEach(p=>p.classList.add("hide"));
  document.querySelectorAll('.info-tip[aria-expanded="true"]').forEach(b=>b.setAttribute("aria-expanded","false"));
}
document.addEventListener("click",e=>{
  const btn=e.target.closest(".info-tip");
  if(btn){
    const pop=document.getElementById(btn.getAttribute("aria-controls"));
    if(!pop)return;
    const willOpen=pop.classList.contains("hide");
    closeAllInfoTips();
    if(willOpen){pop.classList.remove("hide");btn.setAttribute("aria-expanded","true");}
    return;
  }
  if(!e.target.closest(".info-tip-pop"))closeAllInfoTips();
});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAllInfoTips();});

/* ==========================================================
   EDITEUR DE POSITION (onglet Analyse)
   ========================================================== */
/* Reutilise directement la variable globale "game" (comme Jouer et Entre
   amis), pas un objet dedie : render(), pieceSVG() et le reste du rendu du
   plateau partage n'ont donc rien de nouveau a apprendre. editGame/
   editGameTurn memorisent la composition en cours quand on quitte l'onglet,
   sur le meme principe que mainGame pour Jouer -- sinon revenir sur Analyse
   apres un detour par Exercices ou Entre amis effacerait la position. */
let editTool=null,editTurnVal="w",editGame=null,editGameTurn="w";
/* Glisser-depose : etat de bas niveau, voir la section dediee plus bas
   (apres editRenderPalette) pour le detail de la mecanique. */
let editDrag=null,editDragJustHappened=false;
const EDIT_DRAG_THRESHOLD=6;
const EDIT_ORDER=["k","q","r","b","n","p"];
function editPieceName(sym){
  const names={k:t("King"),q:t("Queen"),r:t("Rook"),b:t("Bishop"),n:t("Knight"),p:t("Pawn")};
  return names[sym]||sym;
}
function editRenderPalette(){
  for(const color of ["w","b"]){
    const el=$(color==="w"?"editPalWhite":"editPalBlack"); if(!el)continue;
    poserHtml(el,"");
    for(const sym of EDIT_ORDER){
      const b=document.createElement("button");
      b.type="button";
      poserHtml(b,pieceSVG(sym,color));
      b.setAttribute("aria-pressed","false");
      b.setAttribute("aria-label",editPieceName(sym)+" ("+(color==="w"?t("White"):t("Black"))+")");
      b.onclick=()=>selectEditTool(sym,color);
      b.addEventListener("pointerdown",ev=>{
        if(typeof editPointerDown==="function")editPointerDown(ev,{source:"palette",tool:{t:sym,c:color}});
      });
      el.appendChild(b);
    }
  }
}
function selectEditTool(sym,color){
  editTool={t:sym,c:color};
  document.querySelectorAll(".editpal button").forEach(b=>b.setAttribute("aria-pressed","false"));
  const idx=EDIT_ORDER.indexOf(sym);
  const el=$(color==="w"?"editPalWhite":"editPalBlack");
  if(el&&el.children[idx])el.children[idx].setAttribute("aria-pressed","true");
}
function handleEditorClick(sq){
  /* Le "click" natif qui suit un vrai glissement (voir la mecanique de
     glisser-depose plus bas) est ignore ici : le glissement a deja tout
     fait, ce clic fantome ne doit rien refaire par-dessus. */
  if(editDragJustHappened){editDragJustHappened=false;return;}
  /* Taper une case deja occupee la vide, quel que soit l'outil en main :
     c'est le geste le plus naturel pour corriger une position, et evite un
     bouton "gomme" separe. Sinon, poser la piece choisie dans la palette.
     Exception : le roi ne peut jamais etre retire, seulement deplace --
     une position sans roi n'a pas de sens et bloquait "Jouer"/"Analyser"
     de toute facon ; autant l'empecher a la source plutot que de laisser
     l'utilisateur decouvrir le blocage apres coup. */
  if(game.board[sq]){
    const p=game.board[sq];
    if(pT(p)===K)return;
    game.board[sq]=0;
    editRefresh();
    return;
  }
  if(!editTool)return;
  const ty=FSYM[editTool.t],c=editTool.c==="w"?W:B;
  if(ty===K&&game.kingSq[c]>=0&&game.kingSq[c]!==sq)game.board[game.kingSq[c]]=0;
  if(ty===K)game.kingSq[c]=sq;
  game.board[sq]=mk(ty,c);
  editRefresh();
}
/* Droits au roque deduits de la position plutot que geres a la main : roi
   et tour encore sur leurs cases d'origine. Une seule case pour le concept
   "prise en passant" existe cote moteur, mais l'editeur ne la propose pas
   (cas rare, complexite disproportionnee pour ce que ca apporte ici). */
function editCastling(){
  let c=0;
  if(game.board[nSq("e1")]===mk(K,W)){
    if(game.board[nSq("h1")]===mk(R,W))c|=CWK;
    if(game.board[nSq("a1")]===mk(R,W))c|=CWQ;
  }
  if(game.board[nSq("e8")]===mk(K,B)){
    if(game.board[nSq("h8")]===mk(R,B))c|=CBK;
    if(game.board[nSq("a8")]===mk(R,B))c|=CBQ;
  }
  return c;
}
function editRefresh(){
  game.turn=editTurnVal==="b"?B:W;
  game.castling=editCastling();
  game.ep=-1;game.half=0;game.full=1;
  legalCache=[];selected=-1;
  render();
  const out=$("editFenOut"); if(out)out.value=game.fen();
  const kw=game.kingSq[W]>=0,kb=game.kingSq[B]>=0,ok=kw&&kb;
  const msg=$("editMsg");
  if(msg)msg.textContent=ok?"":(!kw&&!kb?t("Place a king for each side."):!kw?t("Place a white king."):t("Place a black king."));
  const pb=$("editPlay"); if(pb)pb.disabled=!ok;
}
function editSyncTurnSeg(){
  const seg=$("editTurnSeg"); if(!seg)return;
  for(const x of seg.children)x.setAttribute("aria-pressed",x.dataset.v===editTurnVal);
}
editRenderPalette();
{ const seg=$("editTurnSeg");
  if(seg)for(const b of seg.children)b.onclick=()=>{editTurnVal=b.dataset.v;editSyncTurnSeg();editRefresh();};
}
if($("editStart"))$("editStart").onclick=()=>{
  game=new Game();editTurnVal="w";editSyncTurnSeg();editRefresh();
};
if($("editClear"))$("editClear").onclick=()=>{
  /* Les rois restent sur leurs cases de depart plutot qu'un echiquier
     totalement vide : ce sont les seules pieces qu'une position ne peut
     jamais ne pas avoir, autant eviter l'aller-retour "vider puis
     reposer les deux rois a la main" a chaque fois. */
  game=new Game("4k3/8/8/8/8/8/8/4K3 w - - 0 1");editTurnVal="w";editSyncTurnSeg();editRefresh();
};
if($("editFenCopy"))$("editFenCopy").onclick=()=>{
  copyText($("editFenOut").value);
  const msg=$("editMsg"); if(msg)msg.textContent=t("FEN copied to the clipboard.");
};
if($("editFenLoad"))$("editFenLoad").onclick=()=>{
  const v=$("editFenIn").value.trim(); if(!v)return;
  let g=null;
  try{g=new Game(v);}catch(e){g=null;}
  if(!g||g.kingSq[W]<0||g.kingSq[B]<0){
    const msg=$("editMsg"); if(msg)msg.textContent=t("Each side needs exactly one king.");
    return;
  }
  game=g;editTurnVal=game.turn===B?"b":"w";editSyncTurnSeg();
  $("editFenIn").value="";
  editRefresh();
};
/* pendingStartFen : consomme par newGame() (ui.js) pour demarrer une partie
   depuis cette position plutot que depuis le depart standard, sans changer
   la signature de newGame() (appelee sans argument partout ailleurs). */
/* La force de l'ordinateur, choisie depuis Analyser (27/11) : les cinq
   boutons de Contre l'ordinateur recopies (noms traduits, Elo), lies au meme
   botLevel ; « S'adapter a mon niveau » se regle dans Contre l'ordinateur. */
function editForceSync(){
  const r=$("editLevel");if(!r)return;
  for(const b of r.children)b.setAttribute("aria-pressed",String(botLevel!==NIVEAU_MESURE&&+b.dataset.v===botLevel));
  /* La force choisie reste visible dans la rangee, comme dans Contre l'ordinateur. */
  const actif=r.querySelector('[aria-pressed="true"]');
  if(actif&&r.clientWidth&&(actif.offsetLeft<r.scrollLeft||actif.offsetLeft+actif.offsetWidth>r.scrollLeft+r.clientWidth))
    r.scrollLeft=Math.max(0,actif.offsetLeft-(r.clientWidth-actif.offsetWidth)/2);
  if(typeof defileMaj==="function"&&r.parentNode)defileMaj(r.parentNode);
}
function editForceRemplir(){
  const r=$("editLevel"),src=$("segLevel");if(!r||!src)return;
  poserHtml(r,src.innerHTML);
  for(const b of r.children){b.type="button";b.setAttribute("aria-pressed","false");}
  editForceSync();
  if(typeof defileBrancher==="function")defileBrancher(r);
}
if($("editLevel")){
  editForceRemplir();
  $("editLevel").addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    botLevel=+b.dataset.v;eloPartieFixe=null;
    if(typeof syncForce==="function")syncForce();
    editForceSync();
  });
  /* Un changement fait dans Contre l'ordinateur se retrouve ici. */
  const av=syncForce;syncForce=function(){const r=av.apply(this,arguments);editForceSync();return r;};
}
if($("editPlay"))$("editPlay").onclick=()=>{
  if(game.kingSq[W]<0||game.kingSq[B]<0)return;
  pendingStartFen=game.fen();
  pendingNoClock=true;
  myColor=editTurnVal==="b"?B:W;
  colorMode=myColor===W?"w":"b";
  skipReady=true;
  setMode("play",{fresh:true});
  /* La partie nait depuis l'editeur : on reste visuellement sur l'onglet
     Analyser plutot que de faire sauter la barre sur "Jouer" -- seule la
     surbrillance change, le contenu affiche est bien celui du mode Jouer. */
  const tp=$("tab-play"),te=$("tab-edit");
  markTab(tp,false);
  markTab($("tab-jouer"),false);
  markTab(te,true);
};

/* L'editeur de position (2026-11-28, registre des ecrans, aiguillage.js).
   habille "tout" depuis le 2026-11-18 : sans data-mode, la mise en page
   gardait le mode de l'onglet d'avant (taille d'echiquier et marges de
   Resoudre ou de Jouer, selon d'ou l'on venait).
   fermer : la position composee est gardee pour le retour, sauf vers
   l'exploration, qui la fige elle-meme (ouvrirExploration).
   Le bandeau de fin (partie finie, sprint ou coordonnees arretes par
   l'arrivee ici) est masque : il restait pose sur l'editeur (corrige le
   2026-11-29, accord d'Alexandre).
   L'onglet Analyser ouvre son menu de trois cartes (parties.js, 2026-11-29). */
ecranDeclarer("edit",{onglets:["tab-edit"],blocs:["pane-edit","editIntro"],plateau:true,libere:true,
  fermer(vers){if(vers!=="analyse"&&game){editGame=game;editGameTurn=editTurnVal;}},
  ouvrir(){
    { const rb=$("resultBanner"); if(rb)rb.classList.add("hide"); }
  /* Meme garde-fou que pour Train (voir plus haut) : sans lui, arriver
     ici depuis l'ecran de reglages de Jouer (plateau cache tant que la
     partie n'a pas demarre) laissait l'editeur sans echiquier du tout. */
  { const bw=document.querySelector(".board-wrap"); if(bw)bw.classList.remove("hide"); }
  if(typeof majLayoutSolo==="function")majLayoutSolo();
  $("evalwrap").classList.add("hide");
  $("clockTop").classList.add("hide");$("clockBottom").classList.add("hide");
  /* 2026-11-22 (retour d'Alexandre) : le bouton de retournement reste en
     bas a droite de l'echiquier, comme partout ailleurs, a cote de la roue
     dentee des reglages rapides. Il montait auparavant dans la bande
     « Editeur de position », pour ne pas occuper une ligne a lui seul : ce
     n'est plus le cas depuis que la roue dentee l'accompagne. */
  { const bt=$("boardTools"),fb=$("btnFlip"); if(bt&&fb){ if(fb.parentElement!==bt)bt.appendChild(fb); fb.hidden=false; bt.classList.remove("hide"); } }
  { const nr=$("navRow"); if(nr)nr.classList.add("hide"); }
  game=editGame||new Game();
  editTurnVal=editGame?editGameTurn:"w";
  editGame=null;
  editSyncTurnSeg();
  editRefresh();
  if(typeof editForceSync==="function")requestAnimationFrame(editForceSync);
}});
if($("tab-edit"))$("tab-edit").onclick=()=>{setMode("analyser");goTop();};

/* ==========================================================
   MODE ANALYSE (exploration libre depuis l'editeur de position)
   ========================================================== */
/* Contrairement a Jouer, les deux camps sont deplacables (pas de bot, pas
   de camp attribue) : on explore une ligne pour la comprendre, pas pour
   affronter quelqu'un. La jauge d'evaluation et le meilleur coup sont donc
   affiches en direct des le premier coup -- Jouer les masque expres tant
   que la partie n'est pas finie ("pas d'aide du moteur pendant que tu
   joues"), une regle qui n'a pas de sens ici puisqu'il n'y a personne a
   affronter. */
let analyseUci=[],analysePly=null,analyseStartFen=null,analyseEvalCache=null,analyseEvalToken=0;
function handleAnalyseClick(sq){
  if(!legalCache.length||game.isDraw())return;
  const p=game.board[sq];
  if(selected>=0){
    const r=pickMove(selected,sq);
    if(r){
      marks={};
      if(r.promo){askPromo(r.promo,m=>playAnalyseMove(m));selected=-1;render();return;}
      playAnalyseMove(r.move);return;
    }
  }
  if(p&&pC(p)===game.turn){selected=sq;marks={};} else selected=-1;
  render();
}
function playAnalyseMove(m){
  /* Rejouer un coup depuis une position anterieure (apres avoir navigue en
     arriere dans le bandeau) ecrase la suite deja exploree : meme principe
     qu'un logiciel d'analyse classique, une seule ligne a la fois, pas un
     arbre de variantes complet (hors de portee raisonnable pour cette
     premiere version). */
  if(analysePly!==null&&analysePly<analyseUci.length){sanList.length=analysePly;analyseUci.length=analysePly;}
  analysePly=null;
  sanList.push(game.san(m));
  analyseUci.push(sqN(m.from)+sqN(m.to)+(m.promo?SYM[m.promo]:""));
  game.makeMove(m);lastMove=m;selected=-1;marks={};
  legalCache=game.moves();
  render();
  renderAnalyseNav();
  queueAnalyseEval();
}
function analyseGoto(ply){
  ply=Math.max(0,Math.min(analyseUci.length,ply));
  const g=new Game(analyseStartFen);
  let lm=null;
  for(let i=0;i<ply;i++){
    const mv=g.moves().find(x=>g.uci(x)===analyseUci[i]);
    if(!mv)break;
    g.makeMove(mv);lm=mv;
  }
  game=g;lastMove=lm;selected=-1;marks={};
  legalCache=game.moves();
  analysePly=ply===analyseUci.length?null:ply;
  render();
  renderAnalyseNav();
  queueAnalyseEval();
}
function renderAnalyseNav(){
  const n=analyseUci.length,at=analysePly===null?n:analysePly;
  const row=$("navRow"); if(row)row.classList.remove("hide");
  const el=$("navScroll"); if(!el)return;
  let h='<span class="navchip start'+(at===0?" cur":"")+'" data-ply="0">'+t("Game start")+'</span>';
  for(let i=0;i<sanList.length;i++){
    const cls="navchip"+(i===at-1?" cur":"");
    const num=i%2===0?'<span class="navnum">'+(i/2+1)+'.</span>':"";
    h+='<span class="'+cls+'" data-ply="'+(i+1)+'">'+num+coupHtml(sanList[i],i)+'</span>';
  }
  poserHtml(el,h);
  el.querySelectorAll("[data-ply]").forEach(sp=>{sp.onclick=()=>analyseGoto(+sp.dataset.ply);});
  if(typeof recenterNavChip==="function")recenterNavChip(el);
  if(typeof updateNavScrollHint==="function")updateNavScrollHint();
}
/* Interroge Stockfish (avec repli sur le moteur integre, comme partout
   ailleurs sur le site) pour la position actuellement affichee, qu'elle
   soit la derniere jouee ou une position anterieure consultee dans le
   bandeau. Le jeton evite qu'une reponse tardive d'un coup precedent
   n'ecrase l'affichage d'une position consultee depuis. */
async function queueAnalyseEval(){
  const myToken=++analyseEvalToken;
  const fen=game.fen(),turnAtQuery=game.turn;
  const be=$("analyseBest"); if(be)be.textContent=t("Analysing…");
  let cp=null,mateVal=null,bestUci=null;
  if(typeof sf!=="undefined"&&sf.ready){
    const r=await sfEvalFen(fen,14);
    if(myToken!==analyseEvalToken)return;
    if(r){
      cp=turnAtQuery===W?(r.cp||0):-(r.cp||0);
      mateVal=r.mate==null?null:(turnAtQuery===W?r.mate:-r.mate);
      bestUci=r.best;
    }
  }
  if(cp===null&&mateVal===null){
    const r=search(game,3,300);
    if(myToken!==analyseEvalToken)return;
    cp=turnAtQuery===W?r.score:-r.score;
    bestUci=r.move?game.uci(r.move):null;
  }
  analyseEvalCache={cp:cp||0,cpTrue:cp||0,mate:mateVal};
  if(typeof updateEval==="function")updateEval();
  if(be){
    if(!bestUci)be.textContent="";
    else{
      const mv=game.moves().find(x=>game.uci(x)===bestUci);
      be.textContent=mv?t("Best move: {m}",{m:game.san(mv)}):"";
    }
  }
}
/* Extrait du gestionnaire de "Analyser cette position" le 2026-09-07 : la
   route #fen= (voir applyDeepLink, ui.js) emprunte exactement ce chemin.
   Les deux pieges documentes ci-dessous se seraient reproduits a
   l'identique dans une copie, et personne ne l'aurait vu avant longtemps. */
function ouvrirExploration(){
  if(game.kingSq[W]<0||game.kingSq[B]<0)return false;
  analyseStartFen=game.fen();
  /* editGame/editGameTurn ne sont normalement mis a jour qu'en quittant
     l'onglet Analyse (voir l'extension setMode plus bas) : passer par
     "Analyser cette position" contourne ce chemin, il faut donc les fixer
     ici explicitement. Sans ca, revenir depuis l'exploration affichait soit
     une position perimee (si l'onglet avait deja ete quitte une fois
     avant), soit la position de depart standard par defaut (la toute
     premiere fois), jamais la position reellement composee. */
  /* new Game(analyseStartFen), pas game directement : game est le meme
     objet mutable qui va ensuite recevoir tous les coups de l'exploration
     (game.makeMove() modifie l'instance en place). Y stocker une simple
     reference aurait fait "bouger" editGame avec chaque coup explore au
     lieu de rester fige sur la position de depart. */
  editGame=new Game(analyseStartFen);editGameTurn=editTurnVal;
  sanList=[];analyseUci=[];analysePly=null;lastMove=null;selected=-1;marks={};analyseEvalCache=null;
  setMode("analyse");
  return true;
}
if($("editAnalyse"))$("editAnalyse").onclick=()=>{ouvrirExploration();};
if($("analyseBack"))$("analyseBack").onclick=()=>setMode("edit");


/* L'exploration libre (2026-11-28, registre des ecrans, aiguillage.js).
   L'onglet Analyser reste allume. Pas de data-mode (habille "non") : la mise
   en page reste celle de l'editeur, d'ou l'on vient. Le bandeau de fin est
   masque, comme dans l'editeur. */
ecranDeclarer("analyse",{onglets:["tab-edit"],blocs:["pane-analyse"],plateau:true,habille:"non",libere:true,ouvrir(){
  { const rb=$("resultBanner"); if(rb)rb.classList.add("hide"); }
  /* Meme garde-fou que pour Train/Analyse-editeur (voir plus haut). */
  { const bw=document.querySelector(".board-wrap"); if(bw)bw.classList.remove("hide"); }
  if(typeof majLayoutSolo==="function")majLayoutSolo();
  $("evalwrap").classList.remove("hide");
  $("clockTop").classList.add("hide");$("clockBottom").classList.add("hide");
  { const bt=$("boardTools"); if(bt)bt.classList.remove("hide"); }
  legalCache=game.moves();selected=-1;marks={};
  render();
  renderAnalyseNav();
  queueAnalyseEval();
}});

/* ==========================================================
   GLISSER-DEPOSER DANS L'EDITEUR DE POSITION
   ========================================================== */
/* Pointer Events : un seul jeu d'evenements pour souris/tactile/stylet,
   bien supporte partout. Actif uniquement quand mode==="edit" (verifie a
   l'origine du geste, dans buildBoard() et editRenderPalette() ci-dessus) :
   ne remplace ni ne desactive le systeme de clic classique utilise partout
   ailleurs sur le site (Jouer, Entre amis, exploration Analyser), qui
   continue de fonctionner a l'identique.

   Un simple tap (deplacement sous le seuil) ne fait rien ici : le "click"
   natif qui suit s'execute ensuite normalement, geree par handleEditorClick
   / selectEditTool comme avant. Un vrai glissement (au-dela du seuil) prend
   le relais et, pour une origine "board", court-circuite ensuite ce meme
   clic fantome via editDragJustHappened (sinon le clic qui suit un
   glissement termine sur la case de depart aurait retire la piece qu'on
   vient juste de reposer dessus).

   setPointerCapture sur l'element d'origine garantit que pointermove/up
   continuent d'arriver meme quand le pointeur sort de ses limites -- pas
   besoin d'ecouteurs poses/retires sur document. La case ou la piece
   atterrirait est retrouvee via elementFromPoint sur les coordonnees du
   pointeur, independant de la capture. */
function editCellIndexFromPoint(x,y){
  const el=document.elementFromPoint(x,y);
  const cell=el&&el.closest?el.closest(".sq"):null;
  if(!cell||cell.parentElement!==boardEl)return -1;
  return Array.prototype.indexOf.call(boardEl.children,cell);
}
function editHighlightCellAt(x,y){
  const idx=editCellIndexFromPoint(x,y);
  for(const c of boardEl.children)c.classList.remove("drag-over");
  if(idx>=0)boardEl.children[idx].classList.add("drag-over");
  return idx;
}
function editMakeGhost(sym,color){
  const g=document.createElement("div");
  g.className="edit-ghost";
  poserHtml(g,pieceSVG(sym,color));
  document.body.appendChild(g);
  return g;
}
function editPositionGhost(x,y){
  if(!editDrag||!editDrag.ghost)return;
  editDrag.ghost.style.left=x+"px";
  editDrag.ghost.style.top=y+"px";
}
function editEndDrag(){
  if(editDrag&&editDrag.ghost&&editDrag.ghost.parentNode)editDrag.ghost.parentNode.removeChild(editDrag.ghost);
  for(const c of boardEl.children)c.classList.remove("drag-over","drag-source");
  editDrag=null;
}
/* Ecoute sur window, plus sur la case (2026-11-14) : au doigt, l'echiquier se
   redessine des le premier mouvement (la case passe "sel"), la case d'origine
   est remplacee et perd la capture du pointeur. Le lacher arrivait alors sur
   #board, editPointerUp ne le voyait jamais, et le fantome restait colle a
   l'ecran (signale par Alexandre sur iPhone, page Analyser). window recoit
   le deplacement et le lacher quoi que devienne la case ; sa taille est donc
   mesuree au depart, tant qu'elle existe encore. */
function editPointerDown(e,info){
  if(mode!=="edit"||(e.button!=null&&e.button>0))return;
  if(editDrag)editPointerCancel();
  const el=e.currentTarget;
  const r=el.getBoundingClientRect();
  editDrag={...info,startX:e.clientX,startY:e.clientY,moved:false,ghost:null,el:el,w:r.width,h:r.height};
  window.addEventListener("pointermove",editPointerMove,{passive:false});
  window.addEventListener("pointerup",editPointerUp,{passive:false});
  window.addEventListener("pointercancel",editPointerCancel,{passive:false});
}
function editDetacher(){
  window.removeEventListener("pointermove",editPointerMove);
  window.removeEventListener("pointerup",editPointerUp);
  window.removeEventListener("pointercancel",editPointerCancel);
}
function editPointerMove(e){
  if(!editDrag)return;
  if(!editDrag.moved){
    const dx=e.clientX-editDrag.startX,dy=e.clientY-editDrag.startY;
    if(Math.sqrt(dx*dx+dy*dy)<EDIT_DRAG_THRESHOLD)return;
    editDrag.moved=true;
    const sym=editDrag.source==="board"?SYM[pT(editDrag.piece)]:editDrag.tool.t;
    const col=editDrag.source==="board"?(pC(editDrag.piece)===W?"w":"b"):editDrag.tool.c;
    editDrag.ghost=editMakeGhost(sym,col);
    editDrag.ghost.style.width=editDrag.w+"px";
    editDrag.ghost.style.height=editDrag.h+"px";
    if(editDrag.source==="board"){const c=cellOf(editDrag.sq);if(c)c.classList.add("drag-source");}
  }
  e.preventDefault();
  editPositionGhost(e.clientX,e.clientY);
  editHighlightCellAt(e.clientX,e.clientY);
}
function editPointerUp(e){
  if(!editDrag)return;
  editDetacher();
  if(!editDrag.moved){editEndDrag();return;}
  if(editDrag.source==="board")editDragJustHappened=true;
  const targetIdx=editCellIndexFromPoint(e.clientX,e.clientY);
  const drag=editDrag;
  editEndDrag();
  editApplyDrop(drag,targetIdx);
}
function editPointerCancel(){
  if(!editDrag)return;
  editDetacher();
  editEndDrag();
}
/* Applique le resultat d'un glissement termine : deplacement/retrait pour
   une origine "board", pose pour une origine "palette". Le roi ne peut
   jamais etre retire (lache hors de l'echiquier) -- seulement deplace --
   meme regle que pour le retrait au tap (handleEditorClick). */
function editApplyDrop(drag,targetIdx){
  if(drag.source==="board"){
    const sourceSq=drag.sq,piece=drag.piece;
    if(targetIdx<0){
      if(pT(piece)===K)return;
      game.board[sourceSq]=0;
      editRefresh();
      return;
    }
    const targetSq=idxToSq(targetIdx);
    if(targetSq===sourceSq)return;
    const existing=game.board[targetSq];
    if(existing&&pT(existing)===K)game.kingSq[pC(existing)]=-1;
    game.board[targetSq]=piece;
    game.board[sourceSq]=0;
    if(pT(piece)===K)game.kingSq[pC(piece)]=targetSq;
    editRefresh();
  } else {
    if(targetIdx<0)return;
    const targetSq=idxToSq(targetIdx);
    const ty=FSYM[drag.tool.t],c=drag.tool.c==="w"?W:B;
    if(ty===K&&game.kingSq[c]>=0&&game.kingSq[c]!==targetSq)game.board[game.kingSq[c]]=0;
    const existing=game.board[targetSq];
    if(existing&&pT(existing)===K)game.kingSq[pC(existing)]=-1;
    game.board[targetSq]=mk(ty,c);
    if(ty===K)game.kingSq[c]=targetSq;
    editRefresh();
  }
}

/* ==========================================================
   INDICE DE DEFILEMENT DE LA BARRE D'ONGLETS
   ========================================================== */
/* Sur mobile, les libelles tronques par le bord de l'ecran peuvent laisser
   croire que le menu s'arrete la (ex. "Inviter" semble etre le dernier
   onglet alors que "Regarder"/"Explorer" suivent). Un fin degrade colle a
   chaque bord (voir le CSS de .tabs) signale qu'il y a plus a voir en
   glissant -- uniquement quand c'est vrai, jamais du cote ou il n'y a
   effectivement plus rien. */
/* ==========================================================
   MARGE DE DEFILEMENT SOUS L'EN-TETE (2026-11-22)
   ========================================================== */
/* L'en-tete reste colle en haut. Un contenu qu'on amene sous les yeux
   (focusBoard, goToSection, une ancre) doit arriver juste dessous. La marge
   etait fixe, 145 px, calee sur l'en-tete le plus haut ; or il mesure de 93
   a 126 px selon la largeur : sur telephone, tout arrivait 50 px trop bas
   (retour d'Alexandre : « arrivee trop bas, trop haut »). On pose donc sa
   hauteur reelle, plus un petit jour ; la valeur fixe de la feuille de style
   reste le repli sans JavaScript. */
function majMargeDefilement(){
  const h=document.querySelector("header"); if(!h||!h.getBoundingClientRect)return;
  const haut=h.getBoundingClientRect().height;
  if(haut>0)document.documentElement.style.scrollPaddingTop=Math.round(haut+12)+"px";
}
{
  majMargeDefilement();
  window.addEventListener("resize",majMargeDefilement);
  window.addEventListener("load",majMargeDefilement);
  const h=document.querySelector("header");
  if(h&&typeof ResizeObserver==="function"){try{new ResizeObserver(majMargeDefilement).observe(h);}catch(e){}}
}
function updateTabsScrollHint(){
  const el=$("tabsNav"); if(!el)return;
  const max=el.scrollWidth-el.clientWidth;
  el.classList.toggle("has-scroll-left",el.scrollLeft>2);
  el.classList.toggle("has-scroll-right",el.scrollLeft<max-2);
}
{
  const el=$("tabsNav");
  if(el){
    updateTabsScrollHint();
    el.addEventListener("scroll",updateTabsScrollHint,{passive:true});
    window.addEventListener("resize",updateTabsScrollHint);
    /* Les libelles changent de longueur au changement de langue (le
       francais deborde plus que l'anglais, deja constate) : un observateur
       de mutations recalcule alors tout seul, sans avoir a modifier chaque
       endroit du code qui appelle applyI18n(). */
    if("MutationObserver" in window){
      new MutationObserver(updateTabsScrollHint).observe(el,{characterData:true,childList:true,subtree:true});
    }
    /* Pas de navigation aux fleches ici. Elle avait ete ajoutee le matin du
       2026-09-05, quand la barre s'annoncait encore comme un role="tablist"
       et devait donc la fournir. La barre etant passee dans la journee au
       patron "navigation" (voir template.html), les fleches deviendraient
       au contraire une surprise : dans une <nav>, un lecteur d'ecran les
       reserve a la lecture du texte, et les intercepter lui retirerait ce
       geste. Les six entrees restent atteignables au Tab, comme n'importe
       quel groupe de liens. */
  }
}
/* Porte du Makruk (easter egg, 2026-11-01) : le mot ช้าง de l'encadre
   "L'elephant sur l'echiquier". Le mode tient dans un fichier a part
   (makruk.js), charge au premier clic seulement ; son adresse porte
   l'empreinte que le build pose a la place de __MAKRUK_V__. */
/* makrukCharger(fn) : charge makruk.js une fois, puis appelle fn ; sert aussi
   au chapitre 40 d'Apprendre (lecons et boss, 2026-12-05). */
var makrukChargement=null,makrukApres=null;
function makrukCharger(fn){
  if(typeof window.ouvrirMakruk==="function"){fn();return;}
  makrukApres=fn;
  if(makrukChargement)return;
  makrukChargement=document.createElement("script");
  makrukChargement.src="/makruk.js?v=__MAKRUK_V__";
  makrukChargement.onload=()=>{const f=makrukApres;makrukApres=null;if(f&&typeof window.ouvrirMakruk==="function")f();};
  /* Hors ligne et jamais charge : on permet un nouvel essai au clic suivant. */
  makrukChargement.onerror=()=>{makrukChargement.remove();makrukChargement=null;makrukApres=null;};
  document.head.appendChild(makrukChargement);
}
{
  const porte=$("changPorte");
  if(porte)porte.addEventListener("click",()=>makrukCharger(()=>window.ouvrirMakruk(porte)));
}

/* ---------- parcours "Je debute" (2026-11-08) ----------
   Sept etapes courtes pour quelqu'un qui n'a jamais joue, adresse #start.
   Les positions sont ecrites ici plutot que tirees de la banque : elles sont
   choisies a la main parmi les plus simples, identiques pour tout le monde,
   et tests/check_parcours_debut.js les verifie contre le moteur. Le parcours
   ne touche ni au niveau, ni a la notation, ni aux statistiques d'exercices.
   Ces declarations sont en var et en function : l'initialisation de ui.js
   peut y arriver avant la fin de l'execution de ce fichier. */
var debut={e:0,x:0,faites:[],ok:false,occupe:false,gen:0,charge:false};
/* Chemin d'apprentissage (2026-11-22, apprendre.js) : « Je debute » est le
   chapitre 1 d'un chemin qui en compte d'autres. `debut` reste SA progression
   (cle chang64:debut, badges debut_*, compte) ; `lecon` est ce qui est a
   l'ecran : `debut` lui-meme pour le chapitre 1, l'etat d'un autre chapitre
   sinon. Le moteur ci-dessous ne parle qu'a `lecon` et a leconEtapes(). */
var lecon=debut;
var leconCh="debut";
function leconEtapes(){
  if(lecon!==debut&&typeof cheminEtapes==="function"){const E=cheminEtapes(leconCh);if(E&&E.length)return E;}
  return debutEtapes();
}
function debutEtapes(){
  const mat1=t("White to play. Find the checkmate in one move.");
  const fourchette=t("Find the knight move that attacks two pieces at once.");
  const apresF=t("The knight attacks two pieces at once. The king has to move, and the knight takes the other one.");
  const clouage=t("Find the rook move that pins the black knight to its king.");
  const apresC=t("The knight can no longer move: if it did, its own king would be in check.");
  return [
    {titre:t("How the pieces move"),intro:t("Each piece moves in its own way. Tap a piece to see where it can go."),exos:[
      {fen:"7k/8/8/8/8/8/8/R5K1 w - - 0 1",sol:["a1a5"],cible:"a5",consigne:t("The rook moves in straight lines. Move it to the marked square.")},
      {fen:"7k/8/8/8/8/8/8/2B3K1 w - - 0 1",sol:["c1g5"],cible:"g5",consigne:t("The bishop moves diagonally. Move it to the marked square.")},
      {fen:"7k/8/8/8/8/8/8/3Q2K1 w - - 0 1",sol:["d1a4"],cible:"a4",consigne:t("The queen moves like a rook and a bishop combined. Move it to the marked square.")},
      {fen:"7k/8/8/8/8/8/8/4K3 w - - 0 1",sol:["e1e2"],cible:"e2",consigne:t("The king moves one square in any direction. Move it to the marked square.")},
      {fen:"7k/8/8/8/8/8/PPP5/1N4K1 w - - 0 1",sol:["b1c3"],cible:"c3",consigne:t("The knight jumps in an L shape, even over other pieces. Move it to the marked square.")},
      {fen:"7k/8/8/8/8/8/4P3/6K1 w - - 0 1",sol:["e2e4"],cible:"e4",consigne:t("A pawn moves straight ahead, and can go two squares on its first move. Push it to the marked square.")}
    ]},
    {titre:t("Taking a piece"),intro:t("To take a piece, move onto its square. Before you take, check that it is not defended."),exos:[
      {fen:"7k/8/n7/8/8/8/8/R5K1 w - - 0 1",sol:["a1a6"],consigne:t("The black knight is not defended. Take it.")},
      {fen:"6k1/8/8/3b4/8/8/8/3R2K1 w - - 0 1",sol:["d1d5"],consigne:t("The black bishop is not defended. Take it.")},
      {fen:"6k1/8/2p5/3p3n/8/8/8/3Q2K1 w - - 0 1",sol:["d1h5"],consigne:t("One of these two black pieces is defended by a pawn. Take the one that is not."),
        faux:{d1d5:t("That pawn is defended: your queen would be taken back.")}}
    ]},
    {titre:t("Checkmate"),intro:t("Checkmate ends the game: the king is attacked and has no way out."),exos:[
      {fen:"4k3/7R/4K3/8/8/8/8/8 w - - 0 1",sol:["h7h8"],mat:true,consigne:mat1},
      {fen:"1Q6/8/8/8/8/5K2/5P2/5k2 w - - 0 1",sol:["b8b1"],mat:true,consigne:mat1},
      {fen:"k7/8/1R6/2R5/8/8/1r6/7K w - - 0 1",sol:["c5a5"],mat:true,consigne:mat1},
      {fen:"8/3N4/5K1k/8/6R1/8/8/8 w - - 0 1",sol:["g4h4"],mat:true,consigne:mat1},
      {fen:"8/8/6pk/8/3Q1P2/6K1/r7/8 w - - 0 1",sol:["d4h8"],mat:true,consigne:mat1}
    ]},
    {titre:t("Back-rank mate"),intro:t("A king shut in behind its own pawns can be mated along its last rank."),exos:[
      {fen:"6k1/R5pp/4K3/8/2n5/P6r/8/8 w - - 0 1",sol:["a7a8"],mat:true,consigne:mat1},
      {fen:"1k6/pp6/8/6Q1/5K1P/1P6/8/8 w - - 0 1",sol:["g5d8"],mat:true,consigne:mat1},
      {fen:"6k1/5pp1/6P1/7p/7r/2R1p3/4K3/8 w - - 0 1",sol:["c3c8"],mat:true,consigne:mat1}
    ]},
    {titre:t("The fork"),intro:t("A fork is one piece attacking two at the same time. Your opponent can only save one."),exos:[
      {fen:"8/8/8/8/4kPN1/6K1/8/7q w - - 0 1",sol:["g4f2"],suite:["e4d5","f2h1"],consigne:fourchette,apres:apresF},
      {fen:"6k1/7q/8/8/6N1/5RK1/8/8 w - - 0 1",sol:["g4f6"],suite:["g8f7","f6h7"],consigne:fourchette,apres:apresF},
      {fen:"8/5b2/2k3N1/2P5/3K4/8/8/8 w - - 0 1",sol:["g6e5"],suite:["c6c7","e5f7"],consigne:fourchette,apres:apresF}
    ]},
    {titre:t("The pin"),intro:t("A pin stops a piece from moving, because moving it would expose its king."),exos:[
      {fen:"R7/1n2k3/8/7p/2K5/8/8/8 w - - 0 1",sol:["a8a7"],consigne:clouage,apres:apresC},
      {fen:"8/R5p1/4n2k/7P/6K1/8/8/8 w - - 0 1",sol:["a7a6"],consigne:clouage,apres:apresC},
      {fen:"8/8/8/pK6/P6R/1k2n3/8/8 w - - 0 1",sol:["h4h3"],consigne:clouage,apres:apresC}
    ]},
    {titre:t("Your first game"),intro:t("You know enough to play. Your first game is against the computer at its easiest level, with no clock."),exos:[]}
  ];
}
function debutCase(n){return (8-Number(n[1]))*16+n.charCodeAt(0)-97;}
function debutMarques(ex){const m={};if(ex&&ex.cible)m[debutCase(ex.cible)]="cible";return m;}
async function debutSauver(){
  if(lecon!==debut){if(typeof cheminSauver==="function")cheminSauver();return;}
  try{await window.storage.set("chang64:debut",JSON.stringify({e:debut.e,x:debut.x,f:debut.faites}));}catch(e){}
  if(typeof cheminMaj==="function")cheminMaj();
}
/* La progression gardee de « Je debute », lue une seule fois. A part de
   debutOuvrir : l'onglet Apprendre et le bouton de l'accueil en ont besoin
   sans ouvrir le parcours. */
async function debutLire(){
  if(debut.charge)return;
  debut.charge=true;
  try{
    const r=await window.storage.get("chang64:debut");
    if(r&&r.value){
      const d=JSON.parse(r.value),E=debutEtapes();
      if(Number.isInteger(d.e)&&d.e>=0&&d.e<E.length){
        debut.e=d.e;
        debut.x=Number.isInteger(d.x)&&d.x>=0&&d.x<E[d.e].exos.length?d.x:0;
      }
      if(Array.isArray(d.f))debut.faites=d.f.filter(i=>Number.isInteger(i)&&i>=0&&i<E.length);
    }
  }catch(e){}
}
async function debutOuvrir(){
  await debutLire();
  if(mode!=="debut")return;
  debutCharger();
  /* Parcours termine avant l'arrivee du badge : il est attribue ici. */
  debutBadge();
  if(typeof focusBoard==="function")focusBoard();
}
function debutStatut(cls,txt){
  const s=$("debutStatus");s.className="status"+(cls?" "+cls:"");s.textContent=txt;
  if(txt&&typeof announce==="function")announce(txt,"status");
}
/* Le coup joue par l'application est dit au lecteur d'ecran, comme en partie
   (2026-12-03) : le coup noir d'avant l'exercice, la reponse et la suite. */
function debutAnnoncer(m){
  if(typeof announce!=="function")return;
  try{const s=game.san(m);announce(t("Opponent: {move}",{move:typeof sanEnMots==="function"?sanEnMots(s):s}),"move");}catch(e){}
}
/* Chapitre de makruk (40, 2026-12-05) : ses exercices se jouent sur le
   plateau de makruk.js, ouvert par-dessus la lecon ; l'echiquier du site
   garde la position de depart, sans coup possible. */
function leconMakruk(){
  if(lecon===debut||typeof cheminCh!=="function")return false;
  return !!(cheminCh(leconCh)||{}).makruk;
}
function leconMakrukOuvrir(){
  const E=leconEtapes(),et=E[lecon.e],ex=et&&et.exos[lecon.x];
  if(!ex)return;
  const g=lecon.gen,dernier=lecon.x>=et.exos.length-1;
  makrukCharger(()=>{
    if(g!==lecon.gen||mode!=="debut")return;
    window.ouvrirMakruk($("btnDebutIndice"),{lecon:{fen:ex.fen,sol:ex.sol,mat:!!ex.mat,faux:ex.faux,apres:ex.apres,consigne:ex.consigne,
      intro:lecon.x===0?et.intro:"",
      compte:t("Step {n} of {total}, exercise {x} of {y}",{n:lecon.e+1,total:E.length,x:lecon.x+1,y:et.exos.length}),
      suivantTexte:dernier?t("Next step"):t("Next"),
      ok:()=>{if(g===lecon.gen&&!lecon.ok)debutReussi(ex);},
      suivant:()=>{if(g===lecon.gen)debutSuivant();}}});
  });
}
function debutCharger(){
  const E=leconEtapes();
  if(!E[lecon.e]){lecon.e=0;lecon.x=0;}
  const et=E[lecon.e],ex=et.exos[lecon.x],mk=leconMakruk();
  lecon.gen++;lecon.ok=false;lecon.occupe=false;lecon.deux=false;lecon.suite=-1;
  game=ex&&!mk?new Game(ex.fen):et.fen?new Game(et.fen):new Game();
  /* Le camp de celui qui joue est en bas : les Noirs au chapitre « Repondre avec
     les Noirs » (2026-12-03). Avec un coup prealable, c'est l'autre camp. */
  flipped=ex&&!mk?(game.turn===B)!==!!ex.avant:!!(et.boss&&et.boss.noir);
  selected=-1;lastMove=null;marks=debutMarques(ex);
  legalCache=ex&&!mk?game.moves():[];
  const n=lecon.e+1,total=E.length;
  $("debutEtape").textContent=ex
    ?t("Step {n} of {total}, exercise {x} of {y}",{n:n,total:total,x:lecon.x+1,y:et.exos.length})
    :t("Step {n} of {total}",{n:n,total:total});
  const pas=$("debutPas");poserHtml(pas,"");
  pas.classList.remove("hide");
  E.forEach((p,i)=>{
    const b=document.createElement("button");
    b.type="button";
    /* Le boss d'un chapitre porte une dame, la piece du site, pas un chiffre. */
    if(p.boss&&typeof pieceSVG==="function"){poserHtml(b,pieceSVG("q","w",true));b.classList.add("boss");}
    else b.textContent=String(i+1);
    if(lecon.faites.includes(i))b.classList.add("fait");
    b.setAttribute("aria-label",p.boss?t("The boss of the chapter"):t("Go to step {n}",{n:i+1}));
    if(i===lecon.e)b.setAttribute("aria-current","step");
    b.onclick=()=>{lecon.e=i;lecon.x=0;debutSauver();debutCharger();};
    pas.appendChild(b);
  });
  $("debutTitre").textContent=et.titre;
  $("debutIntro").textContent=et.intro;
  $("debutStatus").classList.toggle("hide",!ex);
  if(ex)debutStatut("",ex.consigne);
  $("btnDebutIndice").classList.toggle("hide",!ex);
  /* Au makruk, le meme bouton rouvre le plateau du makruk. */
  $("btnDebutIndice").textContent=mk?t("Makruk board"):t("Hint");
  $("btnDebutSuite").classList.add("hide");
  /* Derniere etape : la premiere partie de « Je debute », le boss ailleurs
     (leconFinRendre, apprendre.js). */
  $("debutFin").classList.toggle("hide",!!ex||lecon!==debut);
  if(typeof leconFinRendre==="function")leconFinRendre(et,ex);
  /* Un coup de l'adversaire d'abord (prise en passant : il faut voir le pion
     avancer de deux cases). La main revient au joueur ensuite. */
  if(ex&&ex.avant){
    const g=lecon.gen;
    legalCache=[];lecon.occupe=true;
    setTimeout(()=>{
      if(g!==lecon.gen||mode!=="debut")return;
      const m=game.moves().find(x=>game.uci(x)===ex.avant);
      if(m){debutAnnoncer(m);game.makeMove(m);lastMove=m;if(typeof SON!=="undefined"&&SON.coup)try{SON.coup(m,0);}catch(e){}}
      legalCache=game.moves();lecon.occupe=false;
      render();
    },650);
  }
  render();
  if(mk&&ex)leconMakrukOuvrir();
  else if(typeof window.fermerMakruk==="function"&&document.documentElement.classList.contains("mk-ouvert"))window.fermerMakruk();
}
function handleDebutClick(sq){
  if(lecon.ok||lecon.occupe||!legalCache.length)return;
  const ex=leconEtapes()[lecon.e].exos[lecon.x];
  if(selected>=0){
    const r=pickMove(selected,sq);
    /* Promotion : le meme choix de piece que dans une partie. */
    if(r&&r.promo){askPromo(r.promo,m=>debutEssai(m,ex));selected=-1;render();return;}
    if(r&&r.move){debutEssai(r.move,ex);return;}
  }
  const p=game.board[sq];
  selected=p&&pC(p)===game.turn?sq:-1;
  marks=debutMarques(ex);
  render();
}
/* Un coup du joueur dans une lecon : passe par le point « lecon:essai »
   (aiguillage.js, 2026-12-05), ou chemin_aussi.js accepte les autres coups
   releves au milieu d'une suite. */
function debutEssai(m,ex){return aiguiller("lecon:essai",this,arguments,debutEssaiSocle);}
function debutEssaiSocle(m,ex){
  const uci=game.uci(m);
  /* Mat en deux (chapitre 9, 2026-11-22) : ex.reponse est le coup noir joue
     apres un bon premier coup ; le joueur doit ensuite faire mat lui-meme. */
  const second=!!(ex.reponse&&lecon.deux);
  /* La suite de la combinaison (2026-11-24, demande d'Alexandre) : le joueur
     joue lui-meme chacun de ses coups, l'application seulement ceux de
     l'adversaire. Un seul coup accepte, celui de la suite ; pour le dernier,
     quand la suite finit par un mat, tout mat est accepte. */
  const k=lecon.suite;
  const dansSuite=k>=0&&!!ex.suite&&k<ex.suite.length;
  let bon=dansSuite?uci===ex.suite[k]:second?false:ex.sol.includes(uci);
  if(dansSuite&&!bon&&k===ex.suite.length-1&&(ex.suiteMat||ex.mat)){game.makeMove(m);bon=game.isCheckmate();game.undoMove();}
  else if(!dansSuite&&(ex.mat||second)){game.makeMove(m);bon=game.isCheckmate();game.undoMove();}
  const reperes=()=>dansSuite?{}:debutMarques(ex);
  selected=-1;
  /* Section Strategie (2026-12-02, QCM d'Alexandre : « A partout ») : plusieurs
     coups peuvent etre bons. ex.aussi : les coups qui valent l'idee a 0,3 pion pres,
     de la lecon, acceptes (releve de Stockfish, chemin/LISEZ-MOI.md) ;
     ex.fautes : les coups qui coutent vraiment cher, seuls a garder le message
     d'erreur ; tout autre coup se joue, mais il y a mieux : ni rouge, ni son. */
  if(!bon&&ex.aussi){
    if(!dansSuite&&ex.aussi.includes(uci)){
      game.makeMove(m);lastMove=m;marks={};legalCache=[];
      debutReussi({apres:t("Another good move.")+(ex.idee?" "+ex.idee:"")});
      render();
      return;
    }
    if(dansSuite||!(ex.fautes||[]).includes(uci)){
      marks=reperes();
      debutStatut("",dansSuite?t("That is not the next move of your idea. Try again."):t("This move can be played, but there is a better one.")+" "+(ex.mieux||ex.consigne));
      render();
      return;
    }
  }
  if(!bon){
    const g=lecon.gen;
    SON.erreur();
    marks=reperes();marks[m.to]="bad";render();
    boardEl.classList.add("shake");
    setTimeout(()=>boardEl.classList.remove("shake"),340);
    /* faux : la raison propre a ce coup, ou "*" pour tout autre coup faux. */
    debutStatut("lose",dansSuite?t("Not quite. Try again.")+" "+t("Your move. Find the next move of the idea."):second?t("Not quite. Try again.")+" "+(ex.ensuite||ex.consigne):(ex.faux&&(ex.faux[uci]||ex.faux["*"]))||(ex.aussi?t("This move costs you dearly. Try again."):t("Not quite. Try again."))+" "+(ex.mieux||ex.consigne));
    setTimeout(()=>{if(g===lecon.gen&&mode==="debut"&&!lecon.ok){marks=reperes();render();}},700);
    return;
  }
  game.makeMove(m);lastMove=m;marks={};legalCache=[];lecon.occupe=true;
  render();
  /* Un autre mat que celui de la suite (2026-12-09, suiteMat enfin transmis
     par chemin_build.js) : la phrase de fin nomme parfois la case du mat prevu
     (« la tour f7 fait mat en f8 ») ou la piece de promotion. Dans ce cas, une
     phrase qui reste vraie ; sinon, la phrase de la lecon. */
  if(dansSuite&&uci!==ex.suite[k])ex=leconFinAutre(ex,k,uci);
  if(dansSuite){lecon.suite=-1;debutSuite(ex,k+1,lecon.gen);return;}
  if(ex.reponse&&!second){
    const g=lecon.gen;
    setTimeout(()=>{
      if(g!==lecon.gen||mode!=="debut")return;
      const r=game.moves().find(x=>game.uci(x)===ex.reponse);
      if(!r){debutReussi(ex);return;}
      debutAnnoncer(r);game.makeMove(r);lastMove=r;lecon.deux=true;lecon.occupe=false;
      legalCache=game.moves();marks={};
      debutStatut("",ex.ensuite||ex.consigne);
      render();
    },750);
    return;
  }
  debutSuite(ex,0,lecon.gen);
}
/* Rejoue la fin de la combinaison (le roi s'ecarte, le cavalier prend) : voir
   la piece tomber explique la fourchette mieux qu'une phrase. */
/* i pair : un coup de l'adversaire, joue par l'application ; i impair : un
   coup du joueur, qu'il joue lui-meme (2026-11-24). */
function debutSuite(ex,i,g){
  if(!ex.suite||i>=ex.suite.length){debutReussi(ex);return;}
  if(i%2===1){
    lecon.suite=i;lecon.occupe=false;legalCache=game.moves();marks={};
    debutStatut("",t("Your move. Find the next move of the idea."));
    render();
    return;
  }
  setTimeout(()=>{
    if(g!==lecon.gen||mode!=="debut")return;
    const m=game.moves().find(x=>game.uci(x)===ex.suite[i]);
    if(!m){debutReussi(ex);return;}
    debutAnnoncer(m);game.makeMove(m);lastMove=m;render();   /* render() fait entendre le coup */
    debutSuite(ex,i+1,g);
  },750);
}
/* La phrase de fin quand le joueur finit autrement que la suite ecrite
   (2026-12-09) : tout mat au dernier coup (debutEssaiSocle) ou un coup de
   ex.suiteAussi (chemin_aussi.js). Si la phrase nomme une case ou le joueur
   devait encore aller, ou s'il y a une promotion en jeu, elle deviendrait
   fausse : « Echec et mat. Bravo. » a la place. Sinon, la phrase de la lecon. */
function leconFinAutre(ex,k,uci){
  /* Seulement pour un vrai mat (le coup est deja joue) : un autre bon coup
     qui ne mate pas garde la phrase de la lecon, comme avant. */
  if(!game.isCheckmate())return ex;
  const reste=(ex.suite||[]).filter((u,i)=>i>=k&&i%2===1),fin=String(ex.apres||"");
  const nomme=reste.some(u=>fin.includes(u.slice(2,4)));
  if(nomme||uci.length>4||reste.some(u=>u.length>4))return Object.assign({},ex,{apres:t("Checkmate. Well done.")});
  return ex;
}
function debutReussi(ex){
  lecon.ok=true;lecon.occupe=false;
  SON.reussite();
  debutStatut("win",ex.apres||(ex.mat?t("Checkmate. Well done."):t("Well done.")));
  const et=leconEtapes()[lecon.e],dernier=lecon.x>=et.exos.length-1;
  if(dernier&&!lecon.faites.includes(lecon.e))lecon.faites.push(lecon.e);
  const b=$("btnDebutSuite");
  b.textContent=dernier?t("Next step"):t("Next");
  b.classList.remove("hide");
  $("btnDebutIndice").classList.add("hide");
  debutSauver();
}
function debutSuivant(){
  if(!lecon.ok)return;
  const E=leconEtapes(),et=E[lecon.e];
  if(lecon.x<et.exos.length-1)lecon.x++;
  else if(lecon.e<E.length-1){lecon.e++;lecon.x=0;}
  debutSauver();
  debutCharger();
  debutBadge();
}
/* Toutes les etapes a exercices sont faites, dans n'importe quel ordre : on
   peut sauter d'une etape a l'autre, donc la derniere reussie n'est pas
   forcement la sixieme. */
function debutFini(){
  if(!debut||!debut.faites.length)return false;
  return debutEtapes().every((et,i)=>!et.exos.length||debut.faites.includes(i));
}
function debutBadge(){
  if(debutFini()&&!prog.badges.includes("debut_fini")){checkBadges();saveProg();}
}
function debutIndice(){
  if(leconMakruk()){if(!lecon.ok)leconMakrukOuvrir();return;}
  if(lecon.ok||lecon.occupe)return;
  const ex=leconEtapes()[lecon.e].exos[lecon.x];
  if(!ex)return;
  /* Second coup d'un mat en deux : l'indice montre un mat. */
  let u=ex.sol[0];
  if(lecon.suite>=0&&ex.suite&&ex.suite[lecon.suite])u=ex.suite[lecon.suite];
  else if(ex.reponse&&lecon.deux){const mm=game.moves().find(x=>{game.makeMove(x);const k=game.isCheckmate();game.undoMove();return k;});if(mm)u=game.uci(mm);}
  selected=debutCase(u.slice(0,2));
  marks=debutMarques(ex);marks[debutCase(u.slice(2,4))]="hint";
  render();
  debutStatut("",t("Move the highlighted piece to the highlighted square."));
}
function debutPremierePartie(){
  if(!debut.faites.includes(debut.e)){debut.faites.push(debut.e);debutSauver();}
  colorMode="w";myColor=W;
  if(typeof syncColorSeg==="function")syncColorSeg();
  botLevel=6;   /* « Tout doux » : la premiere partie se joue au niveau le plus facile (24/11) */
  if(typeof syncForce==="function")syncForce();
  pendingNoClock=true;
  setMode("play",{fresh:true});
  goTop();
}
/* La croix ramene d'ou l'on vient : l'accueil ou l'onglet Apprendre. */
if($("btnDebutFermer"))$("btnDebutFermer").onclick=()=>{setMode(typeof cheminRetour==="function"?cheminRetour():"home");goTop();};
if($("btnDebutIndice"))$("btnDebutIndice").onclick=debutIndice;
if($("btnDebutSuite"))$("btnDebutSuite").onclick=debutSuivant;
if($("btnDebutPartie"))$("btnDebutPartie").onclick=debutPremierePartie;
if($("btnDebutJour"))$("btnDebutJour").onclick=()=>{setMode("puzzles",{daily:true});goTop();};
if($("btnDebutRegles"))$("btnDebutRegles").onclick=()=>{location.href="/"+((PAGE_LANGUE.dirs&&PAGE_LANGUE.dirs.learn)||"learn")+"/";};

/* ==========================================================
   GLISSEURS (relooking anime, lot 2, 2026-11-14)
   ========================================================== */
/* La marque du choix glisse d'un bouton a l'autre dans les onglets et dans
   chaque selecteur. Le dessin est en CSS (voir "Glisseurs" dans
   template.html) ; ici, on mesure le bouton choisi et on pose sa place sur
   le conteneur (--gx, --gy, --gw, --gh), puis .glisse, qui rend son propre
   fond transparent.
   Les conteneurs sont souvent reconstruits a chaque choix (renderTC,
   renderPrefs, renderEgChips) : un MutationObserver suit leurs enfants et
   les attributs d'etat, un ResizeObserver leur taille (conteneur qui
   reapparait, rotation, police chargee), et la marque est replacee a
   l'image suivante. Un conteneur cache, ou sans choix (aucun onglet sur
   l'accueil), perd .glisse : sa marque disparait, et a son retour elle se
   pose sans glisser (.glisse-net). En mouvement reduit ou animations
   coupees, la regle html[data-mouvement="calme"] supprime les transitions :
   la marque saute, comme avant. */
const GLISSEURS=[
  {sel:".tabs",actif:'button[aria-current="page"]',marque:true},
  {sel:".seg",actif:'button[aria-pressed="true"],button[aria-checked="true"]'},
  {sel:".tc-cats",actif:'button[aria-pressed="true"]'},
  /* #mkOptions (Makruk) n'est qu'une enveloppe de deux groupes de puces :
     chacun a sa propre marque. */
  {sel:".tc-chips,.chips:not(#mkOptions)",actif:'.chip[aria-pressed="true"],.chip[aria-checked="true"]'},
  /* Numeros d'etape de "Je debute" (2026-11-15) : le disque laiton glisse
     d'une etape a l'autre ; la rangee est reconstruite a chaque etape. */
  {sel:".debut-pas",actif:'button[aria-current="step"]'}
];
/* Lot 12 (2026-12-07, planche 46) : au bout d'une rangee a contour qui defile
   (cadences sur telephone), la pastille du dernier bouton doit garder le meme
   blanc a droite qu'en haut (3 points). Le navigateur arrete le defilement sur
   un point entier : le blanc de droite valait de 3,3 a 4,6 selon la langue.
   Allonger le padding n'y peut rien (seul l'entier change) ; on elargit donc
   le DERNIER bouton de moins d'un point, moitie de chaque cote (son libelle
   reste au milieu), pour que le bout de la rangee tombe juste. Rien quand la
   rangee tient dans sa boite, ni pendant une animation d'echelle. */
function bordDroitExact(c){
  if(!c.matches||!c.matches(".tabs,.tc-cats,.seg")||!c.getBoundingClientRect)return;
  const it=[...c.children].filter(x=>x.tagName==="BUTTON"&&x.offsetWidth);
  if(!it.length)return;
  const der=it[it.length-1];
  if(der.style.paddingLeft||der.style.paddingRight){der.style.paddingLeft="";der.style.paddingRight="";}
  const cs=getComputedStyle(c),pl=parseFloat(cs.paddingLeft)||0,pr=parseFloat(cs.paddingRight)||0;
  const bords=(parseFloat(cs.borderLeftWidth)||0)+(parseFloat(cs.borderRightWidth)||0);
  for(let k=0;k<3;k++){
    const rc=c.getBoundingClientRect();
    if(!rc.width||Math.abs(rc.width-c.offsetWidth)>=1)return;
    const iw=rc.width-bords,fin=pl+der.getBoundingClientRect().right-it[0].getBoundingClientRect().left;
    if(fin+pr<=iw+.01)return;
    const d=iw-fin-pr,delta=d-Math.floor(d);
    if(delta<.01||delta>.99)return;
    const ds=getComputedStyle(der);
    der.style.paddingLeft=(parseFloat(ds.paddingLeft)+delta/2)+"px";
    der.style.paddingRight=(parseFloat(ds.paddingRight)+delta/2)+"px";
  }
}
function placerGlisseur(c,actif){
  bordDroitExact(c);
  const b=c.querySelector(actif);
  if(!b||!b.offsetWidth){c.classList.remove("glisse","glisse-pale");return;}
  const premier=!c.classList.contains("glisse");
  if(premier)c.classList.add("glisse-net");
  /* 2026-12-06 (Alexandre : « un espacement identique autour de la bulle ») :
     offsetLeft et offsetWidth arrondissent au point entier, alors qu'un onglet
     mesure par exemple 62,33 sur 35,38. La bulle s'ecartait donc de son
     onglet : 5 points au-dessus et 5,4 dessous, et jusqu'a 1 point de trop a
     droite selon la langue. On la pose sur le rectangle exact du bouton.
     Deux garde-fous gardent l'ancien calcul : pendant une animation qui
     change l'echelle du conteneur (les rectangles sont alors faux), et si le
     rectangle s'ecarte de plus d'un point de l'ancien calcul. */
  let gx=b.offsetLeft,gy=b.offsetTop,gw=b.offsetWidth,gh=b.offsetHeight;
  if(b.getBoundingClientRect){
    const rb=b.getBoundingClientRect(),rc=c.getBoundingClientRect();
    const fx=rb.left-rc.left-c.clientLeft+c.scrollLeft,fy=rb.top-rc.top-c.clientTop+c.scrollTop;
    if(rb.width&&Math.abs(rc.width-c.offsetWidth)<1&&Math.abs(rb.width-gw)<1&&Math.abs(rb.height-gh)<1&&Math.abs(fx-gx)<1.01&&Math.abs(fy-gy)<1.01){gx=fx;gy=fy;gw=rb.width;gh=rb.height;}
  }
  c.style.setProperty("--gx",gx+"px");
  c.style.setProperty("--gy",gy+"px");
  c.style.setProperty("--gw",gw+"px");
  c.style.setProperty("--gh",gh+"px");
  c.classList.toggle("glisse-pale",!!b.disabled);
  c.classList.add("glisse");
  /* Deux images : la premiere applique la place sans transition, la
     seconde rend la main aux transitions pour les choix suivants. */
  if(premier)requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.remove("glisse-net")));
}
function initGlisseurs(){
  if(!window.MutationObserver||!window.requestAnimationFrame)return;
  for(const g of GLISSEURS){
    for(const c of document.querySelectorAll(g.sel)){
      if(c.dataset.glisseur)continue;
      c.dataset.glisseur="1";
      if(g.marque){
        const m=document.createElement("span");
        m.className="tabs-marque";
        m.setAttribute("aria-hidden","true");
        c.appendChild(m);
      }
      let prevu=0;
      const maj=()=>{
        if(prevu)return;
        prevu=requestAnimationFrame(()=>{prevu=0;placerGlisseur(c,g.actif);});
      };
      /* Pas "class" dans le filtre : placerGlisseur pose ses classes sur le
         conteneur lui-meme, ce qui relancerait l'observateur sans fin. */
      new MutationObserver(maj).observe(c,{childList:true,subtree:true,attributes:true,
        attributeFilter:["aria-pressed","aria-checked","aria-current","disabled"]});
      /* Les onglets prennent la largeur de leur mot (lot 9, 2026-12-07) : un
         onglet peut changer de largeur sans que la barre change de taille. On
         observe donc aussi chaque bouton, pour que la bulle le suive. */
      if(window.ResizeObserver){const ro=new ResizeObserver(maj);ro.observe(c);if(g.marque)for(const b of c.children)if(!b.classList.contains("tabs-marque"))ro.observe(b);}
      maj();
    }
  }
}
initGlisseurs();
/* Les polices arrivent apres le premier placement : les libelles changent
   alors de largeur sans que les conteneurs changent toujours de taille. */
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{
  for(const g of GLISSEURS)for(const c of document.querySelectorAll(g.sel))placerGlisseur(c,g.actif);
});

/* ==========================================================
   ARRIVEE DU CONTENU (relooking anime, lot 2, 2026-11-14)
   ========================================================== */
/* Au changement d'onglet, le panneau qui apparait glisse depuis le cote de
   l'onglet choisi : de la droite si l'on va vers la droite de la barre, de
   la gauche sinon, en simple fondu entre deux ecrans du meme onglet. Abonne
   du point "ecran" (aiguillage.js) : il passe juste apres l'ouverture de
   l'ecran, quel que soit l'ecran demande.
   Rien au premier affichage (lien profond, reprise) : arriveePrete n'est
   vrai qu'une fois la page chargee. Rien non plus en mouvement reduit ou
   animations coupees. */
let chiffresAJouer=true;
const ORDRE_ONGLETS={home:0,debut:0,play:1,puzzles:2,train:2,calendar:2,edit:3,friend:4,explore:5,prefs:6,legal:6};
const PANNEAUX_ARRIVEE=["pane-home","appLayout","pane-prefs","pane-explore","pane-legal","pane-calendar"];
let arriveePrete=false;
window.addEventListener("load",()=>setTimeout(()=>{arriveePrete=true;},300));
abonner("ecran","arrivee",{
  avant(){return mode;},
  apres(e,avant){
    /* Retour a l'accueil : les chiffres de Ma progression rejoueront leur
       arrivee quand la bande reviendra a l'ecran (lot 3, plus bas). */
    if(mode==="home"&&avant!=="home")chiffresAJouer=true;
    if(arriveePrete&&avant!==mode&&!mouvementCalme())arriverPanneau(avant,mode);
  }
});
function arriverPanneau(avant,apres){
  let p=null;
  for(const id of PANNEAUX_ARRIVEE){const e=$(id);if(e&&!e.classList.contains("hide")){p=e;break;}}
  if(!p)return;
  const a=ORDRE_ONGLETS[avant],b=ORDRE_ONGLETS[apres];
  const cls=(a===undefined||b===undefined||a===b)?"arrivee":(b>a?"arrivee-d":"arrivee-g");
  p.classList.remove("arrivee","arrivee-d","arrivee-g");
  void p.offsetWidth;
  p.classList.add(cls);
  /* Retiree a la fin : un transform laisse en place ferait de ce panneau le
     repere des elements position:fixed qu'il contient. */
  if(!p.dataset.arrivee){
    p.dataset.arrivee="1";
    p.addEventListener("animationend",e=>{if(e.target===p)p.classList.remove("arrivee","arrivee-d","arrivee-g");});
  }
}

/* ==========================================================
   ACCUEIL VIVANT (relooking anime, lot 3, 2026-11-14)
   ========================================================== */
/* Paupiere du logo : une ellipse de la couleur du logo, posee sur le trou de
   l'oeil (44.25, 19 dans le viewBox 0 0 64 54 du signe) ; le CSS la ferme
   un instant toutes les cinq secondes environ. */
(function(){
  const svg=document.querySelector("#brandmark svg");
  if(!svg||svg.querySelector(".paupiere"))return;
  const e=document.createElementNS("http://www.w3.org/2000/svg","ellipse");
  e.setAttribute("class","paupiere");
  e.setAttribute("cx","44.25");e.setAttribute("cy","19");
  e.setAttribute("rx","2.7");e.setAttribute("ry","2.7");
  e.setAttribute("fill","currentColor");
  svg.appendChild(e);
})();

/* Icones des cartes : sur telephone, pas de survol pour les faire bouger.
   Chaque carte joue donc son mouvement une fois, quand elle arrive a
   l'ecran pour la premiere fois de la visite. */
if(window.IntersectionObserver){
  const vues=new IntersectionObserver(entries=>{
    for(const en of entries){
      if(!en.isIntersecting)continue;
      vues.unobserve(en.target);
      if(mouvementCalme())continue;
      const c=en.target;
      c.classList.add("vivant");
      c.addEventListener("animationend",()=>c.classList.remove("vivant"),{once:true});
    }
  },{threshold:.6});
  for(const id of ["cardPlay","cardPuzzles","cardFriend"]){const c=$(id);if(c)vues.observe(c);}
}

/* Chiffres de Ma progression. Quand la bande arrive a l'ecran (et pas
   avant : sur telephone elle est bien plus bas), chaque chiffre defile
   depuis sa valeur a la derniere visite, gardee dans chang64:vus ; ce qui a
   progresse porte une pastille "+N". Rejoue a chaque retour sur l'accueil
   (chiffresAJouer, pose par setMode plus haut), pas a chaque defilement.
   renderProgress et renderExtraStats ecrivent toujours la vraie valeur :
   on la releve juste apres eux (data-cible), si bien qu'un chiffre qui
   change pendant le defilement finit quand meme sur le bon nombre. */
const TUILES_CHIFFRES=["hElo","hRating","hStreak"];
let vusChiffres=null,rafChiffres=0;
(async()=>{
  try{const r=await window.storage.get("chang64:vus");vusChiffres=r&&r.value?JSON.parse(r.value):{};}
  catch(e){vusChiffres={};}
})();
function noterCibles(){
  for(const id of TUILES_CHIFFRES){
    const el=$(id);
    if(el&&!rafChiffres)el.dataset.cible=el.textContent;
    else if(el&&el.dataset.ecrit!==el.textContent)el.dataset.cible=el.textContent;
  }
}
abonner("progression","chiffres",()=>{noterCibles();});
const renderExtraStatsSansChiffres=renderExtraStats;
renderExtraStats=function(){const r=renderExtraStatsSansChiffres.apply(this,arguments);noterCibles();return r;};
function jouerChiffres(){
  const strip=$("homeStrip");
  if(!strip||strip.classList.contains("hide")||!chiffresAJouer)return;
  if(vusChiffres===null){setTimeout(jouerChiffres,150);return;}
  chiffresAJouer=false;
  noterCibles();
  const tuiles=TUILES_CHIFFRES.map(id=>$(id)).filter(Boolean);
  const cible=el=>parseInt(el.dataset.cible,10);
  const depart=tuiles.map(el=>{const v=vusChiffres[el.id];return typeof v==="number"?v:0;});
  const premiere=!Object.keys(vusChiffres).length;
  tuiles.forEach((el,i)=>{
    const g=cible(el)-depart[i];
    const stat=el.closest(".stat");
    if(stat){if(!premiere&&g>0)stat.dataset.gain="+"+g;else delete stat.dataset.gain;}
  });
  const enregistrer=()=>{
    const v={};for(const el of tuiles){const n=cible(el);if(!isNaN(n))v[el.id]=n;}
    vusChiffres=v;
    try{window.storage.set("chang64:vus",JSON.stringify(v));}catch(e){}
  };
  if(mouvementCalme()){enregistrer();return;}
  strip.classList.remove("arrive");void strip.offsetWidth;strip.classList.add("arrive");
  cancelAnimationFrame(rafChiffres);
  const t0=performance.now();
  const pas=now=>{
    let fini=true;
    tuiles.forEach((el,i)=>{
      const n=cible(el);
      if(isNaN(n))return;
      const k=Math.max(0,Math.min(1,(now-t0-150-i*90)/900));
      if(k<1)fini=false;
      const e=1-Math.pow(1-k,3);
      const txt=String(Math.round(depart[i]+(n-depart[i])*e));
      el.dataset.ecrit=txt;el.textContent=txt;
    });
    if(fini){
      rafChiffres=0;
      for(const el of tuiles){el.textContent=el.dataset.cible;delete el.dataset.ecrit;}
      enregistrer();
    } else rafChiffres=requestAnimationFrame(pas);
  };
  rafChiffres=requestAnimationFrame(pas);
}
if(window.IntersectionObserver&&$("homeStrip")){
  new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting))jouerChiffres();
  },{threshold:.5}).observe($("homeStrip"));
}

/* ==========================================================
   FINITIONS (relooking anime, 2026-11-14)
   ========================================================== */
/* Relance une animation CSS portee par une classe, meme deja posee. */
function rejouerClasse(el,cls,duree){
  if(!el||mouvementCalme())return;
  el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
  clearTimeout(el["_t_"+cls]);
  el["_t_"+cls]=setTimeout(()=>el.classList.remove(cls),duree);
}
/* Copie : copyText ne sait pas quel bouton l'a demandee ; on retient le
   dernier bouton clique, et s'il date de moins d'une seconde, il recoit la
   coche (.coche) pendant un peu plus d'une seconde. */
let dernierBouton=null,dernierBoutonT=0;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("button");if(b){dernierBouton=b;dernierBoutonT=Date.now();}},true);
const copyTextSansCoche=copyText;
copyText=function(){
  const r=copyTextSansCoche.apply(this,arguments);
  if(dernierBouton&&Date.now()-dernierBoutonT<1000&&dernierBouton.classList.contains("btn")){
    const b=dernierBouton;
    b.classList.remove("coche");void b.offsetWidth;b.classList.add("coche");
    clearTimeout(b._coche);b._coche=setTimeout(()=>b.classList.remove("coche"),1400);
  }
  return r;
};
/* Retournement : toggleFlip est deja branche en onclick ; ce second
   ecouteur passe juste apres lui et fait pivoter l'echiquier redessine. */
if($("btnFlip"))$("btnFlip").addEventListener("click",()=>rejouerClasse(boardEl,"pivote",600));
/* Niveau gagne : l'echelle est reconstruite a chaque renderProgress ; on
   compare au niveau vu juste avant et on fait remplir les nouveaux crans. */
let niveauVu=null;
abonner("progression","echelle",()=>{
  const n=prog.level,ech=$("ladder");
  if(niveauVu!==null&&n>niveauVu&&ech&&!mouvementCalme()){
    for(let i=niveauVu;i<n;i++){const c=ech.children[i];if(c){c.classList.add("monte");c.style.animationDelay=((i-niveauVu)*120)+"ms";}}
  }
  niveauVu=n;
});
/* ---------- Exercices (lot 4) ---------- */
/* L'elephant devant le message (.status::before, anime dans les exercices et les finales) : saut sur une reussite,
   tete penchee sur une erreur. Web Animations sur le pseudo-element : le
   message est reecrit sans cesse (textContent, className), une classe
   posee dessus serait effacee aussitot. */
function animerCompagnon(images,duree){
  const st=$("exStatus");
  if(!st||!st.animate||mouvementCalme())return;
  try{st.animate(images,{duration:duree,easing:"cubic-bezier(.3,1.4,.5,1)",pseudoElement:"::before"});}catch(e){}
}
const SAUT_COMPAGNON=[{transform:"none"},{transform:"scale(1.1,.88)",offset:.2},{transform:"translateY(-9px) scale(.95,1.07)",offset:.5},{transform:"scale(1.04,.96)",offset:.8},{transform:"none"}];
const PENCHE_COMPAGNON=[{transform:"none"},{transform:"rotate(-12deg)",offset:.3},{transform:"rotate(-12deg)",offset:.7},{transform:"none"}];
/* Onde jade depuis la case d'arrivee du coup gagnant. */
function ondeReussite(sq){
  if(mouvementCalme()||sq==null)return;
  const c=cellOf(sq);
  if(c&&c.animate)c.animate([{boxShadow:"inset 0 0 0 0 rgba(95,191,146,.95)"},{boxShadow:"inset 0 0 0 9px rgba(95,191,146,.85)",offset:.35},{boxShadow:"inset 0 0 0 0 rgba(95,191,146,0)"}],{duration:800,easing:"ease-out"});
}
abonner("exercice:fini","compagnon",e=>{if(e.args[0]){animerCompagnon(SAUT_COMPAGNON,650);if(lastMove)ondeReussite(lastMove.to);}});
abonner("exercice:rate","compagnon",()=>{animerCompagnon(PENCHE_COMPAGNON,750);});
/* Je debute : la meme onde de reussite que les exercices. */
const debutReussiSansOnde=debutReussi;
debutReussi=function(){const r=debutReussiSansOnde.apply(this,arguments);if(lastMove)ondeReussite(lastMove.to);return r;};
/* Serie en pastilles sous le chiffre de la serie (Resoudre), et classement
   qui defile avec son ecart (+12 / -8). Releves apres chaque
   renderProgress / renderExtraStats, qui posent les vraies valeurs. */
let serieVue=null,classementVu=null,rafClassement=0;
function majPastilles(){
  const b=$("stStreak");if(!b)return;
  const stat=b.closest(".stat");if(!stat)return;
  let p=stat.querySelector(".pastilles");
  if(!p){p=document.createElement("span");p.className="pastilles";p.setAttribute("aria-hidden","true");for(let i=0;i<5;i++)p.appendChild(document.createElement("i"));b.after(p);}
  const n=prog.streak||0,allumees=Math.min(n,5);
  [...p.children].forEach((d,i)=>{d.classList.toggle("on",i<allumees);d.classList.remove("neuve");});
  if(serieVue!==null&&n>serieVue&&allumees>0&&!mouvementCalme()){const d=p.children[allumees-1];void d.offsetWidth;d.classList.add("neuve");}
  serieVue=n;
}
function majClassement(){
  const b=$("stRating");if(!b)return;
  const n=prog.rating;
  if(classementVu!==null&&n!==classementVu&&b.offsetParent&&!mouvementCalme()){
    const de=classementVu,stat=b.closest(".stat");
    if(stat){stat.removeAttribute("data-ecart");void stat.offsetWidth;stat.setAttribute("data-ecart",(n>de?"+":"")+(n-de));}
    cancelAnimationFrame(rafClassement);
    const t0=performance.now();
    const pas=now=>{
      const k=Math.min(1,(now-t0)/650),e=1-Math.pow(1-k,3);
      b.textContent=k<1?String(Math.round(de+(prog.rating-de)*e)):String(prog.rating);
      if(k<1)rafClassement=requestAnimationFrame(pas);else rafClassement=0;
    };
    rafClassement=requestAnimationFrame(pas);
  }
  classementVu=n;
}
abonner("progression","pastilles",()=>{majPastilles();majClassement();});
const renderExtraStatsSansClassement=renderExtraStats;
renderExtraStats=function(){const r=renderExtraStatsSansClassement.apply(this,arguments);majClassement();return r;};

/* Exercice du jour reussi : si le jour d'aujourd'hui vient de passer a
   "fait" dans un calendrier, il se coche avec un petit rebond. */
if(typeof renderCalendarWidget==="function"){
  const renderCalendarWidgetSansCoche=renderCalendarWidget;
  renderCalendarWidget=function(){
    const avant=document.querySelectorAll(".cal-day.today.done").length;
    const r=renderCalendarWidgetSansCoche.apply(this,arguments);
    const apres=document.querySelectorAll(".cal-day.today.done");
    if(apres.length>avant)apres.forEach(c=>rejouerClasse(c,"coche",600));
    return r;
  };
}

/* ==========================================================
   JE DEBUTE : PASSAGE D'ETAPE (2026-11-15, demande d'Alexandre)
   ========================================================== */
/* Le titre, l'explication et la consigne arrivent du cote ou l'on va :
   de la droite quand on avance, de la gauche quand on revient. Un simple
   exercice suivant dans la meme etape ne fait glisser que la consigne.
   Web Animations : debutCharger reecrit les textes, une classe serait
   perdue au rendu suivant. */
if(typeof debutCharger==="function"){
  const debutChargerAvant=debutCharger;
  let debutVu=null;
  debutCharger=function(){
    const prec=debutVu;
    const r=debutChargerAvant.apply(this,arguments);
    debutVu={c:leconCh,e:lecon.e,x:lecon.x};
    if(!prec||mouvementCalme()||mode!=="debut")return r;
    /* Autre chapitre : rien ne glisse, ce n'est pas un pas dans le meme. */
    if(prec.c!==debutVu.c)return r;
    if(prec.e===debutVu.e&&prec.x===debutVu.x)return r;
    const sens=(debutVu.e>prec.e||(debutVu.e===prec.e&&debutVu.x>prec.x))?1:-1;
    const ids=prec.e===debutVu.e?["debutStatus"]:["debutTitre","debutIntro","debutStatus","debutFin"];
    ids.forEach((id,i)=>{
      const el=document.getElementById(id);
      if(!el||el.classList.contains("hide")||!el.animate)return;
      el.animate([{opacity:0,transform:"translateX("+(24*sens)+"px)"},{opacity:1,transform:"none"}],
        {duration:360,delay:i*50,easing:"cubic-bezier(.22,.7,.3,1)",fill:"backwards"});
    });
    return r;
  };
}

/* ---------- Notation figurine (2026-11-21, demande d'Alexandre) ----------
   Les coups etaient ecrits en notation anglaise dans les 10 langues : en
   francais, « Rg1+ » se lisait « roi en g1 » alors que R y est la tour (rook),
   exercice #G59I2. Chaque lettre de piece d'un coup affiche (N, B, R, Q, K,
   et la piece d'une promotion) devient le dessin de la piece, LES MEMES
   pieces que l'echiquier (pieceSVG, pieces_browser.js), lu par les lecteurs
   d'ecran sous son nom dans la langue (« Cavalier »). Le PGN (zones de texte,
   copie, partage) garde les lettres anglaises : c'est le format que les autres
   logiciels lisent. Tout passe par sanFigurines() ; un observateur convertit
   le texte des coups ou qu'il apparaisse, sans toucher a chaque gabarit. */
const FIG_TYPE={K:"k",Q:"q",R:"r",B:"b",N:"n"};
const FIG_NOM={k:"King",q:"Queen",r:"Rook",b:"Bishop",n:"Knight"};
function figurine(lettre){
  const ty=FIG_TYPE[lettre];
  if(!ty||typeof pieceSVG!=="function")return lettre;
  /* Largeur explicite, tiree du cadre serre de la piece : une largeur
     « auto » donnait 0 dans un conteneur flex (ligne de statut). */
  const svg=pieceSVG(ty,"w",true),vb=/viewBox="[0-9.]+ [0-9.]+ ([0-9.]+) ([0-9.]+)"/.exec(svg);
  const l=vb?(1.08*vb[1]/vb[2]).toFixed(2):"0.7";
  return '<i class="fig" role="img" aria-label="'+t(FIG_NOM[ty])+'" style="width:'+l+'em">'+svg+"</i>";
}
/* Un coup : piece au debut (Nf3, Qxd8+, Rae1) et/ou promotion (e8=Q). */
const FIG_COUP=/(^|[^A-Za-z0-9])([KQRBN])([a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?)(?![A-Za-z0-9])/g;
const FIG_PROMO=/([a-h][18])=([QRBN])/g;
function sanFigurines(texte){
  const ech=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  return ech(texte)
    .replace(FIG_COUP,(m,av,p,reste)=>av+'<i class="coup">'+figurine(p)+reste+"</i>")
    .replace(FIG_PROMO,(m,cs,p)=>'<i class="coup">'+cs+"="+figurine(p)+"</i>");
}
function aFigurines(s){FIG_COUP.lastIndex=0;FIG_PROMO.lastIndex=0;const r=FIG_COUP.test(s)||FIG_PROMO.test(s);FIG_COUP.lastIndex=0;FIG_PROMO.lastIndex=0;return r;}
const FIG_HORS="INPUT,TEXTAREA,SCRIPT,STYLE,svg,CODE,.fig,[data-sans-figurines]";
function figurinerNoeud(n){
  if(n.nodeType!==3||!n.nodeValue||!aFigurines(n.nodeValue))return;
  const p=n.parentElement;
  if(!p||p.closest(FIG_HORS))return;
  /* Un seul element a la place du texte : dans un conteneur flex, des
     morceaux separes deviendraient chacun un bloc. */
  const enveloppe=document.createElement("i");
  enveloppe.className="fig-texte";
  enveloppe.innerHTML=sanFigurines(n.nodeValue);
  p.replaceChild(enveloppe,n);
}
function figurinerSous(racine){
  if(!racine)return;
  if(racine.nodeType===3){figurinerNoeud(racine);return;}
  if(racine.nodeType!==1||racine.closest&&racine.closest(FIG_HORS))return;
  const w=document.createTreeWalker(racine,NodeFilter.SHOW_TEXT,null),l=[];
  let n;while((n=w.nextNode()))if(n.nodeValue&&aFigurines(n.nodeValue))l.push(n);
  l.forEach(figurinerNoeud);
}
if(typeof MutationObserver!=="undefined"&&document.body){
  const app=document.querySelector("main")||document.body;
  figurinerSous(app);
  new MutationObserver(ms=>{
    for(const m of ms){
      if(m.type==="characterData")figurinerNoeud(m.target);
      else m.addedNodes.forEach(figurinerSous);
    }
  }).observe(document.body,{childList:true,subtree:true,characterData:true});
}
