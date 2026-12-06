/* Verification automatique de chang64.
   Lancement : node tests/check_coach_pourquoi.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Le coach qui dit pourquoi (2026-11-28, pourquoi.js ; demande d'Alexandre,
   correctifs du 27/11, point 6, elargi aux exercices). Ses choix par QCM :
   dans la relecture, la suite qui coute et la suite qui rapportait, la
   promotion permise, le mat en trois ; dans les exercices, le clouage d'un
   coup silencieux, avec le compte des attaques.
   La regle ne change pas : une phrase n'est dite que si son fait est vrai
   sur l'echiquier. Chaque cas a donc ici sa position temoin, ou il doit etre
   reconnu, et des positions voisines ou il ne doit PAS l'etre.
   Le code vit dans le lot « coach » (site/prog/lot-coach.<empreinte>.js,
   avec coach.js), charge a la demande depuis le 2026-11-29 (lots.js) : on
   ouvre la page sans lui (premiere visite) et on l'evalue a la main. */
const fs = require("fs"), path = require("path");
const { Game } = require(path.join(__dirname, "..", "engine.js"));
const COACH = require(path.join(__dirname, "..", "pourquoi.js"));
const { ouvrir, executer, SITE } = require("./outils/page_langue.js");
const { CODES } = require("../langues/registre.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + (typeof d === "string" ? d : JSON.stringify(d)) : "")); } };
const E = d => COACH.expliquer(Game, d);
const cas = e => (e ? e.cas : null);
const propre = s => String(s).replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const pause = ms => new Promise(r => setTimeout(r, ms));

console.log("--- La suite qui coute (suite_permise) ---");
{
  /* La capture d'Alexandre : 11. Cg5 ?? permet Fd6, qui cloue la dame. */
  const fen = "r2qkb1r/ppp2ppp/2p1b3/4Q3/8/3P1N1P/PPP2PPK/RNB2R2 w kq - 0 11";
  const d = { fen, coup: "f3g5", meilleur: "e5d4", reponse: "f8d6", pv: ["e5d4", "d8d4", "f3d4"], pvr: ["f8d6", "e5d6", "d8d6", "h2g1", "d6d5"], mateAvant: null, mateApres: null };
  const e = E(d);
  T("Cg5 : la suite Fd6 Dxd6 Dxd6 est reconnue", cas(e) === "suite_permise" && e.de === "apres" && e.ligne.join(" ") === "f8d6 e5d6 d8d6" && e.coup === "f8d6" && e.mieux === "e5d4", e);
  T("le compte est celui de l'echiquier : la dame gagnee, un fou perdu", e && JSON.stringify(e.gagne) === '{"q":1}' && JSON.stringify(e.perdu) === '{"b":1}', e);
  T("la suite du meilleur coup coutait autant : pas de phrase", E(Object.assign({}, d, { meilleur: "e5e6", pv: ["e5e6", "f7e6"] })) === null);
  T("un mat annonce apres le coup : le materiel n'est pas la raison", E(Object.assign({}, d, { mateApres: 4 })) === null);
  /* Trois demi-coups au plus (choix d'Alexandre, 28/11) : une suite ou le
     gain n'est acquis qu'au quatrieme demi-coup n'est pas dite. */
  T("le gain n'arrive qu'au quatrieme demi-coup : pas de phrase", E(Object.assign({}, d, { pvr: ["h7h6", "g5e4", "f8d6", "e5d6", "d8d6"] , reponse: "h7h6" })) === null);
  T("la suite dite ne depasse jamais trois demi-coups", e && e.ligne.length <= 3);
  T("sans la suite du moteur : pas de phrase", E(Object.assign({}, d, { pvr: null })) === null && E(Object.assign({}, d, { pv: null })) === null);
  T("une suite qui ne commence pas par la reponse : pas de phrase", E(Object.assign({}, d, { reponse: "f8e7" })) === null);
  /* L'echange dame contre dame ne gagne rien. */
  const ech = "3qk3/8/8/8/8/8/8/3QK3 w - - 0 1";
  T("un echange a egalite n'est pas un gain", E({ fen: ech, coup: "e1e2", meilleur: "e1f1", reponse: "d8d1", pv: ["e1f1", "d8d1"], pvr: ["d8d1", "e2d1"], mateAvant: null, mateApres: null }) === null);
}
{
  /* Le gain doit tenir : la piece reprise plus loin dans la suite, ou
     reprenable tout de suite, ne donne pas de phrase. */
  const g = new Game("4k3/8/3p4/2n5/8/4B3/8/4K3 w - - 0 1");
  T("prise aussitot reprenable : pas un gain", COACH.suite(g, ["e3c5"], 6) === null);
  T("piece reprise deux coups plus loin : pas un gain", COACH.suite(g, ["e3c5", "e8d7", "e1d2", "d6c5"], 6) === null);
  T("l'echiquier est rendu tel quel", g.fen() === "4k3/8/3p4/2n5/8/4B3/8/4K3 w - - 0 1");
  const libre = new Game("4k3/8/8/2n5/8/4B3/8/4K3 w - - 0 1");
  const s = COACH.suite(libre, ["e3c5", "e8d7"], 6);
  T("piece que rien ne peut reprendre : gain d'un cavalier", s && s.net === 3 && s.coups.join() === "e3c5" && s.gagne.n === 1, s);
  /* Controle du 28/11 : Fxf6 c6, et la dame reprend en f6 au coup suivant.
     C'est au camp qui a pris de jouer, mais sa piece est menacee. */
  const menace = new Game("r1b1r1k1/pppp1ppp/4qn2/3NN1B1/4P3/3B4/PPP2PPP/R2Q1RK1 w - - 1 13");
  T("la piece qui vient de prendre est menacee de reprise : pas un gain", COACH.suite(menace, ["g5f6", "c7c6"], 3) === null && menace.fen() === "r1b1r1k1/pppp1ppp/4qn2/3NN1B1/4P3/3B4/PPP2PPP/R2Q1RK1 w - - 1 13");
  const dame = COACH.suite(new Game("3qk3/8/8/8/8/8/8/3RK3 w - - 0 1"), ["d1d8", "e8d8"], 3);
  T("dame prise, tour reprise, plus rien de menace : la dame contre une tour", dame && dame.coups.length === 2 && dame.gagne.q === 1 && dame.perdu.r === 1 && dame.net === 4, dame);
  T("une promotion dans la suite arrete tout", COACH.suite(new Game("4k3/P7/8/2n5/8/4B3/8/4K3 w - - 0 1"), ["a7a8q", "e8d7", "e3c5"], 6) === null);
  /* Un cas nomme passe avant la suite. */
  const e = E({ fen: "4k3/8/8/2n5/8/4B3/8/4K3 w - - 0 1", coup: "e1d1", meilleur: "e3c5", reponse: "c5e4", pv: ["e3c5", "e8d7"], pvr: ["c5e4", "d1e2"], mateAvant: null, mateApres: null });
  T("une piece gratuite non prise reste « prise_manquee »", cas(e) === "prise_manquee", e);
}

console.log("--- La suite qui rapportait (suite_manquee) ---");
{
  /* Fxh7+ Rxh7 Txd8 : le fou s'ecarte avec echec, la tour prend la dame. */
  const fen = "3q2k1/5ppp/8/8/8/3B4/8/3R2K1 w - - 0 1";
  const d = { fen, coup: "g1f1", meilleur: "d3h7", reponse: "d8e8", pv: ["d3h7", "g8h7", "d1d8"], pvr: ["d8e8", "f1g1"], mateAvant: null, mateApres: null };
  const e = E(d);
  T("Fxh7+ Rxh7 Txd8 : reconnue", cas(e) === "suite_manquee" && e.de === "avant" && e.ligne.join(" ") === "d3h7 g8h7 d1d8" && e.coup === "d3h7", e);
  T("le compte : un pion et la dame gagnes, un fou perdu", e && e.gagne.p === 1 && e.gagne.q === 1 && e.perdu.b === 1, e);
  T("le coup joue gagnait presque autant : pas de phrase", E(Object.assign({}, d, { coup: "d3h7", meilleur: "d3h7" })) === null && E(Object.assign({}, d, { reponse: "d8d3", pvr: ["d8d3", "d1d3"] })) === null);
  T("un mat annonce avant le coup : pas de phrase de materiel", E(Object.assign({}, d, { mateAvant: 5 })) === null);
}

console.log("--- Promotion permise ---");
{
  const fen = "4k3/8/8/8/8/8/1p6/R5K1 w - - 0 1";
  const e = E({ fen, coup: "a1a7", meilleur: "a1b1", reponse: "b2b1q", mateAvant: null, mateApres: null });
  T("la tour quitte la rangee : b1=D, que rien n'attaque", cas(e) === "promo_permise" && e.coup === "b2b1q" && e.mieux === "a1b1" && e.de === "apres", e);
  T("la nouvelle dame peut etre prise : pas de phrase", cas(E({ fen, coup: "a1c1", meilleur: "a1b1", reponse: "b2b1q", mateAvant: null, mateApres: null })) !== "promo_permise");
  const seul = "4k3/8/8/8/8/8/1p6/6K1 w - - 0 1";
  T("la promotion etait inevitable : ce coup n'y est pour rien", cas(E({ fen: seul, coup: "g1h1", meilleur: "g1f2", reponse: "b2b1q", mateAvant: null, mateApres: null })) !== "promo_permise");
  T("une promotion en cavalier n'est pas ce cas", cas(E({ fen, coup: "a1a7", meilleur: "a1b1", reponse: "b2b1n", mateAvant: null, mateApres: null })) !== "promo_permise");
}

console.log("--- Mat en trois ---");
{
  /* Position du controle du 22/11 : apres ...Rh8, Te8+ mate en trois. */
  const avant = "6k1/4R1p1/p5rp/8/2Q5/q6P/2P2PPK/8 b - - 3 42";
  const e = E({ fen: avant, coup: "g8h8", meilleur: "g8h7", reponse: "e7e8", mateAvant: null, mateApres: 3 });
  T("mat en trois permis : reconnu, avec le premier coup", cas(e) === "mat3_permis" && e.coup === "e7e8" && e.mieux === "g8h7" && e.de === "apres", e);
  T("le moteur n'annonce pas de mat en 3 : rien n'est cherche", cas(E({ fen: avant, coup: "g8h8", meilleur: "g8h7", reponse: "e7e8", mateAvant: null, mateApres: null })) !== "mat3_permis");
  T("la reponse citee ne mate pas en trois : pas de phrase de mat", cas(E({ fen: avant, coup: "g8h8", meilleur: "g8h7", reponse: "h3h4", mateAvant: null, mateApres: 3 })) !== "mat3_permis");
  T("le joueur etait deja mat d'apres le moteur : ce coup n'y est pour rien", cas(E({ fen: avant, coup: "g8h8", meilleur: "g8h7", reponse: "e7e8", mateAvant: -4, mateApres: 3 })) !== "mat3_permis");
  const apres = "7k/4R1p1/p5rp/8/2Q5/q6P/2P2PPK/8 w - - 4 43";
  const m = E({ fen: apres, coup: "h3h4", meilleur: "e7e8", reponse: "a3d6", mateAvant: 3, mateApres: null });
  T("mat en trois manque : reconnu", cas(m) === "mat3_manque" && m.coup === "e7e8" && m.de === "avant", m);
  T("le coup conseille ne mate pas en trois : pas de phrase", cas(E({ fen: apres, coup: "h3h4", meilleur: "c4c3", reponse: "a3d6", mateAvant: 3, mateApres: null })) !== "mat3_manque");
  const g = new Game(apres);
  T("controle a la main : apres Te8+, chaque defense est matee en deux", COACH.mat3Par(g, g.moveFromUci("e7e8")) === true && COACH.mat3Par(g, g.moveFromUci("h3h4")) === false);
  /* Un mat en deux existe : « en trois » serait inexact. */
  const deux = "6k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1";
  const gd = new Game(deux);
  T("un mat plus court existe : pas de mat en trois", COACH.mat3Par(gd, gd.moveFromUci("e1e7")) === false);
}

console.log("--- Le clouage d'un coup silencieux (exercices) ---");
{
  /* L'exercice du jour #D82T0 de la capture d'Alexandre. */
  const fen = "8/4bk2/1p6/1P1RR1pp/p7/1r4PP/5PK1/8 w - - 2 50";
  const c = COACH.clouage(Game, fen, "d5d7");
  T("Td7 cloue le fou en e7 sur le roi", c && c.piece.p === "b" && c.piece.sq === "e7" && c.par.p === "r" && c.par.sq === "d7", c);
  T("le fou est attaque deux fois, defendu une fois", c && c.n === 2 && c.m === 1, c);
  T("un autre coup de tour ne cloue rien", COACH.clouage(Game, fen, "d5d6") === null && COACH.clouage(Game, fen, "e5e4") === null);
  const deja = "8/3Rbk2/1p6/1P2R1pp/p7/1r4PP/5PK1/8 w - - 2 50";
  T("le clouage existait deja avant le coup : pas de phrase", COACH.clouage(Game, deja, "g2h2") === null);
  T("un pion cloue ne compte pas", COACH.clouage(Game, "8/4pk2/8/3R4/8/8/6K1/8 w - - 0 1", "d5d7") === null);
  /* Clouage a la decouverte : le cavalier s'ecarte, la tour cloue. */
  const dec = COACH.clouage(Game, "4k3/4b3/8/8/4N3/8/8/4RK2 w - - 0 1", "e4c3");
  T("clouage a la decouverte : reconnu, la tour cloue", dec && dec.piece.sq === "e7" && dec.par.sq === "e1", dec);
  /* Une piece vise la case mais ne peut pas legalement prendre (le cavalier
     c4 est lui-meme cloue par la tour c8) : le compte n'est pas donne. */
  const sc = COACH.clouage(Game, "k1r5/8/8/b7/2N5/8/2K5/7R w - - 0 1", "h1a1");
  T("un attaquant lui-meme cloue : le clouage est dit, pas le compte", sc && sc.piece.sq === "a5" && sc.n === null && sc.m === null, sc);
  /* Rien ne defend la piece clouee. */
  const nd = COACH.clouage(Game, "4k3/8/4n3/8/8/8/8/R4K2 w - - 0 1", "a1e1");
  T("piece clouee sans defenseur : une attaque, zero defense", nd && nd.piece.p === "n" && nd.n === 1 && nd.m === 0, nd);
}

console.log("--- Exercices tires des parties : les nouveaux cas donnent « trouve mieux » ---");
{
  const x = COACH.exercice({ coup: "g1f1", meilleur: "d3h7" }, { cas: "suite_manquee", coup: "d3h7" });
  T("suite manquee : exercice d'un coup, a controler par le moteur", x && x.type === "gain" && x.sol[0] === "d3h7" && x.net === false, x);
}

(async () => {
  /* Depuis le 2026-11-29, dans le lot « coach » avec coach.js (lots.js), sous
     /prog/ avec l'empreinte dans le nom ; la page ne le cite pas. */
  const POURQUOI_JS = require("./outils/page_langue.js").fichierProg("lot-coach");
  console.log("--- Socle : dans le lot « coach », charge a la demande ---");
  for (const l of CODES) {
    const h = fs.readFileSync(path.join(SITE, l === "en" ? "" : l, "index.html"), "utf8");
    T(l + " : la page ne cite ni pourquoi.js ni le lot (il vient a la demande)", !/\/prog\/(pourquoi|lot-)/.test(h));
  }
  T("_headers : /prog/ (dont le lot) est servi en JavaScript, cache long", /\/prog\/\*\n  Content-Type: text\/javascript; charset=utf-8\n  Cache-Control: public, max-age=31536000, immutable/.test(fs.readFileSync(path.join(SITE, "_headers"), "utf8")));
  T("le lot contient pourquoi.js apres coach.js, et se declare arrive a la fin",
    POURQUOI_JS.indexOf("const COACH=") >= 0 && POURQUOI_JS.indexOf("const COACH=") < POURQUOI_JS.indexOf(".clouage=") && /lotArrive\("coach"\);\s*$/.test(POURQUOI_JS));
  T("le lot pese moins de 40 Ko", POURQUOI_JS.length < 40000, POURQUOI_JS.length);
  {
    const N = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "nouveautes.json"), "utf8"));
    const e = N.find(x => x.en && x.en[0] === "The coach says why more often");
    T("l'entree de nouveautes existe, dans les 10 langues, titre et texte", !!e && CODES.every(l => Array.isArray(e[l]) && e[l].length === 2 && e[l][0].length > 10 && e[l][1].length > 80), e ? CODES.filter(l => !Array.isArray(e[l])).join() : "absente");
  }

  const w = await ouvrir("fr", { sansLots: true });
  const d = w.document, $ = id => d.getElementById(id);
  const lu = el => { let s = ""; (function va(n) { if (n.nodeType === 3) { s += n.nodeValue; return; } if (n.nodeType !== 1) return; if (n.getAttribute("aria-hidden") === "true") return; if (n.getAttribute("role") === "img") { s += n.getAttribute("aria-label") || ""; return; } n.childNodes.forEach(va); })(el); return propre(s); };
  const poser = (n, fautes) => w.eval("(function(){const F=" + JSON.stringify(fautes) + ",P=[];for(let i=0;i<" + n + ";i++){const f=F[i]||{};" +
    "P.push({cp:0,cpTrue:0,mate:null,loss:f.loss||0,tag:f.tag||null,best:f.best||gameUci[i],mover:i%2,rep:f.rep||null,pv:f.pv||null,pvr:f.pvr||null});}" +
    "finishAnalysis(P,coachPreparerSansMoteur(P));})()");
  const D82 = { id: "p240908", code: "D82T0", fen: "8/4bk2/1p6/1P1RR1pp/p7/1r4PP/5PK1/8 w - - 2 50", type: "gain", n: 1, sol: ["d5d7"], theme: "Quiet move", level: 6, explain: { from: "d5", to: "d7" } };
  const expl = p => propre(w.eval("explainSentence(" + JSON.stringify(p) + ")"));

  console.log("--- Sans le fichier, rien ne change ---");
  T("exercice #D82T0 : la phrase d'avant", expl(D82) === "Rd7 ne prend rien et ne fait pas échec. Pourtant, c'est le meilleur coup de la position.", expl(D82));
  T("le coach n'est pas encore la (premiere visite)", w.eval("typeof COACH") === "undefined" && w.eval("lotPret('coach')") === false);

  executer(w, POURQUOI_JS);
  console.log("--- Exercices : le coup silencieux dit pourquoi ---");
  T("le fichier s'installe dans la page", w.eval("typeof COACH.clouage") === "function" && w.eval("typeof COACH.suite") === "function" && w.eval("lotPret('coach')") === true);
  T("#D82T0 : le clouage, avec le compte", expl(D82) === "Rd7 ne prend rien et ne fait pas échec. Ce coup cloue le fou en e7 sur le roi. Le fou en e7 est attaqué 2 fois et défendu une seule fois.", expl(D82));
  T("un coup silencieux qui ne cloue rien garde sa phrase", expl(Object.assign({}, D82, { sol: ["d5d6"] })) === "Rd6 ne prend rien et ne fait pas échec. Pourtant, c'est le meilleur coup de la position.", expl(Object.assign({}, D82, { sol: ["d5d6"] })));
  {
    const p = { fen: "4k3/4q3/8/8/8/8/8/R4K2 w - - 0 1", type: "gain", n: 1, sol: ["a1e1"], theme: "Quiet move", explain: {} };
    T("attaquee une fois, defendue une fois : le clouage seul, sans compte", expl(p) === "Re1 ne prend rien et ne fait pas échec. Ce coup cloue la dame en e7 sur le roi.", expl(p));
    const q = { fen: "4k3/3rb3/8/8/8/B7/8/R4K2 w - - 0 1", type: "gain", n: 1, sol: ["a1e1"], theme: "Quiet move", explain: {} };
    T("attaque deux fois, defendu deux fois : le clouage seul, sans compte", expl(q) === "Re1 ne prend rien et ne fait pas échec. Ce coup cloue le fou en e7 sur le roi.", expl(q));
    const r = { fen: "6k1/5r2/8/8/8/8/2B5/5RK1 w - - 0 1", type: "gain", n: 1, sol: ["c2b3"], theme: "Quiet move", explain: {} };
    T("accord au feminin dans le compte", expl(r) === "Bb3 ne prend rien et ne fait pas échec. Ce coup cloue la tour en f7 sur le roi. La tour en f7 est attaquée 2 fois et défendue une seule fois.", expl(r));
    const n = { fen: "4k3/8/4n3/8/8/8/8/R4K2 w - - 0 1", type: "gain", n: 1, sol: ["a1e1"], theme: "Quiet move", explain: {} };
    T("piece clouee que rien ne defend : « Rien ne défend … »", expl(n) === "Re1 ne prend rien et ne fait pas échec. Ce coup cloue le cavalier en e6 sur le roi. Rien ne défend le cavalier en e6.", expl(n));
  }
  T("un autre motif n'est pas touche (prise gagnante)", expl({ fen: "4k3/8/8/2n5/8/4B3/8/4K3 w - - 0 1", type: "gain", n: 1, sol: ["e3c5"], theme: "Winning capture", explain: { piece: "n", sq: "c5" } }) === "Rien ne défend le cavalier en c5.");
  T("un coup silencieux qui a deja son explication la garde", (() => { const s = expl(Object.assign({}, D82, { explain: { suite: { san: ["Kf6", "Rxe7"], gagne: { b: 1 }, perdu: {} } } })); return /La meilleure défense est Kf6/.test(s) && !/cloue/.test(s); })());

  console.log("--- Relecture : la suite qui coute, a l'ecran ---");
  w.eval("prefAnnounce='moves';ouvrirPartieGardee({m:'e2e4 e7e5 g1f3 g8f6 f3e5 f6e4 d1e2 e4f6 e5c6 d8e7 c6e7 f8e7',c:'b',t:Date.UTC(2026,10,28,12),k:'o'},'jeu')");
  poser(12, { 7: { tag: "blunder", loss: 600, best: "d8e7", rep: "e5c6", pv: ["d8e7", "e2e4", "d7d6"], pvr: ["e5c6", "f8e7", "c6d8", "b8c6"] } });
  await pause(150);
  const lignes = () => [...d.querySelectorAll("#coachListe .coach-ligne")];
  T("une ligne dans le bloc du coach, sans la classe « sans »", lignes().length === 1 && !lignes()[0].classList.contains("sans"), lignes().length);
  T("elle dit la suite et ce qu'elle coute", lignes().length === 1 && lu(lignes()[0].querySelector("span")) === "Après ce coup, ton adversaire gagne la dame par Cavalierc6+ Foue7 Cavalierxd8.", lignes().length ? lu(lignes()[0].querySelector("span")) : "");
  w.eval("gotoPly(8)");
  await pause(60);
  T("sous l'echiquier : la meme phrase, puis le coup conseille", /ton adversaire gagne la dame par/.test(lu($("plyInfo"))) && /Mieux : Damee7/.test(lu($("plyInfo"))), lu($("plyInfo")));
  T("pour un lecteur d'ecran, les coups en toutes lettres, separes par des virgules", /par Cavalier c6, échec, Fou e7, Cavalier prend d8\./.test(propre(w.eval("coachPli(7,true).phrase"))), propre(w.eval("coachPli(7,true).phrase")));
  T("la faute garde son exercice « trouve mieux » dans la liste des candidats", w.eval("coachCandidats(analysis.plies,analysis.coach).length") === 1);
  T("les champs de la suite sont gardes avec l'exercice (ligne, gagne, perdu)", (() => {
    const src = fs.readFileSync(path.join(__dirname, "..", "coach.js"), "utf8");
    return /"cibles","ligne","gagne","perdu"\]/.test(src);
  })());
  /* Trois sortes de pieces : « du materiel ». */
  T("un gain de trois sortes de pieces se dit « du matériel »", propre(w.eval("coachPhrase({cas:'suite_permise',de:'apres',coup:'e5c6',ligne:['e5c6'],gagne:{p:1,n:1,b:1},perdu:{}},rebuildTo(7).game.fen(),'e4f6',false)")) === "Après ce coup, ton adversaire gagne du matériel par Nc6+.", propre(w.eval("coachPhrase({cas:'suite_permise',de:'apres',coup:'e5c6',ligne:['e5c6'],gagne:{p:1,n:1,b:1},perdu:{}},rebuildTo(7).game.fen(),'e4f6',false)")));
  T("les cas d'avant passent toujours par l'ancienne fonction", propre(w.eval("coachPhrase({cas:'mat1_permis',de:'apres',coup:'e5c6'},rebuildTo(7).game.fen(),'e4f6',false)")) === "Après ce coup, Nc6+ fait mat.");

  console.log("--- Jamais pendant une partie ---");
  T("partie finie : le coach parle", w.eval("coachPli(7,false)!==null"));
  w.eval("var __pec=partieEnCours;partieEnCours=function(){return true;}");
  T("partie en cours : le coach ne dit rien, nouveaux cas compris", w.eval("coachPli(7,false)") === null);
  w.eval("partieEnCours=__pec");

  console.log("--- Les phrases dans les dix langues ---");
  const FEN = "r2qkb1r/ppp2ppp/2p1b3/4Q3/8/3P1N1P/PPP2PPK/RNB2R2 w kq - 0 11";
  const CAS = [
    { cas: "suite_permise", de: "apres", coup: "f8d6", ligne: ["f8d6", "e5d6", "d8d6"], gagne: { q: 1 }, perdu: { b: 1 }, mieux: "e5d4" },
    { cas: "suite_permise", de: "apres", coup: "f8d6", ligne: ["f8d6"], gagne: { r: 1 }, perdu: { n: 1 } },
    { cas: "suite_manquee", de: "avant", coup: "e5e6", ligne: ["e5e6", "f7e6"], gagne: { p: 2 }, perdu: {} },
    { cas: "promo_permise", de: "apres", coup: "f8d6" },
    { cas: "mat3_manque", de: "avant", coup: "e5e6" },
    { cas: "mat3_permis", de: "apres", coup: "f8d6" }
  ];
  const EXOS = [D82, { fen: "6k1/5r2/8/8/8/8/2B5/5RK1 w - - 0 1", type: "gain", n: 1, sol: ["c2b3"], theme: "Quiet move", explain: {} },
    { fen: "4k3/8/4n3/8/8/8/8/R4K2 w - - 0 1", type: "gain", n: 1, sol: ["a1e1"], theme: "Quiet move", explain: {} }];
  const anglais = [];
  for (const lang of ["en"].concat(CODES.filter(c => c !== "en"))) {
    const p = await ouvrir(lang, { attente: 900, sansLots: true });
    executer(p, POURQUOI_JS);
    const phrases = CAS.map(c => propre(p.eval("coachPhrase(" + JSON.stringify(c) + "," + JSON.stringify(FEN) + ",'f3g5',false)")))
      .concat(EXOS.map(x => propre(p.eval("explainSentence(" + JSON.stringify(x) + ")"))))
      .concat([propre(p.eval("t('{piece} is attacked {n} times and defended {m} times.',{piece:groupe('r','e7'),n:3,m:2})")), propre(p.eval("t('{piece} is attacked {n} times and defended {m} times.',{piece:groupe('b','e7'),n:3,m:2})"))]);
    const troue = phrases.filter(s => !s || /[{}]|undefined|\[object/.test(s));
    T(lang + " : " + phrases.length + " phrases composees, aucune accolade", troue.length === 0, troue.join(" // "));
    if (lang === "en") phrases.forEach((s, i) => { anglais[i] = s; });
    else { const restees = phrases.filter((s, i) => s === anglais[i]); T(lang + " : aucune phrase restee en anglais", restees.length === 0, restees.join(" // ")); }
    const fin = p.eval("t('Yet it is the strongest move on the board.')");
    T(lang + " : les trois coups silencieux temoins disent le clouage", phrases.slice(CAS.length, CAS.length + EXOS.length).every(s => s.indexOf(propre(fin)) < 0), phrases.slice(CAS.length, CAS.length + EXOS.length).join(" // "));
    if (lang === "fr") {
      T("fr : la suite qui coute", phrases[0] === "Après ce coup, ton adversaire gagne la dame contre un fou par Bd6 Qxd6 Qxd6+.", phrases[0]);
      T("fr : la qualite", phrases[1] === "Après ce coup, ton adversaire gagne la qualité par Bd6.", phrases[1]);
      T("fr : la suite qui rapportait", phrases[2] === "Il y avait mieux : Qxe6+ fxe6 gagnait deux pions.", phrases[2]);
      T("fr : promotion permise, mat en trois", phrases[3] === "Après ce coup, le pion adverse devient une dame : Bd6." && phrases[4] === "Il y avait un mat forcé en 3 coups, en commençant par Qxe6+." && phrases[5] === "Après ce coup, ton adversaire a un mat forcé en 3 coups, en commençant par Bd6.", phrases.slice(3, 6).join(" // "));
      T("fr : jamais de « : » seul en debut de ligne (espace insecable)", /[  ]:/.test(p.eval("t('There was better: {line} wins {gain}.',{line:'Nf3',gain:'x'})")) && /[  ]:/.test(p.eval("t(\"After this move, the opponent's pawn becomes a queen: {move}.\",{move:'b1=Q'})")));
      T("fr : accords du compte (la tour attaquée, le fou attaqué)", phrases[9] === "La tour en e7 est attaquée 3 fois et défendue 2 fois." && phrases[10] === "Le fou en e7 est attaqué 3 fois et défendu 2 fois.", phrases[9] + " // " + phrases[10]);
    }
    if (lang === "en") T("en : les phrases de reference", phrases[0] === "After this move, the opponent wins the queen for a bishop with Bd6 Qxd6 Qxd6+." && phrases[6] === "Rd7 captures nothing and gives no check. It pins the bishop on e7 to the king. The bishop on e7 is attacked 2 times and defended only once.", phrases[0] + " // " + phrases[6]);
    if (lang === "de") T("de : accusatif apres « fesselt »", /fesselt den Läufer auf e7 an den König/.test(phrases[6]), phrases[6]);
    if (lang === "ru") T("ru : accusatif apres « связывает »", /связывает слона на e7 с королём/.test(phrases[6]), phrases[6]);
    if (lang === "pl") T("pl : accusatif apres « wiąże »", /wiąże gońca na e7 z królem/.test(phrases[6]), phrases[6]);
    p.close();
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("ERREUR " + (e && e.stack || e)); process.exit(1); });
