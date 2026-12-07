/* Refonte UI, lot 8 « pictos » (2026-12-07), suite : des candidats pour le
   dessin des duels hors du menu (carte « Duel d'exercices », fenetres de duel,
   medaille « Touche ! »). Retour d'Alexandre : « le picto duels avec les deux
   cavaliers ne va pas du tout ! Pourquoi pas un eclair ? ».

     cd src && node -r <pont> ../design/refonte-ui/lots/8-pictos/duel_eclair.js [feuille.png]
     ... duel_eclair.js --ecrire   ecrit le choix d'Alexandre (planche 37, « A, deux pions
                                   et un eclair ») dans src/badges-medailles.json (duel_gagne)

   Un eclair seul est deja le dessin d'une medaille : « Eclair », la victoire
   en blitz (jeu_blitz). Regle du site : pas de dessin de medaille en double.
   Les candidats gardent donc deux pieces du site, avec un eclair entre elles.
   Choix d'Alexandre : A, deux pions et un eclair (aucune autre medaille n'a
   ce dessin : « Fair-play » a deux pions qui se tapent dans la main).
   L'eclair est celui du menu et de la medaille du blitz (Phosphor
   « lightning », graisse pleine). Les pieces sont ecrites comme dans toutes
   les medailles (dessin.js du lot 2). Chaque dessin est mesure sur son image
   puis centre. Ecrit duel-eclair.json ; rien n'est ecrit dans le site. */
const fs = require("fs"), path = require("path");
const sharp = require("sharp");
const G = require("../../passe2/outils/glyphes_duel.js");
/* La piece du site, ecrite comme dans toutes les medailles ; ses nombres sont arrondis au millieme. */
const piece = (...a) => G.piece(...a).replace(/transform="translate\(([-0-9.e]+) ([-0-9.e]+)\) scale\(([-0-9.e]+) ([-0-9.e]+)\)/,(x, tx, ty, sx, sy) => 'transform="translate(' + n3(+tx) + " " + n3(+ty) + ") scale(" + n3(+sx) + " " + n3(+sy) + ")");
const { boite } = require("../2-picto-duels/dessin.js");
const M = require(path.join(__dirname, "..", "..", "..", "..", "src", "badges-medailles.json"));
/* Le trace de l'eclair, lu dans la medaille du blitz (boite de 256). */
const ECLAIR = / d="([^"]+)"/.exec(M.jeu_blitz[1])[1];
const n3 = x => Math.round(x * 1000) / 1000;
/* L'eclair, haut de h, centre en x ; un jour autour (1,4) le detache des pieces. */
const eclair = (x, y, h) => { const s = n3(h / 240); return `<g fill="currentColor" stroke="var(--oeil)" stroke-width="${n3(2.8 / s)}" stroke-linejoin="round" paint-order="stroke" transform="translate(${n3(x)} ${n3(y)}) scale(${s}) translate(-128 -128)"><path d="${ECLAIR}"/></g>`; };

/* Deux pieces et un eclair : les pieces a la meme hauteur, le meme pied, l'eclair entre elles, le tout centre et large de 45 au plus. */
async function trio(type, ePiece, hEclair, vide, miroir) {
  const g0 = piece(type, 0, 0, ePiece, miroir ? { miroir: true } : {}), d0 = piece(type, 0, 0, ePiece), e0 = eclair(0, 0, hEclair);
  const G = await boite(g0), D = await boite(d0), E = await boite(e0);
  const total = G.L + vide + E.L + vide + D.L;
  const gx = -total / 2 - G.g, ex = -total / 2 + G.L + vide - E.g, dx = -total / 2 + G.L + vide + E.L + vide - D.g;
  /* Les pieces ont le meme pied que l'eclair a le sien au milieu : tout est centre en hauteur. */
  const py = -(G.h + G.b) / 2, ey = -(E.h + E.b) / 2;
  const dessin = piece(type, gx, py, ePiece, miroir ? { miroir: true } : {}) + piece(type, dx, py, ePiece) + eclair(ex, ey, hEclair);
  const T = await boite(dessin);
  return { dessin, large: n3(T.L), haut: n3(T.H), centre: [n3((T.g + T.d) / 2), n3((T.h + T.b) / 2)], piece: [n3(G.L), n3(G.H)], eclair: [n3(E.L), n3(E.H)] };
}

(async () => {
  const out = {};
  /* A : deux pions et un eclair. */
  out.pionsEclair = await trio("p", .62, 27, -.8, false);
  /* B : deux cavaliers face a face et un eclair. */
  out.cavaliersEclair = await trio("n", .48, 25, -1.8, true);
  /* C : l'eclair seul (le dessin de la medaille du blitz, tel quel). */
  { const dessin = `<g fill="currentColor" transform="translate(-24 -24) scale(.1875)"><path d="${ECLAIR}"/></g>`, T = await boite(dessin);
    out.eclairSeul = { dessin, large: n3(T.L), haut: n3(T.H), centre: [n3((T.g + T.d) / 2), n3((T.h + T.b) / 2)] }; }
  for (const [k, o] of Object.entries(out)) console.log(k + " : " + o.large + " x " + o.haut + ", centre " + o.centre.join(" ; ") + (o.piece ? ", piece " + o.piece.join(" x ") + ", eclair " + o.eclair.join(" x ") : "") + ", " + o.dessin.length + " caracteres");
  fs.writeFileSync(path.join(__dirname, "duel-eclair.json"), JSON.stringify(out, null, 1) + "\n");
  if (process.argv.includes("--ecrire")) {
    const f = path.join(__dirname, "..", "..", "..", "..", "src", "badges-medailles.json"), brut = fs.readFileSync(f, "utf8");
    const avant = JSON.stringify(M.duel_gagne[1]), apres = JSON.stringify(out.pionsEclair.dessin);
    if (brut.split(avant).length !== 2) throw new Error("duel_gagne introuvable tel quel dans badges-medailles.json");
    fs.writeFileSync(f, brut.replace(avant, () => apres));
    console.log("ecrit : duel_gagne dans src/badges-medailles.json");
  } else if (process.argv[2]) {
    let s = "", x = 20;
    for (const o of [{ dessin: M.duel_gagne[1] }, ...Object.values(out)]) {
      s += `<svg x="${x}" y="20" width="192" height="192" viewBox="-24 -24 48 48">${o.dessin}</svg><svg x="${x + 60}" y="230" width="40" height="40" viewBox="-24 -24 48 48">${o.dessin}</svg>`; x += 212; }
    await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="290"><rect width="100%" height="100%" fill="#171E1F"/>${s}</svg>`.replace(/currentColor/g, "#DDAE95").replace(/var\(--oeil\)/g, "#171E1F"))).png().toFile(process.argv[2]);
  }
})().catch(e => { console.error(e); process.exit(1); });
