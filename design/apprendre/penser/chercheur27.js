/* Chercheur du chapitre 27 (2026-12-05) : une partie gagnee (3 points de plus), un adversaire
   qui menace quelque chose (mat ou gain si on passait), un bon coup calme, et une prise
   tentante qui rend presque tout l avantage. Etiquette : G, puis m (menace de mat) ou g (gain),
   0 si la prise mene a la nulle, E si le bon coup est un echec, K un coup de roi, P un coup de pion.
   Usage : node chercheur27.js <graine> <minutes> <sortie.json> */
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
const passe = f => { const a = f.split(" "); a[1] = a[1] === "w" ? "b" : "w"; a[3] = "-"; return a.join(" "); };
const joue = (f, u) => { const g = new Game(f), m = g.moves().find(x => g.uci(x) === u); if (!m) return null; g.makeMove(m); return g; };
const mat = f => { const b = lire(f); let t = 0; for (const c in b) { const v = VAL[b[c].toLowerCase()]; t += b[c] === b[c].toUpperCase() ? v : -v; } return t; };
function prises(f) {
  const g = new Game(f), b = lire(f), o = {};
  for (const m of g.moves()) {
    const u = g.uci(m), a = u.slice(2, 4); if (!b[a]) continue;
    g.makeMove(m); const rep = g.moves().some(x => g.uci(x).slice(2, 4) === a); g.undoMove();
    const gain = VAL[b[a].toLowerCase()] - (rep ? VAL[b[u.slice(0, 2)].toLowerCase()] : 0);
    if (gain > 0) { const p = o[a]; if (!p || p.g < gain) o[a] = { g: gain, de: u.slice(0, 2) }; }
  }
  return o;
}
const mate1 = f => { const g = new Game(f); for (const m of g.moves()) { g.makeMove(m); const x = g.isCheckmate(); g.undoMove(); if (x) return g.uci(m); } return null; };
const T = [], vu = new Set();
(async () => {
  const sf = await ouvrir("penser" + process.pid + Date.now());
  const examine = async (fen, avant, fenAvant) => {
    const w = fen.split(" ")[1] === "w";
    const F = w ? fen : miroir(fen), L = w ? avant : mir(avant), FA = w ? fenAvant : miroir(fenAvant);
    const g = new Game(F); if (g.inCheck(g.turn)) return;
    const cle = F.split(" ")[0]; if (vu.has(cle)) return; vu.add(cle);
    const b = lire(F), n = Object.keys(b).length, md = mat(F); if (md < 3 || n > 22) return;
    const prise = u => !!b[u.slice(2, 4)] || (b[u.slice(0, 2)] === "P" && u[0] !== u[2]);
    const e = await sf.evaluer(F, 8); if (!e.best || prise(e.best) || e.mate || e.cp < 250 || e.cp > 1500) return;
    const p = await sf.evaluer(passe(F), 8); const menace = p.mate && p.mate > 0 ? "mat" : (p.cp > -e.cp + 250 ? "gain" : ""); if (!menace) return;
    const l = await sf.coups(Game, F, 9), u = l[0].uci; if (prise(u) || l[0].mate) return;
    const gap = l[0].cp - l[1].cp; if (gap < 120) return;
    const pr = prises(F), tente = l.filter(x => prise(x.uci) && x.cp <= 150 && x.cp <= l[0].cp - 250);
    if (!tente.length) return;
    const G = joue(F, u), ech = G.inCheck(G.turn);
    const t = ["G", menace === "mat" ? "m" : "g", tente.some(x => Math.abs(x.cp) < 30) ? "0" : "", ech ? "E" : "", b[u.slice(0, 2)] === "K" ? "K" : "", b[u.slice(0, 2)] === "P" ? "P" : ""].join("");
    const S = x => g.san(g.moves().find(m => g.uci(m) === x.uci)) + ":" + (x.mate ? "#" + x.mate : x.cp);
    T.push({ t, n, md, fen: F, fa: FA, avant: L, sol: u, san: S(l[0]), cp: l[0].cp, gap, top: l.slice(0, 5).map(S).join(" "), tente: tente.slice(0, 3).map(S).join(" "), menace: p.best });
    fs.writeFileSync(SORTIE, JSON.stringify(T));
  };
  while (Date.now() < fin) {
    let g = new Game(), fa = null, av = null;
    for (let k = 0; k < 130 && Date.now() < fin; k++) {
      const M = g.moves(); if (!M.length || g.isDraw()) break;
      const f = g.fen();
      if (k > 14 && av) { try { await examine(f, av, fa); } catch (x) { } }
      let u;
      if (k < 6 ? al() < .5 : al() < .06) u = g.uci(M[Math.floor(al() * M.length)]);
      else { const e = await sf.evaluer(f, 1 + Math.floor(al() * 5)); u = e.best; if (Math.abs(e.cp) > 2500 && k > 14) break; }
      const m = M.find(x => g.uci(x) === u); if (!m) break;
      fa = f; av = u; g.makeMove(m);
    }
  }
  process.exit(0);
})();
