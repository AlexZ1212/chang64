/* Affiche les positions d'une etiquette en petits echiquiers. Usage : node voir.js R1 [R4 ...] */
const fs = require("fs"), O = require("./outils.js");
const vu = new Set(), T = [];
for (const f of fs.readdirSync("trouve").filter(f => f.endsWith(".json"))) for (const x of JSON.parse(fs.readFileSync("trouve/" + f))) { const k = x.fen.split(" ")[0]; if (vu.has(k)) continue; vu.add(k); T.push(x); }
const L = T.filter(x => process.argv.slice(2).some(t => x.t.split(" ").includes(t)) && Object.values(O.lire(x.fen)).filter(p => !/[kKpP]/.test(p)).length >= 3);
for (let i = 0; i < L.length; i += 4) {
  const G = L.slice(i, i + 4), lignes = Array.from({ length: 9 }, () => "");
  for (const x of G) { const b = O.lire(x.fen); for (let r = 8; r >= 1; r--) { let s = ""; for (const c of "abcdefgh") s += b[c + r] || (((c.charCodeAt(0) + r) % 2) ? "." : ":"); lignes[8 - r] += s + "   "; } const g = new O.Game(x.fen), san = g.san(O.coup(g, x.sol)); lignes[8] += (x.t + " " + san + " " + x.cp + "/" + x.gap).padEnd(11).slice(0, 11); }
  console.log(lignes.join("\n") + "\n");
}
