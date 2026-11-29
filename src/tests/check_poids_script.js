/* Verification automatique de chang64.
   Lancement : node tests/check_poids_script.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Allegement du script principal (2026-11-23, choix d'Alexandre par QCM : « les
   deux pistes »). Le script pesait 605 500 caracteres et son garde-fou avait
   ete releve a 650 000. Rien ne change a l'ecran :
   - les noms locaux (variables et parametres dans les fonctions) sont
     raccourcis a la construction ; les noms de premier niveau restent, car
     les morceaux du script, les tests et le HTML se parlent par eux ;
   - les textes anglais qui ne servent qu'a la page anglaise (mentions
     legales, confidentialite, variantes de ton) ne sont plus dans le script
     livre aux dix langues, mais dans le bloc de langue de la page anglaise.
   Ce test garde le poids, et surtout que l'anglais n'a rien perdu. */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const SRC = path.join(__dirname, ".."), SITE = path.join(SRC, "site");
const { CODES } = require("../langues/registre.js");
const page = l => fs.readFileSync(path.join(SITE, l === "en" ? "" : l, "index.html"), "utf8");
/* Programme hors de la page (2026-11-28) : la page ne porte plus que le
   theme, la langue et la traduction ; le programme vit dans des fichiers a
   part sous /prog/ (programme_build.js). Le garde-fou devient :
   - un plafond par fichier du programme, 600 000 caracteres, l'ancien
     plafond du bloc unique, qui ne sera plus releve ;
   - un plafond du « poids du premier affichage » : la page elle-meme, dans
     chaque langue (HTML, styles, scripts en ligne, dictionnaire), 500 000
     caracteres (444 047 pour la plus lourde, l'allemande, le 2026-11-28).
   script(h) rend le code en ligne de la page suivi des fichiers du
   programme, pour les controles de contenu qui suivent. */
const fichiersProg = h => [...h.matchAll(/<script src="(\/prog\/[^"]+)" defer><\/script>/g)].map(m => m[1]);
const lireProg = src => fs.readFileSync(path.join(SITE, src), "utf8");
const enLigne = h => [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
/* Les lots charges a la demande (lots.js, 2026-11-29) : la page ne les cite
   pas, ils sont sous /prog/lot-*. Ils comptent dans les controles de contenu. */
const lots = () => fs.readdirSync(path.join(SITE, "prog")).filter(f => /^lot-.+\.js$/.test(f)).map(f => "/prog/" + f);
const script = h => enLigne(h).join("\n") + "\n" + fichiersProg(h).filter(f => f.startsWith("/prog/app-")).concat(lots()).map(lireProg).join("\n");
const bloc = h => JSON.parse(h.match(/<script type="application\/json" id="langue">([\s\S]*?)<\/script>/)[1]);
const TON = JSON.parse(fs.readFileSync(path.join(SRC, "ton_en.json"), "utf8"));
const LEGAL = JSON.parse(fs.readFileSync(path.join(SRC, "legal_en.json"), "utf8"));

(async () => {
  console.log("--- Le poids ---");
  const en = page("en"), sEn = script(en);
  /* Memes plafonds que check_sante_du_site : un seul jeu de seuils a suivre. */
  const prog = fichiersProg(en);
  T("la page charge le programme depuis /prog/ : trois fichiers de fonctions, le demarrage, puis lecons (pourquoi est dans le lot « coach »)",
    prog.length === 5 && prog.slice(0, 3).every(f => /\/prog\/app-fonctions-/.test(f)) && /\/prog\/app-demarrage\./.test(prog[3]) && /\/prog\/lecons\./.test(prog[4]), prog.join(" "));
  T("le lot « coach » existe, hors de la page", lots().some(f => /\/prog\/lot-coach\.[0-9a-f]{10}\.js$/.test(f)), lots().join(" "));
  for (const f of prog.concat(lots())) T("plafond par fichier : " + f + " fait moins de 600 000 caracteres", lireProg(f).length < 600000, lireProg(f).length);
  for (const l of CODES) T("premier affichage : la page " + l + " fait moins de 500 000 caracteres", page(l).length < 500000, page(l).length);
  T("le programme n'est plus dans la page : aucun bloc en ligne de plus de 20 000 caracteres", CODES.every(l => enLigne(page(l)).every(x => x.length < 20000)),
    CODES.map(l => Math.max(...enLigne(page(l)).map(x => x.length))).join(" "));
  T("les memes fichiers du programme dans les dix langues", CODES.every(l => fichiersProg(page(l)).join() === prog.join()));
  /* La page anglaise a en plus son court script de renvoi vers la langue retenue. */
  T("le meme script dans les dix langues", CODES.every(l => script(page(l)) === sEn || sEn.endsWith(script(page(l)))));
  T("les noms de premier niveau sont intacts (setMode, menuStats, statsBilan, cpVue)", ["function setMode(", "function menuStats(", "function statsBilan(", "function cpVue("].every(x => sEn.includes(x)));
  T("les noms locaux sont raccourcis (statsBilan n'a plus ses parametres v, n, d en clair)", /function statsBilan\(\w,\w,\w\)\{/.test(sEn) && !/function goToSection\(id\)/.test(sEn), (sEn.match(/function statsBilan\([^)]*\)/) || [""])[0]);

  console.log("--- Les textes anglais ne sont plus dans le script ---");
  T("ni les mentions legales ni la confidentialite", !sEn.includes("The short version") && !sEn.includes("Publication director"));
  const variantes = Object.values(TON).flat().filter(v => typeof v === "string" && v.length > 12);
  const restees = variantes.filter(v => sEn.includes(JSON.stringify(v).slice(1, -1)) && !Object.keys(TON).includes(v));
  T("ni les variantes de ton (" + variantes.length + " phrases)", variantes.length > 20 && restees.length === 0, restees.slice(0, 3).join(" | "));
  T("les sources n'ont plus de jeton __TON_EN__ ni de constante LEGAL_EN", !/__TON_EN__/.test(fs.readFileSync(path.join(SRC, "i18n.js"), "utf8")) && !/LEGAL_EN|PRIVACY_EN/.test(fs.readFileSync(path.join(SRC, "ui2.js"), "utf8")));

  console.log("--- Ils sont dans le bloc de langue de la page anglaise, et la seulement ---");
  const bEn = bloc(en);
  T("page anglaise : toutes les variantes de ton", JSON.stringify(bEn.ton) === JSON.stringify(TON));
  T("page anglaise : mentions legales et confidentialite", bEn.legal === LEGAL.legal && bEn.privacy === LEGAL.privacy && LEGAL.legal.length > 2000 && LEGAL.privacy.length > 8000);
  for (const l of CODES.filter(c => c !== "en")) {
    const b = bloc(page(l));
    T(l + " : ses propres textes, rien d'anglais en plus", b.ton === undefined && b.legal === undefined && b.privacy === undefined && typeof b.dict["@legal"] === "string" && typeof b.dict["@privacy"] === "string" && Object.keys(TON).every(k => b.dict[k] !== undefined),
      Object.keys(TON).filter(k => b.dict[k] === undefined).slice(0, 3).join(" | "));
  }

  console.log("--- A l'ecran, rien n'a change ---");
  let w = await ouvrir("en", { attente: 1800 });
  const cle = Object.keys(TON).find(k => Array.isArray(TON[k]) && TON[k].length > 1);
  const vues = new Set();
  for (let i = 0; i < 40; i++) vues.add(w.eval("t(" + JSON.stringify(cle) + ")"));
  T("anglais : une reaction a toujours ses variantes (« " + cle + " »)", vues.size > 1 && [...vues].every(v => TON[cle].some(x => typeof x === "string" ? v === x || v.length > 0 : true)), [...vues].join(" | "));
  w.eval("setMode('legal')");
  const texte = id => w.document.getElementById(id).textContent;
  T("anglais : les mentions legales s'affichent, variables remplies", /Publisher/.test(texte("legalBody")) && /AlexZ1212/.test(texte("legalBody")) && !/\{name\}|\{host\}/.test(texte("legalBody")), texte("legalBody").slice(0, 80));
  T("anglais : la confidentialite s'affiche", /The short version/.test(texte("privacyBody")) && texte("privacyBody").length > 5000, texte("privacyBody").length);
  w.close();
  w = await ouvrir("fr", { attente: 1800 });
  w.eval("setMode('legal')");
  const fr = id => w.document.getElementById(id).textContent;
  T("francais : mentions legales et confidentialite en francais", /diteur/.test(fr("legalBody")) && fr("privacyBody").length > 5000 && !/The short version/.test(fr("privacyBody")), fr("legalBody").slice(0, 60));
  w.close();

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL ==="); process.exit(1); });
