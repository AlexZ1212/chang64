#!/usr/bin/env node
/* Planches annotees de l'audit (refonte UI, etape 2, 2026-12-06).

   Usage : node design/refonte-ui/outils/audit_planches.js [captures] [sortie] [largeur]
   Par defaut : design/refonte-ui/captures/avant -> design/refonte-ui/audit, 360 px.

   Lit les captures et les releves JSON du banc (src/mesure_planche_ui.js) et
   ecrit, par famille d'ecrans, une planche PNG : chaque ecran en francais et
   en allemand, annote, et ses chiffres a cote. Ecrit aussi synthese.json
   (les chiffres de toutes les familles) que reprend audit.md.

   Annotations (rien n'est suppose : tout vient du releve) :
   - lettres A, B, C... sur les boutons : meme lettre = meme style (hauteur,
     arrondi, taille et graisse du texte, fond, bord). Beaucoup de lettres
     pour un meme role = boutons heterogenes ;
   - cadre jaune pointille : boite au 3e niveau d'imbrication ou plus ;
   - cadre rouge : element qui deborde de l'ecran, ou texte coupe. */
const fs = require("fs"), path = require("path");
const sharp = require(path.join(__dirname, "..", "..", "..", "src", "node_modules", "sharp"));
const RACINE = path.join(__dirname, "..");
const CAPT = path.resolve(process.argv[2] || path.join(RACINE, "captures", "avant"));
const SORTIE = path.resolve(process.argv[3] || path.join(RACINE, "audit"));
const L = +(process.argv[4] || 360);
const LANGUES = ["fr", "de"];
const HMAX = 1150;            /* hauteur affichee au plus, en px CSS */
const TEXTE = 470;            /* largeur de la colonne des chiffres */
const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const ech = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const px = s => parseFloat(s);

function trouver(rel, nom, sorte) { return (rel.elements || []).find(e => e.el === nom && (!sorte || e.sorte === sorte)); }

/* Une capture annotee, redimensionnee a L px de large. */
async function annotee(png, rel) {
  const m = await sharp(png).metadata();
  const k = m.width / rel.largeur;              /* pixels de l'image par px CSS */
  const dy = rel.entier ? 0 : (rel.defilement || 0);
  const formes = [];
  if (!rel.empile) {
    const lettres = {}; (rel.signaturesBoutons || []).forEach((s, i) => { lettres[s.k] = LETTRES[i] || "?"; });
    for (const e of rel.elements || []) {
      const [x, y, w, h] = e.r, Y = (y - dy) * k;
      if (Y < -20 || Y > m.height) continue;
      if (e.sorte === "cadre" && e.niveau >= 3) formes.push(`<rect x="${x * k}" y="${Y}" width="${w * k}" height="${h * k}" fill="none" stroke="#ffd23f" stroke-width="${2 * k}" stroke-dasharray="${5 * k} ${4 * k}"/>`);
      if (e.sorte === "bouton" && e.sig && w > 14 && !/\bsq\b/.test(e.el)) {
        const l = lettres[e.sig] || "?";
        formes.push(`<g transform="translate(${(x + w) * k - 9 * k} ${Y - 3 * k})"><circle r="${8 * k}" fill="#2b7bff"/><text y="${4 * k}" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="${11 * k}" fill="#fff">${l}</text></g>`);
      }
    }
    for (const d of (rel.debordements || []).concat(rel.textesCoupes || [])) {
      const e = trouver(rel, d.el); if (!e) continue;
      const [x, y, w, h] = e.r;
      formes.push(`<rect x="${x * k}" y="${(y - dy) * k}" width="${w * k}" height="${h * k}" fill="none" stroke="#ff3b3b" stroke-width="${2.5 * k}"/>`);
    }
  }
  const haut = Math.min(m.height, Math.round(HMAX * k));
  const calque = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}">${formes.join("")}</svg>`);
  return sharp(await sharp(png).composite([{ input: calque, left: 0, top: 0 }]).png().toBuffer())
    .extract({ left: 0, top: 0, width: m.width, height: haut }).resize({ width: L }).png().toBuffer({ resolveWithObject: true });
}

/* Les chiffres d'un ecran, en lignes courtes. */
function chiffres(fr, de) {
  const t = Object.keys(fr.tailles).sort((a, b) => px(a) - px(b));
  const l = [];
  l.push(`Tailles de texte : ${t.length} (${t.map(x => x.replace("px", "")).join(", ")})`);
  const g = fr.signaturesBoutons || [];
  l.push(`Styles de boutons : ${g.length}` + (g.length ? " (" + g.slice(0, 8).map((s, i) => LETTRES[i] + " x" + s.n).join(", ") + ")" : ""));
  for (const [i, s] of g.slice(0, 6).entries()) l.push(`  ${LETTRES[i]} : ${s.k.replace(/rgb\((\d+), (\d+), (\d+)\)/g, (_, r, v, b) => "#" + [r, v, b].map(n => (+n).toString(16).padStart(2, "0")).join(""))}`);
  l.push(`Cadres : ${fr.cadres}, dont ${fr.ombres} avec ombre | imbrication jusqu'a ${fr.niveauMax} niveaux`);
  const p = fr.pictos || {}; if (p.trait || p.plein || p.mixte) l.push(`Pictos (svg) : ${p.plein} pleins, ${p.trait} en trait, ${p.mixte} mixtes`);
  const pol = Object.entries(fr.familles || {}).sort((a, b) => b[1] - a[1]).map(([f, n]) => f + " " + n).join(", ");
  l.push(`Polices : ${pol}`);
  const deb = x => (x.debordePage ? 1 : 0) + (x.debordements || []).length + (x.textesCoupes || []).length;
  if (deb(fr) || deb(de || {})) l.push(`! Debordements ou textes coupes : fr ${deb(fr)}, de ${de ? deb(de) : "-"}`);
  for (const d of (fr.debordements || []).slice(0, 3)) l.push(`  fr deborde : ${d.el}`);
  for (const d of ((de && de.debordements) || []).slice(0, 3)) l.push(`  de deborde : ${d.el}`);
  for (const d of ((de && de.textesCoupes) || []).concat(fr.textesCoupes || []).slice(0, 3)) l.push(`  texte coupe : ${d.el} « ${d.txt} »`);
  for (const b of (fr.boutons || []).concat((de && de.boutons) || []).slice(0, 3)) l.push(`  ${b.quoi} : « ${b.txt} »`);
  if ((fr.erreurs || []).length) l.push(`! Erreurs dans la page : ${fr.erreurs.length}`);
  if (fr.pictosMenu) {
    const pl = fr.pictosMenu.filter(x => x.sorte === "plein").map(x => x.libelle);
    if (pl.length) l.push(`Menu, pictos pleins : ${pl.join(", ")}`);
    const vus = {}; for (const x of fr.pictosMenu) (vus[x.dessin] = vus[x.dessin] || []).push(x.libelle);
    for (const v of Object.values(vus)) if (v.length > 1) l.push(`Menu, meme picto pour : ${v.join(" et ")}`);
  }
  return l;
}

function coupe(s, n) { const out = []; let ligne = ""; for (const m of s.split(" ")) { if ((ligne + " " + m).length > n) { out.push(ligne); ligne = m; } else ligne = ligne ? ligne + " " + m : m; } if (ligne) out.push(ligne); return out; }

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const synthese = {};
  for (const fam of fs.readdirSync(CAPT).filter(f => fs.statSync(path.join(CAPT, f)).isDirectory())) {
    const ids = [...new Set(fs.readdirSync(path.join(CAPT, fam)).filter(f => f.endsWith("_fr_" + L + ".json")).map(f => f.replace("_fr_" + L + ".json", "")))];
    if (!ids.length) continue;
    const rangs = []; const S = { ecrans: ids.length, tailles: new Set(), styles: new Set(), cadresMax: 0, ombres: 0, cadres: 0, debordFr: 0, debordDe: 0, ecransDeborde: [] };
    for (const id of ids) {
      const rel = {}, img = {};
      for (const lg of LANGUES) {
        const j = path.join(CAPT, fam, id + "_" + lg + "_" + L + ".json"), p = path.join(CAPT, fam, id + "_" + lg + "_" + L + ".png");
        if (!fs.existsSync(j) || !fs.existsSync(p)) continue;
        rel[lg] = JSON.parse(fs.readFileSync(j, "utf8"));
        img[lg] = await annotee(p, rel[lg]);
      }
      if (!rel.fr) continue;
      Object.keys(rel.fr.tailles).forEach(t => S.tailles.add(t));
      (rel.fr.signaturesBoutons || []).forEach(s => S.styles.add(s.k));
      S.cadresMax = Math.max(S.cadresMax, rel.fr.niveauMax); S.ombres += rel.fr.ombres; S.cadres += rel.fr.cadres;
      const deb = x => x ? (x.debordePage ? 1 : 0) + (x.debordements || []).length + (x.textesCoupes || []).length : 0;
      S.debordFr += deb(rel.fr); S.debordDe += deb(rel.de);
      if (deb(rel.fr) || deb(rel.de)) S.ecransDeborde.push(id);
      rangs.push({ id, titre: rel.fr.titre, img, lignes: chiffres(rel.fr, rel.de) });
    }
    synthese[fam] = { ecrans: S.ecrans, taillesDistinctes: S.tailles.size, tailles: [...S.tailles].sort((a, b) => px(a) - px(b)), stylesDeBoutons: S.styles.size, imbricationMax: S.cadresMax, cadres: S.cadres, ombres: S.ombres, debordementsFr: S.debordFr, debordementsDe: S.debordDe, ecransQuiDebordent: S.ecransDeborde };
    /* La planche. */
    const W = 16 + 2 * (L + 12) + TEXTE + 16;
    const comp = []; let y = 70;
    const entete = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="70"><text x="16" y="30" font-family="Arial" font-size="22" font-weight="bold" fill="#111">${ech(fam)} : ${S.ecrans} etats | ${S.tailles.size} tailles de texte | ${S.styles.size} styles de boutons | imbrication jusqu'a ${S.cadresMax}</text>
      <text x="16" y="54" font-family="Arial" font-size="13" fill="#444">Gauche : francais, droite : allemand, ${L} px. Lettres bleues : meme lettre = meme style de bouton. Jaune pointille : 3e niveau de cadre. Rouge : deborde ou texte coupe.</text></svg>`;
    comp.push({ input: Buffer.from(entete), left: 0, top: 0 });
    for (const r of rangs) {
      const h = Math.max(...Object.values(r.img).map(x => x.info.height), 200);
      comp.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="26"><text x="16" y="19" font-family="Arial" font-size="16" font-weight="bold" fill="#111">${ech(r.titre)} (${ech(r.id)})</text></svg>`), left: 0, top: y });
      y += 28;
      LANGUES.forEach((lg, i) => { if (r.img[lg]) comp.push({ input: r.img[lg].data, left: 16 + i * (L + 12), top: y }); });
      const lignes = r.lignes.flatMap(t => coupe(t, 66));
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TEXTE}" height="${Math.max(h, lignes.length * 17 + 10)}">${lignes.map((t, i) => `<text x="0" y="${14 + i * 17}" font-family="Arial" font-size="12.5" fill="${/^!/.test(t) ? "#c22" : "#222"}">${ech(t)}</text>`).join("")}</svg>`;
      comp.push({ input: Buffer.from(svg), left: 16 + 2 * (L + 12), top: y });
      y += Math.max(h, lignes.length * 17 + 10) + 24;
    }
    await sharp({ create: { width: W, height: y + 10, channels: 3, background: "#f2efe9" } }).composite(comp).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(path.join(SORTIE, "planche-" + fam + ".png"));
    console.log(fam + " : " + rangs.length + " ecrans, planche ecrite");
  }
  fs.writeFileSync(path.join(SORTIE, "synthese.json"), JSON.stringify(synthese, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
