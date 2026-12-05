/* Liste des positions trouvees, par etiquette, sans doublon. Usage : node tri.js [etiquette] */
const fs = require("fs"), O = require("./outils.js");
const vu = new Set(), T = [];
for (const f of fs.readdirSync("trouve").filter(f => f.endsWith(".json"))) for (const x of JSON.parse(fs.readFileSync("trouve/" + f))) { const k = x.fen.split(" ")[0]; if (vu.has(k)) continue; vu.add(k); x.src = f; T.push(x); }
const E = process.argv[2], par = {};
for (const x of T) for (const t of x.t.split(" ")) (par[t] = par[t] || []).push(x);
for (const t of Object.keys(par).sort()) { if (E && t !== E) continue; console.log("== " + t + " (" + par[t].length + ")");
  for (const x of par[t]) { const b = O.lire(x.fen), n = Object.values(b).filter(p => !/[kKpP]/.test(p)).length; console.log(" " + x.fen.split(" ")[0].padEnd(66) + x.sol + " " + x.cp + " ecart " + x.gap + " bons " + x.bons + " pieces " + n + " " + (x.menace || x.siPasse || "")); } }
console.log(T.length + " positions");
