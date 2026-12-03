/* Table exacte : roi et tour (blancs) contre roi et pion (noirs), gain blanc ou
   non (2026-12-02). Le pion descend. Apres la dame, les Blancs gagnent s'ils la
   prennent tout de suite, ou par un echec suivi de la prise ou du mat ; toute
   autre promotion compte comme non gagnee. */
const t = require("./finales_tables.js");
const { F, R, D, ROI, rayons, voitTour, nom, num, I } = t, K = t.krk();
const DD = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const RAY = Array.from({ length: 64 }, (_, s) => rayons(s, []));
function dame(s, bl) { const o = []; for (const [dx, dy] of DD) for (let x = F(s) + dx, y = R(s) + dy; x >= 0 && x < 8 && y >= 0 && y < 8; x += dx, y += dy) { const q = y * 8 + x; o.push(q); if (bl.includes(q)) break; } return o; }
const attPion = (p, q) => R(q) === R(p) - 1 && Math.abs(F(q) - F(p)) === 1;
/* Blancs au trait, dame noire en q : prise sure qui mene a un gain roi et tour. */
function prend(wk, r, bk, q) {
  if (D(wk, q) === 1 && D(q, bk) > 1 && q !== bk && K.b[I(q, r, bk)] >= 0) return true;
  if (voitTour(r, q, [wk, bk])) { if (dame(q, [wk, r, bk]).includes(wk)) { /* prendre la dame qui donne echec suffit */ } if (K.b[I(wk, q, bk)] >= 0) return true; }
  return false;
}
function gainDame(wk, r, bk, q) {
  if (prend(wk, r, bk, q)) return true;
  if (dame(q, [wk, r, bk]).includes(wk)) return false;
  for (const x of rayons(r, [wk, bk, q])) {
    if (!voitTour(x, bk, [wk, q]) || dame(q, [wk, x, bk]).includes(wk)) continue;
    let bon = true;
    for (const c of ROI[bk]) { if (c === q || D(c, wk) < 2) continue; if (c === x) { bon = false; break; } if (voitTour(x, c, [wk, q])) continue; if (!prend(wk, x, c, q)) { bon = false; break; } }
    if (!bon) continue;
    for (const c of dame(q, [wk, x, bk])) { if (c === wk || c === bk) continue; if (c === x) { bon = false; break; } if (!voitTour(x, bk, [wk, c])) { if (!prend(wk, x, bk, c)) { bon = false; break; } } }
    if (bon) return true;
  }
  return false;
}
const memo = {};
function table(f) {
  if (memo[f]) return memo[f];
  const W = {}, B = {};
  for (let y = 1; y < 7; y++) {
    const p = y * 8 + f, w = W[p] = new Uint8Array(262144), b = B[p] = new Uint8Array(262144), bas = p - 8;
    /* ce que les Noirs obtiennent en poussant : fixe pour cette case */
    const pousse = (wk, r, bk) => {
      if (bas === wk || bas === r || bas === bk) return null;
      if (y === 1) return gainDame(wk, r, bk, bas);
      if (!W[bas][I(wk, r, bk)]) return false;
      const u = bas - 8; if (y === 6 && u !== wk && u !== r && u !== bk && !W[u][I(wk, r, bk)]) return false;
      return true;
    };
    const ok = (wk, r, bk) => wk !== r && wk !== p && r !== p && bk !== wk && bk !== r && bk !== p && D(wk, bk) > 1;
    for (let chg = true; chg;) {
      chg = false;
      for (let wk = 0; wk < 64; wk++) if (wk !== p) for (let r = 0; r < 64; r++) if (r !== p && r !== wk) for (let bk = 0; bk < 64; bk++) {
        if (!ok(wk, r, bk)) continue; const i = I(wk, r, bk);
        if (!b[i] && !attPion(p, wk) || !b[i]) {
          const ech = voitTour(r, bk, [wk, p]); let un = false, tout = true;
          if (!attPion(p, wk)) {
            for (const c of ROI[bk]) { if (c === p || D(c, wk) < 2) continue; if (c === r) { un = true; tout = false; break; } if (voitTour(r, c, [wk, p])) continue; un = true; if (!w[I(wk, r, c)]) { tout = false; break; } }
            if (tout && attPion(p, r)) { const g = voitTour(r, bk, [wk, p]); un = true; tout = false; }
            if (tout) {
              const z = pousse(wk, r, bk);
              if (z !== null && (!ech || !voitTour(r, bk, [wk, bas]))) { un = true; if (!z) tout = false; }
            }
            if (tout && (un || ech)) { b[i] = 1; chg = true; }
          }
        }
        if (!w[i] && !voitTour(r, bk, [wk, p])) {
          let g = false;
          for (const c of ROI[wk]) { if (c === r || D(c, bk) < 2 || attPion(p, c)) continue; if (c === p ? K.b[I(c, r, bk)] >= 0 : b[I(c, r, bk)]) { g = true; break; } }
          if (!g && !attPion(p, wk)) { const bl = [wk, p, bk]; for (const c of rayons(r, bl)) if (b[I(wk, c, bk)]) { g = true; break; } }
          if (!g && !attPion(p, wk) && voitTour(r, p, [wk, bk]) && K.b[I(wk, p, bk)] >= 0) g = true;
          if (g) { w[i] = 1; chg = true; }
        }
      }
    }
  }
  return (memo[f] = { W, B });
}
/* Coups blancs : [uci, gagne ?]. */
function coups(fen) {
  const m = {}; fen.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { m[c] = (7 - i) * 8 + x; x++; } } });
  const wk = m.K, r = m.R, bk = m.k, p = m.p, T = table(F(p)), o = [];
  for (const c of ROI[wk]) { if (c === r || D(c, bk) < 2 || attPion(p, c)) continue; o.push([nom(wk) + nom(c), c === p ? K.b[I(c, r, bk)] >= 0 : !!T.B[p][I(c, r, bk)]]); }
  if (!attPion(p, wk)) { for (const c of rayons(r, [wk, p, bk])) o.push([nom(r) + nom(c), !!T.B[p][I(wk, c, bk)]]); if (voitTour(r, p, [wk, bk])) o.push([nom(r) + nom(p), K.b[I(wk, p, bk)] >= 0]); }
  return o;
}
module.exports = { table, coups };
if (require.main === module) for (const f of process.argv.slice(2)) console.log(f, coups(f + " w").filter(x => x[1]).map(x => x[0]).join(" "));
