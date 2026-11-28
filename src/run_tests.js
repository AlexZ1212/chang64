#!/usr/bin/env node
/* Lance toutes les verifications de chang64 et affiche un bilan.

   MODE D'EMPLOI EN TROIS LIGNES (2026-11-28)
     node run_tests.js --ensemble=6                 la suite complete : OBLIGATOIRE avant chaque publication
     node run_tests.js --ensemble=6 --depuis=main   seulement les domaines touches depuis main (plus le socle)
     node run_tests.js --fragiles                   les tests qui ont du etre relances seuls, du plus fragile au moins fragile

   Usage :
     node build_site.js        (obligatoire : les tests lisent site/)
     node run_tests.js

   Tests cibles (etape 4A du plan capacite a grandir, 2026-11-28). Le
   classement est dans tests/domaines.json. Le domaine « socle » (environ
   deux minutes) est toujours lance en plus.
     --domaine=compte,apprendre   les tests de ces domaines
     --touche=src/compte.js       les domaines qui concernent ce fichier (plusieurs : separes par des virgules)
     --depuis=main                les fichiers modifies par rapport a main (commits de la branche,
                                  changements non commites et fichiers nouveaux), puis comme --touche
     --voir                       dit seulement ce qui serait lance, sans rien lancer
   Toucher le socle du programme (ui*.js, template.html, build_site.js,
   engine.js...) lance tout, comme un fichier source qui n'est range nulle part.
   Un test qui cite le fichier touche par son nom est lance aussi. Les options
   se combinent. Sans aucune de ces options, la suite est exactement celle
   d'avant.

   Plus vite, plusieurs fichiers de tests a la fois (2026-11-21) :
     node run_tests.js --ensemble=6        (ou le lanceur suite_complete.cmd)
   Les fichiers sont independants (aucun fichier ni port partage), on peut donc
   en lancer plusieurs en meme temps. Mesure sur la machine d'Alexandre (4
   coeurs, 8 fils), meme site construit, meme bilan de 4 563 verifications :
   un par un 46 min, a 4 19 min, a 6 10 min. Au-dela de 6 on ne gagne plus
   rien : check_banque_exercices dure a lui seul 10 min quand la machine est
   chargee. Le journal garde le meme ordre et le meme bilan. Quelques tests lisent l'ecran
   apres une courte attente et peuvent echouer quand la machine est chargee :
   tout fichier en echec est donc RELANCE SEUL a la fin, et c'est ce second
   passage qui compte. Un vrai defaut echoue les deux fois.

   Tests fragiles (etape 4B, 2026-11-28) : chaque passage et chaque relance
   seule sont notes dans journal-fragiles.jsonl (a cote de ce fichier, ignore
   par git). --fragiles en fait le bilan : un test qui echoue a plusieurs et
   passe seul est fragile ; un test qui echoue aussi seul est un vrai defaut.

   Facultatif, pour la suite de non-regression :
     CHANG64_BASELINE=/chemin/vers/le/site/en/ligne node run_tests.js
   Elle compare alors le site genere a celui deja publie et signale toute page
   qui disparaitrait sans redirection. Sans cette variable, elle est ignoree.
*/
const { execFile, execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const HERE = __dirname;
const RACINE = path.join(HERE, "..");
const DOMAINES = path.join(HERE, "tests", "domaines.json");
const JOURNAL = path.join(HERE, "journal-fragiles.jsonl");

/* Les suites d'origine du projet, au format "  ok  " / " FAIL ". */
const SUITES = fs.readdirSync(HERE)
  .filter(f => /^(uitest|sitetest|i18ntest|banniertest).*\.js$/.test(f))
  .sort();

/* Les suites de verification, au format "N OK, N FAIL". */
const CHECKS = fs.existsSync(path.join(HERE, "tests"))
  ? fs.readdirSync(path.join(HERE, "tests")).filter(f => f.endsWith(".js")).sort()
  : [];

/* ---------- Classement par domaine (4A) ---------- */

function lireDomaines() { return JSON.parse(fs.readFileSync(DOMAINES, "utf8")); }

/* Un motif de domaines.json en expression : * = un nom, ** = tout dessous. */
function motifRegex(m) {
  const r = m.split("**").map(p => p.split("*").map(s => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*")).join(".*");
  return new RegExp("^" + r + "$");
}
function correspond(fichier, motifs) { return (motifs || []).some(m => motifRegex(m).test(fichier)); }

/* Un chemin donne a la main ou par git, ramene a la racine du depot avec des /. */
function normaliser(p) {
  let f = p.trim().replace(/\\/g, "/");
  if (path.isAbsolute(p)) f = path.relative(RACINE, p).replace(/\\/g, "/");
  f = f.replace(/^\.\//, "");
  if (!/^src\//.test(f) && !fs.existsSync(path.join(RACINE, f)) && (fs.existsSync(path.join(HERE, f)) || !f.includes("/") || /^(tests|langues|chemin|banque|functions)\//.test(f))) f = "src/" + f;
  return f;
}

/* Le nom de test (sans .js) que designe un fichier, ou "". */
function nomDeTest(f) {
  let m = f.match(/^src\/tests\/([^/]+)\.js$/);
  if (m) return m[1];
  m = f.match(/^src\/((?:uitest|sitetest|i18ntest|banniertest)[^/]*)\.js$/);
  return m ? m[1] : "";
}

/* Les fichiers modifies depuis une reference git : commits de la branche
   (depuis l'ancetre commun), changements non commites, fichiers nouveaux. */
function fichiersDepuis(ref) {
  const git = args => execFileSync("git", args, { cwd: RACINE, encoding: "utf8" }).split("\n").map(s => s.trim()).filter(Boolean);
  const base = git(["merge-base", ref, "HEAD"])[0];
  return [...new Set([
    ...git(["diff", "--name-only", base, "HEAD"]),
    ...git(["diff", "--name-only", "HEAD"]),
    ...git(["ls-files", "--others", "--exclude-standard"])
  ])];
}

/* Ce qu'il faut lancer. Rend { tout, tests:Set, raisons:[] }. tousLesTests :
   les noms (sans .js) des fichiers de tests presents. */
function choisir({ domaines = [], touche = [] }, D, tousLesTests, textes) {
  const tests = new Set(D.domaines.socle.tests), raisons = [];
  let tout = false;
  for (const d of domaines) {
    if (!D.domaines[d]) throw new Error("Domaine inconnu : " + d + " (connus : " + Object.keys(D.domaines).join(", ") + ")");
    D.domaines[d].tests.forEach(t => tests.add(t));
    raisons.push("domaine " + d);
  }
  for (const brut of touche) {
    const f = normaliser(brut);
    const t = nomDeTest(f);
    if (t) {
      if (tousLesTests.includes(t)) { tests.add(t); raisons.push(f + " : le test lui-meme"); }
      else raisons.push(f + " : test absent (supprime ?), rien a lancer");
      continue;
    }
    if (correspond(f, D.lance_tout)) { tout = true; raisons.push(f + " : socle du programme, tout est lance"); continue; }
    const ds = Object.keys(D.domaines).filter(d => correspond(f, D.domaines[d].sources));
    ds.forEach(d => D.domaines[d].tests.forEach(x => tests.add(x)));
    /* Un test qui cite le fichier par son nom le lit, donc le verifie. */
    const cite = /^src\//.test(f) ? f.slice(4) : "";
    const cites = [];
    if (cite && /\.(js|json|html)$/.test(cite)) {
      const esc = cite.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp("(^|[^\\w./-]|\\.\\./)" + esc + "($|[^\\w])");
      for (const [nom, texte] of Object.entries(textes || {})) if (re.test(texte) && !tests.has(nom)) { tests.add(nom); cites.push(nom); }
    }
    if (ds.length) raisons.push(f + " : " + ds.join(", ") + (cites.length ? " (+ cite par " + cites.join(", ") + ")" : ""));
    else if (correspond(f, D.sans_test)) raisons.push(f + " : sans test propre" + (cites.length ? " (cite par " + cites.join(", ") + ")" : ""));
    else { tout = true; raisons.push(f + " : range dans aucun domaine de tests/domaines.json, tout est lance par prudence"); }
  }
  return { tout, tests, raisons };
}

/* ---------- Journal des tests fragiles (4B) ---------- */

function noter(entree) {
  try { fs.appendFileSync(JOURNAL, JSON.stringify(Object.assign({ date: new Date().toISOString() }, entree)) + "\n"); } catch (e) {}
}

function bilanFragiles() {
  let lignes = [];
  try { lignes = fs.readFileSync(JOURNAL, "utf8").split("\n").filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) {}
  const passages = lignes.filter(l => l.type === "passage");
  if (!passages.length) { console.log("\nAucun passage note pour l'instant (" + path.basename(JOURNAL) + " absent ou vide).\n"); return; }
  const parTest = {};
  for (const l of lignes.filter(l => l.type === "relance")) {
    const f = parTest[l.test] || (parTest[l.test] = { fragile: 0, defaut: 0, dates: [] });
    if (l.seul === "ok") { f.fragile++; f.dates.push(l.date.slice(0, 10)); } else f.defaut++;
  }
  /* Un passage complet ne liste pas ses tests : il compte pour tous. Un
     passage cible ne compte que pour les tests qu'il a lances. */
  const complets = passages.filter(p => !p.tous).length;
  const recalcule = {};
  for (const t of Object.keys(parTest)) recalcule[t] = complets + passages.filter(p => p.tous && p.tous.includes(t)).length;
  const rangs = Object.entries(parTest)
    .sort((a, b) => b[1].fragile - a[1].fragile || b[1].defaut - a[1].defaut || a[0].localeCompare(b[0]));
  console.log("\nTESTS RELANCES SEULS, sur " + passages.length + " passage(s) a plusieurs fichiers a la fois depuis le " + passages[0].date.slice(0, 10) + "\n");
  if (!rangs.length) console.log("  aucun : tout a passe du premier coup.");
  for (const [t, f] of rangs) {
    const n = recalcule[t] || 1;
    console.log("  " + t.padEnd(36) + String(f.fragile).padStart(3) + " fois fragile sur " + String(n).padStart(3) + " passage(s)" +
      (f.defaut ? "   " + f.defaut + " fois en echec meme seul (vrai defaut)" : "") +
      (f.dates.length ? "   dernier : " + f.dates[f.dates.length - 1] : ""));
  }
  console.log("\n  Fragile : echoue a plusieurs, passe seul. Vrai defaut : echoue aussi seul.\n");
}

module.exports = { lireDomaines, motifRegex, correspond, normaliser, nomDeTest, choisir };

/* ---------- Lancement ---------- */

if (require.main === module) {
  const argv = process.argv.slice(2);
  const opt = nom => { const a = argv.find(x => x.startsWith("--" + nom + "=")); return a ? a.slice(nom.length + 3) : null; };
  const liste = v => (v || "").split(",").map(s => s.trim()).filter(Boolean);

  if (argv.includes("--fragiles")) { bilanFragiles(); process.exit(0); }

  const cible = { domaines: liste(opt("domaine")), touche: liste(opt("touche")) };
  if (opt("depuis")) {
    try { const fs_ = fichiersDepuis(opt("depuis")); cible.touche.push(...fs_); if (!fs_.length) console.log("\nAucun fichier modifie depuis " + opt("depuis") + "."); }
    catch (e) { console.error("git n'a pas pu comparer a " + opt("depuis") + " : " + e.message.split("\n")[0]); process.exit(1); }
  }
  const cibleDemandee = opt("domaine") !== null || opt("touche") !== null || opt("depuis") !== null;

  let choix = null;
  if (cibleDemandee) {
    const tous = [...CHECKS, ...SUITES].map(f => f.replace(/\.js$/, ""));
    const textes = {};
    for (const f of CHECKS) textes[f.replace(/\.js$/, "")] = fs.readFileSync(path.join(HERE, "tests", f), "utf8");
    for (const f of SUITES) textes[f.replace(/\.js$/, "")] = fs.readFileSync(path.join(HERE, f), "utf8");
    try { choix = choisir(cible, lireDomaines(), tous, textes); }
    catch (e) { console.error(e.message); process.exit(1); }
    /* Un test range nulle part est lance aussi : on ne sait pas ce qu'il garde. */
    const D = lireDomaines();
    const ranges = new Set(Object.values(D.domaines).flatMap(d => d.tests));
    const orphelins = tous.filter(t => !ranges.has(t));
    if (!choix.tout) orphelins.forEach(t => choix.tests.add(t));
    console.log("\nTESTS CIBLES (tests/domaines.json)\n");
    for (const r of choix.raisons) console.log("  " + r);
    if (orphelins.length) console.log("  tests ranges dans aucun domaine, lances aussi : " + orphelins.join(", "));
    console.log(choix.tout ? "\n  => suite complete" : "\n  => socle + " + (choix.tests.size - D.domaines.socle.tests.length) + " autre(s) fichier(s), " + choix.tests.size + " en tout");
    if (argv.includes("--voir")) {
      if (!choix.tout) console.log("\n  " + [...choix.tests].sort().join("\n  "));
      console.log("");
      process.exit(0);
    }
  }

  if (!fs.existsSync(path.join(HERE, "site", "index.html"))) {
    console.error("Le site n'est pas construit. Lance d'abord : node build_site.js");
    process.exit(1);
  }

  /* Combien de fichiers a la fois : 1 par defaut (l'un apres l'autre). */
  const demande = opt("ensemble") || process.env.CHANG64_ENSEMBLE || "1";
  const ENSEMBLE = Math.max(1, Math.min(8, parseInt(demande, 10) || 1));

  /* 15 minutes par suite : depuis la fusion du 2026-10-22 (108 868 exercices),
     check_banque_exercices.js prend a lui seul 7 min 30. A 5 minutes, il etait
     coupe et compte comme plantage alors qu'il passait. */
  function run(file) {
    return new Promise(fini => {
      execFile("node", [file], { cwd: HERE, encoding: "utf8", timeout: 900000, maxBuffer: 64 * 1024 * 1024, windowsHide: true },
        (e, stdout, stderr) => fini((stdout || "") + (stderr || "")));
    });
  }

  /* Le verdict d'un fichier de tests/ : ses lignes du journal et son decompte. */
  function jugeCheck(f, out) {
    const nom = f.replace(/^check_|\.js$/g, "");
    const m = out.match(/(\d+) OK, (\d+) FAIL/);
    if (!m) return { ok: 0, ko: 0, plantage: "tests/" + f, mauvais: true, lignes: ["  " + f.padEnd(42) + "AUCUN RESULTAT"] };
    /* Une suite peut se sauter faute de point de comparaison, et le dire. Ce
       n'est ni un succes ni un plantage : on l'affiche a part pour qu'elle
       reste visible sans polluer le decompte. */
    if (/\(ignore\)/.test(out)) return { ok: 0, ko: 0, mauvais: false, lignes: ["  " + nom.padEnd(42) + "  ignore"] };
    const lignes = ["  " + nom.padEnd(42) + String(m[1]).padStart(4) + " ok" + (+m[2] ? "   " + m[2] + " FAIL" : "")];
    if (+m[2]) for (const l of out.split("\n").filter(l => /FAIL/.test(l))) lignes.push("      " + l.trim());
    return { ok: +m[1], ko: +m[2], mauvais: +m[2] > 0, lignes };
  }

  /* Le verdict d'une suite d'origine. */
  function jugeSuite(f, out) {
    const ok = (out.match(/ {2}ok /g) || []).length;
    const ko = (out.match(/^ *FAIL/gm) || []).length;
    const ech = (out.match(/ECHEC|ECART|DESYNC/g) || []).length;
    const crash = /TypeError|ReferenceError|SyntaxError|^Error:/m.test(out);
    /* Cinq suites ecrivent en clair plutot qu'en "ok"/"FAIL". Pour elles, la
       preuve qu'elles ont reellement tourne est la ligne finale sur les erreurs
       JS. Sans ce garde-fou, une suite muette passerait pour un succes, ce qui
       est exactement ce qui s'est produit pendant des mois. */
    const narratif = ok === 0 && !crash;
    const aTourne = /Erreurs JS[^\n]*aucune|Erreurs cumulées *: *aucune/.test(out);
    const plantage = crash || (narratif && !aTourne) ? f : "";
    const ligne = "  " + f.replace(/\.js$/, "").padEnd(42) +
      (ok ? String(ok).padStart(4) + " ok" : (narratif && aTourne ? "  narratif, JS propre" : "       ")) +
      (ko + ech ? "   " + (ko + ech) + " FAIL" : "") +
      (crash ? "   PLANTAGE" : (narratif && !aTourne ? "   MUETTE, a verifier" : ""));
    return { ok, ko: ko + ech, plantage, mauvais: ko + ech > 0 || !!plantage, lignes: [ligne] };
  }

  const garder = f => !choix || choix.tout || choix.tests.has(f.replace(/\.js$/, ""));
  const TACHES = [
    ...CHECKS.filter(garder).map(f => ({ f, fichier: path.join("tests", f), juge: jugeCheck, titre: "VERIFICATIONS" })),
    ...SUITES.filter(garder).map(f => ({ f, fichier: f, juge: jugeSuite, titre: "SUITES D'ORIGINE" }))
  ];

  /* Les durees du passage precedent, pour lancer les fichiers les plus longs en
     premier quand on en lance plusieurs a la fois (sinon le plus long, lance en
     dernier, ferait attendre tout le monde). Simple aide : sans ce fichier,
     l'ordre est celui de l'alphabet, check_banque_exercices en tete. */
  const DUREES = path.join(os.tmpdir(), "chang64-durees-tests.json");
  let durees = {};
  try { durees = JSON.parse(fs.readFileSync(DUREES, "utf8")); } catch (e) {}
  if (!Object.keys(durees).length) durees = { "check_banque_exercices.js": 450000 };

  (async () => {
    const debutPassage = Date.now();
    let titre = "", suivant = 0;
    /* Le journal garde l'ordre habituel : une ligne ne sort que lorsque toutes
       celles d'avant sont sorties. */
    function afficher() {
      while (suivant < TACHES.length && TACHES[suivant].verdict) {
        const t = TACHES[suivant++];
        if (t.titre !== titre) { titre = t.titre; console.log("\n" + titre + "\n"); }
        if (ENSEMBLE > 1 && t.verdict.mauvais) console.log("  " + t.f.replace(/^check_|\.js$/g, "").padEnd(42) + "  a relancer seul");
        else for (const l of t.verdict.lignes) console.log(l);
      }
    }
    if (ENSEMBLE > 1) console.log("\n(" + ENSEMBLE + " fichiers de tests a la fois ; tout echec est relance seul a la fin)");

    const file = ENSEMBLE > 1
      ? TACHES.slice().sort((a, b) => (durees[b.f] || 0) - (durees[a.f] || 0))
      : TACHES.slice();
    async function ouvrier() {
      for (let t = file.shift(); t; t = file.shift()) {
        const debut = Date.now();
        t.verdict = t.juge(t.f, await run(t.fichier));
        durees[t.f] = Date.now() - debut;
        afficher();
      }
    }
    await Promise.all(Array.from({ length: ENSEMBLE }, ouvrier));
    try { fs.writeFileSync(DUREES, JSON.stringify(durees)); } catch (e) {}

    /* Second passage, un fichier a la fois, pour ce qui a echoue pendant que la
       machine etait chargee. C'est lui qui compte. Chaque relance est notee au
       journal des fragiles (4B), avec son verdict seul. */
    const relances = ENSEMBLE > 1 ? TACHES.filter(t => t.verdict.mauvais) : [];
    if (ENSEMBLE > 1) noter(Object.assign({ type: "passage", ensemble: ENSEMBLE, fichiers: TACHES.length },
      choix && !choix.tout ? { tous: TACHES.map(t => t.f.replace(/\.js$/, "")) } : {}));
    if (relances.length) {
      console.log("\nRELANCES SEULS\n");
      for (const t of relances) {
        t.verdict = t.juge(t.f, await run(t.fichier));
        noter({ type: "relance", test: t.f.replace(/\.js$/, ""), seul: t.verdict.mauvais ? "echec" : "ok" });
        for (const l of t.verdict.lignes) console.log(l);
      }
    }

    let totalOk = 0, totalKo = 0;
    const plantages = [];
    for (const t of TACHES) {
      totalOk += t.verdict.ok; totalKo += t.verdict.ko;
      if (t.verdict.plantage) plantages.push(t.verdict.plantage);
    }
    console.log("\n" + "-".repeat(58));
    console.log("  " + totalOk + " verifications passees, " + totalKo + " en echec" +
      (plantages.length ? ", " + plantages.length + " plantage(s) : " + plantages.join(", ") : ""));
    if (relances.length) console.log("  " + relances.length + " fichier(s) relance(s) seul(s) : " + relances.map(t => t.f).join(", "));
    if (choix && !choix.tout) console.log("  Verification ciblee (" + TACHES.length + " fichiers, " + Math.round((Date.now() - debutPassage) / 1000) + " s) : la suite complete reste obligatoire avant une publication.");
    console.log("-".repeat(58) + "\n");
    process.exit(totalKo || plantages.length ? 1 : 0);
  })();
}
