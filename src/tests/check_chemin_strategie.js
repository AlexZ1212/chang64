/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_strategie.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Section Strategie d'Apprendre (chapitres 14 a 16, 2026-12-02, decisions
   d'Alexandre au QCM, « A partout »), jouee dans la page :
   - l'idee de la lecon et le coup « aussi bon » reussissent l'exercice, avec
     leur phrase ;
   - un coup moins bon se refuse en douceur : ni rouge, ni son d'erreur, ni
     secousse, la position ne bouge pas, on reessaie ;
   - seule une vraie faute garde le message d'erreur ;
   - la suite d'une idee se refuse en douceur aussi ;
   - rien n'attend Stockfish : tout coup a sa reponse tout de suite ;
   - chaque chapitre reste ferme tant que le precedent n'est pas fini, boss
     battu ; les trois exceptions de toujours sont gardees. */
const { ouvrir } = require("./outils/page_langue.js");
const { Game } = require("../engine.js");
const PLAN = require("../chemin/plan.json");
const CH = PLAN.chapitres, IDS = ["actives", "echanges", "planifier"].filter(id => CH.includes(id));
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s).replace(/[  ]/g, " ");
const fini = n => {
  const c = {};
  for (let i = 1; i < n; i++) { const k = require("../chemin/" + CH[i] + ".json").etapes.length; c[CH[i]] = { e: k, x: 0, f: Array.from({ length: k + 1 }, (_, j) => j) }; }
  return { "chang64:debut": { e: 6, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
};
const avec = o => ({ fetch: true, avant(w) { for (const k in o) w.localStorage.setItem(k, JSON.stringify(o[k])); } });

(async () => {
  let w, $, ev;
  const ouvrirA = async id => {
    if (w) w.close();
    w = await ouvrir("fr", avec(fini(CH.indexOf(id))));
    $ = x => w.document.getElementById(x); ev = s => w.eval(s);
    ev("window.__sons=0;SON.erreur=function(){window.__sons++;};");
  };
  const AUSSI = "Bon coup aussi, presque aussi fort.";
  const jouer = async u => { w.__u = u; ev("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===window.__u);if(m)debutEssai(m,ex);})()"); await pause(20); };
  let nAussi = 0, nMieux = 0, nFautes = 0;
  for (const id of IDS) {
    const c = require("../chemin/" + id + ".json");
    console.log("--- Chapitre « " + c.titre.fr + " » ---");
    await ouvrirA(id);
    ev("cheminOuvrirChapitre(" + CH.indexOf(id) + ",'apprendre')");
    for (let i = 0; i < 60 && ev("leconCh") !== id; i++) await pause(50);
    await pause(200);
    for (let e = 0; e < c.etapes.length; e++) for (let x = 0; x < c.etapes[e].exos.length; x++) {
      const ex = c.etapes[e].exos[x], nom = (14 + IDS.indexOf(id)) + "." + (e + 1) + "." + (x + 1);
      const poser = () => ev("lecon.e=" + e + ";lecon.x=" + x + ";debutCharger()");
      poser();
      const legaux = new Game(ex.fen), tous = legaux.moves().map(m => legaux.uci(m));
      T(nom + " : la page a les memes coups releves que le fichier", ev("JSON.stringify([leconEtapes()[lecon.e].exos[lecon.x].aussi,leconEtapes()[lecon.e].exos[lecon.x].fautes])") === JSON.stringify([ex.aussi, ex.fautes]));
      const mieux = tous.filter(u => !ex.sol.includes(u) && !ex.aussi.includes(u) && !ex.fautes.includes(u)), rates = [];
      const n0 = ev("window.__sons");
      for (const u of mieux) {
        await jouer(u); nMieux++;
        const txt = net($("debutStatus").textContent);
        if (ev("lecon.ok") || ev("game.history.length") || !txt.startsWith("Ce coup se joue, mais il y a mieux") && !/mieux/.test(txt.split(".")[0]) || !txt.endsWith(net(ex.mieux.fr)) || /lose|win/.test($("debutStatus").className) || ev("Object.values(marks).includes('bad')") || ev("boardEl.classList.contains('shake')")) rates.push(u + " : " + txt);
      }
      T(nom + " : les " + mieux.length + " coups moins bons se refusent en douceur, avec leur phrase", !rates.length, rates[0]);
      T(nom + " : aucun son d'erreur pour un coup moins bon", ev("window.__sons") === n0);
      if (ex.fautes.length) {
        await jouer(ex.fautes[0]); nFautes++;
        T(nom + " : une vraie faute garde le message d'erreur", $("debutStatus").classList.contains("lose") && ev("window.__sons") === n0 + 1 && ev("lecon.ok") === false && ev("game.history.length") === 0, $("debutStatus").textContent);
        ev("boardEl.classList.remove('shake')");
      }
      for (const u of ex.aussi) {
        poser(); await jouer(u); nAussi++;
        T(nom + " : « " + u + " » est accepte, avec l'idee en une phrase", ev("lecon.ok") === true && $("debutStatus").classList.contains("win") && net($("debutStatus").textContent) === net(AUSSI + " " + ex.idee.fr) && !$("btnDebutSuite").classList.contains("hide"), $("debutStatus").textContent);
      }
      for (const u of ex.sol) {
        poser(); await jouer(u);
        if (ex.suite) {
          await pause(820);
          const suite = ex.suite[1], n = ev("game.history.length");
          const autre = ev("(function(){const m=legalCache.find(x=>game.uci(x)!==" + JSON.stringify(suite) + ");return m?game.uci(m):''})()"), s0 = ev("window.__sons");
          await jouer(autre);
          T(nom + " : dans la suite, un autre coup se refuse en douceur", ev("game.history.length") === n && ev("lecon.ok") === false && !$("debutStatus").classList.contains("lose") && ev("window.__sons") === s0, $("debutStatus").textContent);
          for (let k = 1; k < ex.suite.length; k += 2) { await jouer(ex.suite[k]); await pause(k + 1 < ex.suite.length ? 820 : 40); }
        }
        T(nom + " : l'idee « " + u + " » est acceptee, avec son explication", ev("lecon.ok") === true && net($("debutStatus").textContent) === net(ex.apres.fr), $("debutStatus").textContent);
      }
    }
  }
  console.log("  (" + nAussi + " bons coups aussi, " + nMieux + " coups moins bons, " + nFautes + " fautes joues)");
  T("les trois reponses ont ete jouees", nAussi > 0 && nMieux > 0 && nFautes > 0);
  w.close();

  console.log("--- L'ouverture : le chapitre precedent d'abord ---");
  for (const id of IDS) {
    const i = CH.indexOf(id), num = i + 1, prec = CH[i - 1], k = require("../chemin/" + prec + ".json").etapes.length;
    const etat = async (nom, modif, attendu, dit) => {
      const p = fini(i); modif(p["chang64:chemin"]);
      w = await ouvrir("fr", avec(p));
      w.document.getElementById("tab-apprendre").click(); await pause(500);
      const b = w.document.querySelector('.ap-chap[data-ch="' + id + '"]');
      const vu = w.eval("cheminOuvert(" + i + ")");
      T("chapitre " + num + " " + (attendu ? "ouvert" : "ferme") + " : " + nom, vu === attendu && b.classList.contains("verrou") === !attendu && (!dit || dit.test(net(b.textContent))), vu + " / " + net(b.textContent));
      if (!attendu) { b.click(); await pause(200); T("chapitre " + num + " : le toucher n'ouvre rien", w.eval("mode") === "apprendre"); }
      w.close();
    };
    await etat("le " + i + " a une lecon en moins", ch => { ch.c[prec].f = [0, 1, 2, 3, k]; }, false, new RegExp("une fois le chapitre " + i + " fini"));
    await etat("les lecons du " + i + " finies, boss pas battu", ch => { ch.c[prec].f = [0, 1, 2, 3, 4]; }, false, new RegExp("Bats le boss du chapitre " + i));
    await etat("deux defaites contre le boss ne suffisent pas", ch => { ch.c[prec].f = [0, 1, 2, 3, 4]; ch.c[prec].b = 2; }, false);
    await etat("lecons finies et boss battu", () => {}, true);
    await etat("exception : trois defaites contre le boss", ch => { ch.c[prec].f = [0, 1, 2, 3, 4]; ch.c[prec].b = 3; }, true);
    await etat("exception : deja ouvert avant", ch => { ch.c[prec].f = [0]; ch.o = [id]; }, true);
    await etat("exception : le test de placement s'arrete aux bases, il n'ouvre pas ce chapitre", ch => { ch.c = {}; ch.p = { t: 1, n: 19, q: 19, e: "fin" }; }, false);
  }
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
