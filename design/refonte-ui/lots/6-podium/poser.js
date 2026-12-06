/* Refonte UI, lot « podium » (2026-12-06) : pose dans src/badges-medailles.json
   les trois dessins choisis par Alexandre sur la planche 27 (D, « la piece et
   son rang ») : _podium_or (le roi et 1), _podium_argent (la dame et 2),
   _podium_bronze (la tour et 3).

     node design/refonte-ui/lots/6-podium/dessins.js     (refait dessins.json)
     node design/refonte-ui/lots/6-podium/poser.js       (ecrit les trois entrees)
     node design/refonte-ui/lots/6-podium/poser.js --verifier   (dit seulement s'il manque quelque chose)

   Comme _profil, _bilan et _clavier, ces medailles ne sont pas dans la
   collection (leur nom commence par « _ ») : elles ne servent qu'au podium des
   tournois (tnMetaux, src/tournoi_ecrans.js). Elles sont rangees juste apres
   _clavier. Relancer le script ne change rien si tout est en place. */
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "..", "..", "..", "src", "badges-medailles.json");
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "dessins.json"), "utf8")).D;
const M = JSON.parse(fs.readFileSync(F, "utf8"));
const METAUX = ["or", "argent", "bronze"];
const voulu = m => JSON.stringify([m, D[m]]);
const manque = METAUX.filter(m => JSON.stringify(M["_podium_" + m]) !== voulu(m));
if (process.argv.includes("--verifier")) { console.log(manque.length ? "a poser : " + manque.join(", ") : "les trois medailles du podium sont en place"); process.exit(manque.length ? 1 : 0); }
if (!manque.length) { console.log("rien a faire"); process.exit(0); }
const R = {};
for (const [k, v] of Object.entries(M)) {
  if (/^_podium_/.test(k)) continue;
  R[k] = v;
  if (k === "_clavier") for (const m of METAUX) R["_podium_" + m] = [m, D[m]];
}
if (!R._podium_or) throw new Error("_clavier absent : ou ranger les medailles du podium ?");
fs.writeFileSync(F, JSON.stringify(R));
console.log("posees : " + manque.join(", ") + " (" + Object.keys(R).length + " entrees)");
