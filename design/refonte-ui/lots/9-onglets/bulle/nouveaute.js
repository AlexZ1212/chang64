/* Planche 42 (2026-12-07) : une phrase de plus dans l'entree « Une barre d'onglets
   equilibree » de nouveautes.json, dix langues. Ne se rejoue pas.
     node design/refonte-ui/lots/9-onglets/bulle/nouveaute.js */
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "..", "..", "..", "..", "src", "nouveautes.json"), N = JSON.parse(fs.readFileSync(F, "utf8"));
const e = N.find(x => x.d === "2026-12-07" && x.fr[0] === "Une barre d'onglets équilibrée");
if (!e) throw new Error("entree introuvable");
const P = {
  en: "Its bubble now follows the outline of the bar more closely.",
  fr: "Sa bulle suit de plus près le contour de la barre.",
  es: "Su burbuja sigue ahora más de cerca el contorno de la barra.",
  pt: "A bolha agora acompanha mais de perto o contorno da barra.",
  de: "Seine Blase folgt jetzt enger dem Rand der Leiste.",
  ru: "Его подсветка теперь точнее повторяет контур панели.",
  it: "La sua bolla ora segue più da vicino il contorno della barra.",
  tr: "Baloncuğu artık çubuğun kenarını daha yakından izliyor.",
  pl: "Jej podświetlenie ściślej przylega teraz do obrysu paska.",
  id: "Gelembungnya kini lebih rapat mengikuti garis tepi bilah."
};
for (const [l, p] of Object.entries(P)) { if (!e[l]) throw new Error("langue " + l); if (e[l][1].includes(p)) throw new Error(l + " : deja ajoutee"); e[l][1] += " " + p; }
fs.writeFileSync(F, JSON.stringify(N, null, 1) + "\n");
console.log(e.fr[1]);
