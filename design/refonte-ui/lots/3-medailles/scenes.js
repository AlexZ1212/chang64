/* Refonte UI, lot 3 « medailles » (2026-12-06) : les ecrans ou le site montre
   les medailles a petit dessin et les cartes qui reprennent leur dessin.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/3-medailles/scenes.js
        --largeurs=360,1280 --langues=fr --sortie=../design/refonte-ui/captures/lot3-medailles-apres

   Chaque scene laisse ses mesures dans window.__releveScene (ecrites dans le .json de la capture) :
   pour chaque picto visible, la taille du carre, celle du dessin, et s'il
   depasse de sa boite de 48 ; pour la liste, la taille de chaque medaille et
   le debordement de la page. */
const PICTOS = `const pictos=function(){return [...document.querySelectorAll(".picto svg")].filter(g=>g.getBoundingClientRect().height>0).map(g=>{const p=g.closest(".picto"),c=p.closest("button,a,.jouer-carte,.solveCard")||p.parentElement,b=g.getBBox(),r=p.getBoundingClientRect(),s=g.getBoundingClientRect(),k=s.width/48;
  const nom=((c.querySelector("b,strong,.jouer-titre,h3")||c).textContent||"").trim().slice(0,30);
  return {nom:nom,carre:Math.round(r.width*10)/10,svg:Math.round(s.width*10)/10,dessin:[Math.round(b.width*k*10)/10,Math.round(b.height*k*10)/10],boite:[Math.round(b.x*10)/10,Math.round((b.x+b.width)*10)/10,Math.round(b.y*10)/10,Math.round((b.y+b.height)*10)/10],deborde:b.x<-24.05||b.y<-24.05||b.x+b.width>24.05||b.y+b.height>24.05,centre:[Math.round((b.x+b.width/2)*10)/10,Math.round((b.y+b.height/2)*10)/10]};});};
  const page=function(){return {large:document.documentElement.scrollWidth,fenetre:window.innerWidth};};`;
const cartes = `(function(){${PICTOS}window.__releveScene={pictos:pictos(),page:page()};})()`;
/* Les tuiles de « Travailler un motif » : on pose la premiere a 200 points du haut. */
const motifs = `(function(){${PICTOS}const E=document.querySelector(".motif-tuile");if(!E){window.__releveScene={erreur:"tuiles absentes"};return;}
  window.scrollTo(0,window.scrollY+E.getBoundingClientRect().top-200);window.__releveScene={pictos:pictos(),page:page()};})()`;
/* La liste des medailles, toutes gagnees : la taille de chacune, et la page ne deborde pas. */
const liste = famille => `(function(){${PICTOS}menuOuvrir();menuVue("badges");
  setTimeout(function(){const tous=[...document.querySelectorAll(".bx-carte[data-bx]")].map(e=>e.dataset.bx);prog.badges=[...new Set(tous)];menuVue("badges");
    setTimeout(function(){const vus=[...document.querySelectorAll(".bx-carte[data-bx]")].filter(e=>e.getBoundingClientRect().height>0);
      const E=vus.find(e=>e.dataset.bx===${JSON.stringify(famille)})||vus[0];
      if(E){document.body.style.paddingBottom="800px";let D=null;for(let p=E.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+4){D=p;break;}}
        const dy=E.getBoundingClientRect().top-150;if(D)D.scrollTop+=dy;else window.scrollTo(0,window.scrollY+dy);}
      const t={};for(const e of vus){const g=e.querySelector("svg");if(!g)continue;const r=g.getBoundingClientRect(),k=Math.round(r.width*10)/10+" sur "+Math.round(r.height*10)/10;t[k]=(t[k]||0)+1;}
      window.__releveScene={medailles:vus.length,gagnees:vus.filter(e=>e.classList.contains("unlocked")).length,tailles:t,page:page()};},900);},900);})()`;
/* La fenetre Bravo d'une medaille a petit dessin (84 points). */
const bravo = `(function(){${PICTOS}if(typeof bxMedaille!=="function"){window.__releveScene={erreur:"bxMedaille absent"};return;}
  const ids=["tn_vainqueur","err_50","lec_tondu","ch_regles","mk_promotion","ouv_gambit_dame","solved_250","ch_clouer","boss_1","theme_knight_fork","eg_kp","lec_analyse"];
  const h=document.createElement("div");h.id="lot3Essai";h.style.cssText="position:fixed;inset:0;z-index:99999;background:var(--bg,#0F1414);display:flex;flex-wrap:wrap;gap:10px;align-content:flex-start;padding:16px";
  h.innerHTML=ids.map(function(id){return '<span style="width:84px;height:84px;display:block" data-id="'+id+'">'+bxMedaille(id,true)+'</span><span style="width:54px;height:54px;display:block">'+bxMedaille(id,true)+'</span><span style="width:54px;height:54px;display:block">'+bxMedaille(id,false)+'</span>';}).join("");
  document.body.appendChild(h);window.__releveScene={medailles:ids.length,vides:[...h.querySelectorAll("svg")].filter(g=>!g.querySelector("mask")).length,page:page()};})()`;

module.exports = (S) => ({
  medailles: {
    titre: "Les medailles a petit dessin et leurs cartes",
    scenes: [
      ["1-jouer", "Jouer, les cartes", "habitue", [S.clic("#tab-jouer"), [cartes, 500]]],
      ["2-resoudre", "Resoudre, les cartes", "habitue", [S.clic("#tab-puzzles"), [cartes, 500]]],
      ["3-explorer", "Explorer, les cartes", "habitue", [S.clic("#tab-explore"), [cartes, 500]]],
      ["4-motifs", "Resoudre, Travailler un motif", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveMotifs"), [motifs, 700]]],
      ["5-liste", "Liste des medailles, toutes gagnees", "membre", [[liste("ch_regles"), 2600]]],
      ["6-tailles", "Douze medailles aux trois tailles du site", "habitue", [[bravo, 600]]]
    ]
  }
});
