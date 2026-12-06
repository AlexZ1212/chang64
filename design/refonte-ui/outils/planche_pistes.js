#!/usr/bin/env node
/* Planches des pistes de direction artistique (refonte UI, etape 4, 2026-12-06).
   Lit design/refonte-ui/captures/pistes/<piste>/temoins/*.png (banc
   mesure_planche_ui.js --familles=temoins --style=pistes/<piste>.css) et ecrit
   dans design/refonte-ui/pistes/ :
   - pistes-360-<temoin>.png : le site d'aujourd'hui et chaque piste, cote a cote ;
   - pistes-1280.png : les trois ecrans temoins a 1280 px, une ligne par piste.
   node design/refonte-ui/outils/planche_pistes.js */
const path = require("path"), fs = require("fs");
const sharp = require(path.join(__dirname, "..", "..", "..", "src", "node_modules", "sharp"));
const C = path.join(__dirname, "..", "captures", "pistes"), OUT = path.join(__dirname, "..", "pistes");
const PISTES = [["actuel", "Aujourd'hui"], ["a-ardoise-calme", "A. Ardoise calme"], ["b-editoriale", "B. Editoriale"], ["c-relief-doux", "C. Relief doux"]].filter(p => fs.existsSync(path.join(C, p[0])));
const TEMOINS = [["t1-jouer", "Jouer"], ["t2-partie", "Partie en cours"], ["t3-ouverture", "Page d'ouverture (Partie italienne)"]];
const esc = s => s.replace(/&/g, "&amp;").replace(/'/g, "’");
const titre = (t, w, h, taille = 22) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="0" y="${h - 12}" font-family="Arial" font-weight="bold" font-size="${taille}" fill="#EAECEA">${esc(t)}</text></svg>`);
async function morceau(f, w, h) { const b = await sharp(f).resize({ width: w }).toBuffer(), m = await sharp(b).metadata(); return sharp(b).extract({ left: 0, top: 0, width: w, height: Math.min(h, m.height) }).toBuffer(); }
(async () => {
  const W = 360, H = 1300, G = 28, T = 50;
  for (const [t, nom] of TEMOINS) {
    const comp = [{ input: titre(nom + " | 360 px", 4 * (W + G), T, 26), left: G, top: 8 }];
    for (let i = 0; i < PISTES.length; i++) {
      const x = G + i * (W + G);
      comp.push({ input: titre(PISTES[i][1], W, 40, 20), left: x, top: T + 8 });
      comp.push({ input: await morceau(path.join(C, PISTES[i][0], "temoins", `${t}_fr_360.png`), W, H), left: x, top: T + 52 });
    }
    await sharp({ create: { width: G + PISTES.length * (W + G), height: T + 52 + H + G, channels: 3, background: "#0A0E0E" } }).composite(comp).png().toFile(path.join(OUT, `pistes-360-${t}.png`));
  }
  const W2 = 640, H2 = 400, comp = [];
  for (let i = 0; i < PISTES.length; i++) {
    const y = G + i * (H2 + 50 + G);
    comp.push({ input: titre(PISTES[i][1], 3 * (W2 + G), 44, 22), left: G, top: y });
    for (let j = 0; j < TEMOINS.length; j++) comp.push({ input: await morceau(path.join(C, PISTES[i][0], "temoins", `${TEMOINS[j][0]}_fr_1280.png`), W2, H2), left: G + j * (W2 + G), top: y + 50 });
  }
  await sharp({ create: { width: G + 3 * (W2 + G), height: G + PISTES.length * (H2 + 50 + G), channels: 3, background: "#0A0E0E" } }).composite(comp).png().toFile(path.join(OUT, "pistes-1280.png"));
  console.log("Planches ecrites dans " + OUT + " (" + PISTES.length + " colonnes)");
})().catch(e => { console.error(e); process.exit(1); });
