/* Chercheur de positions pour « Penser avant de jouer » (2026-12-05), sur le modele
   de defendre/chercheur.js : Stockfish joue contre lui-meme, faiblement ; on garde
   les positions ou UN coup qui n'est pas une prise est nettement le meilleur, et on
   note ce qui les rend utiles (etiquettes ci-dessous). Toutes les positions sont donc
   de nous. Si les Noirs doivent jouer, l'echiquier est retourne.
   E : le bon coup est un echec (pas un mat court).      F : un echec qui ne laisse qu'une ou deux reponses.
   M : un coup calme qui menace (gain de 3 ou mat).      X : un echec possible est une faute, le bon coup est calme.
   P : une prise tentante est une faute.                 A : a faible profondeur, le moteur choisit un autre coup, mauvais.
   G : partie gagnee (3 points de plus), et un coup tentant laisse filer le gain (G0 : vers la nulle).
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
    const b = lire(F), n = Object.keys(b).length, md = mat(F);
    const prise = u => !!b[u.slice(2, 4)] || (b[u.slice(0, 2)] === "P" && u[0] !== u[2]);
    const e = await sf.evaluer(F, 8); if (!e.best || prise(e.best)) return;
    if (e.mate && e.mate > 0 && e.mate < 5) return;
    const gagne = md >= 3 && e.cp >= 250 && e.cp <= 1500;
    if (!gagne && (e.cp < -100 || e.cp > 900)) return;
    const l = await sf.coups(Game, F, 9), u = l[0].uci; if (prise(u) || l[0].mate && l[0].mate < 5) return;
    const gap = l[0].cp - l[1].cp; if (gap < 120) return;
    const G = joue(F, u), ech = G.inCheck(G.turn), rep = G.moves().length, t = [];
    const echecs = l.filter(x => x.uci !== u && joue(F, x.uci).inCheck(joue(F, x.uci).turn));
    const pr = prises(F), tente = l.filter(x => prise(x.uci) && pr[x.uci.slice(2, 4)] && pr[x.uci.slice(2, 4)].de === x.uci.slice(0, 2));
    if (ech) t.push("E"); if (ech && rep <= 2) t.push("F");
    if (!ech) { const N = passe(G.fen()); if (mate1(N) || Object.values(prises(N)).some(x => x.g >= 3)) t.push("M"); }
    if (!ech && echecs.some(x => x.cp <= l[0].cp - 200)) t.push("X");
    if (tente.some(x => x.cp <= l[0].cp - 200 && x.cp <= 100)) t.push("P");
    const e3 = await sf.evaluer(F, 3), a3 = l.find(x => x.uci === e3.best); if (a3 && a3.uci !== u && a3.cp <= l[0].cp - 200) t.push("A");
    let chute = null;
    if (gagne) { chute = l.find(x => x.cp <= 100 && (prise(x.uci) || echecs.includes(x) || x === l[1])); if (chute) t.push(Math.abs(chute.cp) < 40 ? "G0" : "G"); }
    if (!t.length || (t.length === 1 && t[0] === "E" && !gagne)) return;
    const S = x => g.san(g.moves().find(m => g.uci(m) === x.uci)) + ":" + (x.mate ? "#" + x.mate : x.cp);
    T.push({ t: t.join(""), n, md, fen: F, fa: FA, avant: L, sol: u, san: S(l[0]), cp: l[0].cp, gap, rep, top: l.slice(0, 5).map(S).join(" "), a3: a3 && S(a3), tente: tente.slice(0, 3).map(S).join(" "), chute: chute && S(chute) });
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
      else { const e = await sf.evaluer(f, 1 + Math.floor(al() * 5)); u = e.best; if (Math.abs(e.cp) > 1800 && k > 14) break; }
      const m = M.find(x => g.uci(x) === u); if (!m) break;
      fa = f; av = u; g.makeMove(m);
    }
  }
  process.exit(0);
})();
