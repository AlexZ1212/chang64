/* Refait a la profondeur 20 quelques coups du releve (ceux ou les profondeurs 12 et 14 ne sont pas d'accord).
   Usage : node recoup.js 28.1.3:f4c7 28.3.1:e2g3 ... */
require("os").setPriority(15);
const path = require("path"), fs = require("fs"), O = require("./outils.js"), F = path.join(__dirname, "releve.json");
const { ouvrir } = require(path.join(O.SRC, "tests", "outils", "stockfish_node.js"));
(async () => {
  const sf = await ouvrir("recoup" + process.pid);
  for (const a of process.argv.slice(2)) {
    const [ref, u] = a.split(":"), R = JSON.parse(fs.readFileSync(F, "utf8")), r = R[ref], x = r.coups.find(c => c.u === u);
    const e = await sf.evaluer(r.fen, 19, [u]); x.cp = -e.cp; x.mate = e.mate === null ? null : -e.mate; x.p = 20; r.p20.push(u);
    r.coups.sort((a, b) => b.cp - a.cp);
    fs.writeFileSync(F, "{\n" + Object.keys(R).sort().map(k => JSON.stringify(k) + ": " + JSON.stringify(R[k])).join(",\n") + "\n}\n");
    console.log(ref, u, x.cp, "| meilleur", r.coups[0].u, r.coups[0].cp);
  }
  process.exit(0);
})();
