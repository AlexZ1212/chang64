/* Chercheur de positions pour « Défendre et sauver » (2026-12-03). Stockfish joue
   contre lui-meme, faiblement ; on garde les positions ou UN coup qui n'est pas
   une prise est nettement le meilleur, et qui montrent une des idees voulues. Les
   positions sont donc toutes de nous. Si les Noirs doivent jouer, l'echiquier est
   retourne pour que le joueur ait les Blancs.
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
const passe = f => { const a = f.split(" "); a[1] = a[1] === "w" ? "b" : "w"; a[3] = "-"; return a.join(" "); };
const joue = (f, u) => { const g = new Game(f), m = g.moves().find(x => g.uci(x) === u); if (!m) return null; g.makeMove(m); return g; };
/* Prises qui gagnent quelque chose pour le camp au trait de f : {case: gain}. */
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
const mate1 = f => { const g = new Game(f); for (const m of g.moves()) { g.makeMove(m); const x = g.isCheckmate(); const u = x; g.undoMove(); if (u) return g.uci(m); } return null; };
/* La piece blanche de la case c cache-t-elle son roi ou sa dame a une tour, un fou ou une dame noire ? */
function cloue(b, c) {
  const x = c.charCodeAt(0) - 97, y = +c[1] - 1, n = (i, j) => i >= 0 && i < 8 && j >= 0 && j < 8 ? "abcdefgh"[i] + (j + 1) : null;
  for (const [i, j] of [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]]) {
    const voir = (a, d) => { for (let k = x + a, l = y + d; n(k, l); k += a, l += d) if (b[n(k, l)]) return b[n(k, l)]; return ""; };
    const r = voir(i, j), s = voir(-i, -j);
    if ((r === "K" || r === "Q") && (s === "q" || s === (i && j ? "b" : "r")) && !(r === "Q" && s === "q")) return true;
  }
  return false;
}
const T = [];
const vu = new Set();
(async () => {
  const sf = await ouvrir("chercheur" + process.pid + Date.now());
  const examine = async (fen, avant, fenAvant) => {
    const w = fen.split(" ")[1] === "w";
    const F = w ? fen : miroir(fen), L = w ? avant : mir(avant), FA = w ? fenAvant : miroir(fenAvant);
    const g = new Game(F); if (g.inCheck(g.turn)) return;
    const cle = F.split(" ")[0]; if (vu.has(cle)) return; vu.add(cle);
    const b = lire(F), n = Object.keys(b).length, ba = lire(FA), cap = !!ba[L.slice(2, 4)];
    const N = passe(F), m1 = mate1(N), th = m1 ? {} : prises(N);
    const gros = Object.entries(th).filter(([c, t]) => t.g >= 2 && b[c] !== "K");
    const ici = L.slice(2, 4);
    const recap = cap && g.moves().some(m => g.uci(m).slice(2, 4) === ici);
    const mine = prises(F), bonnes = Object.keys(mine);
    if (!(m1 || gros.length || recap || bonnes.length)) return;
    const e = await sf.evaluer(F, 8); if (!e.best || b[e.best.slice(2, 4)]) return;
    if (e.cp < -150 || e.cp > 900 && !e.mate) return; if (e.mate && e.mate > 0 && e.mate < 4) return;
    const e2 = await sf.evaluer(F, 12); if (e2.best !== e.best || e2.cp < -150) return;
    if (e.best[0] === "e" && /^e1[cg]1/.test(e.best) && b.e1 === "K") return;
    const sans = async u => (await sf.evaluer(joue(F, u).fen(), 11));
    const u = e.best, G = joue(F, u), ech = G.inCheck(G.turn), T0 = [];
    if (m1) T0.push("A");
    if (!m1) {
      const parIci = gros.filter(([c, t]) => t.de === ici);
      if (parIci.length >= 2) T0.push("B");
      const apres = ech ? null : prises(G.fen());
      const reste = gros.filter(([c]) => c !== u.slice(0, 2) && (ech || apres[c] && apres[c].g >= 2));
      if (gros.length && reste.length) { if (ech) T0.push("H"); else { const me = Object.entries(prises(passe(G.fen()))).filter(([, t]) => t.g >= 2); if (me.some(([c]) => !mine[c])) T0.push("C"); } }
      if (gros.length >= 2 && !reste.length) T0.push("E");
    }
    if (gros.some(([c]) => cloue(b, c))) T0.push("D");
    if (recap) T0.push(ech ? "F" : "G");
    if (!T0.length && !bonnes.length) return;
    const l = await sf.coups(Game, F, 9); if (l[0].uci !== u) return;
    const gap = l[0].cp - l[1].cp; if (gap < 120) return;
    if (recap) { const r = l.find(x => x.uci.slice(2, 4) === ici); if (!r) return; }
    if (!T0.length) { const c = bonnes.map(c => l.find(x => x.uci === mine[c].de + c)).filter(x => x && x.cp < l[0].cp - 150 && x.cp < 50); if (!c.length) return; const rf = await sf.evaluer(joue(F, c[0].uci).fen(), 10), G2 = joue(F, c[0].uci), C2 = lire(G2.fen()); if (C2[rf.best.slice(2, 4)]) return; T0.push("I"); T0.piege = c[0].uci + " " + rf.best + " " + c[0].cp; }
    T.push({ t: T0.join(""), n, fen: F, fa: FA, avant: L, sol: u, cp: l[0].cp, gap, deux: l[1].uci + ":" + l[1].cp, ech, piege: T0.piege, menace: m1 || gros.map(([c, t]) => t.de + c).join(" "), bons: l.filter(x => x.cp > l[0].cp - 150).length });
    fs.writeFileSync(SORTIE, JSON.stringify(T));
  };
  while (Date.now() < fin) {
    let g = new Game(), fa = null, av = null;
    for (let k = 0; k < 110 && Date.now() < fin; k++) {
      const M = g.moves(); if (!M.length || g.isDraw()) break;
      const f = g.fen();
      if (k > 12 && av) { try { await examine(f, av, fa); } catch (x) { } }
      let u;
      if (k < 6 ? al() < .5 : al() < .05) u = g.uci(M[Math.floor(al() * M.length)]);
      else { const e = await sf.evaluer(f, 1 + Math.floor(al() * 4)); u = e.best; if (Math.abs(e.cp) > 700 && k > 12) break; }
      const m = M.find(x => g.uci(x) === u); if (!m) break;
      fa = f; av = u; g.makeMove(m);
    }
  }
  process.exit(0);
})();
