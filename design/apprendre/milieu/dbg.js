const fs = require("fs"), path = require("path");
const s = fs.readFileSync("verifie.js", "utf8"), aides = s.slice(s.indexOf("const coup = "), s.indexOf("const AFF ="));
const { Game } = require("../../../src/engine.js");
const H = new Function("Game", aides + "; return { V, lire, joue, ucis, prend, mate, passe, menaceMat, legal, garde, echec, coupsRoi };")(Game);
module.exports = H;
if (require.main === module) {
  const F1 = "r1b2rk1/1p3p1p/p3p1p1/q2n4/2B5/2P1BP2/P1PQ2PP/2KRR3 w - - 0 1";
  console.log(H.ucis(F1).filter(u => u.startsWith("e3") && H.V(F1, [u], u.slice(2, 4), ["g7"])).map(u => u + ":" + H.prend(F1, [u], u.slice(2, 4)).join("/")));
  const F2 = "r1r3k1/1p2ppbp/4qnp1/3p4/p2PP1P1/4BP2/PP1Q3P/1K1R1B1R w - - 0 1";
  console.log(H.ucis(F2, ["e4e5"]).filter(u => !u.startsWith("f6") && u.slice(2, 4) !== "e5").filter(u => !(H.lire(H.joue(F2, ["e4e5", u]).fen()).f6 !== "n" || H.legal(F2, ["e4e5", u], "e5f6"))));
}
