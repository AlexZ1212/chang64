/* Nom de l'ouverture en partie et dans « Tes parties », dans la langue de la
   page (2026-12-06). Avant : « B40 | Sicilian Defense: French Variation »
   sur une partie en francais.
   Lancement : node tests/check_noms_ouvertures_partie.js (apres node build_site.js)

   Verifie : un fichier de noms par langue (sauf l'anglais), annonce dans le
   bloc de langue, aligne sur le livre ; la traduction francaise et allemande
   d'un exemple ; l'affichage passe par nomOuverture() ; les medailles
   d'ouvertures (badges.js) lisent toujours le nom anglais du livre. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const { SITE } = require("./outils/page_langue.js");
const SRC = path.join(__dirname, "..");
const { CODES } = require("../langues/registre.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const page = l => fs.readFileSync(path.join(SITE, l === "en" ? "" : l, "index.html"), "utf8");
const bloc = h => JSON.parse(h.match(/<script type="application\/json" id="langue">([\s\S]*?)<\/script>/)[1]);
const livre = JSON.parse(fs.readFileSync(path.join(SITE, "openings-book.json"), "utf8"));

T("la page anglaise n'annonce pas de fichier de noms", !("nomsOuvertures" in bloc(page("en"))));
const fichiers = {};
for (const l of CODES.filter(c => c !== "en")) {
  const b = bloc(page(l));
  const url = b.nomsOuvertures || "";
  const f = path.join(SITE, url.split("?")[0]);
  const present = /^\/data\/noms-ouvertures-[a-z]+\.json\?v=[0-9a-f]+$/.test(url) && fs.existsSync(f);
  T(l + " : le bloc de langue annonce son fichier de noms, qui existe", present, url);
  if (!present) continue;
  const d = JSON.parse(fs.readFileSync(f, "utf8"));
  fichiers[l] = d;
  T(l + " : une famille par famille du livre, dans le meme ordre", Array.isArray(d.f) && d.f.length === livre.f.length && d.f.every(x => typeof x === "string" && x), d.f && d.f.length);
  T(l + " : des variantes traduites", d.v && Object.keys(d.v).length > 500, d.v && Object.keys(d.v).length);
}

/* nomOuverture() telle qu'elle est dans ui2.js, sur deux exemples */
const ui2 = fs.readFileSync(path.join(SRC, "ui2.js"), "utf8");
const src = ui2.match(/function nomOuverture\(o\)\{[\s\S]*?\n\}/);
T("ui2.js definit nomOuverture()", !!src);
const fam = livre.f.indexOf("Sicilian Defense");
const o = { name: "Sicilian Defense: French Variation", eco: "B40", fi: fam, v: "French Variation" };
function essai(lang, noms) {
  const ctx = { NOMS_OUV: noms, OPENING_DATA: livre, LANG: lang, o };
  vm.createContext(ctx);
  vm.runInContext(src[0] + "\nresultat = nomOuverture(o);", ctx);
  return ctx.resultat;
}
if (src) {
  T("en francais : « Défense sicilienne : Variante française » (espace insécable)", essai("fr", fichiers.fr) === "Défense sicilienne : Variante française", essai("fr", fichiers.fr));
  T("en allemand : « Sizilianische Verteidigung: Französische Variante »", essai("de", fichiers.de) === "Sizilianische Verteidigung: Französische Variante", essai("de", fichiers.de));
  T("sans fichier (anglais, ou pas encore arrive) : le nom anglais", essai("en", null) === o.name, essai("en", null));
}
T("le libelle de la partie passe par nomOuverture()", /const label=o\.eco\+" \| "\+nomOuverture\(o\);/.test(ui2));
T("la ligne de « Tes parties » passe par nomOuverture()", /echapper\(nomOuverture\(op\)\)/.test(ui2));
T("le lien de la partie cherche toujours la page par le nom anglais", /const family=o\.name\.split\(":"\)\[0\]\.trim\(\);/.test(ui2));
const badges = fs.readFileSync(path.join(SRC, "badges.js"), "utf8");
T("les medailles d'ouvertures lisent le nom anglais du livre", /nom=o&&o\.name\|\|""/.test(badges) && !/nomOuverture/.test(badges));

console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
