/* Essai rapide de positions composees (2026-12-05) : chaque coup blanc note par
   Stockfish, et pour le zugzwang, la note si les Noirs pouvaient passer.
   Usage : node essai.js <fichier> [profondeur] [filtre] ; le fichier : « ref idee fen » par ligne. */
require("os").setPriority(15);
const fs = require("fs"), path = require("path"), O = require("./outils.js");
const { ouvrir } = require(path.join(O.SRC, "tests", "outils", "stockfish_node.js"));
const [fich, prof = 12, filtre] = process.argv.slice(2);
const L = fs.readFileSync(fich, "utf8").replace(/\r/g, "").split("\n").filter(l => l.trim() && !l.startsWith("#")).map(l => l.trim().split(/\s+/)).filter(([r]) => !filtre || r.startsWith(filtre));
(async () => {
  const sf = await ouvrir("essai" + process.pid);
  for (const [ref, idee, ...f] of L) {
    let fen = f.join(" "); if (fen.split(" ").length < 6) fen = fen.split(" ")[0] + " w - - 0 1";
    let g; try { g = new O.Game(fen); g.moves(); } catch (e) { console.log(ref, "FEN FAUSSE", e.message); continue; }
    if (!g.moves().length) { console.log(ref, "aucun coup"); continue; }
    const l = await sf.coups(O.Game, fen, +prof), top = l[0].cp;
    const s = l.slice(0, 6).map(m => (m.uci === idee ? "*" : "") + (O.prise(fen, m.uci) ? "x" : "") + m.uci + ":" + (m.mate ? "#" + m.mate : m.cp)).join(" ");
    const i = l.findIndex(m => m.uci === idee);
    let z = "";
    if (idee !== "-" && i >= 0) {
      const G = O.joue(fen, [idee]).fen(), Z = O.passe(G);
      if (!new O.Game(Z).inCheck(new O.Game(Z).turn)) { const e = await sf.evaluer(Z, +prof); z = " | si les Noirs passaient : " + (e.mate ? "#" + e.mate : e.cp); }
    }
    console.log(ref.padEnd(7), (i === 0 ? "OK " : "-- ") + "rang " + (i + 1) + " ecart " + (i === 0 && l[1] ? top - l[1].cp : "") + " | " + s + z);
  }
  process.exit(0);
})();
