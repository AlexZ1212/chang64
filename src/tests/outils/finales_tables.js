/* Tables exactes pour trois pieces (2026-12-02), sans moteur d'analyse :
   - KRK : roi et tour blancs contre roi noir, nombre de demi-coups avant le mat ;
   - KPK : roi et pion blancs contre roi noir, gain ou nulle.
   Cases 0..63, a1 = 0, h8 = 63. Servent a prouver les exercices des chapitres
   « Mater avec une tour » et « Le roi et ses pions ». */
const F = s => s & 7, R = s => s >> 3, D = (a, b) => Math.max(Math.abs(F(a) - F(b)), Math.abs(R(a) - R(b)));
const nom = s => "abcdefgh"[F(s)] + (R(s) + 1), num = n => n.charCodeAt(0) - 97 + 8 * (n[1] - 1);
const ROI = Array.from({ length: 64 }, (_, s) => Array.from({ length: 64 }, (_, t) => t).filter(t => D(s, t) === 1));
function rayons(s, bloc) {
  const o = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let x = F(s) + dx, y = R(s) + dy; x >= 0 && x < 8 && y >= 0 && y < 8; x += dx, y += dy) { const t = y * 8 + x; if (bloc.includes(t)) break; o.push(t); }
  return o;
}
const voitTour = (r, t, bloc) => r !== t && (F(r) === F(t) || R(r) === R(t)) && rayons(r, bloc.filter(b => b !== t)).includes(t);
const I = (a, b, c) => a * 4096 + b * 64 + c;
let _krk, _kpk;
function krk() {
  if (_krk) return _krk;
  /* w[wk,wr,bk] : demi-coups avant le mat, Blancs au trait ; b : idem Noirs au trait. -1 : pas gagne, -2 : illegal */
  const w = new Int16Array(262144).fill(-1), b = new Int16Array(262144).fill(-1), rep = [];
  for (let wk = 0; wk < 64; wk++) for (let wr = 0; wr < 64; wr++) for (let bk = 0; bk < 64; bk++) {
    const i = I(wk, wr, bk);
    if (wk === wr || wr === bk || wk === bk || D(wk, bk) < 2) { w[i] = b[i] = -2; continue; }
    if (voitTour(wr, bk, [wk])) w[i] = -2;
    const l = []; let prise = false;
    for (const t of ROI[bk]) {
      if (D(t, wk) < 2) continue;
      if (t === wr) { prise = true; continue; }
      if (voitTour(wr, t, [wk])) continue;
      l.push(t);
    }
    rep[i] = prise ? null : l;
    if (!prise && !l.length && voitTour(wr, bk, [wk])) b[i] = 0;
  }
  for (let n = 1; n < 40; n++) {
    let chg = false;
    for (let i = 0; i < 262144; i++) if (w[i] === -1) {
      const wk = i >> 12, wr = (i >> 6) & 63, bk = i & 63; let best = -1;
      for (const t of ROI[wk]) if (t !== wr) { const v = b[I(t, wr, bk)]; if (v >= 0 && (best < 0 || v < best)) best = v; }
      for (const t of rayons(wr, [wk, bk])) { const v = b[I(wk, t, bk)]; if (v >= 0 && (best < 0 || v < best)) best = v; }
      if (best >= 0 && best === 2 * n - 2) { w[i] = best + 1; chg = true; }
    }
    for (let i = 0; i < 262144; i++) if (b[i] === -1 && rep[i] && rep[i].length) {
      const wk = i >> 12, wr = (i >> 6) & 63; let pire = 0;
      for (const t of rep[i]) { const v = w[I(wk, wr, t)]; if (v < 0) { pire = -1; break; } if (v > pire) pire = v; }
      if (pire > 0) { b[i] = pire + 1; chg = true; }
    }
    if (!chg) break;
  }
  return (_krk = { w, b, rep });
}
/* Coups blancs d'une position KRK : [{uci, n}] ; n demi-coups avant le mat apres ce coup, -1 : le gain est perdu. */
function coupsKRK(wk, wr, bk) {
  const T = krk(), o = [];
  for (const t of ROI[wk]) if (t !== wr && D(t, bk) > 1) o.push({ uci: nom(wk) + nom(t), n: T.b[I(t, wr, bk)] });
  for (const t of rayons(wr, [wk, bk])) o.push({ uci: nom(wr) + nom(t), n: T.b[I(wk, t, bk)] });
  return o.sort((a, c) => (a.n < 0 ? 999 : a.n) - (c.n < 0 ? 999 : c.n));
}
function kpk() {
  if (_kpk) return _kpk;
  /* gain (1) ou nulle (0) ; pion blanc rangees 2 a 7 */
  const w = new Int8Array(262144), b = new Int8Array(262144);
  const ill = (wk, p, bk) => wk === p || p === bk || wk === bk || D(wk, bk) < 2 || R(p) < 1 || R(p) > 6;
  const echecPion = (p, k) => R(k) === R(p) + 1 && Math.abs(F(k) - F(p)) === 1;
  for (let c = true; c;) {
    c = false;
    for (let wk = 0; wk < 64; wk++) for (let p = 8; p < 56; p++) for (let bk = 0; bk < 64; bk++) {
      if (ill(wk, p, bk)) continue; const i = I(wk, p, bk);
      if (!w[i] && !echecPion(p, bk)) {
        let g = ROI[wk].some(t => t !== p && D(t, bk) > 1 && b[I(t, p, bk)]);
        const t = p + 8;
        if (!g && t !== wk && t !== bk) {
          if (R(t) === 7) {
            /* promotion : la dame ou la tour n'est pas prise (la tour evite un pat) */
            g = !(D(t, bk) === 1 && D(t, wk) > 1);
          } else { g = !!b[I(wk, t, bk)]; const u = t + 8; if (!g && R(p) === 1 && u !== wk && u !== bk) g = !!b[I(wk, u, bk)]; }
        }
        if (g) { w[i] = 1; c = true; }
      }
      if (!b[i]) {
        const l = ROI[bk].filter(t => D(t, wk) > 1 && !(echecPion(p, t)));
        if (l.length ? l.every(t => t !== p && w[I(wk, p, t)]) : false) { b[i] = 1; c = true; }
      }
    }
  }
  return (_kpk = { w, b });
}
function coupsKPK(wk, p, bk) {
  const T = kpk(), o = [];
  for (const t of ROI[wk]) if (t !== p && D(t, bk) > 1) o.push({ uci: nom(wk) + nom(t), g: T.b[I(t, p, bk)] });
  const t = p + 8;
  if (t !== wk && t !== bk) {
    if (R(t) === 7) o.push({ uci: nom(p) + nom(t) + "q", g: D(t, bk) === 1 && D(t, wk) > 1 ? 0 : 1 });
    else { o.push({ uci: nom(p) + nom(t), g: T.b[I(wk, t, bk)] }); const u = t + 8; if (R(p) === 1 && u !== wk && u !== bk) o.push({ uci: nom(p) + nom(u), g: T.b[I(wk, u, bk)] }); }
  }
  return o;
}
function fen(m, trait) {
  let s = "";
  for (let r = 7; r >= 0; r--) { let v = 0; for (let f = 0; f < 8; f++) { const p = m[r * 8 + f]; if (p) { if (v) s += v; v = 0; s += p; } else v++; } if (v) s += v; if (r) s += "/"; }
  return s + " " + (trait || "w") + " - - 0 1";
}
module.exports = { F, R, D, nom, num, ROI, rayons, krk, kpk, coupsKRK, coupsKPK, fen, I, voitTour };
