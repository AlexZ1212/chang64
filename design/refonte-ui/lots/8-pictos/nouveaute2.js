/* Refonte UI, lot 8 « pictos » (2026-12-07), suite : l'entree des Nouveautes
   est reecrite dans les dix langues, apres la planche 36 (le sablier de
   « Parties en cours », l'eclair de « Duels entre membres » : tout le menu est
   au trait). Remplace les textes de l'entree posee par nouveaute.js.
     node design/refonte-ui/lots/8-pictos/nouveaute2.js

   Les noms des lignes sont lus dans les dictionnaires du site, pour citer
   chaque ligne par le nom exact qu'elle a dans le menu de la langue. L'entree
   ne nomme pas la ligne des tournois (check_mes_tournois : celle des tournois
   attend son interrupteur) : elle dit « les tournois ». */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..", "..", "..", "src");
const F = path.join(SRC, "nouveautes.json");
const N = JSON.parse(fs.readFileSync(F, "utf8")), e = N[0];
if (e.d !== "2026-12-07" || e.fr[0] !== "Des pictos accordés dans le menu") throw new Error("pas la bonne entree en tete");
const CLES = { classes: "My classes", stats: "Statistics", joueurs: "Top players", cours: "Games in progress", duels: "Member duels", charger: "Load a game" };
const nomDe = (langue, cle) => { if (langue === "en") return cle;
  const m = new RegExp('"' + cle + '":"([^"]+)"').exec(fs.readFileSync(path.join(SRC, "langues", langue, "app.js"), "utf8")); if (!m) throw new Error(langue + " : pas de nom pour " + cle); return m[1]; };
const T = {
  en: "In the menu, every line is now drawn in outline, and each has its own drawing: a mortarboard for “{classes}”, a curve for “{stats}”, a podium for “{joueurs}”, the cup for tournaments, an hourglass for “{cours}”, a lightning bolt for “{duels}”. In Analyse, “{charger}” has its own drawing too.",
  fr: "Dans le menu, toutes les lignes sont maintenant dessinées au trait, et chacune a son propre dessin : une toque pour « {classes} », une courbe pour « {stats} », un podium pour « {joueurs} », la coupe pour les tournois, un sablier pour « {cours} », un éclair pour « {duels} ». Dans Analyser, « {charger} » a aussi son propre dessin.",
  es: "En el menú, todas las líneas se dibujan ahora con trazo, y cada una tiene su propio dibujo: un birrete para «{classes}», una curva para «{stats}», un podio para «{joueurs}», la copa para los torneos, un reloj de arena para «{cours}», un rayo para «{duels}». En Analizar, «{charger}» también tiene su propio dibujo.",
  pt: "No menu, todas as linhas são agora desenhadas a traço, e cada uma tem o seu próprio desenho: um capelo para “{classes}”, uma curva para “{stats}”, um pódio para “{joueurs}”, a taça para os torneios, uma ampulheta para “{cours}”, um raio para “{duels}”. Em Analisar, “{charger}” também tem o seu próprio desenho.",
  de: "Im Menü sind jetzt alle Zeilen als Umriss gezeichnet, und jede hat ihr eigenes Symbol: ein Doktorhut für „{classes}“, eine Kurve für „{stats}“, ein Podest für „{joueurs}“, der Pokal für die Turniere, eine Sanduhr für „{cours}“, ein Blitz für „{duels}“. In Analysieren hat „{charger}“ ebenfalls ein eigenes Symbol.",
  ru: "В меню все строки теперь нарисованы контуром, и у каждой свой рисунок: академическая шапочка для «{classes}», кривая для «{stats}», пьедестал для «{joueurs}», кубок для турниров, песочные часы для «{cours}», молния для «{duels}». В разделе «Анализ» у строки «{charger}» тоже свой рисунок.",
  it: "Nel menu, tutte le righe ora sono disegnate a tratto, e ognuna ha il suo disegno: un tocco per «{classes}», una curva per «{stats}», un podio per «{joueurs}», la coppa per i tornei, una clessidra per «{cours}», un fulmine per «{duels}». In Analizza, anche «{charger}» ha il suo disegno.",
  tr: "Menüde artık bütün satırlar çizgiyle çiziliyor ve her birinin kendi çizimi var: “{classes}” için bir mezuniyet kepi, “{stats}” için bir eğri, “{joueurs}” için bir kürsü, turnuvalar için kupa, “{cours}” için bir kum saati, “{duels}” için bir şimşek. Analiz et sekmesinde “{charger}” de kendi çizimine kavuştu.",
  pl: "W menu wszystkie wiersze są teraz rysowane konturem, a każdy ma własny rysunek: biret dla „{classes}”, krzywa dla „{stats}”, podium dla „{joueurs}”, puchar dla turniejów, klepsydra dla „{cours}”, błyskawica dla „{duels}”. W zakładce Analizuj „{charger}” też ma własny rysunek.",
  id: "Di menu, semua baris kini digambar dengan garis, dan masing-masing punya gambarnya sendiri: topi wisuda untuk “{classes}”, kurva untuk “{stats}”, podium untuk “{joueurs}”, piala untuk turnamen, jam pasir untuk “{cours}”, petir untuk “{duels}”. Di Analisis, “{charger}” juga punya gambarnya sendiri."
};
for (const [langue, texte] of Object.entries(T)) {
  if (!Array.isArray(e[langue]) || e[langue].length !== 2) throw new Error(langue + " : entree inattendue");
  e[langue][1] = texte.replace(/\{(\w+)\}/g, (x, k) => nomDe(langue, CLES[k]));
  /* Le nom de la ligne « Charger une partie » etait deja cite par l'ancien texte : il doit toujours y etre. */
  if (/[{}]/.test(e[langue][1])) throw new Error(langue + " : un nom manque");
}
/* En francais, les espaces des guillemets et des deux-points sont insecables dans le fichier ? On garde l'ecriture du fichier : des espaces simples, le site les lie a l'affichage. */
fs.writeFileSync(F, JSON.stringify(N, null, 1) + "\n");
console.log(e.fr[1]); console.log(e.en[1]); console.log(e.ru[1]);
