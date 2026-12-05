/* Ligne de Stockfish (profondeur 16) apres des coups donnes. node ligne3.js "<fen>" coups... */
const path = require("path"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
(async () => { const sf = await ouvrir("l3" + process.pid), f = process.argv[2], l = process.argv.slice(3), g = new Game(f);
  const pv = []; for (let i = 0; i < 9; i++) { const Q = await sf.coups(Game, f, 16, l.concat(pv)); if (!Q.length) break; pv.push(Q[0].uci); console.log(Q.slice(0, 4).map(x => x.uci + ":" + x.cp).join(" ")); }
  console.log("ligne : " + l.concat(pv).join(" ")); process.exit(0); })();
