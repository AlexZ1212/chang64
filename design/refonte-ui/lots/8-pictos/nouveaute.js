/* Refonte UI, lot 8 « pictos » (2026-12-07) : ajoute l'entree des Nouveautes,
   en tete de src/nouveautes.json, dans les dix langues. Ne se rejoue pas.
     node design/refonte-ui/lots/8-pictos/nouveaute.js */
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "..", "..", "..", "src", "nouveautes.json");
const N = JSON.parse(fs.readFileSync(F, "utf8"));
const E = {
  d: "2026-12-07",
  en: ["Menu icons that match",
    "In the menu, “My account” is now drawn in outline like the other lines, and each line has its own drawing: a mortarboard for “My classes”, a curve for “Statistics”, the cup for tournaments, the podium for “Top players”. In Analyse, “Load a game” has its own drawing too."],
  fr: ["Des pictos accordés dans le menu",
    "Dans le menu, « Mon compte » est maintenant dessiné au trait comme les autres lignes, et chaque ligne a son propre dessin : une toque pour « Mes classes », une courbe pour « Statistiques », la coupe pour les tournois, le podium pour « Meilleurs joueurs ». Dans Analyser, « Charger une partie » a aussi son propre dessin."],
  es: ["Iconos del menú a juego",
    "En el menú, «Mi cuenta» se dibuja ahora con trazo, como las demás líneas, y cada línea tiene su propio dibujo: un birrete para «Mis clases», una curva para «Estadísticas», la copa para los torneos, el podio para «Mejores jugadores». En Analizar, «Cargar una partida» también tiene su propio dibujo."],
  pt: ["Ícones do menu a condizer",
    "No menu, “Minha conta” é agora desenhada a traço, como as outras linhas, e cada linha tem o seu próprio desenho: um capelo para “Minhas turmas”, uma curva para “Estatísticas”, a taça para os torneios, o pódio para “Melhores jogadores”. Em Analisar, “Carregar uma partida” também tem o seu próprio desenho."],
  de: ["Stimmige Symbole im Menü",
    "Im Menü ist „Mein Konto“ jetzt als Umriss gezeichnet wie die anderen Zeilen, und jede Zeile hat ihr eigenes Symbol: ein Doktorhut für „Meine Klassen“, eine Kurve für „Statistiken“, der Pokal für die Turniere, das Podest für „Beste Spieler“. In Analysieren hat „Partie laden“ ebenfalls ein eigenes Symbol."],
  ru: ["Согласованные значки в меню",
    "В меню «Мой аккаунт» теперь нарисован контуром, как остальные строки, и у каждой строки свой рисунок: академическая шапочка для «Мои классы», кривая для «Статистика», кубок для турниров, пьедестал для «Лучшие игроки». В разделе «Анализ» у строки «Загрузить партию» тоже свой рисунок."],
  it: ["Icone del menu coordinate",
    "Nel menu, «Il mio account» ora è disegnato a tratto come le altre righe, e ogni riga ha il suo disegno: un tocco per «Le mie classi», una curva per «Statistiche», la coppa per i tornei, il podio per «Migliori giocatori». In Analizza, anche «Carica una partita» ha il suo disegno."],
  tr: ["Menüde uyumlu simgeler",
    "Menüde “Hesabım” artık diğer satırlar gibi çizgiyle çiziliyor ve her satırın kendi çizimi var: “Sınıflarım” için bir mezuniyet kepi, “İstatistikler” için bir eğri, turnuvalar için kupa, “En iyi oyuncular” için kürsü. Analiz et sekmesinde “Oyun yükle” de kendi çizimine kavuştu."],
  pl: ["Spójne ikony w menu",
    "W menu „Moje konto” jest teraz rysowane konturem, jak pozostałe wiersze, a każdy wiersz ma własny rysunek: biret dla „Moje klasy”, krzywa dla „Statystyki”, puchar dla turniejów, podium dla „Najlepsi gracze”. W zakładce Analizuj „Wczytaj partię” też ma własny rysunek."],
  id: ["Ikon menu yang serasi",
    "Di menu, “Akun saya” kini digambar dengan garis seperti baris lainnya, dan setiap baris punya gambarnya sendiri: topi wisuda untuk “Kelas-kelasku”, kurva untuk “Statistik”, piala untuk turnamen, podium untuk “Pemain terbaik”. Di Analisis, “Muat partai” juga punya gambarnya sendiri."]
};
if (N[0].fr[0] === E.fr[0]) throw new Error("deja ajoutee");
if (Object.keys(N[0]).join() !== Object.keys(E).join()) throw new Error("cles : " + Object.keys(N[0]).join());
N.unshift(E);
/* Meme ecriture que le fichier : un retrait d'une espace. */
fs.writeFileSync(F, JSON.stringify(N, null, 1) + "\n");
console.log(N.length + " nouveautes");
