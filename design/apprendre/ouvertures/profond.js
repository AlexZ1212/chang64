/* Releve de Stockfish pour chaque position de textes.js : tous les coups, notes
   a la profondeur 19 apres le coup (20 en tout). Ecrit releve.json, sans refaire
   les positions deja relevees. Usage : node profond.js (long, a basse priorite). */
require("os").setPriority(15);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const D = require("./textes.js"), F = path.join(__dirname, "releve.json"), R = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, "utf8")) : {};
(async () => {
  const sf = await ouvrir("profond" + process.pid), p = x => x.replace(/[+#!?]/g, "");
  for (const ex of D.chapitres.flatMap(c => c.etapes.flatMap(e => e.exos))) {
    if (R[ex.ref] && R[ex.ref].ligne === ex.ligne) continue;
    const g = new Game();
    for (const s of ex.ligne.split(/\s+/)) g.makeMove(g.moves().find(x => p(g.san(x)) === p(s)));
    const r = await sf.coups(Game, g.fen(), 19);
    R[ex.ref] = { id: ex.ref, ligne: ex.ligne, fen: g.fen(), prof: 20, coups: r.map(x => { const m = g.moves().find(y => g.uci(y) === x.uci); return { u: x.uci, san: g.san(m), cp: x.cp, prise: !!m.captured }; }) };
    fs.writeFileSync(F, "{\n" + Object.entries(R).map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v)).join(",\n") + "\n}\n");
  }
  process.exit(0);
})();
