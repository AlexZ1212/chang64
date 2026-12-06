/* Releve Stockfish de toutes les positions des lignes (2026-12-06).
   Pour chaque position ou le joueur a le trait : tous les coups legaux, evalues.
   Pour chaque coup de l'ordinateur : sa perte par rapport au meilleur.
   Usage : node releve.js [profondeur]   ->  releve.json */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js"));
const { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const O = require("./lignes.js"), PROF = +(process.argv[2] || 16);
const p = s => s.replace(/[+#]/g, "");
const SORTIE = path.join(__dirname, "releve.json");
const R = fs.existsSync(SORTIE) ? JSON.parse(fs.readFileSync(SORTIE, "utf8")) : {};
(async () => {
  const sf = await ouvrir("entraineur");
  const depart = new Game().fen();
  for (const o of O) for (const l of o.lignes) {
    const g = new Game(), sans = l.split(" "), uci = [];
    for (let i = 0; i < sans.length; i++) {
      const m = g.moves().find(x => p(g.san(x)) === p(sans[i]));
      if (!m) { console.log("ILLEGAL", o.id, l, sans[i]); process.exit(1); }
      const cle = uci.join(" ");
      if (!R[cle] || R[cle].prof < PROF) {
        await sf.neuf();
        const L = await sf.coups(Game, depart, PROF, uci);
        R[cle] = { prof: PROF, coups: L.map(x => [g.san(g.moves().find(y => g.uci(y) === x.uci)), x.cp]) };
        fs.writeFileSync(SORTIE, JSON.stringify(R));
        console.log(o.id, i, cle || "(depart)", "->", R[cle].coups.slice(0, 4).map(x => x.join(":")).join(" "));
      }
      uci.push(g.uci(m)); g.makeMove(m);
    }
  }
  sf.fermer(); console.log("fini"); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
