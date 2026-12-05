/* Recherche exacte (sans moteur d'analyse) de positions pour « Les mats rares »
   (2026-12-05) : tirage au hasard, puis recherche complete des mats. */
const path = require("path");
const { Game, allMatingMoves } = require(path.join(__dirname, "..", "..", "..", "src", "engine.js"));
const sq = (f, r) => "abcdefgh"[f] + (r + 1);
function fenDe(p) { let s = ""; for (let r = 7; r >= 0; r--) { let v = 0; for (let f = 0; f < 8; f++) { const x = p[sq(f, r)]; if (x) { if (v) s += v; v = 0; s += x; } else v++; } if (v) s += v; if (r) s += "/"; } return s + " w - - 0 1"; }
const R = n => Math.floor(Math.random() * n);
function essai(pieces) { const p = {}; for (const [x, f0, f1, r0, r1] of pieces) { let c, n = 0; do { c = sq(f0 + R(f1 - f0 + 1), r0 + R(r1 - r0 + 1)); } while (p[c] && ++n < 50); if (p[c]) return null; p[c] = x; } return p; }
function legal(fen) { try { const g = new Game(fen); const k = g.fen(); if (!g.moves().length) return null; g.load(fen.replace(" w ", " b ")); if (g.inCheck()) return null; return new Game(fen); } catch (e) { return null; } }
/* coups qui matent en exactement n (le plus court), n = 1, 2 ou 3 */
function mats(g, n) { const r = []; for (let k = 1; k <= n; k++) { const l = allMatingMoves(g, k).map(m => g.uci(m)); r.push(l); } return r; }
module.exports = { essai, fenDe, legal, mats, R, sq, Game };
if (require.main === module) {
  const quoi = process.argv[2], N = +(process.argv[3] || 20000), vus = new Set();
  for (let i = 0; i < N; i++) {
    let p;
    if (quoi === "cavprom") p = essai([["P", 0, 7, 6, 6], ["K", 0, 7, 3, 7], ["k", 0, 7, 4, 7], ["p", 0, 7, 3, 6], ["p", 0, 7, 3, 6]]);
    if (quoi === "cavcoin") p = essai([["k", 0, 0, 0, 0], ["p", 0, 0, 1, 1], ["K", 0, 3, 0, 3], ["N", 0, 4, 0, 4]]);
    if (quoi === "pion") p = essai([["k", 5, 7, 5, 7], ["K", 3, 7, 3, 7], ["P", 3, 7, 3, 5], ["p", 4, 7, 4, 6]]);
    if (quoi === "fous") p = essai([["k", 5, 7, 5, 7], ["K", 3, 7, 3, 7], ["B", 0, 7, 0, 7], ["B", 0, 7, 0, 7]]);
    if (!p) continue;
    const fen = fenDe(p); if (vus.has(fen)) continue; vus.add(fen);
    if (quoi === "fous") { const b = Object.keys(p).filter(c => p[c] === "B").map(c => (c.charCodeAt(0) + +c[1]) & 1); if (b[0] === b[1]) continue; }
    const g = legal(fen); if (!g) continue;
    if (quoi === "cavprom") {
      const m1 = allMatingMoves(g, 1).map(m => g.uci(m));
      if (m1.length === 1 && /[a-h]7[a-h]8n$/.test(m1[0]) && m1[0][0] === m1[0][2]) console.log(fen, m1.join(" "));
    } else {
      const m1 = allMatingMoves(g, 1).map(m => g.uci(m)); if (m1.length) continue;
      const m2 = allMatingMoves(g, 2).map(m => g.uci(m));
      if (m2.length === 1 && !(quoi === "pion" && !/^[a-h][2-7][a-h][3-8]$/.test(m2[0]) && false)) {
        /* pas une prise */
        const m = g.moves().find(x => g.uci(x) === m2[0]); if (m.captured) continue;
        console.log(fen, m2.join(" "));
      }
    }
  }
}
