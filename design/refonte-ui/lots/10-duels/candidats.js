/* Lot 10 « duels entre membres » (2026-12-07). Alexandre : « Les deux cavaliers
   visuellement n'allaient pas. Evidemment a decliner ailleurs s'il y a d'autres
   picto Duels entre membres ». Les deux medailles propres a ces duels :
   « Par avion » (mb_defi, inviter un membre) et « Duel remporte » (mb_defi_gagne,
   gagner contre un membre). Candidats ecrits dans candidats.json ; --ecrire <cle>
   pose un candidat dans src/badges-medailles.json.
     node design/refonte-ui/lots/10-duels/candidats.js [--ecrire mb_defi_gagne:pionsEclairEtoile] */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..", "..", "..", "src");
const F = path.join(SRC, "badges-medailles.json"), M = JSON.parse(fs.readFileSync(F, "utf8"));
/* Les dessins d'origine : ceux gardes dans candidats.json (« actuel ») une fois une medaille ecrite. */
const J = path.join(__dirname, "candidats.json"), AVANT = fs.existsSync(J) ? JSON.parse(fs.readFileSync(J, "utf8")) : null;
const ORIG = Object.assign({}, M);
if (AVANT) for (const k of Object.keys(AVANT)) ORIG[k] = [M[k][0], AVANT[k].actuel.dessin];
/* L'etoile de « Duel remporte » telle quelle (Phosphor star, graisse pleine, boite de 256). */
const ETOILE = ORIG.mb_defi_gagne[1].split('<g fill="currentColor" transform="translate(14 14)')[1].split('d="')[1].split('"')[0];
/* L'eclair de la medaille des duels (le jour autour de lui compris), et le dessin des duels entier. */
const DUEL = M.duel_gagne[1];
const ECLAIR = DUEL.slice(DUEL.lastIndexOf("<g "));
const AVION = ORIG.mb_defi[1];
/* L'etoile, avec le meme jour de 2,8 que les pieces et l'eclair. */
const etoile = (x, y, l) => { const s = l / 224; return '<g fill="currentColor" stroke="var(--oeil)" stroke-width="' + (2.8 / s).toFixed(3) + '" stroke-linejoin="round" paint-order="stroke" transform="translate(' + x + " " + y + ") scale(" + s.toFixed(4) + ') translate(-128 -128)"><path d="' + ETOILE + '"/></g>'; };
const C = {
  mb_defi_gagne: {
    actuel: { nom: "Aujourd'hui", note: "un avion en papier et une étoile", dessin: ORIG.mb_defi_gagne[1] },
    pionsEclairEtoile: { nom: "Deux pions, l'éclair et une étoile", note: "le dessin des duels, plus l'étoile de la victoire", dessin: '<g transform="translate(0 4.6) scale(.86)">' + DUEL + "</g>" + etoile(0, -15.4, 12) },
    eclairEtoile: { nom: "L'éclair et une étoile", note: "proche de la médaille « Éclair » du blitz", dessin: '<g transform="translate(-3 3) scale(1.25)">' + ECLAIR + "</g>" + etoile(13.5, -13.5, 13) }
  },
  /* « Match retour » : les deux seuls cavaliers face a face qui restent. Les pions des duels a leur place, meme fleche. */
  mp_revanche: {
    actuel: { nom: "Aujourd'hui", note: "deux cavaliers face à face et une flèche qui boucle", dessin: ORIG.mp_revanche[1] },
    pionsBoucle: { nom: "Deux pions et la flèche", note: "les pions des duels, la même flèche qui boucle", dessin: (() => {
      const s = ORIG.mp_revanche[1], pion = DUEL.split('scale(1.0667)">')[1].split("</g>")[0], tete = s.slice(0, s.indexOf("<g fill"));
      const g = x => '<g fill="currentColor" stroke="var(--oeil)" stroke-width="2.8" stroke-linejoin="round" paint-order="stroke" transform="translate(' + x + ' 6) scale(.62) translate(-24 -24) scale(1.0667)">' + pion + "</g>";
      return tete + g(-11) + g(11) + s.slice(s.lastIndexOf('<g fill="currentColor" transform="translate(0 -15)'));
    })() }
  },
  mb_defi: {
    actuel: { nom: "Aujourd'hui", note: "un avion en papier : l'invitation qui part", dessin: AVION },
    avionEclair: { nom: "L'avion et un éclair", note: "l'invitation qui part, pour un duel", dessin: '<g transform="translate(-4 4) scale(.8)">' + AVION + "</g>" + '<g transform="translate(13.5 -13.5) scale(.62)">' + ECLAIR + "</g>" }
  }
};
fs.writeFileSync(path.join(__dirname, "candidats.json"), JSON.stringify(C, null, 1) + "\n");
/* Aucun candidat ne doit reprendre le dessin d'une autre medaille. */
for (const [med, cs] of Object.entries(C)) for (const [k, c] of Object.entries(cs)) {
  if (k === "actuel") continue;
  const pareil = Object.keys(M).filter(x => Array.isArray(M[x]) && x !== med && M[x][1] === c.dessin);
  if (pareil.length) throw new Error(med + "/" + k + " : meme dessin que " + pareil.join());
}
const i = process.argv.indexOf("--ecrire");
if (i > 0) {
  const [med, k] = process.argv[i + 1].split(":");
  if (!C[med] || !C[med][k] || k === "actuel") throw new Error("candidat inconnu");
  M[med][1] = C[med][k].dessin;
  fs.writeFileSync(F, JSON.stringify(M) + (fs.readFileSync(F, "utf8").endsWith("\n") ? "\n" : ""));
  console.log("ecrit :", med, k);
} else console.log("candidats.json ecrit");
