/* ==========================================================
   BADGES ILLUSTRES (2026-11-15, chantier gamification valide par Alexandre)
   ========================================================== */
/* 182 badges en medailles (bronze, argent, or, jade borde d'or pour les jours
   speciaux), chacun avec un nom, un symbole et une anecdote d'echecs. Colle a
   la fin de ui3.js par build_site.js, qui injecte la liste des identifiants.
   - Les textes (nom, condition, anecdote) et les medailles (metal + symbole
     SVG) vivent dans data/badges-<langue>.json et data/badges-medailles.json,
     charges a la demande : 200 Ko de dessins n'alourdissent pas la page.
   - Les 42 anciens identifiants sont gardes : personne ne perd un badge.
   - Les nouveaux compteurs vivent dans prog.bx : f (badges a evenement,
     drapeau pose une fois), j (jours d'activite), c (petits compteurs).
     Ils ne comptent qu'a partir de cette version, sans effet retroactif.
   - Detection : bxDetecter() remplace le coeur de checkBadges() (ui2.js,
     point « badges:verifier ») ; l'annonce reste
     bravoAnnoncer(), qui attend toujours la fin d'un chrono ou d'une partie. */
const BX_LISTE=__BADGES_LISTE__;
/* Familles pas encore jouables : leurs badges n'apparaissent pas. */
const BX_CACHEES=[];
const BX_THEMES={winning_capture:"Winning capture",double_attack:"Double attack",skewer:"Skewer",
  mate_in_two:"Mate in two",winning_move:"Winning move",knight_fork:"Knight fork",mate_in_one:"Mate in one",
  back_rank_mate:"Back-rank mate",pin:"Pin",pawn_fork:"Pawn fork",deflection:"Deflection",
  quiet_move:"Quiet move",mate_in_three:"Mate in three"};
const BX_EG=["kq","kr","krr","kbn","kp"];
const BX_JOURS=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];

/* Les badges visibles remplacent l'ancienne liste, dans le meme tableau (du
   code et des tests parcourent BADGES). */
BADGES.length=0;
for(const [id,f] of BX_LISTE)if(!BX_CACHEES.includes(f))BADGES.push({id:id,f:f,type:"bx"});

/* ---------- Donnees a la demande ---------- */
let bxTextes=null,bxMedailles=null,bxCharge=null;
function bxLangue(){return (document.documentElement.lang||"en").slice(0,2);}
function bxCharger(){
  if(typeof fetch!=="function")return Promise.resolve(false);
  if(!bxCharge)bxCharge=Promise.all([
    fetch("/data/badges-"+bxLangue()+".json").then(r=>r.json()).catch(()=>fetch("/data/badges-en.json").then(r=>r.json())),
    fetch("/data/badges-medailles.json").then(r=>r.json())
  ]).then(([tx,md])=>{bxTextes=tx;bxMedailles=md;return true;}).catch(()=>{bxCharge=null;return false;});
  return bxCharge;
}
function bxTexte(id,i){return bxTextes&&bxTextes[id]?bxTextes[id][i]:"";}
function bxUi(cle,vars){
  let s=(bxTextes&&bxTextes._ui&&bxTextes._ui[cle])||cle;
  if(vars)for(const k in vars)s=s.split("{"+k+"}").join(vars[k]);
  return s;
}
/* Nom affiche d'un badge : son nom illustre une fois les textes charges. */
badgeLabel=function(b){return bxTexte(b.id,0)||b.id;};

/* ---------- Dessin d'une medaille ---------- */
const BX_METAUX={
  bronze:{face:["#F0B98C","#C07A47","#7A4321"],tranche:["#D99566","#6A381A"],grave:"#4A2410"},
  argent:{face:["#FFFFFF","#C9CFCC","#7E8784"],tranche:["#E4E8E6","#5E6765"],grave:"#2F3634"},
  or:{face:["#FFF0C2","#E9B44C","#9C6512"],tranche:["#F6CF77","#7A4C0C"],grave:"#4E3104"},
  jade:{face:["#C9F2DC","#5FBF92","#1F6B4A"],tranche:["#F6CF77","#7A4C0C"],grave:"#0C3524"},
  ombre:{face:["#2C3532","#232B28","#1A201E"],tranche:["#2A3230","#141917"],grave:"rgba(236,234,227,.16)"}
};
let bxN=0;
/* Symbole grave : une copie claire decalee d'un demi-pixel fait le relief.
   Une medaille pas encore gagnee est sombre, son symbole a peine visible.
   Les jours du dessin (--oeil : oeil du cavalier, contours des pieces, tete
   du mouton) sont de VRAIS creux depuis le 2026-11-22 : le symbole sert de
   masque (blanc = grave, noir = creux) a un aplat de la couleur de gravure.
   Avant, un jour etait peint d'une couleur unie, celle du milieu de la face :
   sur le degrade du metal il faisait une tache, comme un voile (badge
   « Tondu », remarque d'Alexandre). Un jour qui deborde de la silhouette ne
   se voit donc plus du tout.
   Dans le masque, --oeil vaut toujours #000 : on l'ecrit en clair (2026-12-01).
   Un var() dans un attribut SVG (stroke="var(--oeil)") marche dans Chrome et
   Firefox (verifie), mais c'est un piege connu des anciens Safari ; le noir
   ecrit en clair donne exactement le meme dessin partout. */
function bxMedaille(id,gagne){
  const md=bxMedailles&&bxMedailles[id];
  const metal=gagne&&md?md[0]:"ombre",m=BX_METAUX[metal],sym=md?md[1].replace(/var\(--oeil\)/g,"#000"):"",i="bxm"+(++bxN);
  /* Pas de reflet clair sous l'elephant du logo : il tracait un liseré entre
     sa tete et son corps (01/12, remarque d'Alexandre). */
  const relief=gagne&&sym.indexOf('data-elephant="1"')<0&&!(md&&md[2]==="sans-relief");
  return '<svg class="bx-medaille bx-'+metal+'" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><defs>'+
    '<radialGradient id="'+i+'f" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="'+m.face[0]+'"/><stop offset=".45" stop-color="'+m.face[1]+'"/><stop offset="1" stop-color="'+m.face[2]+'"/></radialGradient>'+
    '<linearGradient id="'+i+'t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+m.tranche[0]+'"/><stop offset="1" stop-color="'+m.tranche[1]+'"/></linearGradient>'+
    '<linearGradient id="'+i+'r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
    '<clipPath id="'+i+'c"><circle r="54"/></clipPath>'+
    '<mask id="'+i+'m" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120"><g transform="scale(1.45)" style="color:#fff;--oeil:#000">'+sym+'</g></mask></defs>'+
    (gagne?'<circle r="56" cy="3" fill="rgba(0,0,0,.45)"/>':"")+
    '<circle r="55" fill="url(#'+i+'t)"/><circle r="47" fill="url(#'+i+'f)"/>'+
    '<circle r="43" fill="none" stroke="'+m.grave+'" stroke-opacity=".35" stroke-width="1"/>'+
    '<circle r="47" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/>'+
    (relief?'<rect class="bx-relief" x="-60" y="-60" width="120" height="120" transform="translate(0 .9)" fill="#fff" opacity=".45" mask="url(#'+i+'m)"/>':"")+
    '<rect class="bx-grave" x="-60" y="-60" width="120" height="120" fill="'+m.grave+'" mask="url(#'+i+'m)"/>'+
    (gagne?'<g clip-path="url(#'+i+'c)"><rect class="bx-reflet" x="-22" y="-80" width="30" height="160" fill="url(#'+i+'r)" transform="rotate(22)" opacity=".7"/></g>':"")+
    "</svg>";
}

/* ---------- Compteurs ---------- */
function bxEtat(){
  if(!prog.bx||typeof prog.bx!=="object")prog.bx={};
  const b=prog.bx;
  if(!b.f||typeof b.f!=="object")b.f={};
  if(!b.j||typeof b.j!=="object")b.j={};
  if(!b.c||typeof b.c!=="object")b.c={};
  return b;
}
function bxMarquer(id){const b=bxEtat();if(!b.f[id]){b.f[id]=1;return true;}return false;}
function bxCle(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
/* Un exercice rate vient d'etre reussi une 5e fois, a quelques jours d'ecart :
   il sort de la file des erreurs (finishPuzzle, ui.js). Avant le 01/12 rien
   n'en gardait la trace ; ce compteur nourrit la pastille « sus par coeur »
   et les medailles err_*. Appele en fin d'exercice : la fenetre Bravo
   arrive donc a la fin, jamais pendant. */
function bxErreurSue(){const b=bxEtat();b.c.errSues=(typeof b.c.errSues==="number"?b.c.errSues:0)+1;if(typeof checkBadges==="function")checkBadges();}
function bxVerifier(){if(typeof checkBadges==="function")checkBadges();saveProg();}
/* Une activite (exercice reussi, partie ou finale terminee, Makruk...) :
   jour d'activite, jour de la semaine, jours speciaux, week-end, retour. */
function bxActivite(){
  const b=bxEtat(),d=new Date(),cle=bxCle(d);
  if(b.j[cle])return;
  const jours=Object.keys(b.j).sort(),dernier=jours[jours.length-1];
  if(dernier&&(d-new Date(dernier+"T12:00:00"))/864e5>=30)bxMarquer("ex_retour");
  b.j[cle]=1;
  bxMarquer("sem_"+BX_JOURS[d.getDay()]);
  const md=String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0");
  bxMarquer("fete_"+md);
  const debutAn=new Date(d.getFullYear(),0,1),rang=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-debutAn)/864e5)+1;
  if(rang===64)bxMarquer("fete_jour64");
  if(d.getDay()===0){const s=new Date(d);s.setDate(s.getDate()-1);if(b.j[bxCle(s)])bxMarquer("ex_weekend");}
  if(d.getDay()===6){const s=new Date(d);s.setDate(s.getDate()+1);if(b.j[bxCle(s)])bxMarquer("ex_weekend");}
}
/* Exercice du jour reussi du lundi au dimanche d'une meme semaine. */
function bxSemaineDuJour(){
  const log=prog.dailyLog||{};
  for(const k of Object.keys(log)){
    const d=new Date(k+"T12:00:00");if(d.getDay()!==1)continue;
    let ok=true;
    for(let i=0;i<7&&ok;i++){const x=new Date(d);x.setDate(d.getDate()+i);ok=!!log[bxCle(x)];}
    if(ok)return true;
  }
  return false;
}

/* ---------- Condition de chaque badge ---------- */
function bxAcquis(id){
  const p=prog,b=bxEtat();let r;
  if(b.f[id])return true;
  if((r=id.match(/^solved_(\d+)$/)))return (p.solved||0)>=+r[1];
  if((r=id.match(/^days_(\d+)$/)))return (p.days||0)>=+r[1];
  if((r=id.match(/^total_(\d+)$/)))return Object.keys(b.j).length>=+r[1];
  if((r=id.match(/^rating_(\d+)$/)))return (p.rating||0)>=+r[1];
  if((r=id.match(/^theme_([a-z_]+?)(?:_(10|100))?$/)))return ((p.themeSolved||{})[BX_THEMES[r[1]]]||0)>=(+r[2]||25);
  if((r=id.match(/^sprint_(\d+)$/)))return (p.rushBest||0)>=+r[1];
  if((r=id.match(/^coord_(\d+)$/)))return (p.coordBest||0)>=+r[1];
  if((r=id.match(/^jour_(\d+)$/)))return Object.keys(p.dailyLog||{}).length>=+r[1];
  if(id==="jour_semaine")return bxSemaineDuJour();
  if(id==="eg_toutes")return BX_EG.every(e=>b.f["eg_"+e]||(p.endgames||{})[e]!==undefined);
  /* Les 10 finales a jouer jusqu'au bout (finales_jouables.js, 2026-12-06). */
  if(id==="fj_toutes")return typeof fjToutesReussies==="function"&&fjToutesReussies();
  if((r=id.match(/^eg_(kq|kr|krr|kbn|kp)$/)))return (p.endgames||{})[r[1]]!==undefined;
  if(id==="sem_toute")return BX_JOURS.every(j=>b.f["sem_"+j]);
  if(id==="jeu_10")return (b.c.vic||0)>=10;
  if((r=id.match(/^ouv_(5|15|30)$/)))return (Array.isArray(b.c.ouvFam)?b.c.ouvFam.length:0)>=+r[1];
  /* Erreurs a revoir (chantier 20, 01/12) : exercices rates sus par coeur,
     compte par bxErreurSue a la 5e reussite espacee. */
  if((r=id.match(/^err_(\d+)$/)))return (b.c.errSues||0)>=+r[1];
  /* Entraineur d'ouvertures (2026-12-06) : ouvertures sues sur cet appareil (ouvertures.js). */
  if((r=id.match(/^rep_(\d+)$/)))return typeof ouvBilan==="function"&&ouvBilan().ouvSues>=+r[1];
  /* Defis de la semaine (defis.js). */
  if(id==="defi_1")return (b.c.defisFaits||0)>=1;
  if(id==="defi_10")return (b.c.defisFaits||0)>=10;
  if(id==="defi_52")return (b.c.defisFaits||0)>=52;
  if(id==="defi_parfait")return (b.c.semParfaites||0)>=1;
  if(id==="defi_mois")return (b.c.semParfaites||0)>=4;
  /* Elo contre l'ordinateur (2026-11-22) : 20 parties classees, puis les
     paliers, lus sur le record garde dans la progression (prog.eloOrdi). */
  if(id==="eo_etabli")return !!(p.eloOrdi&&p.eloOrdi.n>=20);
  if((r=id.match(/^eo_(\d+)$/))){const e=p.eloOrdi;return !!(e&&e.n>0&&Math.max(+e.r||0,+e.pic||0)>=+r[1]);}
  if(id==="debut_fini")return typeof debutFini==="function"&&debutFini();
  if((r=id.match(/^debut_(\d)$/)))return !!(debut&&debut.faites&&debut.faites.includes(+r[1]-1));
  return false;
}
function bxDetecter(){
  ensureProgFields();bxEtat();
  let gagne=null;const nouveaux=[];
  for(const b of BADGES){
    if(prog.badges.includes(b.id))continue;
    if(bxAcquis(b.id)){prog.badges.push(b.id);prog.badgeDates[b.id]=Date.now();gagne=b;nouveaux.push(b);}
  }
  if(nouveaux.length)bravoAnnoncer(nouveaux);
  return gagne;
}
/* Point « badges:verifier » (checkBadges, ui2.js ; aiguillage.js,
   2026-11-29) : la detection complete remplace le coeur de ui2.js, comme
   autrefois l'affectation checkBadges=function. */
abonner("badges:verifier","badges",{avant(e){e.remplacer(bxDetecter());}});
/* ---------- Rattrapage (2026-11-22, choix d'Alexandre) ----------
   Un badge merite par le passe (parties deja comptees par le serveur, Elo
   deja atteint, amis deja dans la liste) entre dans la collection SANS la
   fenetre Bravo : une seule annonce discrete dit combien de badges ont ete
   ajoutes, et un toucher ouvre la collection. La fenetre Bravo reste
   reservee a ce qu'on vient de gagner, en fin de partie.
   bxAdopter(ids) : parmi ces badges, ceux qui sont acquis et pas encore dans
   la collection y entrent tout de suite. Plusieurs sources arrivent l'une
   apres l'autre au chargement (progression, fiche du serveur, liste d'amis) :
   l'annonce attend quelques secondes pour les reunir. */
let bxAdoptes=0,bxAdoptesT=0,bxAdoptesAutres=false;
/* quoi : d'ou viennent ces badges, pour la phrase de l'annonce (rien : des
   parties deja jouees ; "chemin" : des lecons, des boss, le test). */
function bxAdopter(ids,quoi){
  ensureProgFields();bxEtat();
  let n=0;
  for(const id of ids||[]){
    if(prog.badges.includes(id)||!BADGES.some(b=>b.id===id)||!bxAcquis(id))continue;
    prog.badges.push(id);prog.badgeDates[id]=Date.now();n++;
  }
  if(!n)return 0;
  saveProg();
  bxAdoptes+=n;
  if(quoi)bxAdoptesAutres=true;
  clearTimeout(bxAdoptesT);
  bxAdoptesT=setTimeout(bxAdoptesAnnoncer,4000);
  return n;
}
function bxAdoptesAnnoncer(){
  const n=bxAdoptes,autres=bxAdoptesAutres;bxAdoptes=0;bxAdoptesAutres=false;
  if(!n)return;
  try{renderBadgeSummary();if(typeof menuResume==="function")menuResume();}catch(e){}
  if(typeof objAnnoncer!=="function")return;
  objAnnoncer("badges",t(n===1?"{n} badge added":"{n} badges added",{n:n}),t(autres?"For what you have already done. Tap to see them.":"For the games you have already played. Tap to see them."),()=>{
    if(typeof menuOuvrir==="function"&&typeof menuVue==="function"){menuOuvrir();menuVue("badges");}
  });
}
/* Ce que cet appareil sait deja sans le serveur : l'Elo contre l'ordinateur,
   et une victoire en Tout doux (fait jeu_niv6 pose depuis le 24/11, badge
   ajoute le 28/11). */
function bxAdopterLocal(){return bxAdopter(BADGES.filter(b=>/^eo_|^jeu_niv6$/.test(b.id)).map(b=>b.id));}

/* ---------- Evenements ---------- */
/* Exercices : heure, sans erreur, sans indice, apres une erreur, marathon. */
let bxIndice=false;
if(typeof hintPuzzle==="function"){const av=hintPuzzle;hintPuzzle=function(){bxIndice=true;return av.apply(this,arguments);};}
if(typeof loadPuzzle==="function")abonner("exercice:charge","badges",{avant(){bxIndice=false;}});
if(typeof registerWrong==="function")abonner("exercice:rate","badges",{avant(){bxEtat().c.sansErreur=0;}});
abonner("exercice:fini","badges",{
  /* Rend vrai si l'exercice compte : un exercice deja reussi aujourd'hui ne
     compte pas deux fois (exoRejoue, ui.js). */
  avant(e){
    const won=e.args[0];
    if(won&&typeof exoRejoue==="function"&&exoRejoue())return false;
    if(won){
      const b=bxEtat(),h=new Date().getHours(),cle=bxCle(new Date());
      bxActivite();
      if(h<5)bxMarquer("ex_hibou");else if(h<7)bxMarquer("ex_coq");
      if(typeof puzzleTries==="number"&&puzzleTries>0)bxMarquer("ex_tetu");
      if(typeof puzzleTries==="number"&&puzzleTries>=3)bxMarquer("lec_acharne");
      else b.c.sansErreur=(b.c.sansErreur||0)+1;
      if(bxIndice||hintShown)b.c.sansIndice=0;else b.c.sansIndice=(b.c.sansIndice||0)+1;
      if((b.c.sansErreur||0)>=10)bxMarquer("ex_huit_dames");
      if((b.c.sansIndice||0)>=10)bxMarquer("ex_sans_filet");
      if(b.c.jour!==cle){b.c.jour=cle;b.c.jourN=0;}
      if(++b.c.jourN>=50)bxMarquer("ex_marathon");
    }
    return true;
  },
  apres(e,compte){if(compte&&e.args[0])bxVerifier();}
});
/* Finales : chaque finale gagnee, et le pat par megarde. */
{
  const av=endEndgame;
  endEndgame=function(kind){
    const r=av.apply(this,arguments);
    bxActivite();
    if(kind==="checkmate"&&eg&&eg.scen)bxMarquer("eg_"+eg.scen.id);
    if(String(kind).indexOf("stalemate")===0)bxMarquer("eg_pat");
    bxVerifier();
    return r;
  };
}
/* Coordonnees : 20 justes sans une erreur. */
{
  const av=stopCoord;
  stopCoord=function(){
    if(coord&&coord.score>=20&&!coord.misses)bxMarquer("coord_parfait");
    if(coord&&coord.score>0)bxActivite();
    return av.apply(this,arguments);
  };
}
/* Parties contre l'ordinateur : une fois la partie enregistree. */
/* Point « partie:enregistree » (aiguillage.js) : « avant » note si la partie
   etait deja enregistree, « apres » le lit. */
abonner("partie:enregistree","badges",{
  avant(){return gameSaved;},
  apres(e,avant){
    /* Une partie d'entrainement du chemin (handicap, coup repris) compte
       comme une activite du jour, mais ne donne aucun badge de partie. */
    if(!avant&&gameSaved&&resultInfo&&typeof partieEntrainement==="function"&&partieEntrainement()){bxActivite();bxVerifier();return;}
    if(!avant&&gameSaved&&resultInfo){
      const b=bxEtat(),k=resultInfo.kind;
      bxActivite();
      if(k==="draw")bxMarquer("jeu_nulle");
      /* Lecons apprises (2026-11-15) : la defaite devient un apprentissage. */
      const niv=typeof niveauPartie==="function"?niveauPartie():botLevel;
      if(niv===4)bxMarquer("lec_courage");
      b.c.perduNiv=b.c.perduNiv&&typeof b.c.perduNiv==="object"?b.c.perduNiv:{};
      if(k==="lose"){
        bxMarquer("lec_premiere");
        b.c.perduNiv[niv]=1;
        b.c.defaite=Date.now();
        if(isFlagged())bxMarquer("lec_temps");
        if(game.isCheckmate()&&Math.ceil(gameUci.length/2)<10)bxMarquer("lec_berger");
      }
      if(k==="win"&&b.c.perduNiv[niv])bxMarquer("lec_remontada");
      if(k==="win"){
        b.c.vic=(b.c.vic||0)+1;
        bxMarquer("jeu_victoire");
        bxMarquer("jeu_niv"+niv);
        if(myColor===B)bxMarquer("jeu_noirs");
        const cat=(tcCurrent()||{}).cat;
        if(cat==="bullet")bxMarquer("jeu_bullet");
        if(cat==="blitz")bxMarquer("jeu_blitz");
        if(cat==="rapid")bxMarquer("jeu_rapide");
        if(cat==="classical")bxMarquer("jeu_classique");
        if(isFlagged())bxMarquer("jeu_temps");
        if(game.isCheckmate()&&Math.ceil(gameUci.length/2)<20)bxMarquer("jeu_express");
      }
      if(!gameStartFen)bxOuvertures(sanList,game.history,myColor,k==="win"?"win":k==="lose"?"loss":"draw",game.isCheckmate());
      bxVerifier();
    }
  }
});
/* Entre amis : l'invitation, une partie terminee, puis la revanche. */
let bxAmiFini=false;
{
  const av=newAmiGame;
  newAmiGame=function(){
    bxMarquer("ami_invite");
    if(bxAmiFini)bxMarquer("ami_revanche");
    bxAmiFini=false;
    const r=av.apply(this,arguments);
    bxVerifier();
    return r;
  };
  const av2=saveFinishedAmiGame;
  saveFinishedAmiGame=function(){
    const avant=amiGameSaved,r=av2.apply(this,arguments);
    if(!avant&&amiGameSaved){
      bxAmiFini=true;bxMarquer("ami_partie");bxActivite();
      bxOuvertures(amiSan,amiGame.history,amiColor,amiResultCode(),amiGame.isCheckmate());
      bxVerifier();
    }
    return r;
  };
}
/* ---------- Ouvertures (2026-11-15) ----------
   En fin de partie (ordinateur ou ami, position de depart normale), on relit
   les coups : seuls ceux du joueur comptent. Les coups poses par un lien
   #line= (pages Ouvertures et Pieges, "jouer cette ligne") ne sont pas de
   lui : bxPrecharge en garde le nombre, remis a zero a chaque nouvelle
   partie. res : "win", "loss" ou "draw" du point de vue du joueur. */
let bxPrecharge=0;
if(typeof setupGame==="function"){const av=setupGame;setupGame=function(){bxPrecharge=0;return av.apply(this,arguments);};}
/* Point « lien:appliquer » (aiguillage.js) : apres le coeur. */
abonner("lien:appliquer","badges",e=>{const d=e.args[0];if(e.resultat&&d&&d.kind==="line")bxPrecharge=sanList.length;});
function bxOuvertures(san,hist,moi,res,mat){
  if(!Array.isArray(san)||!san.length)return;
  const s=san.map(cleanSan),n=s.length,b=bxEtat(),L=n-1,gagne=res==="win"&&mat,perdu=res==="loss"&&mat;
  const debut=(...l)=>l.every((x,i)=>s[i]===x);
  const mien=i=>i>=bxPrecharge&&(i%2===0?W:B)===moi;
  const joue=(i,x)=>s[i]===x&&mien(i);
  const m=(id,ok)=>{if(ok)bxMarquer(id);};
  /* Jouer une ouverture celebre. */
  m("ouv_italienne",debut("e4","e5","Nf3","Nc6")&&joue(4,"Bc4"));
  m("ouv_espagnole",debut("e4","e5","Nf3","Nc6")&&joue(4,"Bb5"));
  m("ouv_sicilienne",debut("e4")&&joue(1,"c5"));
  m("ouv_francaise",debut("e4")&&joue(1,"e6"));
  m("ouv_carokann",debut("e4")&&joue(1,"c6"));
  m("ouv_gambit_dame",debut("d4","d5")&&joue(2,"c4"));
  m("ouv_scandinave",debut("e4")&&joue(1,"d5"));
  m("ouv_anglaise",joue(0,"c4"));
  m("ouv_gambit_roi",debut("e4","e5")&&joue(2,"f4"));
  m("ouv_londres",joue(0,"d4")&&[2,4,6].some(i=>joue(i,"Bf4")));
  /* Par le nom du livre d'ouvertures aussi (2026-11-16, remarque
     d'Alexandre : pas de badge apres une espagnole) : une ouverture atteinte
     par un autre ordre de coups compte, du moment que le joueur est le camp
     qui la choisit (les Blancs pour l'espagnole, les Noirs pour la
     sicilienne...). */
  if(bxPrecharge===0&&typeof detectOpening==="function"){
    const o=detectOpening(san),nom=o&&o.name||"";
    const PAR_NOM=[["ouv_italienne",/^Italian Game/,W],["ouv_espagnole",/^Ruy Lopez/,W],["ouv_sicilienne",/^Sicilian Defense/,B],
      ["ouv_francaise",/^French Defense/,B],["ouv_carokann",/^Caro-Kann/,B],["ouv_gambit_dame",/^Queen's Gambit/,W],
      ["ouv_scandinave",/^Scandinavian Defense/,B],["ouv_anglaise",/^English Opening/,W],["ouv_gambit_roi",/^King's Gambit/,W]];
    for(const [id,re,camp] of PAR_NOM)m(id,moi===camp&&re.test(nom));
  }
  /* Pieges et attaques. */
  m("ouv_fegatello",debut("e4","e5","Nf3","Nc6","Bc4","Nf6","Ng5","d5","exd5","Nxd5")&&joue(10,"Nxf7"));
  m("ouv_traxler",debut("e4","e5","Nf3","Nc6","Bc4","Nf6","Ng5")&&joue(7,"Bc5"));
  m("ouv_berger",gagne&&mien(L)&&(moi===W?s[L]==="Qxf7"&&L<=6:s[L]==="Qxf2"&&L<=7));
  m("ouv_shilling",gagne&&moi===B&&debut("e4","e5","Nf3","Nc6","Bc4")&&joue(5,"Nd4")&&joue(L,"Nf3"));
  m("ouv_englund",gagne&&moi===B&&debut("d4")&&joue(1,"e5")&&joue(L,"Qc1"));
  m("ouv_damiano",res==="win"&&moi===W&&debut("e4","e5","Nf3","f6")&&joue(4,"Nxe5"));
  /* Mat de Legal : l'adversaire prend ta dame, tu mates au plus deux coups
     plus tard, dans tes dix premiers coups, sans avoir pris la sienne. */
  if(gagne&&mien(L)&&L<=(moi===W?18:19)&&hist&&hist.length===n){
    const dame=i=>{const h=hist[i],c=h&&h.m&&h.m.captured;return !!c&&pT(c)===Q;};
    for(let i=L-1;i>=Math.max(bxPrecharge,L-3);i--){
      if(!mien(i)&&dame(i)){
        let echange=false;for(let j=Math.max(0,i-1);j<=L;j++)if(mien(j)&&dame(j))echange=true;
        if(!echange)bxMarquer("ouv_legal");
        break;
      }
    }
  }
  /* Lecons apprises. */
  if(bxPrecharge===0&&perdu){
    let miens=0;for(let i=0;i<n;i++)if(mien(i))miens++;
    m("lec_sot",miens<=2);
    m("lec_tondu",!mien(L)&&(moi===B?s[L]==="Qxf7"&&L<=6:s[L]==="Qxf2"&&L<=7));
  }
  /* Collection : familles d'ouvertures differentes (nom du livre). */
  if(bxPrecharge===0&&n>=4&&typeof detectOpening==="function"){
    const o=detectOpening(san);
    if(o&&o.name){
      const fam=o.name.split(":")[0].trim();
      b.c.ouvFam=Array.isArray(b.c.ouvFam)?b.c.ouvFam:[];
      if(!b.c.ouvFam.includes(fam))b.c.ouvFam.push(fam);
    }
  }
}
/* Page a lire pour chaque badge d'ouverture : l'ouverture elle-meme (pages
   Ouvertures) ou le piege (pages Pieges, adresses dans data/pieges.json). */
const BX_LIENS={ouv_italienne:["o","Italian Game"],ouv_espagnole:["o","Ruy Lopez"],ouv_sicilienne:["o","Sicilian Defense"],
  ouv_francaise:["o","French Defense"],ouv_carokann:["o","Caro-Kann Defense"],ouv_gambit_dame:["o","Queen's Gambit"],
  ouv_scandinave:["o","Scandinavian Defense"],ouv_anglaise:["o","English Opening"],ouv_gambit_roi:["o","King's Gambit"],
  ouv_londres:["o","London System"],ouv_traxler:["o","Italian Game"],
  ouv_fegatello:["p","fried-liver-attack"],ouv_berger:["p","scholars-mate"],lec_tondu:["p","scholars-mate"],
  ouv_legal:["p","legals-mate"],ouv_shilling:["p","blackburne-shilling-trap"],ouv_englund:["p","englund-gambit-trap"],
  ouv_damiano:["p","damiano-defence-punished"]};
let bxPieges=null;
function bxLien(id){
  const e=BX_LIENS[id];if(!e)return null;
  if(e[0]==="o")return typeof openingHref==="function"?openingHref(e[1]):null;
  const l=bxPieges&&(bxPieges[bxLangue()]||bxPieges.en);
  return l&&l[e[1]]||null;
}
function bxPoserLien(id){
  const a=$("bravoLien");if(!a)return;
  if(!bxPieges&&BX_LIENS[id]&&BX_LIENS[id][0]==="p"&&typeof fetch==="function")
    fetch("/data/pieges.json").then(r=>r.json()).then(d=>{bxPieges=d;bxPoserLien(id);}).catch(()=>{});
  const h=bxLien(id);
  a.classList.toggle("hide",!h);
  if(!h){a.removeAttribute("href");return;}
  a.href=h;
  a.textContent=BX_LIENS[id][0]==="o"?t("Discover this opening"):t("See the trap");
}
/* Je debute : une etape reussie compte comme une activite. */
if(typeof debutReussi==="function"){const av=debutReussi;debutReussi=function(){bxActivite();const r=av.apply(this,arguments);bxVerifier();return r;};}
if(typeof debutPremierePartie==="function"){const av=debutPremierePartie;debutPremierePartie=function(){const r=av.apply(this,arguments);bxVerifier();return r;};}
/* Makruk : makruk.js (fichier a part) envoie ses evenements. */
window.addEventListener("chang64:makruk",e=>{
  const d=e.detail||{};
  bxActivite();
  if(d.type==="coup")bxMarquer("mk_partie");
  if(d.type==="promotion")bxMarquer("mk_promotion");
  if(d.type==="fin"){
    if(d.raison==="comptage")bxMarquer("mk_comptage");
    if(d.mode==="ordi"&&d.gagnant===d.camp)bxMarquer(["mk_facile","mk_moyen","mk_difficile"][d.niveau]||"mk_facile");
  }
  bxVerifier();
});
/* Curiosites. */
{const av=toggleFlip;toggleFlip=function(){bxMarquer("ex_retourne");const r=av.apply(this,arguments);bxVerifier();return r;};}
{const av=showCode;showCode=function(){const r=av.apply(this,arguments);bxMarquer("ex_code");bxVerifier();return r;};}
{const av=editApplyDrop;editApplyDrop=function(){const r=av.apply(this,arguments);if(bxMarquer("ex_editeur"))bxVerifier();return r;};}
{const av=shareButtons;shareButtons=function(container){
  const r=av.apply(this,arguments);
  if(container&&!container.dataset.bxPartage){
    container.dataset.bxPartage="1";
    container.addEventListener("click",e=>{if(e.target.closest("a,button")&&bxMarquer("ex_partage"))bxVerifier();});
  }
  return r;
};}
{const an=$("resultAnalyse");if(an)an.addEventListener("click",()=>{
  const perdue=resultInfo&&resultInfo.kind==="lose";
  const a=bxMarquer("ex_analyse"),l=perdue&&bxMarquer("lec_analyse");
  if(a||l)bxVerifier();
});}
/* Abandon d'une partie contre l'ordinateur ; nouvelle partie lancee moins
   de deux minutes apres une defaite ; serie de jours qui repart apres une
   coupure. */
if(typeof resignGame==="function"){const av=resignGame;resignGame=function(){
  const avant=resigned,r=av.apply(this,arguments);
  if(avant===null&&resigned!==null){bxMarquer("lec_abandon");bxVerifier();}
  return r;
};}
if(typeof newGame==="function"){const av=newGame;newGame=function(){
  const b=bxEtat();
  if(b.c.defaite&&Date.now()-b.c.defaite<120000){b.c.defaite=0;bxMarquer("lec_rancunier");}
  const r=av.apply(this,arguments);
  bxVerifier();
  return r;
};}
if(typeof bumpStreak==="function"){const av=bumpStreak;bumpStreak=function(){
  ensureProgFields();
  const auj=bxCle(new Date()),hier=new Date();hier.setDate(hier.getDate()-1);
  if(prog.lastDay&&prog.lastDay!==auj&&prog.lastDay!==bxCle(hier))bxMarquer("lec_reprise");
  return av.apply(this,arguments);
};}
/* Au chargement : langues essayees, application installee. Apres la lecture
   de la progression (loadProg est asynchrone), d'ou le delai. */
setTimeout(()=>{
  const b=bxEtat(),l=bxLangue();
  b.c.langues=Array.isArray(b.c.langues)?b.c.langues:[];
  if(!b.c.langues.includes(l))b.c.langues.push(l);
  if(b.c.langues.length>=2)bxMarquer("ex_langue");
  const app=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
  if(app)bxMarquer("ex_app");
  /* Les paliers d'Elo deja atteints avant la creation de leurs badges
     entrent dans la collection sans fenetre (rattrapage). */
  bxAdopterLocal();
  bxVerifier();
},2500);

/* ---------- Jamais pendant le jeu ----------
   Regle d'Alexandre (15/11) : recompenses, badges et annonces s'affichent en
   fin de partie, de defi ou d'exercice, jamais pendant. bravoOccupe (ui2.js)
   ne couvrait que la pendule, le Sprint, les Coordonnees, le Makruk et la
   promotion ; on y ajoute toute partie en cours (meme sans pendule), un
   exercice affiche et pas encore fini, une finale en cours et une etape de
   Je debute pas encore reussie. La fenetre et les annonces attendent. */
function bxVisibleEl(id){const e=$(id);return !!(e&&e.offsetParent);}
{
  const av=bravoOccupe;
  bravoOccupe=function(){
    if(av.apply(this,arguments))return true;
    if(mode==="play"&&gameStarted&&!resultInfo&&!isReviewGame)return true;
    if(mode==="friend"&&amiStarted&&!resultInfo&&amiMoves.length>0)return true;
    if(mode==="puzzles"&&puzzle&&!puzzleDone&&bxVisibleEl("exStatus"))return true;
    if(eg&&!eg.done&&bxVisibleEl("egStatus"))return true;
    /* lecon : l'etape a l'ecran, de « Je debute » ou d'un autre chapitre du
       chemin ; le test de placement attend lui aussi sa derniere position. */
    if(mode==="debut"&&typeof testEnCours==="function"&&testEnCours())return true;
    /* Le resultat du test est a l'ecran : la lecon restee derriere lui n'est
       pas en cours (2026-11-23, badges du test de placement). */
    if(mode==="debut"&&typeof testOuvert==="function"&&testOuvert())return false;
    if(mode==="debut"&&lecon&&!lecon.ok&&leconEtapes()[lecon.e]&&leconEtapes()[lecon.e].exos[lecon.x])return true;
    return false;
  };
}
/* ---------- Fenetre de gain ---------- */
/* La medaille tombe en tournant, se pose, le reflet la traverse, puis des
   rayons tournent doucement derriere (direction validee le 15/11). Plusieurs
   badges d'un coup : la premiere medaille en grand, les autres en petit. */
{
  const av=bravoTenter;
  bravoTenter=function(){
    /* Les fichiers arrivent d'habitude bien avant (prechargement au repos).
       Hors ligne au tout premier passage, on n'attend pas plus de 2 s : la
       fenetre s'ouvre quand meme, sans medaille. */
    if(!bxTextes||!bxMedailles){
      const args=arguments;let fait=false;
      const go=()=>{if(!fait){fait=true;av.apply(this,args);}};
      bxCharger().then(go);setTimeout(go,2000);
      return;
    }
    return av.apply(this,arguments);
  };
}
/* La medaille la plus precieuse en grand : jade, or, argent, bronze ; a
   metal egal, l'ordre des familles (les exercices avant les jours). */
const BX_RANG={jade:4,or:3,argent:2,bronze:1};
function bxTrier(liste){
  /* Les lecons apprises passent toujours apres les badges de victoire. */
  const rang=b=>(b.f==="lecons"?-1:0)*10+(bxMedailles&&bxMedailles[b.id]?BX_RANG[bxMedailles[b.id][0]]||0:0);
  const ordre=b=>BADGES.findIndex(x=>x.id===b.id);
  return liste.slice().sort((a,b)=>rang(b)-rang(a)||ordre(a)-ordre(b));
}
/* Une medaille a la fois (2026-11-15, choix d'Alexandre) : chaque badge a
   sa page, avec son nom et son anecdote ; "Suivant" tourne la page, et
   "Continuer" n'apparait que sur la derniere. Sous le texte, la rangee des
   petites medailles montre ou l'on en est (celle de la page en cours est
   allumee). Echap ou un clic a cote ferment tout. */
let bxPages=[],bxPage=0;
function bxAfficherPage(premiere){
  const r=$("bravo"),b=bxPages[bxPage];if(!r||!b)return;
  const socle=$("bravoSocle"),noms=$("bravoNoms"),tx=$("bravoTexte"),autres=$("bravoAutres"),ok=$("bravoOk");
  r.classList.remove("bx-fiche");
  poserHtml(socle.querySelector(".bx-piece3d"),bxMedaille(b.id,true));
  poserHtml(noms,"");
  const d=document.createElement("div");d.textContent=badgeLabel(b);noms.appendChild(d);
  tx.textContent=bxTexte(b.id,2);tx.classList.toggle("hide",!tx.textContent);
  bxPoserLien(b.id);
  poserHtml(autres,bxPages.length>1?bxPages.map((x,i)=>'<span class="bx-page'+(i===bxPage?" en-cours":"")+'">'+bxMedaille(x.id,true)+"</span>").join(""):"");
  autres.setAttribute("aria-hidden","true");
  const dernier=bxPage>=bxPages.length-1;
  ok.textContent=dernier?t("Continue"):t("Next");
  ok.onclick=dernier?bravoFermer:()=>{bxPage++;bxAfficherPage(false);ok.focus();};
  $("bravoTitre").textContent=t("Congratulations");
  r.classList.remove("bx-joue","bx-tourne");void r.offsetWidth;
  r.classList.add(premiere?"bx-joue":"bx-tourne");
  bxNettete(socle.querySelector(".bx-piece3d"));
  if(typeof SON!=="undefined"&&SON.medaille)SON.medaille(premiere&&!mouvementCalme()?0.95:0.05,!premiere);
}
/* Grande medaille floue et en gros pixels sur iPhone (capture d'Alexandre du
   27/11, badge « Tetu ») ; la petite, juste dessous, etait nette. Ce n'est
   pas un chargement rate : la medaille arrive par une animation 3D qui part
   du quart de sa taille, et Safari dessine alors le symbole (un masque SVG)
   a cette petite taille, puis se contente de l'agrandir. A la fin de
   l'arrivee, on sort la medaille de la 3D (.bx-pose) et on la fait
   redessiner : Safari la peint alors a sa vraie taille. */
function bxNettete(piece){
  if(!piece)return;
  piece.classList.remove("bx-pose");
  const fin=e=>{
    if(e.target!==piece||!/^bx(Entree|Pivote)$/.test(e.animationName))return;
    piece.removeEventListener("animationend",fin);
    piece.classList.add("bx-pose");
    const s=piece.querySelector("svg");
    if(s){s.style.opacity=".999";requestAnimationFrame(()=>{s.style.opacity="";});}
  };
  piece.addEventListener("animationend",fin);
}
bravoRemplir=function(){
  bxPages=bxTrier(bravoFile||[]);bxPage=0;
  bxAfficherPage(true);
};
/* Fiche d'un badge, depuis la collection : meme fenetre, sans la chute. */
function bxFiche(id){
  const r=$("bravo");if(!r)return;
  const gagne=prog.badges.includes(id),d=prog.badgeDates[id];
  if(!bravoPret){
    bravoPret=true;
    $("bravoOk").onclick=bravoFermer;
    r.addEventListener("click",e=>{if(e.target===r)bravoFermer();});
    document.addEventListener("keydown",bravoTouche,true);
  }
  bravoAvant=document.activeElement;
  bravoFile=[];
  poserHtml($("bravoSocle").querySelector(".bx-piece3d"),bxMedaille(id,gagne));
  $("bravoTitre").textContent=bxTexte(id,0);
  poserHtml($("bravoNoms"),"");
  const c=document.createElement("div");c.className="bx-condition";
  c.textContent=gagne&&d?bxUi("Won on {date}",{date:fmtDayMonth(d)+"/"+new Date(d).getFullYear()}):gagne?"":bxUi("To unlock: {c}",{c:bxTexte(id,1)});
  if(c.textContent)$("bravoNoms").appendChild(c);
  /* Un badge gagne dit aussi comment il l'a ete (2026-11-17) : avant, la
     condition disparaissait de la fiche une fois le badge acquis. */
  if(gagne&&bxTexte(id,1)){const k=document.createElement("div");k.className="bx-condition bx-comment";k.textContent=bxTexte(id,1);$("bravoNoms").appendChild(k);}
  const tx=$("bravoTexte");tx.textContent=bxTexte(id,2);tx.classList.remove("hide");
  bxPoserLien(id);
  poserHtml($("bravoAutres"),"");
  $("bravoOk").textContent=t("Continue");$("bravoOk").onclick=bravoFermer;
  r.classList.add("bx-fiche");r.classList.remove("bx-joue","bx-tourne");
  r.hidden=false;
  if(gagne){void r.offsetWidth;r.classList.add("bx-brille");setTimeout(()=>r.classList.remove("bx-brille"),1300);}
  $("bravoOk").focus();
}

/* ---------- Collection ---------- */
/* Toutes les medailles par famille ; une medaille se touche pour ouvrir sa
   fiche. Les badges de motifs peu fournis restent caches tant qu'ils ne sont
   pas gagnes (meme regle qu'avant, motifPropose). */
function bxVisible(b){
  /* Les badges de ligue restent caches tant que les ligues ne sont pas
     ouvertes (50 membres actifs) : on ne montre pas une medaille impossible a
     gagner. L'ecran « Ma ligue » note l'ouverture (bxmLigue). */
  if(b.f==="ligues")return !!bxEtat().c.ligues||prog.badges.includes(b.id);
  /* Tournois du week-end (2026-11-30) : caches tant que le serveur n'en a
     annonce aucun (interrupteur eteint) ; tournoi_ecrans.js note l'ouverture. */
  if(b.f==="tournois")return !!bxEtat().c.tournois||prog.badges.includes(b.id);
  const r=b.id.match(/^theme_([a-z_]+?)(?:_(10|100))?$/);
  return !r||motifPropose(BX_THEMES[r[1]])||prog.badges.includes(b.id);
}
/* el : la grille a remplir (celle de Resoudre par defaut, ou celle du menu). */
renderBadges=function(el){
  el=el&&el.nodeType?el:$("badgeGrid");if(!el)return;
  ensureProgFields();
  /* La collection est reservee aux inscrits (2026-11-18) : sans compte, on
     garde le compte des badges gagnes et une invitation. Les badges se
     gagnent toujours, et la fenetre Bravo les annonce comme avant. */
  if(typeof estMembre==="function"&&!estMembre()){
    const vis=BADGES.filter(bxVisible);
    poserHtml(el,'<div class="menu-tuiles membre-large"><div class="menu-tuile"><b>'+prog.badges.filter(id=>vis.some(x=>x.id===id)).length+"/"+vis.length+"</b><span>"+echapper(t("Badges"))+"</span></div></div>"+
      inviteMembre("Create a free account to open your badge collection: every medal, its story, and what is left to win."));
    return;
  }
  /* Sans les fichiers (pas encore arrives, ou hors ligne au premier
     passage), la grille se dessine quand meme, puis se redessine. */
  if(!bxTextes||!bxMedailles)bxCharger().then(ok=>{if(ok)renderBadges(el);});
  let h="",fam="";
  for(const b of BADGES.filter(bxVisible)){
    if(b.f!==fam){fam=b.f;h+='<h3 class="bx-famille">'+echapper(bxUi("famille:"+fam))+"</h3>";}
    const g=prog.badges.includes(b.id);
    h+='<button type="button" class="badge bx-carte'+(g?" unlocked":"")+'" data-bx="'+b.id+'">'+bxMedaille(b.id,g)+
      '<span class="bx-nom">'+echapper(badgeLabel(b))+"</span></button>";
  }
  poserHtml(el,h);
  bxNomsAjuster(el);
};
/* Un nom de badge ne se coupe plus au milieu d'un mot (2026-11-24, remarque
   d'Alexandre sur Safari : « Échauffemen / t »). Dans Chrome, « Échauffement »
   tenait de justesse dans sa carte (74,6 px pour 74,6) ; la police de Safari
   est un peu plus large. Un mot plus large que la carte fait donc baisser la
   taille de ce seul nom, jusqu'a 11 px (9,5 avant le 7/12). Un mot qui porte un trait d'union
   conditionnel (allemand, russe : badges-textes) se coupe a ce trait, comme
   avant ; overflow-wrap:anywhere reste le dernier recours. Mesure quand la
   grille est visible (le menu l'affiche juste apres l'avoir remplie). */
function bxNomsAjuster(el){
  if(!el||typeof requestAnimationFrame!=="function")return;
  requestAnimationFrame(()=>{
    const noms=el.querySelectorAll(".bx-nom");
    if(!noms.length||!el.getClientRects().length)return;
    const sonde=document.createElement("span");
    sonde.style.cssText="position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap";
    document.body.appendChild(sonde);
    for(const e of noms){
      e.style.fontSize="";
      const w=e.clientWidth;if(!w)continue;
      const cs=getComputedStyle(e);
      sonde.style.font=cs.font;sonde.style.letterSpacing=cs.letterSpacing;
      let max=0;
      for(const mot of e.textContent.split(/[\s ]+/)){
        if(!mot)continue;
        sonde.textContent=mot.replace(/­/g,"");const l=sonde.getBoundingClientRect().width;
        /* Un mot a trait d'union conditionnel est reduit s'il tient a 11 px ; sinon il se coupe a ce trait.
           11 et non plus 9,5 : lot 11 (7/12, planche 43), plus aucun texte sous 11 points ; un nom long passe sur deux lignes. */
        if(mot.indexOf("­")>=0&&l*11/parseFloat(cs.fontSize)>w)continue;
        max=Math.max(max,l);
      }
      if(max>w)e.style.fontSize=Math.max(11,Math.floor(parseFloat(cs.fontSize)*w/max*10)/10)+"px";
    }
    sonde.remove();
  });
}
if(typeof window!=="undefined")window.addEventListener("resize",()=>{for(const id of ["badgeGrid","menuBadgeGrid"]){const g=document.getElementById(id);if(g)bxNomsAjuster(g);}});
function echapper(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
renderBadgeSummary=function(){
  const sum=$("badgeSummary"),recent=$("badgeRecentGrid");
  if(!sum||!recent)return;
  ensureProgFields();
  const total=BADGES.filter(bxVisible).length;
  sum.textContent=t("{n}/{total} unlocked",{n:prog.badges.filter(id=>BADGES.some(b=>b.id===id)).length,total:total});
  if(!bxTextes||!bxMedailles)bxCharger().then(ok=>{if(ok)renderBadgeSummary();});
  const ids=prog.badges.filter(id=>BADGES.some(b=>b.id===id)).sort((a,b)=>(prog.badgeDates[b]||0)-(prog.badgeDates[a]||0)).slice(0,6);
  poserHtml(recent,ids.map(id=>'<button type="button" class="badge bx-carte unlocked" data-bx="'+id+'">'+bxMedaille(id,true)+
    '<span class="bx-nom">'+echapper(bxTexte(id,0)||id)+"</span></button>").join(""));
};
document.addEventListener("click",e=>{
  const c=e.target.closest&&e.target.closest("[data-bx]");
  if(c)bxFiche(c.dataset.bx);
});
/* Les fichiers des badges arrivent quand le navigateur est libre, pour que
   la premiere medaille gagnee s'affiche sans attente. */
(window.requestIdleCallback||(f=>setTimeout(f,3000)))(()=>bxCharger());
