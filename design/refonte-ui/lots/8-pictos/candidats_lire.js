/* Refonte UI, lot 8 « pictos » : range dans candidats.json les traces des
   dessins Phosphor « regular » (paquet @phosphor-icons/core 2.1.1, licence MIT)
   lus dans un dossier de fichiers .svg.
     node design/refonte-ui/lots/8-pictos/candidats_lire.js <dossier> */
const fs = require("fs"), path = require("path");
const D = process.argv[2], out = {};
for (const f of fs.readdirSync(D).filter(f => f.endsWith(".svg")).sort()) {
  const s = fs.readFileSync(path.join(D, f), "utf8"), d = [...s.matchAll(/ d="([^"]+)"/g)].map(m => m[1]);
  if (d.length !== 1 || !/viewBox="0 0 256 256"/.test(s)) { console.error(f + " : " + d.length + " traces"); process.exit(1); }
  out[f.replace(".svg", "")] = d[0];
}
fs.writeFileSync(path.join(__dirname, "candidats.json"), JSON.stringify(out, null, 1) + "\n");
console.log(Object.keys(out).length + " dessins");
