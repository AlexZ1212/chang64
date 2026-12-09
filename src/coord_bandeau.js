/* Coordonnees, le bandeau du Chang Sprint (2026-12-09, demande d'Alexandre :
   « harmoniser la disposition [...] sur celle de Chang Sprint, surtout le
   haut »).

   Une ligne au-dessus de l'echiquier, comme #rushBar (sprint.js) : les cases
   justes a gauche, le temps au centre, la case a trouver a droite, et un fil
   qui se vide sous le bandeau. Il garde sa place avant, pendant et apres
   l'epreuve : l'echiquier ne saute plus au depart (avant, un bandeau de trois
   lignes apparaissait et le poussait de pres de 90 px).

   Les champs gardent leurs ids (chudScore, chudTime, chudSquare, chudMiss) :
   startCoord et coordTick (ui3.js) les remplissent toujours. Les ratees sont
   toujours comptees, mais ne s'affichent plus pendant l'epreuve. Rien ici ne
   touche a la pendule ni au score. */
{const st=document.createElement("style");st.id="coordStyle";st.textContent=`
#coordHud:not(.hide){display:grid}
#coordHud{position:relative;top:auto;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin:0;padding:8px 14px 10px;overflow:hidden;background-color:var(--slate);border:1px solid var(--rule);border-radius:var(--r-l)}
#coordHud .rushitem{min-width:0;padding:0;background:none;border:0}
#coordHud .rush-score{display:flex;align-items:baseline;gap:6px;text-align:left}
#coordHud .rush-score b{font-size:20px}
#chudScoreMot{font-size:12.5px;letter-spacing:0;text-transform:none;white-space:nowrap}
#coordHud .rush-temps b{font-size:28px;line-height:34px;font-variant-numeric:tabular-nums}
#coordHud .chud-case{text-align:right}
#coordHud #chudSquare{font:700 28px/34px var(--mono);color:var(--brass)}
#chudFil{position:absolute;left:0;bottom:0;width:100%;height:3px;background-color:var(--brass)}
#chudFil.urgent{background-color:var(--brick)}
html[data-mouvement="calme"] #chudFil{display:none}
@media(prefers-reduced-motion:reduce){#chudFil{display:none}}
body[data-entrainement="coord"] #appLayout:has(#pane-train:not(.hide)) #coordHud{display:grid!important}
`;document.head.appendChild(st);}

/* Les morceaux de l'ancien bandeau, ranges dans les trois cases du nouveau.
   Les libelles « Trouve » et « Secondes » restent pour un lecteur d'ecran. */
(function(){
  const h=$("coordHud");if(!h||$("chudFil"))return;
  const n=(tag,cls,id)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(id)e.id=id;return e;};
  const score=n("span","rushitem rush-score"),temps=n("span","rushitem rush-temps"),cas=n("span","rushitem chud-case"),reste=n("span","");
  reste.hidden=true;
  score.append($("chudScore"),n("span","","chudScoreMot"));
  const lt=$("chudTimeLabel"),lc=$("chudLabel");
  if(lt)lt.className="visually-hidden";
  if(lc)lc.className="visually-hidden";
  temps.append($("chudTime"));if(lt)temps.append(lt);
  if(lc)cas.append(lc);cas.append($("chudSquare"));
  for(const id of ["chudScoreLabel","chudMiss","chudMissLabel"])if($(id))reste.append($(id));
  const fil=n("i","","chudFil");fil.setAttribute("aria-hidden","true");
  h.textContent="";
  h.append(score,temps,cas,reste,fil);
})();

/* Le temps comme au Sprint : 0:30, puis les dixiemes dans les dix dernieres
   secondes, en rouge. */
function coordBandeau(reste,score){
  const tm=$("chudTime");
  if(tm){
    const txt=reste<10000?(reste/1000).toFixed(1):"0:"+String(Math.floor(reste/1000)).padStart(2,"0");
    if(tm.textContent!==txt)tm.textContent=txt;
    tm.classList.toggle("urgent",reste<10000);
  }
  const fil=$("chudFil");
  if(fil){
    const l=Math.round(reste/30)/10+"%";
    if(fil.style.width!==l)fil.style.width=l;
    fil.classList.toggle("urgent",reste<10000);
  }
  const mot=t("correct",{n:score}),lab=$("chudScoreMot");
  if(lab&&lab.textContent!==mot)lab.textContent=mot;
}
/* Avant l'epreuve (fenetre « Coordonnees ») : trente secondes, zero, pas de
   case. */
function coordBandeauDepart(){
  if(typeof coord!=="undefined"&&coord)return;
  $("chudScore").textContent="0";
  $("chudSquare").textContent="\u2013";
  coordBandeau(30000,0);
}
coordBandeauDepart();
