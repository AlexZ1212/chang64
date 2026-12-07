/* Refonte UI, lot 8 « pictos » (2026-12-07) : le menu et les cartes qui portent
   un picto en double, captures par le banc sur le site construit.

     cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/8-pictos/scenes.js
          --largeurs=360 --langues=fr --echelle=2 --sortie=../design/refonte-ui/captures/lot8-avant

   Une proposition se pose en maquette, sans toucher au site : la variable
   d'environnement PICTOS_ESSAI donne un fichier JSON, une liste de
   [selecteur du svg, trace Phosphor (boite de 256)] ; le trace remplace le
   dessin du svg. Pour un picto de carte (boite de 48 centree), le trace est
   pose a l'echelle des dessins Phosphor de pictos_build.js.

   Scenes du menu : un membre, toutes ses lignes affichees (« Parties en
   cours », « Ma classe », « Mes classes » et « Mes tournois » ne se montrent
   que quand il y a de quoi : elles sont affichees ici pour la mesure).
   window.__releveScene.lignes : pour chaque ligne, sa rubrique, son nom, la
   place de son picto et son dessin (le code du svg, tel que la page l'a). */
const fs = require("fs");
const ESSAI = process.env.PICTOS_ESSAI ? JSON.parse(fs.readFileSync(process.env.PICTOS_ESSAI, "utf8")) : [];
const poserEssai = `(function(){const E=${JSON.stringify(ESSAI)};let n=0;for(const [s,d] of E){const g=document.querySelector(s);if(!g)continue;
  const b=g.getAttribute("viewBox")||"";
  /* Un dessin fait des pieces du site (pieces_trait.js) : sa boite, sa classe, son code. */
  if(typeof d==="object"){g.setAttribute("viewBox",d.boite);g.classList.toggle("duo",d.classe==="duo");g.removeAttribute("fill");g.innerHTML=d.html;n++;continue;}
  if(/^0 0 256 256$/.test(b)){g.innerHTML='<path d="'+d+'"/>';n++;}
  /* Une ligne du menu qui porte des pieces du site (Parties en cours, Duels entre membres) : remise dans la boite du menu. */
  else if(g.classList.contains("tiroir-ico")){g.setAttribute("viewBox","0 0 256 256");g.classList.remove("duo");g.setAttribute("fill","currentColor");g.innerHTML='<path d="'+d+'"/>';n++;}
  else if(/^-24 -24 48 48$/.test(b)){g.innerHTML='<g transform="scale(.1875) translate(-128 -128)"><path fill="currentColor" d="'+d+'"/></g>';n++;}
  else throw new Error("boite inconnue "+s+" "+b);}
  window.__releveScene=Object.assign(window.__releveScene||{},{poses:n});})()`;
const montrer = `(function(){for(const id of ["menuCorrLigne","menuMaClasseLigne","menuClassesLigne","menuTournoisLigne","menuAmisLigne"]){const l=document.getElementById(id);if(l)l.hidden=false;}
  const d=document.getElementById("menuCorrDetail");if(d&&!d.textContent)d.textContent="2";})()`;
const relever = `(function(){const a=function(x){return Math.round(x*10)/10;};
  const L=[...document.querySelectorAll("#menuTiroir .tiroir-lien")].filter(function(b){return b.getBoundingClientRect().height>0;}).map(function(b){
    const g=b.querySelector("svg"),t=b.querySelector("span"),r=g?g.getBoundingClientRect():null;
    let s=b.previousElementSibling,rub="";for(let p=b;p&&!rub;p=p.parentElement){for(let e=p.previousElementSibling;e&&!rub;e=e.previousElementSibling){if(/tiroir-section|tiroir-titre/.test(e.className||""))rub=e.textContent.trim();}}
    return {rubrique:rub,nom:(t?t.textContent:"").trim(),picto:r?[a(r.left),a(r.top),a(r.width),a(r.height)]:null,boite:g?g.getAttribute("viewBox"):"",classe:g?g.getAttribute("class"):"",svg:g?g.outerHTML:"",
      couleur:g?getComputedStyle(g).color:"",oeil:g?getComputedStyle(g).getPropertyValue("--oeil").trim():""};});
  window.__releveScene=Object.assign(window.__releveScene||{},{lignes:L});})()`;
const bas = `(function(){const l=[...document.querySelectorAll("#menuTiroir .tiroir-lien")].filter(function(b){return b.getBoundingClientRect().height>0;}).pop();
  for(let p=l.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+4){p.scrollTop=p.scrollHeight;break;}}})()`;
/* Une carte : la place de son carre et le code de son dessin. */
const carte = sel => `(function(){const a=function(x){return Math.round(x*10)/10;};const p=[...document.querySelectorAll(${JSON.stringify(sel)})].pop();if(!p)throw new Error("absent ${sel}");
  const g=p.querySelector("svg")||p,r=p.getBoundingClientRect();const c=p.closest("button,a,.jouer-carte,.solveCard,.cl-carte")||p.parentElement;
  window.__releveScene=Object.assign(window.__releveScene||{},{carte:{nom:(c.querySelector("b,h3,strong,.jouer-carte-titre")||c).textContent.trim().slice(0,40),carre:[a(r.left),a(r.top),a(r.width),a(r.height)],svg:g.outerHTML,haut:a(c.getBoundingClientRect().top),bas:a(c.getBoundingClientRect().bottom)}});})()`;
module.exports = (S) => ({
  pictos: { titre: "Les pictos du menu et les pictos en double", scenes: [
    ["m1-menu-haut", "Menu d'un membre, le haut", "membre", [S.clic("#btnMenu"), [montrer, 300], [poserEssai, 300], [relever, 300]], {}],
    ["m2-menu-bas", "Menu d'un membre, le bas", "membre", [S.clic("#btnMenu"), [montrer, 300], [poserEssai, 300], [bas, 400], [relever, 300]], {}],
    ["m3-menu-visiteur", "Menu d'un visiteur sans compte", "habitue", [S.clic("#btnMenu"), [poserEssai.replace(/throw new Error\("absent "\+s\)/, "continue"), 300], [relever, 300]], {}],
    ["c1-analyser", "Analyser : Charger une partie", "habitue", [S.clic("#tab-edit"), [poserEssai.replace(/throw new Error\("absent "\+s\)/, "continue"), 300], [carte("#anaCarteChargerPicto"), 300]], { entier: true }],
    ["c2-explorer", "Explorer : la bibliotheque", "habitue", [S.clic("#tab-explore"), [carte("#pane-explore a.avec-picto .picto"), 300]], { entier: true }],
    ["c3-jouer-membre", "Jouer, membre : la carte du tournoi", "membre", [S.clic("#tab-jouer"), 1200], { entier: true }],
    ["c4-resoudre-duel", "Resoudre : la carte du duel", "habitue", [S.clic("#tab-puzzles"), [carte("#cardSolveDuel svg"), 300]], { entier: true }]
  ] }
});
