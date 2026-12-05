/* Ce que les Noirs joueraient s'ils avaient le trait (la menace), et la suite apres le bon coup. node menace.js <fichier> [prof] */
require("os").setPriority(15);
const fs = require("fs"), path = require("path"), O = require("./outils.js");
const { ouvrir } = require(path.join(O.SRC, "tests", "outils", "stockfish_node.js"));
const [fich, prof = 12] = process.argv.slice(2);
const L = fs.readFileSync(fich, "utf8").replace(/\r/g, "").split("\n").filter(l => l.trim() && !l.startsWith("#")).map(l => l.trim().split(/\s+/));
(async () => {
  const sf = await ouvrir("menace" + process.pid);
  for (const [ref, idee, f] of L) {
    const fen = f + " w - - 0 1", N = O.passe(fen); let m = "-";
    if (!new O.Game(N).inCheck(new O.Game(N).turn)) { const l = await sf.coups(O.Game, N, +prof); m = l.slice(0, 3).map(x => x.uci + ":" + (x.mate ? "#" + x.mate : -x.cp)).join(" "); }
    const G = O.joue(fen, [idee]).fen(), r = await sf.coups(O.Game, G, +prof);
    const r2 = r.slice(0, 4).map(x => x.uci + ":" + (x.mate ? "#" + x.mate : -x.cp)).join(" ");
    console.log(ref, "| menace noire :", m, "| reponses a", idee, ":", r2);
  }
  process.exit(0);
})();
