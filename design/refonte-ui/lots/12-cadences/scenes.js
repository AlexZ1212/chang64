/* Lot 12 « blocs a pastille » (2026-12-07) : les ecrans ou un bloc a pastille
   glissante se voit, pour le releve releve.js (option --mesure du banc).
   Le banc complet (familles par defaut) couvre deja le reste du site.
   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/12-cadences/scenes.js
        --mesure=../design/refonte-ui/lots/12-cadences/releve.js
        --largeurs=360,390,1280 --langues=fr,en,es,pt,de,ru,it,tr,pl,id --sortie=../design/refonte-ui/captures/lot12-avant */
/* Choisit le dernier bouton d'une rangee (la pastille va au bord droit), comme sur la capture d'Alexandre (« Correspondance »). */
const dernier = sel => `(function(){const c=document.querySelector(${JSON.stringify(sel)});if(!c)throw new Error("absent ${sel}");const b=[...c.querySelectorAll("button")].pop();b.click();c.scrollLeft=c.scrollWidth;})()`;
const voir = sel => `(function(){const e=document.querySelector(${JSON.stringify(sel)});if(e)e.scrollIntoView({block:"center",behavior:"instant"});})()`;
const PARTIES_ORDI = `["1+0","3+2","10+0","30+0"].forEach((tc,i)=>history.unshift({k:"o",r:["win","draw","loss","win"][i],tc:tc,d:Date.now()-i*864e5}))`;
/* Maquette (LOT12_ESSAI=1, avec --style=essai-12.css) : le bord droit exact d'une rangee qui defile.
   Le navigateur arrete le defilement sur un point entier : le blanc de droite
   au bout de la rangee valait 3,5 a 4,5 pour 4 en haut. Allonger le padding n'y
   peut rien (seul l'entier change) ; on elargit donc le DERNIER bouton de moins
   d'un point, moitie a gauche, moitie a droite, pour que le bout de la rangee
   tombe juste. La pastille de ce bouton s'elargit d'autant : invisible. */
const BORD = `(function(){
  for(const c of document.querySelectorAll(".tabs,.tc-cats,.seg")){
    if(!c.offsetWidth)continue;
    const items=[...c.children].filter(b=>/^(BUTTON|A)$/.test(b.tagName)&&b.offsetWidth);if(!items.length)continue;
    const der=items[items.length-1];
    der.style.removeProperty("padding-left");der.style.removeProperty("padding-right");
    if(c.scrollWidth<=c.clientWidth+1)continue;
    const cs=getComputedStyle(c),base=parseFloat(cs.paddingRight),bl=parseFloat(cs.borderLeftWidth),br=parseFloat(cs.borderRightWidth);
    const garde=c.scrollLeft;c.scrollLeft=0;
    for(let k=0;k<3;k++){
      const rc=c.getBoundingClientRect(),iw=rc.width-bl-br,lr=der.getBoundingClientRect().right-rc.left-bl;
      const d=iw-lr-base,delta=d-Math.floor(d);
      if(delta<0.01||delta>0.99)break;
      const ds=getComputedStyle(der);
      der.style.setProperty("padding-left",(parseFloat(ds.paddingLeft)+delta/2)+"px","important");
      der.style.setProperty("padding-right",(parseFloat(ds.paddingRight)+delta/2)+"px","important");
    }
    c.scrollLeft=garde;
    /* La pastille se repose sur le bouton elargi (comme le fera placerGlisseur). */
    const a=c.querySelector('[aria-pressed="true"],[aria-checked="true"],[aria-current="page"]');if(a&&typeof placerGlisseur==="function"&&!c.matches(".tabs"))placerGlisseur(c,'[aria-pressed="true"],[aria-checked="true"]');
    if(der.getAttribute("aria-pressed")==="true")c.scrollLeft=c.scrollWidth;
  }
})()`;
const fin = l => process.env.LOT12_ESSAI ? [...l.slice(0, -1), [BORD, 300], l[l.length - 1]] : l;
module.exports = (S) => ({
  cadences: { titre: "Les blocs a pastille", scenes: [
    ["c1-accueil", "Accueil", "habitue", fin([[voir("#tcCats"), 300]]), {}],
    ["c1b-accueil-dernier", "Accueil, Correspondance choisie", "habitue", fin([[dernier("#tcCats"), 600], [voir("#tcCats"), 300]]), {}],
    ["c2-jouer", "Jouer contre l'ordinateur", "habitue", fin([[S.ecran("play"), 800], [voir("#tcCats2"), 300]]), {}],
    ["c2b-jouer-dernier", "Jouer, derniere cadence choisie", "habitue", fin([[S.ecran("play"), 800], [dernier("#tcCats2"), 600], [voir("#tcCats2"), 300]]), {}],
    ["c3-en-ligne", "Jouer en ligne", "membre", fin([[S.ecran("friend"), 1200], [voir("#directCats"), 300]]), {}],
    ["c3b-en-ligne-dernier", "Jouer en ligne, Correspondance choisie", "membre", fin([[S.ecran("friend"), 1200], [dernier("#directCats"), 600], [voir("#directCats"), 300]]), {}],
    /* Statistiques : la rangee des cadences ne parait qu'avec des parties contre l'ordinateur rangees par cadence ; on en pose quatre (compte membre : la rangee ne parait que pour un membre). */
    ["c4-stats", "Statistiques", "membre", fin([[PARTIES_ORDI + ";" + S.vue("stats"), 1500], [voir(".stats-cadences"), 300]]), {}],
    ["c4b-stats-dernier", "Statistiques, derniere cadence choisie", "membre", fin([[PARTIES_ORDI + ";" + S.vue("stats"), 1500], [dernier(".stats-cadences .tc-cats"), 600], [voir(".stats-cadences"), 300]]), {}],
    ["c5-editeur", "Analyser, l'editeur", "habitue", fin([[S.ecran("edit"), 900], [voir("#editTurnSeg"), 300]]), {}],
    ["c6-coordonnees", "Coordonnees", "habitue", fin([S.clic("#tab-puzzles"), S.clic("#cardSolveCoord"), [voir("#coordSide"), 300]]), {}]
  ] }
});
