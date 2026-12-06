/* Refonte UI, lot 4 « Explorer » (2026-12-06) : les cinq onglets du site, pour
   aligner Explorer sur les autres ecrans a cartes.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/4-explorer/scenes.js
        --largeurs=360,768,1280 --langues=fr --sortie=../design/refonte-ui/captures/lot4-explorer-avant

   Chaque scene laisse dans window.__releveScene (ecrit dans le .json de la
   capture) : le bas de la barre d'onglets, le cadre qui entoure l'ecran s'il
   y en a un, le titre, la note, et chaque carte (place, taille, fond, coins). */
const A = `const a=x=>Math.round(x*10)/10;`;
const releve = `(function(){${A}
  const vis=e=>e&&e.getClientRects().length>0&&e.getBoundingClientRect().height>0;
  const bloc=e=>{if(!vis(e))return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {x:a(r.left),y:a(r.top+window.scrollY),w:a(r.width),h:a(r.height),fond:s.backgroundColor,bord:s.borderTopWidth+" "+s.borderTopColor,coins:s.borderTopLeftRadius,marge:s.paddingTop+" "+s.paddingRight+" "+s.paddingBottom+" "+s.paddingLeft,ombre:s.boxShadow==="none"?"":"oui"};};
  const texte=e=>{if(!vis(e))return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {mots:e.textContent.trim().slice(0,40),x:a(r.left),y:a(r.top+window.scrollY),h:a(r.height),police:s.fontFamily.split(",")[0].replace(/["']/g,""),taille:s.fontSize,graisse:s.fontWeight,casse:s.textTransform,couleur:s.color,espace:s.letterSpacing,bas:s.marginBottom};};
  const pane=[...document.querySelectorAll('[id^="pane-"]')].filter(p=>vis(p)&&!p.parentElement.closest('[id^="pane-"]')).sort((p,q)=>q.getBoundingClientRect().height-p.getBoundingClientRect().height)[0];
  const nav=document.querySelector("#tab-jouer").closest("nav,[role=tablist],.tabs")||document.querySelector("#tab-jouer").parentElement;
  const cartes=[...pane.querySelectorAll(".jouer-carte,.solveCard,#exploreLinks a,.ap-carte,.chemin-carte")].filter(vis);
  const cadre=[...pane.querySelectorAll(":scope>.panel,:scope>*>.panel")].filter(vis)[0];
  const titre=[...pane.querySelectorAll("h1,h2,.eyebrow")].filter(vis)[0];
  const note=[...pane.querySelectorAll("p.note,p.sub")].filter(vis)[0];
  window.__releveScene={ecran:pane.id,fenetre:window.innerWidth,page:document.documentElement.scrollWidth,onglets:bloc(nav),cadre:cadre?bloc(cadre):null,titre:texte(titre),note:texte(note),
    cartes:cartes.slice(0,12).map(c=>{const b=bloc(c),t=c.querySelector("b,.ex-t");b.titre=t?texte(t):null;b.nom=(t?t.textContent:c.textContent).trim().slice(0,24);return b;})};})()`;
module.exports = (S) => ({
  onglets: {
    titre: "Les cinq onglets, cadres et cartes",
    scenes: [
      ["1-jouer", "Jouer", "habitue", [S.clic("#tab-jouer"), [releve, 500]]],
      ["2-apprendre", "Apprendre", "habitue", [S.clic("#tab-apprendre"), [releve, 700]]],
      ["3-resoudre", "Resoudre", "habitue", [S.clic("#tab-puzzles"), [releve, 500]]],
      ["4-analyser", "Analyser", "habitue", [S.clic("#tab-edit"), [releve, 500]]],
      ["5-explorer", "Explorer", "habitue", [S.clic("#tab-explore"), [releve, 500]]]
    ]
  }
});
