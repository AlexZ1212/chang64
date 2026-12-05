/* Essai de positions composees a la main (2026-12-05).
   node pose.js fichier.txt [prof] ; une ligne : nom | Blancs | Noirs [| trait b]
   ex. « 1a | Kh1 Rf1 Ne5 a2 | Kg8 Qb6 a7 ». Donne la FEN, les meilleurs coups et la ligne du premier. */
require("os").setPriority(10);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
function fen(W, B, trait) {
  const b = {}; for (const [l, maj] of [[W, true], [B, false]]) for (const t of l.trim().split(/\s+/)) { const p = t.length === 2 ? "P" : t[0], c = t.slice(-2); b[c] = maj ? p : p.toLowerCase(); }
  const r = []; for (let y = 8; y >= 1; y--) { let s = "", v = 0; for (const x of "abcdefgh") { const p = b[x + y]; if (p) { if (v) s += v; v = 0; s += p; } else v++; } if (v) s += v; r.push(s); }
  return r.join("/") + " " + (trait || "w") + " - - 0 1";
}
module.exports = { fen };
if (require.main === module) (async () => { const sf = await ouvrir("pose" + process.pid), P = +process.argv[3] || 14;
  for (const l of fs.readFileSync(process.argv[2], "utf8").split("\n")) { if (!l.trim() || l[0] === "#") continue; const [n, W, B, tr] = l.split("|").map(x => x.trim());
    let f; try { f = fen(W, B, tr); const g = new Game(f); if (g.inCheck(g.turn ? 0 : 1)) { } const r = await sf.coups(Game, f, P), S = u => g.san(g.moves().find(m => g.uci(m) === u));
      const L = []; let h = new Game(f), v = r[0].uci; for (let k = 0; k < 8 && v; k++) { const m = h.moves().find(x => h.uci(x) === v); if (!m) break; L.push(h.san(m)); h.makeMove(m); if (!h.moves().length) break; v = (await sf.evaluer(h.fen(), P)).best; }
      console.log("## " + n + "  " + f + "\n   " + r.slice(0, 6).map(x => S(x.uci) + ":" + (x.mate ? "#" + x.mate : x.cp)).join("  ") + "\n   " + L.join(" ")); } catch (e) { console.log(n, "ERREUR", e.message, f); } }
  process.exit(0); })();
