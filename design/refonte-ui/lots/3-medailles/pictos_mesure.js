/* Refonte UI, lot 3 : les pictos des cartes qui reprennent une medaille a
   petit dessin, avant et apres la regle (mesures dans la boite de 48). */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const D = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const FM = path.join(RACINE, "src", "badges-medailles.json"), FP = path.join(RACINE, "src", "pictos_build.js");
/* Les pictos tels que pictos_build.js les fabrique, pour un jeu de medailles donne.
   source : le texte du fichier ; sans lui, celui du moment. */
function pictos(M, source) {
  const m = { exports: {} }, req = n => n === "./badges-medailles.json" ? M : require(n);
  new Function("require", "module", "exports", "__dirname", source || fs.readFileSync(FP, "utf8"))(req, m, m.exports, path.dirname(FP));
  return m.exports.PICTOS;
}
/* Avant le lot : les medailles et le fichier des pictos du commit du lot 2. */
const SOURCE_AVANT = cp.execSync("git show 7d2e8c72b:src/pictos_build.js", { cwd: RACINE, maxBuffer: 1 << 26 }).toString();
const AVANT = JSON.parse(cp.execSync("git show 7d2e8c72b:src/badges-medailles.json", { cwd: RACINE, maxBuffer: 1 << 26 }).toString());
const AP = JSON.parse(fs.readFileSync(path.join(__dirname, "apres.json"), "utf8"));
const APRES = JSON.parse(JSON.stringify(AVANT)); for (const k in AP) APRES[k][1] = AP[k];
module.exports = { pictos, AVANT, APRES, SOURCE_AVANT };
if (require.main === module) (async () => {
  const Pa = pictos(AVANT, SOURCE_AVANT), Pp = pictos(APRES), f = x => x.toFixed(1).padStart(6);
  const change = Object.keys(Pa).filter(k => Pa[k] !== Pp[k]);
  console.log("pictos qui changent : " + change.join(", "));
  for (const k of change) { const a = await D.encre(Pa[k]), p = await D.encre(Pp[k]); console.log(k.padEnd(24), "avant x", f(a.x0), f(a.x1), "y", f(a.y0), f(a.y1), "| apres x", f(p.x0), f(p.x1), "y", f(p.y0), f(p.y1), Math.max(-p.x0, p.x1, -p.y0, p.y1) > 24 ? "  DEBORDE" : ""); }
  /* Les pictos faits main, meme grammaire : vide entre la piece et le petit dessin. */
  for (const [quand, Q] of [["avant", Pa], ["apres", Pp]]) for (const k of ["ordinateur", "enligne", "pieges"]) { const s = Q[k], i = s.lastIndexOf("<g transform=\"translate("); const piece = s.slice(0, i) + "</g>", acc = s.slice(0, s.indexOf(">") + 1) + s.slice(i); const a = await D.encre(piece), b = await D.encre(acc), t = await D.encre(s); console.log((k + " " + quand).padEnd(18), "vide", D.ecart(a.m, b.m).toFixed(2), "| piece", f(a.w), f(a.h), "| accent", f(b.w), f(b.h), "| tout x", f(t.x0), f(t.x1), "y", f(t.y0), f(t.y1)); }
})();
