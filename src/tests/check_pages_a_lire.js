/* Verification automatique de chang64.
   Lancement : node tests/check_pages_a_lire.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Refonte UI, lot 5 « pages a lire » (2026-12-06, choix A d'Alexandre sur les
   planches 5 et 6, puis ses reponses sur les planches 22 et 24) : les pages
   construites par build_site.js (ouvertures, motifs, apprendre, finales,
   pieges, lexique) reprennent les elements de l'application.
   - la barre d'onglets de l'application dans l'en-tete, au-dessus du menu
     des rubriques ; « Explorer » allume sur une page de rubrique ; les mots
     sont ceux de l'application dans chaque langue ; memes valeurs que .tabs ;
   - la ligne du logo a la hauteur de celle de l'application, et le bouton de
     langue la hauteur du bouton du menu (44, puis 28 sous 600 px) ;
   - tout l'en-tete reste colle en haut (reponse B, planche 22) ;
   - le plateau dans le cadre de l'echiquier de l'application, les fleches et
     la legende dehors ; la ligne de coups sans boite ;
   - les boutons a la forme de ceux de l'application, reunis en rangee ;
   - cet habillage ne date aucune page (il est pose apres le calcul des dates).
   Les mesures a l'ecran (barre au meme endroit que dans l'application, aucun
   debordement a 360 px dans les 10 langues) se font dans un vrai navigateur :
   design/refonte-ui/lots/5-pages-a-lire/ (scenes.js, planches 21 a 24). */
const fs = require("fs"), path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const { lire, SITE } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const ONGLETS = [["jouer", "Play"], ["puzzles", "Solve"], ["apprendre", "Learn"], ["edit", "Analyse"], ["explore", "Explore"]];
const serre = s => String(s).replace(/\s+/g, "");
const styles = html => serre((html.match(/<style>[\s\S]*?<\/style>/g) || []).join("\n"));
/* Toutes les regles dont le selecteur est exactement sel (pas « .hero .btn » pour « .btn »), mises bout a bout. */
const regle = (css, sel) => { const r = []; for (let i = css.indexOf(sel + "{"); i >= 0; i = css.indexOf(sel + "{", i + 1)) if (i === 0 || "}{/".includes(css[i - 1])) r.push(css.slice(i + sel.length + 1, css.indexOf("}", i))); return r.join(";"); };
const variable = (css, nom) => (new RegExp(nom.replace(/[-]/g, "\\-") + ":([^;}]+)").exec(css) || [])[1];
const valeur = (css, v) => String(v || "").replace(/var\((--[a-z0-9-]+)\)/g, (m, n) => variable(css, n) || m);
/* Une page d'ouverture par langue : la premiere page de detail qui porte un echiquier et des boutons. */
function pageDe(lang) {
  const racine = lang === "en" ? SITE : path.join(SITE, lang);
  const dossiers = fs.readdirSync(racine).filter(d => fs.statSync(path.join(racine, d)).isDirectory() && (lang !== "en" || !LANGUES.includes(d))).sort();
  for (const d of dossiers) {
    const f = fs.readdirSync(path.join(racine, d)).filter(x => x.endsWith(".html") && x !== "index.html").sort();
    for (const x of f.slice(0, 3)) {
      const h = fs.readFileSync(path.join(racine, d, x), "utf8");
      if (h.includes('class="diagram"') && h.includes('class="cta"') && h.includes('class="moves"')) return { fichier: path.join(racine, d, x), html: h };
    }
  }
  return null;
}

console.log("--- La barre d'onglets de l'application dans l'en-tete des pages ---");
const P = {};
for (const lang of LANGUES) P[lang] = pageDe(lang);
T("une page d'ouverture trouvee dans chacune des 10 langues", LANGUES.every(l => P[l]), LANGUES.filter(l => !P[l]).join());
for (const lang of LANGUES) {
  if (!P[lang]) continue;
  const h = P[lang].html, tete = (h.match(/<header>[\s\S]*?<\/header>/) || [""])[0];
  const barre = (tete.match(/<nav class="sitetabs"[^>]*>[\s\S]*?<\/nav>/) || [""])[0];
  const liens = [...barre.matchAll(/<a href="([^"]*)"( aria-current="true")?>([^<]*)<\/a>/g)];
  const D = lang === "en" ? {} : require(path.join(__dirname, "..", "langues", lang, "app.js"));
  const accueil = lang === "en" ? "/" : "/" + lang + "/";
  const mots = ONGLETS.map(([, en]) => typeof D[en] === "string" ? D[en] : en);
  const decode = s => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  T(lang + " : une seule barre, entre le logo et le menu des rubriques", (h.match(/class="sitetabs"/g) || []).length === 1 && tete.indexOf('class="brand"') >= 0 && tete.indexOf('class="brand"') < tete.indexOf('class="sitetabs"') && tete.indexOf('class="sitetabs"') < tete.indexOf('class="sitenav"'));
  T(lang + " : cinq onglets, liens vers l'application, dans l'ordre", liens.length === 5 && liens.every((l, i) => l[1] === accueil + "#onglet=" + ONGLETS[i][0]), liens.map(l => l[1]).join(" "));
  T(lang + " : les mots de l'application", liens.map(l => decode(l[3])).join("|") === mots.join("|"), liens.map(l => l[3]).join("|") + " / " + mots.join("|"));
  T(lang + " : « Explorer » allume, et lui seul", liens.filter(l => l[2]).length === 1 && !!(liens[4] && liens[4][2]));
  T(lang + " : la barre pese moins de 600 octets", barre.length > 0 && barre.length < 600, barre.length);
}
{
  const h = fs.readFileSync(path.join(SITE, "404.html"), "utf8"), barre = (h.match(/<nav class="sitetabs"[^>]*>[\s\S]*?<\/nav>/) || [""])[0];
  T("page introuvable : la barre est la, aucun onglet allume (ce n'est pas une rubrique)", barre !== "" && !barre.includes("aria-current"));
}

console.log("\n--- Les memes valeurs que la barre de l'application ---");
const pfr = P.fr.html, css = styles(pfr), app = styles(lire(path.join(SITE, "fr", "index.html")));
{
  const a = regle(app, ".tabs"), p = regle(css, ".sitetabs"), ab = regle(app, ".tabsbutton"), pb = regle(css, ".sitetabsa");
  const prend = (r, n) => (new RegExp("(?:^|;)" + n + ":([^;]+)").exec(r) || [])[1];
  for (const n of ["gap", "padding", "border-radius", "border", "background-color"])
    T("pastille, " + n + " : " + valeur(app, prend(a, n)), !!prend(a, n) && valeur(app, prend(a, n)) === valeur(css, prend(p, n)), valeur(app, prend(a, n)) + " vs " + valeur(css, prend(p, n)));
  for (const n of ["font-size", "font-weight", "padding", "border-radius", "white-space"])
    T("onglet, " + n + " : " + valeur(app, prend(ab, n)), !!prend(ab, n) && valeur(app, prend(ab, n)) === valeur(css, prend(pb, n)), valeur(app, prend(ab, n)) + " vs " + valeur(css, prend(pb, n)));
  T("le meme blanc entre les mots, comme dans l'application (lot 9, planche 40)", app.includes(".tabsbutton{flex:11auto}") && /(?:^|;)flex:11auto(?:;|$)/.test(pb));
  T("onglet allume : meme fond, meme encre, meme graisse", valeur(app, regle(app, '.tabsbutton[aria-current="page"]')) === valeur(css, regle(css, ".sitetabsa[aria-current]")), regle(app, '.tabsbutton[aria-current="page"]') + " vs " + regle(css, ".sitetabsa[aria-current]"));
  T("sous 520 px : memes marges et meme corps", app.includes("@media(max-width:520px){.tabsbutton{padding:8px8px;font-size:12.5px}}") && css.includes("@media(max-width:520px){.sitetabsa{padding:8px8px;font-size:12.5px}}"));
  T("sous 400 px : memes marges", app.includes("@media(max-width:400px){.tabsbutton{padding:8px5px}}") && css.includes("@media(max-width:400px){.sitetabsa{padding:8px5px}}"));
  T("la barre defile sans barre de defilement si elle deborde", /overflow-x:auto/.test(p) && /scrollbar-width:none/.test(p) && css.includes(".sitetabs::-webkit-scrollbar{display:none}"));
  T("survol comme dans l'application, sur les appareils a souris seulement", css.includes("@media(hover:hover){.sitetabsa:not([aria-current]):hover{color:var(--chalk);background-color:rgba(236,234,227,.07)}}"));
  T("contour visible au clavier", css.includes(".sitetabsa:focus-visible{outline:2pxsolidvar(--brass);outline-offset:2px}"));
}

console.log("\n--- L'en-tete : la ligne du logo et le bouton de langue ---");
{
  const burger = regle(app, ".burger"), hb = +(/height:(\d+)px/.exec(burger) || [])[1], hbTel = +(/@media\(max-width:599px\)\{\.burger\{width:\d+px;height:(\d+)px\}/.exec(app) || [])[1];
  const tete = regle(css, "header"), rang = +(/grid-template-rows:(\d+)px/.exec(tete) || [])[1], rangTel = +(/header\{grid-template-rows:(\d+)px;padding-top:4px/.exec(css) || [])[1];
  T("ligne du logo : la hauteur du bouton du menu de l'application (" + hb + ", puis " + hbTel + " sous 600 px)", hb > 0 && hbTel > 0 && rang === hb && rangTel === hbTel, [hb, hbTel, rang, rangTel].join());
  /* Alexandre, 2026-12-06 : « Il faut meme epaisseur de contour, meme hauteur de bouton ».
     Hauteur : le filet du haut et celui du bas, deux marges, une ligne. */
  const lg = regle(css, ".langsw"), libelle = regle(css, ".langswsummary"), ligne = +(/line-height:(\d+)px/.exec(libelle) || [])[1];
  const filet = r => (/(?:^|;)border:([^;]+)/.exec(r) || [])[1], coins = r => (/(?:^|;)border-radius:([^;]+)/.exec(r) || [])[1], fond = r => (/(?:^|;)background-color:([^;]+)/.exec(r) || [])[1];
  const marge = r => +(/padding:(\d+)px10px/.exec(r) || [])[1], petit = (/@media\(max-width:599px\)\{\.langswsummary\{([^}]*)\}/.exec(css) || [])[1] || "";
  const haut = r => 2 * parseFloat(filet(lg)) + 2 * marge(r) + ligne;
  T("bouton de langue : la hauteur du bouton du menu (" + haut(libelle) + ", puis " + haut(petit) + ")", haut(libelle) === hb && haut(petit) === hbTel, haut(libelle) + "," + haut(petit));
  T("bouton de langue : le meme filet, les memes coins, le meme fond que le bouton du menu", !!filet(burger) && filet(lg) === filet(burger) && coins(lg) === coins(burger) && fond(lg) === fond(burger), [filet(lg), coins(lg), fond(lg)].join(" ") + " vs " + [filet(burger), coins(burger), fond(burger)].join(" "));
  T("bouton de langue : un seul contour (pas de vide ni de pastille pleine a l'interieur)", /(?:^|;)padding:0(?:;|$)/.test(lg) && !/(?:^|;)background(?:-color)?:/.test(libelle), lg + " | " + libelle);
  T("bouton de langue : le fond releve au survol, comme le bouton du menu", app.includes("@media(hover:hover){.burger:hover{background-color:var(--raise)}}") && css.includes("@media(hover:hover){.langswsummary:hover{background-color:var(--raise)}}"));
  T("sous 600 px, une zone de 44 px repond au doigt", css.includes('.langswsummary::before{content:"";position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}') && /position:relative/.test(regle(css, ".langsw")));
  T("bouton de langue a droite de l'en-tete, comme le bouton du menu", /grid-template-columns:minmax\(0,1fr\)auto/.test(tete) && !/grid-template-columns:autominmax/.test(tete));
  T("tout l'en-tete reste colle en haut (reponse B)", /position:sticky;top:0/.test(regle(css, ".tete")) && !/\.tete\{top:-/.test(css));
  /* Alexandre, 2026-12-06, sur la planche 21 : « Pourquoi un ordre different
     pour le sous-menu sur mobile et ordi ? Pourquoi tu prends pas en
     reference ce qu'on a fait pour mobile ? » Le meme ordre partout : aucune
     regle ne remet les rubriques sur la ligne du logo au-dela d'une largeur. */
  T("a toutes les largeurs : le logo, les onglets, puis les rubriques a gauche", /grid-column:1\/-1;grid-row:2/.test(regle(css, ".sitetabs")) && /justify-content:flex-start;grid-column:1\/-1;grid-row:3/.test(regle(css, ".sitenav")) && (css.match(/\.sitenav\{[^}]*grid-row/g) || []).length === 1 && (css.match(/\.sitenav\{[^}]*justify-content/g) || []).length === 1);
}

console.log("\n--- Le cadre de l'echiquier, la ligne de coups, les boutons ---");
{
  const cadreApp = regle(app, ".board-frame"), c = regle(css, ".diagram.cadre");
  const ombre = (/box-shadow:([^;]+)/.exec(cadreApp) || [])[1];
  T("cadre : le fond, le filet, les coins et l'ombre du cadre de l'application", !!ombre && c.includes("box-shadow:" + ombre) && c.includes("background:var(--slate)") && c.includes("border:1pxsolidvar(--rule)") && c.includes("border-radius:var(--r)") && /border-radius:var\(--r\)/.test(cadreApp), c);
  const m = +(/--cadre:(\d+)px/.exec(cadreApp) || [])[1], mTel = +(/\.board-frame\{--cadre:(\d+)px\}/.exec(app) || [])[1];
  T("cadre : la meme marge autour du plateau (" + m + ", puis " + mTel + " sous 600 px)", m > 0 && mTel > 0 && c.includes("padding:" + m + "px") && css.includes("@media(max-width:599px){.diagram.cadre{padding:" + mTel + "px}}"), m + "," + mTel);
  T("le bloc de l'echiquier n'a plus de fond ni de filet a lui", !/background|border/.test(regle(css, ".diagram")), regle(css, ".diagram"));
  const coups = regle(css, ".moves");
  T("la ligne de coups n'a plus de boite", coups !== "" && !/background|border|padding/.test(coups), coups);
  const btn = regle(app, ".btn"), cta = regle(css, ".cta"), prend = (r, n) => (new RegExp("(?:^|;)" + n + ":([^;]+)").exec(r) || [])[1];
  for (const n of ["font-size", "font-weight", "padding", "border-radius"])
    T("bouton, " + n + " : " + valeur(app, prend(btn, n)), !!prend(btn, n) && valeur(app, prend(btn, n)) === valeur(css, prend(cta, n)), valeur(app, prend(btn, n)) + " vs " + valeur(css, prend(cta, n)));
  T("bouton plein et bouton creux : le meme filet de 1 px, donc la meme hauteur", /border:1pxsolidvar\(--brass\)/.test(cta) && /border-color:var\(--rule\)/.test(regle(css, ".cta.ghost")) && !/border:\d/.test(regle(css, ".cta.ghost")));
  T("rangee de boutons : cote a cote s'ils tiennent, toute la largeur sous 600 px", /display:flex;flex-wrap:wrap;gap:8px/.test(regle(css, ".ctas")) && css.includes("@media(max-width:599px){.ctas.cta{flex:11auto}"));
  /* Trois boutons ou plus : un par ligne sous 600 px, dans toutes les langues
     (sinon trois lignes en francais, un bouton seul puis deux cote a cote en
     allemand, selon la longueur des mots). */
  T("sous 600 px, a partir de trois boutons : un par ligne", css.includes(".ctas.cta:first-child:nth-last-child(n+3),.ctas.cta:first-child:nth-last-child(n+3)~.cta{flex-basis:100%}}"));
}
for (const lang of LANGUES) {
  if (!P[lang]) continue;
  const d = new JSDOM(P[lang].html, { virtualConsole: new VirtualConsole() }).window.document;
  const diag = [...d.querySelectorAll(".diagram")], cadres = [...d.querySelectorAll(".diagram .cadre")];
  T(lang + " : chaque echiquier dans son cadre, le plateau seul dedans", diag.length > 0 && cadres.length === diag.length && cadres.every(c => c.children.length === 1 && c.firstElementChild.tagName.toLowerCase() === "svg"), diag.length + " / " + cadres.length);
  T(lang + " : les fleches et la legende hors du cadre", [...d.querySelectorAll(".animctl,.diagram p,.diagram figcaption,.diagram .cap")].every(e => !e.closest(".cadre")));
  const boutons = [...d.querySelectorAll("a.cta")];
  T(lang + " : chaque bouton dans une rangee, qui ne contient que des boutons", boutons.length > 0 && boutons.every(b => b.parentElement.classList.contains("ctas")) && [...d.querySelectorAll(".ctas")].every(r => [...r.children].every(e => e.matches("a.cta"))), boutons.length);
}

console.log("\n--- La bulle glisse, comme dans l'application ---");
{
  /* Alexandre, 2026-12-06 : « Il doit glisser en micro animation comme partout ailleurs ». */
  /* La bulle epouse son onglet au dixieme de point (« un espacement identique
     autour de la bulle ») : offsetLeft et offsetWidth arrondissent au point
     entier, et la bulle depassait alors son onglet (4 points de vide a droite
     au lieu de 5 en allemand, 5 au-dessus et 5,4 dessous partout). La mesure
     dans un vrai navigateur est faite par
     design/refonte-ui/lots/5-pages-a-lire/mesure_bulle.js. */
  T("pages : la bulle est posee sur le rectangle exact de l'onglet", /sp=function\(\)\{var a=s1\.getBoundingClientRect\(\),c=st\.getBoundingClientRect\(\)/.test(pfr) && !/s1\.offset(Left|Top|Width|Height)/.test(pfr));
  {
    const ui = fs.readFileSync(path.join(__dirname, "..", "ui3.js"), "utf8"), pg = ui.slice(ui.indexOf("function placerGlisseur("), ui.indexOf("function initGlisseurs("));
    T("application : placerGlisseur fait de meme, avec ses deux garde-fous", /const rb=b\.getBoundingClientRect\(\),rc=c\.getBoundingClientRect\(\)/.test(pg) && /Math\.abs\(rc\.width-c\.offsetWidth\)<1/.test(pg) && /Math\.abs\(fx-gx\)<1\.01/.test(pg) && /setProperty\("--gw",gw\+"px"\)/.test(pg));
  }
  const duree = variable(app, "--duree-moyenne"), courbe = variable(app, "--courbe-ressort"), marque = regle(css, ".sitetabsi");
  T("la marque : meme duree (" + duree + ") et meme courbe que dans l'application", !!duree && !!courbe && marque.includes("transition:transform" + duree + courbe) && regle(app, ".seg.glisse::before,.tc-cats.glisse::before,.tc-chips.glisse::before,.chips.glisse::before,.tabs-marque").includes("transition:transformvar(--duree-moyenne)var(--courbe-ressort)"), marque);
  T("la marque : la pastille laiton de l'application, placee par --gx, --gy, --gw, --gh", marque.includes("background-color:var(--brass)") && marque.includes("border-radius:999px") && marque.includes("width:var(--gw);height:var(--gh);transform:translate(var(--gx),var(--gy))") && regle(app, ".tabs-marque").includes("background-color:var(--brass);border-radius:999px"));
  /* Planche 42 (7/12) : 3 points de blanc entre la bulle et le trait gris. Lot 12 (planche 46) : le blanc vient du
     padding de la barre, comme pour tous les blocs a pastille de l'application ; la bulle est posee sur l'onglet. */
  T("la marque : a 3 points du trait gris, venus du padding de la barre (plus de debord)", regle(css, ".sitetabs>i") === "" && /padding:3px$/.test(regle(css, ".sitetabs")), regle(css, ".sitetabs>i") + " | " + regle(css, ".sitetabs"));
  T("les onglets des pages : 37,38 de haut (une barre de 45,38, comme dans l'application)", regle(css, ".sitetabsa").includes("height:calc(12.5px*1.55+18px);padding-top:0;padding-bottom:0;display:flex;align-items:center;justify-content:center"), regle(css, ".sitetabsa"));
  T("sans script, l'onglet allume garde son fond ; avec, c'est la marque qui le porte", /background-color:var\(--brass\)/.test(regle(css, ".sitetabsa[aria-current]")) && css.includes(".sitetabs.en-routea[aria-current]{background-color:transparent}") && !css.includes(".sitetabs.glissea[aria-current]"));
  /* WAVE (2026-12-07) : au repos, l onglet allume porte son fond laiton lui-meme ; il ne s efface que pendant le glissement. */
  T("le fond ne s'efface que pendant le glissement (400 ms)", pfr.includes('st.classList.add("en-route")') && pfr.includes('st.classList.remove("en-route");},400)'));
  T("aucun glissement si le systeme demande moins de mouvement", css.includes("@media(prefers-reduced-motion:reduce){.sitetabsi{transition:none}}") && pfr.includes('matchMedia("(prefers-reduced-motion: reduce)").matches)return;'));
}
(async () => {
  const notes = [];
  const vc = new VirtualConsole(); vc.on("jsdomError", e => notes.push(String(e && e.message || e)));
  const dom = new JSDOM(P.fr.html, { runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/fr/ouvertures/x.html", virtualConsole: vc });
  const w = dom.window, d = w.document;
  await new Promise(r => setTimeout(r, 200));
  const barre = d.querySelector(".sitetabs"), liens = [...barre.querySelectorAll("a")];
  T("au chargement : la marque est posee dans la barre, « Explorer » allume", barre.classList.contains("glisse") && barre.querySelectorAll("i").length === 1 && barre.querySelector("i").getAttribute("aria-hidden") === "true" && liens[4].getAttribute("aria-current") === "true" && barre.style.getPropertyValue("--gw") !== "");
  const clic = (el, o) => { const e = new w.MouseEvent("click", Object.assign({ bubbles: true, cancelable: true, button: 0 }, o || {})); el.dispatchEvent(e); return e; };
  const e1 = clic(liens[0], { ctrlKey: true });
  T("clic avec une touche (nouvel onglet) : rien n'est retenu, la bulle ne bouge pas", !e1.defaultPrevented && liens[4].getAttribute("aria-current") === "true");
  const e2 = clic(liens[4]);
  T("clic sur l'onglet deja allume : le lien part tout de suite", !e2.defaultPrevented);
  const e3 = clic(liens[0]);
  T("clic sur « Jouer » : la bulle y passe, puis la page s'ouvre", e3.defaultPrevented && liens[0].getAttribute("aria-current") === "true" && !liens[4].hasAttribute("aria-current") && barre.querySelectorAll("[aria-current]").length === 1);
  await new Promise(r => setTimeout(r, 350));
  T("le depart vers l'application est bien demande apres le glissement", notes.some(n => /navigation/i.test(n)), notes.join(" | ").slice(0, 200));
  w.dispatchEvent(Object.assign(new w.Event("pageshow"), { persisted: true }));
  T("retour par « page precedente » : la bulle revient sur « Explorer »", liens[4].getAttribute("aria-current") === "true" && !liens[0].hasAttribute("aria-current"));
  w.close();

console.log("\n--- L'habillage ne date aucune page ---");
{
  const src = fs.readFileSync(path.join(__dirname, "..", "build_site.js"), "utf8");
  T("le cadre et la rangee sont poses dans l'enveloppe, apres le calcul des dates", src.includes("${habiller(body)}") && /datesDe\(canonical\.replace\(SITE, ""\), body\)/.test(src) && !/datesDe\([^;]*habiller/.test(src));
  T("habiller() ne touche pas au texte : il n'ajoute que des enveloppes", /function habiller\(corps\)/.test(src) && (src.match(/<div class="cadre">|<span class="ctas">/g) || []).length >= 2);
}

console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL exception : " + (e && e.stack || e)); process.exit(1); });
