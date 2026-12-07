/* Lot 12 « blocs a pastille » (2026-12-07) : une entree en tete de nouveautes.json,
   dix langues. Ne se rejoue pas.
     node design/refonte-ui/lots/12-cadences/nouveaute.js */
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "..", "..", "..", "src", "nouveautes.json"), N = JSON.parse(fs.readFileSync(F, "utf8"));
if (N[0].fr[0] === "Des choix mieux alignés") throw new Error("deja ajoutee");
N.unshift({
  d: "2026-12-07",
  en: ["Neater selectors", "The choices with a sliding marker (time controls, colour, tabs, settings) now have the same height everywhere and the same space all around the marker. In Statistics, the time control marker slides too."],
  fr: ["Des choix mieux alignés", "Les choix à pastille (cadences, couleur, onglets, réglages) ont maintenant la même hauteur partout et le même blanc tout autour de la pastille. Dans Statistiques, la pastille des cadences glisse aussi."],
  es: ["Selectores mejor alineados", "Las opciones con marcador deslizante (ritmos, color, pestañas, ajustes) tienen ahora la misma altura en todas partes y el mismo espacio alrededor del marcador. En Estadísticas, el marcador de los ritmos también se desliza."],
  pt: ["Seletores mais alinhados", "As opções com marcador deslizante (ritmos, cor, abas, ajustes) agora têm a mesma altura em todo lugar e o mesmo espaço em volta do marcador. Em Estatísticas, o marcador dos ritmos também desliza."],
  de: ["Sauberere Auswahlleisten", "Die Auswahlleisten mit gleitender Markierung (Bedenkzeiten, Farbe, Reiter, Einstellungen) sind jetzt überall gleich hoch und haben rund um die Markierung den gleichen Abstand. In den Statistiken gleitet die Markierung der Bedenkzeiten jetzt auch."],
  ru: ["Ровнее переключатели", "Переключатели с подвижной меткой (контроль времени, цвет, вкладки, настройки) теперь везде одной высоты, и вокруг метки везде одинаковый отступ. В статистике метка контроля времени теперь тоже скользит."],
  it: ["Selettori più ordinati", "Le scelte con l'indicatore che scorre (cadenze, colore, schede, impostazioni) ora hanno ovunque la stessa altezza e lo stesso spazio attorno all'indicatore. Nelle Statistiche, anche l'indicatore delle cadenze scorre."],
  tr: ["Daha düzenli seçiciler", "Kayan işaretli seçimler (tempolar, renk, sekmeler, ayarlar) artık her yerde aynı yükseklikte ve işaretin çevresinde aynı boşluk var. İstatistiklerde tempo işareti de artık kayıyor."],
  pl: ["Równiejsze przełączniki", "Wybory z przesuwanym znacznikiem (tempo, kolor, karty, ustawienia) mają teraz wszędzie tę samą wysokość i ten sam odstęp wokół znacznika. W Statystykach znacznik tempa też się przesuwa."],
  id: ["Pemilih lebih rapi", "Pilihan dengan penanda yang bergeser (kontrol waktu, warna, tab, pengaturan) kini sama tingginya di mana-mana dan punya jarak yang sama di sekeliling penanda. Di Statistik, penanda kontrol waktu juga bergeser."]
});
fs.writeFileSync(F, JSON.stringify(N, null, 1) + "\n");
console.log(N[0].fr.join(" | "));
