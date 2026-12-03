/* Table exacte : roi, fou et pion de la colonne a (blancs) contre roi, gain ou
   nulle (2026-12-02). Prouve les deux exercices « Le fou et le bon coin ». */
const t = require("./finales_tables.js");
const { F, R, D, ROI, nom } = t, K = t.kpk();
const diag = (s, bl) => { const o = []; for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let x = F(s) + dx, y = R(s) + dy; x >= 0 && x < 8 && y >= 0 && y < 8; x += dx, y += dy) { const q = y * 8 + x; if (bl.includes(q)) break; o.push(q); } return o; };
const voit = (b, q, bl) => b !== q && Math.abs(F(b) - F(q)) === Math.abs(R(b) - R(q)) && diag(b, bl.filter(z => z !== q)).includes(q);
const ep = (p, k) => R(k) === R(p) + 1 && Math.abs(F(k) - F(p)) === 1;
function table(coul) {
  const B = [...Array(64).keys()].filter(s => ((F(s) + R(s)) & 1) === coul), ib = {}; B.forEach((s, i) => ib[s] = i);
  const id = (wk, b, p, bk) => ((wk * 32 + ib[b]) * 6 + (R(p) - 1)) * 64 + bk, N = 64 * 32 * 6 * 64, w = new Int8Array(N), bl = new Int8Array(N);
  for (let chg = true; chg;) {
    chg = false;
    for (let wk = 0; wk < 64; wk++) for (const b of B) for (let r = 1; r < 7; r++) {
      const p = r * 8; if (wk === b || wk === p || b === p) continue;
      for (let bk = 0; bk < 64; bk++) {
        if (bk === wk || bk === b || bk === p || D(wk, bk) < 2) continue; const i = id(wk, b, p, bk);
        if (!w[i] && !ep(p, bk) && !voit(b, bk, [wk, p])) {
          let g = ROI[wk].some(q => q !== p && q !== b && D(q, bk) > 1 && bl[id(q, b, p, bk)]);
          if (!g) g = diag(b, [wk, p, bk]).some(q => bl[id(wk, q, p, bk)]);
          if (!g) { const q = p + 8; if (q !== wk && q !== b && q !== bk) { if (R(q) === 7) g = !(D(q, bk) === 1 && D(q, wk) > 1 && !voit(b, q, [wk])); else { g = !!bl[id(wk, b, q, bk)]; const u = q + 8; if (!g && r === 1 && u !== wk && u !== b && u !== bk) g = !!bl[id(wk, b, u, bk)]; } } }
          if (g) { w[i] = 1; chg = true; }
        }
        if (!bl[i]) {
          let un = false, tout = true;
          for (const q of ROI[bk]) {
            if (D(q, wk) < 2) continue;
            if (q === b) { if (ep(p, q)) continue; un = true; if (!K.w[t.I(wk, p, q)]) { tout = false; break; } continue; }
            if (q === p) { if (voit(b, p, [wk])) continue; un = true; tout = false; break; }
            if (ep(p, q) || voit(b, q, [wk, p])) continue;
            un = true; if (!w[id(wk, b, p, q)]) { tout = false; break; }
          }
          if (un && tout || !un && (ep(p, bk) || voit(b, bk, [wk, p]))) { bl[i] = 1; chg = true; }
        }
      }
    }
  }
  return { id, w, bl };
}
const mir = s => (7 - R(s)) * 8 + F(s);
/* 19.5.1 : les Blancs attaquent ; 19.5.2 : ils defendent (miroir vertical). */
function prouver(n, ex, T) {
  const b = {}; ex.fen.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b[c] = (7 - i) * 8 + x; x++; } } });
  const att = n === "19.5.1", m = att ? s => s : mir, B = m(att ? b.B : b.b), tab = table((F(B) + R(B)) & 1);
  const wk = m(att ? b.K : b.k), p = m(att ? b.P : b.p), bk = m(att ? b.k : b.K), bons = [];
  if (att) {
    for (const q of ROI[wk]) if (q !== p && q !== B && D(q, bk) > 1 && tab.bl[tab.id(q, B, p, bk)]) bons.push(nom(wk) + nom(q));
    for (const q of diag(B, [wk, p, bk])) if (tab.bl[tab.id(wk, q, p, bk)]) bons.push(nom(B) + nom(q));
    if (tab.bl[tab.id(wk, B, p + 8, bk)]) bons.push(nom(p) + nom(p + 8));
  } else for (const q of ROI[bk]) { if (D(q, wk) < 2 || ep(p, q) || voit(B, q, [wk, p])) continue; if (!tab.w[tab.id(wk, B, p, q)]) bons.push(nom(mir(bk)) + nom(mir(q))); }
  T(n + " un seul coup (table exacte)", bons.join() === ex.sol.join(), bons.join());
  return (att ? "seul coup qui gagne" : "seul coup qui sauve la nulle") + ", table exacte";
}
module.exports = { table, prouver };
