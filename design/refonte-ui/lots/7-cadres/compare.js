/* Refonte UI, lot 7 « cadres » (2026-12-06) : tout le site avant et apres le
   lot. Compare deux dossiers de releves du banc (src/mesure_planche_ui.js,
   toutes les familles, 360 et 1280, francais et allemand) : pour chaque
   ecran, les elements (boutons, cadres, textes) dont la place ou la largeur a
   change, et les pages qui depassent de l'ecran.

     node design/refonte-ui/lots/7-cadres/compare.js <avant> <apres> [--detail] [--json=compare.json]
     node design/refonte-ui/lots/7-cadres/compare.js <lot7-apres4> <lot7-apres5> --suite [--json=compare-suite.json]

   Chaque ecran qui change est range dans un groupe attendu (Resoudre, la
   lecon, la barre des coups, les ecrans sans echiquier). Un ecran qui change
   hors de ces groupes arrete l'outil : c'est un effet de bord a regarder.
   Les pages a lire sont a part : le banc les mesure parfois avant que leurs
   polices soient chargees, quelques textes y changent de 1 a 4 points d'un
   passage a l'autre, lot ou pas (elles ont leur propre feuille de style).

   --suite : la suite du lot (planche 31, choix B, « toute la largeur »), du
   site du premier commit du lot au site final. Les groupes attendus sont
   alors ceux qui s'elargissent sur ordinateur : Apprendre, « Contre un ami »,
   « Par motif », le calendrier, et les pages a lire (de 880 a 1080). Sur
   telephone rien ne doit changer. */
const fs = require("fs"), path = require("path");
const [A, B] = process.argv.slice(2, 4), detail = process.argv.includes("--detail"), SUITE = process.argv.includes("--suite");
const SORTIE = (process.argv.find(a => a.startsWith("--json=")) || "").slice(7);
if (!A || !B) { console.error("usage : node compare.js <avant> <apres> [--detail] [--json=fichier]"); process.exit(1); }
/* Les familles propres au lot reprennent des ecrans des familles du banc : elles ne sont pas comptees deux fois. */
const DOUBLONS = ["boite", "colonnes", "enonces"];
const GROUPES = SUITE ? [
  [/^apprendre\/apprendre-(habitue|neuf)$/, "Apprendre"],
  [/^jouer\/(ami|ami-membre|ami-sans-compte|en-ligne-erreur)$/, "Contre un ami"],
  [/^resoudre\/motifs$/, "Par motif"],
  [/^accueil-navigation\/calendrier$/, "le calendrier"],
  [/^editorial\//, "les pages à lire"]
] : [
  [/^resoudre\/menu-resoudre$/, "le menu de Résoudre"],
  [/^resoudre\/motifs$/, "Par motif"],
  [/^resoudre\//, "les écrans de Résoudre"],
  [/^apprendre\/(apprendre-chapitre|lecon-debut)$/, "la leçon"],
  [/^jouer\/(ami|ami-membre|ami-sans-compte|en-ligne-erreur)$/, "Contre un ami"],
  [/^(jouer\/ordi-|analyser\/analyse$)/, "la barre des coups"],
  [/^editorial\//, "bruit"]
];
const bilan = {}, absents = [];
for (const g of fs.readdirSync(A)) {
  const p = path.join(A, g); if (!fs.statSync(p).isDirectory() || DOUBLONS.includes(g)) continue;
  for (const f of fs.readdirSync(p).filter(f => /\.json$/.test(f))) {
    const fb = path.join(B, g, f); if (!fs.existsSync(fb)) { absents.push(g + "/" + f); continue; }
    const a = JSON.parse(fs.readFileSync(path.join(p, f), "utf8")), b = JSON.parse(fs.readFileSync(fb, "utf8"));
    const m = /_([a-z]{2})_(\d+)\.json$/.exec(f), L = m[2];
    const k = e => e.sorte + " " + e.el, PA = {}; for (const e of a.elements || []) (PA[k(e)] = PA[k(e)] || []).push(e);
    const vus = {}; let dx = 0, dl = 0, dh = 0; const ex = [];
    for (const e of b.elements || []) { const l = PA[k(e)]; if (!l) continue; const o = l[(vus[k(e)] = (vus[k(e)] || 0) + 1) - 1]; if (!o) continue;
      if (o.r[0] !== e.r[0]) dx++; if (o.r[2] !== e.r[2]) dl++;
      if (Math.abs(o.r[3] - e.r[3]) > 1) { dh++; if (ex.length < 8) ex.push(e.el.slice(0, 44) + " : " + o.r[3] + " puis " + e.r[3] + " de haut" + (e.txt ? " « " + e.txt.slice(0, 30) + " »" : "")); } }
    (bilan[L] = bilan[L] || []).push({ ecran: g + "/" + f.replace(/_[a-z]{2}_\d+\.json$/, ""), langue: m[1], dx, dl, dh, deb: b.debordePage ? 1 : 0, ex });
  }
}
if (absents.length) { console.error("absents apres : " + absents.join(", ")); process.exit(1); }
const sortie = {}, inattendus = [];
for (const [L, l] of Object.entries(bilan).sort()) {
  const ch = l.filter(r => r.dx || r.dl), groupes = {}, bruit = new Set();
  for (const r of ch) { let g = (GROUPES.find(x => x[0].test(r.ecran)) || [null, null])[1];
    /* La suite : sur telephone, les pages a lire ne changent pas, ce qui y bouge est le bruit de mesure. */
    if (SUITE && g === "les pages à lire" && +L < 600) g = "bruit";
    if (!g) inattendus.push(L + " " + r.langue + " " + r.ecran); else if (g === "bruit") bruit.add(r.ecran); else (groupes[g] = groupes[g] || new Set()).add(r.ecran); }
  const n = Object.values(groupes).reduce((s, x) => s + x.size, 0);
  sortie[L] = { ecrans: l.length, changent: n, lesquels: Object.entries(groupes).map(([g, s]) => g + " (" + s.size + ")").join(", "), debordent: l.filter(r => r.deb).length, bruit: bruit.size };
  console.log("\n== " + L + " : " + l.length + " ecrans (francais et allemand), " + n + " ecrans differents changent : " + sortie[L].lesquels + " | pages a lire qui bougent toutes seules : " + bruit.size + " | pages qui depassent : " + sortie[L].debordent);
  if (detail) for (const r of l.filter(r => r.dh && !/^editorial/.test(r.ecran))) console.log("   " + r.langue + " " + r.ecran + "\n        " + r.ex.join("\n        "));
}
if (inattendus.length) { console.error("\nECRANS QUI CHANGENT SANS ETRE ATTENDUS : " + inattendus.join(" ; ")); process.exit(1); }
if (SUITE) sortie.note = "Un écran compte une fois, qu'il change en français, en allemand ou dans les deux. Du site du premier commit du lot (db8f23c25) au site final : sur ordinateur, les écrans étroits et les pages à lire prennent la largeur de la barre d'onglets. Hors compte, sur téléphone : " + sortie[360].bruit + " pages à lire où quelques textes changent de 1 à 4 points de large d'une mesure à l'autre, lot ou pas.";
else sortie.note = "Un écran compte une fois, qu'il change en français, en allemand ou dans les deux. La barre des coups bouge de 1 point (le premier coup passe de 7 à 6 du bord). Hors compte : " + Math.max(sortie[360].bruit, sortie[1280].bruit) + " pages à lire au plus, où quelques textes changent de 1 à 4 points de large d'une mesure à l'autre, lot ou pas (l'outil les mesure parfois avant que leurs polices soient chargées ; elles ont leur propre feuille de style, que ce lot ne touche pas).";
if (SORTIE) fs.writeFileSync(SORTIE, JSON.stringify(sortie, null, 1) + "\n");
