/* Releve des bons coups (methode de la Strategie, 2026-12-02) pour des positions candidates :
   chaque coup a la profondeur 14, puis 18 pour ceux a moins de 3 pions du meilleur.
   Usage : node releve18.js <fichier « ref idee fen »> <sortie.json> [filtre] */
require("os").setPriority(15);
const fs = require("fs"), path = require("path"), O = require("./outils.js");
const { ouvrir } = require(path.join(O.SRC, "tests", "outils", "stockfish_node.js"));
const [fich, sortie, filtre] = process.argv.slice(2);
const L = fs.readFileSync(fich, "utf8").replace(/\r/g, "").split("\n").filter(l => l.trim() && !l.startsWith("#")).map(l => l.trim().split(/\s+/)).filter(([r]) => !filtre || r.startsWith(filtre));
const R = fs.existsSync(sortie) ? JSON.parse(fs.readFileSync(sortie, "utf8")) : {};
(async () => {
  const sf = await ouvrir("rel" + process.pid);
  for (const [ref, idee, ...f] of L) {
    let fen = f.join(" "); if (fen.split(" ").length < 6) fen = fen.split(" ")[0] + " w - - 0 1";
    if (R[ref] && R[ref].fen === fen) continue;
    const l = await sf.coups(O.Game, fen, 14), t14 = l[0].cp;
    for (const x of l) x.p18 = x.cp < t14 - 300 ? x.cp : -(await sf.evaluer(fen, 17, [x.uci])).cp;
    l.sort((a, b) => b.p18 - a.p18); const top = l[0].p18, g = new O.Game(fen);
    const bons = l.filter(x => x.p18 >= top - 30).map(x => x.uci), refus = l.find(x => x.p18 < top - 30);
    R[ref] = { fen, idee, top, bons, ideeOk: bons.includes(idee), prisesBonnes: bons.filter(u => O.prise(fen, u) || O.echec(fen, [u])), refus: refus ? refus.uci + ":" + refus.p18 : "-", vide: refus ? Math.min(...l.filter(x => bons.includes(x.uci)).map(x => x.p18)) - refus.p18 : 999, tete: l.slice(0, 7).map(x => g.san(O.coup(g, x.uci)) + ":" + x.cp + "/" + x.p18).join(" ") };
    fs.writeFileSync(sortie, JSON.stringify(R, null, 1));
    const r = R[ref]; console.log(ref.padEnd(7), (r.ideeOk && r.bons.length <= 4 && !r.prisesBonnes.length && r.vide >= 45 ? "BON " : "NON ") + "bons " + r.bons.join(",") + " vide " + r.vide + " | " + r.tete);
  }
  process.exit(0);
})();
