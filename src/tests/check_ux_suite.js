/* Verification automatique de chang64.
   Lancement : node tests/check_ux_suite.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Suite de l'audit UX du 2026-10-24, mesure dans Chrome a six tailles :
   - accueil : "Jouer maintenant" etait sous la ligne de flottaison (724 px
     pour 667 sur iPhone SE, 789 pour 768 sur un portable) ; les boutons
     passent avant la cadence ;
   - Jouer et Inviter : plateau borne par la hauteur, a partir de 600 px de
     large (sur iPad, la pendule du joueur passait sous le bas de l'ecran) ;
   - ecran tactile : zone de 44 px autour des petites cibles.
   jsdom ne calcule pas la mise en page : on garde l'ordre et les regles,
   les positions ont ete mesurees dans Chrome. */
const fs = require("fs");
const path = require("path");
const html = require("./outils/page_langue.js").lire(path.join(__dirname, "..", "site", "index.html"));
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n").replace(/\s+/g, " ");

console.log("\n--- Accueil ---");
const iPlay = html.indexOf('id="heroPlay"'), iCadence = html.indexOf('class="tc-block"');
/* Inverse le 2026-11-08 a la demande d'Alexandre : "Jouer maintenant" lance la
   cadence choisie juste au-dessus, et les autres boutons tiennent sur une ligne. */
T("\"Jouer maintenant\" sous la cadence", iPlay > 0 && iCadence > 0 && iPlay > iCadence);
T("les boutons secondaires restent ensemble", /<div class="cta">\s*<button class="btn" id="heroPuzzle">[\s\S]*?id="heroDebut"/.test(html));
T("espace sous les boutons", /\.hero \.cta\{[^}]*margin-bottom:22px/.test(css));
/* Mesure dans le navigateur a 375 x 667 : "Jouer maintenant" finissait a 838 px,
   657 px avec ce bloc, en fr, de, ru et pt. */
{
  const tel = css.search(/@media ?\(max-width:480px\) ?\{ ?\.hero\{padding-top:18px\}/);
  const bloc = tel >= 0 ? css.slice(tel, css.indexOf(".cards{", tel)) : "";
  T("telephone : bloc de l'accueil resserre", tel >= 0);
  T("telephone : titre reduit a 29 px", /\.hero h2\{font-size:29px/.test(bloc));
  T("telephone : phrase de cadence retiree", /\.hero \.tc-note\{display:none\}/.test(bloc));
  T("telephone : la cadence n'est pas repliee", !/\.tc-(cats|chips|block)\{[^}]*display:none/.test(bloc));
  T("la bulle d'aide de la cadence reste", html.includes('aria-controls="tipTimeControl"'));
}

console.log("\n--- Jouer et Inviter ---");
T("bureau : plateau borne par la hauteur visible", /@media ?\(min-width:861px\) ?\{ ?#appLayout\[data-mode="play"\] \.board-frame,#appLayout\[data-mode="friend"\] \.board-frame\{max-width:calc\(100vh - 360px\);max-width:calc\(100svh - 360px\)/.test(css));
T("tablette : idem, 300 px au minimum", /@media ?\(min-width:600px\) and \(max-width:860px\) ?\{ ?#appLayout\[data-mode="play"\] \.board-frame,#appLayout\[data-mode="friend"\] \.board-frame\{max-width:max\(300px,calc\(100vh - 360px\)\)/.test(css));
T("telephone : pas de bornage pour Jouer", !/@media ?\(max-width:860px\) ?\{ ?#appLayout\[data-mode="play"\]/.test(css));

console.log("\n--- Ecran tactile ---");
const bloc = (css.match(/@media ?\(pointer:coarse\) ?\{(.*?\}) ?\}/) || [])[1] || "";
T("un bloc pointer:coarse existe", !!bloc);
for (const sel of [".tabs button::after", ".tc-cats button::after", ".chip::after", ".langswitch summary::before", ".info-tip::after"])
  T(sel + " : zone de 44 px", bloc.includes(sel) && /height:44px/.test(bloc));
T("lien du calendrier agrandi", /#calFullLink\{display:inline-block;padding:15px 0\}/.test(bloc));

console.log("\n--- En-tete compact en partie, petit telephone (2026-10-25) ---");
/* Mesure dans le navigateur a 375 x 548 (iPhone SE dans Safari) : pendule du
   joueur a 546-602 avant, 490-538 apres, plateau inchange (325 px). */
const compact = (css.match(/@media ?\(max-width:599px\) and \(max-height:700px\) ?\{(.*?\}) ?\}/) || [])[1] || "";
T("bloc limite aux petits ecrans, en largeur ET en hauteur", !!compact);
/* 2026-11-14, demande d'Alexandre : le logo et la langue ne disparaissent
   plus selon l'onglet ; l'en-tete compact vaut pour tout telephone, quelle
   que soit sa hauteur (Safari et application installee identiques). */
T("logo et langue jamais masques selon l'onglet", !/header>\.brand[^{]*\{[^}]*display:none/.test(css) && !/header>\.langswitch[^{]*\{[^}]*display:none/.test(css));
T("en-tete compact sur tout telephone, par la largeur seule", /@media ?\(max-width:599px\) ?\{header\{[^}]*padding-top:4px/.test(css));
T("la barre d'onglets reste (pas masquee)", !/header>\.tabs|header>nav/.test(compact));
T("ligne des coups apres la pendule du joueur", /#boardTools[^{]*\{order:1\}/.test(compact));
{
  const jd = require("jsdom");
  const dom = new jd.JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/", virtualConsole: new jd.VirtualConsole(),
    beforeParse(w) { w.fetch = () => new Promise(() => {}); } });
  const d = dom.window.document;
  const mode = () => d.body.dataset.mode;
  d.getElementById("tab-play").click();
  T("body[data-mode] = play dans Jouer", mode() === "play", mode());
  d.getElementById("tab-explore").click();
  T("body[data-mode] suit aussi Explorer (setMode de ui2.js)", mode() === "explore", mode());
  dom.window.close();
}

console.log("\n--- Cache des SVG (2026-10-25) ---");
/* Avec max-age=604800 seul, Cloudflare gardait les .svg 7 jours malgre un
   nouveau deploiement (og/home.svg annoncait encore 108868). */
const headers = fs.readFileSync(path.join(__dirname, "..", "site", "_headers"), "utf8");
T("SVG : un jour au navigateur, 5 minutes au CDN", /\/\*\.svg\s+Cache-Control: public, max-age=86400, s-maxage=300/.test(headers));

console.log("\n--- Barre d'onglets equilibree (2026-10-25) ---");
/* Mesure dans le navigateur : 5 x 210 px a 1280 px de large ; a 375 et
   360 px, chaque libelle reste entier et rien ne defile. */
/* 2026-12-07 (lot 9, planche 40, choix A d'Alexandre) : le meme blanc entre les mots plutot que la meme largeur. */
T("onglets : le meme blanc entre les mots (flex 1 1 auto)", /\.tabs button\{flex:1 1 auto\}/.test(css));
/* Lot 11 (7/12, planche 43), choix d'Alexandre : aucun texte sous 11 points ; seules
   les coordonnees de l'echiquier (.sq .co) gardent leur taille. Les deux scripts qui
   rapetissent un mot pour le faire tenir s'arretent a 11. */
{
  const petits = [...css.matchAll(/([^{}]+)\{[^{}]*?font-size:(\d+(?:\.\d+)?)px/g)].filter(m => +m[2] < 11).map(m => m[1].trim());
  T("aucune taille de texte sous 11 points, sauf les coordonnees de l'echiquier", petits.length === 1 && petits[0] === ".sq .co", petits.join(" | "));
  const src = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  T("bandeau de l'accueil : un libelle ne rapetisse pas sous 11 points", /while\(e\.scrollWidth>e\.clientWidth\+\.5&&f>11\)/.test(src("ui2.js")));
  T("noms des medailles : pas sous 11 points, un nom long passe sur deux lignes", /e\.style\.fontSize=Math\.max\(11,/.test(src("badges.js")) && !/9\.5/.test(src("badges.js").slice(src("badges.js").indexOf("function bxNomsAjuster(")).split("\n").slice(0, 25).join("\n")));
  T("allemand : « Aufgabenwertung » porte un trait d'union discret", src("langues/de/app.js").includes('"Puzzle rating":"Aufgaben­wertung"'));
}
/* Planche 42 (7/12), choix B d'Alexandre : 3 points de blanc entre la bulle et le trait gris de la barre, au lieu de 4.
   Lot 12 (planche 46), ses choix : le meme blanc (3) et la meme hauteur (45,38) pour tous les blocs a pastille ;
   la rangee des forces garde ses deux lignes ; au bout d'une rangee qui defile, le dernier bouton s'elargit de
   moins d'un point pour que le blanc de droite soit juste (bordDroitExact). */
T("blocs a pastille : 3 points de blanc venus du padding, la bulle des onglets posee sur l'onglet", /--pastille-blanc:3px/.test(css) && css.includes(".tabs,.tc-cats,.seg{padding:var(--pastille-blanc)}") && !css.includes(".tabs .tabs-marque{width:calc"));
T("blocs a pastille : des boutons de 37,38 (des blocs de 45,38), la rangee des forces a part", css.includes("--pastille-h:calc(12.5px * 1.55 + 18px)") && css.includes(".tabs button,.tc-cats button,.seg button{height:var(--pastille-h);padding-top:0;padding-bottom:0}") && css.includes(".tc-cats.seg-force button{height:auto;padding-top:6px;padding-bottom:6px}"));
{
  const ui3 = fs.readFileSync(path.join(__dirname, "..", "ui3.js"), "utf8");
  T("blocs a pastille : placerGlisseur regle d'abord le bout droit d'une rangee qui defile", ui3.includes("function placerGlisseur(c,actif){\n  bordDroitExact(c);") && ui3.includes("function bordDroitExact(c){"));
}

console.log("\n--- Pieds de l'elephant sur la ligne de base (2026-10-25) ---");
/* Mesure dans le navigateur : ecart pieds / ligne de base de "chang" de
   12,9 px avant, 0 apres, a 1280 et 375 px de large, et sur les pages
   claires. Le signe de l'entete est recadre aux pieds (viewBox 0 0 64 54) ;
   le filigrane de l'accueil reste carre. */
const entete = (html.match(/<span class="glyph" id="brandmark">(<svg[^>]*>)/) || [])[1] || "";
T("signe de l'entete recadre aux pieds", /viewBox="0 0 64 54"/.test(entete), entete);
T("filigrane de l'accueil toujours carre", /id="originMark"[^>]*><svg[^>]*viewBox="0 0 64 64"/.test(html));
T("entete aligne sur la ligne de base", /\.brand\{align-items:baseline\}/.test(css));
T("boite du signe a la proportion 64:54", /\.brand \.glyph\{[^}]*height:calc\(clamp\(30px,6vw,40px\) \* 54 \/ 64\)/.test(css));

console.log("\n--- Regarder retire (2026-10-25) ---");
T("plus d'onglet ni de panneau Regarder", !/id="tab-watch"|id="pane-watch"/.test(html));
T("plus de cadre YouTube autorise", !/youtube/i.test(headers));

console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
process.exit(ko ? 1 : 0);
