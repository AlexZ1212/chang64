/* Refonte UI, lot « podium » (2026-12-06) : le podium des tournois, tel qu'il
   est aujourd'hui (les trois medailles montrent « 1-0 ») et avec chaque
   proposition de dessins.json (node dessins.js d'abord).

     cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/6-podium/scenes.js
          --largeurs=360,1280 --langues=fr --echelle=2 --sortie=../design/refonte-ui/captures/lot6-podium

   Trois ecrans par variante (0 = aujourd'hui, puis A, B, C, D) :
   - fin-<v>   : la fenetre de fin du tournoi, celle que voit le joueur ;
   - grand-<v> : « Montrer en grand », la grande fenetre de l'enseignant ;
   - loupe-<v> : les trois medailles seules, en grand (150 points), pour juger le dessin.

   Les medailles passent par le vrai moteur du site (bxMedaille) : la scene
   remplace seulement tnMetaux, qui choisit le dessin. Le tournoi est invente
   (aucun vrai membre) : samedi 28 novembre 2026, 17 h a Paris.

   Chaque scene laisse dans window.__releveScene : pour chaque marche, la boite
   de la medaille, du nom et de la marche ; et si la page deborde. */
const fs = require("fs"), path = require("path");
const DESSINS = JSON.parse(fs.readFileSync(path.join(__dirname, "dessins.json"), "utf8"));
const TOP = [[1, "Mila_R", 13, 6, 0], [2, "Capucine2014", 11, 6, 0], [3, "Noe64", 9, 5, 0], [4, "Sacha", 8, 6, 0], [5, "Lou_tour", 6, 5, 0], [6, "Basile", 3, 4, 0]];
const M = { phase: "fini", debut: Date.UTC(2026, 10, 28, 16), fin: Date.UTC(2026, 10, 28, 17), cad: 5, n: 6, nb: 6, jeu: 0, top: TOP,
  moi: { p: "Noe64", rang: 3, pts: 9, parties: 5, v: 4, n: 1, d: 0, elo0: 1012, elo: 1041 } };
const RELEVE = `const releve=function(){const b=function(e){if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];};
  const P=[...document.querySelectorAll(".tn-podium")].filter(e=>e.getBoundingClientRect().height>0)[0];
  window.__releveScene={podium:b(P),marches:P?[...P.querySelectorAll(".tn-marche")].map(function(m){const n=m.querySelector(".tn-nom");return {rang:m.querySelector("i")?m.querySelector("i").textContent:"",medaille:b(m.querySelector(".popin-medaille svg")),nom:b(n),nomCoupe:n?n.scrollWidth>n.clientWidth+1:false,marche:b(m.querySelector("i")),dessins:m.querySelectorAll("svg mask").length};}):[],page:{large:document.documentElement.scrollWidth,fenetre:window.innerWidth}};};`;
/* tnMetaux remplace : chaque metal recoit le dessin de la proposition. */
const metaux = v => v === "0" ? "" : `const D=${JSON.stringify({ or: DESSINS[v].or, argent: DESSINS[v].argent, bronze: DESSINS[v].bronze })};
  tnMetaux=function(){for(const e of document.querySelectorAll(".tn-metal")){const id="essai_podium_"+e.dataset.metal;bxMedailles[id]=[e.dataset.metal,D[e.dataset.metal]];poserHtml(e,bxMedaille(id,true));}};`;
const scene = (v, ouvrir, lots) => `(function(){${RELEVE}
  Promise.all(${JSON.stringify(lots)}.map(function(n){return lotCharger(n);})).then(function(){return bxCharger();}).then(function(){
    ${metaux(v)}
    TN.m=${JSON.stringify(M)};${ouvrir}
    setTimeout(releve,1200);
  }).catch(function(e){window.__releveScene={erreur:String(e)};});})()`;
const fin = v => scene(v, "tnFinOuvrir();", ["tournoi"]);
const grand = v => scene(v, "tnGrand();", ["tournoi", "compte"]);
/* Les trois medailles seules, a 150 points, sur le fond de la page. */
const loupe = v => `(function(){
  Promise.all([lotCharger("tournoi"),bxCharger()]).then(function(){
    ${metaux(v)}
    const h=document.createElement("div");h.id="lot6Loupe";h.style.cssText="position:fixed;inset:0;z-index:99999;background:var(--bg,#0F1414);display:flex;gap:24px;align-items:center;justify-content:center";
    h.innerHTML=["or","argent","bronze"].map(function(m){return '<span class="popin-medaille tn-metal" data-metal="'+m+'" style="width:150px;height:150px;display:block;margin:0"></span>';}).join("");
    document.body.appendChild(h);tnMetaux();
    setTimeout(function(){window.__releveScene={medailles:[...h.querySelectorAll("svg")].map(function(g){const r=g.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];}),dessins:h.querySelectorAll("svg mask").length};},700);
  }).catch(function(e){window.__releveScene={erreur:String(e)};});})()`;

const V = ["0", "A", "B", "C", "D"];
module.exports = (S) => ({
  podium: {
    titre: "Le podium des tournois : aujourd'hui et les propositions",
    scenes: V.flatMap(v => [
      ["fin-" + v, "Fenetre de fin, " + (v === "0" ? "aujourd'hui" : "proposition " + v), "habitue", [[fin(v), 2600]]],
      ["grand-" + v, "Montrer en grand, " + (v === "0" ? "aujourd'hui" : "proposition " + v), "habitue", [[grand(v), 2600]]],
      ["loupe-" + v, "Les trois medailles, " + (v === "0" ? "aujourd'hui" : "proposition " + v), "habitue", [[loupe(v), 1800]]]
    ])
  }
});
