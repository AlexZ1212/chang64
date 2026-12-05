/* Releve Stockfish (2026-12-05) : chaque coup blanc de chaque exercice note
   "seul" ou "mieux", a la profondeur 20, et les departs des boss a la
   profondeur 24. Un processus par chapitre (trois au plus en meme temps).
   Usage : node releve.js <32|33|34|35> [profondeur]  -> releve-<ch>.json */
const path = require("path"), fs = require("fs");
require("os").setPriority(15);
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const D = require("./textes.js"), ch = +process.argv[2], P = +(process.argv[3] || 20);
const C = D.chapitres.find(c => c.num === ch), sortie = path.join(__dirname, "releve-" + ch + ".json");
const R = fs.existsSync(sortie) ? JSON.parse(fs.readFileSync(sortie, "utf8")) : {};
(async () => {
  const sf = await ouvrir("releve-" + ch);
  const ecrire = () => fs.writeFileSync(sortie, JSON.stringify(R, null, 1));
  for (const e of C.etapes) if (Array.isArray(e.exos)) for (const x of e.exos) {
    if (!["seul", "mieux"].includes(x.note) || (R[x.ref] && R[x.ref].fen === x.fen && R[x.ref].prof >= P)) continue;
    const t0 = Date.now(), l = await sf.coups(Game, x.fen, P, x.avant ? [x.avant] : []);
    R[x.ref] = { fen: x.fen, avant: x.avant || null, prof: P, coups: l.map(m => ({ u: m.uci, cp: m.cp, mate: m.mate })) };
    ecrire(); console.log(x.ref, ((Date.now() - t0) / 1000).toFixed(0) + " s", l.slice(0, 4).map(m => m.uci + " " + (m.mate !== null ? "#" + m.mate : m.cp)).join("  "));
  }
  const B = C.boss, k = "boss";
  if (!(R[k] && R[k].fen === B.fen)) { const e = await sf.evaluer(B.fen, P + 4); R[k] = { fen: B.fen, prof: P + 4, cp: e.cp, mate: e.mate, best: e.best }; ecrire(); console.log("boss", e); }
  sf.fermer(); process.exit(0);
})();
