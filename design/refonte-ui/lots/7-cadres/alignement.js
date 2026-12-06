/* Refonte UI, lot 7 « cadres », suite (2026-12-06) : le releve du bord gauche.

     node design/refonte-ui/lots/7-cadres/alignement.js <dossier de releves> [largeur]

   Lit les releves de scenes-alignement.js et donne, ecran par ecran, le bord
   gauche et la largeur de la barre d'onglets et du contenu, et l'ecart entre
   les deux bords gauches. */
const fs = require("fs"), path = require("path");
const D = process.argv[2], SEULE = process.argv[3];
if (!D) { console.error("usage : node alignement.js <dossier de releves> [largeur]"); process.exit(1); }
const p = path.join(D, "alignement"), lignes = {};
for (const f of fs.readdirSync(p).filter(f => /[.]json$/.test(f)).sort()) {
  const m = /^(.+)_([a-z]{2})_([0-9]+)[.]json$/.exec(f), j = JSON.parse(fs.readFileSync(path.join(p, f), "utf8")), s = j.scene || {};
  if (SEULE && m[3] !== SEULE) continue;
  const b = s.barre || [], c = s.contenu || [];
  (lignes[m[3]] = lignes[m[3]] || []).push({ ecran: m[1], barre: b, rubriques: s.rubriques || null, contenu: c, ecart: b[0] == null || c[0] == null ? null : Math.round((c[0] - b[0]) * 10) / 10,
    deborde: j.debordePage || (s.page && s.page.large > s.page.fenetre) ? 1 : 0, blocs: s.blocs || [] });
}
for (const [L, l] of Object.entries(lignes)) {
  console.log("\n== fenetre de " + L);
  for (const r of l) console.log("  " + r.ecran.padEnd(20) + " barre " + String(r.barre[0]).padStart(5) + " a " + String(r.barre[1]).padEnd(6) + (r.rubriques ? " rubriques " + r.rubriques[0] : "").padEnd(18) +
    " contenu " + String(r.contenu[0]).padStart(5) + " a " + String(r.contenu[1]).padEnd(6) + " (" + r.contenu[2] + ")  ecart a gauche " + r.ecart + (r.deborde ? "  DEBORDE" : ""));
}
module.exports = lignes;
