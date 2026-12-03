#!/usr/bin/env node
/* Les deux boss d'Ouvertures joues en entier dans Chrome (2026-12-03) : le boss
   est celui du site (niveau 3), le joueur est Stockfish. Une victoire, une nulle
   (le joueur vise l'egalite), trois defaites (le joueur joue le pire coup).
   Usage, le site etant servi sur le port 8064 :
   node ../design/apprendre/ouvertures/boss-joues.js <dossier des captures> */
const path = require("path");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const { Game } = require(path.join(SRC, "engine.js"));
const DOS = process.argv[2], U = "http://localhost:8064/fr/";
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres;
const J = x => JSON.stringify(x);
(async () => {
  const b = await ouvrir({ largeur: 1280, hauteur: 900, echelle: 1 }), dodo = n => new Promise(r => setTimeout(r, n));
  const sf = await require(path.join(SRC, "tests", "outils", "stockfish_node.js")).ouvrir("ouv");
  let vues = {};
  const choix = async (fen, but) => {
    if (but === "win") return (await sf.evaluer(fen, 11)).best;
    const L = await sf.coups(Game, fen, 5);
    if (but === "lose") return L[L.length - 1].uci;
    /* Nulle : le joueur prend l'avantage, puis revient aux memes positions sans mater, jusqu'a la repetition. */
    if (L[0].cp < 400) { const u = (await sf.evaluer(fen, 11)).best; return u; }
    const cle = x => x.split(" ").slice(0, 4).join(" "), suite = u => { const g = new Game(fen); g.makeMove(g.moves().find(x => g.uci(x) === u)); return cle(g.fen()); };
    const g0 = new Game(fen), calme = u => { const m = g0.moves().find(x => g0.uci(x) === u); return !m.captured && !m.promo && !/[pP]/.test(fen.split(" ")[0] && g0.san(m)[0] >= "a" && g0.san(m)[0] <= "h" ? "p" : ""); };
    const bons = L.filter(x => x.cp >= 250 && x.mate !== 1 && calme(x.uci));
    if (!bons.length) return L[0].mate === 1 && L[1] ? L[1].uci : L[0].uci;
    for (const x of bons) x.v = vues[suite(x.uci)] || 0;
    bons.sort((x, y) => y.v - x.v || y.cp - x.cp);
    const k = suite(bons[0].uci); vues[k] = (vues[k] || 0) + 1;
    return bons[0].uci;
  };
  let ennuis = 0;
  for (const id of ["blancs", "noirs"]) {
    const i = plan.indexOf(id), B = require(path.join(SRC, "chemin", id + ".json")).boss, noir = id === "noirs";
    const c = {};
    for (const x of plan.slice(1, i + 1)) { const n = require(path.join(SRC, "chemin", x + ".json")).etapes.length; c[x] = { e: n, x: 0, f: Array.from({ length: n + (x === id ? 0 : 1) }, (_, k) => k) }; }
    const prog = { "chang64:prefs": { anim: false, son: false }, "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
    await b.aller(U); await b.js("localStorage.clear();" + Object.keys(prog).map(k => "localStorage.setItem(" + J(k) + "," + J(J(prog[k])) + ");").join("") + "1");
    await b.aller(U); await dodo(1500);
    await b.js("(function(){const s=document.createElement('style');s.textContent='#bravo{display:none!important}';document.head.appendChild(s);return 1;})()");
    for (const but of (process.argv[3] || "draw,lose,lose,lose,win").split(",")) {
      const t0 = Date.now(); vues = {};
      await b.js("cheminOuvrirChapitre(" + i + ",'apprendre');1"); await dodo(900);
      await b.js("lecon.e=leconEtapes().length-1;lecon.x=0;debutCharger();1"); await dodo(300);
      await b.js("document.getElementById('btnLeconBoss').click();1"); await dodo(500);
      const dep = await b.js("JSON.stringify([myColor,flipped,botLevel,clock.enabled,mode])");
      let etat, coups = 0;
      for (;;) {
        for (;;) {
          etat = JSON.parse(await b.js("JSON.stringify({f:game.fen(),t:game.turn===myColor,o:!!resultInfo,n:game.history.length,b:!!busy,fini:gameOver()})"));
          if (etat.fini || etat.o && etat.n > 8 || (etat.t && !etat.b)) break;
          await dodo(60);
        }
        if (etat.fini || coups > 220) break;
        const u = await choix(etat.f, but);
        await b.js("(function(){const m=game.moves().find(x=>game.uci(x)===" + J(u) + ");playUser(m);return 1;})()");
        coups++; await dodo(60);
      }
      for (let k = 0; k < 60; k++) { if (await b.js("!document.getElementById('resultBanner').classList.contains('hide')")) break; await dodo(100); }
      await dodo(300);
      const r = JSON.parse(await b.js("JSON.stringify({k:resultInfo&&resultInfo.kind,t:document.getElementById('resultTitle').textContent,s:document.getElementById('resultSub').textContent,n:document.getElementById('resultNew').textContent,d:cheminEtat(" + i + ").defaites,b:cheminEtat(" + i + ").boss,suite:" + i + "+1<CHEMIN_PLAN.length?cheminOuvert(" + i + "+1):null,f:flipped,v:document.querySelector('.resultat-texte')&&document.querySelector('.resultat-texte').textContent})"));
      if (DOS) await b.capture(path.join(DOS, "fin-" + id + "-" + but + ".png"));
      const bien = r.k === but && r.f === noir; if (!bien) ennuis++;
      console.log((bien ? "OK    " : "AUTRE ") + id + " " + dep + " but " + but + " : " + r.k + " en " + coups + " coups, " + Math.round((Date.now() - t0) / 1000) + " s | " + [r.t, r.s, r.n].join(" / ") + " | defaites " + r.d + ", boss battu " + r.b + ", suite ouverte " + r.suite + (r.k !== but ? " | " + etat.f : ""));
    }
  }
  console.log(ennuis ? ennuis + " partie(s) sans l'issue voulue" : "toutes les issues obtenues");
  sf.fermer(); await b.fermer(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
