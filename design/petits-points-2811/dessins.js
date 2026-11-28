/* Badge du niveau « Tout doux » (28/11, chantier 16 ; idee d'Alexandre du 27/11 :
   une tetine ou un biberon). Dessins faits main, en aplat, dans le repere
   -24..24 des medailles (design/badges/symboles.js) ; les jours (--oeil) sont
   de vrais creux une fois sur la medaille.
   Le robot est celui des quatre autres badges de niveau (Phosphor « robot »,
   repris tel quel de src/badges-medailles.json), reduit et decale en bas a
   gauche comme pour Robot du dimanche, costaud et coriace ; l'accent est en
   haut a droite (meme place que A() de symboles.js). */
const path = require("path");
const M = require(path.join(__dirname, "..", "..", "src", "badges-medailles.json"));
/* Le robot de jeu_niv2, sans son accent ni son calage. */
const ROBOT_SEUL = M.jeu_niv1[1].match(/<g fill="currentColor" transform="[^"]*"><path d="([^"]+)"\/><\/g>/)[1];
const ROBOT = (tr = "translate(-6 6) scale(.7)") => `<g fill="currentColor" transform="${tr} translate(-24 -24) scale(.1875)"><path d="${ROBOT_SEUL}"/></g>`;

/* Tetine : anneau, collerette percee de deux trous, embout arrondi ; penchee. */
const TETINE_CORPS = `
  <circle cx="0" cy="-15" r="6.4" style="fill:none;stroke:currentColor;stroke-width:3.4"/>
  <rect x="-3" y="-10" width="6" height="6" rx="1.5"/>
  <path d="M-17 -2.5c0-3 3-4.5 7-4.5h20c4 0 7 1.5 7 4.5s-3 5.5-7 5.5h-20c-4 0-7-2.5-7-5.5z"/>
  <circle cx="-10" cy="-2" r="2.2" style="fill:var(--oeil)"/><circle cx="10" cy="-2" r="2.2" style="fill:var(--oeil)"/>
  <path d="M-4.5 2.5c0 4-4.5 7-4.5 12a9 9 0 0 0 18 0c0-5-4.5-8-4.5-12z"/>`;
const TETINE = `<g fill="currentColor" transform="rotate(-35)">${TETINE_CORPS}</g>`;
/* Biberon : tetine, bague, flacon gradue ; penche. */
const BIBERON_CORPS = `
  <path d="M-4 -14c0-4 1.5-9 4-9s4 5 4 9z"/>
  <rect x="-9" y="-14.5" width="18" height="6.5" rx="2"/>
  <rect x="-10" y="-6.5" width="20" height="29" rx="6"/>
  <path style="fill:none;stroke:var(--oeil);stroke-width:2;stroke-linecap:round" d="M-10 1h7M-10 7.5h5M-10 14h7"/>`;
const BIBERON = `<g fill="currentColor" transform="rotate(25)">${BIBERON_CORPS}</g>`;

/* Un seul <g> sous l accent : ajuster.js le decoupe par expression reguliere. */
const ACCENT = (corps, rot) => `<g data-accent="1"><g fill="currentColor" transform="translate(14.5 -14.5) scale(.5) rotate(${rot})">${corps}</g></g>`;
module.exports = {
  ROBOT,
  /* Propositions de la planche : [cle, libelle, dessin] */
  PROPOSITIONS: [
    ["A", "Robot et tétine", ROBOT() + ACCENT(TETINE_CORPS, -35)],
    ["B", "Robot et biberon", ROBOT() + ACCENT(BIBERON_CORPS, 25)],
    ["C", "Tétine seule", TETINE],
    ["D", "Biberon seul", BIBERON]
  ]
};
