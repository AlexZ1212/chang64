/* Refonte UI, lot 7 « cadres » (2026-12-06) : la boite de message (« A toi de
   jouer. ») sur ses huit ecrans, avec la chaine des cadres qui la portent.

     cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/7-cadres/scenes.js
          --largeurs=360,1280 --langues=fr,de --echelle=2 --sortie=../design/refonte-ui/captures/lot7-boite-avant

   Les ecrans sont ceux du lot 1 (lots/1-a-toi/scenes.js). Chaque scene ajoute
   a window.__releveScene la « chaine » : de la boite jusqu'a la page, chaque
   boite qui l'entoure, avec son bord gauche, sa largeur, sa marge interieure
   et son filet. C'est ce qui dit d'ou vient une largeur differente.
   ESSAI (variable d'environnement CADRES_ESSAI) : une feuille de style
   d'essai posee avant la mesure, pour montrer une proposition sans toucher
   au site (essais.js en donne les noms). */
const lot1 = require("../1-a-toi/scenes.js");
let ESSAI = "";
try { ESSAI = (require("./essais.js")[process.env.CADRES_ESSAI || ""] || ""); } catch (e) {}
const QUI = { "1-ordinateur": "#status", "2-membres": "#directStatus", "3-correspondance": "#directStatus", "4-finale": "#egStatus", "5-lecon": "#debutStatus", "6-exercice": "#exStatus", "7-ouvertures": "#ouvStatut", "8-lien": "#amiStatus" };
const essai = `(function(){const s=document.createElement("style");s.id="cadresEssai";s.textContent=${JSON.stringify(ESSAI)};document.head.appendChild(s);})()`;
const chaine = q => `(function(){const e=[...document.querySelectorAll(${JSON.stringify(q)})].filter(function(x){return x.getBoundingClientRect().width>0;})[0];if(!e){window.__releveScene=Object.assign(window.__releveScene||{},{chaine:null});return;}
  const a=function(x){return Math.round(x*10)/10;},C=[];
  for(let p=e;p&&p!==document.documentElement;p=p.parentElement){const r=p.getBoundingClientRect(),s=getComputedStyle(p);
    C.push({qui:(p.id?"#"+p.id:p.tagName.toLowerCase())+(p.className&&typeof p.className==="string"?"."+p.className.trim().split(/ +/).slice(0,3).join("."):""),x:a(r.left),l:a(r.width),d:a(r.right),y:a(r.top),h:a(r.height),dedans:[a(parseFloat(s.paddingLeft)),a(parseFloat(s.paddingRight))],filet:[a(parseFloat(s.borderLeftWidth)),a(parseFloat(s.borderRightWidth))],fond:s.backgroundColor,coins:s.borderTopLeftRadius});}
  const B=document.querySelector("#board,.board"),br=B?B.getBoundingClientRect():null;
  const ns=document.getElementById("navScroll"),ch=ns?[...ns.querySelectorAll(".navchip")]:[];
  const coups=ns&&ch.length&&ns.getBoundingClientRect().width>0?{avant:ch[0].offsetLeft,apres:ns.scrollWidth-(ch[ch.length-1].offsetLeft+ch[ch.length-1].offsetWidth),n:ch.length}:null;
  window.__releveScene=Object.assign(window.__releveScene||{},{coups:coups,chaine:C,echiquier:br?[a(br.left),a(br.width)]:null,page:{large:document.documentElement.scrollWidth,fenetre:window.innerWidth}});})()`;
module.exports = (S, PARTIE) => {
  const base = lot1(S, PARTIE).atoi.scenes;
  return {
    boite: {
      titre: "La boite de message et les cadres qui la portent",
      scenes: base.map(([nom, titre, profil, etapes, o]) => [nom, titre, profil, [...etapes.slice(0, -1), ...(ESSAI ? [[essai, 300]] : []), etapes[etapes.length - 1], [chaine(QUI[nom]), 300]], o])
    },
    /* L'enonce d'un exercice (« Les Blancs jouent et gagnent du materiel. ») :
       sa largeur sur une seule ligne, dans les dix langues, pour savoir s'il
       tient dans le bloc (310 depuis ce lot, 318 avant). A lancer sur un
       telephone de 360 : --familles=enonces --largeurs=360 --langues=fr,en,es,pt,de,ru,it,tr,pl,id */
    enonces: {
      titre: "L'enonce d'un exercice, sur une ligne",
      scenes: [["enonce", "Enonce d'un exercice", "habitue", [S.ecran("puzzles", { screen: "puzzles" }), [`(function(){const q=document.getElementById("exQuest"),cs=getComputedStyle(q),s=document.createElement("span");
        s.style.cssText="position:absolute;left:-9999px;top:0;white-space:nowrap;font-family:"+cs.fontFamily+";font-size:"+cs.fontSize+";font-weight:"+cs.fontWeight+";letter-spacing:"+cs.letterSpacing;document.body.appendChild(s);
        const o={taille:cs.fontSize,espacement:cs.letterSpacing,bloc:Math.round(q.getBoundingClientRect().width*10)/10,textes:[]};
        for(const c of ["White","Black"])for(const [k,n] of [[" to play and win material.",0],[" to play and win.",0],[" to play and mate in {n} move.",1],[" to play and mate in {n} moves.",2],[" to play and mate in {n} moves.",3]]){s.textContent=t(c+k,{n:n});o.textes.push([s.textContent,Math.round(s.getBoundingClientRect().width*10)/10]);}
        s.remove();window.__releveScene=o;})()`, 400]]]]
    },
    /* Les ecrans sans echiquier, pour la largeur de leur colonne sur ordinateur. */
    colonnes: {
      titre: "La colonne des ecrans sans echiquier",
      scenes: [
        ["jouer-menu", "Onglet Jouer", "habitue", [S.clic("#tab-jouer")], ".jouer-cartes"],
        ["jouer-reglages", "Contre l'ordinateur, avant de commencer", "habitue", [S.ecran("play", { fresh: true })], "#pane-play .panel"],
        ["jouer-inviter", "Contre un ami", "habitue", [S.ecran("friend")], "#amiStatusPanel"],
        ["apprendre", "Onglet Apprendre", "habitue", [S.clic("#tab-apprendre"), 2500], "#pane-apprendre"],
        ["resoudre-menu", "Onglet Resoudre", "habitue", [S.clic("#tab-puzzles")], "#solveMenu"],
        ["resoudre-motifs", "Resoudre, par motif", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveMotifs")], "#solveMotifsScreen"],
        ["analyser-menu", "Onglet Analyser", "habitue", [S.clic("#tab-edit")], ".jouer-cartes"],
        ["analyser-charger", "Charger une partie", "habitue", [S.ecran("charger")], "#pgnImportPanel"],
        ["explorer", "Onglet Explorer", "habitue", [S.clic("#tab-explore")], "#pane-explore"]
      ].map(([nom, titre, profil, etapes, q]) => [nom, titre, profil, [...etapes, ...(ESSAI ? [[essai, 300]] : []), [chaine(q), 400]], { entier: true }])
    }
  };
};
