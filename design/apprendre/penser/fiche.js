/* Fiche d'une position trouvee, pour ecrire ses textes (2026-12-05) : la position
   avant le coup noir, l'echiquier, puis Stockfish (profondeur 15) : les meilleurs
   coups et leur ligne, et la ligne des coups demandes.
   Usage : node fiche.js "<debut de fen>" ["coups a suivre"...] */
require("os").setPriority(15);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const T = []; for (const d of ["trouve", "trouve27"]) for (const f of fs.readdirSync(path.join(__dirname, d))) try { T.push(...require("./" + d + "/" + f)); } catch (e) {}
const x = T.find(y => y.fen.startsWith(process.argv[2])) || { fen: process.argv[2].includes(" ") ? process.argv[2] : process.argv[2] + " w - - 0 1" };
const dessin = f => f.split(" ")[0].split("/").map((l, i) => (8 - i) + " " + l.replace(/\d/g, d => ".".repeat(+d)).split("").join(" ")).join("\n") + "\n  a b c d e f g h";
(async () => {
  const sf = await ouvrir("fiche" + process.pid), P = 15;
  const ligne = async (fen, u, n) => { const g = new Game(fen), o = []; let v = u; for (let k = 0; v && k < n; k++) { const m = g.moves().find(z => g.uci(z) === v || g.san(z).replace(/[+#]/g, "") === v.replace(/[+#]/g, "")); if (!m) break; o.push(g.san(m)); g.makeMove(m); if (!g.moves().length) break; v = (await sf.evaluer(g.fen(), P)).best; } return o.join(" "); };
  console.log("fen " + x.fen + (x.avant ? "\navant " + x.avant + " depuis " + x.fa : ""));
  console.log(dessin(x.fen));
  const g = new Game(x.fen), r = await sf.coups(Game, x.fen, P), S = u => g.san(g.moves().find(m => g.uci(m) === u));
  console.log(r.slice(0, 8).map(y => S(y.uci) + ":" + (y.mate ? "#" + y.mate : y.cp)).join(" "));
  console.log("echecs : " + r.filter(y => /[+#]/.test(S(y.uci))).map(y => S(y.uci) + ":" + y.cp).join(" "));
  console.log("prises : " + r.filter(y => /x/.test(S(y.uci))).map(y => S(y.uci) + ":" + y.cp).join(" "));
  for (const y of r.slice(0, 2)) console.log("  " + await ligne(x.fen, y.uci, 9));
  for (const c of process.argv.slice(3)) { const l = c.split(" "), g2 = new Game(x.fen); let ok = true; for (const s of l.slice(0, -1)) { const m = g2.moves().find(z => g2.san(z).replace(/[+#]/g, "") === s.replace(/[+#]/g, "")); if (!m) { ok = false; break; } g2.makeMove(m); } console.log("  " + c + " -> " + (ok ? await ligne(g2.fen(), l[l.length - 1], 8) : "illegal")); }
  process.exit(0);
})();
