/* Refonte UI, lot 9 suite « la bulle » (2026-12-07). Alexandre entoure la barre
   d'onglets en 1280 sur la planche 40 et repond « A. La bulle de l'onglet choisi,
   qui te semble trop grande ou mal placee ». Mesure : sur ordinateur la bulle
   prend tout le bouton (environ 200 points autour d'un mot de 35 a 64), sur
   telephone 7,5 a 14 points de marge de chaque cote du mot.

   cd src && BULLE_ESSAI=A node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/9-onglets/bulle/scenes.js
        --largeurs=360,1280 --langues=fr,de --echelle=2 --sortie=../design/refonte-ui/captures/bulle-essaiA

   Sans BULLE_ESSAI : le site tel qu'il est. Avec un essai, la bulle de l'onglet
   allume est reposee en maquette, dans le Chrome du banc seulement :
   - A : le mot, plus 14 points de chaque cote, jamais plus large que son bouton ;
   - B : la meme largeur pour tous les onglets (le mot le plus long, plus 14 de
     chaque cote), centree sur le mot, jamais plus large que son bouton.
   window.__releveScene garde le mot, le bouton et la bulle. */
const MARGE = 14;
const essai = process.env.BULLE_ESSAI || "";
if (essai && !/^[AB]$/.test(essai)) throw new Error("essai inconnu : " + essai);
/* BULLE_JOUR : le blanc voulu entre la bulle et le trait gris, en points
   (le site : 4, soit le padding de la barre). La bulle grandit d'autant de chaque cote. */
const JOUR = process.env.BULLE_JOUR === undefined ? 4 : +process.env.BULLE_JOUR;
if (!(JOUR >= 0 && JOUR <= 4)) throw new Error("BULLE_JOUR entre 0 et 4");
const poser = `(function(){const essai=${JSON.stringify(essai)},M=${MARGE},d=${4 - JOUR};
  const mot=function(x){const g=document.createRange();g.selectNodeContents(x);return g.getBoundingClientRect();};
  const px=function(nav,k){return parseFloat(nav.style.getPropertyValue(k))||0;};
  for(const nav of document.querySelectorAll("#tabsNav,.tabs,.sitetabs")){
    const b=[...nav.querySelectorAll("button,a")].filter(function(x){return !x.hidden&&x.offsetWidth>0;});
    if(typeof GLISSEURS!=="undefined")for(const g of GLISSEURS)if(nav.matches(g.sel))placerGlisseur(nav,g.actif);
    const allume=b.find(function(x){return x.hasAttribute("aria-current");});if(!allume)continue;
    if(essai){
      const plusLong=Math.max.apply(null,b.map(function(x){return mot(x).width;}));
      const rb=allume.getBoundingClientRect(),rm=mot(allume),rc=nav.getBoundingClientRect();
      const voulu=essai==="A"?rm.width+2*M:plusLong+2*M,w=Math.min(rb.width,voulu);
      const cx=rm.left+rm.width/2,x=Math.max(rb.left,Math.min(rb.right-w,cx-w/2));
      nav.style.setProperty("--gx",(x-rc.left-nav.clientLeft+nav.scrollLeft)+"px");nav.style.setProperty("--gw",w+"px");}
    if(d){nav.style.setProperty("--gx",(px(nav,"--gx")-d)+"px");nav.style.setProperty("--gy",(px(nav,"--gy")-d)+"px");
      nav.style.setProperty("--gw",(px(nav,"--gw")+2*d)+"px");nav.style.setProperty("--gh",(px(nav,"--gh")+2*d)+"px");}}})()`;
const relever = `(function(){const R=function(r){return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];};
  const nav=document.getElementById("tabsNav")||document.querySelector(".sitetabs"),b=[...nav.querySelectorAll("button,a")].filter(function(x){return !x.hidden&&x.offsetWidth>0;});
  const mots=b.map(function(x){const g=document.createRange();g.selectNodeContents(x);return g.getBoundingClientRect();});
  const m=nav.querySelector(".tabs-marque")||nav.querySelector(":scope > i"),allume=b.find(function(x){return x.hasAttribute("aria-current");}),i=b.indexOf(allume);
  const bulle=m&&getComputedStyle(m).opacity!=="0"?m.getBoundingClientRect():(allume?allume.getBoundingClientRect():null);
  window.__releveScene={essai:${JSON.stringify(essai)},noms:b.map(function(x){return x.textContent.trim();}),allumeRang:i,mot:R(mots[i]),bouton:R(allume.getBoundingClientRect()),bulle:bulle?R(bulle):null,
    margeGauche:bulle?Math.round((mots[i].left-bulle.left)*10)/10:null,margeDroite:bulle?Math.round((bulle.right-mots[i].right)*10)/10:null};})()`;
module.exports = (S) => ({
  bulle: { titre: "La bulle de l'onglet choisi", scenes: [
    ["b1-jouer", "Onglet Jouer allume", "habitue", [S.clic("#tab-jouer"), [poser, 600], [relever, 300]], {}],
    ["b2-apprendre", "Onglet Apprendre allume", "habitue", [S.clic("#tab-apprendre"), [poser, 600], [relever, 300]], {}],
    ["b3-explorer", "Onglet Explorer allume", "habitue", [S.clic("#tab-explore"), [poser, 600], [relever, 300]], {}],
    ["b4-page", "Page a lire : le roque", "neuf", [[poser, 300], [relever, 300]], { page: "/fr/apprendre/le-roque" }]
  ] }
});
