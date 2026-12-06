/* Refonte UI, lot 3 : les trois pictos faits main qui suivent la grammaire
   des medailles (une piece et un petit dessin) : Contre l'ordinateur, En
   ligne, Pieges d'ouverture. La meme regle que les medailles leur est
   appliquee (design/badges/diagonale.js) ; ce fichier calcule les deux
   placements a recopier dans src/pictos_build.js.

     node pictos_main.js */
const path = require("path");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const D = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const NOMS = ["ordinateur", "enligne", "pieges"];
/* Separe un picto fait main d'aujourd'hui : la piece, puis le petit dessin (son contenu, sans sa place). */
function separer(s) {
  const dedans = s.replace(/^<g transform="scale\([^)]*\)">([\s\S]*)<\/g>$/, "$1"), i = dedans.lastIndexOf('<g transform="translate(');
  return { piece: dedans.slice(0, i), dessin: dedans.slice(dedans.indexOf(">", i) + 1, -4) };
}
async function composer(P) {
  const r = {};
  for (const k of NOMS) {
    const p = separer(P[k]);
    /* La piece repart toujours de sa place d'origine (0, 0, taille 1) : le calcul ne depend pas des reglages du moment. */
    p.piece = p.piece.replace(/transform="translate\([-\d.]+ [-\d.]+\) scale\([-\d.]+\)/, 'transform="translate(0 0) scale(1)');
    const c = await D.composer(p.piece + '<g data-accent="1">' + p.dessin + "</g>");
    const m = /^<g data-cale="1"[^>]*><g data-sujet="1" transform="([^"]*)">[\s\S]*<g data-accent="1" transform="([^"]*)">/.exec(c.s);
    const nu = '<g transform="' + m[1] + '">' + p.piece + '</g><g transform="' + m[2] + '">' + p.dessin + "</g>";
    /* Les deux placements, ramenes aux reglages de pictos_build.js : piece(type, x, y, taille) et accentDessin(dessin, taille, x, y). */
    const T = t => /^translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\) translate\(([-\d.]+) ([-\d.]+)\)$/.exec(t).slice(1).map(Number);
    const o = /^<g [^>]*transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/.exec(p.piece).slice(1).map(Number), s = T(m[1]), a = T(m[2]);
    r[k] = { piece: [s[0] + s[2] * (s[3] + o[0]), s[1] + s[2] * (s[4] + o[1]), s[2] * o[2]], dessin: [a[2], a[0] + a[2] * a[3], a[1] + a[2] * a[4]], sujet: m[1], accent: m[2], vide: c.videNu, picto: '<g transform="scale(1.06)">' + nu + "</g>" };
  }
  return r;
}
module.exports = { composer, separer, NOMS };
if (require.main === module) (async () => {
  const P = require(path.join(RACINE, "src", "pictos_build.js")).PICTOS, r = await composer(P);
  const a = x => Math.round(x * 1000) / 1000;
  for (const k of NOMS) console.log(k.padEnd(11) + "piece(x, y, taille) " + r[k].piece.map(a).join(", ") + " | accentDessin(taille, x, y) " + r[k].dessin.map(a).join(", ") + " | vide " + r[k].vide.toFixed(2));
})();
