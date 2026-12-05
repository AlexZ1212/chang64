/* Les autres coups du joueur qui font mat aussi vite, au milieu des suites (2026-12-05).
   Stockfish, profondeur 16, pour chaque coup du joueur dans chaque suite (sauf le
   dernier d'une suite finie par un mat : tout mat y est deja accepte). Ecrit
   suite-aussi.json : { ref: { indice dans la suite: [coups] } }. Ces coups ne
   sont pas acceptes par le site aujourd'hui (QCM 3). Usage : node suite-aussi.js */
require("os").setPriority(15);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const D = require("./textes.js");
(async () => {
  const sf = await ouvrir("aussi" + process.pid), o = {};
  for (const ex of D.chapitres.flatMap(c => c.etapes.flatMap(e => e.exos))) {
    if (!ex.suite) continue;
    const l = [ex.sol[0]];
    for (let k = 0; k < ex.suite.length; k++) {
      const u = ex.suite[k];
      if (k % 2 === 1 && !(ex.suiteMat && k === ex.suite.length - 1)) {
        const Q = await sf.coups(Game, new Game(ex.fen).fen(), 16, l), q = Q.find(x => x.uci === u);
        const autres = Q.filter(x => x.uci !== u && x.cp >= q.cp).map(x => x.uci);
        if (q.cp < Q[0].cp) console.log("  ATTENTION " + ex.ref + " coup " + k + " : " + u + " " + q.cp + " < " + Q[0].uci + " " + Q[0].cp);
        if (autres.length) { (o[ex.ref] = o[ex.ref] || {})[k] = autres; console.log(ex.ref + " coup " + k + " (" + u + ") : aussi " + autres.join(" ")); }
      }
      l.push(u);
    }
  }
  fs.writeFileSync(path.join(__dirname, "suite-aussi.json"), JSON.stringify(o, null, 1) + "\n");
  process.exit(0);
})();
