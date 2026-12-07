/* Verification automatique de chang64.
   Lancement : node tests/check_decalage_accueil.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Audit Lighthouse du 2026-10-24 (mobile simule) : CLS de 0,164 sur
   l'accueil, presque tout sur section.hero > div.hero-rest. Mesure au
   navigateur a 375px : sans script, #tcCats, #tcChips et #tcNote etaient
   vides et .hero-rest faisait 118px ; remplis par renderTC(), 248px. Les
   boutons "Jouer maintenant" et toutes les cartes en dessous descendaient
   de 130px au premier passage du script, que Lighthouse voit APRES le
   premier rendu sur un processeur ralenti.
   Correctif : le gabarit porte deja l'etat par defaut (Rapid, 10+0), tel
   que renderTC() le produit pour un premier visiteur. Ce test garde les deux
   en accord : si l'un change sans l'autre, le decalage revient.
   jsdom ne fait pas de mise en page, on compare donc le contenu, qui decide
   de la hauteur ; la mesure elle-meme a ete faite au navigateur. */
const path = require("path");
const fs = require("fs"), jd = require("jsdom");
const SITE = path.join(__dirname, "..", "site");
const html = require("./outils/page_langue.js").lire(SITE + "/index.html");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };

/* Ce qui compte pour la hauteur : quels boutons, dans quel ordre, avec quel
   texte, lequel est selectionne (gras), plus le texte de la note. */
const empreinte = d => ({
  cats: [...d.getElementById("tcCats").children].map(b => b.tagName + ":" + b.textContent + ":" + b.getAttribute("aria-pressed")).join("|"),
  chips: [...d.getElementById("tcChips").children].map(b => b.tagName + "." + b.className + ":" + b.textContent + ":" + b.getAttribute("aria-pressed")).join("|"),
  note: d.getElementById("tcNote").textContent
});

console.log("\n--- Le gabarit porte deja la cadence par defaut ---");
const statique = empreinte(new jd.JSDOM(html).window.document);
T("categories ecrites dans le HTML", statique.cats.split("|").length >= 4, statique.cats);
T("puces ecrites dans le HTML", statique.chips.split("|").length >= 2, statique.chips);
T("note ecrite dans le HTML", statique.note.length > 10, statique.note);

console.log("\n--- Le script les reecrit a l'identique pour un premier visiteur ---");
const dom = new jd.JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/",
  virtualConsole: new jd.VirtualConsole() });
const w = dom.window;
w.fetch = () => Promise.resolve({ ok: false, status: 404 });
setTimeout(() => {
  const vivant = empreinte(w.document);
  T("langue du test : anglais", w.document.documentElement.lang === "en", w.document.documentElement.lang);
  T("categories identiques", vivant.cats === statique.cats, vivant.cats + "  au lieu de  " + statique.cats);
  T("puces identiques", vivant.chips === statique.chips, vivant.chips + "  au lieu de  " + statique.chips);
  T("note identique", vivant.note === statique.note, vivant.note);
  /* PageSpeed bureau du 2026-12-07 : CLS de 0,126 sur .hero-rest. L'echiquier
     decoratif, vide dans la page, faisait 0 px de large avant d'etre rempli
     par ui3.js (337 px apres, a 1350 px de large) : la rangee de l'accroche
     grandissait de 20 px. Mesure au navigateur : 0,125 avant, 0,003 apres.
     Sa colonne lui donne sa largeur des le premier rendu. */
  console.log("\n--- L'echiquier decoratif garde sa place avant d'etre dessine ---");
  T(".hero-visual a la largeur de sa colonne", /\.hero-visual\{display:block;width:100%/.test(html.replace(/\s+/g, "")));
  T("vide, il ne montre pas d'ombre", /\.hero-board:empty\{box-shadow:none\}/.test(html));
  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
}, 1500);
