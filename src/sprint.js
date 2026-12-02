/* Chang Sprint, l'apparence seulement (2026-12-02, chantier 35).

   Les regles, la pendule, le score et le record restent dans ui2.js
   (startRush, rushRender, rushNext, rushEnd), qui appelle ces fonctions :
   le bandeau d'une ligne, les vies en pastilles, la rangee des exercices
   faits, la fenetre de depart et la fenetre de fin. Rien ici n'arrete ni ne
   ralentit la pendule, rien n'est envoye. */

/* La feuille de style voyage avec le programme et non dans la page : celle-ci
   est pres de son plafond (check_poids_script.js). Tout vise #rushBar : le
   bandeau du tournoi (.rushbar seule) garde ses trois boites. */
{const st=document.createElement("style");st.id="sprintStyle";st.textContent=`
#rushBar{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin:0;padding:8px 14px 10px;overflow:hidden;background-color:var(--slate);border:1px solid var(--rule);border-radius:var(--r-l)}
#rushBar .rushitem{min-width:0;padding:0;background:none;border:0}
#rushBar .rush-score{display:flex;align-items:baseline;gap:6px;text-align:left}
#rushBar .rush-score b{font-size:20px}
#rushBar #rushScoreMot{font-size:12.5px;letter-spacing:0;text-transform:none;white-space:nowrap}
#rushBar .rush-temps b{font-size:28px;line-height:34px;font-variant-numeric:tabular-nums}
#rushStrikes{display:flex;gap:6px;justify-content:flex-end}
#rushStrikes i{width:22px;height:22px;box-sizing:border-box;border-radius:50%}
#rushStrikes .vie{background-color:var(--brass)}
#rushFil{position:absolute;left:0;bottom:0;width:100%;height:3px;background-color:var(--brass)}
#rushFil.urgent{background-color:var(--brick)}
html[data-mouvement="calme"] #rushFil{display:none}
@media(prefers-reduced-motion:reduce){#rushFil{display:none}}
#sprintCol:not(:has(#rushBar:not(.hide))){display:none}
.rush-suite{display:none}
#sprintCouleur{display:none;position:relative;z-index:1;align-items:center;justify-content:center;gap:10px;width:100%;max-width:var(--sprint-cote,none);height:36px;margin:0 auto;box-sizing:border-box;overflow:hidden;font-size:16px;font-weight:600;white-space:nowrap;border:1px solid #8b9696;border-radius:var(--r);background-color:#EDE3D5;color:#14181a}
#sprintCouleur.noirs{background-color:#14181a;color:#EDE3D5}
#sprintCouleur svg{flex:none;display:block;width:28px;height:28px;border-radius:4px;background-color:#4A6A68}
#sprintCouleur.noirs svg{background-color:#EDE3D5}
body.rush-on[data-entrainement="sprint"] #appLayout:has(#pane-train:not(.hide)):has(#rushBar:not(.hide)) #sprintCouleur{display:flex}
#sprintCouleur.change>*{animation:sprintCouleur .25s ease-out}
@keyframes sprintCouleur{from{transform:translateY(100%)}}
html[data-mouvement="calme"] #sprintCouleur>*{animation:none}
@media(prefers-reduced-motion:reduce){#sprintCouleur>*{animation:none!important}}
body[data-entrainement="sprint"] #appLayout:has(#pane-train:not(.hide)) .board-frame{max-width:var(--sprint-cote,none);margin-inline:auto}
.rush-on .rush-suite{display:flex;justify-content:safe center;gap:6px;height:24px;margin-top:8px;overflow-x:auto;scrollbar-width:none}
.rush-suite::-webkit-scrollbar{display:none}
.rush-suite i{flex:none;width:24px;height:24px}
.rush-on #exPanel .theme-row{display:none}
#readyBanner.sprint .result-card{display:flex;flex-direction:column}
#readyBanner.sprint #readySub{display:none}
#readyBanner.sprint .ready-sprint{display:contents}
#readyBanner.sprint .picto{order:-1;align-self:center;margin-bottom:10px}
.ready-tuiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 14px;padding:0;list-style:none}
.ready-tuiles li{min-width:0;padding:8px 4px;background-color:var(--ink);border:1px solid var(--rule);border-radius:var(--r)}
.ready-tuiles strong{display:block;font:600 18px/1.3 'JetBrains Mono',monospace;color:var(--chalk)}
.ready-tuiles em{display:block;font-size:12px;font-style:normal;color:var(--sage)}
#resultBanner.sprint .result-card{padding:12px 16px;max-width:360px}
#resultBanner.sprint #resultTitle{font-size:20px;margin:0}
.result-score{margin:0;font:700 48px/54px 'JetBrains Mono',monospace;color:var(--chalk)}
#resultBanner.record #resultTitle,#resultBanner.record .result-score{color:var(--brass)}
#resultBanner.sprint #resultSub{margin-bottom:6px;font-size:13px}
#resultBanner.sprint .rushHistory{justify-content:safe center;margin:2px 0 0;padding:2px 0 4px;scrollbar-width:none}
#resultBanner.sprint #rushHistoryNote{margin:0 0 10px;font-size:12.5px}
#resultBanner.sprint .result-actions{flex-direction:row}
#resultBanner.sprint .result-actions .btn{width:auto;flex:1 1 auto;min-width:0;min-height:44px;padding:8px 4px;line-height:1.15;white-space:nowrap}
#resultBanner.sprint #resultClose{margin-top:6px}
.reviewing-rush .reviewNav{justify-content:center}
.reviewing-rush .reviewNav button:not(.linkbtn){width:44px;height:44px;padding:0;border-radius:50%}
.reviewing-rush .reviewNav #btnRushSummary{flex-basis:100%;margin:0;text-align:center}
.reviewing-rush #reviewPos,.reviewing-rush #solPos{min-width:130px;text-align:center}
#rushLauncher{text-align:center}
#rushLauncher .btnrow:not(:has(.btn:not(.hide))){display:none}
@media(min-width:861px){
  body[data-entrainement="sprint"] #appLayout:has(#pane-train:not(.hide)){--sprint-cote:calc(100vh - 246px)}
  @supports(height:1svh){body[data-entrainement="sprint"] #appLayout:has(#pane-train:not(.hide)){--sprint-cote:calc(100svh - 246px)}}
  #sprintCol{margin-bottom:14px}
  #rushLauncher .btnrow:has(#btnRushAgain){margin-top:12px}
  #sprintCol #rushBar:not(.hide){display:flex;flex-direction:column;gap:6px;padding:18px 16px 22px}
  #sprintCol .rush-temps{order:-1}
  #sprintCol .rush-temps b{font-size:44px;line-height:52px}
  #sprintCol .rush-score b{font-size:24px}
  #sprintCol #rushStrikes{margin-top:4px}
  #sprintCol #rushStrikes i{width:26px;height:26px}
}
@media(max-width:860px){
  /* Le bandeau garde sa place avant, pendant et apres la partie : l'echiquier
     ne saute ni au depart ni a la fin. */
  body[data-entrainement="sprint"] #appLayout:has(#pane-train:not(.hide)) #rushBar{display:grid!important}
}
@media(max-width:599px){
  body[data-entrainement="sprint"] #appLayout:has(#pane-train:not(.hide)){--sprint-cote:max(260px,calc(100vh - 380px))}
  @supports(height:1svh){body[data-entrainement="sprint"] #appLayout:has(#pane-train:not(.hide)){--sprint-cote:max(260px,calc(100svh - 380px))}}
  body.rush-on[data-entrainement="sprint"] #exPanel{padding:8px 12px}
  #readyBanner.sprint .result-card,#resultBanner.sprint .result-card{flex:none;width:min(320px,calc(100vw - 40px));max-width:none}
}
@media(max-width:599px) and (max-height:720px){
  #readyBanner.sprint .result-card{padding:8px 14px}
  #readyBanner.sprint .picto{margin-bottom:4px}
  #readyBanner.sprint .ready-tuiles{margin:6px 0 8px}
  #readyBanner.sprint .ready-tuiles li{padding:4px}
  #resultBanner.sprint .result-card{padding:6px 12px}
  #resultBanner.sprint .result-score{font-size:34px;line-height:38px}
  #resultBanner.sprint #resultSub{margin-bottom:2px}
  #resultBanner.sprint #rushHistoryNote{margin-bottom:6px}
  #resultBanner.sprint #resultClose{margin-top:2px;padding-block:2px}
}
`;document.head.appendChild(st);}

/* Ce que la page n'a pas a porter (elle est pres de son plafond) : les
   morceaux du Sprint sont poses ici, au meme endroit qu'avant. */
function sprintPoser(ou,html,avant){
  if(!ou)return;
  const e=document.createElement("div");
  poserHtml(e,html);
  ou.parentNode.insertBefore(e.firstElementChild,avant?ou:ou.nextSibling);
}
sprintPoser($("rushBar"),'<span class="visually-hidden" id="rushAnnonce" role="status"></span>');
sprintPoser(document.querySelector("#appLayout .board-side .board-wrap"),'<div id="sprintCouleur" role="status"></div>');
sprintPoser($("tipResume"),'<div class="ready-sprint hide" id="readySprint"><div class="picto" id="readySprintPicto" aria-hidden="true"></div><ul class="ready-tuiles"><li><strong>3</strong><em>'+t("Minutes")+'</em></li><li><strong>3</strong><em>'+t("Lives")+'</em></li><li><strong id="readyRecord">0</strong><em>'+t("Best")+'</em></li></ul></div>',true);
sprintPoser($("resultTitle"),'<p class="result-score hide" id="resultScore"></p>');
sprintPoser($("resultAnalyse"),'<button class="btn hide" id="resultErreurs" type="button">'+t("Review my mistakes")+'</button>');
sprintPoser($("exStatus"),'<div class="rush-suite" id="rushSuite" aria-hidden="true"></div>');
sprintPoser($("rushSlot"),'<div id="sprintCol"></div>',true);

/* Grand ecran : le bandeau passe dans la colonne de droite et l'echiquier ne
   bouge plus au depart. Sur telephone et tablette il reste au-dessus de
   l'echiquier, sa place dans le document. */
const SPRINT_LARGE=typeof matchMedia==="function"?matchMedia("(min-width:861px)"):null;
function sprintPlacer(){
  const bar=$("rushBar"),col=$("sprintCol"),cote=document.querySelector("#appLayout .board-side");
  if(!bar||!col||!cote)return;
  if(SPRINT_LARGE&&SPRINT_LARGE.matches){if(bar.parentNode!==col)col.appendChild(bar);}
  else if(bar.parentNode!==cote)cote.insertBefore(bar,cote.firstElementChild);
}
if(SPRINT_LARGE&&SPRINT_LARGE.addEventListener)SPRINT_LARGE.addEventListener("change",sprintPlacer);

/* La couleur a jouer, sous l'echiquier, a chaque exercice : le roi de la
   couleur et deux mots. Reecrite a chaque fois pour que le lecteur d'ecran
   la redise ; elle ne glisse que si la couleur a change. */
function sprintCouleur(){
  const e=$("sprintCouleur");if(!e||!rush)return;
  const noirs=game.turn!==W,avant=e.dataset.c,c=noirs?"b":"w";
  e.dataset.c=c;
  e.classList.remove("change");
  e.classList.toggle("noirs",noirs);
  poserHtml(e,pieceSVG("k",c)+"<span>"+t(noirs?"Black to play":"White to play")+"</span>");
  const svg=e.querySelector("svg");if(svg)svg.setAttribute("aria-hidden","true");
  if(avant&&avant!==c){void e.offsetWidth;e.classList.add("change");}
}

/* Le bandeau, dix fois par seconde : on n'ecrit que ce qui change. */
function sprintBandeau(reste){
  /* Avant la partie : trois minutes, zero, trois vies. */
  const r=rush||{score:0,strikes:0,history:[]};
  const fil=$("rushFil");
  if(fil){
    const l=Math.round(reste/180)/10+"%";
    if(fil.style.width!==l)fil.style.width=l;
    fil.classList.toggle("urgent",reste<10000);
  }
  const mot=t("solved",{n:r.score}),lab=$("rushScoreMot");
  if(lab&&lab.textContent!==mot)lab.textContent=mot;
  const v=$("rushStrikes"),k=String(r.strikes);
  if(v&&v.dataset.k!==k){
    v.dataset.k=k;
    poserHtml(v,[0,1,2].map(i=>'<i class="'+(i<3-r.strikes?"vie":"croix-ko")+'"></i>').join(""));
    v.setAttribute("aria-label",sprintVies(r.strikes));
  }
  const s=$("rushSuite"),n=String(r.history.length);
  if(s&&s.dataset.n!==n){
    s.dataset.n=n;
    poserHtml(s,r.history.map(h=>'<i class="'+(h.correct?"coche-ok":"croix-ko")+'"></i>').join(""));
    s.scrollLeft=s.scrollWidth;
  }
}
function sprintVies(erreurs){
  const n=Math.max(0,3-erreurs);
  return t(n===1?"{n} life left":"{n} lives left",{n:n});
}
/* Une erreur : la phrase courte (l'exercice change aussitot) et les vies
   restantes pour un lecteur d'ecran. */
function sprintErreur(){
  const st=$("exStatus");
  if(st){st.className="status lose";st.textContent=t("Missed, on to the next one.");}
  const a=$("rushAnnonce");
  if(a)a.textContent=rush.strikes<3?sprintVies(rush.strikes):"";
}
/* Fenetre de depart : les trois tuiles a la place de la phrase, deja dite
   par la carte sous l'echiquier. */
function sprintDepart(){
  const b=$("readyBanner"),p=$("readySprintPicto"),src=document.querySelector("#cardSolveSprint .picto");
  if(!b)return;
  b.classList.add("sprint");
  if(p&&src)poserHtml(p,src.innerHTML);
  $("readySprint").classList.remove("hide");
  $("readyRecord").textContent=prog.rushBest||0;
  if(!rush){
    $("rushTime").textContent="3:00";
    $("rushTime").classList.remove("urgent");
    $("rushScore").textContent="0";
    $("rushAnnonce").textContent="";
    delete $("sprintCouleur").dataset.c;
    sprintBandeau(180000);
  }
}
function sprintDepartCache(){
  const b=$("readyBanner");if(!b)return;
  b.classList.remove("sprint");
  const r=$("readySprint");if(r)r.classList.add("hide");
}
/* Fenetre de fin, apres showFin() et renderRushHistory(). */
function sprintFin(r){
  const b=$("resultBanner");if(!b)return;
  b.classList.add("sprint");
  b.classList.toggle("record",!!r.record);
  $("resultScore").textContent=r.score;
  $("resultScore").classList.remove("hide");
  $("resultSub").textContent=t(r.score===1?"puzzle solved":"puzzles solved",{n:r.score})+" | "+
    (r.record?t("your best yet"):t("best: {n}",{n:r.best}));
  const e=$("resultErreurs");
  if(e)e.classList.toggle("hide",!lastRushHistory.some(h=>!h.correct));
}
function sprintFinCache(){
  const b=$("resultBanner");if(!b)return;
  b.classList.remove("sprint","record");
  for(const id of ["resultScore","resultErreurs"]){const e=$(id);if(e)e.classList.add("hide");}
}
if($("resultErreurs"))$("resultErreurs").onclick=()=>{
  const h=lastRushHistory.find(x=>!x.correct);
  if(h)reviewRushPuzzle(h.id);
};
sprintPlacer();
