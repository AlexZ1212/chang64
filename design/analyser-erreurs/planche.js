/* node planche.js <module sharp> : les captures cote a cote, une planche par largeur. */
const sharp = require(process.argv[2]), path = require("path"), D = __dirname;
const V = [["0-aujourdhui", "Aujourd'hui"], ["A1-menu", "A (et C) : le menu"], ["A2-ecran", "A : l'écran Tes erreurs"], ["B-menu", "B : le menu"], ["C2-ecran", "C : l'écran Tes erreurs"]];
(async () => {
  for (const [l, w, col] of [[360, 400, 5], [768, 480, 3], [1280, 760, 2]]) {
    const ims = []; let h = 0;
    for (const [f, t] of V) { const r = await sharp(path.join(D, f + "-" + l + ".png")).resize({ width: w }).png().toBuffer({ resolveWithObject: true }); h = Math.max(h, r.info.height); ims.push([r.data, t]); }
    const rows = Math.ceil(V.length / col), g = 24, e = 44, W = col * (w + g) + g, H = rows * (h + e + g) + g, comp = [];
    ims.forEach(([b, t], i) => { const x = g + (i % col) * (w + g), y = g + Math.floor(i / col) * (h + e + g);
      comp.push({ input: Buffer.from(`<svg width="${w}" height="${e}"><text x="0" y="28" font-family="Arial" font-weight="700" font-size="22" fill="#222">${t}</text></svg>`), left: x, top: y }, { input: b, left: x, top: y + e }); });
    await sharp({ create: { width: W, height: H, channels: 3, background: "#f2f2f2" } }).composite(comp).png().toFile(path.join(D, "planche-" + l + ".png"));
  }
})();
