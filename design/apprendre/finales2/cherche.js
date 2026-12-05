/* Crible des positions candidates (2026-12-05) : chaque coup blanc, note par
   Stockfish (lite, un fil). Usage, depuis ce dossier :
     node cherche.js <fichier de candidates> <profondeur> [filtre]
   Le fichier : une ligne « ref fen » par position. */
const path = require("path"), fs = require("fs");
require("os").setPriority(15);
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const [fich, prof, filtre] = process.argv.slice(2);
const L = fs.readFileSync(fich, "utf8").replace(/\r/g, "").split("\n").filter(l => l.trim() && !l.startsWith("#")).map(l => { const i = l.indexOf(" "); return [l.slice(0, i), l.slice(i + 1).trim()]; }).filter(([r]) => !filtre || r.startsWith(filtre));
const fmt = m => m.mate !== null ? "#" + m.mate : (m.cp / 100).toFixed(2);
(async () => {
  const sf = await ouvrir("crible-" + process.pid);
  for (const [ref, fen] of L) {
    let g; try { g = new Game(fen); } catch (e) { console.log(ref + " FEN ILLEGALE " + e.message); continue; }
    if (!g.moves().length) { console.log(ref + " AUCUN COUP"); continue; }
    const t0 = Date.now(), l = await sf.coups(Game, fen, +prof);
    const s = l.map(m => { g.makeMove(g.moves().find(x => g.uci(x) === m.uci)); const san = g.history ? "" : ""; g.undoMove(); return m.uci + " " + fmt(m); });
    console.log(ref + " | " + fen + " | " + ((Date.now() - t0) / 1000).toFixed(0) + " s\n   " + s.join("  "));
  }
  sf.fermer(); process.exit(0);
})();
