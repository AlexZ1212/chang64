/* Refonte UI, lot 2 « picto des duels » (2026-12-06) : le dessin.

   Choix d'Alexandre (passe 2, planche 1, reponse A) : deux cavaliers face a
   face, un clair (au trait) et un sombre (plein), nez a nez. Il remplace les
   deux epees croisees de la medaille « Touche ! » (duel_gagne), donc aussi le
   picto des cartes et du menu, qui reprend ce dessin tel quel (pictos_build.js).

   Les cavaliers sont ceux du site (src/pieces_browser.js), avec leurs
   contours, comme toutes les pieces des medailles. Le cavalier clair porte un
   trait dehors, le sombre non : pour qu'ils aient LA MEME taille a l'oeil,
   ce fichier mesure ce qui se voit de chacun (rendu par sharp) et cale
   l'echelle et la position du clair sur le sombre.

     node dessin.js              mesure et affiche le dessin cale
     node dessin.js --ecrire     l'ecrit dans src/badges-medailles.json (duel_gagne)

   Boite de 48 centree sur l'origine, comme toutes les medailles. */
const fs = require("fs"), path = require("path");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const SRC = path.join(RACINE, "src");
const src = fs.readFileSync(path.join(SRC, "pieces_browser.js"), "utf8");
const PIECES = new Function(src.slice(src.indexOf("const PIECES="), src.indexOf("const PIECE_COLORS")) + ";return PIECES;")();
const CONTOUR = 1.4;
const n3 = x => String(Math.round(x * 1000) / 1000);
/* Meme ecriture que les pieces des medailles (design/badges/symboles.js) :
   un trait de la couleur des jours peint sous l'aplat. miroir : la piece
   regarde a droite. creux : piece claire, les deux couleurs s'echangent. */
function cavalier(x, y, s, o) {
  o = o || {};
  const plein = o.creux ? "var(--oeil)" : "currentColor", jour = o.creux ? "currentColor" : "var(--oeil)";
  return '<g fill="' + plein + '" stroke="' + jour + '" stroke-width="' + n3(2 * CONTOUR) + '" stroke-linejoin="round" paint-order="stroke" transform="translate(' + n3(x) + " " + n3(y) + ") scale(" + n3(o.miroir ? -s : s) + " " + n3(s) + ') translate(-24 -24) scale(1.0667)">' +
    PIECES.n.map(f => (f.t === "circle" ? '<circle cx="' + f.cx + '" cy="' + f.cy + '" r="' + f.r + '"' : '<path d="' + f.d + '"') + (f.fixe ? ' style="fill:' + jour + ';stroke:none"' : "") + "/>").join("") + "</g>";
}
/* Ce qui se voit d'un dessin : boite des points d'encre, dans le repere de 48. */
async function boite(markup) {
  const sharp = require("sharp"), K = 40;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" width="' + 48 * K + '" height="' + 48 * K + '"><rect x="-24" y="-24" width="48" height="48" fill="#fff"/>' +
    markup.replace(/currentColor/g, "#000").replace(/var\(--oeil\)/g, "#fff") + "</svg>";
  const { data, info } = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] < 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { g: x0 / K - 24, d: (x1 + 1) / K - 24, h: y0 / K - 24, b: (y1 + 1) / K - 24, L: (x1 + 1 - x0) / K, H: (y1 + 1 - y0) / K };
}
/* Reglages : hauteur visible d'un cavalier et vide entre les deux nez, dans la boite de 48. */
const HAUT = 23.4, VIDE = 2.6;
async function caler() {
  /* Le sombre : son echelle donne la hauteur voulue. */
  const s0 = await boite(cavalier(0, 0, 1));
  const sS = HAUT / s0.H;
  /* Le clair : son trait exterieur compte dans sa hauteur. Deux mesures suffisent (la hauteur est lineaire en echelle). */
  const c1 = await boite(cavalier(0, 0, .5, { creux: true, miroir: true })), c2 = await boite(cavalier(0, 0, .7, { creux: true, miroir: true }));
  const sC = .5 + (HAUT - c1.H) * (.7 - .5) / (c2.H - c1.H);
  /* Position : chaque cavalier est centre en hauteur, nez a VIDE / 2 du milieu. */
  let S = await boite(cavalier(0, 0, sS)), C = await boite(cavalier(0, 0, sC, { creux: true, miroir: true }));
  const xS = VIDE / 2 - S.g, yS = -(S.h + S.b) / 2, xC = -VIDE / 2 - C.d, yC = -(C.h + C.b) / 2;
  /* Le tout est recentre a l'horizontale (les deux cavaliers n'ont pas la meme largeur visible). */
  const tout = await boite(cavalier(xC, yC, sC, { creux: true, miroir: true }) + cavalier(xS, yS, sS));
  const dx = -(tout.g + tout.d) / 2;
  const dessin = cavalier(xC + dx, yC, sC, { creux: true, miroir: true }) + cavalier(xS + dx, yS, sS);
  return { dessin, sS, sC, mesures: { clair: await boite(cavalier(xC + dx, yC, sC, { creux: true, miroir: true })), sombre: await boite(cavalier(xS + dx, yS, sS)), tout: await boite(dessin) } };
}
module.exports = { caler, cavalier, boite };
if (require.main === module) (async () => {
  const r = await caler(), a = x => Math.round(x * 100) / 100;
  for (const k of ["clair", "sombre", "tout"]) { const m = r.mesures[k]; console.log(k.padEnd(7) + "gauche " + a(m.g) + " | droite " + a(m.d) + " | haut " + a(m.h) + " | bas " + a(m.b) + " | largeur " + a(m.L) + " | hauteur " + a(m.H)); }
  console.log("echelles : clair " + n3(r.sC) + ", sombre " + n3(r.sS) + " | " + r.dessin.length + " caracteres");
  if (process.argv.includes("--ecrire")) {
    const f = path.join(SRC, "badges-medailles.json"), brut = fs.readFileSync(f, "utf8"), M = JSON.parse(brut);
    const avant = JSON.stringify(M.duel_gagne[1]), apres = JSON.stringify(r.dessin);
    if (brut.split(avant).length !== 2) throw new Error("duel_gagne introuvable tel quel dans badges-medailles.json");
    fs.writeFileSync(f, brut.replace(avant, apres));
    console.log("ecrit : duel_gagne dans src/badges-medailles.json");
  }
})();
