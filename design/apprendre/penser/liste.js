/* Liste les positions trouvees par etiquette : node liste.js <etiquette> [pieces max] */
const fs = require("fs"), T = [];
for (const f of fs.readdirSync(__dirname + "/trouve")) try { T.push(...require("./trouve/" + f)); } catch (e) {}
const et = process.argv[2], max = +process.argv[3] || 32, vus = new Set();
const L = T.filter(x => x.t.includes(et) && x.n <= max && !vus.has(x.fen) && vus.add(x.fen)).sort((a, b) => a.n - b.n);
console.log(T.length + " positions, " + L.length + " avec " + et);
for (const x of L) console.log([x.t, x.n, "m" + x.md, x.fen.split(" ").slice(0, 2).join(" "), "av " + x.avant, "| " + x.top, x.a3 ? "| a3 " + x.a3 : "", x.tente ? "| tente " + x.tente : "", x.chute ? "| chute " + x.chute : "", "rep" + x.rep].join(" "));
