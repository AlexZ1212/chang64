/* Refonte UI, lot 8 « pictos » (2026-12-07), suite : le dessin des duels hors
   du menu, capture par le banc sur le site construit.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/8-pictos/scenes_duel.js
        --largeurs=360 --langues=fr --echelle=2 --sortie=../design/refonte-ui/captures/lot8-duel-avant

   Sans rien : le site tel qu'il est. Avec la variable d'environnement
   DUEL_ESSAI=<cle de duel-eclair.json>, le candidat est pose en maquette : sur
   la carte « Duel d'exercices », et a la place du dessin de la medaille
   « Touche ! » (fenetre de duel, liste des medailles). Le site n'est pas
   touche. window.__releveScene garde la place de chaque element. */
const ESSAI = process.env.DUEL_ESSAI ? require("./duel-eclair.json")[process.env.DUEL_ESSAI].dessin : "";
if (process.env.DUEL_ESSAI && !ESSAI) throw new Error("candidat inconnu : " + process.env.DUEL_ESSAI);
const D = JSON.stringify(ESSAI);
const R = `const R=function(e){if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];};`;
/* Amene un element a 200 points du haut de l'ecran. */
const amener = `const amener=function(E){document.body.style.paddingBottom="800px";let P=null;for(let p=E.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+4){P=p;break;}}
  const dy=E.getBoundingClientRect().top-200;if(P)P.scrollTop+=dy;else window.scrollTo(0,window.scrollY+dy);};`;
/* La carte de Resoudre. */
const carte = `(function(){${R}${amener}const c=document.getElementById("cardSolveDuel"),g=c.querySelector(".picto svg");if(${D})g.innerHTML=${D};amener(c);
  window.__releveScene={pose:!!${D},carte:R(c),carre:R(c.querySelector(".picto")),svg:g.outerHTML};})()`;
/* La fenetre de duel : la medaille « Touche ! » en tete. Ouverte une premiere fois, les dessins des medailles se chargent. */
const fenetre = `(function(){duelOuvrir(duelTete(t("You win the duel!")==="You win the duel!"?"Touché !":t("You win the duel!"),"4 | 3"));})()`;
const fenetrePoser = `(function(){${R}const m=document.querySelector("#duel .popin-medaille");if(!m||!m.querySelector("svg"))throw new Error("medaille pas dessinee");
  if(${D}){bxMedailles.duel_gagne[1]=${D};delete m.dataset.pose;popinMedailles();}
  const f=m.closest(".bilan-carte,.popin,[role=dialog]")||m.parentElement;
  window.__releveScene={pose:!!${D},medaille:R(m),fenetre:R(f),symbole:bxMedailles.duel_gagne[1].length};})()`;
/* La liste des medailles, « Touche ! » gagnee. */
const liste = `(function(){prog.badges=prog.badges.filter(function(x){return x!=="duel_gagne";});prog.badges.push("duel_gagne");menuOuvrir();menuVue("badges");})()`;
const listePoser = `(function(){if(${D}){bxMedailles.duel_gagne[1]=${D};menuVue("badges");}})()`;
const listeRelever = `(function(){${R}${amener}const m=[...document.querySelectorAll('.bx-carte[data-bx="duel_gagne"]')].find(function(e){return e.getBoundingClientRect().height>0;});if(!m)throw new Error("medaille introuvable");amener(m);
  window.__releveScene={pose:!!${D},case:R(m),gagnee:m.classList.contains("unlocked"),nom:m.textContent.trim().slice(0,40)};})()`;
module.exports = (S) => ({
  duel: { titre: "Le dessin des duels hors du menu", scenes: [
    ["d1-carte", "Resoudre, carte Duel d'exercices", "habitue", [S.clic("#tab-puzzles"), [carte, 500]], {}],
    ["d2-fenetre", "Fenetre de duel, medaille en tete", "habitue", [[fenetre, 1200], [fenetrePoser, 600]], {}],
    ["d3-liste", "Liste des medailles, Touche gagnee", "membre", [[liste, 2000], [listePoser, 1500], [listeRelever, 500]], {}]
  ] }
});
