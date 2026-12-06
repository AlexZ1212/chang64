/* Refonte UI, apres le lot 3 : chaque picto est-il centre dans sa boite de 48 ?

     cd src && node -r <pont des modules> ../design/refonte-ui/lots/3-medailles/centrage_mesure.js [seuil]

   Pour chaque picto de pictos_build.js : l'encre (gauche, droite, haut, bas,
   boite centree sur l'origine, de -24 a 24), l'ecart de son milieu au centre,
   et s'il sort de la boite. seuil : ne lister que les ecarts au-dessus (0,5
   par defaut). */
const path = require("path");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const D = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const { PICTOS } = require(path.join(RACINE, "src", "pictos_build.js"));
const seuil = +(process.argv[2] || .5), f = x => x.toFixed(2).padStart(7);
(async () => {
  let n = 0, hors = 0;
  for (const k of Object.keys(PICTOS)) {
    const e = await D.encre(PICTOS[k]);
    const dx = (e.x0 + e.x1) / 2, dy = (e.y0 + e.y1) / 2, sort = Math.max(-e.x0, e.x1, -e.y0, e.y1) > 24;
    if (sort) hors++;
    if (Math.abs(dx) > seuil || Math.abs(dy) > seuil || sort) { n++; console.log(k.padEnd(26), "x", f(e.x0), f(e.x1), "y", f(e.y0), f(e.y1), "| milieu", f(dx), f(dy), sort ? " SORT" : ""); }
  }
  console.log(Object.keys(PICTOS).length + " pictos, " + n + " au-dessus de " + seuil + ", " + hors + " qui sortent de la boite");
})();
