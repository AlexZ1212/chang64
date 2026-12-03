/* Essai rapide : node essai.js fichier.txt [profondeur] ; une position par ligne : nom | fen | [coups avant]. */
require("os").setPriority(10);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
(async () => { const sf = await ouvrir("essai" + process.pid);
  for (const l of fs.readFileSync(process.argv[2], "utf8").split("\n")) { if (!l.trim() || l[0] === "#") continue; const [n, f, av] = l.split("|").map(x => x.trim());
    try { const a = (av || "").split(" ").filter(Boolean); const r = await sf.coups(Game, f.includes(" ") ? f : f + " w - - 0 1", +process.argv[3] || 14, a);
      const g = new Game(f.includes(" ") ? f : f + " w - - 0 1"); for (const u of a) g.makeMove(g.moves().find(m => g.uci(m) === u));
      console.log(n.padEnd(8) + (g.inCheck(g.turn) ? "ECHEC " : "") + r.slice(0, 7).map(x => { const m = g.moves().find(y => g.uci(y) === x.uci); return g.san(m) + ":" + (x.mate ? "#" + x.mate : x.cp); }).join("  ")); } catch (e) { console.log(n, "ERREUR", e.message); } }
  process.exit(0); })();
