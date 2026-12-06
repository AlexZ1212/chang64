/* chang64 - l'entraineur d'ouvertures a la construction (2026-12-06,
   chantier 12).

   La source est entraineur/ouvertures.json, fabrique par
   design/entraineur-ouvertures/fabrique.js a partir des lignes, du releve de
   Stockfish et des textes en dix langues (rien de copie d'un autre site ou
   d'un livre : nos lignes, nos textes). Le test check_entraineur_ouvertures.js
   la relit.

   - ecrire(OUT, ponct) : data/entraineur-<langue>.json, les lignes et les
     textes d'une langue, avec la ponctuation francaise des autres textes de
     data/ (ponct, voir badges_build.js). Les textes sont hors de la page :
     chaque page reste sous 500 000 caracteres.
   - compte() : { ouverture: nombre de lignes }, pose dans ouvertures.js
     (jeton __OUV_LIGNES__) pour la ligne d'etat de la carte, sans attendre
     les textes. */
const fs = require("fs"), path = require("path");
const SOURCE = path.join(__dirname, "entraineur", "ouvertures.json");
function lire() { return JSON.parse(fs.readFileSync(SOURCE, "utf8")); }
function compte() {
  const D = lire();
  return JSON.stringify(Object.fromEntries(D.ouvertures.map(o => [o.id, o.lignes.length])));
}
function ecrire(OUT, ponct) {
  const D = lire();
  fs.mkdirSync(OUT + "/data", { recursive: true });
  for (const code of Object.keys(D.textes)) {
    const t = ponct ? ponct(code, D.textes[code]) : D.textes[code];
    fs.writeFileSync(OUT + "/data/entraineur-" + code + ".json", JSON.stringify({ o: D.ouvertures, t }));
  }
  console.log("Entraineur        : " + D.ouvertures.length + " ouvertures, " +
    D.ouvertures.reduce((n, o) => n + o.lignes.length, 0) + " lignes, " + Object.keys(D.textes).length + " langues");
}
module.exports = { lire, compte, ecrire };
