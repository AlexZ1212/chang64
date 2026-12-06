/* Refonte UI, apres le lot 3 (2026-12-06) : la carte « Exercices » de Resoudre et
   la tuile « Enfilade » de « Travailler un motif », pour verifier le centrage
   de leur dessin dans sa boite.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/3-medailles/scenes_centrage.js
        --largeurs=360 --langues=fr --sortie=../design/refonte-ui/captures/centrage-avant

   Chaque scene pose l'element a 150 points du haut et laisse dans
   window.__releveScene : la boite du picto et celle de son encre (getBBox),
   en points d'ecran, et l'ecart entre les deux milieux. */
const A = `const a=x=>Math.round(x*100)/100;`;
const releve = sel => `(function(){${A}
  const E=document.querySelector(${JSON.stringify(sel)});if(!E){window.__releveScene={erreur:"element absent"};return;}
  window.scrollTo(0,window.scrollY+E.getBoundingClientRect().top-150);
  const p=E.querySelector(".picto"),g=p.querySelector("svg"),r=p.getBoundingClientRect(),s=g.getBoundingClientRect(),b=g.getBBox(),k=s.width/48;
  window.__releveScene={nom:(E.querySelector("b")||E).textContent.trim().slice(0,30),haut:a(E.getBoundingClientRect().top),hauteur:a(E.getBoundingClientRect().height),carre:a(r.width),dessin:a(s.width),
    encre:{gauche:a(b.x),droite:a(b.x+b.width),haut:a(b.y),bas:a(b.y+b.height)},milieu:{x:a((b.x+b.width/2)*k),y:a((b.y+b.height/2)*k)},sort:b.x<-24.05||b.y<-24.05||b.x+b.width>24.05||b.y+b.height>24.05,
    page:document.documentElement.scrollWidth,fenetre:window.innerWidth};})()`;
/* Les trois endroits qui montrent les deux pions de « Contre un ami » : la
   carte de Jouer, le carre des parties en cours, la ligne « Parties en cours »
   du menu. Les deux derniers ne s'affichent qu'avec une partie par
   correspondance en cours : le banc les montre de force (prep), pour la mesure
   seulement. Releve : la boite du dessin, son encre, l'ecart des milieux, et
   pour le carre l'espace entre les pions et la pastille du nombre. */
const pions = (sel, svgSel, prep) => `(function(){${A}${prep || ""}
  const E=document.querySelector(${JSON.stringify(sel)});if(!E){window.__releveScene={erreur:"element absent"};return;}
  const g=E.querySelector(${JSON.stringify(svgSel)}),s=g.getBoundingClientRect(),b=g.getBBox(),k=s.width/48,r=E.getBoundingClientRect();
  const haut=s.top+(b.y+24)*k,bas=s.top+(b.y+b.height+24)*k,droite=s.left+(b.x+b.width+24)*k;
  const n=E.querySelector(".carre-nombre"),rn=n&&n.getBoundingClientRect();
  window.__releveScene={element:{x:a(r.left),y:a(r.top),w:a(r.width),h:a(r.height)},dessin:a(s.width),encre:{gauche:a(b.x),droite:a(b.x+b.width),haut:a(b.y),bas:a(b.y+b.height)},
    milieu:{x:a(b.x+b.width/2),y:a(b.y+b.height/2)},sort:b.x<-24.05||b.y<-24.05||b.x+b.width>24.05||b.y+b.height>24.05,
    margeHaut:a(haut-r.top),margeBas:a(r.bottom-bas),pastille:rn?{bas:a(rn.bottom),gauche:a(rn.left),sousLaPastille:a(haut-rn.bottom),aGaucheDeLaPastille:a(rn.left-droite)}:null,
    page:document.documentElement.scrollWidth,fenetre:window.innerWidth};})()`;
const CARRE = `const c=document.getElementById("carreParties");c.hidden=false;document.getElementById("carreNombre").textContent="3";`;
const LIGNE = `document.getElementById("menuCorrLigne").hidden=false;`;
module.exports = (S) => ({
  ami: {
    titre: "Les deux pions de Contre un ami",
    scenes: [
      ["3-ami-carte", "Jouer, la carte Contre un ami", "habitue", [S.clic("#tab-jouer"), [pions("#jouerAmi", ".picto svg"), 500]]],
      ["4-ami-carre", "Le carre des parties en cours (montre de force)", "habitue", [S.clic("#tab-jouer"), [pions("#carreParties", "#carreDessin svg", CARRE), 500]]],
      ["5-ami-menu", "Menu, la ligne Parties en cours (montree de force)", "habitue", [S.clic("#btnMenu"), [pions("#menuCorrLigne", "svg", LIGNE), 700]]]
    ]
  },
  centrage: {
    titre: "Le centrage de deux pictos",
    scenes: [
      ["1-exercices", "Resoudre, la carte Exercices", "habitue", [S.clic("#tab-puzzles"), [releve("#cardSolvePuzzles"), 500]]],
      ["2-enfilade", "Travailler un motif, la tuile Enfilade", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveMotifs"), [releve('.motif-tuile[data-motif="Skewer"]'), 700]]]
    ]
  }
});
