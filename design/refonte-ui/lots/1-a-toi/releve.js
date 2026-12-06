/* Refonte UI, lot 1 « A toi » : le releve chiffre de la boite de message sur
   tous ses ecrans (ce que le banc a mesure dans le navigateur).
     node releve.js <dossier de captures> [...]
   Une ligne par ecran et par largeur ; les colonnes doivent etre identiques. */
const fs = require("fs"), path = require("path");
const C = ["hauteur", "hauteurMin", "marges", "texte", "interligne", "graisse", "filet", "arrondi", "elephant", "dessus", "dessous"];
for (const d of process.argv.slice(2)) {
  const dir = path.join(d, "atoi");
  console.log("");
  console.log("== " + d);
  const largeur = f => parseInt(f.replace(".json", "").split("_")[2], 10);
  const L = fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort((a, b) => largeur(a) - largeur(b) || a.localeCompare(b));
  for (const f of L) {
    const r = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).scene;
    if (!r) { console.log(f, "pas de releve"); continue; }
    console.log(f.replace(".json", "").padEnd(26) + C.map(k => k + " " + r[k]).join(" | ") + " | « " + r.phrase + " »");
  }
}
