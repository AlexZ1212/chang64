/* Verification automatique de chang64.
   Lancement : node tests/check_pictos_menu.js

   Refonte UI, lot 8 « pictos » (2026-12-07). Liste de coherence d'Alexandre
   du 2/12 : « pictos pleins vs picto creux, utilisation de 2x le meme picto ».
   Ses choix sur la planche 34 :
   - dans le menu, « Mon compte » passe au trait comme les autres lignes ;
   - la coupe veut dire « tournoi » partout : elle va a « Mes tournois », au
     trait, et « Meilleurs joueurs » prend le podium ;
   - « Mes classes » prend une toque, « Statistiques » une courbe qui monte :
     deux lignes n'ont plus le meme histogramme ;
   - dans Analyser, « Charger une partie » prend une feuille et une fleche
     vers le haut (« car on charge une partie ») : la carte portait les fiches
     et le cavalier de la bibliotheque d'Explorer.
   Puis, sur la planche 36 (« Le picto duels entre membre ne me convient
   pas ») : les deux lignes qui portaient les pieces pleines de leur carte
   passent au trait elles aussi, un sablier pour « Parties en cours », un
   eclair pour « Duels entre membres » (son idee).
   Regle : un picto, un sens, un trait. Les lignes du menu sont dessinees au
   trait (Phosphor, graisse normale), deux lignes n'ont jamais le meme dessin.
   Une seule exception : « Objectif du jour » garde son anneau, qui se remplit.

   Ce test lit la source de la page et les pictos des cartes. Savoir si un
   dessin est plein ou au trait se mesure sur l'image (design/refonte-ui/
   lots/8-pictos/encre.js) : ici, chaque dessin du menu est reconnu a son
   debut et a sa longueur. Une ligne nouvelle, ou un dessin change, fait
   echouer le test : mesurer le nouveau dessin, puis l'ajouter a la liste. */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..");
let ok = 0, ko = 0;
function T(nom, cond, detail) { if (cond) { ok++; console.log("  OK   " + nom); } else { ko++; console.log("  FAIL " + nom + (detail ? "  -> " + detail : "")); } }

const page = fs.readFileSync(path.join(SRC, "template.html"), "utf8");
const debut = page.indexOf('id="menuTiroir"'), fin = page.indexOf('data-t="Without an account"', debut);
const menu = page.slice(debut, fin);
const lignes = [...menu.matchAll(/<button type="button" class="tiroir-lien"[^>]*>([\s\S]*?)<\/button>/g)].map(m => {
  const d = [...m[1].matchAll(/ d="([^"]+)"/g)].map(x => x[1]);
  return { nom: (/data-t="([^"]+)"/.exec(m[1]) || [])[1] || "?", boite: (/viewBox="([^"]+)"/.exec(m[1]) || [])[1] || "", d: d.length === 1 ? d[0] : null, plein: /class="tiroir-ico[^"]*"/.test(m[1]) };
});

console.log("--- Le menu : 22 lignes, chacune son dessin ---");
T("le menu est trouve dans la page", debut > 0 && fin > debut);
T("22 lignes", lignes.length === 22, String(lignes.length));
/* Le debut du trace (26 caracteres) et sa longueur : les dessins au trait, mesures un par un. */
const AU_TRAIT = {
  "My account": ["M230.92,212c-15.23-26.33-3", 240],
  "Continue on another device": ["M213.66,181.66l-32,32a8,8,", 272],
  "Top players": ["M112.41,102.53a8,8,0,0,1,5", 324],
  "My friends": ["M117.25,157.92a60,60,0,1,0", 406],
  "Games in progress": ["M200,75.64V40a16,16,0,0,0-", 321],
  "Member duels": ["M215.79,118.17a8,8,0,0,0-5", 276],
  "My class": ["M216,40H40A16,16,0,0,0,24,", 411],
  "My classes": ["M251.76,88.94l-120-64a8,8,", 554],
  "My tournaments": ["M232,64H208V48a8,8,0,0,0-8", 419],
  "Weekly challenges": ["M227.32,48.75A8,8,0,0,0,21", 911],
  "Statistics": ["M232,208a8,8,0,0,1-8,8H32a", 250],
  "Badges": ["M216,96A88,88,0,1,0,72,163", 372],
  "Preferences": ["M40,88H73a32,32,0,0,0,62,0", 260],
  "Accessibility": ["M160,40a32,32,0,1,0-32,32A", 635],
  "Language": ["M128,24h0A104,104,0,1,0,23", 534],
  "Install the app": ["M176,16H80A24,24,0,0,0,56,", 211],
  "Reset my progress": ["M224,128a96,96,0,0,1-94.71", 225],
  "Invite to chang64": ["M176,160a39.89,39.89,0,0,0", 307],
  "What's new": ["M197.58,129.06,146,110l-19", 566],
  "Legal notice": ["M239.43,133l-32-80h0a8,8,0", 561],
  "Privacy": ["M208,40H48A16,16,0,0,0,32,", 436]
};
/* La seule exception voulue : l'anneau de l'objectif, qui n'est pas un trace Phosphor. */
const EXCEPTIONS = ["Daily goal"];
const inconnues = lignes.filter(l => !AU_TRAIT[l.nom] && !EXCEPTIONS.includes(l.nom)).map(l => l.nom);
T("chaque ligne est connue de ce test", !inconnues.length, inconnues.join(", "));
const changes = lignes.filter(l => AU_TRAIT[l.nom] && !(l.boite === "0 0 256 256" && l.d && l.d.startsWith(AU_TRAIT[l.nom][0]) && l.d.length === AU_TRAIT[l.nom][1])).map(l => l.nom + " (" + (l.d || "").slice(0, 26) + " " + (l.d || "").length + ")");
T("21 lignes au trait, chacune avec le dessin mesure", Object.keys(AU_TRAIT).length === 21 && !changes.length, changes.join(" ; "));
T("l'anneau de l'objectif est la", EXCEPTIONS.every(n => lignes.some(l => l.nom === n)));
{
  /* Plus rien n'est pose dans le menu par le programme : la page porte tous les dessins. */
  const jouer = fs.readFileSync(path.join(SRC, "jouer.js"), "utf8");
  T("jouer.js ne pose plus de pieces dans le menu", !["menuCorrLigne svg", "data-vue-defis-membres] svg", 'classList.add("duo")'].some(x => jouer.includes(x)) && !page.includes("tiroir-ico.duo") && !page.includes("tiroir-ico duo"));
}
const parDessin = {};
for (const l of lignes) if (l.d && !EXCEPTIONS.includes(l.nom)) (parDessin[l.d] = parDessin[l.d] || []).push(l.nom);
const doubles = Object.values(parDessin).filter(x => x.length > 1).map(x => x.join(" et "));
T("deux lignes n'ont jamais le meme dessin", !doubles.length, doubles.join(" ; "));

console.log("\n--- Les anciens dessins ne sont plus dans le menu ---");
/* Le bonhomme plein et l'histogramme ; la coupe pleine, juste en dessous. */
T("plus de bonhomme plein", !menu.includes("M230.93,220a8,8,0,0,1-6.93,4H32"));
T("plus d'histogramme", !menu.includes("M224,200h-8V40a8,8,0,0,0-8-8H152a8,8,0,0,0-8,8V80H96"));
{
  /* La coupe : au trait sur « Mes tournois », pleine en accent sur la carte et dans l'arene d'un tournoi. */
  const tn = fs.readFileSync(path.join(SRC, "tournoi_ecrans.js"), "utf8"), m = /const TN_COUPE = "([^"]+)"/.exec(tn);
  const coupeMenu = (lignes.find(l => l.nom === "My tournaments") || {}).d || "";
  T("plus de coupe pleine", !!m && !menu.includes(m[1]));
  T("la coupe du tournoi : pleine sur sa carte, au trait dans le menu", !!m && m[1] !== coupeMenu && m[1].startsWith("M232,64H208V48") && coupeMenu.startsWith("M232,64H208V48"));
  T("la coupe n'est plus a « Meilleurs joueurs »", !((lignes.find(l => l.nom === "Top players") || {}).d || "").startsWith("M232,64H208V48"));
}

console.log("\n--- Les cartes : un dessin, un sens ---");
{
  const { PICTOS } = require(path.join(SRC, "pictos_build.js"));
  const nu = s => (s || "").replace(/<g transform="scale\([^)]*\)">/g, "<g>");
  T("« Charger une partie » a son dessin", !!PICTOS.ana_charger && nu(PICTOS.ana_charger) !== nu(PICTOS.biblio));
  T("ce n'est plus les fiches de la bibliotheque", !/<rect x="-9" y="-19"/.test(PICTOS.ana_charger) && /<rect x="-9" y="-19"/.test(PICTOS.biblio));
  T("une feuille et une fleche vers le haut, en aplat", /M213\.66,82\.34l-56-56/.test(PICTOS.ana_charger) && /fill="currentColor"/.test(PICTOS.ana_charger), (PICTOS.ana_charger || "").slice(0, 120));
  /* Les trois cartes du haut d'Analyser : trois dessins differents. */
  const trois = ["ana_parties", "ana_charger", "stylo"].map(k => nu(PICTOS[k]));
  T("les trois cartes d'Analyser ont trois dessins", new Set(trois).size === 3);
  /* Deux pictos de carte au meme dessin : seulement quand ils disent la meme chose. */
  /* « motif » est le picto general des exemples tactiques : la fourchette de cavalier, par choix. */
  const MEME_SENS = [["erreurs", "ana_parties"], ["exercices", "ana_err_exercice"], ["sprint", "ana_err_sprint"], ["motif", "motif_knight_fork"]];
  const cles = Object.keys(PICTOS), pareils = [];
  const coeur = s => nu(s).replace(/<g transform="[^"]*">/g, "<g>");
  for (let i = 0; i < cles.length; i++) for (let j = i + 1; j < cles.length; j++) if (coeur(PICTOS[cles[i]]) === coeur(PICTOS[cles[j]]) && !MEME_SENS.some(p => p.includes(cles[i]) && p.includes(cles[j]))) pareils.push(cles[i] + " = " + cles[j]);
  T("aucun autre dessin de carte ne sert deux fois", !pareils.length, pareils.join(" ; "));
}

console.log("\n--- La nouveaute est annoncee dans les 10 langues ---");
{
  const N = JSON.parse(fs.readFileSync(path.join(SRC, "nouveautes.json"), "utf8"));
  const e = N.find(x => x.fr && /pictos accordés dans le menu/.test(x.fr[0]));
  const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
  T("l'entree existe", !!e);
  T("dix langues, un titre et un texte", !!e && LANGUES.every(l => Array.isArray(e[l]) && e[l].length === 2 && e[l][0].length > 8 && e[l][1].length > 60), e ? LANGUES.filter(l => !e[l]).join(" ") : "");
  /* Chaque texte cite les lignes par le nom qu'elles ont dans le menu de sa langue. */
  const manque = [];
  for (const l of LANGUES) { if (!e || !e[l]) continue;
    const dico = l === "en" ? null : fs.readFileSync(path.join(SRC, "langues", l, "app.js"), "utf8");
    for (const k of ["My classes", "Statistics", "Top players", "Games in progress", "Member duels", "Load a game"]) {
      const mot = dico ? (new RegExp('"' + k + '":"([^"]+)"').exec(dico) || [])[1] : k;
      if (!mot || !e[l][1].includes(mot)) manque.push(l + " : " + k); } }
  T("chaque langue cite ses propres noms de lignes", !manque.length, manque.join(" ; "));
  T("ni « · » ni tiret long", !!e && LANGUES.every(l => !/[·—]/.test(e[l].join(" "))));
}

console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
