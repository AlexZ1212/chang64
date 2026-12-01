/* Verification automatique de chang64.
   Lancement : node tests/check_coach_mat2_vitesse.js

   Ce que ce test garde (2026-12-01, chantier 14) : la recherche de mat du
   coach de relecture (coach.js : matsEn1, matsEn2, forceMat) a ete
   accelereee SANS changer ce qu'elle trouve. Elle prenait jusqu'a 1,2 a
   1,8 s sur certaines positions : pour savoir s'il reste un mat en 1, elle
   dressait la liste complete des coups adverses apres CHAQUE coup, alors
   qu'un coup qui ne donne pas echec ne peut pas mater. Desormais l'echec est
   teste d'abord (peu couteux), la liste seulement s'il y a echec.

   La preuve : sur un lot fixe de positions (exercices de la banque, tous les
   mats en 2 compris, et positions de milieu de partie tirees d'une graine
   fixe), l'ANCIEN code (recopie tel quel ci-dessous) et le nouveau rendent
   exactement les memes coups, dans le meme ordre, pour matsEn1, matsEn2 et
   forceMat(.,1) et forceMat(.,2). Les durees sont affichees ; le nouveau
   code doit etre plus rapide au total et sur la position la plus lente. */
const path = require("path"), fs = require("fs");
const { Game } = require(path.join(__dirname, "..", "engine.js"));
const COACH = require(path.join(__dirname, "..", "coach.js"));
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + JSON.stringify(d) : "")); } };

/* ---- L'ancien code, recopie de coach.js avant le 01/12 (ne pas modifier). ---- */
const ANCIEN = (function () {
  const estMat = g => g.moves().length === 0 && g.inCheck();
  function matsEn1(g) {
    const out = [];
    for (const m of g.moves()) { g.makeMove(m); const fin = estMat(g); g.undoMove(); if (fin) out.push(m); }
    return out;
  }
  function forceMat(g, n) {
    if (n <= 0) return false;
    for (const m of g.moves()) {
      g.makeMove(m);
      const rep = g.moves(); let ok;
      if (!rep.length) ok = g.inCheck();
      else if (n === 1) ok = false;
      else { ok = true; for (const r of rep) { g.makeMove(r); const s = forceMat(g, n - 1); g.undoMove(); if (!s) { ok = false; break; } } }
      g.undoMove();
      if (ok) return true;
    }
    return false;
  }
  function matsEn2(g) {
    const out = [];
    for (const m of g.moves()) {
      g.makeMove(m);
      const rep = g.moves(); let ok = rep.length > 0;
      if (ok) for (const r of rep) { g.makeMove(r); const s = forceMat(g, 1); g.undoMove(); if (!s) { ok = false; break; } }
      g.undoMove();
      if (ok) out.push(m);
    }
    return out;
  }
  return { matsEn1, matsEn2, forceMat };
})();

/* ---- Le lot de positions. ---- */
const uci = m => { const f = s => "abcdefgh"[s & 7] + (8 - (s >> 4)); return f(m.from) + f(m.to) + (m.promo ? "nbrq"[(m.promo & 7) - 2] || "q" : ""); };
const fens = [];
{
  const dir = path.join(__dirname, "..", "banque");
  const tranches = fs.readdirSync(dir).filter(f => /^tranche-\d+\.json$/.test(f)).sort();
  for (const f of tranches) {
    const l = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    /* Tous les mats en 2 de la tranche (25 au plus), et un exercice sur 1500 pour le reste. */
    let m2 = 0;
    l.forEach((p, i) => {
      if (p.type === "mate" && p.n === 2 && m2 < 25) { m2++; fens.push(p.fen); }
      else if (i % 1500 === 0) fens.push(p.fen);
    });
  }
}
const nBanque = fens.length;
{
  /* Milieux de partie : parties au hasard d'une graine fixe, une position tous les 6 demi-coups
     a partir du 10e (les captures et les echecs sont preferes, pour avoir des positions vives). */
  let graine = 20261201;
  const hasard = n => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine % n; };
  for (let partie = 0; partie < 25; partie++) {
    const g = new Game();
    for (let ply = 0; ply < 70; ply++) {
      const l = g.moves();
      if (!l.length) break;
      const vifs = l.filter(m => m.captured);
      const m = vifs.length && hasard(3) === 0 ? vifs[hasard(vifs.length)] : l[hasard(l.length)];
      g.makeMove(m);
      if (ply >= 10 && ply % 6 === 0) fens.push(g.fen());
    }
  }
}
console.log("--- " + fens.length + " positions : " + nBanque + " de la banque, " + (fens.length - nBanque) + " de milieu de partie ---");

const chrono = f => { const t0 = process.hrtime.bigint(); const r = f(); return [r, Number(process.hrtime.bigint() - t0) / 1e6]; };
let tA = 0, tN = 0, pireA = [0, ""], pireN = [0, ""], diff = [], nMat2 = 0;
for (const fen of fens) {
  const g = new Game(fen);
  const [a, da] = chrono(() => ({ m1: ANCIEN.matsEn1(g).map(uci), m2: ANCIEN.matsEn2(g).map(uci), f1: ANCIEN.forceMat(g, 1), f2: ANCIEN.forceMat(g, 2) }));
  const [b, db] = chrono(() => ({ m1: COACH.matsEn1(g).map(uci), m2: COACH.matsEn2(g).map(uci), f1: COACH.forceMat(g, 1), f2: COACH.forceMat(g, 2) }));
  if (g.fen() !== fen) diff.push({ fen, pb: "position changee apres la recherche" });
  if (JSON.stringify(a) !== JSON.stringify(b)) diff.push({ fen, ancien: a, nouveau: b });
  if (a.m2.length) nMat2++;
  tA += da; tN += db;
  if (da > pireA[0]) pireA = [da, fen];
  if (db > pireN[0]) pireN = [db, fen];
}
console.log("    positions avec un mat en 2 : " + nMat2);
console.log("    ancien code : " + Math.round(tA) + " ms au total, " + Math.round(pireA[0]) + " ms pour la plus lente (" + pireA[1] + ")");
console.log("    nouveau     : " + Math.round(tN) + " ms au total, " + Math.round(pireN[0]) + " ms pour la plus lente (" + pireN[1] + ")");
console.log("    gain : x" + (tA / tN).toFixed(1) + " au total");

console.log("--- Memes resultats ---");
T("le lot contient des mats en 2 (au moins 100)", nMat2 >= 100, nMat2);
T("matsEn1, matsEn2, forceMat(1) et forceMat(2) identiques a l'ancien code sur les " + fens.length + " positions", diff.length === 0, diff.slice(0, 3));

console.log("--- Plus rapide ---");
T("plus rapide au total (au moins 3 fois)", tA >= 3 * tN, { ancien: Math.round(tA), nouveau: Math.round(tN) });
T("la position la plus lente l'est moins qu'avant (au moins 3 fois)", pireA[0] >= 3 * pireN[0], { ancien: Math.round(pireA[0]), nouveau: Math.round(pireN[0]) });

console.log("\n" + ok + " OK, " + ko + " FAIL");
process.exit(ko ? 1 : 0);
