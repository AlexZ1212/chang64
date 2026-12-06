/* Refonte UI, passe 2 (2026-12-06) : maquettes posees sur les vrais ecrans du
   site, dans le Chrome du banc seulement (src/mesure_planche_ui.js). Le code
   du site n'est pas touche.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/passe2/scenes.js
        --largeurs=360 --langues=fr --sortie=../design/refonte-ui/captures/passe2
   (--familles=atoi | duel pour une seule famille)

   Les planches sont ensuite montees par outils/planches_remarques.js. */
const { G } = require("./outils/glyphes_duel.js");
const style = css => `(function(){const s=document.createElement("style");s.textContent=${JSON.stringify(css)};document.head.appendChild(s);})()`;
/* Met l'element au milieu de la fenetre (les planches recadrent autour). */
const voir = (q, bloc) => `(function(){const e=document.querySelector(${JSON.stringify(q)});if(e)e.scrollIntoView({block:${JSON.stringify(bloc || "center")}});})()`;

/* ---------- « A toi » : une formule, une presentation ---------- */
const ELEPHANT = `content:"";flex:none;align-self:center;width:30px;height:23px;margin-right:10px;background-color:var(--brass);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='2 9 60 46'%3E%3Cpath fill-rule='evenodd' d='M51.5 22A12 12 0 1 0 45.5 32.39V38A12 12 0 0 0 57.5 50A3 3 0 0 0 57.5 44A6 6 0 0 1 51.5 38ZM46.5 19A2.25 2.25 0 0 1 42 19A2.25 2.25 0 0 1 46.5 19ZM25.6 14.08A24 24 0 0 0 3.5 38V54H11.5V46A8 8 0 0 1 27.5 46V54H35.5V37.49A16 16 0 0 1 25.6 14.08Z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='2 9 60 46'%3E%3Cpath fill-rule='evenodd' d='M51.5 22A12 12 0 1 0 45.5 32.39V38A12 12 0 0 0 57.5 50A3 3 0 0 0 57.5 44A6 6 0 0 1 51.5 38ZM46.5 19A2.25 2.25 0 0 1 42 19A2.25 2.25 0 0 1 46.5 19ZM25.6 14.08A24 24 0 0 0 3.5 38V54H11.5V46A8 8 0 0 1 27.5 46V54H35.5V37.49A16 16 0 0 1 25.6 14.08Z'/%3E%3C/svg%3E") center/contain no-repeat;`;
/* La formule : « A toi de jouer. » partout (variante "court" : « A toi. »). */
const formule = long => `(function(){for(const id of ["status","exStatus"]){const e=document.getElementById(id);if(!e)continue;
  let x=e.textContent;${long ? `{const i=x.indexOf("toi.");if(i>=0&&x.indexOf("toi de jouer")<0)x=x.slice(0,i)+"toi de jouer."+x.slice(i+4);}` : `{const i=x.indexOf("toi"),j=x.indexOf(".",i);if(i>=0&&j>i&&x.slice(i,j).indexOf("jouer")>=0)x=x.slice(0,i)+"toi."+x.slice(j+1);}`}e.textContent=x;}})()`;
const ATOI = {
  /* A : la meme boite, l'elephant aussi en partie. */
  a: `#status::before{${ELEPHANT}}`,
  /* B : l'elephant te parle, sans boite ni filet. */
  b: `#status::before{${ELEPHANT}}.status{background:none!important;border-left:0!important;border-radius:0!important;padding:4px 0!important;min-height:0!important}`,
  /* C : une ligne d'etat, filet seul, sans elephant. */
  c: `#exStatus::before,#egStatus::before{display:none!important}.status{background:none!important;border-radius:0!important;padding:3px 0 3px 12px!important;min-height:0!important}`
};
const EXO = S => [S.ecran("puzzles", { screen: "puzzles" })];
function atoi(S, PARTIE) {
  const sc = [];
  for (const v of ["0", "a", "b", "c"]) {
    const css = v === "0" ? [] : [style(ATOI[v]), formule(true)];
    sc.push(["atoi-exo-" + v, "A toi, exercice, " + v, "habitue", [...EXO(S), ...css, voir("#exStatus")]]);
    sc.push(["atoi-partie-" + v, "A toi, partie, " + v, "habitue", [...PARTIE, ...css, voir("#status")]]);
  }
  /* La formule courte, dans la presentation A, pour comparer les mots. */
  sc.push(["atoi-exo-court", "A toi (court), exercice", "habitue", [...EXO(S), style(ATOI.a), formule(false), voir("#exStatus")]]);
  sc.push(["atoi-partie-court", "A toi (court), partie", "habitue", [...PARTIE, style(ATOI.a), formule(false), voir("#status"), formule(false)]]);
  return { titre: "A toi : une formule, une presentation", scenes: sc };
}

/* ---------- Le picto du duel ---------- */
const poserDuel = k => `(function(){const g=${JSON.stringify(G[k].svg)};
  const l=document.querySelector("[data-vue-defis-membres] .tiroir-ico");
  if(l)l.outerHTML='<svg class="tiroir-ico" viewBox="-24 -15.5 48 33" aria-hidden="true" style="--oeil:var(--slate);width:29px;height:20px;margin:0 -5px 0 -4px">'+g+"</svg>";
  const c=document.querySelector("#cardSolveDuel .picto svg");if(c)c.innerHTML=g;})()`;
function duel(S) {
  const sc = [];
  for (const k of ["actuel", ...Object.keys(G)]) {
    const p = k === "actuel" ? [] : [poserDuel(k)];
    sc.push(["duel-menu-" + k, "Menu, " + k, "membre", [S.clic("#btnMenu"), ...p]]);
    sc.push(["duel-carte-" + k, "Carte Duel d'exercices, " + k, "habitue", [S.clic("#tab-puzzles"), ...p, voir("#cardSolveDuel")]]);
  }
  return { titre: "Le picto du duel", scenes: sc };
}

/* ---------- La direction « meme maison, mieux rangee » ---------- */
const D = require("./direction.js");
function direction(S, PARTIE) {
  const sc = [], OUV = { page: "/fr/ouvertures/partie-italienne", entier: true };
  const app = { "0": [], a: [style(D.APP_A)], b: [style(D.APP_B)] };
  for (const v of ["0", "a", "b"]) {
    sc.push(["dir-partie-" + v, "Partie, haut, " + v, "habitue", [...PARTIE, ...app[v]]]);
    sc.push(["dir-partiebas-" + v, "Partie, bas, " + v, "habitue", [...PARTIE, ...app[v], S.bas]]);
  }
  for (const v of ["0", "a"]) sc.push(["dir-explorer-" + v, "Explorer, " + v, "habitue", [S.clic("#tab-explore"), ...app[v]], { entier: true }]);
  sc.push(["dir-ouverture-0", "Ouverture, aujourd'hui", "neuf", [[style(D.POLICES), 900]], OUV]);
  sc.push(["dir-ouverture-a", "Ouverture, onglets + rubriques", "neuf", [style(D.POLICES), style(D.PAGE_CSS), [D.PAGE_JS, 900]], OUV]);
  sc.push(["dir-ouverture-b", "Ouverture, en-tete d'aujourd'hui", "neuf", [style(D.POLICES), style(D.PAGE_B_CSS), [D.PAGE_B_JS, 900]], OUV]);
  return { titre: "La direction : meme maison, mieux rangee", scenes: sc };
}

/* ---------- Les pages a lire, simulees (demande d'Alexandre, 6/12) ---------- */
function lecture() {
  const P = { "ouvertures-index": "/fr/ouvertures/", lexique: "/fr/lexique/clouage", finale: "/fr/finales/dame-contre-roi", piege: "/fr/pieges/attaque-fegatello", motif: "/fr/exercices/clouage" };
  const sc = [];
  for (const k of Object.keys(P)) {
    sc.push(["lec-" + k + "-0", k + ", aujourd'hui", "neuf", [[style(D.POLICES), 900]], { page: P[k], entier: true }]);
    sc.push(["lec-" + k + "-a", k + ", onglets + rubriques", "neuf", [style(D.POLICES), style(D.PAGE_CSS), [D.PAGE_JS, 900]], { page: P[k], entier: true }]);
    sc.push(["lec-" + k + "-b", k + ", en-tete d'aujourd'hui", "neuf", [style(D.POLICES), style(D.PAGE_B_CSS), [D.PAGE_B_JS, 900]], { page: P[k], entier: true }]);
  }
  return { titre: "Les pages a lire, simulees", scenes: sc };
}

module.exports = (S, PARTIE) => ({ atoi: atoi(S, PARTIE), duel: duel(S), dir: direction(S, PARTIE), lec: lecture() });
