/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_combinaisons.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Section Combinaisons d'Apprendre (chapitres 36 a 38, 2026-12-05, reponses
   d'Alexandre au QCM), jouee dans la page :
   - un seul bon coup partout (QCM 2) : chaque autre coup legal est refuse,
     en rouge, avec sa raison quand elle est ecrite ;
   - chaque suite se joue jusqu'au bout, l'ordinateur dit ses coups ;
   - au milieu d'une suite, un mauvais coup est refuse sans rien jouer ;
   - les autres coups releves par Stockfish (suiteAussi, QCM 3, chemin_aussi.js)
     reussissent l'exercice tout de suite, avec sa phrase de fin ;
   - les promotions passent par le choix de la piece (cavalier, dame) ;
   - les boss : niveau, position, victoire et defaite. */
const { ouvrir } = require("./outils/page_langue.js");
const { Game } = require("../engine.js");
const CH = require("../chemin/plan.json").chapitres, IDS = ["attirer", "tourner", "bout"];
const DATA = id => require("../chemin/" + id + ".json");
/* Phrase de fin attendue pour un autre coup accepte (2026-12-09, leconFinAutre
   dans ui3.js) : si ce coup fait mat et que la phrase de la lecon nomme une
   case ou le joueur devait encore aller (ou qu'une promotion est en jeu),
   « Echec et mat. Bravo. » ; sinon la phrase de la lecon. */
function finAttendue(ex, k, v) {
  const y = new Game(ex.fen);
  for (const u of [ex.sol[0]].concat(ex.suite.slice(0, k), [v])) y.makeMove(y.moves().find(m => y.uci(m) === u));
  if (!y.isCheckmate()) return ex.apres.fr;
  const reste = ex.suite.filter((u, i) => i >= k && i % 2 === 1);
  const change = reste.some(u => ex.apres.fr.includes(u.slice(2, 4))) || v.length > 4 || reste.some(u => u.length > 4);
  return change ? "Échec et mat. Bravo." : ex.apres.fr;
}
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s).replace(/[  ]/g, " ");
const fini = n => {
  const c = {};
  for (let i = 1; i < n; i++) { const k = DATA(CH[i]).etapes.length; c[CH[i]] = { e: k, x: 0, f: Array.from({ length: k + 1 }, (_, j) => j) }; }
  return { "chang64:debut": { e: 6, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
};
const avec = o => ({ fetch: true, avant(w) { for (const k in o) w.localStorage.setItem(k, JSON.stringify(o[k])); } });

(async () => {
  let w, $, ev;
  const ouvrirA = async (id, o) => {
    if (w) w.close();
    w = await ouvrir("fr", avec(o || fini(CH.indexOf(id))));
    $ = x => w.document.getElementById(x); ev = s => w.eval(s);
    ev("window.__sons=0;SON.erreur=function(){window.__sons++;};window.__dits=[];announce=function(x){if(/^Adversaire/.test(x))window.__dits.push(x);};");
  };
  const entrer = async id => {
    ev("cheminOuvrirChapitre(" + CH.indexOf(id) + ",'apprendre')");
    for (let i = 0; i < 60 && ev("leconCh") !== id; i++) await pause(50);
    await pause(900);
  };
  /* Un coup du joueur, comme un doigt : passe par debutEssai (et donc par le point « lecon:essai »). */
  const jouer = async u => { w.__u = u; ev("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===window.__u);if(m)debutEssai(m,ex);})()"); await pause(20); };
  const poser = async (e, x) => { ev("window.__dits=[];lecon.e=" + e + ";lecon.x=" + x + ";debutCharger()"); await pause(30); };
  /* Joue la solution et la suite jusqu'a l'indice k exclu de la suite (k coups de la suite joues). */
  const jusqua = async (ex, k) => { await jouer(ex.sol[0]); for (let i = 1; i < k; i += 2) { await pause(820); await jouer(ex.suite[i]); await pause(40); } if (k % 2) await pause(820); };
  let nRefus = 0, nRaisons = 0, nAussi = 0, nSuites = 0, nPromos = 0;

  for (const id of IDS) {
    const c = DATA(id), num = CH.indexOf(id) + 1;
    console.log("--- Chapitre " + num + " (" + id + ") ---");
    await ouvrirA(id); await entrer(id);
    for (let e = 0; e < c.etapes.length; e++) for (let x = 0; x < c.etapes[e].exos.length; x++) {
      const ex = c.etapes[e].exos[x], nom = id + " " + (e + 1) + "." + (x + 1);
      await poser(e, x);
      const g = new Game(ex.fen);
      T(nom + " : la position, aux Blancs de jouer, rien d'annonce", ev("game.fen()") === g.fen() && ev("game.turn") === 0 && ev("flipped") === false && !ex.avant && net($("debutStatus").textContent) === net(ex.consigne.fr), ev("game.fen()"));
      const tous = g.moves().map(m => g.uci(m)), prises = g.moves().filter(m => m.captured).map(m => g.uci(m));
      T(nom + " : la solution est seule, et ce n'est pas une prise", ex.sol.length === 1 && !prises.includes(ex.sol[0]) && !ex.aussi);
      if (/[qrbn]$/.test(ex.sol[0])) nPromos++;
      const rates = [];
      for (const u of tous.filter(u => u !== ex.sol[0])) {
        const s0 = ev("window.__sons");
        await jouer(u);
        const txt = net($("debutStatus").textContent), rouge = $("debutStatus").classList.contains("lose"), raison = ex.faux && ex.faux[u];
        /* Hors raison : une des phrases « Pas tout à fait » tirees au hasard, puis la consigne. */
        const bonTexte = raison ? txt === net(raison.fr) : txt.endsWith(" " + net(ex.consigne.fr)) && txt !== net(ex.consigne.fr);
        nRefus++; if (raison) nRaisons++;
        if (ev("lecon.ok") || ev("game.history.length") !== 0 || ev("game.fen()") !== g.fen() || !rouge || ev("window.__sons") - s0 !== 1 || !bonTexte) rates.push(u + " : " + txt);
      }
      T(nom + " : les " + (tous.length - 1) + " autres coups se refusent, en rouge, avec leur phrase", !rates.length, rates[0]);
      for (const u of Object.keys(ex.faux || {})) T(nom + " : la raison de " + u + " vise un coup legal", tous.includes(u));
      /* La ligne entiere. */
      await poser(e, x); await jusqua(ex, ex.suite ? ex.suite.length : 0);
      T(nom + " : la solution" + (ex.suite ? " et la suite" : "") + " reussissent, avec l'explication", ev("lecon.ok") === true && net($("debutStatus").textContent) === net(ex.apres.fr) && $("debutStatus").classList.contains("win"), $("debutStatus").textContent);
      if (ex.suite) {
        nSuites++;
        const attendus = Math.ceil(ex.suite.length / 2);
        T(nom + " : chaque coup des Noirs a ete dit (" + attendus + ")", ev("window.__dits.length") === attendus, ev("JSON.stringify(window.__dits)"));
        if (ex.suiteMat) T(nom + " : la partie finit par un mat", ev("game.isCheckmate()") === true);
        /* Le site ne recoit pas suiteMat : au dernier coup, tout autre mat doit etre dans suiteAussi. */
        { const y = new Game(ex.fen); for (const u of [ex.sol[0]].concat(ex.suite.slice(0, -1))) y.makeMove(y.moves().find(m => y.uci(m) === u));
          const k = ex.suite.length - 1, mats = y.moves().filter(m => { y.makeMove(m); const r = y.isCheckmate(); y.undoMove(); return r; }).map(m => y.uci(m)).filter(u => u !== ex.suite[k] && !((ex.suiteAussi || {})[k] || []).includes(u));
          if (k % 2) T(nom + " : au dernier coup, aucun autre mat n'est refuse", !mats.length, mats.join(" ")); }
        /* Un mauvais coup au premier coup du joueur dans la suite. */
        await poser(e, x); await jusqua(ex, 1);
        const h = new Game(ex.fen); for (const u of [ex.sol[0], ex.suite[0]]) h.makeMove(h.moves().find(m => h.uci(m) === u));
        const aussi1 = (ex.suiteAussi || {})[1] || [];
        const faux = h.moves().map(m => h.uci(m)).find(u => u !== ex.suite[1] && !aussi1.includes(u) && (ex.suite.length > 2 || !(() => { const y = new Game(h.fen()); y.makeMove(y.moves().find(m => y.uci(m) === u)); return y.isCheckmate(); })()));
        if (faux) {
          const s0 = ev("window.__sons"), n0 = ev("game.history.length");
          await jouer(faux);
          T(nom + " : dans la suite, " + faux + " est refuse sans rien jouer", ev("lecon.ok") === false && ev("game.history.length") === n0 && ev("window.__sons") - s0 === 1 && net($("debutStatus").textContent).endsWith(" " + net(ev("t('Your move. Find the next move of the idea.')"))), $("debutStatus").textContent);
        }
      }
      /* Les autres coups releves (suiteAussi) : l'exercice est reussi tout de suite. */
      for (const k in ex.suiteAussi || {}) for (const v of ex.suiteAussi[k]) {
        nAussi++;
        await poser(e, x); await jusqua(ex, +k);
        await jouer(v); await pause(60);
        T(nom + " : au coup " + (+k + 1) + " de la suite, " + v + " est accepte aussi, et l'exercice est reussi", ev("lecon.ok") === true && ev("game.history.length") === +k + 2 && ev("game.uci(game.history[game.history.length-1].m)") === v && net($("debutStatus").textContent) === net(finAttendue(ex, +k, v)), ev("game.history.length") + " / " + $("debutStatus").textContent);
        await pause(900);
        T(nom + " : apres " + v + ", l'ordinateur ne joue plus rien", ev("game.history.length") === +k + 2 && ev("lecon.suite") === -1);
      }
    }
    poser(c.etapes.length, 0); await pause(100);
    T("chapitre " + num + " : l'ecran du boss dit son niveau", net($("debutIntro").textContent) === net(c.boss.intro.fr), $("debutIntro").textContent);
  }
  T("des refus avec leur raison (les 12 ecrites) et sans", nRaisons === 12 && nRefus - nRaisons > 500, nRaisons + " / " + nRefus);
  T("onze exercices ont d'autres coups acceptes (23 coups, dont 4 autres mats au dernier coup), vingt-sept ont une suite", nAussi === 23 && nSuites === 27, nAussi + " / " + nSuites);

  console.log("--- Les boss ---");
  const lancer = async id => { ev("cheminActiver('" + id + "')"); const B = DATA(id).boss; ev("cheminLancerPartie(" + JSON.stringify(id) + "," + JSON.stringify(B.fen) + "," + B.niveau + ")"); await pause(300); };
  const finir = async issue => {
    ev("(function(){game=new Game(gameStartFen);gameUci=[];for(let k=0;k<4;k++){const m=game.moves()[0];gameUci.push(game.uci(m));game.makeMove(m);}resigned=null;resultInfo={kind:'" + issue + "',title:'Titre de la partie',sub:'Sous-titre'};gameSaved=false;resultDismissed=false;renderResult(true);})()");
    await pause(200);
  };
  for (const id of IDS) {
    const i = CH.indexOf(id), NIV = { attirer: 4, tourner: 4, bout: 3 }[id], p = fini(i);
    p["chang64:chemin"].c[id] = { e: 5, x: 0, f: DATA(id).etapes.map((_, k) => k) };
    const frais = async () => { await ouvrirA(id, JSON.parse(JSON.stringify(p))); await pause(100); };
    await frais(); await lancer(id);
    T(id + " : les Blancs, niveau " + NIV + ", sans pendule, la bonne position", ev("myColor") === 0 && ev("botLevel") === NIV && ev("clock.enabled") === false && ev("gameStartFen") === DATA(id).boss.fen);
    await finir("draw");
    T(id + " : une nulle ne bat pas le boss", ev("cheminEtat(" + i + ").boss") === false && net($("resultTitle").textContent) === "Titre de la partie");
    await frais(); await lancer(id); await finir("win");
    T(id + " : une victoire bat le boss", ev("cheminEtat(" + i + ").boss") === true && net($("resultTitle").textContent) === "Boss battu");
    await frais(); await lancer(id); await finir("lose");
    T(id + " : une defaite est comptee", ev("cheminEtat(" + i + ").defaites") === 1 && ev("cheminEtat(" + i + ").boss") === false);
  }
  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
