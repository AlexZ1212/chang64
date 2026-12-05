/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_ouvertures.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Section Ouvertures d'Apprendre (chapitres 20 et 21, 2026-12-03, reponses
   d'Alexandre au QCM), jouee dans la page :
   - chaque coup legal de chaque exercice : accepte, « il y a mieux » ou faute,
     avec sa phrase et son ton ;
   - chapitre 21 : les Noirs en bas (cases, noms lus, coordonnees, indice,
     fleches du clavier) ; partout ailleurs, l'echiquier reste cote Blancs ;
   - les deux boss : couleur, niveau, reprise d'un coup, victoire, defaite,
     nulle, trois defaites ; la couleur choisie dans Jouer est rendue ;
   - trois liens au plus sous le boss, vers les pages d'ouvertures du site ;
   - chaque chapitre reste ferme tant que le precedent n'est pas fini. */
const fs = require("fs"), path = require("path");
const { ouvrir, fichierProg, executer } = require("./outils/page_langue.js");
const { Game } = require("../engine.js");
const CH = require("../chemin/plan.json").chapitres, IDS = ["blancs", "noirs"];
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
  const poser = (e, x) => ev("lecon.e=" + e + ";lecon.x=" + x + ";debutCharger()");
  let nDoux = 0, nFautes = 0;

  for (const id of IDS) {
    const c = DATA(id), num = CH.indexOf(id) + 1, noir = id === "noirs";
    console.log("--- Chapitre " + num + " ---");
    T("chapitre " + num + " : a sa place", num === (noir ? 21 : 20));
    await ouvrirA(id); await entrer(id);
    for (let e = 0; e < c.etapes.length; e++) for (let x = 0; x < c.etapes[e].exos.length; x++) {
      const ex = c.etapes[e].exos[x], nom = num + "." + (e + 1) + "." + (x + 1);
      poser(e, x);
      T(nom + " : le joueur est en bas, et c'est a lui", ev("flipped") === noir && ev("game.turn") === (noir ? 1 : 0));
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
        if (ev("lecon.ok") || ev("game.history.length") || ev("flipped") !== noir || rouge === !!doux || son !== (doux ? 0 : 1) || txt !== attendu) rates.push(u + " : " + txt);
      }
      T(nom + " : les " + autres.length + " autres coups se refusent, chacun avec sa phrase et son ton", !rates.length, rates[0]);
      poser(e, x); ev("debutIndice()");
      T(nom + " : l'indice montre la piece et son arrivee", ev("selected===debutCase('" + ex.sol[0].slice(0, 2) + "')&&marks[debutCase('" + ex.sol[0].slice(2, 4) + "')]==='hint'") === true);
      const vus = ev("(function(){const r=[];for(let i=0;i<64;i++)if(/hint/.test(boardEl.children[i].className))r.push(boardEl.children[i].getAttribute('aria-label'));return r.join('|')})()");
      T(nom + " : la case marquee a l'ecran est la bonne", vus.includes(ex.sol[0].slice(2, 4)), vus);
      for (const u of ex.aussi || []) { poser(e, x); await jouer(u); T(nom + " : « " + u + " » accepte aussi, avec l'idee", ev("lecon.ok") === true && net($("debutStatus").textContent) === net("Bon coup aussi. " + ex.idee.fr), $("debutStatus").textContent); }
      for (const u of ex.sol) {
        poser(e, x); await jouer(u);
        if (ex.suite) for (let k = 1; k < ex.suite.length; k += 2) { await pause(820); await jouer(ex.suite[k]); await pause(40); }
        T(nom + " : « " + u + " » reussit, avec son explication", ev("lecon.ok") === true && ev("flipped") === noir && net($("debutStatus").textContent) === net(ex.apres.fr), $("debutStatus").textContent);
      }
    }
    poser(c.etapes.length, 0); await pause(100);
    T("chapitre " + num + " : l'ecran du boss montre le bon cote", ev("flipped") === noir);
  }
  T("les deux tons ont ete joues", nDoux > 50 && nFautes > 50, nDoux + " / " + nFautes);

  console.log("--- L'echiquier retourne ---");
  await ouvrirA("noirs"); await entrer("noirs"); poser(0, 0);
  const nomCase = i => ev("boardEl.children[" + i + "].getAttribute('aria-label')");
  T("en haut a gauche h1, en bas a gauche h8, en bas a droite a8", /h1/.test(nomCase(0)) && /h8/.test(nomCase(56)) && /a8/.test(nomCase(63)), nomCase(0) + " / " + nomCase(56) + " / " + nomCase(63));
  T("le lecteur d'ecran nomme les pieces noires en bas", /tour noire/i.test(nomCase(56)) && /roi noir/i.test(nomCase(59)), nomCase(59));
  const co = k => ev("[...boardEl.querySelectorAll('.co." + k + "')].map(x=>x.textContent).join('')");
  T("les coordonnees se lisent depuis les Noirs", co("f") === "hgfedcba" && co("r") === "12345678", co("f") + " " + co("r"));
  { const sol = DATA("noirs").etapes[0].exos[0].sol[0];
    const clic = c => ev("(function(){for(let i=0;i<64;i++)if(idxToSq(i)===debutCase('" + c + "'))boardEl.children[i].click();})()");
    clic(sol.slice(0, 2)); T("clic : la piece se choisit", ev("selected===debutCase('" + sol.slice(0, 2) + "')") === true);
    clic(sol.slice(2, 4)); await pause(60); T("clic : le coup se joue", ev("lecon.ok") === true); poser(0, 0); }
  const droite = ev("(function(){const i=59;boardEl.children[i].focus();boardEl.children[i].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));return document.activeElement.getAttribute('aria-label')})()");
  T("clavier : la fleche du haut monte d'une rangee a l'ecran (e8 vers e7)", /e7/.test(droite), droite);
  $("btnDebutFermer").click(); await pause(300);
  await ouvrirA("blancs"); await entrer("noirs");
  T("le chapitre 21 ferme ne s'ouvre pas", ev("leconCh") !== "noirs");
  await ouvrirA("noirs"); await entrer("noirs"); poser(0, 0);
  ev("cheminOuvrirChapitre(" + CH.indexOf("blancs") + ",'apprendre')"); await pause(500);
  ev("lecon.e=0;lecon.x=0;debutCharger()");
  T("revenir au chapitre 20 : les Blancs en bas", ev("leconCh") === "blancs" && ev("flipped") === false);
  const apres = async (nom, code, attendu) => { await entrer("noirs"); poser(0, 0); ev(code); await pause(500); T("apres le chapitre 21, " + nom, ev("flipped") === attendu, ev("mode") + " " + ev("flipped")); };
  await apres("Analyser montre les Blancs en bas", "setMode('edit')", false);
  await apres("les finales montrent les Blancs en bas", "applyDeepLink({kind:'train',id:'kr'})", false);
  await apres("« Je debute » montre les Blancs en bas", "cheminOuvrirChapitre(0,'apprendre');lecon.e=0;lecon.x=0;debutCharger()", false);
  for (const id of CH.slice(1)) if (id !== "noirs") {
    ev("cheminActiver('" + id + "');lecon.e=0;lecon.x=0;debutCharger()");
    if (ev("(function(){const E=leconEtapes();for(let e=0;e<E.length;e++)for(let x=0;x<Math.max(1,E[e].exos.length);x++){lecon.e=e;lecon.x=x;debutCharger();if(flipped)return true;}return false;})()")) T("chapitre " + id + " : toujours cote Blancs", false);
  }
  T("tous les autres chapitres : toujours cote Blancs", true);

  console.log("--- Les boss ---");
  const lancer = async id => { ev("lecon=lecon;cheminActiver('" + id + "')"); const B = DATA(id).boss; ev("cheminLancerPartie(" + JSON.stringify(id) + "," + JSON.stringify(B.fen) + "," + B.niveau + ")"); await pause(300); };
  const finir = async issue => {
    ev("(function(){game=new Game(gameStartFen);gameUci=[];for(let k=0;k<4;k++){const m=game.moves()[0];gameUci.push(game.uci(m));game.makeMove(m);}resigned=null;resultInfo={kind:'" + issue + "',title:'Titre de la partie',sub:'Sous-titre'};gameSaved=false;resultDismissed=false;renderResult(true);})()");
    await pause(200);
  };
  for (const id of IDS) {
    const i = CH.indexOf(id), dernier = i === CH.length - 1, noir = id === "noirs", p = fini(i);
    p["chang64:chemin"].c[id] = { e: 5, x: 0, f: DATA(id).etapes.map((_, k) => k) };
    await ouvrirA(id, p); await pause(100);
    ev("colorMode='r';myColor=0");
    await lancer(id);
    T(id + " : la partie est au bon camp, niveau 3, sans pendule", ev("myColor") === (noir ? 1 : 0) && ev("flipped") === noir && ev("botLevel") === 3 && ev("clock.enabled") === false && ev("mode") === "play");
    if (!noir) T("blancs : le boss ne suit pas le livre, comme tous les autres boss", ev("botLivre()") === null);
    if (noir) {
      T("noirs : « Au hasard » est rendu dans Jouer", ev("colorMode") === "r" && w.document.querySelector('#segColor [data-v="r"]').getAttribute("aria-pressed") === "true");
      for (let k = 0; k < 120 && ev("game.history.length") < 1; k++) await pause(100);
      T("noirs : l'ordinateur ouvre", ev("game.history.length") === 1 && ev("game.turn") === 1, ev("game.history.length"));
      T("noirs : il ouvre par e4 ou d4, comme le dit la lecon", /^(e2e4|d2d4)$/.test(ev("gameUci[0]")), ev("gameUci[0]"));
      T("noirs : son livre donne e4 et d4, rien d'autre", (() => { const v = new Set(); for (let k = 0; k < 60; k++) v.add(ev("(function(){const g=game,s=sanList;game=new Game();sanList=[];const m=botLivre(),u=game.uci(m);game=g;sanList=s;return u;})()")); return [...v].sort().join() === "d2d4,e2e4"; })());
      T("noirs : rien a reprendre avant ton premier coup", $("btnReprendre").disabled === true && !$("btnReprendre").classList.contains("hide"));
      ev("playUser(game.moves().find(m=>/e7e5|d7d5|c7c5|g8f6/.test(game.uci(m))))");
      for (let k = 0; k < 160 && (ev("game.history.length") < 3 || ev("busy")); k++) await pause(100);
      T("noirs : l'ordinateur repond", ev("game.history.length") === 3, ev("game.history.length"));
      await pause(200);
      $("btnReprendre").click(); await pause(200);
      T("noirs : reprendre rend ton coup, pas le sien, l'echiquier reste retourne", ev("game.history.length") === 1 && ev("game.turn") === 1 && ev("flipped") === true, ev("game.history.length"));
      T("noirs : c'est un entrainement, hors Elo", ev("partieEntrainement()") === true);
    }
    for (let k = 1; k <= 3; k++) {
      await lancer(id); await finir("draw");
      T(id + " : la nulle " + k + " ne compte pas", ev("cheminEtat(" + i + ").defaites") === k - 1);
      await lancer(id); await finir("lose");
      T(id + " : defaite " + k + " comptee", ev("cheminEtat(" + i + ").defaites") === k);
      const sous = net($("resultSub").textContent);
      if (!dernier && k < 3) T(id + " : la carte dit « " + k + " sur 3 »", sous === net("Défaites contre ce boss : " + k + " sur 3. À la troisième, le chapitre suivant s'ouvre quand même."), sous);
      if (!dernier && k === 3) T(id + " : a la troisieme, le chapitre 21 s'ouvre", ev("cheminOuvert(" + (i + 1) + ")") === true && net($("resultTitle").textContent) === "Le chapitre " + (i + 2) + " est ouvert", $("resultTitle").textContent);
      if (dernier) T(id + " : la carte du dernier boss propose de reessayer", net($("resultNew").textContent) === "Réessayer le boss", $("resultNew").textContent);
    }
    if (dernier) { $("resultNew").click(); await pause(300); T(id + " : reessayer garde les Noirs", ev("myColor") === 1 && ev("flipped") === true && ev("gameStarted") === true); }
    await lancer(id); await finir("win");
    T(id + " : la victoire bat le boss", ev("cheminEtat(" + i + ").boss") === true && ev("cheminPasse(" + i + ")") === true);
    T(id + " : la carte le dit", net($("resultTitle").textContent) === "Boss battu", $("resultTitle").textContent);
    if (dernier) T(id + " : c'etait le dernier boss du chemin", net($("resultSub").textContent) === "C'était le dernier boss du chemin.", $("resultSub").textContent);
  }

  console.log("--- Les liens sous le boss ---");
  for (const lang of ["fr", "en", "de"]) for (const id of IDS) {
    await ouvrirA(id, null, lang); executer(w, fichierProg("lecons")); await entrer(id);
    poser(DATA(id).etapes.length, 0);
    for (let k = 0; k < 40 && !w.document.querySelector("#leconPlus .lecons-lien"); k++) await pause(100);
    const L = [...w.document.querySelectorAll("#leconPlus .lecons-lien a")];
    T(lang + " " + id + " : trois liens, aux noms des pages", L.length === 3 && L.every((a, k) => net(a.textContent) === net(DATA(id).liens[k].titre[lang] + " →")), L.map(a => a.textContent).join(" | "));
    T(lang + " " + id + " : chaque page existe", L.every(a => fs.existsSync(path.join(__dirname, "..", "site", a.getAttribute("href").replace(/^\//, "") + ".html"))), L.map(a => a.getAttribute("href")).join(" | "));
    poser(0, 0); await pause(50);
    T(lang + " " + id + " : pas de liens pendant une lecon", !w.document.querySelector("#leconPlus .lecons-lien"));
  }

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
    await etat("trois essais contre le boss", c => { c.c[prec].f = tout; c.c[prec].b = 3; }, true);
    await etat("lecons finies et boss battu", () => {}, true);
  }
  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
