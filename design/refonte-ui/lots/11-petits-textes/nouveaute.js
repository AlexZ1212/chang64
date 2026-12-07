/* Lot 11 « petits textes » (2026-12-07) : une entree en tete de nouveautes.json,
   dix langues. Ne se rejoue pas.
     node design/refonte-ui/lots/11-petits-textes/nouveaute.js */
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "..", "..", "..", "src", "nouveautes.json"), N = JSON.parse(fs.readFileSync(F, "utf8"));
if (N[0].fr[0] === "Des petits textes plus lisibles") throw new Error("deja ajoutee");
N.unshift({
  d: "2026-12-07",
  en: ["Easier to read small print", "The smallest texts of the site (labels under the numbers, days of the calendar, move numbers, medal names) are now at least 11 points. A medal name that is too long goes onto two lines."],
  fr: ["Des petits textes plus lisibles", "Les plus petits textes du site (étiquettes sous les chiffres, jours du calendrier, numéros des coups, noms des médailles) font maintenant 11 points au moins. Un nom de médaille trop long passe sur deux lignes."],
  es: ["Letra pequeña más legible", "Los textos más pequeños del sitio (etiquetas bajo las cifras, días del calendario, números de las jugadas, nombres de las medallas) tienen ahora al menos 11 puntos. Un nombre de medalla demasiado largo pasa a dos líneas."],
  pt: ["Textos pequenos mais legíveis", "Os menores textos do site (rótulos sob os números, dias do calendário, números dos lances, nomes das medalhas) agora têm pelo menos 11 pontos. Um nome de medalha longo demais passa para duas linhas."],
  de: ["Kleine Schrift besser lesbar", "Die kleinsten Texte der Seite (Beschriftungen unter den Zahlen, Wochentage im Kalender, Zugnummern, Namen der Medaillen) sind jetzt mindestens 11 Punkt groß. Ein zu langer Medaillenname geht auf zwei Zeilen."],
  ru: ["Мелкий текст стал крупнее", "Самые мелкие надписи сайта (подписи под цифрами, дни календаря, номера ходов, названия медалей) теперь не меньше 11 пунктов. Слишком длинное название медали переносится на вторую строку."],
  it: ["Testi piccoli più leggibili", "I testi più piccoli del sito (etichette sotto i numeri, giorni del calendario, numeri delle mosse, nomi delle medaglie) ora sono di almeno 11 punti. Un nome di medaglia troppo lungo va su due righe."],
  tr: ["Küçük yazılar daha okunaklı", "Sitenin en küçük yazıları (rakamların altındaki etiketler, takvimin günleri, hamle numaraları, madalya adları) artık en az 11 punto. Çok uzun bir madalya adı iki satıra geçiyor."],
  pl: ["Drobny tekst łatwiejszy do czytania", "Najmniejsze teksty na stronie (podpisy pod liczbami, dni kalendarza, numery ruchów, nazwy medali) mają teraz co najmniej 11 punktów. Zbyt długa nazwa medalu przechodzi do drugiej linii."],
  id: ["Tulisan kecil lebih mudah dibaca", "Tulisan terkecil di situs (label di bawah angka, hari di kalender, nomor langkah, nama medali) kini setidaknya 11 poin. Nama medali yang terlalu panjang pindah ke dua baris."]
});
fs.writeFileSync(F, JSON.stringify(N, null, 1) + "\n");
console.log(N[0].fr.join(" | "));
