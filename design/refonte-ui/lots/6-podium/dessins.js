/* Refonte UI, lot « podium » (2026-12-06) : des dessins pour les trois
   medailles du podium des tournois. Aujourd'hui les trois reprennent le dessin
   « 1-0 » de la medaille mp_victoire, repeint en or, argent et bronze
   (tnMetaux, src/tournoi_ecrans.js).

     node design/refonte-ui/lots/6-podium/dessins.js
       -> ecrit dessins.json : { A: { titre, or, argent, bronze, mesures }, ... }

   Rien ici ne touche au site : ce sont des propositions, montrees a Alexandre
   sur la planche 27 avant tout code.

   Les sources, toutes deja dans le site :
   - les chiffres 1, 2 et 3 : JetBrains Mono 700, la police du « 64 » du logo,
     repris des dessins deja vectorises de src/badges-medailles.json (le 1 de
     mp_victoire, le 3 et le 2 de cad_blitz) et ramenes a la meme taille ;
   - le roi, la dame, la tour : les pieces d'Alexandre (src/pieces_browser.js),
     avec leurs contours (design/badges/contours.js) ;
   - la coupe : celle des medailles de tournoi (tn_10).

   Le calage est celui de design/badges/ajuster.js : le dessin est centre sur
   sa boite, puis agrandi jusqu'a ce que son point le plus loin du centre
   atteigne 23,5 (sur une boite de 48), sans jamais passer sur l'anneau.
   Dans une meme proposition, les trois chiffres ont la meme taille. La piece
   avec son rang en petit dessin suit la regle du lot 3 (diagonale.js).

   Essaye puis ecarte : le chiffre dans le laurier des medailles days_1000 et
   defi_52. Le laurier va deja jusqu'a l'anneau ; pour laisser un vrai vide
   autour du chiffre il faut le reduire a 7 points de haut sur une medaille de
   56, illisible sur telephone. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const sharp = require(path.join(process.env.NODE_PATH || path.join(RACINE, "src", "node_modules"), "sharp"));
const { TRAIT, sansContours } = require(path.join(RACINE, "design", "badges", "contours.js"));
const { composer } = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const MED = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "badges-medailles.json"), "utf8"));

/* ---------- Les sources ---------- */
const chemin = id => MED[id][1].match(/<path fill="currentColor" d="([^"]+)"/)[1];
const contours = d => d.match(/M[^Z]*Z/g);
/* Le « 1 » de « 1-0 » est a la taille 21, pose sur la ligne 8 ; le « 3 » et le « 2 » de « 3+2 » a la taille 20, sur la ligne 7,5.
   On ramene les trois a la taille 20, ligne de base en 0 : le chiffre monte jusqu'a -14,6 (hauteur des capitales). */
const UN = `<path d="${contours(chemin("mp_victoire"))[0]}" transform="scale(${(20 / 21).toFixed(5)}) translate(0 -8)"/>`;
const c32 = contours(chemin("cad_blitz"));
const TROIS = `<path d="${c32[0]}" transform="translate(0 -7.5)"/>`;
const DEUX = `<path d="${c32[c32.length - 1]}" transform="translate(0 -7.5)"/>`;
const CHIFFRE = { or: UN, argent: DEUX, bronze: TROIS };
const HAUT = 14.6;   // hauteur d'un chiffre a la taille 20

const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(RACINE, "src", "pieces_browser.js"), "utf8").replace(/^const PIECES=/m, "PIECES="), ctx);
const formes = l => l.map(f => {
  const a = Object.entries(f).filter(([k]) => !["t", "fixe", "sw"].includes(k)).map(([k, v]) => `${k}="${v}"`).join(" ");
  return f.fixe ? `<${f.t || "path"} ${a} style="fill:var(--oeil);stroke:none"/>` : `<${f.t || "path"} ${a}/>`;
}).join("");
const P = l => `<g fill="currentColor"${TRAIT} transform="translate(-24 -24) scale(1.0667)">${formes(ctx.PIECES[l])}</g>`;
const COUPE = MED.tn_10[1].match(/<g fill="currentColor" transform=" translate\(-24 -24\) scale\(\.1875\)">[\s\S]*?<\/g>/)[0];

/* ---------- La mesure : les pixels pleins, comme ajuster.js ---------- */
const PX = 8, T = 48 * PX, RAYON = 23.5, RMAX = 42.3 / 1.45;
async function boite(m) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T * 2}" height="${T * 2}" viewBox="-48 -48 96 96" style="color:#000">${sansContours(m).replace(/var\(--oeil\)/g, "#000")}</svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const N = T * 2; let x0 = N, y0 = N, x1 = -1, y1 = -1; const pts = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (data[(y * N + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; pts.push(x, y); }
  const u = v => v / PX - 48;
  const b = { x0: u(x0), x1: u(x1 + 1), y0: u(y0), y1: u(y1 + 1) };
  b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2;
  b.rayon = (cx, cy) => { let r = 0; for (let i = 0; i < pts.length; i += 2) { const d = Math.hypot(u(pts[i] + .5) - cx, u(pts[i + 1] + .5) - cy); if (d > r) r = d; } return r; };
  return b;
}
const f2 = v => (Math.round(v * 100) / 100).toFixed(2), f3 = v => (Math.round(v * 1000) / 1000).toFixed(3);
/* Le dessin cale : centre (cx, cy) ramene en 0, puis agrandi de k. */
const cale = (m, k, cx, cy) => `<g data-cale="1" transform="scale(${f3(k)}) translate(${f2(-cx)} ${f2(-cy)})">${m}</g>`;
const facteur = r => Math.min(RMAX / r, 1.7, Math.max(1, RAYON / r));
/* Ce que la medaille grave, une fois cale : boite, centre, point le plus loin. */
async function releve(m) {
  const b = await boite(m);
  return { large: +f2(b.x1 - b.x0), haut: +f2(b.y1 - b.y0), centre: [+f2(b.cx), +f2(b.cy)], loin: +f2(b.rayon(0, 0)) };
}

/* ---------- Les propositions ---------- */
const METAUX = ["or", "argent", "bronze"];
/* Un chiffre a la hauteur voulue : centre en largeur sur ses pixels, en hauteur sur le milieu des capitales (les trois chiffres restent sur la meme ligne). */
async function chiffre(metal, haut, x, y, attrs) {
  const k = haut / HAUT, g = CHIFFRE[metal], b = await boite(`<g fill="currentColor">${g}</g>`);
  return `<g ${attrs || 'fill="currentColor"'} transform="translate(${f2(x)} ${f2(y)}) scale(${f3(k)}) translate(${f2(-b.cx)} ${f2(HAUT / 2)})">${g}</g>`;
}
async function propositions() {
  const R = {};
  /* A. Le rang, seul : un grand chiffre. Les trois a la meme taille : la plus grande que les trois supportent. */
  {
    const brut = {}; let k = 9;
    for (const m of METAUX) { brut[m] = await chiffre(m, HAUT, 0, 0); const b = await boite(brut[m]); k = Math.min(k, RAYON / b.rayon(0, 0)); }
    k = Math.min(k, 1.9);
    R.A = { titre: "Le rang", sous: "Un grand chiffre : 1, 2, 3." };
    for (const m of METAUX) R.A[m] = cale(brut[m], k, 0, 0);
  }
  /* B. La coupe des tournois, le rang creuse dedans. Les trois coupes a la meme taille. */
  {
    R.B = { titre: "La coupe et le rang", sous: "La coupe des médailles de tournoi, le chiffre creusé dedans." };
    const bc = await boite(COUPE), k = facteur(bc.rayon(bc.cx, bc.cy));
    /* Le bol de la coupe (Phosphor, repere 256) va de y = 40 a y = 190 environ, soit -16,5 a 11,6 : le chiffre se pose au milieu du bol. */
    for (const m of METAUX) R.B[m] = cale(COUPE + await chiffre(m, 13.5, 0, -6.2, 'fill="var(--oeil)"'), k, bc.cx, bc.cy);
  }
  /* C. Roi, dame, tour : les pieces du site. */
  const PIECE = { or: "k", argent: "q", bronze: "r" };
  {
    R.C = { titre: "Roi, dame, tour", sous: "Le roi pour le premier, la dame pour le deuxième, la tour pour le troisième." };
    for (const m of METAUX) { const s = P(PIECE[m]), b = await boite(s); R.C[m] = cale(s, facteur(b.rayon(b.cx, b.cy)), b.cx, b.cy); }
  }
  /* D. La piece, et son rang en petit dessin : la regle « en diagonale, avec un vrai vide » du lot 3 (design/badges/diagonale.js). */
  {
    R.D = { titre: "La pièce et son rang", sous: "La pièce en bas à gauche, le chiffre en petit en haut à droite, comme les médailles à petit dessin." };
    R.D.composition = {};
    for (const m of METAUX) {
      const c = await composer(P(PIECE[m]) + `<g data-accent="1"><g fill="currentColor">${CHIFFRE[m]}</g></g>`);
      R.D[m] = c.s; const { s, ...reste } = c; R.D.composition[m] = reste;
    }
  }
  for (const p of Object.values(R)) { p.mesures = {}; for (const m of METAUX) p.mesures[m] = await releve(p[m]); }
  return R;
}

if (require.main === module) propositions().then(R => {
  fs.writeFileSync(path.join(__dirname, "dessins.json"), JSON.stringify(R, null, 1));
  for (const [l, p] of Object.entries(R)) console.log(l, p.titre, METAUX.map(m => m + " " + JSON.stringify(p.mesures[m])).join("  "));
}).catch(e => { console.error(e); process.exit(1); });
module.exports = { propositions, METAUX };
