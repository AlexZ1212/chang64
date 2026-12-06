/* Refonte UI, lot 7 « cadres » (2026-12-06) : la place et la largeur des
   cadres sur tous les ecrans, lues dans les releves du banc de captures
   (src/mesure_planche_ui.js ecrit, pour chaque ecran, chaque cadre vu : sa
   boite et son niveau d'emboitement).

     node design/refonte-ui/lots/7-cadres/releve.js <dossier de captures> [langue] [--json=fichier]

   Pour chaque ecran et chaque largeur (360 et 1280) :
   - les cadres de premier niveau qui portent le contenu : bord gauche, bord
     droit, largeur. Un cadre « pleine largeur » va d'un bord a l'autre de la
     colonne du site (8 a 352 sur telephone, 100 a 1180 sur ordinateur) ;
   - la boite de message (« A toi de jouer. ») : sa largeur et le cadre qui la porte.
   Le resume regroupe les ecrans par largeur de colonne : un ecran seul dans
   son groupe est un ecart a regarder. */
const fs = require("fs"), path = require("path");
const DOSSIER = process.argv[2], LANGUE = (process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3] : "fr");
const SORTIE = (process.argv.find(a => a.startsWith("--json=")) || "").slice(7);
if (!DOSSIER) { console.error("usage : node releve.js <dossier de captures> [langue] [--json=fichier]"); process.exit(1); }
const R = [];
for (const g of fs.readdirSync(DOSSIER)) {
  const p = path.join(DOSSIER, g); if (!fs.statSync(p).isDirectory()) continue;
  for (const f of fs.readdirSync(p)) {
    const m = /^(.+)_([a-z]{2})_(\d+)\.json$/.exec(f); if (!m || m[2] !== LANGUE) continue;
    const j = JSON.parse(fs.readFileSync(path.join(p, f), "utf8")), L = +m[3];
    const cadres = (j.elements || []).filter(e => e.sorte === "cadre" && e.r[2] > 0 && e.r[3] > 0 && e.r[0] > -2000);
    /* Le contenu : les cadres de niveau 1 sous la barre d'onglets, hors fenetres posees par-dessus la page. */
    const n1 = cadres.filter(e => e.niveau === 1 && !/^#(tabsNav|btnMenu|brand)\b/.test(e.el));
    const larges = n1.filter(e => e.r[2] >= L * 0.5);
    const statut = cadres.concat((j.elements || []).filter(e => e.sorte !== "cadre")).filter(e => /status|Status/.test(e.el) && !/Panel/.test(e.el) && e.r[2] > 100);
    R.push({ famille: g, ecran: m[1], L, titre: j.titre, deborde: j.debordePage,
      cadres: n1.map(e => ({ el: e.el, x: e.r[0], l: e.r[2], d: e.r[0] + e.r[2], y: e.r[1], h: e.r[3] })),
      gauche: larges.length ? Math.min(...larges.map(e => e.r[0])) : null, droite: larges.length ? Math.max(...larges.map(e => e.r[0] + e.r[2])) : null,
      /* L'etendue : du cadre le plus a gauche au cadre le plus a droite, tous cadres de premier niveau confondus (ecrans a deux colonnes). */
      etendue: n1.length ? [Math.min(...n1.map(e => e.r[0])), Math.max(...n1.map(e => e.r[0] + e.r[2]))] : null,
      largeurs: [...new Set(larges.map(e => e.r[2]))].sort((a, b) => a - b),
      statut: statut.map(e => ({ el: e.el, x: e.r[0], l: e.r[2] })) });
  }
}
R.sort((a, b) => a.L - b.L || a.famille.localeCompare(b.famille) || a.ecran.localeCompare(b.ecran));
if (SORTIE) fs.writeFileSync(SORTIE, JSON.stringify(R, null, 1));
for (const L of [...new Set(R.map(r => r.L))]) {
  console.log("\n===== " + L + " points, " + LANGUE + " : " + R.filter(r => r.L === L).length + " ecrans =====");
  const groupes = {};
  for (const r of R.filter(r => r.L === L)) { const k = r.gauche === null ? "aucun cadre large" : r.gauche + " a " + r.droite + " (" + (r.droite - r.gauche) + ")"; (groupes[k] = groupes[k] || []).push(r); }
  for (const [k, l] of Object.entries(groupes).sort((a, b) => b[1].length - a[1].length)) {
    console.log("\n  colonne " + k + " : " + l.length + " ecrans");
    console.log("    " + l.map(r => r.famille + "/" + r.ecran + (r.largeurs.length > 1 ? " [" + r.largeurs.join(", ") + "]" : "")).join(" | "));
  }
  const et = {};
  for (const r of R.filter(r => r.L === L)) { const k = r.etendue ? r.etendue[0] + " a " + r.etendue[1] + " (" + (r.etendue[1] - r.etendue[0]) + ")" : "aucun cadre"; (et[k] = et[k] || []).push(r.famille + "/" + r.ecran); }
  console.log("\n  etendue des cadres (du plus a gauche au plus a droite) :");
  for (const [k, l] of Object.entries(et).sort((a, b) => b[1].length - a[1].length)) console.log("    " + k + " : " + l.length + " | " + l.join(" | "));
  const st = {};
  for (const r of R.filter(r => r.L === L)) for (const s of r.statut) { const k = s.l + " (de " + s.x + " a " + (s.x + s.l) + ")"; (st[k] = st[k] || []).push(r.famille + "/" + r.ecran + " " + s.el); }
  console.log("\n  boites de message :");
  for (const [k, l] of Object.entries(st).sort((a, b) => b[1].length - a[1].length)) console.log("    largeur " + k + " : " + l.length + " | " + l.slice(0, 12).join(" | "));
}
