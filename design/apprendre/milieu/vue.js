/* Liste des positions composees d'une lecon : node vue.js 29.1 [max] */
const fs = require("fs"), L = process.argv[2], N = +process.argv[3] || 25, vu = new Set(), T = [];
for (const f of fs.readdirSync("trouve").filter(f => f.startsWith("compo-" + L + "-"))) for (const x of JSON.parse(fs.readFileSync("trouve/" + f))) { const k = x.fen.split(" ")[0]; if (!vu.has(k)) { vu.add(k); T.push(x); } }
T.sort((a, b) => a.bons - b.bons || b.gap - a.gap);
console.log(L, T.length, "positions");
for (const x of T.slice(0, N)) console.log(" " + x.fen.split(" ")[0].padEnd(48) + x.sol + " cp " + x.cp + " ecart " + x.gap + " bons " + x.bons + " " + x.deux + " " + x.note);
