/* Refonte UI, lot 8 « pictos » (2026-12-07) : pose dans src/template.html les
   dessins choisis par Alexandre sur la planche 34 (quatre fois « A »).

     node design/refonte-ui/lots/8-pictos/poser.js

   Mon compte        : le bonhomme au trait (user) ;
   Meilleurs joueurs : le podium (ranking), qui etait a « Mes tournois » ;
   Mes tournois      : la coupe au trait (trophy) ;
   Mes classes       : la toque (graduation-cap) ;
   Statistiques      : la courbe qui monte (chart-line-up).
   Dessins Phosphor « regular » 2.1.1 (licence MIT), candidats.json. Le script
   s'arrete si une ligne n'a pas le dessin attendu : il ne se rejoue pas. */
const fs = require("fs"), path = require("path");
const C = require("./candidats.json");
const F = path.join(__dirname, "..", "..", "..", "..", "src", "template.html");
let s = fs.readFileSync(F, "utf8");
const LIGNES = [
  ['data-vue-compte="1"', null, "user"],
  ['data-vue-joueurs="1"', null, "ranking"],
  ['id="menuClassesLigne"', "chart-bar", "graduation-cap"],
  ['id="menuTournoisLigne"', "ranking", "trophy"],
  ['data-vue="stats"', "chart-bar", "chart-line-up"]
];
for (const [repere, avant, apres] of LIGNES) {
  const debuts = [...s.matchAll(/<button type="button" class="tiroir-lien"[^>]*>/g)].filter(m => m[0].includes(repere));
  if (debuts.length !== 1) throw new Error("ligne introuvable ou en double : " + repere);
  const i = debuts[0].index;
  const j = s.indexOf("</svg>", i), bout = s.slice(i, j), m = / d="([^"]+)"/.exec(bout);
  if (!m || bout.split(' d="').length !== 2) throw new Error("pas un seul trace : " + repere);
  if (avant && m[1] !== C[avant]) throw new Error(repere + " : le dessin n'est pas " + avant);
  if (m[1] === C[apres]) throw new Error(repere + " : deja pose");
  s = s.slice(0, i) + bout.replace(m[1], () => C[apres]) + s.slice(j);
}
fs.writeFileSync(F, s);
console.log("5 dessins poses");
