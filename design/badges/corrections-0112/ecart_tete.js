/* Ecart entre la tete et le corps de l'elephant du logo (src/ds/signe.svg),
   en unites du logo (repere 0..64) : deux morceaux separes dans le dessin. */
const fs = require("fs"), path = require("path");
const sharp = require(path.join(__dirname, "..", "..", "..", "src", "node_modules", "sharp"));
const D = fs.readFileSync(path.join(__dirname, "..", "..", "..", "src/ds/signe.svg"), "utf8").match(/ d="([^"]+)"/)[1];
const PX = 20, T = 64 * PX;
module.exports = (async () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 64 64"><path fill-rule="evenodd" d="${D}"/></svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const plein = i => data[i * 4 + 3] > 127, comp = new Int32Array(T * T).fill(-1);
  let n = 0;
  for (let i = 0; i < T * T; i++) if (plein(i) && comp[i] < 0) {
    const pile = [i]; comp[i] = n;
    while (pile.length) { const j = pile.pop(), x = j % T, y = j / T | 0;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const X = x + dx, Y = y + dy, k = Y * T + X; if (X >= 0 && Y >= 0 && X < T && Y < T && plein(k) && comp[k] < 0) { comp[k] = n; pile.push(k); } } }
    n++;
  }
  const pts = [[], []];
  for (let i = 0; i < T * T; i++) if (comp[i] >= 0 && comp[i] < 2) { const x = i % T, y = i / T | 0;
    /* bord seulement */ if ([[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => !plein((y + dy) * T + x + dx))) pts[comp[i]].push([x, y]); }
  let min = Infinity;
  for (const [x, y] of pts[0]) for (const [u, v] of pts[1]) { const d = (x - u) ** 2 + (y - v) ** 2; if (d < min) min = d; }
  const e = Math.sqrt(min) / PX;
  if (require.main === module) console.log(n + " morceaux ; ecart tete-corps : " + e.toFixed(2) + " unites du logo (sur 64)");
  return e;
})();
