/* Refonte UI, lot 7 « cadres », suite (2026-12-06) : le bord gauche du contenu
   et celui de la barre d'onglets, sur ordinateur.

     cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/7-cadres/scenes-alignement.js
          --largeurs=1024,1280,1440 --langues=fr --sortie=../design/refonte-ui/captures/lot7-alignement-avant
     (une proposition : ajouter --style=../design/refonte-ui/lots/7-cadres/essai-A.css, ou essai-B.css)

   Demande d'Alexandre : dans les pages a lire, la barre d'onglets et le menu
   des rubriques commencent a 100 du bord (ecran de 1280), le fil d'Ariane, le
   titre et les cartes a 200. « Il faut que tout soit coherent entre les
   differents menus. »

   Chaque scene ajoute a window.__releveScene :
     barre     : bord gauche, bord droit et largeur de la barre d'onglets ;
     rubriques : pareil pour le menu des rubriques (pages a lire) ;
     blocs     : chaque bloc du contenu (les enfants visibles du contenu), avec
                 son nom, son bord gauche, son bord droit ;
     contenu   : le bord gauche le plus a gauche et le bord droit le plus a
                 droite de ces blocs ;
     page      : la largeur de la page et celle de la fenetre.
   Les pages allemandes ont leur propre adresse : elles sont des scenes a part
   (noms en « d- »), a lancer avec --langues=fr comme les autres. */
const bords = (q, soi) => `(function(){const a=function(x){return Math.round(x*10)/10;};
  const vu=function(e){const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=="hidden"&&s.position!=="fixed";};
  const un=function(s){const e=[...document.querySelectorAll(s)].filter(vu)[0];if(!e)return null;const r=e.getBoundingClientRect();return [a(r.left),a(r.right),a(r.width)];};
  const nom=function(e){return (e.id?"#"+e.id:e.tagName.toLowerCase())+(e.className&&typeof e.className==="string"&&e.className.trim()?"."+e.className.trim().split(/ +/).slice(0,2).join("."):"");};
  let racines=[...document.querySelectorAll(${JSON.stringify(q)})].filter(vu),blocs=[];
  for(const p of racines){const enfants=${soi ? "[]" : "[...p.children].filter(vu)"};for(const e of (enfants.length?enfants:[p])){const r=e.getBoundingClientRect();blocs.push([nom(e),a(r.left),a(r.right),a(r.top)]);}}
  const g=blocs.length?Math.min.apply(null,blocs.map(function(b){return b[1];})):null,d=blocs.length?Math.max.apply(null,blocs.map(function(b){return b[2];})):null;
  window.__releveScene=Object.assign(window.__releveScene||{},{barre:un(".tabs,.sitetabs"),rubriques:un(".sitenav"),logo:un(".brand"),blocs:blocs,contenu:[g,d,g==null?null:a(d-g)],
    page:{large:document.documentElement.scrollWidth,fenetre:window.innerWidth}});})()`;
module.exports = (S, PARTIE) => {
  const appli = [
    ["a01-jouer", "Onglet Jouer", [S.clic("#tab-jouer")], "#pane-jouer"],
    ["a02-apprendre", "Onglet Apprendre", [S.clic("#tab-apprendre"), 2500], "#pane-apprendre"],
    ["a03-resoudre", "Onglet Resoudre", [S.clic("#tab-puzzles")], "#solveMenu"],
    ["a04-analyser", "Onglet Analyser", [S.clic("#tab-edit")], ".jouer-cartes", 1],
    ["a05-explorer", "Onglet Explorer", [S.clic("#tab-explore")], "#pane-explore"],
    ["a06-contre-un-ami", "Contre un ami", [S.ecran("friend")], "#pane-friend"],
    ["a07-par-motif", "Resoudre, par motif", [S.clic("#tab-puzzles"), S.clic("#cardSolveMotifs")], "#solveMotifsScreen", 1],
    ["a08-charger", "Analyser, charger une partie", [S.ecran("charger")], "#pgnImportPanel", 1],
    ["a09-calendrier", "Calendrier", [S.ecran("calendar")], "#pane-calendar"],
    ["a10-preferences", "Preferences", [S.ecran("prefs")], "#pane-prefs"],
    ["a11-partie", "Partie contre l'ordinateur", [...PARTIE], "#appLayout"],
    /* L'arene d'un tournoi, avant l'heure : l'etat « apercu », pose a la main
       (le banc tourne un mercredi a 10 h, sans serveur de tournois : le tournoi
       est mis au samedi suivant, 17 h). */
    ["a12-tournoi", "Tournoi, avant l'heure", [[`lotCharger("tournoi")`, 2500],
      [`(function(){var d=Date.now()+3*86400000+7*3600000;TN.refus="";TN.m=null;TN.j={prochain:{id:"t1",debut:d,fin:d+3600000,inscription:d-600000,cad:8}};TN.vue="t1";setMode("tournoi");})()`, 1500]], "#pane-tournoi"],
    /* L'avertissement « ce navigateur ne garde pas ta progression ». */
    ["a13-avertissement", "Avertissement de stockage", [S.clic("#tab-jouer"), [`window.storageMemoireSeule=true;majAvertissementStockage()`, 400]], "#storageWarn", 1]
  ].map(([n, t, e, q, soi]) => [n, t, "habitue", [...e, [bords(q, soi), 400]], { entier: true }]);
  const pages = [
    ["p01-ouvertures", "Ouvertures : la liste", "/fr/ouvertures/"],
    ["p02-ouverture", "Une ouverture", "/fr/ouvertures/partie-italienne"],
    ["p03-famille", "Une famille d'ouvertures", "/fr/ouvertures/gambit-dame"],
    ["p04-motifs", "Motifs : la liste", "/fr/exercices/"],
    ["p05-motif", "Un motif", "/fr/exercices/clouage"],
    ["p06-apprendre", "Apprendre : la liste", "/fr/apprendre/"],
    ["p07-regle", "Une regle", "/fr/apprendre/le-roque"],
    ["p08-enseignants", "Pour les enseignants", "/fr/apprendre/pour-les-enseignants-et-les-clubs"],
    ["p09-compte", "Ton compte", "/fr/apprendre/ton-compte"],
    ["p10-lexique", "Lexique : la liste", "/fr/lexique/"],
    ["p11-terme", "Un terme du lexique", "/fr/lexique/clouage"],
    ["p12-finales", "Finales : la liste", "/fr/finales/"],
    ["p13-finale", "Une finale", "/fr/finales/dame-contre-roi"],
    ["p14-pieges", "Pieges : la liste", "/fr/pieges/"],
    ["p15-piege", "Un piege", "/fr/pieges/attaque-fegatello"],
    ["p16-introuvable", "Page introuvable", "/404.html"],
    ["d01-ouvertures", "Allemand, ouvertures : la liste", "/de/eroeffnungen/"],
    ["d02-ouverture", "Allemand, une ouverture", "/de/eroeffnungen/italienische-partie"],
    ["d03-regle", "Allemand, une regle", "/de/regeln/die-rochade"],
    ["d04-lexique", "Allemand, lexique : la liste", "/de/glossar/"]
  ].map(([n, t, p]) => [n, t, "neuf", [[bords(".wrap:not(.tete),.wrap:not(.tete)>main"), 400]], { page: p, entier: true }]);
  return { alignement: { titre: "Le bord gauche du contenu et celui de la barre", scenes: [...appli, ...pages] } };
};
