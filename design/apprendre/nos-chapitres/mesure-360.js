#!/usr/bin/env node
/* Mesure des trois chapitres d Autour de l echiquier a 360 x 780 dans les 10 langues
   (2026-12-05) : chaque exercice pose, refuse, reussi, et le boss ; au chapitre 40,
   le plateau du makruk ouvert sur chaque lecon. Rien ne doit depasser ni etre coupe.
   Usage, le site construit etant servi sur le port 8066 :
   node ../design/apprendre/nos-chapitres/mesure-360.js [dossier des captures] [fr,en] */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const { CODES } = require(path.join(SRC, "langues", "registre.js"));
const DOS = process.argv[2], BASE = "http://localhost:8066";
const plan = require(path.join(SRC, "chemin", "plan.json")).chapitres, c = {};
for (const x of plan) if (x !== "debut") { const n = require(path.join(SRC, "chemin", x + ".json")).etapes.length; c[x] = { e: n, x: 0, f: Array.from({ length: n + 1 }, (_, k) => k) }; }
const prog = { "chang64:prefs": { anim: false, son: false }, "chang64:debut": { e: 0, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
(async () => {
  const b = await ouvrir({ largeur: 360, hauteur: 780 }), attendre = n => b.js("new Promise(r=>setTimeout(r," + n + "))");
  let ennuis = 0, vus = 0;
  for (const l of (process.argv[3] ? process.argv[3].split(",") : CODES)) {
    const url = BASE + (l === "en" ? "/" : "/" + l + "/");
    await b.aller(url);
    await b.js("localStorage.clear();" + Object.keys(prog).map(k => "localStorage.setItem(" + JSON.stringify(k) + "," + JSON.stringify(JSON.stringify(prog[k])) + ");").join("") + "1");
    await b.aller(url); await attendre(900);
    await b.js("(function(){const s=document.createElement('style');s.textContent='#bravo{display:none!important}';document.head.appendChild(s);return 1;})()");
    const controle = async nom => {
      vus++;
      const r = JSON.parse(await b.js("JSON.stringify((()=>{const d=[];for(const e of document.querySelectorAll('#pane-debut *, #pane-apprendre *, #debutTitre, #debutIntro, #debutStatus, #makruk:not([hidden]) .mk-panneau *')){if(!e.offsetWidth||e.closest('svg')||e.closest('#board'))continue;const x=e.getBoundingClientRect();if(e.children.length===0&&e.textContent.trim()&&(x.right>360.5||x.left<-.5||(getComputedStyle(e).overflow!=='visible'&&e.scrollWidth>e.clientWidth+1)))d.push((e.id||e.className)+':'+e.textContent.slice(0,30));}return{l:document.documentElement.scrollWidth,d};})())"));
      if (r.l > 360 || r.d.length) { ennuis++; console.log(l + " " + nom + " : " + r.l + " px " + r.d.slice(0, 3).join(" ; ")); }
    };
    await b.js("document.getElementById('tab-apprendre').click();1"); await attendre(700); await controle("chemin");
    if (DOS) await b.capture(path.join(DOS, "chemin-" + l + ".png"));
    for (const id of ["pendule", "makruk", "histoire"]) {
      const chap = require(path.join(SRC, "chemin", id + ".json"));
      await b.js("cheminOuvrirChapitre(" + plan.indexOf(id) + ",'apprendre');1"); await attendre(700);
      const jouer = u => b.js("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.find(x=>game.uci(x)===" + JSON.stringify(u) + ");debutEssai(m,ex);return 1;})()");
      const poser = async (e, x) => { await b.js("lecon.e=" + e + ";lecon.x=" + x + ";debutCharger();1"); const et = chap.etapes[e]; if (et && et.exos[x] && et.exos[x].avant) await attendre(720); };
      for (let e = 0; e < chap.etapes.length; e++) for (let x = 0; x < chap.etapes[e].exos.length; x++) {
        const ex = chap.etapes[e].exos[x], nom = id + " " + (e + 1) + "." + (x + 1);
        if (chap.makruk) {
          /* Le plateau du makruk, ouvert par la lecon ; le coup se joue a la souris. */
          await poser(e, x); await attendre(e || x ? 200 : 1500); await controle(nom + " pose");
          if (DOS && e === 1 && x === 0) await b.capture(path.join(DOS, "exercice-" + id + "-" + l + ".png"));
          const clic = q => "[...document.getElementById('mkPlateau').children].find(el=>(el.getAttribute('aria-label')||'').split(',')[0]==='" + q + "').dispatchEvent(new MouseEvent('click',{bubbles:true}));";
          await b.js("(function(){" + clic(ex.sol[0].slice(0, 2)) + clic(ex.sol[0].slice(2, 4)) + "return 1;})()"); await attendre(80); await controle(nom + " reussi");
          if (DOS && e === 1 && x === 0) await b.capture(path.join(DOS, "reussi-" + id + "-" + l + ".png"));
          continue;
        }
        await poser(e, x); await attendre(60); await controle(nom + " pose");
        if (DOS && e === 1 && x === 0) { await b.js("window.scrollTo(0,0);1"); await b.capture(path.join(DOS, "exercice-" + id + "-" + l + ".png")); }
        const m = await b.js("(function(){const ex=leconEtapes()[lecon.e].exos[lecon.x];const m=legalCache.map(x=>game.uci(x)).find(u=>!ex.sol.includes(u)&&!(ex.aussi||[]).includes(u));return m||'';})()");
        if (m) { await jouer(m); await attendre(40); await controle(nom + " refuse"); }
        if ((ex.aussi || []).length) { await poser(e, x); await jouer(ex.aussi[0]); await attendre(40); await controle(nom + " aussi"); if (DOS) await b.capture(path.join(DOS, "aussi-" + id + "-" + l + ".png")); }
        await poser(e, x); await jouer(ex.sol[0]);
        if (ex.suite) { await attendre(850); for (let k = 1; k < ex.suite.length; k += 2) { await jouer(ex.suite[k]); await attendre(850); } }
        await attendre(40); await controle(nom + " reussi");
      }
      await poser(chap.etapes.length, 0); await attendre(150); await controle(id + " boss");
      if (DOS) await b.capture(path.join(DOS, "boss-" + id + "-" + l + ".png"));
    }
  }
  console.log(vus + " ecrans, " + (ennuis ? ennuis + " ennui(s)" : "rien ne deborde a 360 px"));
  await b.fermer();
})();
