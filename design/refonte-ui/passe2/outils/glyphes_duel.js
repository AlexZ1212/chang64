/* Refonte UI, passe 2 (2026-12-06) : candidats pour le picto du duel
   (« Duels entre membres » du menu, carte « Duel d'exercices », medailles).
   Remarque d'Alexandre : les epees croisees ne se comprennent pas, meme en
   trait. Regle gardee : un meme symbole a la meme forme partout, les pieces
   sont celles du site (pieces_browser.js), avec leurs contours.
   Boite de 48 centree sur l'origine, comme PICTOS (pictos_build.js).
   Maquettes seulement : rien n'est ecrit dans le site. */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..", "..", "..", "src");
const src = fs.readFileSync(path.join(SRC, "pieces_browser.js"), "utf8");
const PIECES = new Function(src.slice(src.indexOf("const PIECES="), src.indexOf("const PIECE_COLORS")) + ";return PIECES;")();
const CONTOUR = 1.4;
const trait = c => ' stroke="' + c + '" stroke-width="' + (2 * CONTOUR) + '" stroke-linejoin="round" paint-order="stroke"';
/* miroir : la piece regarde de l'autre cote. creux : piece claire (au trait). */
const piece = (t, x, y, s, o) => {
  o = o || {};
  const plein = o.creux ? "var(--oeil)" : "currentColor", jour = o.creux ? "currentColor" : "var(--oeil)";
  return '<g fill="' + plein + '"' + trait(jour) + ' transform="translate(' + x + " " + y + ") scale(" + (o.miroir ? -s : s) + " " + s + ') translate(-24 -24) scale(1.0667)">' +
    PIECES[t].map(f => (f.t === "circle" ? '<circle cx="' + f.cx + '" cy="' + f.cy + '" r="' + f.r + '"' : '<path d="' + f.d + '"') + (f.fixe ? ' style="fill:' + jour + ';stroke:none"' : "") + "/>").join("") + "</g>";
};
const eclair = (x, y, s) => '<path fill="currentColor" transform="translate(' + x + " " + y + ") scale(" + s + ')" d="M2.6,-12 L-5.2,1.6 L-0.6,1.6 L-2.6,12 L5.2,-1.8 L0.6,-1.8 Z"/>';
const G = {
  cavaliers: { nom: "Deux cavaliers face a face", svg: piece("n", -12.2, 1.5, .66, { miroir: true }) + piece("n", 12.2, 1.5, .66) },
  cavaliers2: { nom: "Cavalier clair contre cavalier sombre", svg: piece("n", -12.2, 2.1, .62, { miroir: true, creux: true }) + piece("n", 12.2, 1.5, .66) },
  pions: { nom: "Pion clair contre pion sombre", svg: piece("p", -10.8, 2.3, .85, { creux: true }) + piece("p", 10.8, 1.5, .92) },
  eclair: { nom: "Deux pions et un eclair", svg: piece("p", -13.5, 3, .74) + eclair(0, 0, 1.35) + piece("p", 13.5, 3, .74) },
  vs: { nom: "VS", svg: '<text x="0" y="8.6" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="800" font-size="25" letter-spacing="-.6" fill="currentColor">VS</text>' }
};
module.exports = { G, piece, eclair, PIECES };
