/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_milieu.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Section Milieu de partie d'Apprendre (chapitres 28 a 31, 2026-12-05,
   reponses d'Alexandre au QCM : A partout), jouee dans la page :
   - les quatre chapitres a la suite, la section commence au chapitre 28 ;
   - chaque coup legal de chaque exercice : accepte, « il y a mieux » ou faute,
     avec sa phrase et son ton, comme en Strategie ; aucune solution n'est une
     prise ni un echec ;
   - l'indice montre la bonne piece, et chaque solution reussit avec son explication ;
   - les boss : les Blancs, le bon niveau, la bonne position ; une nulle ne
     compte pas, une victoire bat le boss, une defaite est comptee. */
const { ouvrir } = require("./outils/page_langue.js");
const { Game } = require("../engine.js");
const PLAN = require("../chemin/plan.json"), CH = PLAN.chapitres, IDS = ["attaque", "bonnespieces", "faiblesses", "prophylaxie"];
const NIVEAUX = { attaque: 4, bonnespieces: 2, faiblesses: 3, prophylaxie: 3 };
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
    ev("window.__sons=0;SON.erreur=function(){window.__sons++;};");
  };
  const entrer = async id => {
    ev("cheminOuvrirChapitre(" + CH.indexOf(id) + ",'apprendre')");
    for (let i = 0; i < 60 && ev("leconCh") !== id; i++) await pause(50);
    await pause(900);
  };
  const jouer = async u => { w.__u = u; ev("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===window.__u);if(m)debutEssai(m,ex);})()"); await pause(20); };
  const poser = async (e, x) => { ev("lecon.e=" + e + ";lecon.x=" + x + ";debutCharger()"); };
  let nDoux = 0, nFautes = 0, nEx = 0;

  const S = PLAN.sections.find(s => s.id === "milieu");
  T("la section Milieu de partie commence au chapitre Attaquer le roi", !!S && S.de === "attaque" && S.titre.fr === "Milieu de partie");
  T("les quatre chapitres a la suite, dans l'ordre", IDS.every((id, k) => CH.indexOf(id) === CH.indexOf(IDS[0]) + k && CH.indexOf(id) > 0), IDS.map(id => CH.indexOf(id)).join());
  for (const id of IDS) {
    const c = DATA(id), num = 28 + IDS.indexOf(id);
    console.log("--- Chapitre " + num + " ---");
    T("chapitre " + num + " : cinq lecons, trois exercices a la premiere, deux aux autres", c.etapes.map(e => e.exos.length).join() === "3,2,2,2,2", c.etapes.map(e => e.exos.length).join());
    await ouvrirA(id); await entrer(id);
    for (let e = 0; e < c.etapes.length; e++) for (let x = 0; x < c.etapes[e].exos.length; x++) {
      const ex = c.etapes[e].exos[x], nom = num + "." + (e + 1) + "." + (x + 1);
      nEx++;
      await poser(e, x);
      const g = new Game(ex.fen);
      T(nom + " : la position, aux Blancs de jouer", ev("game.fen()") === g.fen() && ev("game.turn") === 0 && ev("flipped") === false, ev("game.fen()"));
      T(nom + " : la consigne est affichee", net($("debutStatus").textContent) === net(ex.consigne.fr), $("debutStatus").textContent);
      const tous = g.moves().map(m => g.uci(m)), bons = ex.sol.concat(ex.aussi);
      const fortes = bons.filter(u => { const m = g.moves().find(y => g.uci(y) === u); if (m.captured) return true; const h = new Game(ex.fen); h.makeMove(h.moves().find(y => h.uci(y) === u)); return h.inCheck(h.turn); });
      T(nom + " : aucun coup accepte n'est une prise ni un echec", !fortes.length, fortes.join());
      T(nom + " : notee comme en Strategie (aussi et fautes)", Array.isArray(ex.aussi) && Array.isArray(ex.fautes) && ex.fautes.every(u => tous.includes(u) && !bons.includes(u)));
      const autres = tous.filter(u => !bons.includes(u)), rates = [];
      for (const u of autres) {
        const s0 = ev("window.__sons");
        await jouer(u);
        const txt = net($("debutStatus").textContent), rouge = $("debutStatus").classList.contains("lose"), son = ev("window.__sons") - s0;
        const doux = !ex.fautes.includes(u);
        const bon = doux ? txt === net("Ce coup se joue, mais il y a mieux. " + ex.mieux.fr) : txt === net("Ce coup te coûte cher. Essaie encore. " + ex.mieux.fr);
        if (doux) nDoux++; else nFautes++;
        if (ev("lecon.ok") || ev("game.history.length") !== 0 || ev("game.fen()") !== g.fen() || rouge === doux || son !== (doux ? 0 : 1) || !bon) rates.push(u + " : " + txt);
      }
      T(nom + " : les " + autres.length + " autres coups se refusent, chacun avec sa phrase et son ton", !rates.length, rates[0]);
      ev("debutIndice()"); await pause(100);
      T(nom + " : l'indice montre la bonne piece, rien n'est joue", ev("selected===debutCase('" + ex.sol[0].slice(0, 2) + "')") === true && ev("game.fen()") === g.fen());
      for (const u of bons) {
        await poser(e, x); await jouer(u);
        const attendu = ex.sol.includes(u) ? ex.apres.fr : null;
        T(nom + " : « " + u + " » reussit" + (attendu ? ", avec son explication" : " aussi"), ev("lecon.ok") === true && (!attendu || net($("debutStatus").textContent) === net(attendu)), $("debutStatus").textContent);
      }
    }
    poser(c.etapes.length, 0); await pause(100);
    T("chapitre " + num + " : l'ecran du boss dit son niveau", net($("debutIntro").textContent) === net(c.boss.intro.fr) && new RegExp("niveau " + NIVEAUX[id]).test(c.boss.intro.fr), $("debutIntro").textContent);
  }
  T("44 exercices, et les deux tons ont ete joues", nEx === 44 && nDoux >= 100 && nFautes >= 300, nEx + " / " + nDoux + " / " + nFautes);

  console.log("--- Les boss ---");
  const lancer = async id => { ev("cheminActiver('" + id + "')"); const B = DATA(id).boss; ev("cheminLancerPartie(" + JSON.stringify(id) + "," + JSON.stringify(B.fen) + "," + B.niveau + ")"); await pause(300); };
  const finir = async issue => {
    ev("(function(){game=new Game(gameStartFen);gameUci=[];for(let k=0;k<4;k++){const m=game.moves()[0];gameUci.push(game.uci(m));game.makeMove(m);}resigned=null;resultInfo={kind:'" + issue + "',title:'Titre de la partie',sub:'Sous-titre'};gameSaved=false;resultDismissed=false;renderResult(true);})()");
    await pause(200);
  };
  for (const id of IDS) {
    const i = CH.indexOf(id), p = fini(i), NIV = NIVEAUX[id];
    p["chang64:chemin"].c[id] = { e: 5, x: 0, f: DATA(id).etapes.map((_, k) => k) };
    const frais = async () => { await ouvrirA(id, JSON.parse(JSON.stringify(p))); await pause(100); };
    await frais(); await lancer(id);
    T(id + " : les Blancs, niveau " + NIV + ", sans pendule, la bonne position", ev("myColor") === 0 && ev("botLevel") === NIV && ev("clock.enabled") === false && ev("gameStartFen") === DATA(id).boss.fen, ev("gameStartFen") + " " + ev("botLevel"));
    await finir("draw");
    T(id + " : une nulle ne compte pas", ev("cheminEtat(" + i + ").boss") === false && ev("cheminEtat(" + i + ").defaites") === 0 && net($("resultTitle").textContent) === "Titre de la partie", $("resultTitle").textContent);
    await frais(); await lancer(id); await finir("win");
    T(id + " : une victoire bat le boss", ev("cheminEtat(" + i + ").boss") === true && net($("resultTitle").textContent) === "Boss battu");
    await frais(); await lancer(id); await finir("lose");
    T(id + " : une defaite est comptee", ev("cheminEtat(" + i + ").defaites") === 1 && ev("cheminEtat(" + i + ").boss") === false);
  }
  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
