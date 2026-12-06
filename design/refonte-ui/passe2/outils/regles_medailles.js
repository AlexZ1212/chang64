/* Refonte UI, passe 2 (2026-12-06) : trois regles de composition pour les
   medailles faites d'une piece et d'un petit dessin. Principe commun : les
   deux dessins ne se touchent jamais, un vrai vide les separe (au moins VIDE
   unites du symbole, sur un symbole de 48). Outil de maquette. */
const C = require("./composer.js");
const VIDE = 2.6;
const REGLES = {
  /* diagonale : piece en bas a gauche, petit dessin en haut a droite */
  diagonale: { piece: { cx: -7, cy: 6, w: 27, h: 34, ancre: "bas" }, attr: { cx: 12.5, cy: -12.5, w: 17, h: 17 } },
  /* cote a cote : meme ligne de sol, petit dessin plus grand */
  cote: { piece: { cx: -10.5, cy: 1, w: 23, h: 36, ancre: "bas" }, attr: { cx: 12.5, cy: 1, w: 19, h: 22 } },
  /* exergue : piece seule au centre, filet, petit dessin dessous (comme une piece de monnaie) */
  exergue: { piece: { cx: 0, cy: -6, w: 34, h: 30, ancre: "bas" }, attr: { cx: 0, cy: 19, w: 22, h: 10 }, filet: true }
};
async function composer(sym, regle) {
  const L = await C.lire(sym);
  if (!L.attr) return { sym, ecart: null };
  const r = REGLES[regle];
  let kp = 1, e, p, a;
  for (let t = 0; t < 12; t++) {
    p = C.poser(L.piece, Object.assign({}, r.piece, { k: kp })); a = C.poser(L.attr, r.attr);
    e = C.ecart((await C.encre(p.svg)).m, (await C.encre(a.svg)).m);
    if (e >= VIDE) break; kp *= .94;
  }
  return { sym: p.svg + a.svg + (r.filet ? '<rect x="-15" y="11.2" width="30" height="1.1" rx=".55" fill="currentColor"/>' : ""), ecart: e };
}
module.exports = { REGLES, VIDE, composer };
