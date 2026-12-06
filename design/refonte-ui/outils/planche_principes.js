#!/usr/bin/env node
/* Planche des principes : chaque avant/apres cote a cote, a 360 px, avec sa
   phrase. Lit design/refonte-ui/captures/principes/principes/*.png (banc
   mesure_planche_ui.js, scenes de principes/scenes.js) et ecrit
   design/refonte-ui/principes/principes.png. Rien du site n'est touche.
   node design/refonte-ui/outils/planche_principes.js */
const path = require("path"), fs = require("fs");
const sharp = require(path.join(__dirname, "..", "..", "..", "src", "node_modules", "sharp"));
const D = path.join(__dirname, "..", "captures", "principes", "principes"), OUT = path.join(__dirname, "..", "principes", "principes.png");
const P = [
  ["p1", "P1. Un message n'est pas une boite", "Le texte d'etat garde son filet de couleur, sans fond ni cadre."],
  ["p2", "P2. Dans un panneau, un seul niveau de boite", "Ce qui ne se touche pas n'a pas de cadre ; un filet suffit."],
  ["p3", "P3. Sept tailles de texte, trois polices a role fixe", "11 | 12,5 | 14 | 16 | 20 | 26 | 34 px, au lieu de 38 tailles."],
  ["p4", "P4. Le cuivre pour l'action principale et l'etat qui compte", "Onglet actif clair, nom de l'ouverture en gris vert."],
  ["p5", "P5. Un picto, un sens, un trait", "Trois pictos pleins passent au trait ; Mes classes et Statistiques ont chacun le leur."]
];
const W = 360, H = 740, G = 24, TETE = 92;
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "’");
(async () => {
  const comp = [], larg = P.length * (2 * W + G) + (P.length - 1) * 40 + 2 * G;
  for (let i = 0; i < P.length; i++) {
    const [k, titre, sous] = P[i], x0 = G + i * (2 * W + G + 40);
    comp.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${2 * W + G}" height="${TETE}"><text x="0" y="30" font-family="Arial" font-weight="bold" font-size="22" fill="#EAECEA">${esc(titre)}</text><text x="0" y="56" font-family="Arial" font-size="15" fill="#96A5A5">${esc(sous)}</text><text x="0" y="84" font-family="Arial" font-size="14" fill="#DDAE95">avant</text><text x="${W + G}" y="84" font-family="Arial" font-size="14" fill="#DDAE95">apres</text></svg>`), left: x0, top: G });
    for (const [j, c] of [["avant", 0], ["apres", 1]]) {
      const f = path.join(D, `${k}-${j}_fr_360.png`);
      const img = await sharp(f).resize({ width: W }).toBuffer(), m = await sharp(img).metadata();
      const cut = await sharp(img).extract({ left: 0, top: 0, width: W, height: Math.min(H, m.height) }).toBuffer();
      comp.push({ input: cut, left: x0 + c * (W + G), top: G + TETE });
    }
  }
  await sharp({ create: { width: larg, height: G * 2 + TETE + H, channels: 3, background: "#0A0E0E" } }).composite(comp).png().toFile(OUT);
  console.log(OUT);
})().catch(e => { console.error(e); process.exit(1); });
