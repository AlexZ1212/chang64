#!/usr/bin/env node
/* Medailles composees : les symboles vivent-ils bien ensemble ? (2026-12-06,
   refonte UI, demande d'Alexandre : « certains badges sont mal construits,
   les elements vivent parfois tres mal ensemble »).

   Usage : node mesure_medailles_ui.js [dossier de sortie]
   (par defaut design/refonte-ui/audit/medailles)

   Pour chaque medaille dont le symbole est fait de plusieurs dessins (une
   piece et un petit picto, par exemple), chaque dessin est rendu seul, a
   4 pixels par unite, et l'on mesure :
   - l'ecart entre le dessin principal (le plus grand) et chacun des autres,
     en unites du symbole : 0 = ils se touchent ou se chevauchent ;
   - la part de chaque dessin qui sort du cercle grave interieur de la
     medaille (rayon 43 sur 120, soit 29,7 unites du symbole) ;
   - la taille du petit dessin par rapport au grand (sa surface encree).
   Il ecrit medailles-composees.json et une planche PNG des medailles
   signalees, chacune agrandie, avec ses mesures. Ne touche a rien du site. */
const fs = require("fs"), path = require("path");
const sharp = require("sharp");
const SORTIE = path.resolve(process.argv[2] || path.join(__dirname, "..", "design", "refonte-ui", "audit", "medailles"));
const MD = require("./badges-medailles.json"), TX = JSON.parse(fs.readFileSync(path.join(__dirname, "site", "data", "badges-fr.json"), "utf8"));
const U = 4, BORD = 42, PX = 2 * BORD * U, RAYON = 43 / 1.45;

/* Les dessins de premier niveau : les <g fill="currentColor" ...> du symbole. */
function dessins(sym) {
  const out = []; let i = 0;
  const debut = sym.indexOf(">") + 1, fin = sym.lastIndexOf("</g>");
  const corps = /^<g data-cale/.test(sym) ? sym.slice(debut, fin) : sym;
  while (i < corps.length) {
    const a = corps.indexOf("<g fill=\"currentColor\"", i); if (a < 0) break;
    let n = 0, j = a;
    for (; j < corps.length; j++) {
      if (corps.startsWith("<g", j) && /[\s>]/.test(corps[j + 2])) n++;
      else if (corps.startsWith("</g>", j)) { n--; if (n === 0) { j += 4; break; } }
    }
    out.push(corps.slice(a, j)); i = j;
  }
  const cale = /^<g data-cale="1" transform="([^"]*)"/.exec(sym);
  return { cale: cale ? cale[1] : "", liste: out };
}
async function encre(svgCorps, cale) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="${-BORD} ${-BORD} ${2 * BORD} ${2 * BORD}"><g transform="${cale}" style="color:#000">${svgCorps.replace(/var\(--oeil\)/g, "#000")}</g></svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = new Uint8Array(PX * PX); for (let k = 0; k < PX * PX; k++) m[k] = data[k * 4 + 3] > 100 ? 1 : 0;
  return m;
}
function bords(m) { const l = []; for (let y = 1; y < PX - 1; y++) for (let x = 1; x < PX - 1; x++) { const k = y * PX + x; if (m[k] && (!m[k - 1] || !m[k + 1] || !m[k - PX] || !m[k + PX])) l.push([x, y]); } return l; }
function aire(m) { let n = 0; for (const v of m) n += v; return n; }
function dehors(m) { let n = 0, t = 0; const c = PX / 2, r = RAYON * U; for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) if (m[y * PX + x]) { t++; if ((x - c) ** 2 + (y - c) ** 2 > r * r) n++; } return t ? n / t : 0; }
function ecart(a, b) {
  let chev = 0; for (let k = 0; k < a.length; k++) if (a[k] && b[k]) chev++;
  if (chev) return { ecart: 0, chevauche: chev / (U * U) };
  const A = bords(a), B = bords(b); let d = Infinity;
  for (let i = 0; i < A.length; i += 2) for (let j = 0; j < B.length; j += 2) { const v = (A[i][0] - B[j][0]) ** 2 + (A[i][1] - B[j][1]) ** 2; if (v < d) d = v; }
  return { ecart: Math.sqrt(d) / U, chevauche: 0 };
}
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const res = [];
  for (const [id, v] of Object.entries(MD)) {
    if (id[0] === "_" || !Array.isArray(v)) continue;
    const { cale, liste } = dessins(v[1]);
    if (liste.length < 2) continue;
    const masques = []; for (const d of liste) masques.push(await encre(d, cale));
    const aires = masques.map(aire); const p = aires.indexOf(Math.max(...aires));
    const autres = [];
    for (let k = 0; k < masques.length; k++) if (k !== p) { const e = ecart(masques[p], masques[k]); autres.push({ ecart: +e.ecart.toFixed(1), chevauche: +e.chevauche.toFixed(1), taille: +(aires[k] / aires[p]).toFixed(2), dehors: +dehors(masques[k]).toFixed(2) }); }
    const pires = { ecart: Math.min(...autres.map(a => a.ecart)), taille: Math.min(...autres.map(a => a.taille)), dehors: Math.max(dehors(masques[p]), ...autres.map(a => a.dehors)) };
    const motifs = [];
    if (pires.ecart < 1.2) motifs.push(pires.ecart === 0 ? "les dessins se touchent" : "dessins colles (ecart " + pires.ecart + ")");
    if (pires.taille < 0.18) motifs.push("petit dessin minuscule (" + Math.round(pires.taille * 100) + " % du grand)");
    if (pires.dehors > 0.04) motifs.push("sort du cercle interieur (" + Math.round(pires.dehors * 100) + " %)");
    if (liste.length > 2) motifs.push(liste.length + " dessins");
    res.push({ id, nom: TX[id] ? TX[id][0] : id, metal: v[0], dessins: liste.length, autres, pires, motifs });
  }
  fs.writeFileSync(path.join(SORTIE, "medailles-composees.json"), JSON.stringify(res, null, 1));
  const sig = res.filter(r => r.motifs.length);
  console.log(res.length + " medailles composees, " + sig.length + " signalees");
  const compte = {}; for (const r of sig) for (const m of r.motifs) { const k = m.replace(/ \(.*/, ""); compte[k] = (compte[k] || 0) + 1; }
  console.log(JSON.stringify(compte));
  /* Planche : chaque medaille signalee, son symbole seul en grand, le cercle
     interieur en pointilles, et ses motifs. */
  const T = 220, par = 6, lignes = Math.ceil(sig.length / par), H = T + 74;
  const comp = [];
  for (let i = 0; i < sig.length; i++) {
    const r = sig[i], x = (i % par) * (T + 16) + 16, y = Math.floor(i / par) * (H + 12) + 16;
    const { cale, liste } = dessins(MD[r.id][1]);
    const couleurs = ["#e9d9c6", "#e7a27c", "#7fc3a7", "#9db4e8"];
    const corps = liste.map((d, k) => `<g style="color:${couleurs[k % couleurs.length]}">${d.replace(/var\(--oeil\)/g, "#1d2423")}</g>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${H}"><rect width="${T}" height="${H}" rx="10" fill="#1d2423"/>
      <svg x="0" y="0" width="${T}" height="${T}" viewBox="${-BORD} ${-BORD} ${2 * BORD} ${2 * BORD}"><circle r="${RAYON}" fill="none" stroke="#5a6a68" stroke-dasharray="1.5 1.5" stroke-width=".4"/><g transform="${cale}">${corps}</g></svg>
      <text x="10" y="${T + 16}" font-family="Arial" font-size="14" font-weight="bold" fill="#eee">${r.nom.replace(/&/g, "&amp;").replace(/</g, "&lt;")} (${r.id})</text>
      ${r.motifs.slice(0, 3).map((m, k) => `<text x="10" y="${T + 34 + k * 16}" font-family="Arial" font-size="12" fill="#e7a27c">${m}</text>`).join("")}</svg>`;
    comp.push({ input: Buffer.from(svg), left: x, top: y });
  }
  if (sig.length) await sharp({ create: { width: par * (T + 16) + 16, height: lignes * (H + 12) + 16, channels: 3, background: "#101515" } }).composite(comp).png().toFile(path.join(SORTIE, "medailles-signalees.png"));
  console.log("Planche : " + path.join(SORTIE, "medailles-signalees.png"));
})().catch(e => { console.error(e); process.exit(1); });
