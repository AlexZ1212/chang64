/* Verification du parcours "Je debute" (2026-11-08).
   Lancement : node tests/check_parcours_debut.js (apres node build_site.js)

   Controle chaque position contre le moteur (coup legal, mat reel, suite
   jouable), puis joue le parcours entier a travers l'interface. */
const path = require("path");
const { Game } = require(path.join(__dirname, "..", "engine.js"));
const { ouvrir } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  /* fetch : les medailles et textes des badges (data/badges-*.json) sont
     charges a la demande depuis le 2026-11-15. */
  const w = await ouvrir("fr", { fetch: true });
  const ev = s => w.eval(s);
  const E = ev("debutEtapes()");
  T("sept etapes", E.length === 7, String(E.length));
  T("derniere etape sans exercice", E[6].exos.length === 0);

  console.log("\n--- Positions ---");
  E.forEach((et, i) => et.exos.forEach((ex, j) => {
    const nom = "etape " + (i + 1) + " exercice " + (j + 1);
    const g = new Game(ex.fen);
    const trouve = u => g.moves().find(m => g.uci(m) === u);
    T(nom + " : Blancs au trait", g.turn === 0 || / w /.test(ex.fen));
    const m = trouve(ex.sol[0]);
    T(nom + " : coup legal", !!m, ex.sol[0]);
    if (!m) return;
    if (ex.cible) T(nom + " : la case marquee est l'arrivee", ex.sol[0].slice(2) === ex.cible);
    if (ex.mat) {
      let mats = 0;
      for (const c of g.moves()) { g.makeMove(c); if (g.isCheckmate()) mats++; g.undoMove(); }
      T(nom + " : un seul mat possible", mats === 1, String(mats));
    }
    g.makeMove(m);
    if (ex.mat) T(nom + " : la solution mate", g.isCheckmate());
    for (const u of ex.suite || []) {
      const s = trouve(u);
      T(nom + " : suite legale " + u, !!s);
      if (s) g.makeMove(s);
    }
    if (ex.suite) T(nom + " : la suite prend une piece", g.history[g.history.length - 1].m.captured > 0);
  }));
  const f = E[1].exos[2], g = new Game(f.fen);
  T("etape 2 : l'autre prise existe et perd la dame", !!g.moves().find(m => g.uci(m) === "d1d5") && !!f.faux.d1d5);

  console.log("\n--- Interface ---");
  const $ = id => w.document.getElementById(id);
  T("bouton Je debute traduit", $("heroDebut").textContent === "Je débute", $("heroDebut").textContent);
  $("heroDebut").click(); await attendre(150);
  T("mode debut", ev("mode") === "debut");
  T("panneau visible", !$("pane-debut").classList.contains("hide"));
  T("accueil cache", $("pane-home").classList.contains("hide"));
  T("etape indiquee", /tape\s1\ssur\s7/.test($("debutEtape").textContent), $("debutEtape").textContent);
  T("sept boutons d'etape", $("debutPas").children.length === 7);
  T("case marquee", ev("marks[debutCase('a5')]") === "cible");
  T("piece a jouer deplacable au doigt", w.document.querySelectorAll("#board .sq.prenable").length === 2);
  /* Le glisser-deposer passe par modeClick, qui ne connaissait pas ce mode. */
  ev("selected=debutCase('a1');modeClick(debutCase('a5'))");
  await attendre(20);
  T("glisser-deposer : le coup est joue", ev("debut.ok") === true);
  ev("debutCharger()");

  const jouer = async u => {
    ev(`handleDebutClick(debutCase('${u.slice(0, 2)}'))`);
    ev(`handleDebutClick(debutCase('${u.slice(2, 4)}'))`);
    await attendre(20);
  };
  ev("debut.e=1;debut.x=2;debutCharger()");
  await jouer("d1d5");
  T("mauvaise prise : message propre", /défendu/.test($("debutStatus").textContent), $("debutStatus").textContent);
  T("mauvaise prise : la position ne change pas", ev("game.history.length") === 0);
  T("mauvaise prise : pas de suivant", $("btnDebutSuite").classList.contains("hide"));
  $("btnDebutIndice").click();
  T("indice : la piece est selectionnee", ev("selected===debutCase('d1')"));
  T("indice : l'arrivee est marquee", ev("marks[debutCase('h5')]") === "hint");
  ev("selected=-1");

  console.log("\n--- Parcours complet ---");
  ev("debut.e=0;debut.x=0;debut.faites=[];debutCharger()");
  let vus = 0;
  for (let i = 0; i < E.length; i++) {
    for (let j = 0; j < E[i].exos.length; j++) {
      const ex = E[i].exos[j];
      await jouer(ex.sol[0]);
      /* 24/11 : les coups du joueur dans la suite, c'est lui qui les joue. */
      if (ex.suite) for (let k = 0; k < ex.suite.length; k += 2) {
        await attendre(800);
        if (k + 1 < ex.suite.length) { T(`etape ${i + 1}.${j + 1} : a toi de jouer la suite`, ev("lecon.suite") === k + 1 && ev("lecon.occupe") === false); await jouer(ex.suite[k + 1]); }
      }
      await attendre(250);
      await attendre(10);
      T(`etape ${i + 1}.${j + 1} : reussie`, ev("debut.ok") === true && $("debutStatus").className === "status win", $("debutStatus").textContent);
      vus++;
      T(`etape ${i + 1}.${j + 1} : bouton suivant`, !$("btnDebutSuite").classList.contains("hide"));
      $("btnDebutSuite").click(); await attendre(5);
    }
  }
  T("tous les exercices joues", vus === E.reduce((s, e) => s + e.exos.length, 0), String(vus));
  T("arrivee a la derniere etape", ev("debut.e") === 6);
  T("six etapes cochees", ev("debut.faites.length") === 6);
  T("boutons de fin visibles", !$("debutFin").classList.contains("hide"));
  T("indice cache a la fin", $("btnDebutIndice").classList.contains("hide"));
  T("pas de niveau modifie", ev("prog.solved") === 0, String(ev("prog.solved")));

  console.log("\n--- Badge et felicitations ---");
  const bravo = $("bravo");
  T("badge du parcours gagne", ev("prog.badges.includes('debut_fini')"));
  T("date du badge notee", ev("!!prog.badgeDates.debut_fini"));
  await attendre(1100);
  T("felicitations ouvertes", bravo.hidden === false);
  T("titre traduit", $("bravoTitre").textContent === "Félicitations", $("bravoTitre").textContent);
  /* Medailles illustrees (2026-11-15) : chaque etape du parcours a desormais
     son badge, annonce avec "Diplome" (le parcours termine). Une medaille par
     page, la plus precieuse d'abord (Diplome est en or) : son nom et son
     anecdote, puis "Suivant" jusqu'a la derniere page, qui dit "Continuer". */
  const pages = $("bravoAutres").querySelectorAll(".bx-page").length;
  T("une page par badge gagne", pages >= 7, String(pages));
  /* Un jour a badge (le 19 novembre : Capablanca), ce badge-la passe en
     premiere page : le test ne doit pas dependre de la date du jour. */
  const jourSpecial = ev("prog.badges.some(b=>b.indexOf('fete_')===0)");
  T("nom du badge affiche", jourSpecial || $("bravoNoms").textContent === "Diplôme", $("bravoNoms").textContent);
  T("anecdote du badge affichee", $("bravoTexte").textContent.length > 20, $("bravoTexte").textContent);
  T("medaille gagnee affichee en grand", !!$("bravoSocle").querySelector(jourSpecial ? ".bx-medaille" : ".bx-medaille.bx-or"));
  T("bouton Suivant tant qu'il reste des pages", $("bravoOk").textContent === "Suivant", $("bravoOk").textContent);
  T("focus sur le bouton", w.document.activeElement === $("bravoOk"));
  const vusPages = [$("bravoNoms").textContent];
  for (let i = 1; i < pages; i++) { $("bravoOk").click(); vusPages.push($("bravoNoms").textContent); }
  T("badges des etapes annonces aussi", vusPages.includes("Premiers pas") && vusPages.includes("Épingle"), vusPages.join(", "));
  T("bouton traduit sur la derniere page", $("bravoOk").textContent === "Continuer", $("bravoOk").textContent);
  T("toujours ouverte avant la derniere page", bravo.hidden === false);
  $("bravoOk").click();
  T("fermee par le bouton", bravo.hidden === true);
  ev("debutBadge()");
  await attendre(1100);
  T("pas de seconde fenetre pour le meme badge", bravo.hidden === true);

  ev("bravoAnnoncer([BADGES[0],BADGES[9]])");
  await attendre(1100);
  T("deux badges dans la meme fenetre, deux pages", $("bravoAutres").querySelectorAll(".bx-page").length === 2, String($("bravoAutres").querySelectorAll(".bx-page").length));
  w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  T("fermee par Echap", bravo.hidden === true);

  ev("rush={score:0,strikes:0,endsAt:Date.now()+60000,queue:[],history:[]};bravoAnnoncer([BADGES[1]])");
  await attendre(1100);
  T("attend la fin du chrono", bravo.hidden === true);
  ev("rush=null");
  await attendre(1100);
  T("s'ouvre une fois le chrono fini", bravo.hidden === false);
  $("bravoOk").click();

  ev("clock.enabled=true;clock.w=600000;clock.b=600000;clock.last=Date.now();clock.active=0;var __m=mode;mode='play';bravoAnnoncer([BADGES[2]])");
  await attendre(1100);
  T("ne coupe pas une partie a la pendule", bravo.hidden === true);
  ev("clock.active=null;mode=__m;clock.enabled=false");
  await attendre(1100);
  T("s'ouvre une fois la partie finie", bravo.hidden === false);
  $("bravoOk").click();

  const stocke = JSON.parse(w.localStorage.getItem("chang64:debut") || "{}");
  T("progression gardee sur l'appareil", stocke.e === 6 && stocke.f.length === 6, JSON.stringify(stocke));

  $("btnDebutPartie").click(); await attendre(300);
  T("premiere partie : onglet Jouer", ev("mode") === "play");
  T("premiere partie : niveau le plus facile, « Tout doux » depuis le 24/11", ev("botLevel") === 6 && ev("NIVEAU_ELO[botLevel]") === Math.min(...Object.values(ev("NIVEAU_ELO"))));
  T("premiere partie : sans pendule", ev("clock.enabled") === false);
  T("premiere partie : Blancs", ev("myColor") === ev("W"));
  T("premiere partie : pas d'ecran d'attente", ev("awaitingStart") === false);
  w.close();

  console.log("\n--- Adresse directe ---");
  const w2 = await ouvrir("en", { avant(x) { x.location.hash = "#start"; } });
  T("#start ouvre le parcours", w2.eval("mode") === "debut", w2.eval("mode"));

  console.log("\n--- Plein ecran sur telephone ---");
  const croix = w2.document.getElementById("btnDebutFermer");
  T("croix presente et nommee", !!croix && !!croix.getAttribute("aria-label"));
  croix.click(); await attendre(50);
  T("la croix ramene a l'accueil", w2.eval("mode") === "home", w2.eval("mode"));
  T("l'accueil est visible apres la croix", !w2.document.getElementById("pane-home").classList.contains("hide"));
  const css = require("./outils/page_langue.js").lire(path.join(__dirname, "..", "site", "index.html")).replace(/\s+/g, " ");
  const tel = css.search(/@media ?\(max-width:599px\) ?\{ ?body\[data-mode="debut"\] header/);
  const bloc = tel >= 0 ? css.slice(tel, css.indexOf(".sq.prenable", tel)) : "";
  T("telephone : en-tete et pied de page masques", /body\[data-mode="debut"\] header,body\[data-mode="debut"\] footer\{display:none\}/.test(bloc));
  T("telephone : echiquier borne par la hauteur", /debut"\] \.board-frame\{max-width:max\(240px,calc\(100vh - \d+px\)\)/.test(bloc));
  T("telephone : une seule fenetre", /#appLayout\[data-mode="debut"\]\{[^}]*border:1px solid/.test(bloc) && /\.panel\.debut\{[^}]*border:0/.test(bloc));
  T("titre et croix seulement sur telephone", /\.debut-tete\{display:none\}/.test(css) && /\.debut-tete\{display:flex/.test(bloc));
  T("titre et croix au-dessus de l'echiquier", css.indexOf('class="debut-tete"') > 0 && css.indexOf('class="debut-tete"') < css.indexOf('class="board-side"'));
  w2.close();

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + e.message); console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL ==="); process.exit(1); });
