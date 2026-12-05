const { juge, lire } = require("./fous.js"), { essai, fenDe, legal } = require("./rares.js");
const N = +process.argv[2] || 3000, out = [];
for (let i = 0; i < N; i++) {
  const p = essai([["k", 1, 6, 2, 6], ["K", 0, 7, 0, 7], ["B", 0, 7, 0, 7], ["B", 0, 7, 0, 7]]); if (!p) continue;
  const b = Object.keys(p).filter(c => p[c] === "B"); if (((b[0].charCodeAt(0) + +b[0][1]) & 1) === ((b[1].charCodeAt(0) + +b[1][1]) & 1)) continue;
  const fen = fenDe(p), g = legal(fen); if (!g) continue;
  const J = juge(fen).filter(x => !x.pat && !x.perdu); if (J.length < 2) continue;
  const [a, c] = J; if (c.cage - a.cage < 3 || a.mat) continue;
  const apres = lire(require("./rares.js").Game ? new (require("./rares.js").Game)(fen).fen() : fen);
  const de = a.u.slice(0, 2), vers = a.u.slice(2, 4); if (p[de] !== "B") continue;
  const autre = b.find(x => x !== de); const adj = Math.max(Math.abs(autre.charCodeAt(0) - vers.charCodeAt(0)), Math.abs(+autre[1] - +vers[1])) === 1;
  if (!adj) continue;
  const avant = require("./fous.js").cage(fen).size;
  out.push([fen, a.u, a.cage, c.u, c.cage, avant]);
}
out.sort((x, y) => (y[4] - y[2]) - (x[4] - x[2])).slice(0, 15).forEach(x => console.log(x.join(" ")));
