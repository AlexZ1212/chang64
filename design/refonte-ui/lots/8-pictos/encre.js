/* Refonte UI, lot 8 « pictos » (2026-12-07) : plein ou au trait ?

     cd src && node -r <pont> ../design/refonte-ui/lots/8-pictos/encre.js [--json=encre.json]

   Lit inventaire.json (inventaire.js) et dessine chaque trace dans sa boite de
   256, en noir sur blanc. Deux mesures :
     encre : la part de la boite couverte par le dessin ;
     coeur : la part du dessin qui reste quand on lui retire 9 points sur tout
             son bord (un trait Phosphor « regular » fait 16 de large : il
             disparait ; un aplat garde son coeur).
   Un dessin est « plein » quand son coeur garde plus de 12 % de son encre. */
const fs = require("fs"), path = require("path"), sharp = require("sharp");
const ICI = __dirname, SORTIE = (process.argv.find(a => a.startsWith("--json=")) || "").slice(7);
const N = 256, R = 9;
async function mesure(d, boite) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="${boite || "0 0 256 256"}"><rect x="-999" y="-999" width="9999" height="9999" fill="#fff"/><path d="${d}" fill="#000" fill-rule="nonzero"/></svg>`;
  const { data } = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer({ resolveWithObject: true });
  const noir = new Uint8Array(N * N); let encre = 0;
  for (let i = 0; i < N * N; i++) if (data[i] < 128) { noir[i] = 1; encre++; }
  /* Erosion par un carre de cote 2R+1, en deux passes. */
  const h = new Uint8Array(N * N), v = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let ok = 1; for (let k = -R; k <= R && ok; k++) { const xx = x + k; if (xx < 0 || xx >= N || !noir[y * N + xx]) ok = 0; } h[y * N + x] = ok; }
  let coeur = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let ok = 1; for (let k = -R; k <= R && ok; k++) { const yy = y + k; if (yy < 0 || yy >= N || !h[yy * N + x]) ok = 0; } v[y * N + x] = ok; coeur += ok; }
  return { encre: Math.round(encre / (N * N) * 1000) / 10, coeur: encre ? Math.round(coeur / encre * 1000) / 10 : 0 };
}
module.exports = { mesure };
if (require.main === module) (async () => {
  const inv = JSON.parse(fs.readFileSync(path.join(ICI, "inventaire.json"), "utf8"));
  const lignes = [];
  for (const x of inv) { const boite = (x.e.find(e => e.boite) || {}).boite; if (boite && boite !== "0 0 256 256") continue;
    const m = await mesure(x.d); lignes.push({ ...m, plein: m.coeur > 12, emplois: x.e.map(e => e.f + ":" + e.ligne + " " + (e.libelle || e.cle || e.ident || "?")), d: x.d }); }
  lignes.sort((a, b) => b.coeur - a.coeur);
  for (const l of lignes) console.log((l.plein ? "PLEIN " : "trait ") + String(l.encre).padStart(5) + " % d'encre, coeur " + String(l.coeur).padStart(5) + " % | " + l.emplois.join(" ; "));
  console.log("\n" + lignes.length + " dessins dans une boite de 256, " + lignes.filter(l => l.plein).length + " pleins");
  if (SORTIE) fs.writeFileSync(SORTIE, JSON.stringify(lignes, null, 1) + "\n");
})();
