/* Releve de Stockfish (milieu de partie, 05/12) pour chaque position de textes.js. Le PC est
   charge (cinq sessions) : tous les coups a la profondeur 12, puis les 6 meilleurs refaits a la
   profondeur 20 (19 apres le coup) et la liste triee de nouveau. Ecrit releve.json, sans refaire
   les positions deja relevees. Usage : node profond.js [nb de processus] [rang] */
require("os").setPriority(15);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const D = require("./textes.js"), F = path.join(__dirname, "releve.json"), NB = +process.argv[2] || 1, RG = +process.argv[3] || 0;
const lire = () => fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, "utf8")) : {};
(async () => {
  const sf = await ouvrir("profond" + process.pid), L = D.chapitres.flatMap(c => c.etapes.flatMap(e => e.exos)).filter((_, i) => i % NB === RG);
  for (const ex of L) {
    const cle = ex.fen + (ex.avant || ""); if ((lire()[ex.ref] || {}).cle === cle) continue;
    const g = new Game(ex.fen); if (ex.avant) g.makeMove(g.moves().find(m => g.uci(m) === ex.avant));
    const fen = g.fen(), r = await sf.coups(Game, fen, 11), p20 = [];
    for (const x of r.slice(0, 6)) {
      if (x.mate === 1 && x.cp === 20000) continue;
      const e = await sf.evaluer(fen, 19, [x.uci]); if (e.cp === null) continue;
      x.cp = -e.cp; x.mate = e.mate === null ? null : -e.mate; p20.push(x.uci);
    }
    r.sort((a, b) => b.cp - a.cp);
    const R = lire(); R[ex.ref] = { id: ex.ref, cle, fen, prof: 20, p20, coups: r.map(x => { const m = g.moves().find(y => g.uci(y) === x.uci); return { u: x.uci, san: g.san(m), cp: x.cp, mate: x.mate, prise: !!m.captured, p: p20.includes(x.uci) ? 20 : 12 }; }) };
    fs.writeFileSync(F, "{\n" + Object.keys(R).sort().map(k => JSON.stringify(k) + ": " + JSON.stringify(R[k])).join(",\n") + "\n}\n");
    process.stdout.write(ex.ref + " " + r.slice(0, 4).map(x => x.uci + ":" + x.cp).join(" ") + "\n");
  }
  process.exit(0);
})();
