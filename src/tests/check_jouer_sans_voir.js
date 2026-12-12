/* Verification automatique de chang64.
   Lancement : node tests/check_jouer_sans_voir.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-12-06, decisions d'Alexandre du QCM) : le mode
   « Jouer sans voir l'echiquier » (sansvoir.js).
   - le reglage dans Accessibilite et le lien cache au-dessus de l'echiquier ;
   - le champ « Ton coup » : e4, Cf3, O-O, e8=D, e2e4, la notation anglaise
     aussi ; un coup ambigu ou une promotion sans piece font demander laquelle ;
   - les commandes p, t, d, a et « e4 ? » ;
   - les coups dits en toutes lettres partout (« Cavalier prend e5, échec ») ;
   - le coup de l'ordinateur, de l'adversaire en direct et de la defense dans
     un exercice sont dits ;
   - les alertes de pendule a 1 minute, 30 et 10 secondes, une seule fois. */
const { ouvrir } = require("./outils/page_langue.js");
const { ouvrirDirect, etat } = require("./outils/touches.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const jusqua = async (cond, max) => { const fin = Date.now() + max; while (Date.now() < fin) { if (cond()) return true; await pause(50); } return cond(); };
const propre = s => String(s || "").replace(/[  ]/g, " ").trim();

(async () => {
  const w = await ouvrir("fr");
  const d = w.document, $ = id => d.getElementById(id), cache = id => $(id).classList.contains("hide");
  const lu = () => propre($("srAnnounce").textContent);
  const reponse = () => propre($("svReponse").textContent);
  const taper = txt => { $("svChamp").value = txt; $("svChamp").dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); };

  console.log("Les coups en toutes lettres");
  const mots = s => propre(w.eval("coupEnMots(" + JSON.stringify(s) + ")"));
  T("Nf3 : « Cavalier f3 »", mots("Nf3") === "Cavalier f3", mots("Nf3"));
  T("Nxe5+ : « Cavalier prend e5, échec »", mots("Nxe5+") === "Cavalier prend e5, échec", mots("Nxe5+"));
  T("exd5 : « e prend d5 »", mots("exd5") === "e prend d5", mots("exd5"));
  T("O-O et O-O-O : petit et grand roque", mots("O-O") === "Petit roque" && mots("O-O-O+") === "Grand roque, échec", mots("O-O-O+"));
  T("e8=Q# : « e8, promotion en dame, échec et mat »", mots("e8=Q#") === "e8, promotion en dame, échec et mat", mots("e8=Q#"));
  T("Nbd2 : la colonne de depart est dite", mots("Nbd2") === "Cavalier b d2", mots("Nbd2"));
  T("sanEnMots (bandeau de coups, Apprendre) passe par les memes mots", propre(w.eval("sanEnMots('Qxh7#')")) === "Dame prend h7, échec et mat");

  console.log("Lire ce qui est tape");
  const lire = (fen, txt) => w.eval("(()=>{const g=new Game(" + JSON.stringify(fen) + ");return svTrouverCoups(g," + JSON.stringify(txt) + ").coups.map(m=>g.uci(m)).sort().join(' ')})()");
  const DEPART = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  T("e4", lire(DEPART, "e4") === "e2e4");
  T("Cf3 en francais, Nf3 en anglais, cf3 sans majuscule, g1f3, g1-f3", ["Cf3", "Nf3", "cf3", "g1f3", "g1-f3", "C g1 f3"].every(x => lire(DEPART, x) === "g1f3"), ["Cf3", "Nf3", "cf3", "g1f3"].map(x => lire(DEPART, x)).join("|"));
  T("E4 avec la majuscule du telephone", lire(DEPART, "E4") === "e2e4");
  T("un coup impossible ne donne rien", lire(DEPART, "e5") === "" && lire(DEPART, "Cf4") === "" && lire(DEPART, "zz9") === "");
  const DEUX = "4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1";
  T("Cd2 avec deux cavaliers : deux coups", lire(DEUX, "Cd2") === "b1d2 f3d2", lire(DEUX, "Cd2"));
  T("Cbd2 et Cfd2 : un seul", lire(DEUX, "Cbd2") === "b1d2" && lire(DEUX, "Cfd2") === "f3d2" && lire(DEUX, "Nbd2") === "b1d2");
  const ROQUE = "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1";
  T("O-O, 0-0, oo et e1g1 : le petit roque", ["O-O", "0-0", "oo", "e1g1"].every(x => lire(ROQUE, x) === "e1g1"));
  T("O-O-O : le grand roque", lire(ROQUE, "O-O-O") === "e1c1");
  T("R en francais est le roi : Re2", lire(ROQUE, "Re2") === "e1e2");
  const PROMO = "8/4P3/8/8/8/8/8/k3K3 w - - 0 1";
  T("e8 seul : les quatre promotions", lire(PROMO, "e8").split(" ").length === 4);
  T("e8=D, e8D, e8d, e8=Q, e7e8q : la dame", ["e8=D", "e8D", "e8d", "e8=Q", "e7e8q"].every(x => lire(PROMO, x) === "e7e8q"), ["e8=D", "e8D", "e8d", "e8=Q"].map(x => lire(PROMO, x)).join("|"));
  T("e8=C : le cavalier", lire(PROMO, "e8=C") === "e7e8n" && lire(PROMO, "e8N") === "e7e8n");

  console.log("Le reglage");
  w.eval("setMode('prefs')"); await pause(100);
  T("« Jouer sans voir l'échiquier » est dans Accessibilite", propre($("prefsSansVoirLabel").textContent) === "Jouer sans voir l'échiquier" && $("segSansVoir").querySelectorAll("[role=radio]").length === 2 && $("segSansVoir").querySelector('[data-v="off"]').getAttribute("aria-checked") === "true");
  { /* Les commandes listees a cote de l interrupteur (2026-12-12). */
    const z = $("prefsSansVoirTouches"), dt = z ? [...z.querySelectorAll("dt")].map(e => propre(e.textContent)) : [];
    T("les commandes sont listees dans Accessibilite, dans la langue de la page", dt.length === 6 && dt[1] === "pièces (p)" && dt[2] === "pendule (t)" && dt[4] === "aide (a)" && /^À taper dans le champ/.test(propre(z.querySelector(".note").textContent)), dt.join(" | "));
    T("sans pieces dessinees a la place des lettres", !!z && !z.querySelector(".fig") && dt[0] === "e4, Cf3, O-O", dt[0]);
  }
  T("Accessibilite commence par lui", $("prefsSansVoirLabel").closest(".field").previousElementSibling.id === "prefsA11yIntro");
  w.eval("prefAnnounce='off'");
  $("segSansVoir").querySelector('[data-v="on"]').click(); await pause(50);
  T("l'allumer le garde sur l'appareil et le dit", w.eval("sansVoir") === true && w.localStorage.getItem("chang64:sansvoir") === "1" && /activé/.test(lu()), lu());
  T("les annonces sont dites meme coupees dans les reglages", w.eval("announce('essai','status');document.getElementById('srAnnounce').textContent") === "essai");

  console.log("Partie contre l'ordinateur");
  w.eval("colorMode='w';myColor=W;tcCat='rapid';tcIdx=0;setMode('play',{fresh:true})");
  await pause(200);
  if (!cache("readyBanner")) { $("readyStart").click(); await pause(200); }
  T("le champ est sous l'echiquier, apres la pendule du bas", !cache("svBloc") && $("svBloc").previousElementSibling === $("clockBottom") && propre($("svEtiquette").textContent) === "Ton coup" && $("svChamp").placeholder === "e4, Cf3, O-O");
  T("le lien cache n'est plus la quand le mode est allume", $("svLien").hidden === true);
  T("le statut de Jouer est lu", $("status").getAttribute("role") === "status");
  taper("a");
  T("a : l'aide, avec les mots et leur lettre", /pièces \(p\)/.test(reponse()) && /pendule \(t\)/.test(reponse()) && /dernier \(d\)/.test(reponse()) && /Cf3/.test(reponse()), reponse());
  taper("Rf3");
  T("un coup impossible le dit", /Rf3 : ce coup n'est pas possible ici\. Tape aide pour l'aide\./.test(reponse()), reponse());
  taper("e4");
  T("e4 est joue", w.eval("game.history.length") >= 1 && w.eval("game.uci(game.history[0].m)") === "e2e4");
  T("et dit : « Toi : e4 »", /^Toi : e4/.test(lu()) || w.eval("game.history.length") === 2, lu());
  T("pendant que l'ordinateur reflechit, ce n'est pas a moi", w.eval("game.history.length") === 2 || (taper("d4"), /pas à toi/.test(reponse())), reponse());
  await jusqua(() => w.eval("game.history.length") === 2, 8000);
  T("le coup de l'ordinateur est dit en toutes lettres", /^Adversaire : /.test(lu()) && !/[NBRQK][a-h]?x?[a-h][1-8]/.test(lu()), lu());
  taper("d");
  T("d : le dernier coup, et a qui de jouer", /^Dernier coup, Noirs : .+\. À toi de jouer\.$/.test(reponse()), reponse());
  taper("p");
  T("p : les pieces des deux camps", /^Blancs : Roi e1\. Dame d1\. Tour a1, h1\. Fou c1, f1\. Cavalier b1, g1\. Pion a2, b2, c2, d2, e4, f2, g2, h2\. Noirs : Roi e8\./.test(reponse()), reponse().slice(0, 140));
  taper("e4 ?");
  T("e4 ? : ce qui est sur la case", reponse() === "Pion blanc en e4.", reponse());
  taper("e5?");
  T("une case vide aussi", /case vide|Pion noir en e5/.test(reponse()), reponse());
  taper("t");
  T("t : la pendule en toutes lettres", /^Toi 1[0-9] minutes?( \d+ secondes?)?\. Chang, .+ 10 minutes\.$/.test(reponse()) || /^Toi 9 minutes \d+ secondes?\. Chang, /.test(reponse()), reponse());
  taper("Cf3");
  T("Cf3 est joue", w.eval("game.uci(game.history[2].m)") === "g1f3");
  T("le champ est vide et garde la main", $("svChamp").value === "");
  await jusqua(() => w.eval("game.history.length") === 4, 8000);

  console.log("Les alertes de pendule");
  w.eval("clock.w=62000;clock.last=Date.now();renderClocks()");
  await pause(1200);
  w.eval("clock.w=60200;clock.last=Date.now()");
  T("1 minute : dit une fois", await jusqua(() => /Il te reste 1 minute\./.test(lu()), 3000), lu());
  w.eval("announce('rien','status')");
  await pause(1100);
  T("pas deux fois", lu() === "rien", lu());
  w.eval("clock.w=30300;clock.last=Date.now()");
  T("30 secondes", await jusqua(() => /Il te reste 30 secondes\./.test(lu()), 3000), lu());
  w.eval("clock.w=10300;clock.last=Date.now()");
  T("10 secondes", await jusqua(() => /Il te reste 10 secondes\./.test(lu()), 3000), lu());

  console.log("Un exercice");
  w.eval("setMode('puzzles',{screen:'puzzles'})"); await pause(100);
  w.eval("puzzle={id:'sv1',fen:'1q5k/8/8/8/8/8/8/1R4K1 w - - 0 1',sol:['b1b8','h8g7','b8b7'],type:'win',theme:'Fork',rating:900};loadPuzzle()");
  await pause(200);
  T("le statut de l'exercice est lu", $("exStatus").getAttribute("role") === "status");
  T("le nouvel exercice dit qui joue", /Les Blancs jouent/.test(lu()) || /Blancs/.test(propre($("exStatus").textContent)), lu());
  taper("Txb8");
  T("Txb8 est joue et dit", w.eval("game.history.length") >= 1 && await jusqua(() => /^Toi : Tour prend b8, échec/.test(lu()) || /^Adversaire/.test(lu()), 500), lu());
  T("la reponse de la defense est dite", await jusqua(() => lu() === "Adversaire : Roi g7", 2000), lu());
  taper("Tb7");
  T("le coup final finit l'exercice", w.eval("puzzleDone") === true, propre($("exStatus").textContent));
  taper("Tb6");
  T("apres la fin, le champ le dit", reponse() === "Cette partie est finie.", reponse());

  console.log("Le menu de Resoudre, sans echiquier");
  w.eval("setMode('puzzles')"); await pause(50);
  T("pas de champ sur le menu", cache("svBloc"));
  w.eval("setMode('puzzles',{screen:'puzzles'})"); await pause(50);

  console.log("Eteindre");
  w.eval("setMode('prefs')"); await pause(50);
  $("segSansVoir").querySelector('[data-v="off"]').click(); await pause(50);
  w.eval("setMode('puzzles',{screen:'puzzles'})"); await pause(50);
  T("le champ disparait, le lien cache revient", cache("svBloc") && $("svLien").hidden === false && propre($("svLien").textContent) === "Jouer sans voir l'échiquier");
  T("les statuts ne sont plus forces", !$("exStatus").getAttribute("role") && !$("status").getAttribute("role"));
  $("svLien").click(); await pause(50);
  T("le lien cache allume le mode et donne la main au champ", w.eval("sansVoir") === true && d.activeElement === $("svChamp"));
  w.close();

  console.log("Partie en direct");
  const p = await ouvrirDirect(() => ({ s: 200, j: { id: "abcdefghjkmn" } }));
  const w2 = p.w, d2 = w2.document, $2 = id => d2.getElementById(id);
  w2.localStorage.setItem("chang64:sansvoir", "1");
  w2.eval("svCharger();setMode('friend');cp={pseudo:'Anna',cle:'anna',version:1,dev:'x',n:0,sync:0};directPanneau()");
  $2("btnDirectLien").click(); await pause(50);
  const fil = p.fils[0], recevoir = e => fil.onmessage({ data: JSON.stringify(e) });
  fil.onopen();
  const C4 = ["e2e4", "e7e5", "g1f3", "b8c6"];
  recevoir(etat());
  recevoir(etat({ phase: "jeu", coups: C4, maj: Date.now() - 5000, h: Date.now() }));
  await pause(250);
  const lu2 = () => propre($2("srAnnounce").textContent);
  T("le champ est la en direct", w2.eval("sansVoir") === true && !$2("svBloc").classList.contains("hide"));
  $2("svChamp").value = "Fc4"; $2("svChamp").dispatchEvent(new w2.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  await pause(100);
  const envoi = fil.envois.map(x => JSON.parse(x)).filter(x => x.coup || x.c || x.uci).pop();
  T("Fc4 part au serveur", !!envoi && JSON.stringify(envoi).includes("f1c4"), JSON.stringify(fil.envois.slice(-2)));
  recevoir(etat({ phase: "jeu", coups: C4.concat(["f1c4"]), maj: Date.now(), h: Date.now() }));
  await pause(100);
  recevoir(etat({ phase: "jeu", coups: C4.concat(["f1c4", "g8f6"]), maj: Date.now(), h: Date.now() }));
  await pause(150);
  T("le coup de l'adversaire en direct est dit : « Adversaire : Cavalier f6 »", lu2() === "Adversaire : Cavalier f6", lu2());
  w2.close();

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL exception : " + (e && e.stack || e)); process.exit(1); });
