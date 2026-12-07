/* Lot 10 « duels entre membres » (2026-12-07) : une phrase de plus dans l'entree
   « Des pictos accordes dans le menu » (la deuxieme de nouveautes.json), dix langues,
   et la note de dessin des deux medailles dans badges-catalogue.js. Ne se rejoue pas.
     node design/refonte-ui/lots/10-duels/nouveaute.js */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..", "..", "..", "src");
const F = path.join(SRC, "nouveautes.json"), N = JSON.parse(fs.readFileSync(F, "utf8"));
const e = N.find(x => x.d === "2026-12-07" && x.fr[0] === "Des pictos accordés dans le menu");
if (!e) throw new Error("entree introuvable");
const P = {
  en: "The “Duel won” and “Return match” medals use it as well.",
  fr: "Les médailles « Duel remporté » et « Match retour » le reprennent.",
  es: "Las medallas «Duelo ganado» y «Partido de vuelta» también lo usan.",
  pt: "As medalhas “Duelo vencido” e “Jogo de volta” também o usam.",
  de: "Auch die Medaillen „Duell gewonnen“ und „Rückspiel“ übernehmen es.",
  ru: "Его используют и медали «Дуэль выиграна» и «Ответный матч».",
  it: "Lo usano anche le medaglie «Duello vinto» e «Partita di ritorno».",
  tr: "“Düello kazanıldı” ve “Rövanş maçı” madalyaları da bu çizimi kullanıyor.",
  pl: "Używają go też medale „Pojedynek wygrany” i „Mecz rewanżowy”.",
  id: "Medali “Duel dimenangkan” dan “Laga balasan” juga memakainya."
};
for (const [l, p] of Object.entries(P)) { if (!e[l]) throw new Error("langue " + l); if (e[l][1].includes(p)) throw new Error(l + " : deja ajoutee"); e[l][1] += " " + p; }
fs.writeFileSync(F, JSON.stringify(N, null, 1) + "\n");
const CAT = path.join(SRC, "badges-catalogue.js");
let c = fs.readFileSync(CAT, "utf8");
const rep = (a, b) => { if (c.split(a).length !== 2) throw new Error("catalogue : " + a); c = c.replace(a, () => b); };
rep('"Duel remporté","un avion en papier et une étoile"', '"Duel remporté","deux pions, un éclair et une étoile"');
rep('"Match retour","deux cavaliers face à face et une flèche qui boucle"', '"Match retour","deux pions et une flèche qui boucle"');
fs.writeFileSync(CAT, c);
console.log(e.fr[1]);
