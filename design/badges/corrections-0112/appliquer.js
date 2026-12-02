/* Corrections du 01/12 (remarques d'Alexandre) appliquees a symboles.json,
   sans relancer symboles.js (il demande Phosphor et fontkit) : les memes
   compositions sont ecrites dans symboles.js, pour une prochaine generation.
   - Elephant du logo trop petit : rating_1000 (trois pieces en haut, grand
     elephant dessous), saison_songkran (elephant en grand, goutte dans le creux
     du dos, en haut a gauche) ; rating_1200 et fete_0812 grandissent jusqu'a
     l'anneau (ajuster.js). Le trace est celui de src/ds/signe.svg, oeil compris,
     seulement mis a l'echelle ; le groupe porte data-elephant="1" : bxMedaille
     ne dessine pas le reflet clair sur ces medailles (liseré tete-corps).
   - Le data-cale est retire : ajuster.js le recalcule (et plafonne le rayon).
   Usage : node design/badges/corrections-0112/appliquer.js
           puis node design/badges/ajuster.js et verif-contacts.js */
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "symboles.json");
const S = JSON.parse(fs.readFileSync(F, "utf8"));
const LOGO = fs.readFileSync(path.join(__dirname, "..", "..", "..", "src/ds/signe.svg"), "utf8").match(/ d="([^"]+)"/)[1];
const sansCale = s => s.replace(/^<g data-cale="1"[^>]*>([\s\S]*)<\/g>$/, "$1");
/* Les memes fonctions que symboles.js. */
const E = (tr = "") => `<g data-elephant="1" fill="currentColor" transform="${tr} translate(-24 -22) scale(.75)"><path fill-rule="evenodd" d="${LOGO}"/></g>`;
/* Une piece de rating_1000, telle quelle, a une autre place. */
const piece = (s, i, tr) => {
  const l = [...s.matchAll(/<g fill="currentColor" stroke="var\(--oeil\)"[^>]*transform="[^"]*? translate\(-24 -24\) scale\(1\.0667\)">[\s\S]*?<\/g>/g)].map(m => m[0]);
  return l[i].replace(/transform="[^"]*? translate\(-24 -24\)/, `transform="${tr} translate(-24 -24)`);
};
const goutte = s => s.match(/<g fill="currentColor" transform="translate\(14\.5 -14\.5\) scale\(\.5\) translate\(-24 -24\) scale\(\.1875\)">([\s\S]*?)<\/g>/)[1];

const r1000 = sansCale(S.rating_1000.s);
if (!r1000.includes("data-elephant")) {
  /* pk : taille des pieces ; px, py : pion et tour (symetriques) ; ek, ey : elephant ; pyc : cavalier, au milieu. */
  const [pk, px, py, ek, ey, pyc = py] = (process.env.R1000 || "0.38,19,-7,0.72,10,-17").split(",").map(Number);
  S.rating_1000.s = piece(r1000, 0, `translate(${-px} ${py}) scale(${pk})`) + piece(r1000, 1, `translate(0 ${pyc}) scale(${pk})`) + piece(r1000, 2, `translate(${px} ${py}) scale(${pk})`) +
    E(`translate(0 ${ey}) scale(${ek})`);
}
const song = sansCale(S.saison_songkran.s);
if (!song.includes("data-elephant")) {
  const [ex, eyy, dx, dy, dk] = (process.env.SONG || "5,6,-15,-13,0.56").split(",").map(Number);
  S.saison_songkran.s = E(`translate(${ex} ${eyy})`) + `<g fill="currentColor" transform="translate(${dx} ${dy}) scale(${dk}) translate(-24 -24) scale(.1875)">${goutte(song)}</g>`;
}
for (const id of ["rating_1200", "fete_0812"]) S[id].s = sansCale(S[id].s).replace('<g fill="currentColor" transform=" translate(-24 -22) scale(.75)">', '<g data-elephant="1" fill="currentColor" transform=" translate(-24 -22) scale(.75)">');
for (const id of ["rating_1000", "rating_1200", "fete_0812", "saison_songkran"]) if (!S[id].s.includes('data-elephant="1"')) throw new Error(id + " : elephant non marque");
fs.writeFileSync(F, JSON.stringify(S));
console.log("4 medailles a elephant recomposees");
