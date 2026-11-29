/* Verification automatique de chang64.
   Lancement : node tests/check_page_traduite.js
   Le site doit avoir ete construit au prealable : node build_site.js

   La page arrive deja traduite (etape 1A bis, 2026-11-29). build_site.js
   ecrit le corps de chaque page de langue dans sa langue (page_traduite.js) ;
   avant, i18n.js le traduisait au chargement en partant du texte anglais.
   Ce test garde, pour les dix langues, SANS executer aucun script de la
   page :
   1. la page servie contient deja ses textes traduits : chaque texte et
      chaque attribut placeholder / aria-label du corps est exactement celui
      qu'aurait donne l'ancienne traduction au chargement. La reference est
      calculee ici : la page anglaise, a qui l'on donne le dictionnaire de la
      langue, traduite par le code de i18n.js d'avant (marque « traduite »
      retiree, donc collectI18n + applyI18n complets) ;
   2. la page est marquee « traduite », et le code de la page, execute sur
      elle, ne releve plus rien et ne change aucun texte (pas de seconde
      traduction d'un texte deja traduit) ;
   3. pour une langue autre que l'anglais, le paragraphe de l'accueil (le
      « plus grand affichage ») n'est plus en anglais, et plus de 300 textes
      different de la page anglaise (le test ne passe pas par hasard sur une
      page restee en anglais). */
const fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom");
const { LANGUES } = require("../langues/registre.js");
const SITE = path.join(__dirname, "..", "site");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };

const page = l => fs.readFileSync(path.join(SITE, l === "en" ? "" : l, "index.html"), "utf8");
const BLOC = /<script type="application\/json" id="langue">([\s\S]*?)<\/script>/;
const codeI18n = d => [...d.querySelectorAll("script:not([src])")].find(s => !s.type && /\bcollectI18n\(\)/.test(s.textContent)).textContent;

/* Textes et attributs du corps, dans l'ordre du document. Hors du releve :
   <noscript> (montre seulement sans JavaScript) et le selecteur de langue
   (ecrit par la construction pour chaque langue, jamais par i18n.js). */
function releve(d, w, sauf) {
  const out = [], walk = d.createTreeWalker(d.body, w.NodeFilter.SHOW_TEXT, null);
  const hors = n => { for (let x = n.parentNode; x; x = x.parentNode) if (x.nodeName === "SCRIPT" || x.nodeName === "STYLE" || x.nodeName === "NOSCRIPT" || x.id === "langSwitch" || (sauf && x.id === sauf)) return true; return false; };
  let n;
  while ((n = walk.nextNode())) if (!hors(n) && n.nodeValue.trim()) out.push(n.nodeValue);
  for (const el of d.body.querySelectorAll("[placeholder],[aria-label]")) {
    if (hors(el)) continue;
    for (const a of ["placeholder", "aria-label"]) if (el.hasAttribute(a)) out.push("@" + a + "=" + el.getAttribute(a));
  }
  return out;
}
const premierEcart = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i < Math.max(a.length, b.length) ? "n° " + i + " : servi « " + String(a[i]).trim().slice(0, 70) + " », attendu « " + String(b[i]).trim().slice(0, 70) + " »" : ""; };

const EN = page("en");
const SEN = (() => { const j = new JSDOM(EN); const r = releve(j.window.document, j.window); j.window.close(); return r; })();
for (const l of LANGUES) {
  const code = l.code, html = page(code);
  const m = BLOC.exec(html);
  const donnees = JSON.parse(m[1]);
  T(code + " : page marquee « traduite »", donnees.traduite === 1);

  /* 1. La page servie, sans aucun script. */
  const servie = new JSDOM(html);
  /* En anglais, l'ancienne traduction tirait au chargement une variante de
     la phrase de #nextLock (masquee, reecrite par le programme avant d'etre
     montree) ; la page anglaise garde la phrase d'origine. */
  const sauf = code === "en" ? "nextLock" : null;
  const S = releve(servie.window.document, servie.window, sauf);

  /* La reference : la page anglaise, le dictionnaire de la langue, le code
     de traduction d'avant (sans la marque). Premiere variante d'une phrase a
     variantes, comme la construction. */
  const sansMarque = Object.assign({}, donnees); delete sansMarque.traduite;
  const enHtml = EN.replace(BLOC, () => '<script type="application/json" id="langue">' + JSON.stringify(sansMarque).replace(/</g, "\\u003c") + "</script>");
  const ref = new JSDOM(enHtml, { runScripts: "outside-only" });
  ref.window.Math.random = () => 0;
  ref.window.eval(codeI18n(servie.window.document));
  const R = releve(ref.window.document, ref.window, sauf);
  T(code + " : la page servie contient deja ses textes traduits, comme la traduction au chargement d'avant (" + S.length + " textes et attributs)",
    S.length === R.length && S.every((x, i) => x === R[i]), S.length + " / " + R.length + " ; " + premierEcart(S, R));
  if (code !== "en") {
    const ex = l => S.filter(x => x.includes(l)).length;
    T(code + " : le paragraphe de l'accueil n'est plus en anglais", ex("Made for beginners") === 0 && ex("puzzles that won") === 0);
    const differents = S.filter((x, i) => x !== SEN[i]).length;
    T(code + " : la page servie differe de la page anglaise (" + differents + " textes et attributs traduits)", differents > 300, differents);
  }

  /* 2. Le code de la page, execute sur elle : rien a relever, rien ne bouge. */
  const vive = new JSDOM(html, { runScripts: "outside-only" });
  vive.window.eval(codeI18n(vive.window.document) + "\n;window.__n=i18nText.length+i18nAttr.length;");
  T(code + " : au chargement, plus rien n'est releve pour etre traduit", vive.window.__n === 0, vive.window.__n);
  const V = releve(vive.window.document, vive.window, sauf);
  T(code + " : au chargement, aucun texte ne change", V.length === S.length && V.every((x, i) => x === S[i]), premierEcart(V, S));
  T(code + " : titre de l'onglet inchange au chargement", vive.window.document.title === servie.window.document.title, vive.window.document.title);

  servie.window.close(); ref.window.close(); vive.window.close();
}
console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
