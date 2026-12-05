/* Ecrit relecture.md : tous les textes francais des chapitres 39 a 41, avec leurs positions. */
const fs = require("fs"), T = require("./textes.js"), P = require("./parties.js");
const L = [];
L.push("# Autour de l'échiquier, chapitres 39 à 41 : textes français à relire (05/12/2026)", "",
  "Section : **" + T.section.titre + "** | " + T.section.desc, "",
  "Notation des coups : case de départ puis case d'arrivée (e2e4). Chapitre 40 : positions de makruk (k khun, m met, s khon, n ma, r rua, p bia, f bia ngai ; majuscules = Blancs).", "");
for (const c of T.chapitres) {
  L.push("## Chapitre " + c.num + ". " + c.titre, "", "*" + c.desc + "*", "");
  c.etapes.forEach((e, i) => {
    L.push("### Leçon " + (i + 1) + ". " + e.titre, "", e.intro, "");
    for (const x of e.exos) {
      L.push("**" + x.ref + "**" + (x.partie ? " (partie réelle, avant le " + x.coup + "e coup blanc)" : "") + " | `" + x.fen + "`" + (x.avant ? " | les Noirs jouent d'abord `" + x.avant + "`" : ""));
      L.push("- Consigne : " + x.consigne);
      L.push("- Bon coup : `" + x.sol.join("`, `") + "`" + (x.mat ? " (tout mat est accepté)" : "") + (x.reponse ? " | réponse noire `" + x.reponse + "`, puis : " + x.ensuite : ""));
      if (x.suite) L.push("- Suite montrée : `" + x.suite.join(" ") + "`");
      L.push("- Après : " + x.apres);
      if (x.mieux) L.push("- Autre bon coup : " + x.mieux);
      for (const [k, v] of Object.entries(x.faux || {})) L.push("- Erreur " + (k === "*" ? "(tout autre coup)" : "`" + k + "`") + " : " + v);
      L.push("");
    }
  });
  const b = c.boss;
  L.push("### " + b.titre, "", b.intro, "", "- Position : " + (b.fen ? "`" + b.fen + "`" : "position de départ du makruk") + " | niveau " + b.niveau + (b.pendule ? " | pendule " + b.pendule : ""), "- Victoire : " + b.gagne, "");
}
L.push("## Les cinq parties, coups complets (notation anglaise, rejouées par rejouer.js)", "");
for (const [k, v] of Object.entries(P)) L.push("- **" + k + "** : " + v);
L.push("", "## Faits historiques et leurs sources (vérifiés le 05/12)", "",
  "- Réti contre Tartakower, Vienne, 1910 : Edward Winter (chesshistory.com/winter/extra/retitartakower.html) note que la première publication (Neues Wiener Tagblatt, 1er avril 1910) s'arrête sur 10.Fg5+ et l'abandon. D'où notre phrase « Tartakower abandonne après le fou en g5 ».",
  "- Partie de l'Opéra : Paris, 1858, Morphy (né en juin 1837, donc 21 ans) contre le duc de Brunswick et le comte Isouard, qui jouaient ensemble. La salle et l'opéra joué varient selon les sources : nous disons seulement « pendant une soirée à l'opéra ».",
  "- Immortelle : Londres, 21 juin 1851, partie amicale pendant le premier tournoi international ; le nom vient d'Ernst Falkbeer en 1855 (Wikipédia, ChessBase).",
  "- Evergreen : publiée en 1852 (Deutsche Schachzeitung) ; Berlin n'est pas certain, d'où « sans doute à Berlin » ; nom donné par Steinitz en 1879 dans The Field (Wikipédia, Edward Winter).",
  "- Lasker contre Thomas : Londres, 29 octobre 1912 (date de La Stratégie, janvier 1913, selon Edward Winter) ; Edward Lasker, pas Emanuel ; 18.O-O-O faisait mat aussi.",
  "- Makruk : règles identiques à celles de makruk.js et de sa fiche des règles (déjà en ligne). Mots thaïs : chang = éléphant (déjà sur l'accueil).",
  "", "Aucun texte n'est copié : les sources n'ont servi qu'à vérifier noms, lieux et dates.");
fs.writeFileSync("relecture.md", L.join("\n") + "\n");
console.log("relecture.md", L.length, "lignes");
