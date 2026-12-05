/* node ligne.js candidats.txt [prof] : "nom | fen | coups a suivre (facultatif)" : meilleurs coups, puis la ligne principale apres chaque coup interessant. */
require("os").setPriority(10);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
(async () => { const sf = await ouvrir("ligne" + process.pid), P = +process.argv[3] || 14;
  const suite = async (fen, u, n) => { const g = new Game(fen); const o = []; let k = 0, v = u; while (v && k < n) { const m = g.moves().find(x => g.uci(x) === v); if (!m) break; o.push(g.san(m)); g.makeMove(m); if (!g.moves().length) break; v = (await sf.evaluer(g.fen(), P)).best; k++; } return o.join(" "); };
  for (const l of fs.readFileSync(process.argv[2], "utf8").split("\n")) { if (!l.trim() || l[0] === "#") continue; const [n, f0, plus] = l.split("|").map(x => x.trim()), f = f0.includes(" ") ? f0 : f0 + " w - - 0 1";
    const r = await sf.coups(Game, f, P), g = new Game(f), S = u => g.san(g.moves().find(m => g.uci(m) === u));
    console.log("## " + n + " " + f.split(" ").slice(0, 3).join(" ") + "\n   " + r.slice(0, 5).map(x => S(x.uci) + ":" + (x.mate ? "#" + x.mate : x.cp)).join("  "));
    for (const u of [r[0].uci].concat((plus || "").split(" ").filter(Boolean))) { const e = r.find(x => x.uci === u); console.log("   " + (e ? e.cp : "?") + " " + await suite(f, u, 7)); } }
  process.exit(0); })();
