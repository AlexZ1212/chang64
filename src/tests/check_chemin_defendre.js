/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_defendre.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Section Defendre et sauver d'Apprendre (chapitres 22 a 24, 2026-12-03,
   reponses d'Alexandre au QCM), jouee dans la page :
   - chaque coup legal de chaque exercice : accepte, « il y a mieux » ou faute,
     avec sa phrase et son ton ;
   - les Noirs jouent d'abord : le coup est dit une fois au lecteur d'ecran, il
     n'est pas rejoue apres un mauvais coup ou un indice, la consigne reste la
     seule phrase affichee ;
   - les suites qui finissent par un pat ;
   - les boss : niveau, position ; la nulle bat celui du chapitre 23, et lui seul. */
const { ouvrir } = require("./outils/page_langue.js");
const { Game } = require("../engine.js");
const CH = require("../chemin/plan.json").chapitres, IDS = ["parer", "sauver", "intermediaire"];
const DATA = id => require("../chemin/" + id + ".json");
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
    ev("window.__sons=0;SON.erreur=function(){window.__sons++;};window.__dits=[];announce=function(x){if(/^Adversaire/.test(x))window.__dits.push(x);};window.__statuts=[];var __ds=debutStatut;debutStatut=function(c,x){window.__statuts.push(x);return __ds.apply(this,arguments);};");
  };
  const entrer = async id => {
    ev("cheminOuvrirChapitre(" + CH.indexOf(id) + ",'apprendre')");
    for (let i = 0; i < 60 && ev("leconCh") !== id; i++) await pause(50);
    await pause(900);
  };
  const jouer = async u => { w.__u = u; ev("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===window.__u);if(m)debutEssai(m,ex);})()"); await pause(20); };
  const poser = async (e, x, ex) => { ev("window.__dits=[];window.__statuts=[];lecon.e=" + e + ";lecon.x=" + x + ";debutCharger()"); if (ex && ex.avant) await pause(720); };
  let nDoux = 0, nFautes = 0, nPats = 0, nAvant = 0;

  for (const id of IDS) {
    const c = DATA(id), num = CH.indexOf(id) + 1;
    console.log("--- Chapitre " + num + " ---");
    T("chapitre " + num + " : a sa place", num === 22 + IDS.indexOf(id));
    await ouvrirA(id); await entrer(id);
    for (let e = 0; e < c.etapes.length; e++) for (let x = 0; x < c.etapes[e].exos.length; x++) {
      const ex = c.etapes[e].exos[x], nom = num + "." + (e + 1) + "." + (x + 1), n0 = ex.avant ? 1 : 0;
      await poser(e, x, ex);
      const g = new Game(ex.fen);
      if (ex.avant) {
        nAvant++;
        const m = g.moves().find(y => g.uci(y) === ex.avant), san = g.san(m); g.makeMove(m);
        const dits = JSON.parse(ev("JSON.stringify(window.__dits)"));
        T(nom + " : le coup des Noirs est dit une seule fois, par son nom", dits.length === 1 && net(dits[0]) === net("Adversaire : " + ev("sanEnMots(" + JSON.stringify(san) + ")")), dits.join(" | "));
        T(nom + " : la consigne est la seule phrase posee, une fois", ev("window.__statuts.length") === 1 && net(ev("window.__statuts[0]")) === net(ex.consigne.fr), ev("JSON.stringify(window.__statuts)"));
      }
      T(nom + " : la position apres le coup noir, aux Blancs de jouer", ev("game.fen()") === g.fen() && ev("game.turn") === 0 && ev("flipped") === false, ev("game.fen()"));
      const tous = g.moves().map(m => g.uci(m)), prises = g.moves().filter(m => m.captured).map(m => g.uci(m)), aussi = ex.aussi || [];
      T(nom + " : aucune prise n'est la solution", !ex.sol.concat(aussi).some(u => prises.includes(u)));
      const autres = tous.filter(u => !ex.sol.includes(u) && !aussi.includes(u)), rates = [];
      for (const u of autres) {
        const s0 = ev("window.__sons");
        await jouer(u);
        const txt = net($("debutStatus").textContent), rouge = $("debutStatus").classList.contains("lose"), son = ev("window.__sons") - s0;
        const doux = ex.aussi && !ex.fautes.includes(u), raison = ex.faux && (ex.faux[u] || ex.faux["*"]);
        const bon = doux ? txt === net("Ce coup se joue, mais il y a mieux. " + ex.mieux.fr)
          : raison ? txt === net(raison.fr) : ex.aussi ? txt === net("Ce coup te coûte cher. Essaie encore. " + ex.mieux.fr) : txt === net("Pas tout à fait. Essaie encore. " + ex.consigne.fr);
        if (doux) nDoux++; else nFautes++;
        if (ev("lecon.ok") || ev("game.history.length") !== n0 || ev("game.fen()") !== g.fen() || rouge === !!doux || son !== (doux ? 0 : 1) || !bon) rates.push(u + " : " + txt);
      }
      T(nom + " : les " + autres.length + " autres coups se refusent, chacun avec sa phrase et son ton", !rates.length, rates[0]);
      ev("debutIndice()"); await pause(720);
      T(nom + " : apres les mauvais coups et l'indice, rien n'est rejoue", ev("game.fen()") === g.fen() && ev("window.__dits.length") === n0, ev("JSON.stringify(window.__dits)"));
      T(nom + " : l'indice montre la bonne piece", ev("selected===debutCase('" + ex.sol[0].slice(0, 2) + "')") === true);
      for (const u of ex.sol) {
        await poser(e, x, ex); await jouer(u);
        if (ex.suite) for (let k = 1; k < ex.suite.length; k += 2) { await pause(820); await jouer(ex.suite[k]); await pause(40); }
        if (ex.suite && ex.suite.length % 2) await pause(820);
        T(nom + " : « " + u + " » reussit, avec son explication", ev("lecon.ok") === true && net($("debutStatus").textContent) === net(ex.apres.fr), $("debutStatus").textContent);
        if (ex.suite) {
          const attendus = n0 + Math.ceil(ex.suite.length / 2);
          T(nom + " : chaque coup des Noirs a ete dit (" + attendus + ")", ev("window.__dits.length") === attendus, ev("JSON.stringify(window.__dits)"));
        }
        if (ex.suitePat) { nPats++; T(nom + " : la partie finit par un pat", ev("game.isStalemate()") === true); }
      }
    }
    poser(c.etapes.length, 0); await pause(100);
    T("chapitre " + num + " : l'ecran du boss dit son niveau", net($("debutIntro").textContent) === net(c.boss.intro.fr));
  }
  T("les deux tons ont ete joues", nDoux >= 10 && nFautes > 50, nDoux + " / " + nFautes);
  T("six exercices finissent par un pat, vingt commencent par un coup des Noirs", nPats === 6 && nAvant === 20, nPats + " / " + nAvant);

  console.log("--- Les boss ---");
  const lancer = async id => { ev("cheminActiver('" + id + "')"); const B = DATA(id).boss; ev("cheminLancerPartie(" + JSON.stringify(id) + "," + JSON.stringify(B.fen) + "," + B.niveau + ")"); await pause(300); };
  const finir = async issue => {
    ev("(function(){game=new Game(gameStartFen);gameUci=[];for(let k=0;k<4;k++){const m=game.moves()[0];gameUci.push(game.uci(m));game.makeMove(m);}resigned=null;resultInfo={kind:'" + issue + "',title:'Titre de la partie',sub:'Sous-titre'};gameSaved=false;resultDismissed=false;renderResult(true);})()");
    await pause(200);
  };
  for (const id of IDS) {
    const i = CH.indexOf(id), dernier = i === CH.length - 1, nulle = id === "sauver", p = fini(i), NIV = { parer: 4, sauver: 2, intermediaire: 4 }[id];
    p["chang64:chemin"].c[id] = { e: 5, x: 0, f: DATA(id).etapes.map((_, k) => k) };
    const frais = async () => { await ouvrirA(id, JSON.parse(JSON.stringify(p))); await pause(100); };
    await frais(); await lancer(id);
    T(id + " : les Blancs, niveau " + NIV + ", sans pendule, la bonne position", ev("myColor") === 0 && ev("botLevel") === NIV && ev("clock.enabled") === false && ev("gameStartFen") === DATA(id).boss.fen);
    await finir("draw");
    T(id + " : une nulle " + (nulle ? "bat le boss" : "ne compte pas"), ev("cheminEtat(" + i + ").boss") === nulle && ev("cheminEtat(" + i + ").defaites") === 0);
    T(id + " : la carte " + (nulle ? "dit « Boss battu » et ouvre la suite" : "garde le titre de la partie"), net($("resultTitle").textContent) === (nulle ? "Boss battu" : "Titre de la partie") && (!nulle || net($("resultSub").textContent) === "Le chapitre " + (i + 2) + " est ouvert."), $("resultTitle").textContent + " / " + $("resultSub").textContent);
    if (nulle) T(id + " : le badge Tombeur de boss suit, la suite est ouverte", ev("cheminOuvert(" + (i + 1) + ")") === true);
    await frais(); await lancer(id); await finir("win");
    T(id + " : une victoire bat le boss", ev("cheminEtat(" + i + ").boss") === true && net($("resultTitle").textContent) === "Boss battu");
    await frais(); await lancer(id); await finir("lose");
    T(id + " : une defaite est comptee", ev("cheminEtat(" + i + ").defaites") === 1 && ev("cheminEtat(" + i + ").boss") === false);
    if (dernier) T(id + " : c'est le dernier chapitre du chemin", i === 23);
  }
  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
