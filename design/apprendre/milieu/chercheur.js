/* Chercheur de positions pour « Milieu de partie » (2026-12-05). Stockfish joue
   contre lui-meme, faiblement ; on garde les positions ou le meilleur coup n'est
   ni une prise ni un echec, et montre une des idees des chapitres 28 a 31. Les
   positions sont donc de nous. Si les Noirs doivent jouer, l'echiquier est
   retourne pour que le joueur ait les Blancs.
   Usage : node chercheur.js <graine> <minutes> <sortie.json> */
require("os").setPriority(15);
const fs = require("fs"), path = require("path");
const O = require("./outils.js"), { Game, lire, voit, joue, passe, miroir, mir, roi, zone, assaillants, pions, isole, double, horsPionsNoirs, arriere, mobilite, couleur, prises, attaquants, blanc, xy } = O;
const { ouvrir } = require(path.join(O.SRC, "tests", "outils", "stockfish_node.js"));
const MODE = process.argv[5] || ""; /* « roi » : seulement l'attaque du roi roque */
let s = +process.argv[2] || 1; const fin = Date.now() + (+process.argv[3] || 10) * 60000, SORTIE = process.argv[4];
const al = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const T = [], vu = new Set();
const cheb = (a, c) => { const [x, y] = xy(a), [i, j] = xy(c); return Math.max(Math.abs(x - i), Math.abs(y - j)); };
const roque = b => { const k = roi(b, false); return k && /[fgh]8/.test(k) && ["f7", "g7", "h7", "f6", "g6", "h6"].filter(c => b[c] === "p").length >= 2 && Object.values(b).filter(p => /[nbrqNBRQ]/.test(p)).length >= 6 && Object.values(b).some(p => /[qQ]/.test(p)); };
const centre = c => Math.min(...["d4", "e4", "d5", "e5"].map(x => cheb(c, x)));
function etiquettes(F, u) {
  const b = lire(F), G = joue(F, [u]), a = lire(G.fen()), de = u.slice(0, 2), vers = u.slice(2, 4), p = b[de], t = [];
  const sacrifice = Object.values(prises(G.fen())).some(x => x.g >= 2);
  if (sacrifice) return t;
  if (roque(b)) {
    const av = assaillants(b), ap = assaillants(a);
    if (/[NBRQ]/.test(p) && ap.length > av.length && ap.includes(vers)) t.push("R1");
    if (p === "R" && /[12]/.test(de[1]) && /[34]/.test(vers[1]) && de[0] === vers[0] && voit(a, vers).some(c => /[gh]/.test(c[0]) && c[1] === vers[1])) t.push("R2");
    const K = roi(b, true);
    if (p === "P" && /[fgh]/.test(de[0]) && /[abc]/.test(K[0])) t.push("R3");
    if (p === "P" && voit(a, vers).some(c => /[nb]/.test(a[c] || "") && voit(a, c).some(z => zone(roi(a, false)).includes(z)))) t.push("R4");
    if (/[NBQ]/.test(p) && cheb(vers, roi(b, false)) <= 2 && +vers[1] >= 5 && horsPionsNoirs(a, vers)) t.push("R5");
  }
  if (p === "B") {
    const mes = pions(b, true).filter(c => couleur(c) === couleur(de)).length;
    if (mes >= 3 && mobilite(a, vers) >= mobilite(b, de) + 3) t.push("B1");
  }
  if (p === "P") for (const f of Object.keys(b).filter(c => b[c] === "B" && couleur(c) === couleur(de)))
    if (pions(b, true).filter(c => couleur(c) === couleur(f)).length >= 3 && mobilite(a, f) >= mobilite(b, f) + 2) t.push("B2");
  if (p === "N" && /[56]/.test(vers[1]) && horsPionsNoirs(a, vers) && attaquants(a, true, vers).some(c => a[c] === "P")) t.push("B3");
  for (const c of Object.keys(b).filter(c => /[nb]/.test(b[c]) && a[c] === b[c]))
    if (mobilite(b, c) >= 2 && mobilite(a, c) === 0) { t.push("B4"); break; }
  const dames = Object.values(b).filter(x => /q/i.test(x)).length;
  if (!dames && p === "K" && centre(vers) < centre(de) && Object.values(b).some(x => /[NBR]/.test(x)) && Object.values(b).some(x => /[nbr]/.test(x))) t.push("B5");
  for (const c of pions(b, false)) {
    const av = attaquants(b, true, c).length, ap = attaquants(a, true, c);
    const plus = ap.length > av && ap.includes(vers);
    if (isole(b, c, false) && plus) t.push("F1");
    if (isole(b, c, false) && vers === c[0] + (+c[1] - 1) && /[NB]/.test(p)) t.push("F2");
    if (double(b, c, false) && plus) t.push("F3");
    if (arriere(b, c) && (plus || vers === c[0] + (+c[1] - 1) && /[NBRQ]/.test(p))) t.push("F4");
  }
  return [...new Set(t)];
}
(async () => {
  const sf = await ouvrir("milieu" + process.pid + Date.now());
  const examine = async (fen) => {
    const F = fen.split(" ")[1] === "w" ? fen : miroir(fen);
    const g = new Game(F); if (g.inCheck(g.turn)) return;
    const cle = F.split(" ")[0]; if (vu.has(cle)) return; vu.add(cle);
    const b = lire(F); if (!roi(b, false) || Object.keys(b).length < 10) return;
    if (MODE === "roi" && !roque(b)) return;
    const nPieces = Object.values(b).filter(p => /[nbrqNBRQ]/.test(p)).length;
    if (MODE === "net" && (nPieces > 8 || nPieces < 3)) return;
    const e = await sf.evaluer(F, 8); if (!e.best || e.mate || e.cp < 30 || e.cp > 800) return;
    const u = e.best; if (O.prise(F, u) || u.length > 4 || O.echec(F, [u])) return;
    let t = etiquettes(F, u);
    /* Ce que les Noirs joueraient si c'etait a eux (prophylaxie), et le zugzwang. */
    const N = passe(F); let menace = null;
    if (MODE !== "roi" && !new Game(N).inCheck(new Game(N).turn)) {
      const eN = await sf.evaluer(N, 8);
      if (eN.best && !eN.mate) {
        const G = joue(F, [u]), eG = await sf.evaluer(G.fen(), 8), apres = -eG.cp, si = -eN.cp;
        const w = eN.best, pw = lire(N)[w.slice(0, 2)];
        if (apres - si >= 120 && !lire(N)[w.slice(2, 4)] && !O.echec(N, [w])) {
          const ap = lire(G.fen()), illegal = !O.ucis(G.fen()).includes(w), garde = attaquants(ap, true, w.slice(2, 4)).includes(u.slice(2, 4));
          if (illegal || garde) { t.push(pw === "p" ? "P2" : "P1"); menace = w + " " + si + "/" + apres; }
        }
        if (!eG.mate && apres >= 150) {
          const Z = passe(G.fen()); if (!new Game(Z).inCheck(new Game(Z).turn)) { const eZ = await sf.evaluer(Z, 8); if (!eZ.mate && apres - eZ.cp >= 150) { t.push("Z"); menace = (menace || "") + " zug " + apres + "/" + eZ.cp; } }
        }
      }
    }
    if (MODE === "net") t = t.filter(x => x[0] !== "R");
    if (!t.length) return;
    const e2 = await sf.evaluer(F, 12); if (e2.best !== u || e2.cp < 40) return;
    const l = await sf.coups(Game, F, 9); if (l[0].uci !== u) return;
    const bons = l.filter(x => x.cp >= l[0].cp - 30), refus = l.find(x => x.cp < l[0].cp - 30), gap = refus ? l[0].cp - refus.cp : 999;
    if (bons.length > 4 || bons.some(x => O.prise(F, x.uci) || O.echec(F, [x.uci])) || gap < 60 || refus && refus.cp > bons[bons.length - 1].cp - 40) return;
    T.push({ t: t.join(" "), n: Object.keys(b).length, fen: F, sol: u, cp: l[0].cp, gap, deux: l[1].uci + ":" + l[1].cp, bons: l.filter(x => x.cp > l[0].cp - 30).length, menace });
    fs.writeFileSync(SORTIE, JSON.stringify(T));
  };
  /* Debuts de parties qui menent aux idees voulues (roques opposes, pion isole, chaine de pions, pions doubles...). */
  const DEBUTS = [
    "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7 f2f3 e8g8 d1d2 b8c6 e1c1",
    "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 g1f3 c7c5 c4d5 f6d5 e2e3 c5d4 e3d4 b8c6 f1d3 f8e7 e1g1 e8g8",
    "e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6 a2a3 c8d7",
    "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 e1g1 d7d6 c2c3 e8g8",
    "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 c4d5 e6d5 e2e3 e8g8 f1d3 b8d7 g1e2",
    "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1 b8c6 d4d5 c6e7",
    "e2e4 c7c5 g1f3 b8c6 f1b5 g7g6 b5c6 d7c6 e1g1 f8g7",
    "d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 a2a3 b4c3 b2c3 e8g8 e2e3 d7d6",
    "e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6 g1f3 b8d7",
    "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 d1c2 b8d7 e1c1",
    "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3",
    "e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5 d4b5 d7d6 c1g5 a7a6 b5a3 b7b5",
    "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 f1d3 d7d5 e4d5 c6d5 e1g1 f8e7",
    "d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7 e1g1 e8g8 b1c3 f6e4 c1d2"
  ].map(l => l.split(" "));
  while (Date.now() < fin) {
    let g = new Game(); const D = (MODE === "roi" ? [0, 3, 5, 9, 10, 1, 13].map(i => DEBUTS[i]) : DEBUTS)[Math.floor(al() * (MODE === "roi" ? 7 : DEBUTS.length))];
    for (const u of D) g.makeMove(g.moves().find(m => g.uci(m) === u));
    for (let k = D.length; k < 120 && Date.now() < fin; k++) {
      const M = g.moves(); if (!M.length || g.isDraw()) break;
      const f = g.fen();
      if (k > D.length + 1) { try { await examine(f); } catch (x) { } }
      let u;
      if (k < 6 ? al() < .5 : al() < .03) u = g.uci(M[Math.floor(al() * M.length)]);
      else { const e = await sf.evaluer(f, 2 + Math.floor(al() * 4)); u = e.best; if (Math.abs(e.cp) > 800 && k > 16) break; }
      const m = M.find(x => g.uci(x) === u); if (!m) break;
      g.makeMove(m);
    }
  }
  process.exit(0);
})();
