/* Tri des positions trouvees (2026-12-05) : pour chaque position retenue par
   liste.js, tous les coups a la profondeur 13, et la ligne principale apres le
   meilleur coup et apres le coup tentant. Sert a choisir et a ecrire les textes ;
   la preuve reste profond.js (profondeur 20) et verifie.js.
   Usage : node tri.js <etiquette> <pieces max> <part> <nombre de parts> <sortie.txt> [ecart mini] */
require("os").setPriority(15);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const T = []; for (const f of fs.readdirSync(path.join(__dirname, process.env.DOS || "trouve"))) try { T.push(...require("./" + (process.env.DOS || "trouve") + "/" + f)); } catch (e) {}
const [et, max, part, nb, sortie, mini] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], process.argv[6], +process.argv[7] || 80];
const vus = new Set(), L = T.filter(x => new RegExp(et).test(x.t) && x.n <= max && x.n >= (+process.env.MIN || 0) && Math.abs(x.md) <= (+process.env.MD || 99) && !vus.has(x.fen) && vus.add(x.fen)).sort((a, b) => a.n - b.n).filter((_, i) => i % nb === part);
(async () => {
  const sf = await ouvrir("tri" + process.pid);
  const ligne = async (fen, u, n) => { const g = new Game(fen), o = []; let v = u; for (let k = 0; v && k < n; k++) { const m = g.moves().find(x => g.uci(x) === v); if (!m) break; o.push(g.san(m)); g.makeMove(m); if (!g.moves().length) break; v = (await sf.evaluer(g.fen(), 12)).best; } return o.join(" "); };
  for (const x of L) {
    const g = new Game(x.fen), r = await sf.coups(Game, x.fen, 13), S = u => g.san(g.moves().find(m => g.uci(m) === u));
    const gap = r[0].cp - r[1].cp, prise = u => /x/.test(S(u));
    if (prise(r[0].uci) || gap < mini) continue;
    const tente = (x.tente || x.chute || x.a3 || "").split(/[ :]/)[0], tu = tente && r.find(y => S(y.uci) === tente);
    const out = ["## " + x.t + " " + x.n + " pieces, materiel " + x.md + " | " + x.fen + " | avant " + x.avant,
      "   " + r.slice(0, 6).map(y => S(y.uci) + ":" + (y.mate ? "#" + y.mate : y.cp)).join(" ") + " | ecart " + gap + " | echecs " + r.filter(y => /\+/.test(S(y.uci))).map(y => S(y.uci) + ":" + y.cp).join(" "),
      "   bon : " + await ligne(x.fen, r[0].uci, 7)];
    if (tu) out.push("   tentant " + tente + " (" + tu.cp + ") : " + await ligne(x.fen, tu.uci, 5));
    fs.appendFileSync(sortie, out.join("\n") + "\n");
  }
  process.exit(0);
})();
