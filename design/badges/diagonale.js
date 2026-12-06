/* Medailles a deux dessins : la regle « en diagonale, avec un vrai vide »
   (refonte UI, lot 3, 2026-12-06 ; choix d'Alexandre sur la planche 3 de la
   passe 2 : « les formes entrent les unes dans les autres »).

   Une medaille qui porte un petit dessin (data-accent) se compose ainsi, dans
   le repere du symbole (boite de 48 centree) :
   - le sujet (la piece, le robot, l'elephant...) tient dans la case du bas a
     gauche, pose sur le bas de sa case ; un sujet plus large que haut a une
     case plus large (33 au lieu de 27) ;
   - le petit dessin tient dans la case du haut a droite, centre ;
   - les deux ne se touchent jamais : au moins VIDE unites entre leurs encres
     (ce que le masque de la medaille grave). Si le vide manque, le sujet
     rapetisse par pas de 6 %, toujours pose en bas ;
   - l'ensemble est recentre sur son encre : le dessin nu, tel que les pictos
     des cartes le reprennent (pictos_build.js), est centre dans sa boite ;
   - le calage de la medaille ronde (data-cale) ne fait plus que grandir le
     tout, comme avant : le point le plus loin du centre va a 26,5 unites,
     sans jamais passer sur l'anneau interieur.

   Avant, le petit dessin glissait vers le sujet le long de la diagonale
   jusqu'a 1,8 unite de lui (ajuster.js, rapprocher) : il venait se loger dans
   les creux de la piece.

   composer(sym) rend { s, ... mesures } ; un symbole sans petit dessin est
   rendu tel quel. La fonction est stable : recomposer un symbole deja
   compose rend la meme chaine. */
const path = require("path");
let sharp; try { sharp = require("sharp"); } catch (e) { sharp = require(path.join(__dirname, "..", "..", "src", "node_modules", "sharp")); }
const U = 8, BORD = 40, PX = 2 * BORD * U;
const VIDE = 2.6, PAS = .94;
/* Un sujet plus large que haut (la coupe, le livre, le mouton, l'elephant) passe sous le
   petit dessin : sa case s'elargit vers la droite, le bord gauche ne bouge pas (choix B
   d'Alexandre, planche 16 : dans la case d'une piece, ces dessins devenaient trop petits).
   composer(sym, { large: false }) rend la regle sans cette case, pour comparer. */
const LARGE = { ratio: 1.1, w: 33 };
const CASE_SUJET = { cx: -7, bas: 23, w: 27, h: 34 }, CASE_ACCENT = { cx: 12.5, cy: -12.5, w: 17, h: 17 };
/* Le calage de la medaille ronde : memes valeurs qu'ajuster.js. */
const CIBLE = 26.5, RMAX = 42.3 / 1.45, MAXI = 1.7;
const n2 = x => (Math.round(x * 100) / 100).toFixed(2), n3 = x => (Math.round(x * 1000) / 1000).toFixed(3);

/* L'encre d'un dessin, telle que le masque de la medaille la voit : blanc =
   grave, noir (jours, contours des pieces) = rien. */
async function encre(corps) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="${-BORD} ${-BORD} ${2 * BORD} ${2 * BORD}"><g style="color:#fff">${corps.replace(/var\(--oeil\)/g, "#000").replace(/currentColor/g, "#fff")}</g></svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = new Uint8Array(PX * PX); let x0 = PX, y0 = PX, x1 = -1, y1 = -1;
  for (let k = 0; k < PX * PX; k++) if (data[k * 4 + 3] > 100 && data[k * 4] > 128) { m[k] = 1; const x = k % PX, y = (k / PX) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error("dessin sans encre");
  const u = v => v / U - BORD;
  const b = { m, x0: u(x0), y0: u(y0), x1: u(x1 + 1), y1: u(y1 + 1) };
  b.w = b.x1 - b.x0; b.h = b.y1 - b.y0; b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2;
  return b;
}
const bords = m => { const l = []; for (let y = 1; y < PX - 1; y++) for (let x = 1; x < PX - 1; x++) { const k = y * PX + x; if (m[k] && (!m[k - 1] || !m[k + 1] || !m[k - PX] || !m[k + PX])) l.push([x, y]); } return l; };
/* Le plus petit vide entre deux encres, en unites (0 si elles se recouvrent). */
function ecart(a, b) {
  for (let k = 0; k < a.length; k++) if (a[k] && b[k]) return 0;
  const A = bords(a), B = bords(b); let d = Infinity;
  /* Tous les points du bord : en sauter un sur deux manquait tout un cote d'une forme (les points sont ranges ligne par ligne). */
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) { const v = (A[i][0] - B[j][0]) ** 2 + (A[i][1] - B[j][1]) ** 2; if (v < d) d = v; }
  return Math.sqrt(d) / U;
}
/* Le point d'encre le plus loin de l'origine, en unites. */
function rayon(m) { let r = 0; const c = PX / 2; for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) if (m[y * PX + x]) { const d = (x + .5 - c) ** 2 + (y + .5 - c) ** 2; if (d > r) r = d; } return Math.sqrt(r) / U; }

/* La fin du groupe ouvert en i (balises imbriquees). */
function finGroupe(s, i) {
  let n = 0;
  const re = /<(\/?)g\b[^>]*?(\/?)>/g; re.lastIndex = i; let t;
  while ((t = re.exec(s))) { if (t[2] === "/") continue; n += t[1] ? -1 : 1; if (n === 0) return re.lastIndex; }
  throw new Error("groupe non ferme");
}
/* Separe un symbole : le sujet (tout sauf le petit dessin) et le petit dessin
   (le contenu du groupe data-accent, sans la place qu'il occupait). Le calage
   de la medaille et, s'il existe, l'enrobage du sujet pose par cette regle
   sont retires : on repart toujours du dessin d'origine. */
function separer(sym) {
  let s = sym.replace(/^<g data-cale="1"[^>]*>([\s\S]*)<\/g>$/, "$1");
  const a = s.search(/<g data-accent="1"/);
  if (a < 0) return null;
  const f = finGroupe(s, a), ouv = s.indexOf(">", a) + 1;
  const accent = s.slice(ouv, f - 4);
  let sujet = s.slice(0, a) + s.slice(f);
  const m = /^<g data-sujet="1"[^>]*>([\s\S]*)<\/g>$/.exec(sujet);
  if (m) sujet = m[1];
  return { sujet, accent };
}
const place = (d, k, x, y) => `translate(${n2(x)} ${n2(y)}) scale(${n3(k)}) translate(${n2(-d.cx)} ${n2(-d.cy)})`;

async function composer(sym, o) {
  const p = separer(sym);
  if (!p) return { s: sym, compose: false };
  const S = await encre(p.sujet), A = await encre(p.accent);
  /* Le petit dessin : le plus grand qui tienne dans sa case, centre. */
  const ka = Math.min(CASE_ACCENT.w / A.w, CASE_ACCENT.h / A.h);
  const ta = place(A, ka, CASE_ACCENT.cx, CASE_ACCENT.cy);
  const accent = `<g transform="${ta}">${p.accent}</g>`, EA = await encre(accent);
  /* Le sujet : le plus grand qui tienne dans sa case, pose en bas ; il rapetisse tant que le vide manque. */
  const large = !(o && o.large === false) && S.w / S.h > LARGE.ratio, cw = large ? LARGE.w : CASE_SUJET.w, ccx = CASE_SUJET.cx - CASE_SUJET.w / 2 + cw / 2;
  let ks = Math.min(cw / S.w, CASE_SUJET.h / S.h), ts, sujet, ES, e, tours = 0;
  for (; ; tours++) {
    ts = place(S, ks, ccx, CASE_SUJET.bas - S.h * ks / 2);
    sujet = `<g transform="${ts}">${p.sujet}</g>`; ES = await encre(sujet);
    e = ecart(ES.m, EA.m);
    if (e >= VIDE || tours >= 14) break;
    ks *= PAS;
  }
  if (e < VIDE) throw new Error("vide impossible a tenir (" + e.toFixed(2) + ")");
  /* Recentrer l'ensemble sur son encre, puis caler pour la medaille ronde. */
  const T = await encre(sujet + accent), dx = -T.cx, dy = -T.cy;
  const decale = (d, k, x, y) => place(d, k, x + dx, y + dy);
  const tS = decale(S, ks, ccx, CASE_SUJET.bas - S.h * ks / 2), tA = decale(A, ka, CASE_ACCENT.cx, CASE_ACCENT.cy);
  const nu = `<g data-sujet="1" transform="${tS}">${p.sujet}</g><g data-accent="1" transform="${tA}">${p.accent}</g>`;
  const N = await encre(nu), r = rayon(N.m);
  let k = Math.min(RMAX / r, MAXI, Math.max(1, CIBLE / r));
  /* Pres de l'anneau, on remesure le dessin cale lui-meme. */
  for (let i = 0; i < 4; i++) { const f = rayon((await encre(`<g transform="scale(${n3(k)})">${nu}</g>`)).m); if (f <= RMAX) break; k *= RMAX / f * .999; }
  const s = `<g data-cale="1" transform="scale(${n3(k)}) translate(0.00 0.00)">${nu}</g>`;
  const F = await encre(s), ES2 = await encre(`<g transform="scale(${n3(k)})"><g transform="${tS}">${p.sujet}</g></g>`), EA2 = await encre(`<g transform="scale(${n3(k)})"><g transform="${tA}">${p.accent}</g></g>`);
  return { s, compose: true, large, vide: ecart(ES2.m, EA2.m), videNu: e, tours, cale: k, rayon: rayon(F.m), sujet: { w: ES2.w, h: ES2.h }, accent: { w: EA2.w, h: EA2.h }, nu: { x0: N.x0, x1: N.x1, y0: N.y0, y1: N.y1 } };
}
/* Mesure d'un symbole tel qu'il est (avant la regle) : vide entre le sujet et le petit dessin, rayon. */
async function mesurer(sym) {
  const m = /^<g data-cale="1" transform="([^"]*)">/.exec(sym), cale = m ? m[1] : "";
  const s = sym.replace(/^<g data-cale="1"[^>]*>([\s\S]*)<\/g>$/, "$1");
  const a = s.search(/<g data-accent="1"/);
  if (a < 0) return null;
  const f = finGroupe(s, a);
  const ES = await encre(`<g transform="${cale}">${s.slice(0, a) + s.slice(f)}</g>`), EA = await encre(`<g transform="${cale}">${s.slice(a, f)}</g>`), T = await encre(sym);
  return { vide: ecart(ES.m, EA.m), rayon: rayon(T.m), sujet: { w: ES.w, h: ES.h }, accent: { w: EA.w, h: EA.h } };
}
module.exports = { composer, mesurer, separer, encre, ecart, rayon, VIDE, CASE_SUJET, CASE_ACCENT, CIBLE, RMAX };
