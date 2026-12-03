/* Controle d'un exercice par les tables exactes (champ « table » de chemin/*.json,
   2026-12-02). coups(fen) : chaque coup blanc et ce qu'il garde, sans moteur
   d'analyse.
   - roi et tour contre roi : n = demi-coups avant le mat (-1 : gain perdu) ;
   - un seul pion, ou roi et tour contre roi et pion : n = 1 gagne, 0 nulle,
     -1 perdu (roi et tour contre pion : 1 gagne, 0 ne gagne pas). */
const { Game } = require("../../engine.js");
const t = require("./finales_tables.js"), krkp = require("./finales_krkp.js");
const lire = f => { const b = {}; f.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b[c] = (7 - i) * 8 + x; x++; } } }); return b; };
const mir = s => (7 - (s >> 3)) * 8 + (s & 7);
function genre(fen) { return fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").split("").sort().join(""); }
function kpk(fen) {
  const b = lire(fen), blancs = fen.split(" ")[1] === "w", T = t.kpk();
  if (b.P !== undefined) return (blancs ? T.w : T.b)[t.I(b.K, b.P, b.k)] ? 1 : 0;
  return (blancs ? T.b : T.w)[t.I(mir(b.k), mir(b.p), mir(b.K))] ? -1 : 0;
}
function coups(fen) {
  const g = genre(fen), b = lire(fen);
  if (g === "KRk") return t.coupsKRK(b.K, b.R, b.k);
  if (g === "KRkp") return krkp.coups(fen).map(([uci, v]) => ({ uci, n: v ? 1 : 0 }));
  if (g === "KPk" || g === "Kkp") {
    const p = new Game(fen);
    return p.moves().map(m => { const uci = p.uci(m); p.makeMove(m); const n = p.moves().length ? kpk(p.fen()) : 0; p.undoMove(); return { uci, n }; });
  }
  throw new Error("pas de table pour " + fen);
}
module.exports = { coups, genre };
