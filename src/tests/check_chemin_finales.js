/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_finales.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Section Finales d'Apprendre (chapitres 17 a 19, 2026-12-02, decisions
   d'Alexandre au QCM, « A partout »), jouee dans la page :
   - chapitre 17 : un coup plus lent se refuse en douceur (ni rouge, ni son),
     seuls la tour perdue et le pat sont des fautes ;
   - chapitres 18 et 19 : un seul coup passe, tout autre est une faute, avec sa raison ;
   - chaque solution reussit, la suite se joue, le mat en deux aussi ;
   - boss : les nulles comptent comme des defaites (chapitre 8 compris), a trois
     la suite s'ouvre, et le texte le dit dans les 10 langues ;
   - le lien sous le boss mene a la finale d'Explorer (17 et 18), rien au 19 ;
   - chaque chapitre reste ferme tant que le precedent n'est pas fini. */
const { ouvrir } = require("./outils/page_langue.js");
const { Game } = require("../engine.js");
const { CODES } = require("../langues/registre.js");
const CH = require("../chemin/plan.json").chapitres, IDS = ["mattour", "roipions", "contrepion"];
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
  const ouvrirA = async (id, o, lang) => {
    if (w) w.close();
    w = await ouvrir(lang || "fr", avec(o || fini(CH.indexOf(id))));
    $ = x => w.document.getElementById(x); ev = s => w.eval(s);
    ev("window.__sons=0;SON.erreur=function(){window.__sons++;};");
  };
  const entrer = async id => {
    ev("cheminOuvrirChapitre(" + CH.indexOf(id) + ",'apprendre')");
    for (let i = 0; i < 60 && ev("leconCh") !== id; i++) await pause(50);
    await pause(200);
  };
  const jouer = async u => { w.__u = u; ev("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===window.__u);if(m)debutEssai(m,ex);})()"); await pause(20); };
  let nDoux = 0, nFautes = 0;
  for (const id of IDS) {
    const c = DATA(id), num = CH.indexOf(id) + 1;
    console.log("--- Chapitre " + num + " ---");
    await ouvrirA(id); await entrer(id);
    for (let e = 0; e < c.etapes.length; e++) for (let x = 0; x < c.etapes[e].exos.length; x++) {
      const ex = c.etapes[e].exos[x], nom = num + "." + (e + 1) + "." + (x + 1);
      const poser = () => ev("lecon.e=" + e + ";lecon.x=" + x + ";debutCharger()");
      poser();
      const g = new Game(ex.fen), tous = g.moves().map(m => g.uci(m)), prises = g.moves().filter(m => m.captured).map(m => g.uci(m));
      T(nom + " : aucune prise n'est la solution", !ex.sol.concat(ex.aussi || []).some(u => prises.includes(u)));
      const autres = tous.filter(u => !ex.sol.includes(u) && !(ex.aussi || []).includes(u)), rates = [];
      for (const u of autres) {
        const s0 = ev("window.__sons");
        await jouer(u);
        const txt = net($("debutStatus").textContent), rouge = $("debutStatus").classList.contains("lose"), son = ev("window.__sons") - s0;
        const doux = ex.aussi && !ex.fautes.includes(u);
        const attendu = doux ? net("Ce coup se joue, mais il y a mieux. " + ex.mieux.fr)
          : ex.aussi ? net("Ce coup te coûte cher. Essaie encore. " + ex.mieux.fr)
          : ex.faux ? net((ex.faux[u] || ex.faux["*"]).fr) : net("Pas tout à fait. Essaie encore. " + ex.consigne.fr);
        if (doux) nDoux++; else nFautes++;
        if (ev("lecon.ok") || ev("game.history.length") || rouge === !!doux || son !== (doux ? 0 : 1) || (ex.reponse ? false : txt !== attendu)) rates.push(u + " : " + txt);
      }
      T(nom + " : les " + autres.length + " autres coups se refusent, chacun avec sa phrase et son ton", !rates.length, rates[0]);
      for (const u of ex.aussi || []) { poser(); await jouer(u); T(nom + " : « " + u + " » accepte aussi, avec l'idee", ev("lecon.ok") === true && net($("debutStatus").textContent) === net("Bon coup aussi. " + ex.idee.fr), $("debutStatus").textContent); }
      for (const u of ex.sol) {
        poser(); await jouer(u);
        if (ex.reponse) {
          for (let k = 0; k < 40 && ev("game.history.length") < 2; k++) await pause(60);
          await pause(60);
          T(nom + " : la consigne du deuxieme coup", net($("debutStatus").textContent).includes(net(ex.ensuite.fr)), $("debutStatus").textContent);
          const mat = ev("(function(){for(const m of game.moves()){game.makeMove(m);const k=game.isCheckmate(),u=game.history.length;game.undoMove();if(k)return game.uci(m);}return ''})()");
          await jouer(mat); await pause(60);
        }
        if (ex.suite) for (let k = 1; k < ex.suite.length; k += 2) { await pause(820); await jouer(ex.suite[k]); await pause(40); }
        T(nom + " : « " + u + " » reussit, avec son explication", ev("lecon.ok") === true && net($("debutStatus").textContent) === net(ex.apres.fr), $("debutStatus").textContent);
      }
    }
  }
  T("les deux tons ont ete joues", nDoux > 50 && nFautes > 50, nDoux + " / " + nFautes);

  console.log("--- Le lien sous le boss ---");
  for (const [id, texte] of [["mattour", "S'entraîner : Tour contre Roi →"], ["roipions", "S'entraîner : Roi et pion →"], ["contrepion", null], ["actives", "S'entraîner sur ce thème dans Résoudre →"]]) {
    await ouvrirA(id); await entrer(id);
    ev("lecon.e=leconEtapes().length-1;lecon.x=0;debutCharger()"); await pause(200);
    const vu = !$("leconTheme").classList.contains("hide");
    T(id + " : " + (texte || "pas de lien"), texte ? vu && net($("btnLeconTheme").textContent) === net(texte) : !vu, vu + " " + $("btnLeconTheme").textContent);
    if (id === "mattour" || id === "roipions") {
      $("btnLeconTheme").click(); await pause(500);
      T(id + " : le lien ouvre la bonne finale d'Explorer", net($("egName").textContent).trim() === (id === "mattour" ? "Tour contre Roi" : "Roi et pion"), JSON.stringify($("egName").textContent) + " / " + ev("mode"));
    }
  }

  console.log("--- La nulle contre un boss de finale ---");
  const lancer = async id => { const B = DATA(id).boss; ev("cheminLancerPartie(" + JSON.stringify(id) + "," + JSON.stringify(B.fen) + "," + B.niveau + ")"); await pause(300); };
  const finir = async issue => {
    ev("(function(){game=new Game(gameStartFen);gameUci=[];for(let k=0;k<4;k++){const m=game.moves()[0];gameUci.push(game.uci(m));game.makeMove(m);}resigned=null;resultInfo={kind:'" + issue + "',title:'Titre de la partie',sub:'Sous-titre'};gameSaved=false;resultDismissed=false;renderResult(true);})()");
    await pause(200);
  };
  for (const id of ["finales"].concat(IDS)) {
    const i = CH.indexOf(id), dernier = i === CH.length - 1, p = fini(i);
    p["chang64:chemin"].c[id] = { e: 5, x: 0, f: DATA(id).etapes.map((_, k) => k) };
    await ouvrirA(id, p); await pause(100);
    for (let k = 1; k <= 3; k++) {
      await lancer(id); await finir(k === 2 ? "lose" : "draw");
      T(id + " : essai " + k + " compte (" + (k === 2 ? "defaite" : "nulle") + ")", ev("cheminEtat(" + i + ").defaites") === k, ev("cheminEtat(" + i + ").defaites"));
      const sous = net($("resultSub").textContent);
      if (!dernier && k < 3) T(id + " : la carte dit « " + k + " sur 3 »", sous === "Défaites et nulles contre ce boss : " + k + " sur 3. À trois, le chapitre suivant s'ouvre quand même.", sous);
      if (!dernier && k === 3) T(id + " : au troisieme, la suite s'ouvre", ev("cheminOuvert(" + (i + 1) + ")") === true && net($("resultTitle").textContent) === "Le chapitre " + (i + 2) + " est ouvert", $("resultTitle").textContent);
    }
    await lancer(id); await finir("draw");
    T(id + " : le compte s'arrete a trois", ev("cheminEtat(" + i + ").defaites") === 3);
    await lancer(id); await finir("win");
    T(id + " : le boss battu apres trois essais reste battu", ev("cheminEtat(" + i + ").boss") === true);
    await lancer(id); await finir("draw");
    T(id + " : une nulle apres la victoire ne change rien", ev("cheminEtat(" + i + ").boss") === true);
  }
  { /* Ailleurs, la nulle ne compte toujours pas. */
    const i = CH.indexOf("actives"), p = fini(i); p["chang64:chemin"].c.actives = { e: 5, x: 0, f: [0, 1, 2, 3, 4] };
    await ouvrirA("actives", p); await lancer("actives"); await finir("draw");
    T("chapitre 14 : la nulle ne compte pas", ev("cheminEtat(" + i + ").defaites") === 0);
  }
  { /* Sur l'ecran du boss, apres une nulle. */
    const i = CH.indexOf("roipions"), p = fini(i); p["chang64:chemin"].c.roipions = { e: 5, x: 0, f: [0, 1, 2, 3, 4], b: 1 };
    await ouvrirA("roipions", p); await entrer("roipions");
    ev("lecon.e=5;lecon.x=0;debutCharger()"); await pause(200);
    T("ecran du boss : « Défaites et nulles contre ce boss : 1 sur 3. »", net($("leconBossNote").textContent).startsWith("Défaites et nulles contre ce boss : 1 sur 3."), $("leconBossNote").textContent);
  }
  const PH = "Losses and draws against this boss: {n} of 3. At three, the next chapter opens anyway.";
  for (const l of CODES) if (l !== "en") { const a = require("../langues/" + l + "/app.js"), v = (a[PH] || (a.default || {})[PH] || JSON.stringify(a)); const s = typeof v === "string" && a[PH] ? a[PH] : ""; T("le compte des nulles est traduit : " + l, (s && s.includes("{n}")) || JSON.stringify(a).includes(PH), s); }

  console.log("--- L'ouverture : le chapitre precedent d'abord ---");
  for (const id of IDS) {
    const i = CH.indexOf(id), prec = CH[i - 1], k = DATA(prec).etapes.length, tout = Array.from({ length: k }, (_, j) => j);
    const etat = async (nom, modif, attendu) => {
      const p = fini(i); modif(p["chang64:chemin"]);
      await ouvrirA(id, p);
      $("tab-apprendre").click(); await pause(500);
      const b = w.document.querySelector('.ap-chap[data-ch="' + id + '"]');
      T("chapitre " + (i + 1) + " " + (attendu ? "ouvert" : "ferme") + " : " + nom, ev("cheminOuvert(" + i + ")") === attendu && !!b && b.classList.contains("verrou") === !attendu);
    };
    await etat("une lecon du precedent en moins", c => { c.c[prec].f = tout.slice(1).concat(k); }, false);
    await etat("boss du precedent pas battu", c => { c.c[prec].f = tout; }, false);
    await etat("deux essais contre le boss", c => { c.c[prec].f = tout; c.c[prec].b = 2; }, false);
    await etat("trois essais contre le boss", c => { c.c[prec].f = tout; c.c[prec].b = 3; }, true);
    await etat("lecons finies et boss battu", () => {}, true);
  }
  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
