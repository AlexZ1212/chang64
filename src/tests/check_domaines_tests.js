/* Verification automatique de chang64.

   Lancement : node tests/check_domaines_tests.js (n'a pas besoin de site/)

   Ce que ce test garde (2026-11-28, etape 4A du plan capacite a grandir) :
   le classement des tests par domaine (tests/domaines.json), dont se sert
   run_tests.js pour --domaine, --touche et --depuis, ne se perime pas.
   - Chaque fichier de tests est range dans un domaine, un seul, et chaque
     test cite dans le classement existe encore.
   - Chaque fichier suivi par git est range quelque part : dans les sources
     d'un domaine, dans le socle qui lance tout, ou parmi les fichiers sans
     test. Un fichier oublie ferait lancer tout par prudence : ce test le
     signale pour qu'on le range.
   - Chaque motif du classement designe encore au moins un fichier.
   - Le socle contient les huit tests rapides prevus, et les quatre gros
     fichiers (29 min) ne tournent que pour la banque, les langues ou les
     explications.
   - Le choix lui-meme : ui.js lance tout, un fichier inconnu aussi, compte.js
     lance le compte et pas la banque, un fichier de test se lance lui-meme.
*/
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const SRC = path.join(__dirname, "..");
const RACINE = path.join(SRC, "..");
const { lireDomaines, correspond, choisir, normaliser, nomDeTest } = require("../run_tests.js");

let ok = 0, ko = 0;
function T(nom, vrai, detail) {
  if (vrai) { ok++; console.log("  ok  " + nom); }
  else { ko++; console.log(" FAIL " + nom + (detail ? "  -> " + detail : "")); }
}

const D = lireDomaines();
const noms = Object.keys(D.domaines);

console.log("\n--- Les fichiers de tests ---");
const tests = [
  ...fs.readdirSync(path.join(SRC, "tests")).filter(f => f.endsWith(".js")),
  ...fs.readdirSync(SRC).filter(f => /^(uitest|sitetest|i18ntest|banniertest).*\.js$/.test(f))
].map(f => f.replace(/\.js$/, ""));
const ranges = {};
for (const d of noms) for (const t of D.domaines[d].tests) (ranges[t] = ranges[t] || []).push(d);
const sansDomaine = tests.filter(t => !ranges[t]);
T("chaque fichier de tests est range dans un domaine (" + tests.length + " fichiers)", !sansDomaine.length,
  sansDomaine.length + " a ranger dans tests/domaines.json : " + sansDomaine.join(", "));
const doubles = Object.entries(ranges).filter(([, ds]) => ds.length > 1);
T("aucun test range dans deux domaines", !doubles.length, doubles.map(([t, ds]) => t + " (" + ds.join(", ") + ")").join(" ; "));
const fantomes = Object.keys(ranges).filter(t => !tests.includes(t));
T("chaque test cite dans le classement existe", !fantomes.length, fantomes.join(", "));

console.log("\n--- Le socle et les gros fichiers ---");
const socleAttendu = ["check_sante_du_site", "check_poids_script", "check_csp", "check_service_worker",
  "check_source_compacte", "check_structure_et_stockage", "check_non_regression", "uitest"];
const manque = socleAttendu.filter(t => !D.domaines.socle.tests.includes(t));
T("le socle contient les huit tests prevus", !manque.length, manque.join(", "));
T("le socle contient ce test-ci", D.domaines.socle.tests.includes("check_domaines_tests"));
const gros = { check_banque_exercices: "banque", uitest5: "banque", check_bascule_langue: "langues", check_explication_coups: "explications" };
for (const [t, d] of Object.entries(gros))
  T(t + " ne tourne que dans le domaine " + d, (ranges[t] || []).join() === d, (ranges[t] || []).join(", "));

console.log("\n--- Les fichiers suivis par git ---");
let suivis = [];
try { suivis = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: RACINE, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\n").filter(Boolean); }
catch (e) { console.log("  (git absent : controle des fichiers suivis saute)"); }
if (suivis.length) {
  const tousMotifs = [...D.lance_tout, ...D.sans_test, ...noms.flatMap(d => D.domaines[d].sources)];
  const orphelins = suivis.filter(f => !nomDeTest(f) && !correspond(f, tousMotifs));
  T("chaque fichier suivi est range quelque part (" + suivis.length + " fichiers)", !orphelins.length,
    orphelins.length + " a ranger dans tests/domaines.json (sinon --touche lance tout) : " + orphelins.slice(0, 15).join(", "));
  const morts = tousMotifs.filter(m => !suivis.some(f => correspond(f, [m])));
  T("chaque motif du classement designe encore un fichier", !morts.length, [...new Set(morts)].join(", "));
}

console.log("\n--- Le choix des tests ---");
const textes = { check_cite: "require('../compte.js')", check_autre: "rien" };
const tous = [...tests, "check_cite", "check_autre"];
const c = (opts) => choisir(opts, D, tous, textes);
T("ui.js lance tout", c({ touche: ["src/ui.js"] }).tout);
T("template.html lance tout", c({ touche: ["template.html"] }).tout);
T("un outil de tests lance tout", c({ touche: ["src/tests/outils/page_langue.js"] }).tout);
T("un fichier inconnu lance tout par prudence", c({ touche: ["src/fichier_qui_n_existe_pas.js"] }).tout);
const compte = c({ touche: ["src/compte.js"] });
T("compte.js ne lance pas tout", !compte.tout);
T("compte.js lance le compte", compte.tests.has("check_compte_synchro") && compte.tests.has("check_ligues"));
T("compte.js lance le socle", socleAttendu.every(t => compte.tests.has(t)));
T("compte.js ne lance pas la banque", !compte.tests.has("check_banque_exercices"));
T("compte.js lance un test qui le cite", compte.tests.has("check_cite") && !compte.tests.has("check_autre"));
T("chemin Windows et chemin court reviennent au meme", normaliser("src\\compte.js") === "src/compte.js" && normaliser("compte.js") === "src/compte.js");
const app = c({ touche: ["src/apprendre.js"] });
T("apprendre.js lance Apprendre, pas les langues", app.tests.has("check_onglet_apprendre") && !app.tests.has("check_bascule_langue"));
T("une lecon du chemin lance Apprendre", c({ touche: ["src/chemin/mats.json"] }).tests.has("check_chemin_positions"));
T("une tranche de la banque lance check_banque_exercices", c({ touche: ["src/banque/tranche-003.json"] }).tests.has("check_banque_exercices"));
T("une langue lance check_bascule_langue", c({ touche: ["src/langues/de/app.js"] }).tests.has("check_bascule_langue"));
const doc = c({ touche: ["design/capacite/etat-des-lieux.md"] });
T("un document ne lance que le socle", !doc.tout && doc.tests.size === D.domaines.socle.tests.length);
const lui = c({ touche: ["src/tests/check_makruk.js"] });
T("un fichier de tests se lance lui-meme", lui.tests.has("check_makruk") && !lui.tout && lui.tests.size === D.domaines.socle.tests.length + 1);
T("--domaine lance le domaine et le socle", (() => { const x = c({ domaines: ["membres"] }); return x.tests.has("check_partie_fil") && x.tests.has("uitest") && !x.tout; })());
let refus = false;
try { c({ domaines: ["inexistant"] }); } catch (e) { refus = /Domaine inconnu/.test(e.message); }
T("un domaine inconnu est refuse", refus);
T("* ne traverse pas les dossiers", !correspond("src/ds/icones/favicon.svg", ["src/ds/*.svg"]) && correspond("src/ds/signe.svg", ["src/ds/*.svg"]));
T("** traverse les dossiers", correspond("src/functions/api/compte/[[route]].js", ["src/functions/api/compte/**"]));

console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
