/* Refonte UI, lot 9 « onglets » (2026-12-07). Alexandre : « J'ai vu egalement un
   bug d'espacement dans le menu. Apprendre est plus proche de resoudre que de
   jouer. Bref il faut tt reequilibrer ». La barre d'onglets, capturee et mesuree
   par le banc sur le site construit.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/9-onglets/scenes.js
        --largeurs=360,1280 --langues=fr,de --echelle=2 --sortie=../design/refonte-ui/captures/lot9-avant

   Sans rien : le site tel qu'il est. Avec ONGLETS_ESSAI=A : la regle candidate
   est posee en maquette (une feuille de style ajoutee a la page) ; le site
   n'est pas touche. window.__releveScene garde, pour chaque onglet visible, la
   place du bouton et celle de son mot, les blancs entre les mots, la bulle de
   l'onglet allume, et si la barre defile. */
const ESSAIS = {
  /* A : chaque onglet prend son mot, plus une part egale de la place qui reste. */
  A: ".tabs button{flex:1 1 auto}"
};
const css = process.env.ONGLETS_ESSAI ? ESSAIS[process.env.ONGLETS_ESSAI] : "";
if (process.env.ONGLETS_ESSAI && !css) throw new Error("essai inconnu : " + process.env.ONGLETS_ESSAI);
const C = JSON.stringify(css);
const poser = `(function(){if(${C}&&!document.getElementById("essaiOnglets")){const s=document.createElement("style");s.id="essaiOnglets";s.textContent=${C};document.head.appendChild(s);}
  /* La bulle de l onglet allume est placee au chargement : on la replace apres la pose, comme le site le ferait avec la regle dans sa feuille de style. */
  if(typeof GLISSEURS!=="undefined")for(const g of GLISSEURS)for(const c of document.querySelectorAll(g.sel))placerGlisseur(c,g.actif);})()`;
const relever = `(function(){const R=function(r){return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];};
  const nav=document.getElementById("tabsNav")||document.querySelector(".sitetabs"),b=[...nav.querySelectorAll("button,a")].filter(function(x){return !x.hidden&&x.offsetWidth>0;});
  const mots=b.map(function(x){const g=document.createRange();g.selectNodeContents(x);return g.getBoundingClientRect();});
  const blancs=[];for(let i=1;i<mots.length;i++)blancs.push(Math.round((mots[i].left-mots[i-1].right)*10)/10);
  const n=nav.getBoundingClientRect(),m=document.querySelector(".tabs-marque"),allume=b.find(function(x){return x.hasAttribute("aria-current");});
  window.__releveScene={pose:!!${C},barre:R(n),defile:nav.scrollWidth>nav.clientWidth+1,boutons:b.map(function(x){return R(x.getBoundingClientRect());}),
    mots:mots.map(R),noms:b.map(function(x){return x.textContent.trim();}),blancs:blancs,
    bordGauche:Math.round((mots[0].left-n.left)*10)/10,bordDroit:Math.round((n.right-mots[mots.length-1].right)*10)/10,
    allume:allume?allume.id:"",allumeRang:b.indexOf(allume),bulle:m&&getComputedStyle(m).opacity!=="0"?R(m.getBoundingClientRect()):(allume?R(allume.getBoundingClientRect()):null)};})()`;
module.exports = (S) => ({
  onglets: { titre: "La barre d'onglets", scenes: [
    ["o1-jouer", "Onglet Jouer allume", "habitue", [S.clic("#tab-jouer"), [poser, 600], [relever, 300]], {}],
    ["o2-apprendre", "Onglet Apprendre allume", "habitue", [S.clic("#tab-apprendre"), [poser, 600], [relever, 300]], {}],
    ["o3-explorer", "Onglet Explorer allume", "habitue", [S.clic("#tab-explore"), [poser, 600], [relever, 300]], {}],
    /* Les pages a lire ont leur propre barre (build_site.js, .sitetabs) : mesuree apres seulement. */
    ["o4-page", "Page a lire : le roque", "neuf", [[poser, 300], [relever, 300]], { page: "/fr/apprendre/le-roque" }]
  ] }
});
