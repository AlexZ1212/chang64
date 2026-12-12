/* ==========================================================
   DUEL DE SPRINT ET DE COORDONNEES (2026-12-12, choix A d'Alexandre)
   ========================================================== */
/* Comme le duel d'exercices (duel.js), par lien ou a un membre : on finit un
   Chang Sprint ou des Coordonnees, « Defier un ami » envoie la meme serie ;
   l'ami la joue dans le meme ordre et voit qui a gagne, puis renvoie sa
   reponse. Le plus de reussites l'emporte ; a egalite, le moins d'erreurs.
   Un duel ne change ni le record ni le niveau exercices ; il compte dans
   « Duels gagnes » (serveur, entre membres).
   Lien : #duel=<serie>&r=<reussites>-<erreurs>&n=<prenom>, et pour une
   reponse &r2=&n2=. La serie :
     Sprint      : s + les exercices, 4 caracteres en base 36 chacun ;
     Coordonnees : c + la graine (6 caracteres en base 36) + w ou b (la vue).
   Ni l'un ni l'autre n'a 20 caracteres : duelLire (duel.js) ne les prend
   jamais pour un duel d'exercices. Le serveur garde la serie dans la colonne
   exos de la table defis, et le score dans r1/r2 (t1/t2 a 0) : ni table ni
   colonne nouvelle. */
const DJ_SPRINT_N=120,DJ_MAX=999;
let djAttente=null,djDernier={s:null,c:null},djEnvoyes=[];
(async()=>{try{const r=await window.storage.get("chang64:duelsJeux");if(r&&r.value){const l=JSON.parse(r.value);if(Array.isArray(l))djEnvoyes=l.slice(-20);}}catch(e){}})();

/* ---------- serie et score ---------- */
function djSerie(exos){
  const s=String(exos||"");
  let m=s.match(/^s((?:[0-9a-z]{4}){1,150})$/);
  if(m){const ids=[];for(let i=0;i<m[1].length;i+=4)ids.push("p"+parseInt(m[1].slice(i,i+4),36));return {k:"s",ids:ids,code:s};}
  m=s.match(/^c([0-9a-z]{6})([wb])$/);
  if(m)return {k:"c",graine:m[1],vue:m[2],code:s};
  return null;
}
function djSprintCode(ids){return "s"+ids.map(id=>(+String(id).slice(1)).toString(36).padStart(4,"0")).join("");}
function djScoreLire(r){
  const m=String(r||"").match(/^(\d{1,3})-(\d{1,3})$/);
  return m?{n:+m[1],e:+m[2]}:null;
}
function djScoreTexte(j){return Math.min(j.n,DJ_MAX)+"-"+Math.min(j.e,DJ_MAX);}
/* >0 si a fait mieux que b. */
function djComparer(a,b){return (a.n-b.n)||(b.e-a.e);}
/* Les noms, selon le type. */
function djEntete(k){return k==="s"?t("Sprint duel"):t("Coordinates duel");}
/* « Ton ami » au milieu d'une phrase : sans majuscule. */
function djMinuscule(x){return x.charAt(0).toLocaleLowerCase()+x.slice(1);}
function djErreurs(e){return t(e===1?"{n} mistake":"{n} mistakes",{n:e});}

/* ---------- le lien ---------- */
function djLien(serie,a,b){
  const p=(j,k)=>"&r"+k+"="+djScoreTexte(j)+(j.nom?"&n"+k+"="+encodeURIComponent(j.nom):"");
  return baseUrl()+"#duel="+serie.code+p(a,"")+(b?p(b,"2"):"");
}
function djLire(h){
  const m=String(h||"").match(/[#&]duel=([0-9a-z]{8,601})(?=&|$)/);if(!m)return null;
  const serie=djSerie(m[1]);if(!serie)return null;
  const joueur=k=>{
    const r=h.match(new RegExp("[#&]r"+k+"=(\\d{1,3}-\\d{1,3})(?=&|$)"));
    const j=r&&djScoreLire(r[1]);if(!j)return null;
    const nn=h.match(new RegExp("[#&]n"+k+"=([^&]{1,200})"));
    if(nn){try{j.nom=duelPropre(decodeURIComponent(nn[1]));}catch(e){j.nom="";}}else j.nom="";
    return j;
  };
  const a=joueur("");if(!a)return null;
  return {serie:serie,a:a,b:joueur("2")};
}

/* ---------- ce que le Sprint et les Coordonnees demandent ---------- */
/* startRush (ui2.js) : la file du duel a la place de la file tiree au sort,
   et les exercices de toute partie, pour un duel a lancer ensuite. */
function duelJeuSprint(r,file){
  const d=djAttente&&djAttente.serie.k==="s"?djAttente:null;
  if(d){
    djAttente=null;
    const par=new Map(RUSH_POOL.map(p=>[p.id,p])),f=d.serie.ids.map(id=>par.get(id)).filter(Boolean);
    if(f.length){file.length=0;file.push(...f);r.duel=d;}
  }
  r.ids=file.slice(0,DJ_SPRINT_N).map(p=>p.id);
}
/* startCoord (ui3.js) : la graine du duel, ou null pour une graine neuve. */
function duelJeuCoord(){
  const d=djAttente&&djAttente.serie.k==="c"?djAttente:null;
  if(!d)return null;
  djAttente=null;
  return d;
}
/* Fin d'une epreuve ordinaire : on garde de quoi la proposer en duel, et
   « Defier un ami » apparait dans la fenetre de fin. */
function duelJeuNoter(k,x){
  djDernier[k]=x;
  const b=$("resultDefier");if(b)b.classList.toggle("hide",!x);
}
/* Fin d'une epreuve de duel : la fenetre du resultat, a la place de la
   fenetre de fin (pas de record, pas de « Rejouer »). */
function duelJeuFini(d,moi){
  moi.nom=duelNomCourant();
  const adv=d.adv,c=djComparer(moi,adv);
  if(typeof bxMarquer==="function"){
    if(c>0){bxMarquer("duel_gagne");if(adv.membre)bxMarquer("mb_defi_gagne");}
    bxVerifier();
  }
  if(adv.membre&&typeof cp!=="undefined"&&cp){djRepondreMembre(d.serie,adv,moi);return;}
  const nomAdv=adv.nom||t("Your friend");
  duelLienCourant=()=>djLien(d.serie,adv,Object.assign({},moi,{nom:duelNomCourant()}));
  duelOuvrir(djTete(d.serie.k,c>0?t("You win!"):c<0?t("{name} wins!",{name:nomAdv}):t("Perfect tie!"),t("Send your answer so {name} sees the result.",{name:adv.nom||djMinuscule(t("Your friend"))}))+
    djTableau(t("You"),moi,nomAdv,adv)+DUEL_FILET+
    duelPartage(t("I played your chang64 duel, here is my result:"))+
    '<div class="duel-boutons"><button type="button" class="btn" data-dj-nouveau="'+d.serie.k+'">'+echapper(t("New duel"))+'</button><button type="button" class="btn" data-duel-fermer>'+echapper(t("Close"))+"</button></div>");
  duelMajLien();
}
/* Un duel recu d'un membre : la reponse part au serveur, pas dans un lien
   (comme cpdRepondre, compte_ecrans.js). */
function djRepondreMembre(serie,adv,moi){
  const c=djComparer(moi,adv);
  duelOuvrir(djTete(serie.k,c>0?t("You win!"):c<0?t("{name} wins!",{name:adv.nom}):t("Perfect tie!"),"")+
    djTableau(t("You"),moi,adv.nom,adv)+
    '<p class="duel-note" id="djRepMsg" aria-live="polite">'+echapper(t("Syncing…"))+"</p>"+
    '<div class="duel-boutons"><button type="button" class="btn primary" data-dj-nouveau="'+serie.k+'" data-cpd-revanche="'+echapper(adv.nom)+'" data-duel-premier>'+echapper(t("Rematch"))+
    '</button><button type="button" class="btn" data-duel-fermer>'+echapper(t("Close"))+"</button></div>");
  const envoyer=async()=>{
    const r=await cpApi("POST","defi-repondre",{id:adv.membre,r:djScoreTexte(moi),t:0});
    const m=$("djRepMsg");if(!m)return;
    if(r.s===200){m.textContent=t("Your answer has been sent to {name}.",{name:adv.nom});if(typeof notifsAvis==="function")notifsAvis("defiFini",adv.membre);if(typeof cpdT!=="undefined")cpdT=0;if(typeof cpdCharger==="function")cpdCharger(true);return;}
    if(r.s===404){m.textContent="";return;}
    poserHtml(m,echapper(t("Your answer could not be sent. Check your network."))+' <button type="button" class="linkbtn cp-lien" id="djReessayer">'+echapper(t("Try again"))+"</button>");
    const b=$("djReessayer");if(b)b.onclick=()=>{m.textContent=t("Syncing…");envoyer();};
  };
  envoyer();
}

/* ---------- fenetres ---------- */
function djTete(k,titre,sous,medaille){
  return duelMedaille(medaille||"duel_gagne")+'<p class="bilan-entete">'+echapper(djEntete(k))+'</p><h2 id="duelTitre">'+echapper(titre)+"</h2>"+(sous?'<p class="bilan-sous">'+echapper(sous)+"</p>":"");
}
function djTuiles(k,j){
  const tuile=(i,v,mot)=>'<div class="bilan-tuile" style="--i:'+i+'"><b>'+v+"</b><span>"+echapper(mot)+"</span></div>";
  return '<div class="bilan-tuiles">'+tuile(0,j.n,k==="s"?t("Solved"):t("Squares found"))+tuile(1,j.e,t(j.e===1?"Mistake":"Mistakes"))+"</div>";
}
function djLigne(nom,j,gagne){
  return '<li class="duel-ligne'+(gagne?" gagne":"")+'"><span class="duel-qui">'+echapper(nom)+"</span><b>"+j.n+'</b><span class="duel-temps">'+echapper(djErreurs(j.e))+"</span></li>";
}
function djTableau(nomA,a,nomB,b){
  const c=djComparer(a,b);
  return '<ul class="duel-tableau">'+djLigne(nomA,a,c>0)+djLigne(nomB,b,c<0)+"</ul>";
}
function djRegle(k){
  return '<p class="duel-regle">'+echapper(k==="s"?t("Three minutes, three lives. Most puzzles solved wins. If you are level, fewer mistakes wins."):t("Thirty seconds. Most squares found wins. If you are level, fewer mistakes wins."))+"</p>";
}
/* « Defier un ami » : le duel de l'epreuve qu'on vient de finir. Point
   « duel:cree » (aiguillage.js) : l'envoi a un membre (compte_ecrans.js)
   s'ajoute apres, comme pour le duel d'exercices. */
function duelJeuCreer(k){
  const x=djDernier[k];if(!x)return;
  const serie=k==="s"?djSerie(djSprintCode(x.ids)):djSerie("c"+x.graine+x.vue);
  if(!serie)return;
  const moi={n:x.n,e:x.e};
  if(typeof bxMarquer==="function"){bxMarquer("duel_lien");bxVerifier();}
  djEnvoyes.push({c:serie.code.slice(0,9),r:djScoreTexte(moi)});djEnvoyes=djEnvoyes.slice(-20);
  try{window.storage.set("chang64:duelsJeux",JSON.stringify(djEnvoyes));}catch(e){}
  const rb=$("resultBanner");if(rb&&!rb.classList.contains("hide")){rb.className="result hide";resultDismissed=true;}
  duelJeuCree(serie,moi);
}
function duelJeuCree(serie,moi){return aiguiller("duel:cree",this,arguments,duelJeuCreeDessiner);}
function duelJeuCreeDessiner(serie,moi){
  const k=serie.k;
  duelLienCourant=()=>djLien(serie,Object.assign({},moi,{nom:duelNomCourant()}),null);
  duelOuvrir(djTete(k,t("Duel ready"),k==="s"?t("Send the link: your friend plays the same puzzles, in the same order, and tries to beat you."):t("Send the link: your friend gets the same squares, in the same order, and tries to beat you."),"duel_lien")+
    djTuiles(k,moi)+DUEL_FILET+
    duelPartage(k==="s"?t("A Sprint duel on chang64: {n} puzzles in three minutes, can you beat me?",{n:moi.n}):t("A Coordinates duel on chang64: {n} squares in thirty seconds, can you beat me?",{n:moi.n}))+
    '<button type="button" class="btn duel-fermer" data-duel-fermer>'+echapper(t("Close"))+"</button>");
  duelMajLien();
}
/* Un lien recu : un duel a relever, ou la reponse a un duel. */
function djRecu(d){
  if(duelOccupe()){setTimeout(()=>djRecu(d),3000);return;}
  setMode("puzzles",{screen:"menu"});
  const k=d.serie.k;
  if(d.b){
    const moiA=djEnvoyes.some(e=>e.c===d.serie.code.slice(0,9)&&e.r===djScoreTexte(d.a));
    const nomA=moiA?t("You"):(d.a.nom||t("Player 1")),nomB=d.b.nom||(moiA?t("Your friend"):t("Player 2"));
    const c=djComparer(d.a,d.b);
    const titre=c===0?t("Perfect tie!"):moiA?(c>0?t("You win!"):t("{name} wins!",{name:nomB})):t("{name} wins!",{name:c>0?nomA:nomB});
    duelLienCourant=null;
    duelOuvrir(djTete(k,titre,moiA?t("{name} played your duel.",{name:nomB}):t("Duel result"))+
      djTableau(nomA,d.a,nomB,d.b)+DUEL_FILET+
      '<div class="duel-boutons"><button type="button" class="btn primary" data-dj-nouveau="'+k+'" data-duel-premier>'+echapper(t("Rematch"))+'</button><button type="button" class="btn" data-duel-fermer>'+echapper(t("Close"))+"</button></div>");
    return;
  }
  djProposer(d.serie,d.a);
}
/* La fenetre d'un duel a relever (lien ou membre). */
function djProposer(serie,adv){
  const k=serie.k,nom=adv.nom;
  const titre=k==="s"?(nom?t("{name} challenges you to a Sprint",{name:nom}):t("A friend challenges you to a Sprint"))
    :(nom?t("{name} challenges you at Coordinates",{name:nom}):t("A friend challenges you at Coordinates"));
  const sous=k==="s"?t("The same puzzles, in the same order, for both of you. The score to beat:")
    :serie.vue==="b"?t("The same squares, in the same order, seen from Black's side. The score to beat:"):t("The same squares, in the same order, seen from White's side. The score to beat:");
  duelOuvrir(djTete(k,titre,sous)+djTuiles(k,adv)+djRegle(k)+DUEL_FILET+
    '<div class="duel-boutons"><button type="button" class="btn primary" data-dj-jouer data-duel-premier>'+echapper(t("Play the duel"))+'</button><button type="button" class="btn" data-duel-fermer>'+echapper(t("Not now"))+"</button></div>");
  $("duel")._dj={serie:serie,adv:adv};
}
/* « Jouer le duel » : l'ecran de depart du Sprint ou des Coordonnees, avec
   le score a battre ; la serie est prise au depart (duelJeuSprint,
   duelJeuCoord). Quitter l'ecran avant de commencer oublie le duel. */
function djJouer(serie,adv){
  duelFermer();
  const rb=$("resultBanner");if(rb&&!rb.classList.contains("hide")){rb.className="result hide";resultDismissed=true;}
  if(serie.k==="s"){
    if(typeof rush!=="undefined"&&rush)rushEnd(t("Stopped."));
    trainView="sprint";setMode("train");
    djAttente={serie:serie,adv:adv};
    if(!RUSH_POOL&&typeof loadRushPool==="function")loadRushPool();
    beginRushFlow();
    $("readyTitle").textContent=t("Sprint duel");
    const rec=$("readyRecord");
    if(rec){rec.textContent=adv.n;const mot=rec.nextElementSibling;if(mot)mot.textContent=t("To beat");}
  }else{
    if(typeof coord!=="undefined"&&coord)stopCoord();
    trainView="coord";setMode("train");
    djAttente={serie:serie,adv:adv};
    const cs=$("coordSide");
    if(cs)for(const x of cs.children)x.setAttribute("aria-pressed",String(x.dataset.v===serie.vue));
    beginCoordFlow();
    flipped=serie.vue==="b";render();
    const rs=$("readySide");if(rs)rs.classList.add("hide");
    $("readyTitle").textContent=t("Coordinates duel");
    $("readySub").textContent=t("Score to beat: {n}",{n:adv.n});
  }
  goTop();
}
/* « Nouveau duel », « Revanche » : une epreuve ordinaire, puis « Defier un ami ». */
function djNouveau(k){
  duelFermer();
  if(k==="s"){const c=$("cardSolveSprint");if(c)c.click();}
  else{const c=$("cardSolveCoord");if(c)c.click();}
}
{
  const r=$("duel");
  if(r)r.addEventListener("click",e=>{
    if(e.target.closest("[data-dj-jouer]")){const d=r._dj;if(d)djJouer(d.serie,d.adv);return;}
    const n=e.target.closest("[data-dj-nouveau]");
    if(n){djNouveau(n.dataset.djNouveau);return;}
  });
  /* « Defier un ami » dans la fenetre de fin du Sprint et des Coordonnees. */
  const ou=$("resultErreurs")||$("resultAnalyse");
  if(ou&&!$("resultDefier")){
    const b=document.createElement("button");
    b.type="button";b.className="btn hide";b.id="resultDefier";b.textContent=t("Challenge a friend");
    ou.parentNode.insertBefore(b,ou.nextSibling);
    b.addEventListener("click",()=>duelJeuCreer(document.body.dataset.entrainement==="coord"?"c":"s"));
  }
}
/* Un duel a relever n'attend que sur l'ecran de depart : ailleurs, il est oublie. */
abonner("ecran","duel_jeux",{avant(e){if(djAttente&&e.args[0]!=="train")djAttente=null;}});
/* Lien profond, apres celui du duel d'exercices. */
abonner("lien:lire","duel_jeux",{avant(e){const d=djLire(location.hash||"");if(d)e.remplacer({kind:"duelJeu",d:d});}});
abonner("lien:appliquer","duel_jeux",{avant(e){const d=e.args[0];if(d&&d.kind==="duelJeu"){djRecu(d.d);e.remplacer(true);}}});
