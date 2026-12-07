/* Lot 9 « onglets » : les blancs entre les mots de la barre, avant et avec l'essai.
     node design/refonte-ui/lots/9-onglets/mesures.js [dossier-avant] [dossier-essai] */
const fs = require("fs"), path = require("path");
const CAP = path.join(__dirname, "..", "..", "captures");
/* Les arguments ne comptent que lance seul (planche.js le charge avec les siens). */
const ARG = require.main === module ? process.argv : [];
const A = ARG[2] || "lot9-avant", B = ARG[3] || process.env.LOT9_APRES || "lot9-essaiA", REEL = !/essai/.test(B);
const lire = (d, f) => { const p = path.join(CAP, d, "onglets", f + ".json"); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; };
const fichiers = fs.readdirSync(path.join(CAP, A, "onglets")).filter(f => f.endsWith(".json")).map(f => f.slice(0, -5)).sort();
const r = x => Math.round(x * 10) / 10, ecart = t => r(Math.max(...t) - Math.min(...t));
const lignes = [];
let pireAvant = 0, pireApres = 0, defile = [], erreurs = [];
for (const f of fichiers) {
  const a = lire(A, f), b = lire(B, f);
  if (!a || !b || !a.scene || !b.scene) { erreurs.push(f + " : releve absent"); continue; }
  if (a.erreurs.length || b.erreurs.length) erreurs.push(f + " : erreurs de page");
  if (b.debordePage) erreurs.push(f + " : la page deborde");
  const sa = a.scene, sb = b.scene;
  if (sa.pose || (!REEL && !sb.pose) || (REEL && sb.pose)) erreurs.push(f + " : maquette mal posee");
  if (sb.defile && !sa.defile) defile.push(f);
  /* La bulle de l onglet allume tombe sur son bouton (a 1 point pres), avant comme apres. */
  for (const [x, nom] of [[sa, "avant"], [sb, "apres"]]) { const i = x.allumeRang != null ? x.allumeRang : ["tab-jouer", "tab-apprendre", "tab-puzzles", "tab-edit", "tab-explore"].indexOf(x.allume), bt = x.boutons[i]; if (!x.bulle || !bt || x.bulle.some((v, k) => Math.abs(v - bt[k]) > 1)) erreurs.push(f + " : bulle decalee " + nom + " " + JSON.stringify([x.bulle, bt])); }
  pireAvant = Math.max(pireAvant, ecart(sa.blancs)); pireApres = Math.max(pireApres, ecart(sb.blancs));
  lignes.push({ f, noms: sa.noms, avant: sa.blancs, apres: sb.blancs, ea: ecart(sa.blancs), eb: ecart(sb.blancs), bordsA: [sa.bordGauche, sa.bordDroit], bordsB: [sb.bordGauche, sb.bordDroit], defileA: sa.defile, defileB: sb.defile, bulleA: sa.bulle, bulleB: sb.bulle });
}
/* Les ecrans mesures apres seulement (la page a lire) : blancs egaux, rien ne defile. */
const seuls = [];
for (const f of fs.readdirSync(path.join(CAP, B, "onglets")).filter(f => f.endsWith(".json")).map(f => f.slice(0, -5)).filter(f => !fichiers.includes(f)).sort()) {
  const b = lire(B, f).scene; if (!b) { erreurs.push(f + " : releve absent"); continue; }
  seuls.push({ f, blancs: b.blancs, e: ecart(b.blancs), defile: b.defile, noms: b.noms });
  if (ecart(b.blancs) > 0.2) erreurs.push(f + " : blancs inegaux " + b.blancs.join("/"));
  if (b.defile) defile.push(f);
}
module.exports = { seuls, lignes, pireAvant, pireApres, defile, erreurs };
if (require.main === module) {
  for (const l of lignes) console.log(l.f.padEnd(24), "avant", l.avant.join(" / ").padEnd(28), "ecart", String(l.ea).padEnd(6), "| essai", l.apres.join(" / ").padEnd(28), "ecart", String(l.eb).padEnd(5), "| bords", l.bordsA.join(","), "->", l.bordsB.join(","), l.defileA || l.defileB ? "| DEFILE " + l.defileA + "->" + l.defileB : "");
  for (const s of seuls) console.log(s.f.padEnd(24), "apres seulement", s.blancs.join(" / "), "ecart", s.e, s.defile ? "DEFILE" : "");
  console.log("pire ecart entre deux blancs : avant", pireAvant, "| essai", pireApres);
  console.log("se met a defiler avec l'essai :", defile.join(", ") || "aucune");
  console.log("erreurs :", erreurs.join(" ; ") || "aucune");
}
