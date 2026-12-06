/* Verification automatique de chang64.
   Lancement : node tests/check_finales_a_jouer_ecran.js
   Le site doit avoir ete construit au prealable : node build_site.js

   L'ecran des finales a jouer jusqu'au bout (2026-12-06, finales_jouables.js),
   dans la page francaise : la liste sous les cinq mats de Resoudre > Finales,
   une finale ouverte, un vrai coup contre l'ordinateur, chaque fin (mat, pat,
   materiel, l'ordinateur sans pion qui ne peut plus gagner, le joueur qui ne
   peut plus gagner), la coche « Reussie », la medaille fj_toutes, et
   l'entraineur des mats qui marche comme avant. */
const SITE = require("path").join(__dirname, "..", "site");
const fs = require("fs"), jd = require("jsdom");
const html = require("./outils/page_langue.js").lire(SITE + "/fr/index.html");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const dom = new jd.JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/fr/",
  virtualConsole: new jd.VirtualConsole(),
  beforeParse(w) { w.fetch = u => { const p = SITE + String(u).replace(/^https?:\/\/[^/]+/, "").split("?")[0];
    return fs.existsSync(p) ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, "utf8"))), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })
      : Promise.resolve({ ok: false, status: 404 }); }; } });
const w = dom.window, d = w.document, $ = id => d.getElementById(id);
const cases = () => [...$("board").children];
const caseDe = n => { const f = n.charCodeAt(0) - 97, r = +n[1]; return cases()[(8 - r) * 8 + f]; };
const net = s => String(s || "").replace(/\s+/g, " ").trim();
const cache = el => !el || el.classList.contains("hide");
const boutons = () => [...$("fjFin").querySelectorAll("button")].map(b => net(b.textContent)).join(" | ");
const statut = () => net($("egStatus").textContent);
/* Pose une position de fin dans la finale ouverte, puis demande le verdict. */
const poser = fen => w.eval(`game=new Game(${JSON.stringify(fen)});eg.g=game;legalCache=game.moves();render();fjVerdict()`);

setTimeout(async () => {
  $("tab-puzzles").click(); await wait(500);
  $("cardSolveEndgames").click(); await wait(900);

  console.log("\n--- La liste, sous les cinq mats ---");
  T("l'ecran Finales est affiche, une finale de mat en place", !cache($("solveEndgamesScreen")) && w.eval("eg&&eg.scen&&!eg.scen.fj"));
  T("les cinq mats sont toujours la", $("egChips").children.length === 5);
  T("le bloc des finales a jouer est visible", !cache($("fjBloc")));
  const tuiles = () => [...$("fjListe").querySelectorAll("button[data-fj]")];
  T("dix tuiles", tuiles().length === 10, tuiles().length);
  T("le titre en francais", net($("fjListe").querySelector(".eyebrow").textContent) === "Finales à jouer jusqu'au bout", net($("fjListe").querySelector(".eyebrow").textContent));
  T("premiere tuile : 1. Roi et pion, ton but : gagner", /^1\. Roi et pion\s*Ton but : gagner$/.test(net(tuiles()[0].textContent)), net(tuiles()[0].textContent));
  T("deuxieme tuile : tenir la nulle", /Ton but : tenir la nulle$/.test(net(tuiles()[1].textContent)), net(tuiles()[1].textContent));
  T("aucune n'est encore reussie", !$("fjListe").querySelector(".motif-fait"));
  T("les boutons d'une finale sont caches", cache($("fjFin")));

  console.log("\n--- Une finale ouverte : 2. Roi et pion, tenir la nulle ---");
  tuiles()[1].click(); await wait(300);
  T("la finale est celle de la tuile", w.eval("eg.scen.fj.id") === "kp-tenir");
  T("le titre : 2. Roi et pion", net($("egName").textContent) === "2. Roi et pion", net($("egName").textContent));
  T("le texte de la finale", /^L'ordinateur a un pion de plus/.test(net($("egBrief").textContent)), net($("egBrief").textContent).slice(0, 40));
  T("le statut dit le but", statut() === "Ton but : tenir la nulle. À toi de jouer.", statut());
  T("la position est posee (3 pieces)", $("board").querySelectorAll(".piece").length === 3);
  T("la liste et les mats laissent la place", cache($("fjBloc")) && cache($("egChips").closest(".bloc")));
  T("Recommencer et Toutes les finales", !cache($("fjFin")) && boutons() === "Recommencer | Toutes les finales", boutons());

  console.log("\n--- Un vrai coup, puis la reponse de l'ordinateur ---");
  caseDe("d1").click(); await wait(150);
  caseDe("d2").click(); await wait(100);
  T("le coup du joueur est joue", w.eval("eg.moves") === 1 && caseDe("d2").querySelector(".piece"));
  for (let i = 0; i < 80 && w.eval("busy"); i++) await wait(100);
  await wait(200);
  T("l'ordinateur a repondu, aux Blancs de jouer", w.eval("game.turn") === 0 && !w.eval("busy"));
  T("le statut revient au but", statut() === "Ton but : tenir la nulle. À toi de jouer.", statut());
  T("la finale n'est pas finie", !w.eval("eg.done"));

  console.log("\n--- Tenir : le pion tombe, nulle ---");
  T("la fin est reconnue", poser("8/8/8/8/8/2k5/8/3K4 b - - 0 1") === true);
  T("reussie", w.eval("eg.done&&eg.fjEtat") === "ok");
  T("le statut : nulle, plus assez de pieces, finale reussie", statut() === "Nulle : plus assez de pièces pour mater. Finale réussie.", statut());
  T("le statut est en vert", $("egStatus").classList.contains("win"));
  T("la progression la garde", w.eval("!!(prog.fjReussies&&prog.fjReussies['kp-tenir'])"));
  T("Finale suivante, puis Recommencer", boutons() === "Finale suivante | Recommencer", boutons());
  T("plus aucun coup accepte", (() => { caseDe("d1").click(); return w.eval("eg.moves") === 1; })());
  $("btnFjSuivante").click(); await wait(300);
  T("Finale suivante : la premiere pas encore reussie apres celle-ci (3. Fou et pion de la tour)", w.eval("eg.scen.fj.id") === "fou-gagner", w.eval("eg.scen.fj.id"));

  console.log("\n--- Gagner : un pat est une nulle, donc rate ---");
  poser("k7/P7/1K6/8/8/8/8/8 b - - 0 1");
  T("ratee", w.eval("eg.fjEtat") === "rate");
  T("le statut : pat, il fallait gagner", statut() === "Pat : c'est nulle. Il fallait gagner. Recommence.", statut());
  T("le statut est en rouge", $("egStatus").classList.contains("lose"));
  T("Recommencer, puis Toutes les finales", boutons() === "Recommencer | Toutes les finales", boutons());
  T("rien n'est garde", w.eval("!(prog.fjReussies||{})['fou-gagner']"));
  $("btnFjRecommencer").click(); await wait(300);
  T("Recommencer : la meme position, de zero", w.eval("eg.scen.fj.id") === "fou-gagner" && w.eval("game.fen()") === "k7/8/2K5/P7/8/8/8/5B2 w - - 0 1" && !w.eval("eg.done") && w.eval("eg.moves") === 0, w.eval("game.fen()"));

  console.log("\n--- Gagner : le mat ---");
  w.eval("fjOuvrir(0)");
  poser("k7/1Q6/1K6/8/8/8/8/8 b - - 0 1");
  T("mat : reussie", w.eval("eg.fjEtat") === "ok" && statut() === "Mat. Finale réussie.", statut());

  console.log("\n--- Gagner : plus de quoi mater ---");
  w.eval("fjOuvrir(4)");
  poser("8/8/8/8/5k2/8/4p3/6K1 w - - 0 1");
  T("la tour perdue : tu ne peux plus gagner", w.eval("eg.fjEtat") === "rate" && statut() === "Tu ne peux plus gagner. Recommence.", statut());

  console.log("\n--- Tenir : l'ordinateur sans pion ne peut plus gagner ---");
  w.eval("fjOuvrir(9)");
  T("une prise a sa portee : la partie continue", poser("8/8/8/8/3k4/8/7r/R3K3 b - - 0 1") === false && !w.eval("eg.done"));
  w.eval("fjOuvrir(9)");
  T("rien a prendre : reussie", poser("8/8/8/3k4/8/R7/7r/4K3 b - - 0 1") === true && w.eval("eg.fjEtat") === "ok", statut());
  T("le statut : l'ordinateur ne peut plus gagner", statut() === "L'ordinateur ne peut plus gagner. Finale réussie.", statut());
  w.eval("fjOuvrir(7)");
  T("tour contre dame, le joueur avec son pion : rien ne finit", poser("2K5/2P5/8/8/8/8/5qk1/8 w - - 0 1") === false);
  w.eval("fjOuvrir(7)");
  poser("K7/1q6/1k6/8/8/8/8/8 w - - 0 1");
  T("tenir : un mat recu, rate", w.eval("eg.fjEtat") === "rate" && statut() === "Tu es mat. Recommence.", statut());

  console.log("\n--- Toutes les finales : la liste revient, avec les coches ---");
  $("btnFjToutes").click(); await wait(200);
  T("la liste et les mats sont la", !cache($("fjBloc")) && !cache($("egChips").closest(".bloc")));
  T("les boutons de la finale partent", cache($("fjFin")));
  const faites = tuiles().filter(b => b.querySelector(".motif-fait")).map(b => b.getAttribute("data-fj"));
  T("Reussie sur les tuiles 1, 2, 10 (et sur elles seules)", faites.join() === "0,1,9", faites.join());
  T("la coche dit « Réussie »", net(tuiles()[1].querySelector(".motif-fait").textContent) === "Réussie");

  console.log("\n--- La medaille, quand les dix sont reussies ---");
  T("le badge existe au catalogue", w.eval("BADGES.some(b=>b.id==='fj_toutes'||b[0]==='fj_toutes')"));
  w.eval("prog.fjReussies={};fjD.positions.slice(0,9).forEach(p=>prog.fjReussies[p.id]=1)");
  T("neuf sur dix : pas encore", w.eval("bxAcquis('fj_toutes')") === false);
  w.eval("prog.fjReussies[fjD.positions[9].id]=1");
  T("dix sur dix : acquise", w.eval("bxAcquis('fj_toutes')") === true);

  console.log("\n--- L'entraineur des mats, comme avant ---");
  $("egChips").children[0].click(); await wait(300);
  T("une finale de mat est en place", w.eval("eg.scen.id") === "kq" && !w.eval("eg.scen.fj"));
  T("son nom et son budget", net($("egName").textContent) === "Dame contre Roi" && Number($("egBudget").textContent) > 0, net($("egName").textContent));
  T("la liste reste dessous, les boutons d'une finale d'ici sont caches", !cache($("fjBloc")) && cache($("fjFin")));
  T("Nouvelle position est la", !cache($("btnEgNew").closest(".bloc")));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
}, 1500);
