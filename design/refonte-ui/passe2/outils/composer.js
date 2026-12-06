/* Refonte UI, passe 2 (2026-12-06) : recomposer le symbole d'une medaille
   faite d'une piece et d'un petit dessin, pour essayer des regles de
   composition ou les deux ne se touchent JAMAIS. Outil de maquette : lit
   src/badges-medailles.json, n'ecrit rien dans le site.

   decouper(sym)  -> { cale, enfants[] } : les dessins de premier niveau.
   mesurer(...)   -> boite de l'encre de chaque dessin (unites du symbole),
                     par rendu sharp a U pixels par unite.
   composer(id, regle) -> nouveau symbole (chaine) + mesures. */
const sharp = require("sharp");
const U = 6, BORD = 44, PX = 2 * BORD * U;

function enfantsDe(corps) {
  const out = []; let i = 0;
  while (i < corps.length) {
    const a = corps.indexOf("<", i); if (a < 0) break;
    const m = /^<([a-zA-Z]+)/.exec(corps.slice(a)); if (!m) { i = a + 1; continue; }
    const nom = m[1];
    const finBalise = corps.indexOf(">", a);
    if (corps[finBalise - 1] === "/") { out.push(corps.slice(a, finBalise + 1)); i = finBalise + 1; continue; }
    let n = 0, j = a;
    for (; j < corps.length; j++) {
      if (corps.startsWith("<" + nom, j) && /[\s>]/.test(corps[j + nom.length + 1])) { const f = corps.indexOf(">", j); if (corps[f - 1] !== "/") n++; }
      else if (corps.startsWith("</" + nom + ">", j)) { n--; if (n === 0) { j += nom.length + 3; break; } }
    }
    out.push(corps.slice(a, j)); i = j;
  }
  return out;
}
function decouper(sym) {
  const m = /^<g data-cale="1" transform="([^"]*)">/.exec(sym);
  const corps = m ? sym.slice(m[0].length, sym.lastIndexOf("</g>")) : sym;
  return { cale: m ? m[1] : "", enfants: enfantsDe(corps) };
}
async function encre(svgCorps) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="${-BORD} ${-BORD} ${2 * BORD} ${2 * BORD}"><g style="color:#fff">${svgCorps.replace(/var\(--oeil\)/g, "#000").replace(/currentColor/g, "#fff")}</g></svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = new Uint8Array(PX * PX); let x0 = PX, y0 = PX, x1 = -1, y1 = -1, aire = 0;
  for (let k = 0; k < PX * PX; k++) if (data[k * 4 + 3] > 100 && data[k * 4] > 128) { m[k] = 1; aire++; const x = k % PX, y = (k / PX) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const u = v => v / U - BORD;
  return { m, aire: aire / (U * U), x0: u(x0), y0: u(y0), x1: u(x1 + 1), y1: u(y1 + 1), get w() { return this.x1 - this.x0; }, get h() { return this.y1 - this.y0; }, get cx() { return (this.x0 + this.x1) / 2; }, get cy() { return (this.y0 + this.y1) / 2; } };
}
function bords(m) { const l = []; for (let y = 1; y < PX - 1; y++) for (let x = 1; x < PX - 1; x++) { const k = y * PX + x; if (m[k] && (!m[k - 1] || !m[k + 1] || !m[k - PX] || !m[k + PX])) l.push([x, y]); } return l; }
function ecart(a, b) {
  for (let k = 0; k < a.length; k++) if (a[k] && b[k]) return 0;
  const A = bords(a), B = bords(b); let d = Infinity;
  for (let i = 0; i < A.length; i += 3) for (let j = 0; j < B.length; j += 3) { const v = (A[i][0] - B[j][0]) ** 2 + (A[i][1] - B[j][1]) ** 2; if (v < d) d = v; }
  return Math.sqrt(d) / U;
}
function rayonMax(m) { let r = 0; const c = PX / 2; for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) if (m[y * PX + x]) { const d = (x - c) ** 2 + (y - c) ** 2; if (d > r) r = d; } return Math.sqrt(r) / U; }

/* Lit une medaille : la piece (le plus grand dessin) et l'attribut (le reste). */
async function lire(sym) {
  const { cale, enfants } = decouper(sym);
  const dess = [];
  for (const e of enfants) { const c = `<g transform="${cale}">${e}</g>`; dess.push({ svg: c, b: await encre(c) }); }
  dess.sort((a, b) => b.b.aire - a.b.aire);
  const piece = dess[0], reste = dess.slice(1);
  let attr = null;
  if (reste.length) { const c = reste.map(d => d.svg).join(""); attr = { svg: c, b: await encre(c) }; }
  return { piece, attr, n: dess.length };
}
/* Pose un dessin dans une case (cx, cy, w, h) : mis a l'echelle pour y tenir,
   ancre au choix (centre par defaut ; "bas" = pose sur le bas de la case). */
function poser(d, c) {
  const k = Math.min(c.w / d.b.w, c.h / d.b.h) * (c.k || 1);
  const ty = c.ancre === "bas" ? c.cy + c.h / 2 - d.b.h * k / 2 : c.cy;
  return { k, svg: `<g transform="translate(${c.cx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(3)}) translate(${(-d.b.cx).toFixed(2)} ${(-d.b.cy).toFixed(2)})">${d.svg}</g>` };
}
module.exports = { decouper, encre, ecart, rayonMax, lire, poser, U, BORD, PX };
