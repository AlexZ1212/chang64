/* Verification automatique de chang64.

   Lancement : node tests/check_cliquet_enveloppes.js (n'a pas besoin de site/)
               node tests/check_cliquet_enveloppes.js --resserrer   apres avoir retire des enveloppes
               node tests/check_cliquet_enveloppes.js --ref=main    le meme compte sur une autre version (rien n'est verifie)

   Ce que ce test garde (2026-11-28, etape 1B du plan capacite a grandir) :
   LE CLIQUET DES ENVELOPPES. Une « enveloppe », c'est un fichier qui remplace
   apres coup une fonction du programme par la sienne :

       const av = setMode; setMode = function () { ... av.apply(this, arguments) ... };

   Le programme en comptait 149 le 28/11 (142 au releve automatique de l'etat
   des lieux, qui ne voyait ni `x = f(x)` ni pourquoi.js), sur 78 fonctions. L'ordre de
   chargement des fichiers faisait alors partie du comportement, sans que
   rien ne le dise : c'est la source des bugs du 27/11 (fenetre « Pret »
   perdue, deux onglets allumes) et ce qui empeche de charger un onglet a la
   demande. L'aiguillage central (aiguillage.js) les remplace une a une par
   des abonnes dont l'ordre est ecrit.

   Ce test compte les enveloppes fonction par fonction et les compare au
   releve garde dans tests/cliquet_enveloppes.json :
   - une fonction enveloppee une fois de plus, ou une fonction nouvelle dans
     la liste : ECHEC. On s'abonne par abonner() a un point d'aiguillage ; s'il
     n'existe pas encore pour cette fonction, on la fait migrer (mode d'emploi
     en tete d'aiguillage.js) ;
   - une fonction enveloppee moins qu'au releve : ECHEC aussi, avec la
     commande qui resserre le releve (--resserrer). Le compteur ne fait donc
     que descendre, et jamais par compensation (deux de moins ici, deux de
     plus la).
   - les fonctions deja passees par l'aiguillage (setMode, finishPuzzle) ne
     doivent plus jamais etre remplacees.

   Comment c'est compte : chaque fichier du programme est lu par acorn ; on
   releve les fonctions declarees au premier niveau, puis toute affectation
   `nom = ...` a l'un de ces noms, ou qu'elle soit. S'y ajoutent trois
   enveloppes posees par nom, que l'arbre ne montre pas (direct_ecran.js :
   window[nom] pour newAmiGame et readHash ; compte.js : window.storage.set).
*/
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const acorn = require("acorn");
const SRC = path.join(__dirname, "..");
const RELEVE = path.join(__dirname, "cliquet_enveloppes.json");
const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a ? (a.includes("=") ? a.split("=")[1] : true) : null; };

/* Les fichiers du programme : le socle, le lot de badges_build.js (sauf les
   pictogrammes, fabriques a la construction), puis les fichiers a part. */
function fichiers() {
  const lot = fs.readFileSync(path.join(SRC, "badges_build.js"), "utf8").match(/readFileSync\(path\.join\(__dirname, "([a-z_0-9]+\.js)"\)/g).map(x => x.match(/"([^"]+)"\)$/)[1]);
  /* Et les lots charges a la demande (lots_build.js, 2026-11-29) : coach.js
     y est passe ; il est lu ici sur toutes les versions (--ref compris). */
  return [...new Set(["engine_browser.js", "pieces_browser.js", "aiguillage.js", "lots.js", "ui.js", "ui2.js", "ui3.js", ...lot, "lecons.js", "pourquoi.js",
    ...require(path.join(SRC, "lots_build.js")).fichiers()])];
}
function compter(lire) {
  const arbres = [];
  for (const f of fichiers()) {
    const code = lire(f);
    if (code === null) continue;
    arbres.push([f, acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", locations: true })]);
  }
  const declarees = new Set();
  for (const [, a] of arbres) for (const st of a.body) if (st.type === "FunctionDeclaration") declarees.add(st.id.name);
  const compte = {}, lieux = {};
  const noter = (nom, f, ligne) => { compte[nom] = (compte[nom] || 0) + 1; (lieux[nom] = lieux[nom] || []).push(f + ":" + ligne); };
  const voir = (n, f) => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "AssignmentExpression" && n.operator === "=" && n.left.type === "Identifier" && declarees.has(n.left.name)) noter(n.left.name, f, n.loc.start.line);
    for (const k in n) {
      const v = n[k];
      if (Array.isArray(v)) for (const x of v) voir(x, f);
      else if (v && typeof v.type === "string") voir(v, f);
    }
  };
  for (const [f, a] of arbres) voir(a, f);
  /* Posees par nom. */
  const de = lire("direct_ecran.js") || "", m = de.match(/for \(const nom of (\[[^\]]*\])\) \{\s*if \(typeof window\[nom\] !== "function"\) continue;\s*const av = window\[nom\];\s*window\[nom\] = function/);
  if (m) for (const nom of JSON.parse(m[1])) noter(nom, "direct_ecran.js", "par nom");
  const cp = lire("compte.js") || "";
  for (let i = cp.indexOf("window.storage.set=function"); i >= 0; i = cp.indexOf("window.storage.set=function", i + 1)) noter("window.storage.set", "compte.js", "par nom");
  return { compte, lieux, fonctions: declarees.size };
}
const total = c => Object.values(c).reduce((a, b) => a + b, 0);

if (arg("ref")) {
  const ref = arg("ref");
  const r = compter(f => { try { return execFileSync("git", ["show", ref + ":src/" + f], { cwd: SRC, encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }); } catch (e) { return null; } });
  console.log("Enveloppes dans " + ref + " : " + total(r.compte) + " sur " + Object.keys(r.compte).length + " fonctions (" + r.fonctions + " fonctions de premier niveau)");
  for (const [n, k] of Object.entries(r.compte).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) console.log("  " + String(k).padStart(2) + "  " + n + "  " + r.lieux[n].join(", "));
  process.exit(0);
}

const R = compter(f => fs.readFileSync(path.join(SRC, f), "utf8"));
const garde = JSON.parse(fs.readFileSync(RELEVE, "utf8"));

if (arg("resserrer")) {
  const neuf = {};
  let refus = 0;
  for (const [n, k] of Object.entries(R.compte)) {
    if (!(n in garde.enveloppes) || k > garde.enveloppes[n]) { refus++; console.log(" REFUS " + n + " : " + k + " enveloppe(s), " + (garde.enveloppes[n] || 0) + " au releve (" + R.lieux[n].join(", ") + ")"); }
    else neuf[n] = k;
  }
  if (refus) { console.log("\nLe releve ne se resserre que vers le bas : retire d'abord ces enveloppes."); process.exit(1); }
  const avant = total(garde.enveloppes);
  garde.enveloppes = Object.fromEntries(Object.entries(neuf).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
  garde.total = total(neuf);
  fs.writeFileSync(RELEVE, JSON.stringify(garde, null, 1) + "\n");
  console.log("Releve resserre : " + avant + " -> " + garde.total + " enveloppes, " + Object.keys(neuf).length + " fonctions.");
  process.exit(0);
}

let ok = 0, ko = 0;
function T(nom, vrai, detail) {
  if (vrai) { ok++; console.log("  ok  " + nom); }
  else { ko++; console.log(" FAIL " + nom + (detail ? "  -> " + detail : "")); }
}

console.log("\n--- Le cliquet ---");
const enPlus = Object.entries(R.compte).filter(([n, k]) => k > (garde.enveloppes[n] || 0));
T("aucune fonction n'est enveloppee une fois de plus qu'au releve", !enPlus.length,
  enPlus.map(([n, k]) => n + " : " + k + " au lieu de " + (garde.enveloppes[n] || 0) + " (" + R.lieux[n].join(", ") + ")").join(" ; ") +
  ". On ne remplace plus une fonction du programme : on s'abonne par abonner() (voir aiguillage.js)");
const enMoins = Object.entries(garde.enveloppes).filter(([n, k]) => (R.compte[n] || 0) < k);
T("le releve est a jour (il ne compte pas d'enveloppes disparues)", !enMoins.length,
  enMoins.map(([n, k]) => n + " : " + (R.compte[n] || 0) + " au lieu de " + k).join(" ; ") + ". Bravo : lance `node tests/check_cliquet_enveloppes.js --resserrer`");
T("le total est celui du releve (" + garde.total + ")", total(R.compte) === garde.total && total(garde.enveloppes) === garde.total, "compte " + total(R.compte) + ", releve " + total(garde.enveloppes) + ", total ecrit " + garde.total);
T("le total n'est jamais au-dessus du depart (" + garde.depart + " le 28/11/2026)", total(R.compte) <= garde.depart, String(total(R.compte)));

console.log("\n--- Les fonctions passees par l'aiguillage ---");
for (const n of garde.migrees) {
  T(n + " n'est plus remplacee nulle part", !R.compte[n], (R.lieux[n] || []).join(", "));
  T(n + " n'est plus dans le releve", !(n in garde.enveloppes));
}
/* Le point peut vivre ailleurs que dans ui.js (menuVue : menu.js, lot 2 du
   29/11) : on cherche dans tous les fichiers du programme. */
const ui = fichiers().map(f => { try { return fs.readFileSync(path.join(SRC, f), "utf8"); } catch (e) { return ""; } }).join("\n");
for (const [n, point] of Object.entries(garde.points))
  T(n + " passe par le point « " + point + " »", new RegExp("function " + n + "\\([^)]*\\)\\{return aiguiller\\(\"" + point.replace(/[:]/g, "\\$&") + "\",this,arguments,[A-Za-z]+\\);\\}").test(ui));

console.log("\n" + total(R.compte) + " enveloppes sur " + Object.keys(R.compte).length + " fonctions (depart : " + garde.depart + ").");
console.log("=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
