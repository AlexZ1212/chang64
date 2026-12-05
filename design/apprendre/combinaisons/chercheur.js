/* Chercheur de combinaisons (2026-12-05). Stockfish joue contre lui-meme,
   faiblement ; on garde les positions ou le meilleur coup N'EST PAS une prise,
   donne une piece (elle peut etre prise) ou fait echec, et gagne nettement plus
   que tout autre coup. La ligne principale est notee pour classer l'idee a la
   main (attirer, couper, degager, rayon X, mat en plusieurs coups).
   Usage : node chercheur.js <graine> <minutes> <sortie.json> */
require("os").setPriority(15);
const path = require("path"), fs = require("fs"), SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
let s = +process.argv[2] || 1; const fin = Date.now() + (+process.argv[3] || 10) * 60000, SORTIE = process.argv[4];
const al = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const lire = f => { const b = {}; f.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b["abcdefgh"[x] + (8 - i)] = c; x++; } } }); return b; };
const swap = t => t.replace(/[a-zA-Z]/g, c => c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase());
const mir = u => u.replace(/[1-8]/g, d => 9 - d);
function miroir(f) { const a = f.split(" "); const r = a[2] === "-" ? "-" : swap(a[2]).split("").sort().join(""); return [swap(a[0].split("/").reverse().join("/")), a[1] === "w" ? "b" : "w", r, a[3] === "-" ? "-" : mir(a[3]), "0", "1"].join(" "); }
const joue = (f, u) => { const g = new Game(f), m = g.moves().find(x => g.uci(x) === u); if (!m) return null; g.makeMove(m); return g; };
const T = [], vu = new Set();
(async () => {
  const sf = await ouvrir("combi" + process.pid + Date.now());
  const examine = async fen => {
    const F = fen.split(" ")[1] === "w" ? fen : miroir(fen);
    const g = new Game(F); if (g.inCheck(g.turn)) return;
    const cle = F.split(" ")[0]; if (vu.has(cle)) return; vu.add(cle);
    const b = lire(F);
    const e = await sf.evaluer(F, 8); if (!e.best || b[e.best.slice(2, 4)]) return;
    if (e.cp < 120 && !e.mate) return;
    const u = e.best, G = joue(F, u), a = u.slice(2, 4), p = b[u.slice(0, 2)];
    const ech = G.inCheck(G.turn), offert = G.moves().some(m => G.uci(m).slice(2, 4) === a);
    if (!offert && !ech) return;
    if (!offert && p !== "P" && ech) { /* simple echec : garde seulement si une piece est offerte ailleurs ? non */ }
    if (offert && VAL[p.toLowerCase()] < 3 && !ech) return;
    const e0 = await sf.evaluer(F, 1); /* avant : la position est-elle deja gagnee ? */
    const e2 = await sf.evaluer(F, 12); if (e2.best !== u) return;
    const l = await sf.coups(Game, F, 9); if (l[0].uci !== u) return;
    const gap = l[0].cp - l[1].cp; if (gap < 150) return;
    const pv = [u]; let h = joue(F, u);
    for (let k = 0; k < 7 && h && h.moves().length; k++) { const r = await sf.evaluer(h.fen(), 12); if (!r.best) break; pv.push(r.best); h = joue(h.fen(), r.best); }
    const g2 = new Game(F), san = [];
    for (const v of pv) { const m = g2.moves().find(x => g2.uci(x) === v); if (!m) break; san.push(g2.san(m)); g2.makeMove(m); }
    const n = Object.keys(b).length;
    T.push({ n, fen: F, sol: u, cp: l[0].cp, mate: l[0].mate, gap, deux: l[1].uci + ":" + l[1].cp, offert, ech, piece: p, pv: san.join(" "), e1: e0.cp });
    fs.writeFileSync(SORTIE, JSON.stringify(T, null, 0).replace(/\},\{/g, "},\n{"));
  };
  while (Date.now() < fin) {
    let g = new Game();
    for (let k = 0; k < 120 && Date.now() < fin; k++) {
      const M = g.moves(); if (!M.length || g.isDraw()) break;
      const f = g.fen();
      if (k > 14) { try { await examine(f); } catch (x) { } }
      let u;
      if (k < 6 ? al() < .5 : al() < .06) u = g.uci(M[Math.floor(al() * M.length)]);
      else { const e = await sf.evaluer(f, 1 + Math.floor(al() * 4)); u = e.best; if (Math.abs(e.cp) > 900 && k > 14) break; }
      const m = M.find(x => g.uci(x) === u); if (!m) break;
      g.makeMove(m);
    }
  }
  process.exit(0);
})();
