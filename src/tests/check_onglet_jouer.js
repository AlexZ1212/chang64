/* Verification automatique de chang64.
   Lancement : node tests/check_onglet_jouer.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-11-19) : l'onglet « Jouer » unique (jouer.js) et
   la famille de pictogrammes des cartes (pictos_build.js). Quatre onglets
   visibles ; « Jouer » ouvre sur deux cartes, ordinateur et ami, qui menent
   chacune a son ecran ; l'onglet reste allume dans les trois cas ; une partie
   en cours contre l'ordinateur est retrouvee sans repasser par le choix ; les
   anciens points d'entree marchent toujours ; un picto sur chaque carte de
   Resoudre et chaque rubrique d'Explorer ; les epees du menu sont celles des
   fenetres de defi. */
const { ouvrir } = require("./outils/page_langue.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const w = await ouvrir("fr");
  const $ = id => w.document.getElementById(id), cache = id => $(id).classList.contains("hide");
  const allume = id => $(id).getAttribute("aria-current") === "page";

  console.log("La barre");
  const visibles = [...w.document.querySelectorAll("#tabsNav button")].filter(b => !b.hidden).map(b => b.id);
  /* Cinq onglets depuis le 2026-11-22 : « Apprendre » en deuxieme position
     (apprendre.js, garde par check_onglet_apprendre.js). */
  T("cinq onglets visibles : Jouer, Resoudre, Apprendre, Analyser, Explorer", visibles.join() === "tab-jouer,tab-puzzles,tab-apprendre,tab-edit,tab-explore", visibles.join());
  T("les deux anciens onglets restent dans la page, masques", $("tab-play").hidden && $("tab-friend").hidden);
  /* 2026-12-06, demande d'Alexandre (« un espacement identique autour de la
     bulle ») : les deux indices de defilement sont des elements de la rangee,
     et l'ecart entre onglets s'ajoutait entre eux et le premier et le dernier
     onglet (7 px a gauche et a droite de la bulle, 4 en haut et en bas). Leur
     marge negative doit donc reprendre leur largeur PLUS cet ecart. */
  const regles = [...w.document.querySelectorAll("style")].map(s => s.textContent).join("\n").replace(/\s+/g, "");
  const ecart = +(regles.match(/\.tabs\{display:flex;gap:(\d+)px/) || [])[1], indice = +(regles.match(/\.tabs::before,\.tabs::after\{content:"";position:sticky;align-self:stretch;width:(\d+)px/) || [])[1];
  const mg = +(regles.match(/\.tabs::before\{[^}]*margin-right:-(\d+)px/) || [])[1], md = +(regles.match(/\.tabs::after\{[^}]*margin-left:-(\d+)px/) || [])[1];
  T("meme espace tout autour de la bulle de l'onglet allume (les indices de defilement n'ajoutent pas l'ecart entre onglets)", ecart > 0 && indice > 0 && mg === indice + ecart && md === indice + ecart, [ecart, indice, mg, md].join());
  T("la pastille de la barre a la meme marge des quatre cotes", /\.tabs\{display:flex;gap:\d+px;background-color:var\(--slate\);padding:var\(--s1\);/.test(regles));

  console.log("Le choix");
  $("tab-jouer").click(); await pause(200);
  T("Jouer ouvre le choix, sans echiquier", w.eval("mode") === "jouer" && !cache("pane-jouer") && cache("appLayout"));
  T("l'onglet Jouer est allume, Explorer ne l'est pas", allume("tab-jouer") && !allume("tab-explore") && cache("pane-explore"));
  const titres = [...w.document.querySelectorAll("#pane-jouer .jouer-carte:not(.hide) b")].map(b => b.textContent.replace(/[  ]/g, " "));
  /* Depuis le 2026-11-21, une troisieme carte : contre un joueur en ligne.
     Les cartes des tournois, cachees hors tournoi, portent leur nom des la
     page depuis le 2026-12-07 (WAVE) : seules les cartes visibles comptent. */
  T("trois cartes : ordinateur, ami, joueur en ligne", titres.join("|") === "Contre l'ordinateur|Contre un ami|Contre un joueur en ligne", titres.join("|"));
  T("chaque carte porte son grand picto", w.document.querySelectorAll("#pane-jouer .picto.grand svg").length === 3 && $("jouerOrdiPicto").innerHTML.length > 200);
  T("le texte de la carte « ami » decrit ce qui est ouvert au public", /lien/.test($("jouerAmiTexte").textContent) && !/pendule/.test($("jouerAmiTexte").textContent));

  console.log("Les deux ecrans");
  $("jouerOrdi").click(); await pause(300);
  T("carte ordinateur : ecran de la partie contre l'ordinateur", w.eval("mode") === "play" && !cache("pane-play") && cache("pane-jouer") && allume("tab-jouer"));
  $("tab-jouer").click(); await pause(200);
  T("sans partie en cours, Jouer revient au choix", w.eval("mode") === "jouer");
  $("jouerAmi").click(); await pause(300);
  T("carte ami : ecran des parties entre amis, onglet Jouer allume", w.eval("mode") === "friend" && !cache("pane-friend") && cache("pane-jouer") && allume("tab-jouer"));
  $("tab-puzzles").click(); await pause(200);
  T("en quittant, l'onglet Jouer s'eteint", !allume("tab-jouer") && allume("tab-puzzles") && cache("pane-jouer"));

  console.log("Partie en cours");
  w.eval("setMode('play',{fresh:true})"); await pause(300);
  w.eval("gameStarted=true;resultInfo=null");
  $("tab-explore").click(); await pause(200);
  $("tab-jouer").click(); await pause(300);
  T("une partie en cours contre l'ordinateur est retrouvee directement", w.eval("mode") === "play" && cache("pane-jouer"));
  /* Partie finie (2026-12-08, choix A d'Alexandre) : ni l'onglet ni la carte
     ne la rouvrent ; la carte prepare une nouvelle partie. */
  w.eval("game.__marque=1");
  $("tab-explore").click(); await pause(200);
  $("tab-jouer").click(); await pause(300);
  $("jouerOrdi").click(); await pause(300);
  T("partie en cours : la carte rouvre la meme partie", w.eval("mode") === "play" && w.eval("game.__marque") === 1 && w.eval("gameStarted") === true);
  w.eval("resultInfo={kind:'win',title:'x',sub:'y'}");
  $("tab-explore").click(); await pause(200);
  $("tab-jouer").click(); await pause(300);
  T("partie finie : l'onglet Jouer ouvre le choix", w.eval("mode") === "jouer");
  $("jouerOrdi").click(); await pause(300);
  T("partie finie : la carte propose une nouvelle partie", w.eval("mode") === "play" && w.eval("game.__marque") === undefined && w.eval("gameStarted") === false && w.eval("resultInfo") === null);

  console.log("Anciens points d'entree");
  $("tab-friend").click(); await pause(200);
  T("l'ancien onglet des amis marche toujours et allume Jouer", w.eval("mode") === "friend" && allume("tab-jouer"));
  $("brand").click(); await pause(200);
  $("cardFriend").click(); await pause(200);
  T("la carte de l'accueil mene toujours aux parties entre amis", w.eval("mode") === "friend");

  console.log("Pictogrammes");
  $("tab-puzzles").click(); await pause(300);
  const cartes = ["cardSolvePuzzles", "cardSolveDaily", "cardSolveDuel", "cardSolveSprint", "cardSolveCoord", "cardSolveEndgames", "cardSolveMotifs"];
  T("un picto sur chacune des sept cartes de Resoudre", cartes.every(id => $(id).querySelectorAll(".picto svg").length === 1), cartes.filter(id => !$(id).querySelector(".picto svg")).join());
  T("le texte des cartes est intact (titre, description, ligne d'etat)", cartes.every(id => $(id).querySelector(".solveCard-texte b") && $(id).querySelector(".solveCard-texte .solveCard-desc") && $(id).querySelector(".solveCard-texte .solveCard-sub")) && !!$("subSolvePuzzles").textContent);
  T("plus de carte « Erreurs a revoir » (une ligne depuis le 07/12)", !$("cardSolveMistakes") && !!$("solveRevoir"));
  $("tab-explore").click(); await pause(300);
  const liens = [...w.document.querySelectorAll("#exploreLinks a")];
  /* Cinq rubriques depuis le 2026-11-22 : les fiches de regles ont quitte
     Explorer pour l'onglet Apprendre (leurs pages gardent leur adresse). */
  T("un picto sur chacune des cinq rubriques d'Explorer", liens.length === 5 && liens.every(a => a.querySelectorAll(".picto.petit svg").length === 1), liens.filter(a => !a.querySelector(".picto svg")).map(a => a.getAttribute("href")).join());
  T("les finales ont le meme dessin dans Resoudre et dans Explorer", $("cardSolveEndgames").querySelector(".picto svg").innerHTML === liens.find(a => /finales/.test(a.getAttribute("href"))).querySelector(".picto svg").innerHTML);
  const menu = w.document.querySelector("[data-vue-defis-membres] svg.tiroir-ico");
  /* Refonte UI, lot 8 (2026-12-07, planche 36) : dans le menu tout est au trait. A 20 points les deux
     cavaliers du lot 2 etaient trop petits (14 points, dont un au trait d'un demi-point) : la ligne porte
     un eclair, idee d'Alexandre. La carte et les fenetres de duel gardent les deux cavaliers. */
  T("menu : « Duels entre membres » porte un eclair au trait", !!menu && menu.getAttribute("viewBox") === "0 0 256 256" && !menu.classList.contains("duo") && /^<path d="M215\.79,118\.17a8,8,0,0,0-5/.test(menu.innerHTML));
  /* Planche 37 (« le picto duels avec les deux cavaliers ne va pas du tout ! Pourquoi pas un eclair ? »,
     puis « A, deux pions et un eclair ») : la carte reprend le dessin de la medaille « Touche ! ». */
  T("la carte « Duel d'exercices » porte deux pions et un eclair", ($("cardSolveDuel").querySelector(".picto svg").innerHTML.match(/scale\(1\.0667\)/g) || []).length === 2 && ($("cardSolveDuel").querySelector(".picto svg").innerHTML.match(/<circle cx="22\.5" cy="13\.53" r="5\.53"/g) || []).length === 2 && /M213\.85,125\.46l-112,120/.test($("cardSolveDuel").querySelector(".picto svg").innerHTML));
  T("menu : plus de case large, tous les pictos font 20 points", !/tiroir-ico\.duo|tiroir-ico duo/.test(w.document.documentElement.innerHTML) && /\.tiroir-ico\{flex:none;width:20px;height:20px;/.test(w.document.documentElement.innerHTML));
  T("carte et menu : plus d'epees croisees", !/M128,12l12,26V150/.test(w.eval("PICTOS.defi")) && (w.eval("PICTOS.defi").match(/scale\(1\.0667\)/g) || []).length === 2);
  T("les dessins prennent la couleur du theme, aucune couleur en dur", !/#[0-9a-fA-F]{6}/.test(w.eval("JSON.stringify(PICTOS)")) && /currentColor/.test(w.eval("PICTOS.ami")));

  const dessin = e => e.querySelector(".picto svg").innerHTML;
  T("accueil : les trois cartes portent les pictos de la meme famille", ["icoPlay", "icoPuzzles", "icoFriend"].every(id => $(id).querySelectorAll(".picto svg").length === 1) &&
    dessin($("icoPlay")) === dessin($("jouerOrdiPicto")) && dessin($("icoFriend")) === dessin($("jouerAmiPicto")) && dessin($("icoPuzzles")) === dessin($("cardSolvePuzzles")));

  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL exception : " + (e && e.stack || e)); process.exit(1); });
