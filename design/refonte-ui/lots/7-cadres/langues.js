/* Refonte UI, lot 7 « cadres » (2026-12-06) : les dix langues.

     node design/refonte-ui/lots/7-cadres/langues.js <dossier de releves> [<autre dossier> ...]

   Lit les releves du banc pris sur le site du lot dans toutes les langues
   (familles boite, resoudre, apprendre a 360 ; colonnes a 1280 ; enonces a 360) et dit :
   - si une page depasse de l'ecran ;
   - si le bloc « A toi de jouer. » est bien de 25 a 335 sur les huit ecrans ;
   - la largeur de la colonne des ecrans sans echiquier sur ordinateur ;
   - les enonces d'exercice qui ne tiennent pas sur une ligne dans le bloc.
   Sort en erreur si une page depasse ou si un bloc n'est pas a sa place. */
const fs = require("fs"), path = require("path");
const DOSSIERS = process.argv.slice(2);
if (!DOSSIERS.length) { console.error("usage : node langues.js <dossier de releves> ..."); process.exit(1); }
const ATTENDU = { "jouer-menu": 1080, "analyser-menu": 1080, "analyser-charger": 1080, "explorer": 1080, "apprendre": 1080, "resoudre-menu": 1080, "resoudre-motifs": 1080, "jouer-inviter": 1080 };
const par = {}, fautes = [];
const L = l => (par[l] = par[l] || { ecrans: 0, debordent: [], blocs: 0, blocsFaux: [], colonnes: 0, colonnesFausses: [], enonces: null, notes: [] });
for (const D of DOSSIERS) for (const g of fs.readdirSync(D)) {
  const p = path.join(D, g); if (!fs.statSync(p).isDirectory()) continue;
  for (const f of fs.readdirSync(p).filter(f => /\.json$/.test(f))) {
    const m = /^(.+)_([a-z]{2})_(\d+)\.json$/.exec(f), j = JSON.parse(fs.readFileSync(path.join(p, f), "utf8")), o = L(m[2]), s = j.scene || {};
    o.ecrans++;
    if (j.debordePage || (s.page && s.page.large > s.page.fenetre)) o.debordent.push(g + "/" + m[1] + " " + m[3]);
    if (j.notes && j.notes.length) o.notes.push(g + "/" + m[1] + " : " + j.notes.join(" ; ").slice(0, 120));
    if (g === "boite" && m[3] === "360") { o.blocs++; if (!s.chaine || s.chaine[0].x !== 25 || s.chaine[0].l !== 310) o.blocsFaux.push(m[1] + " : " + (s.chaine ? s.chaine[0].x + " et " + s.chaine[0].l : "pas de releve")); }
    if (g === "colonnes" && m[3] === "1280" && m[1] in ATTENDU) { o.colonnes++; if (!s.chaine || s.chaine[0].l !== ATTENDU[m[1]]) o.colonnesFausses.push(m[1] + " : " + (s.chaine ? s.chaine[0].l : "pas de releve")); }
    if (g === "colonnes" && m[1] === "resoudre-motifs" && s.chaine) o["motifs" + m[3]] = s.chaine[0].h;
    if (g === "enonces" && s.textes) o.enonces = { bloc: s.bloc, espacement: s.espacement, trop: s.textes.filter(x => x[1] > s.bloc), n: s.textes.length };
  }
}
for (const [l, o] of Object.entries(par).sort()) {
  console.log("\n" + l + " : " + o.ecrans + " releves | pages qui depassent : " + (o.debordent.length ? o.debordent.join(", ") : "aucune") +
    " | bloc de 25 a 335 : " + (o.blocs - o.blocsFaux.length) + " sur " + o.blocs + (o.blocsFaux.length ? " (" + o.blocsFaux.join(", ") + ")" : "") +
    " | colonnes d'ordinateur : " + (o.colonnes - o.colonnesFausses.length) + " sur " + o.colonnes + (o.colonnesFausses.length ? " (" + o.colonnesFausses.join(", ") + ")" : "") +
    (o.motifs1280 ? " | Par motif : " + o.motifs1280 + " de haut" : ""));
  if (o.enonces) console.log("   enonces : bloc de " + o.enonces.bloc + ", espacement " + o.enonces.espacement + ", " + o.enonces.trop.length + " sur " + o.enonces.n + " sur deux lignes" + (o.enonces.trop.length ? " : " + o.enonces.trop.map(x => x[0] + " (" + x[1] + ")").join(" ; ") : ""));
  if (o.notes.length) console.log("   notes du banc : " + o.notes.slice(0, 4).join(" | "));
  if (o.debordent.length || o.blocsFaux.length || o.colonnesFausses.length) fautes.push(l);
}
if (fautes.length) { console.error("\nA REGARDER : " + fautes.join(", ")); process.exit(1); }
