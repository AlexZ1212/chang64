/* Lot 11 « petits textes » (2026-12-07). Alerte « Very small text » de WAVE
   (34 sur https://chang64.com/fr/). Le banc complet (captures/lot11-avant) ne
   releve que ce qui est visible a l'ecran ; WAVE lit aussi les ecrans caches de
   la page. Ce passage releve donc, apres chaque onglet ouvert, TOUT texte de la
   page sous 11 points, visible ou non, avec sa classe et celles de ses parents.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/11-petits-textes/scenes_dom.js
        --largeurs=360,1280 --langues=fr,de --sortie=../design/refonte-ui/captures/lot11-dom */
const relever = `(function(){
  const cl=function(e){return e?(e.id?"#"+e.id:"")+(typeof e.className==="string"&&e.className.trim()?"."+e.className.trim().split(/\\s+/).join("."):""):"";};
  const aTexte=function(e){return [...e.childNodes].some(function(n){return n.nodeType===3&&n.data.trim();});};
  const vu=function(e){const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;const s=getComputedStyle(e);return s.visibility!=="hidden"&&+s.opacity>0.05;};
  const out=[];
  for(const e of document.body.querySelectorAll("*")){
    if(/^(script|style|noscript|template)$/.test(e.localName)||!aTexte(e))continue;
    const t=parseFloat(getComputedStyle(e).fontSize);if(!(t<11))continue;
    out.push({tag:e.localName,cl:cl(e),p1:cl(e.parentElement),p2:cl(e.parentElement&&e.parentElement.parentElement),taille:getComputedStyle(e).fontSize,
      txt:(e.textContent||"").trim().replace(/\\s+/g," ").slice(0,40),vu:vu(e),sr:!!e.closest(".visually-hidden,.sr-only,.skiplink"),
      coord:!!e.closest(".sq,.board-frame,#board,.board,.mini-board,#heroBoard")});
  }
  window.__releveScene={petitsTous:out};})()`;
module.exports = (S) => ({
  dom: { titre: "Tous les textes sous 11 points, visibles ou non", scenes: [
    ["d1-accueil", "Accueil", "habitue", [[relever, 300]], {}],
    ["d2-jouer", "Onglet Jouer", "habitue", [S.clic("#tab-jouer"), [relever, 300]], {}],
    ["d3-apprendre", "Onglet Apprendre", "habitue", [S.clic("#tab-apprendre"), [relever, 300]], {}],
    ["d4-resoudre", "Onglet Resoudre", "habitue", [S.clic("#tab-puzzles"), [relever, 300]], {}],
    ["d5-analyser", "Onglet Analyser", "habitue", [S.clic("#tab-edit"), [relever, 300]], {}],
    ["d6-explorer", "Onglet Explorer", "habitue", [S.clic("#tab-explore"), [relever, 300]], {}],
    ["d7-sprint", "Sprint lance", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveSprint"), S.clic("#btnGoRush"), [relever, 300]], {}],
    ["d8-membre", "Membre, menu ouvert", "membre", [S.clic("#btnMenu"), [relever, 300]], {}],
    ["d9-page", "Page a lire", "neuf", [[relever, 300]], { page: "/fr/apprendre/le-roque" }]
  ] }
});
