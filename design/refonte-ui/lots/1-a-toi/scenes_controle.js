/* Refonte UI, lot 1 « A toi » : ecrans de controle (hors planche). Le Chang
   Sprint en cours sur telephone, ou la place est comptee : la boite de 42
   points ne doit rien pousser hors de l'ecran. Avec
   --style=design/refonte-ui/lots/1-a-toi/avant.css le banc rejoue la boite
   resserree d'avant le lot, pour comparer. */
const releve = `(function(){const R=q=>{const e=document.querySelector(q);if(!e)return null;const r=e.getBoundingClientRect();return r.width?[Math.round(r.top),Math.round(r.bottom),Math.round(r.height*10)/10]:null;};
window.__releveScene={fenetre:innerHeight,page:document.documentElement.scrollHeight,boite:R("#exStatus"),suite:R(".rush-suite"),abandon:R("#btnGoRush"),echiquier:R("#exBoard")||R("#pane-puzzles .board"),phrase:(document.querySelector("#exStatus")||{}).textContent};})()`;
module.exports = (S) => ({
  controle: {
    titre: "A toi : controles",
    scenes: [
      ["sprint", "Chang Sprint en cours", "habitue", [S.clic("#tab-puzzles"), S.clic("#cardSolveSprint"), [S.clic("#readyStart"), 2500], [releve, 300]]]
    ]
  }
});
