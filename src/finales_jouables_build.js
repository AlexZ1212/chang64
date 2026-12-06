/* Finales a jouer jusqu'au bout (2026-12-06, chantier 12) : de
   finales_jouables.json a data/finales-<langue>.json, hors de la page (la page
   allemande est pres de son plafond de 500 000 caracteres).
   - total() : le nombre de positions, pose dans finales_jouables.js (FJ_TOTAL,
     condition de la medaille fj_toutes) ;
   - ecrire(OUT, ponct) : un fichier par langue, textes de cette langue seulement
     (l'anglais quand il en manque un, et la construction le signale) ;
   - lire() : la source, pour les tests. */
const fs = require("fs"), path = require("path");
const { LANGUES } = require("./langues/registre.js");
function lire() { return JSON.parse(fs.readFileSync(path.join(__dirname, "finales_jouables.json"), "utf8")); }
function total() { return lire().positions.length; }
function ecrire(OUT, ponct) {
  const S = lire(), manques = [];
  fs.mkdirSync(path.join(OUT, "data"), { recursive: true });
  for (const { code } of LANGUES) {
    const tx = o => { if (o && typeof o[code] === "string") return o[code]; manques.push(code); return o ? o.en || "" : ""; };
    const sortie = {
      ui: Object.fromEntries(Object.entries(S.ui).map(([k, o]) => [k, tx(o)])),
      familles: Object.fromEntries(Object.entries(S.familles).map(([k, o]) => [k, tx(o)])),
      positions: S.positions.map(p => ({ id: p.id, famille: p.famille, but: p.but, fen: p.fen, texte: tx(p.texte) }))
    };
    fs.writeFileSync(path.join(OUT, "data", "finales-" + code + ".json"), JSON.stringify(ponct ? ponct(code, sortie) : sortie));
  }
  console.log("Finales a jouer    : " + S.positions.length + " positions, " + LANGUES.length + " langues" +
    (manques.length ? " ; textes manquants : " + [...new Set(manques)].join(", ") : ", textes complets"));
}
module.exports = { lire, total, ecrire };
