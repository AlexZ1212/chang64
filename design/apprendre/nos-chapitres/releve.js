/* Releve Stockfish (profondeur 16, un fil) de tous les coups des exercices
   qui acceptent plusieurs coups (champ aussi) : fabrique.js en tire les fautes.
   Usage (depuis ce dossier) : node releve.js */
const fs = require("fs"), path = require("path"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js"));
const { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const T = require("./textes.js"), R = {};
(async () => {
  const sf = await ouvrir("nos-chapitres-releve");
  for (const ch of T.chapitres) for (const et of ch.etapes) for (const x of et.exos) if (x.aussi) {
    const N = await sf.coups(Game, x.fen, 16, x.avant ? [x.avant] : []);
    R[x.ref] = { coups: N.map(m => ({ u: m.uci, cp: m.cp })) };
    console.log(x.ref, N.slice(0, 5).map(m => m.uci + " " + m.cp).join(", "));
  }
  fs.writeFileSync(path.join(__dirname, "releve.json"), JSON.stringify(R, null, 1) + "\n");
  sf.fermer(); process.exit(0);
})();
