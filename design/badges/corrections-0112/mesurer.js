/* Rayon atteint par chaque symbole tel que le masque le voit (blanc sur noir : les contours
   des pieces, noirs, ne comptent pas), en unites de la medaille (viewBox -60..60 :
   anneau interieur 43, bord de la face 47). Le symbole est grave a scale(1.45).
   Usage : node design/badges/corrections-0112/mesurer.js [ids...] */
const fs = require("fs"), path = require("path");
const sharp = require(path.join(__dirname, "..", "..", "..", "src", "node_modules", "sharp"));
const S = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "symboles.json"), "utf8"));
const PX = 8, T = 120 * PX;
async function rayon(s) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="-60 -60 120 120"><rect x="-60" y="-60" width="120" height="120" fill="#000"/><g transform="scale(1.45)" style="color:#fff">${s.replace(/var\(--oeil\)/g, "#000")}</g></svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let r = 0;
  for (let i = 0; i < T * T; i++) if (data[i * 4] > 100) { const x = (i % T + .5) / PX - 60, y = ((i / T | 0) + .5) / PX - 60, d = Math.hypot(x, y); if (d > r) r = d; }
  return r;
}
module.exports = { rayon };
if (require.main === module) (async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S);
  const l = [];
  for (const id of ids) l.push([id, await rayon(S[id].s)]);
  l.sort((a, b) => b[1] - a[1]);
  for (const [id, r] of l) if (process.argv.slice(2).length || r > 42.5) console.log(id.padEnd(22), r.toFixed(1));
})();
