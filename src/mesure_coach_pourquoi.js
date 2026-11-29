/* Mesures a 360 px, dans un vrai navigateur, du coach qui dit pourquoi
   (28/11, pourquoi.js : suites, promotion permise, mat en trois, clouage des
   coups silencieux).

   Usage :  node serveur_local.js 0          (dans une autre fenetre : il dit son port)
            node mesure_coach_pourquoi.js http://localhost:<port> [ecrans] [dossier des captures]
            ecrans : liste separee par des virgules (bloc, sous, exercice), tous par defaut.

   Chaque ecran est mesure dans les 10 langues, a 360 x 740, deux fois : avec
   la police telle quelle, puis elargie (letter-spacing .05em), parce que
   Safari sur iPhone dessine plus large que Chrome. Aucun debordement, aucun
   mot coupe, aucune ligne qui commence par « : ; ! ? ». Les outils de mesure
   sont ceux de mesure_correctifs_2711.js (relus dans ce fichier, pas
   recopies). Captures (francais, police elargie) : design/coach-pourquoi/captures. */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const { LANGUES } = require("./langues/registre.js");
const BASE = (process.argv[2] || "http://localhost:8071").replace(/\/$/, "");
const QUELS = process.argv[3] && process.argv[3] !== "tous" ? process.argv[3].split(",") : null;
const SORTIE = process.argv[4] || path.join(__dirname, "..", "design", "coach-pourquoi", "captures");
const SRC = fs.readFileSync(path.join(__dirname, "mesure_correctifs_2711.js"), "utf8");
const gabarit = brut => Function("return `" + brut + "`")();
const OUTILS = gabarit(SRC.slice(SRC.indexOf("const OUTILS = `") + 16, SRC.indexOf("`;\nconst ELARGIR")));
const ELARGIR = gabarit(SRC.slice(SRC.indexOf("const ELARGIR = `") + 17, SRC.indexOf("`;", SRC.indexOf("const ELARGIR = `"))));
if (!/window\.__m=/.test(OUTILS) || !/letter-spacing/.test(ELARGIR)) throw new Error("outils de mesure introuvables dans mesure_correctifs_2711.js");

/* Depuis le 29/11, pourquoi.js est dans le lot « coach », charge a la demande (lots.js) : on le demande. */
const pret = `(async()=>{if(typeof lotCharger==="function")await lotCharger("coach");for(let i=0;i<40&&!(typeof COACH!=="undefined"&&COACH.clouage);i++)await new Promise(r=>setTimeout(r,100));return typeof COACH!=="undefined"&&!!COACH.clouage})()`;
/* Une partie relue ou le joueur (les Noirs) a cinq fautes, une par nouveau
   cas. La faute du 4e coup est une vraie suite, calculee par le coach ; les
   autres cas sont poses a la main sur des coups legaux de la partie, avec
   les textes les plus longs (suite de trois demi-coups, gain a trois mots). */
const PARTIE = `prefAnnounce='moves';ouvrirPartieGardee({m:'e2e4 e7e5 g1f3 g8f6 f3e5 f6e4 d1e2 e4f6 e5c6 d8e7 c6e7 f8e7',c:'b',t:Date.UTC(2026,10,28,12),k:'o'},'jeu');1`;
const ANALYSE = `(function(){const F={1:{tag:'blunder',loss:900,best:'c7c5'},3:{tag:'blunder',loss:700,best:'b8c6'},5:{tag:'mistake',loss:200,best:'d7d6'},
    7:{tag:'blunder',loss:600,best:'d8e7',rep:'e5c6',pv:['d8e7','e2e4','d7d6'],pvr:['e5c6','f8e7','c6d8','b8c6']},9:{tag:'mistake',loss:150,best:'f8e7'}},P=[];
  for(let i=0;i<12;i++){const f=F[i]||{};P.push({cp:0,cpTrue:0,mate:null,loss:f.loss||0,tag:f.tag||null,best:f.best||gameUci[i],mover:i%2,rep:f.rep||null,pv:f.pv||null,pvr:f.pvr||null});}
  finishAnalysis(P,coachPreparerSansMoteur(P));
  analysis.coach[1]={e:{cas:'mat3_permis',de:'apres',coup:gameUci[2],mieux:'c7c5'},c:null};
  analysis.coach[3]={e:{cas:'promo_permise',de:'apres',coup:gameUci[4],mieux:'b8c6'},c:null};
  analysis.coach[5]={e:{cas:'suite_manquee',de:'avant',coup:gameUci[5],ligne:gameUci.slice(5,8),gagne:{p:1,n:1},perdu:{b:1}},c:null};
  analysis.coach[9]={e:{cas:'mat3_manque',de:'avant',coup:gameUci[9]},c:null};
  coachAfficher();return analysis.coach[7]&&analysis.coach[7].e?analysis.coach[7].e.cas:'rien'})()`;
const EXOS = [
  { fen: "8/4bk2/1p6/1P1RR1pp/p7/1r4PP/5PK1/8 w - - 2 50", type: "gain", n: 1, sol: ["d5d7"], theme: "Quiet move", explain: {} },
  { fen: "6k1/5r2/8/8/8/8/2B5/5RK1 w - - 0 1", type: "gain", n: 1, sol: ["c2b3"], theme: "Quiet move", explain: {} },
  { fen: "4k3/8/4n3/8/8/8/8/R4K2 w - - 0 1", type: "gain", n: 1, sol: ["a1e1"], theme: "Quiet move", explain: {} },
  { fen: "4k3/3rb3/8/8/8/B7/8/R4K2 w - - 0 1", type: "gain", n: 1, sol: ["a1e1"], theme: "Quiet move", explain: {} }
];
const std = sel => async c => [...await c.js(`__m.deborde(${JSON.stringify(sel)})`), ...await c.js(`__m.debuts(${JSON.stringify(sel)})`), ...await c.js(`__m.cesures(${JSON.stringify(sel)})`)];

const ECRANS = {
  /* Le bloc « Le coach » du panneau Revue, avec les cinq nouvelles phrases. */
  bloc: {
    async prepare(c) {
      await c.js(PARTIE);
      const cas = await c.js(ANALYSE);
      await c.attendre(300);
      return cas === "suite_permise" ? [] : ["la suite du 4e coup n'est pas reconnue (" + cas + ")"];
    },
    async controle(c) {
      const pb = await std("#coachBloc")(c);
      const n = await c.js(`document.querySelectorAll("#coachListe .coach-ligne:not(.sans)").length`);
      if (n !== 5) pb.push(n + " lignes expliquees au lieu de 5");
      const acc = await c.js(`[...document.querySelectorAll("#coachListe .coach-ligne span")].filter(s=>/[{}]|undefined/.test(s.textContent)).length`);
      if (acc) pb.push("une phrase a garde une accolade");
      return pb;
    },
    capture: "#coachBloc"
  },
  /* Sous l'echiquier, coup par coup : chacune des cinq phrases. */
  sous: {
    async prepare(c) { await c.js(PARTIE); await c.js(ANALYSE); await c.attendre(200); return []; },
    async controle(c) {
      const pb = [];
      for (const pli of [2, 4, 6, 8, 10]) {
        await c.js(`gotoPly(${pli});1`);
        await c.attendre(150);
        if (!await c.js(`!!document.querySelector("#plyInfo .coach-phrase")`)) pb.push("pli " + pli + " : pas de phrase du coach");
        for (const p of await std("#plyInfo")(c)) pb.push("pli " + pli + " : " + p);
      }
      await c.js(`gotoPly(6);document.getElementById("plyInfo").scrollIntoView({block:"center"});1`);
      return pb;
    },
    capture: "#plyInfo"
  },
  /* L'explication d'un coup silencieux apres l'exercice : quatre temoins. */
  exercice: {
    async prepare(c) {
      await c.js(`setMode('puzzles',{screen:'puzzles'});1`);
      await c.js(`(async()=>{for(let i=0;i<40&&!(puzzle&&puzzle.id);i++)await new Promise(r=>setTimeout(r,150));finishPuzzle(true,t('Correct!'));return 1})()`);
      await c.attendre(300);
      /* Une medaille peut s'annoncer par-dessus : on la ferme pour la capture. */
      for (let k = 0; k < 4; k++) {
        await c.js(`(function(){try{const b=document.getElementById("bravo");if(b&&!b.hidden&&typeof bravoFermer==="function")bravoFermer();}catch(e){}return 1})()`);
        await c.attendre(350);
      }
      await c.js(`(function(){const b=document.getElementById("bravo");if(b)b.style.display="none";document.querySelectorAll(".bravo-fond,.bravo-voile").forEach(e=>e.style.display="none");return 1})()`);
      return [];
    },
    async controle(c) {
      const pb = [];
      for (let i = 0; i < EXOS.length; i++) {
        const s = await c.js(`(function(){const s=explainSentence(${JSON.stringify(EXOS[i])});document.getElementById("exExplain").textContent=s;return s})()`);
        await c.attendre(150);
        if (!s || /[{}]|undefined/.test(s)) pb.push("temoin " + (i + 1) + " : phrase vide ou a accolade");
        if (await c.js(`explainSentence(${JSON.stringify(EXOS[i])}).indexOf(t("Yet it is the strongest move on the board."))>=0`)) pb.push("temoin " + (i + 1) + " : le clouage n'est pas dit");
        for (const p of await std("#exExplain")(c)) pb.push("temoin " + (i + 1) + " : " + p);
      }
      await c.js(`(function(){document.getElementById("exExplain").textContent=explainSentence(${JSON.stringify(EXOS[0])});return 1})()`);
      await c.attendre(150);
      return pb;
    },
    capture: "#exExplain"
  }
};

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const c = await ouvrir({ largeur: 360, hauteur: 740, pause: 300 });
  const pb = [];
  for (const nom of QUELS || Object.keys(ECRANS)) {
    const E = ECRANS[nom];
    if (!E) { pb.push("ecran inconnu : " + nom); continue; }
    for (const lg of LANGUES) {
      const l = lg.code, url = BASE + lg.accueil;
      for (const elargi of [false, true]) {
        const ou = nom + " " + l + (elargi ? " (elargie) : " : " : ");
        await c.aller(url);
        await c.js(`localStorage.clear();localStorage.setItem("chang64:lang",${JSON.stringify(l)});1`);
        await c.aller(url);
        await c.attendre(700);
        if (!await c.js(pret)) { pb.push(ou + "pourquoi.js ne s'est pas charge"); continue; }
        await c.js(OUTILS);
        if (elargi) await c.js(ELARGIR);
        for (const p of await E.prepare(c, l)) pb.push(ou + p);
        await c.js(OUTILS);
        for (const p of await E.controle(c, l)) pb.push(ou + p);
        if (elargi && l === "fr") {
          await c.js(`(function(){const e=document.querySelector(${JSON.stringify(E.capture)});if(e)e.scrollIntoView({block:'center'});return 1})()`);
          await c.attendre(300);
          await c.capture(path.join(SORTIE, nom + "-" + l + ".png"));
        }
      }
    }
    console.log("ecran " + nom + " mesure");
  }
  await c.fermer();
  console.log(pb.length ? pb.join("\n") : "Aucun probleme.");
  console.log("\n" + pb.length + " probleme(s).");
  process.exit(pb.length ? 1 : 0);
})();
