#!/usr/bin/env node
/* Une capture par exercice d'un chapitre de Strategie, sur le site construit,
   a 360 x 820 (2026-12-02) : l'exercice pose, puis reussi ; pour le premier de
   chaque lecon, rien de plus ; les trois reponses (aussi, mieux, faute) sont
   prises une fois par chapitre. Verifie aussi que rien ne deborde.
   Usage, depuis src :  node serveur_local.js 8091   (dans une autre fenetre)
                        node ../design/apprendre/strategie/captures-exercices.js actives [http://localhost:8091] */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const id = process.argv[2], BASE = (process.argv[3] || "http://localhost:8091").replace(/\/$/, "");
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres, num = plan.indexOf(id) + 1;
const DOSSIER = path.join(__dirname, "captures", "chapitre-" + num);
fs.mkdirSync(DOSSIER, { recursive: true });
const chap = require(path.join(SRC, "chemin", id + ".json")), c = {};
for (const x of plan) if (x !== "debut") { const n = require(path.join(SRC, "chemin", x + ".json")).etapes.length; c[x] = { e: n, x: 0, f: Array.from({ length: n + 1 }, (_, k) => k) }; }
const prog = { "chang64:prefs": { anim: false, son: false }, "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
(async () => {
  const b = await ouvrir({ largeur: 360, hauteur: 820 }), attendre = n => b.js("new Promise(r=>setTimeout(r," + n + "))");
  await b.aller(BASE + "/fr/");
  await b.js("localStorage.clear();" + Object.keys(prog).map(k => "localStorage.setItem(" + JSON.stringify(k) + "," + JSON.stringify(JSON.stringify(prog[k])) + ");").join("") + "1");
  await b.aller(BASE + "/fr/"); await attendre(900);
  await b.js("document.getElementById('tab-apprendre').click();1"); await attendre(600);
  await b.capture(path.join(DOSSIER, "0-chemin.png"));
  await b.js("cheminOuvrirChapitre(" + (num - 1) + ",'apprendre');1"); await attendre(900);
  /* Les badges des chapitres poses d'office ne couvrent pas l'exercice. */
  await b.js("(function(){const s=document.createElement('style');s.textContent='#bravo{display:none!important}';document.head.appendChild(s);return 1;})()");
  let ennuis = 0;
  const controle = async nom => {
    const r = JSON.parse(await b.js("JSON.stringify((()=>{const l=document.documentElement.scrollWidth;const d=[];for(const q of ['debutTitre','debutIntro','debutStatus','debutEtape','btnDebutSuite','btnDebutIndice']){const e=document.getElementById(q);if(!e||e.classList.contains('hide'))continue;const x=e.getBoundingClientRect();if(x.width&&(x.right>360.5||x.left<0||e.scrollWidth>e.clientWidth+1))d.push(q);}return{l,d,bas:document.getElementById('debutStatus').getBoundingClientRect().bottom,haut:document.getElementById('debutTitre').getBoundingClientRect().top};})())"));
    if (r.l > 360 || r.d.length) { ennuis++; console.log(nom + " : deborde (" + r.l + " px) " + r.d.join(" ")); }
  };
  const poser = (e, x) => b.js("lecon.e=" + e + ";lecon.x=" + x + ";debutCharger();(document.getElementById('debutTitre').scrollIntoView(),1)");
  const jouer = u => b.js("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===" + JSON.stringify(u) + ");debutEssai(m,ex);return 1;})()");
  const photo = async nom => { await b.js("window.scrollTo(0,0);1"); await attendre(350); await controle(nom); await b.capture(path.join(DOSSIER, nom + ".png")); };
  let fait = {};
  const { Game } = require(path.join(SRC, "engine.js"));
  for (let e = 0; e < chap.etapes.length; e++) for (let x = 0; x < chap.etapes[e].exos.length; x++) {
    const ex = chap.etapes[e].exos[x], nom = (e + 1) + "." + (x + 1);
    await poser(e, x); await photo(nom + "-a-exercice");
    if (ex.aussi.length && !fait.aussi) { fait.aussi = 1; await jouer(ex.aussi[0]); await photo(nom + "-c-bon-coup-aussi"); await poser(e, x); }
    const g = new Game(ex.fen), m = g.moves().map(y => g.uci(y)).find(u => !ex.sol.includes(u) && !ex.aussi.includes(u) && !ex.fautes.includes(u));
    if (m && !fait.mieux) { fait.mieux = 1; await jouer(m); await photo(nom + "-d-il-y-a-mieux"); await poser(e, x); }
    if (ex.fautes.length && !fait.faute) { fait.faute = 1; await jouer(ex.fautes[0]); await attendre(900); await photo(nom + "-e-faute"); await poser(e, x); }
    await jouer(ex.sol[0]);
    if (ex.suite) { await attendre(900); for (let k = 1; k < ex.suite.length; k += 2) { await jouer(ex.suite[k]); await attendre(900); } }
    await attendre(300); await photo(nom + "-b-reussi");
  }
  await poser(chap.etapes.length, 0); await photo("boss");
  console.log(ennuis ? ennuis + " ennui(s)" : "rien ne deborde a 360 px");
  await b.fermer();
})();
