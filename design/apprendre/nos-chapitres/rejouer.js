/* Rejoue les parties de parties.js avec le moteur de regles du site, puis
   note chaque coup blanc avec Stockfish (profondeur en argument, 12 par defaut).
   Usage : node rejouer.js [prof] > rejeu.txt */
const path = require("path"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const P = require("./parties.js"), prof = +process.argv[2] || 12;
const net = s => s.replace(/[+#!?]/g, "").replace(/0/g, "O");
(async () => {
  const sf = await ouvrir("nos-chapitres");
  for (const [nom, l] of Object.entries(P)) {
    const g = new Game(), c = l.split(" ");
    let erreurs = 0;
    for (let i = 0; i < c.length; i++) {
      const fen = g.fen(), m = g.moves().find(x => net(g.san(x)) === net(c[i]));
      if (!m) { console.log(nom, "COUP ILLEGAL", i, c[i], fen); erreurs++; break; }
      const u = g.uci(m);
      if (i % 2 === 0 && i >= 8) {
        const L = await sf.coups(Game, fen, prof);
        const r = L.findIndex(x => x.uci === u), v = x => x.mate ? (x.mate > 0 ? "M" + x.mate : "-M" + (-x.mate)) : (x.cp / 100).toFixed(1);
        console.log(nom, (i / 2 + 1) + ".", c[i], "rang", r + 1, "/", L.length, "|", L.slice(0, 3).map(x => x.uci + " " + v(x)).join(", "), "|", fen);
      }
      g.makeMove(m);
    }
    console.log(nom, "fin :", g.isCheckmate() ? "MAT" : "pas mat", "|", g.fen());
  }
  process.exit(0);
})();
