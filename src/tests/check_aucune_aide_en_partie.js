/* Verification automatique de chang64.
   Lancement : node tests/check_aucune_aide_en_partie.js

   Principe pose pour ce site : aucune aide exterieure pendant qu'on joue.

   "Reprendre" annulait le coup joue et celui du moteur. C'etait la seule
   vraie assistance en cours de partie : essayer un coup, voir la reponse,
   revenir en arriere si elle ne plait pas. Retire, y compris en cadence
   libre. C'est en se trompant qu'on apprend.

   "Voir le meilleur coup" et "Analyser la partie" (qui utilise Stockfish
   depuis la fusion des deux moteurs) appartiennent a la revue d'apres-partie.
   Ils etaient deja sans effet pendant une partie, mais apparaissaient parmi
   les commandes de jeu, ce qui laissait croire qu'ils pouvaient aider a
   jouer. Ils sont desormais dans le panneau Revue et explicitement grises
   tant que la partie n'est pas finie.
*/
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const html = require("./outils/page_langue.js").lire(path.join(__dirname, "..", "site", "index.html"));
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };

const dom = new JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true,
  url: "https://chang64.com/", virtualConsole: new VirtualConsole() });
const w = dom.window, d = w.document;
const wait = ms => new Promise(r => setTimeout(r, ms));
const cells = () => d.querySelectorAll("#board .sq");

setTimeout(async () => {
  console.log("\n--- Aucune annulation de coup possible ---");
  T("le bouton Reprendre n'existe plus", !d.getElementById("btnUndo"));
  /* Decision d'Alexandre (21 et 22/11/2026) : reprendre un coup redevient
     possible, mais SEULEMENT dans les parties du chemin d'apprentissage
     (premiere partie, boss), qui sont des entrainements sans Elo ni badges
     (apprendre.js, check_chemin_progression.js). Le principe reste entier
     pour toute partie ordinaire : le seul bouton de reprise est cache par
     defaut, et il le reste pendant une partie lancee hors du chemin (plus bas). */
  T("un seul bouton de reprise, cache par defaut", (html.match(/>Take back</g) || []).length === 1 && html.includes('<button class="btn hide" id="btnReprendre">Take back</button>'));
  T("aucun libelle 'Reprendre' sur un bouton", !/id="btnUndo"/.test(html));

  console.log("\n--- Le discours du site correspond au produit ---");
  /* La carte d'accueil promettait "move hints on request" : les suggestions
     ont ete retirees du jeu, la promesse ne tenait plus. Les coups legaux,
     eux, sont toujours affiches quand on selectionne une piece. */
  T("plus de promesse de suggestions", !/move hints on request/.test(html));
  T("plus de promesse en francais", !/suggestions à la demande/.test(html));
  T("l'absence d'aide est annoncee", /no assistance while you play/.test(html));
  T("les coups legaux restent annonces", /Legal moves shown/.test(html));

  console.log("\n--- Les outils d'analyse sont dans le panneau Revue ---");
  const posHint = html.indexOf('id="btnHint"');
  const posRevue = html.indexOf('id="btnAnalyse"');
  const posResign = html.indexOf('id="btnResign"');
  T("'Voir le meilleur coup' avec l'analyse", posHint > posRevue, "hint " + posHint + " vs analyse " + posRevue);
  T("et non parmi les commandes de jeu", posHint > posResign);
  T("libelle explicite", /Show the best move/.test(html));

  console.log("\n--- En cours de partie, tout est grise ---");
  d.getElementById("heroPlay").click(); await wait(600);
  const rb = d.getElementById("readyBanner");
  if (rb && !rb.classList.contains("hide")) { d.getElementById("readyStart").click(); await wait(400); }
  cells()[52].click(); await wait(120); cells()[36].click(); await wait(1700);
  T("Voir le meilleur coup grise", d.getElementById("btnHint").disabled);
  T("Analyser la partie grise", d.getElementById("btnAnalyse").disabled);
  T("Abandonner reste le seul actif", !d.getElementById("btnResign").disabled);
  T("partie ordinaire : pas de reprise de coup, pas de mention d'entrainement", d.getElementById("btnReprendre").classList.contains("hide") && d.getElementById("entrainementNote").classList.contains("hide") && w.eval("partieEntrainement()") === false);
  T("Nouvelle partie grisee", d.getElementById("btnNew").disabled);

  console.log("\n--- Une fois la partie finie, l'analyse s'ouvre ---");
  d.getElementById("btnResign").click(); await wait(250);
  d.getElementById("btnResign").click(); await wait(700);
  T("Voir le meilleur coup actif", !d.getElementById("btnHint").disabled);
  T("Analyser la partie actif", !d.getElementById("btnAnalyse").disabled);

  console.log("\n--- En francais ---");
  /* Page /fr/ depuis le 2026-10-25 (une page par langue). */
  const wf = await require("./outils/page_langue.js").ouvrir("fr", { attente: 1000 });
  T("libelle traduit", /meilleur coup/i.test(wf.document.getElementById("btnHint").textContent),
    wf.document.getElementById("btnHint").textContent);
  wf.close();

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
}, 1400);
