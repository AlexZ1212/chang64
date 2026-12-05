/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_autour.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Section Autour de l'echiquier d'Apprendre (chapitres 39 a 41, 2026-12-05,
   reponses d'Alexandre au QCM), jouee dans la page :
   - les trois chapitres sont libres : ouverts des que « Les bases » sont
     passees, chacun sans attendre les autres ;
   - chapitres 39 et 41 : chaque coup legal de chaque exercice, accepte,
     « il y a mieux » ou refuse, avec sa phrase et son ton ;
   - chapitre 40 : les lecons sur le plateau du makruk (makruk.js), chaque
     coup legal joue a la souris, l'explication, le bouton qui continue ;
   - les boss : 39 a la pendule (Blitz 5+3, la cadence de Jouer revient
     ensuite), 40 sur le plateau du makruk au niveau Facile, 41 dans la
     position de l'Opera, sans pendule. */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./outils/page_langue.js");
const { Game } = require("../engine.js");
const MK = require("../makruk.js");
const PLAN = require("../chemin/plan.json"), CH = PLAN.chapitres, IDS = ["pendule", "makruk", "histoire"];
const DATA = id => require("../chemin/" + id + ".json");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s).replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
/* Les chapitres 1 a n-1 finis, boss battus. */
const fini = n => {
  const c = {};
  for (let i = 1; i < n; i++) { const k = DATA(CH[i]).etapes.length; c[CH[i]] = { e: k, x: 0, f: Array.from({ length: k + 1 }, (_, j) => j) }; }
  return { "chang64:debut": { e: 6, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
};
const FIN_BASES = CH.indexOf(PLAN.sections[1].de);
const avec = o => ({ fetch: true, avant(w) { for (const k in o) w.localStorage.setItem(k, JSON.stringify(o[k])); } });
const MAKRUK = fs.readFileSync(path.join(__dirname, "..", "makruk.js"), "utf8");

(async () => {
  let w, $, ev;
  const ouvrirA = async o => {
    if (w) w.close();
    w = await ouvrir("fr", avec(o));
    $ = x => w.document.getElementById(x); ev = s => w.eval(s);
    ev("window.__sons=0;SON.erreur=function(){window.__sons++;};");
  };
  const entrer = async id => {
    ev("cheminOuvrirChapitre(" + CH.indexOf(id) + ",'apprendre')");
    for (let i = 0; i < 60 && ev("leconCh") !== id; i++) await pause(50);
    await pause(900);
  };
  const jouer = async u => { w.__u = u; ev("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===window.__u);if(m)debutEssai(m,ex);})()"); await pause(20); };
  const poser = async (e, x, ex) => { ev("lecon.e=" + e + ";lecon.x=" + x + ";debutCharger()"); if (ex && ex.avant) await pause(720); };

  console.log("--- La place dans le chemin ---");
  T("les trois chapitres sont les trois derniers du chemin, dans l'ordre", CH.slice(-3).join() === IDS.join(), CH.slice(-3).join());
  T("la section « autour » commence au chapitre de la pendule, et c'est la derniere", PLAN.sections[PLAN.sections.length - 1].id === "autour" && PLAN.sections[PLAN.sections.length - 1].de === "pendule");
  await ouvrirA(fini(FIN_BASES));
  const P3 = JSON.parse(ev("JSON.stringify(CHEMIN_PLAN.slice(-3))"));
  T("CHEMIN_PLAN : les trois sont libres (l), seul le 40 est du makruk (m)", P3.every(c => c.l === 1) && P3.map(c => c.m || 0).join() === "0,1,0", JSON.stringify(P3));
  T("les bases passees : les trois chapitres sont ouverts", IDS.every(id => ev("cheminOuvert(" + CH.indexOf(id) + ")")));
  T("les bases passees : la strategie reste fermee", !ev("cheminOuvert(" + CH.indexOf(PLAN.sections[2].de) + ")"));
  T("le chapitre a continuer reste celui de la tactique", ev("cheminCourant()") === FIN_BASES, ev("cheminCourant()"));
  await ouvrirA(fini(FIN_BASES - 1));
  T("le dernier chapitre des bases pas fini : les trois restent fermes", IDS.every(id => !ev("cheminOuvert(" + CH.indexOf(id) + ")")));

  let nDoux = 0, nRefus = 0;
  for (const id of ["pendule", "histoire"]) {
    const c = DATA(id), num = CH.indexOf(id) + 1;
    console.log("--- Chapitre " + id + " (" + num + ") ---");
    await ouvrirA(fini(FIN_BASES)); await entrer(id);
    for (let e = 0; e < c.etapes.length; e++) for (let x = 0; x < c.etapes[e].exos.length; x++) {
      const ex = c.etapes[e].exos[x], nom = id + " " + (e + 1) + "." + (x + 1), n0 = ex.avant ? 1 : 0;
      await poser(e, x, ex);
      const g = new Game(ex.fen);
      if (ex.avant) g.makeMove(g.moves().find(y => g.uci(y) === ex.avant));
      T(nom + " : la position, aux Blancs de jouer, la consigne", ev("game.fen()") === g.fen() && ev("game.turn") === 0 && net($("debutStatus").textContent) === net(ex.consigne.fr), ev("game.fen()"));
      const mats = g.moves().filter(m => { g.makeMove(m); const k = g.isCheckmate(); g.undoMove(); return k; }).map(m => g.uci(m));
      const autres = g.moves().map(m => g.uci(m)).filter(u => !ex.sol.includes(u) && !(ex.mat && mats.includes(u))), rates = [];
      for (const u of autres) {
        const s0 = ev("window.__sons");
        await jouer(u);
        const txt = net($("debutStatus").textContent), rouge = $("debutStatus").classList.contains("lose"), son = ev("window.__sons") - s0;
        const doux = !!ex.aussi && !ex.fautes.includes(u), raison = ex.faux && (ex.faux[u] || ex.faux["*"]);
        const bon = doux ? txt === net("Ce coup se joue, mais il y a mieux. " + ex.mieux.fr)
          : raison ? txt === net(raison.fr) : ex.aussi ? txt.endsWith(net(ex.mieux.fr)) : txt.endsWith(net(ex.consigne.fr));
        if (doux) nDoux++; else nRefus++;
        if (ev("lecon.ok") || ev("game.history.length") !== n0 || rouge === doux || son !== (doux ? 0 : 1) || !bon) rates.push(u + " : " + txt);
      }
      T(nom + " : les " + autres.length + " autres coups se refusent, chacun avec sa phrase et son ton", !rates.length, rates[0]);
      for (const u of ex.sol) {
        await poser(e, x, ex); await jouer(u);
        if (ex.suite) for (let k = 1; k < ex.suite.length; k += 2) { await pause(820); await jouer(ex.suite[k]); await pause(40); }
        if (ex.reponse) {
          await pause(900);
          T(nom + " : apres « " + u + " », la reponse " + ex.reponse + " est jouee et la consigne suit", ev("game.history.length") === n0 + 2 && net($("debutStatus").textContent) === net(ex.ensuite.fr), $("debutStatus").textContent);
          ev("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=game.moves().find(y=>{game.makeMove(y);const k=game.isCheckmate();game.undoMove();return k;});if(m)debutEssai(m,ex);})()");
          await pause(40);
        }
        T(nom + " : « " + u + " » reussit, avec son explication", ev("lecon.ok") === true && net($("debutStatus").textContent) === net(ex.apres.fr), $("debutStatus").textContent);
      }
    }
  }
  T("les deux tons ont ete joues", nDoux >= 20 && nRefus > 100, nDoux + " / " + nRefus);

  console.log("--- Chapitre makruk (40), sur le plateau du makruk ---");
  {
    const c = DATA("makruk");
    await ouvrirA(fini(FIN_BASES));
    w.eval(MAKRUK);
    T("makruk.js charge : ouvrirMakruk et fermerMakruk", ev("typeof window.ouvrirMakruk") === "function" && ev("typeof window.fermerMakruk") === "function");
    await entrer("makruk");
    const caseEl = sq => [...$("mkPlateau").children].find(el => (el.getAttribute("aria-label") || "").split(",")[0] === sq);
    const clic = async sq => { caseEl(sq).dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await pause(10); };
    const coupMk = async u => { await clic(u.slice(0, 2)); await clic(u.slice(2, 4)); };
    let nMk = 0;
    for (let e = 0; e < c.etapes.length; e++) for (let x = 0; x < c.etapes[e].exos.length; x++) {
      const ex = c.etapes[e].exos[x], et = c.etapes[e], nom = "makruk " + (e + 1) + "." + (x + 1);
      if (e || x) await pause(50); else await poser(0, 0);
      await pause(30);
      T(nom + " : le plateau du makruk est ouvert, la consigne et le compte", !$("makruk").hidden && net($("mkEtat").textContent) === net(ex.consigne.fr) && /exercice \d sur \d/.test(net($("mkCompte").textContent)) && $("mkSuite").hidden, $("mkCompte").textContent + " | " + $("mkSuite").hidden + " | " + $("mkEtat").textContent);
      T(nom + " : l'introduction de la lecon au premier exercice seulement", net($("mkIntro").textContent) === (x ? "" : net(et.intro.fr)));
      T(nom + " : ni puces, ni Nouvelle partie, ni Reprendre ; l'echiquier du site ne joue pas", $("mkOptions").hidden && w.document.querySelector("#makruk [data-mode]").parentNode.hidden && $("mkNouvelle").hidden && $("mkAnnuler").hidden && ev("legalCache.length") === 0);
      const P = new MK.Partie(ex.fen), L = P.coups();
      const mats = L.filter(m => { P.jouer(m); const k = !P.coups().length && P.enEchec(P.trait); P.annuler(); return k; }).map(MK.uci);
      const rates = [];
      for (const m of L) {
        const u = MK.uci(m); if (ex.sol.includes(u) || (ex.mat && mats.includes(u))) continue;
        const s0 = ev("window.__sons");
        await coupMk(u); nMk++;
        const attendu = ex.faux && (ex.faux[u] || ex.faux["*"]);
        if (net($("mkEtat").textContent) !== net(attendu.fr) || ev("lecon.ok") || !$("mkSuite").hidden || ev("window.__sons") - s0 !== 1) rates.push(u + " : " + $("mkEtat").textContent);
      }
      T(nom + " : les autres coups (" + rates.length + " rates) se refusent avec leur phrase, sans etre joues", !rates.length, rates[0]);
      await coupMk(ex.sol[0]);
      const dernier = x === et.exos.length - 1;
      T(nom + " : « " + ex.sol[0] + " » reussit, avec son explication et le bouton qui continue", ev("lecon.ok") === true && net($("mkEtat").textContent) === net(ex.apres.fr) && !$("mkSuite").hidden && net($("mkSuite").textContent) === (dernier ? "Étape suivante" : "Suivant") && net($("debutStatus").textContent) === net(ex.apres.fr), $("mkEtat").textContent);
      T(nom + " : la lecon est notee faite a son dernier exercice", ev("lecon.faites.includes(" + e + ")") === dernier);
      $("mkSuite").click(); await pause(40);
    }
    T("les coups refuses du makruk ont ete joues", nMk > 40, nMk);
    T("apres la derniere lecon : l'etape du boss, le plateau du makruk se ferme", ev("lecon.e") === c.etapes.length && $("makruk").hidden && !$("leconBoss").classList.contains("hide"));
    T("toutes les lecons du makruk sont faites : son badge", ev("cheminEtat(" + CH.indexOf("makruk") + ").fini") === true);

    console.log("--- Boss du makruk ---");
    $("btnLeconBoss").click(); await pause(60);
    T("le boss ouvre le plateau du makruk, contre l'ordinateur, niveau Facile, les Blancs", !$("makruk").hidden && w.document.querySelector('#makruk [data-mode="ordi"]').getAttribute("aria-pressed") === "true" && w.document.querySelector('#makruk [data-niveau="0"]').getAttribute("aria-pressed") === "true" && w.document.querySelector('#makruk [data-camp="1"]').getAttribute("aria-pressed") === "true" && !$("mkNouvelle").hidden);
    T("une vraie partie depuis le depart", /khun/i.test(caseEl("d1").getAttribute("aria-label")) && /met/i.test(caseEl("e1").getAttribute("aria-label")) && /bia/i.test(caseEl("a3").getAttribute("aria-label")), ["d1", "e1", "a3"].map(s => caseEl(s).getAttribute("aria-label")).join(" | "));
    const i = CH.indexOf("makruk");
    ev("cheminBossCompter(" + i + ",'lose')");
    T("une defaite contre le boss est comptee", ev("cheminEtat(" + i + ").defaites") === 1 && !ev("cheminEtat(" + i + ").boss"));
    ev("cheminBossCompter(" + i + ",'win')");
    $("mkFermer").click(); await pause(60);
    T("gagne puis ferme : le boss est battu, la lecon le dit", ev("cheminEtat(" + i + ").boss") === true && $("makruk").hidden && net($("leconBossFait").textContent) === net(c.boss.gagne.fr), $("leconBossFait").textContent);
    T("le bouton du plateau du makruk dit son nom pendant le chapitre", (ev("lecon.e=0;lecon.x=0;debutCharger();$('btnDebutIndice').textContent") === "Plateau de makruk" || /makruk/i.test($("btnDebutIndice").textContent)), $("btnDebutIndice").textContent);
    ev("fermerMakruk()");
    /* La porte de l'accueil rouvre une partie normale. */
    ev("ouvrirMakruk(document.body)"); await pause(30);
    T("ouvert depuis la porte : une partie normale, les puces reviennent", !w.document.querySelector("#makruk [data-mode]").parentNode.hidden && $("mkSuite").hidden && !$("mkNouvelle").hidden && $("mkIntro").textContent === "");
    ev("fermerMakruk()");
  }

  console.log("--- Boss 39, a la pendule ---");
  {
    const id = "pendule", c = DATA(id), i = CH.indexOf(id);
    await ouvrirA(fini(FIN_BASES)); await entrer(id);
    const avant = ev("tcCat+' '+tcIdx");
    await poser(c.etapes.length, 0);
    $("btnLeconBoss").click(); await pause(300);
    T("la partie se joue en Blitz 5+3, au niveau 2, avec les Blancs, depuis le depart", ev("clock.enabled") === true && ev("clock.w") === 300000 && ev("clock.inc") === 3000 && ev("botLevel") === 2 && ev("myColor") === 0 && ev("gameStartFen") === c.boss.fen, ev("JSON.stringify(clock)"));
    T("pendant la partie, la cadence de Jouer est celle du boss", ev("tcCat+' '+tcIdx") === "blitz 3", ev("tcCat+' '+tcIdx"));
    ev("(function(){game=new Game(gameStartFen);gameUci=[];for(let k=0;k<4;k++){const m=game.moves()[0];gameUci.push(game.uci(m));game.makeMove(m);}resigned=null;resultInfo={kind:'lose',title:'Titre',sub:'Sous-titre'};gameSaved=false;resultDismissed=false;renderResult(true);})()");
    await pause(200);
    T("une defaite contre le boss est comptee, la carte garde sa pendule pour reessayer", ev("cheminEtat(" + i + ").defaites") === 1 && ev("bossCarte&&bossCarte.pendule") === "5+3");
    ev("cheminDepart=false;newGame()"); await pause(100);
    T("la partie neuve suivante reprend la cadence choisie dans Jouer", ev("tcCat+' '+tcIdx") === avant, ev("tcCat+' '+tcIdx") + " / " + avant);
  }

  console.log("--- Boss 41, a la place de Morphy ---");
  {
    const id = "histoire", c = DATA(id);
    await ouvrirA(fini(FIN_BASES)); await entrer(id);
    await poser(c.etapes.length, 0);
    $("btnLeconBoss").click(); await pause(300);
    T("la position de l'Opera, niveau 2, les Blancs, sans pendule", ev("gameStartFen") === c.boss.fen && ev("botLevel") === 2 && ev("myColor") === 0 && ev("clock.enabled") === false, ev("gameStartFen"));
  }
  w.close();
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
