/* Lot 9 « onglets » (2026-12-07) : l'entree des Nouveautes, dans les dix langues,
   en tete de src/nouveautes.json. Ne se rejoue pas.
     node design/refonte-ui/lots/9-onglets/nouveaute.js */
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "..", "..", "..", "src", "nouveautes.json");
const N = JSON.parse(fs.readFileSync(F, "utf8"));
if (N.some(e => e.fr && e.fr[0] === "Une barre d'onglets équilibrée")) throw new Error("deja ajoutee");
const E = {
  d: "2026-12-07",
  en: ["A balanced tab bar", "The space between the words of the tab bar (Play, Learn, Solve, Analyse, Explore) is now the same everywhere. The highlighted tab fits its word."],
  fr: ["Une barre d'onglets équilibrée", "L'espace entre les mots de la barre d'onglets (Jouer, Apprendre, Résoudre, Analyser, Explorer) est maintenant le même partout. L'onglet allumé épouse son mot."],
  es: ["Una barra de pestañas equilibrada", "El espacio entre las palabras de la barra de pestañas (Jugar, Aprender, Resolver, Analizar, Explorar) ahora es el mismo en todas partes. La pestaña activa se ajusta a su palabra."],
  pt: ["Uma barra de abas equilibrada", "O espaço entre as palavras da barra de abas (Jogar, Aprender, Resolver, Analisar, Explorar) agora é o mesmo em todo lugar. A aba ativa se ajusta à sua palavra."],
  de: ["Eine ausgewogene Tableiste", "Der Abstand zwischen den Wörtern der Tableiste (Spielen, Lernen, Lösen, Analysieren, Entdecken) ist jetzt überall gleich. Der aktive Tab passt sich seinem Wort an."],
  ru: ["Ровная панель вкладок", "Расстояние между словами на панели вкладок теперь везде одинаковое. Выбранная вкладка подстраивается под своё слово."],
  it: ["Una barra delle schede equilibrata", "Lo spazio tra le parole della barra delle schede (Gioca, Impara, Risolvi, Analizza, Esplora) ora è uguale ovunque. La scheda attiva si adatta alla sua parola."],
  tr: ["Dengeli bir sekme çubuğu", "Sekme çubuğundaki kelimeler arasındaki boşluk artık her yerde aynı. Seçili sekme kendi kelimesine göre şekilleniyor."],
  pl: ["Wyważony pasek kart", "Odstęp między słowami na pasku kart jest teraz wszędzie taki sam. Wybrana karta dopasowuje się do swojego słowa."],
  id: ["Bilah tab yang seimbang", "Jarak antarkata di bilah tab kini sama di mana-mana. Tab yang aktif menyesuaikan dengan katanya."]
};
N.unshift(E);
fs.writeFileSync(F, JSON.stringify(N, null, 1) + "\n");
console.log(E.fr.join(" | "));
