/* Maquette du Chang Sprint : pose sur le site construit, rien n'entre dans le programme. */
(function(){
  const d=document,el=id=>d.getElementById(id);
  const fil=d.createElement("i");fil.id="mqFil";el("rushBar").append(fil);
  el("rushScore").nextElementSibling.textContent="résolus";
  const col=d.createElement("div");col.id="mqCol";el("rushSlot").before(col);
  if(innerWidth>860&&!d.body.classList.contains("mq-b"))col.append(el("rushBar"));
  const suite=d.createElement("div");suite.id="mqSuite";suite.className="rushHistory";
  const vies=()=>{if(!rush)return;const h=[0,1,2].map(i=>i<3-rush.strikes?"<i></i>":'<i class="ko"></i>').join("");if(el("rushStrikes").innerHTML!==h)el("rushStrikes").innerHTML=h;};
  new MutationObserver(vies).observe(el("rushStrikes"),{childList:true,characterData:true,subtree:true});
  setInterval(()=>{
    if(rush){
      const l=Math.max(0,rush.endsAt-Date.now());
      fil.style.width=l/1800+"%";fil.className=l<10000?"urgent":"";
      vies();
      if(suite.parentNode!==el("exPanel"))el("exPanel").append(suite);
      const s=rush.history.map(x=>'<button class="'+(x.correct?"win":"loss")+'"></button>').join("");
      if(suite.dataset.s!==s){suite.dataset.s=s;suite.innerHTML=s;suite.scrollLeft=9999;}
      suite.style.display="";
    }else suite.style.display="none";
    const r=el("readyBanner");
    if(!r.classList.contains("hide")&&!r.classList.contains("sp")){
      r.classList.add("sp");
      const p=d.querySelector("#cardSolveSprint .picto").cloneNode(true);p.classList.add("mq-picto");el("readyTitle").before(p);
      const t=d.createElement("div");t.className="mq-tuiles";
      t.innerHTML="<div><strong>3</strong><em>minutes</em></div><div><strong>3</strong><em>vies</em></div><div><strong>14</strong><em>record</em></div>";
      el("readySub").after(t);
    }
    const b=el("resultBanner");
    if(b.classList.contains("hide"))b.classList.remove("sp");
    else if(!b.classList.contains("sp")){
      b.classList.add("sp");
      const rec=el("resultTitle").textContent==="Nouveau record";
      b.classList.toggle("rec",rec);
      let sc=b.querySelector(".mq-score");
      if(!sc){sc=d.createElement("div");sc.className="mq-score";el("resultTitle").after(sc);}
      sc.textContent=el("resultSub").textContent.match(/\d+/)[0];
      el("resultSub").textContent=rec?"exercices résolus, ton meilleur score":"exercices résolus | record : 14";
      el("rushHistoryNote").textContent="Touche une pastille pour revoir l'exercice.";
      let rv=b.querySelector(".mq-rv");
      if(!rv){rv=d.createElement("button");rv.className="btn mq-rv";rv.textContent="Revoir mes erreurs";el("resultNew").after(rv);}
    }
  },60);
})()
