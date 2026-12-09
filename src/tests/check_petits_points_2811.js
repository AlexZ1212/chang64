/* Verification automatique de chang64.
   Lancement : node tests/check_petits_points_2811.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Petits points du 28/11 (etape 1 du plan du 28/11) :
   - badge du niveau Tout doux (jeu_niv6, « Bebe robot », robot et tetine,
     choix d'Alexandre) : catalogue, medaille, textes des 10 langues, gagne a
     la fin d'une partie gagnee en Tout doux (et seulement la), jamais pour une
     partie d'entrainement, rattrapage sans fenetre pour qui avait deja gagne
     en Tout doux depuis le 24/11 (fait jeu_niv6 deja pose) ;
   - ordre des familles de badges (« Par importance », Makruk en dernier) ;
   - pendule du joueur sur iPhone SE (320 px, police elargie) et
     « FIDE-Wertung » entier : voir mesure_petits_points_2811.js (vrai
     navigateur) ; ici, les regles CSS qui les tiennent. */
const path = require("path"), fs = require("fs");
const { ouvrir, SITE } = require("./outils/page_langue.js");
const { CODES } = require("../langues/registre.js");
const CATALOGUE = require("../badges-catalogue.js");
const { ORDRE_FAMILLES } = require("../badges_build.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s).replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const dit = x => JSON.stringify(x);
const avec = o => ({ fetch: true, avant(w) { for (const k in o) w.localStorage.setItem(k, typeof o[k] === "string" ? o[k] : JSON.stringify(o[k])); } });
const AUJ = (d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"))(new Date());
/* Deja une victoire et un jour joue : seuls les badges controles ici peuvent arriver. */
const DEJA = ["jeu_victoire", "jeu_noirs", "jeu_bullet", "jeu_blitz", "jeu_rapide", "jeu_classique", "jeu_express", "jeu_niv1", "lec_premiere", "lec_remontada", "lec_courage"];
const PROG = (f, plus) => { const b = DEJA.concat(plus || []); return { solved: 0, rating: 800, badges: b, badgeDates: Object.fromEntries(b.map((id, i) => [id, i + 1])), bx: { f: Object.assign({}, f || {}), j: { [AUJ]: 1 }, c: { vic: 1 } } }; };
const FIN = issue => "(function(){const g=new Game();for(const u of ['e2e4','e7e5','g1f3','b8c6']){const m=g.moves().find(x=>g.uci(x)===u);if(m)g.makeMove(m);}game=g;gameUci=['e2e4','e7e5','g1f3','b8c6'];" +
  "clockStop();resigned='B';resultInfo={kind:'" + issue + "',title:'x',sub:'y'};gameSaved=false;resultDismissed=false;renderResult(true);})()";
const bravoOuvert = w => !w.document.getElementById("bravo").hidden;

(async () => {
  console.log("--- Badge Tout doux : catalogue, medaille, textes ---");
  const b6 = CATALOGUE.find(b => b[0] === "jeu_niv6");
  T("jeu_niv6 au catalogue, famille ordinateur, nom « Bébé robot »", !!b6 && b6[1] === "ordinateur" && b6[3] === "Bébé robot", dit(b6));
  T("place juste avant Robot apprenti", CATALOGUE.findIndex(b => b[0] === "jeu_niv6") + 1 === CATALOGUE.findIndex(b => b[0] === "jeu_niv1"));
  const M = JSON.parse(fs.readFileSync(path.join(SITE, "data", "badges-medailles.json"), "utf8"));
  T("medaille en bronze, robot et tetine (accent)", Array.isArray(M.jeu_niv6) && M.jeu_niv6[0] === "bronze" && /data-accent/.test(M.jeu_niv6[1]) && M.jeu_niv6[1].includes(M.jeu_niv1[1].match(/<path d="([^"]+)"/)[1]), M.jeu_niv6 && M.jeu_niv6[0]);
  T("la medaille n'utilise pas la transparence et ne copie aucune autre", !/opacity|rgba\(/.test(M.jeu_niv6[1]) && Object.keys(M).every(k => k === "jeu_niv6" || M[k][1] !== M.jeu_niv6[1]));
  const S = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "design", "badges", "symboles.json"), "utf8"));
  T("symboles.json garde le meme dessin que le site", S.jeu_niv6 && S.jeu_niv6.s === M.jeu_niv6[1] && S.jeu_niv6.m === "bronze");
  const NIV = { fr: "Tout doux", en: "Gentle", es: "Suave", pt: "Suave", de: "Sanft", ru: "Мягкий", it: "Dolce", tr: "Yumuşak", pl: "Łagodny", id: "Lembut" };
  for (const c of CODES) {
    const t = JSON.parse(fs.readFileSync(path.join(SITE, "data", "badges-" + c + ".json"), "utf8")), e = t.jeu_niv6;
    T(c + " : nom, condition et anecdote", Array.isArray(e) && e.length === 3 && e.every(x => typeof x === "string" && x.trim()), dit(e));
    if (!e) continue;
    T(c + " : la condition cite le niveau tel que le selecteur l'ecrit (" + NIV[c] + ")", net(e[1]).includes(NIV[c]), e[1]);
    if (c !== "en") T(c + " : anecdote traduite", e[2] !== JSON.parse(fs.readFileSync(path.join(SITE, "data", "badges-en.json"), "utf8")).jeu_niv6[2]);
    const noms = Object.keys(t).filter(k => k !== "_ui" && k !== "jeu_niv6").map(k => t[k][0]);
    T(c + " : nom unique (" + e[0] + ")", !noms.includes(e[0]));
    T(c + " : ni emoji, ni point median, ni tiret long", !/[\u{1F000}-\u{1FFFF}·—]/u.test(e.join(" ")));
  }
  {
    const fr = JSON.parse(fs.readFileSync(path.join(SITE, "data", "badges-fr.json"), "utf8")).jeu_niv6;
    T("fr : condition « Victoire au niveau Tout doux »", net(fr[1]) === "Victoire au niveau Tout doux", fr[1]);
    T("fr : ponctuation haute liee au mot qui precede", !/ [:;!?»]/.test(fr.join(" ")));
  }
  {
    const N = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "nouveautes.json"), "utf8"));
    const e = N.find(x => x.en && x.en[0] === "A badge for the Gentle level") || N[0];
    T("nouveaute parmi celles du jour, datee du 28/11, dans les 10 langues", N.filter(x => x.d === "2026-11-28").includes(e) && e.d === "2026-11-28" && e.en[0] === "A badge for the Gentle level" && CODES.every(c => Array.isArray(e[c]) && e[c].length === 2 && e[c].every(x => x.trim().length > 10)), e.en[0]);
    T("elle nomme le badge et le niveau dans chaque langue", CODES.every(c => e[c].join(" ").includes(NIV[c])), CODES.filter(c => !e[c].join(" ").includes(NIV[c])).join());
    T("elle tutoie, sans point median ni tiret long", !/\bvous\b|\bvotre\b/i.test(e.fr.join(" ")) && !/[·—–]/.test(CODES.map(c => e[c].join(" ")).join(" ")));
  }

  console.log("--- Ordre des familles ---");
  {
    const fams = [...new Set(CATALOGUE.map(b => b[1]))];
    T("chaque famille du catalogue a son rang, et rien de plus", fams.length === ORDRE_FAMILLES.length && fams.every(f => ORDRE_FAMILLES.includes(f)), fams.filter(f => !ORDRE_FAMILLES.includes(f)).join());
    T("le Makruk en dernier, le chemin d'Apprendre et Je debute en premier", ORDRE_FAMILLES[ORDRE_FAMILLES.length - 1] === "makruk" && ORDRE_FAMILLES[0] === "apprendre" && ORDRE_FAMILLES[1] === "debut");
  }

  console.log("--- Une victoire en Tout doux : le badge a la fin de la partie ---");
  let w = await ouvrir("fr", Object.assign(avec({ "chang64:progress": PROG() }), { attente: 3200 }));
  let $ = id => w.document.getElementById(id), ev = s => w.eval(s);
  await pause(4600);
  {
    const seq = []; for (const b of ev("BADGES.map(b=>b.f)")) if (seq[seq.length - 1] !== b) seq.push(b);
    T("BADGES suit l'ordre des familles", dit(seq) === dit(ORDRE_FAMILLES.filter(f => seq.includes(f))) && new Set(seq).size === seq.length, seq.join(","));
    ev("estMembre=()=>true;const g=document.createElement('div');g.id='grilleTest';document.body.appendChild(g);renderBadges(g)");
    await pause(300);
    const titres = [...w.document.querySelectorAll("#grilleTest .bx-famille")].map(x => net(x.textContent));
    T("collection : « Chemin d'apprentissage » en premier, « Makruk » en dernier", titres[0] === "Chemin d'apprentissage" && titres[titres.length - 1] === "Makruk", titres.join(" | "));
    const cartes = [...w.document.querySelectorAll("#grilleTest .bx-carte")].map(x => x.dataset.bx);
    T("collection : Bébé robot juste avant Robot apprenti", cartes.indexOf("jeu_niv6") + 1 === cartes.indexOf("jeu_niv1") && cartes.indexOf("jeu_niv6") > 0);
    T("le total visible suit : 336 (287, puis 3 medailles des erreurs a revoir et 5 badges de la section Tactique le 01/12, 4 de la section Strategie le 02/12, 4 de la section Finales 3 de la section Ouvertures et 4 de la section Defendre et sauver le 03/12, 4 de la section Penser avant de jouer, 5 de la section Milieu de partie et 5 de la section Finales avancees et 4 de la section Combinaisons et 4 d'Autour de l'echiquier le 05/12, 3 de l'entraineur d'ouvertures et 1 des finales a jouer le 06/12)", ev("BADGES.filter(bxVisible).length") === 336, ev("BADGES.filter(bxVisible).length"));
  }
  T("rien au chargement", !ev("prog.badges.includes('jeu_niv6')") && !bravoOuvert(w));
  ev("setMode('play')"); await pause(200);
  ev("botLevel=6;newGame()"); await pause(400);
  T("partie lancee en Tout doux", ev("botLevel") === 6 && ev("niveauPartie()") === 6 && ev("partieEntrainement()") === false);
  ev(FIN("win")); await pause(300);
  T("gagnee : Bébé robot, et pas Robot apprenti de nouveau", ev("prog.badges.includes('jeu_niv6')") && ev("bxEtat().f.jeu_niv6") === 1);
  await pause(1500);
  T("la fenetre Bravo s'ouvre a la fin de la partie, avec « Bébé robot » en bronze", bravoOuvert(w) && net($("bravoNoms").textContent) === "Bébé robot" && !!$("bravoSocle").querySelector("svg.bx-bronze"), net($("bravoNoms").textContent));
  T("elle raconte Microchess", /Microchess/.test(net($("bravoTexte").textContent)));
  ev("bravoFermer()");
  w.close();

  console.log("--- Perdue en Tout doux, ou gagnee a un autre niveau : pas de badge ---");
  for (const [niv, issue] of [[6, "lose"], [6, "draw"], [1, "win"], [2, "win"]]) {
    w = await ouvrir("fr", Object.assign(avec({ "chang64:progress": PROG() }), { attente: 3200 }));
    ev = s => w.eval(s);
    ev("setMode('play')"); await pause(100);
    ev("botLevel=" + niv + ";newGame()"); await pause(300);
    ev(FIN(issue)); await pause(300);
    T("niveau " + niv + ", " + issue + " : pas de Bébé robot", !ev("prog.badges.includes('jeu_niv6')"));
    w.close();
  }

  console.log("--- Partie d'entrainement en Tout doux : rien ---");
  w = await ouvrir("fr", Object.assign(avec({ "chang64:progress": PROG() }), { attente: 3200 }));
  ev = s => w.eval(s);
  ev("setMode('play')"); await pause(100);
  ev("botLevel=6;newGame();partieEntrainement=()=>true"); await pause(300);
  ev(FIN("win")); await pause(300);
  T("une partie d'entrainement gagnee en Tout doux ne donne pas le badge", !ev("prog.badges.includes('jeu_niv6')") && !ev("bxEtat().f.jeu_niv6"));
  w.close();

  console.log("--- Rattrapage : deja gagne en Tout doux avant ce badge ---");
  w = await ouvrir("fr", Object.assign(avec({ "chang64:progress": PROG({ jeu_niv6: 1 }) }), { attente: 1500 }));
  $ = id => w.document.getElementById(id); ev = s => w.eval(s);
  T("pendant le premier instant, rien", !ev("prog.badges.includes('jeu_niv6')"));
  await pause(1200);
  T("le badge entre dans la collection", ev("prog.badges.includes('jeu_niv6')"));
  T("sans fenetre Bravo", !bravoOuvert(w) && ev("(bravoFile||[]).length") === 0);
  await pause(4500);
  const an = $("objAnnonce");
  T("une annonce discrete : « 1 badge ajouté »", !!an && /1 badge ajouté/.test(net(an.textContent)), an && net(an.textContent));
  w.close();

  console.log("--- « Comment marche cet Elo ? » : FIDE-Wertung reste entier ---");
  const css = require("./outils/page_langue.js").lire(path.join(SITE, "de", "index.html"));
  T("la regle insecable des explications est dans la page", /\.menu-explication \.sans-coupure\{white-space:nowrap\}/.test(css));
  /* 2026-12-09 : l'explication « Elo par cadence » ajoute « ci-dessus » en francais. */
  for (const [l, mots] of [["de", ["FIDE-Wertung"]], ["id", ["teka-teki", "Elo-mu"]], ["fr", ["ci-dessus"]]]) {
    w = await ouvrir(l, Object.assign(avec({ "chang64:progress": PROG() }), { attente: 2000 }));
    ev = s => w.eval(s);
    ev("menuOuvrir();menuVue('stats')"); await pause(400);
    const spans = ev("[...document.querySelectorAll('#menuStats .menu-explication .sans-coupure')].map(s=>s.textContent)");
    T(l + " : chaque mot compose des explications dans un span insecable (" + (mots.join(", ") || "aucun") + ")", mots.every(m => spans.some(s => s.includes(m))) && (mots.length || !spans.length), dit(spans));
    T(l + " : le texte des explications est intact", ev("[...document.querySelectorAll('#menuStats .menu-explication p')].map(p=>p.textContent).join(' ')").includes(l === "de" ? "mit einer FIDE-Wertung oder" : l === "id" ? "teka-teki" : "FIDE"));
    w.close();
  }

  console.log("--- Pendule du joueur sur iPhone SE (Safari, 375 x 548) ---");
  {
    const m = css.match(/@media\(max-width:599px\) and \(max-height:700px\)\{([\s\S]*?)\}\}/);
    const bloc = m ? m[1] : "";
    T("sur un petit telephone, le plateau d'une partie ne depasse pas la hauteur qui reste (100dvh - 224 px), centre, jamais sous 240 px",
      /body\[data-mode="play"\] \.board-wrap,body\[data-mode="friend"\] \.board-wrap\{max-width:max\(240px,calc\(100vh - 224px\)\);max-width:max\(240px,calc\(100dvh - 224px\)\);margin-inline:auto;width:100%/.test(bloc), bloc.slice(-260));
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})();
