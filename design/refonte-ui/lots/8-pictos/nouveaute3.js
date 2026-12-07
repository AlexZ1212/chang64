/* Refonte UI, lot 8 « pictos » (2026-12-07), suite : apres la planche 37 (le
   dessin des duels devient « deux pions et un eclair » sur la carte, la
   fenetre de duel et la medaille « Touche ! »), une phrase s'ajoute a l'entree
   des Nouveautes, dans les dix langues. Ne se rejoue pas.
     node design/refonte-ui/lots/8-pictos/nouveaute3.js */
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "..", "..", "..", "src", "nouveautes.json");
const N = JSON.parse(fs.readFileSync(F, "utf8")), e = N[0];
if (e.d !== "2026-12-07" || e.fr[0] !== "Des pictos accordés dans le menu") throw new Error("pas la bonne entree en tete");
const P = {
  en: "The duel drawing changes too: two pawns and a lightning bolt.",
  fr: "Le dessin des duels change aussi : deux pions et un éclair.",
  es: "El dibujo de los duelos también cambia: dos peones y un rayo.",
  pt: "O desenho dos duelos também muda: dois peões e um raio.",
  de: "Auch das Symbol der Duelle ändert sich: zwei Bauern und ein Blitz.",
  ru: "Рисунок дуэлей тоже меняется: две пешки и молния.",
  it: "Cambia anche il disegno dei duelli: due pedoni e un fulmine.",
  tr: "Düelloların çizimi de değişiyor: iki piyon ve bir şimşek.",
  pl: "Zmienia się też rysunek pojedynków: dwa pionki i błyskawica.",
  id: "Gambar duel juga berubah: dua bidak dan satu petir."
};
for (const [l, phrase] of Object.entries(P)) { if (e[l][1].includes(phrase)) throw new Error(l + " : deja ajoutee"); e[l][1] += " " + phrase; }
fs.writeFileSync(F, JSON.stringify(N, null, 1) + "\n");
console.log(e.fr[1]);
