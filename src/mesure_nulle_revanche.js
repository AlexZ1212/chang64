/* Mesures, dans un vrai navigateur, de la nulle et de la revanche d'une partie
   en direct (2026-12-01, choix d'Alexandre).

   Usage :  node serveur_local.js 0          (dans une autre fenetre : il dit son port)
            node mesure_nulle_revanche.js http://localhost:<port> [dossier des captures]

   Une partie en direct simulee (pas de serveur des parties), dans les 10
   langues, a 360 x 740 et 768 x 1024, police telle quelle puis elargie :
   - nulle proposee : la rangee « X propose la nulle. [Accepter] [Refuser] »
     est sous la pendule de l'adversaire, entiere a l'ecran sans defiler,
     sans debordement ni mot coupe ;
   - fin de partie, revanche demandee par l'adversaire : « X veut une
     revanche. » dans la fenetre de fin, au-dessus des boutons, a l'ecran ;
     puis proposee par moi, adversaire parti, refusee ;
   - partie contre l'ordinateur : ni la rangee ni la ligne de revanche.
   Outils de mesure : ceux de mesure_correctifs_2711.js (relus, pas recopies). */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const { LANGUES } = require("./langues/registre.js");
const BASE = (process.argv[2] || "http://localhost:8071").replace(/\/$/, "");
const SORTIE = process.argv[3] || path.join(__dirname, "..", "design", "petits-defauts", "nulle-revanche");
const SRC = fs.readFileSync(path.join(__dirname, "mesure_correctifs_2711.js"), "utf8");
const gabarit = brut => Function("return `" + brut + "`")();
const OUTILS = gabarit(SRC.slice(SRC.indexOf("const OUTILS = `") + 16, SRC.indexOf("`;\nconst ELARGIR")));
const ELARGIR = gabarit(SRC.slice(SRC.indexOf("const ELARGIR = `") + 17, SRC.indexOf("`;", SRC.indexOf("const ELARGIR = `"))));
if (!/window\.__m=/.test(OUTILS) || !/letter-spacing/.test(ELARGIR)) throw new Error("outils de mesure introuvables dans mesure_correctifs_2711.js");
const MEMBRE = `localStorage.setItem("chang64:compte",JSON.stringify({pseudo:"Moi",cle:"moi",version:1,dev:"abc123",n:0,sync:0}));` +
  `localStorage.setItem("chang64:progress",JSON.stringify({level:2,solved:20,best:4,rating:850,days:2,badges:["jeu_victoire","day_1","jeu_premier_coup"]}));`;
const COUPS = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "d2d3", "f8c5"];
/* Une partie en direct posee a la main ; rev et la decrivent la revanche. */
const ETAT = (phase, rev, la) => `(function(){if(typeof bravoFile!=="undefined")bravoFile=[];if(typeof bravoFermer==="function")bravoFermer();
  directJeu=new Game();directSan=[];
  for(const u of ${JSON.stringify(COUPS)}){const m=directJeu.moves().find(x=>directJeu.uci(x)===u);directSan.push(directJeu.san(m));directJeu.makeMove(m);}
  setMode("friend");directId="aaaaaaaaaaaa";directF=null;resultDismissed=false;
  directE={phase:"${phase}",moi:"b",cad:[600,5],coups:${JSON.stringify(COUPS)},id:"aaaaaaaaaaaa",n:1,la:${la},rev:${rev},b:"Moi",nr:"Lea",nulle:"${phase === "jeu" ? "n" : ""}",tb:540000,tn:551000,fin:${phase === "fin" ? '{r:"0-1",m:"abandon"}' : "null"}};
  directMontrer();window.scrollTo(0,0);return 1})()`;
const dedans = sel => `(function(){const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.classList.contains("hide")||!e.getClientRects().length)return "absent";const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1?"ok":"hors de l'ecran ("+Math.round(r.top)+" a "+Math.round(r.bottom)+" pour "+innerHeight+")"})()`;

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const c = await ouvrir({ largeur: 360, hauteur: 740, pause: 300 });
  const pb = [];
  let n = 0;
  for (const [L, H] of [[360, 740], [768, 1024]]) for (const lg of LANGUES) for (const elargi of [false, true]) {
    const l = lg.code, url = BASE + lg.accueil;
    const dire = (ecran, liste) => { n++; for (const p of liste) pb.push(l + " " + L + (elargi ? " (elargie) " : " ") + ecran + " : " + p); };
    await c.taille(L, H);
    await c.aller(url);
    await c.js(`localStorage.clear();localStorage.setItem("chang64:lang",${JSON.stringify(l)});${MEMBRE}1`);
    await c.aller(url); await c.attendre(900);
    await c.js(OUTILS);
    if (elargi) await c.js(ELARGIR);
    /* 1. Nulle proposee. */
    await c.js(ETAT("jeu", "{b:false,n:false}", "{b:true,n:true}")); await c.attendre(400); await c.js(OUTILS);
    {
      const p = [...await c.js(`__m.deborde("#directNulleRangee")`), ...await c.js(`__m.cesures("#directNulleRangee")`), ...await c.js(`__m.debuts("#directNulleRangee")`)];
      const v = await c.js(dedans("#directNulleRangee")); if (v !== "ok") p.push("rangee de nulle " + v);
      const sous = await c.js(`(function(){const a=document.getElementById("clockTop").getBoundingClientRect(),b=document.getElementById("directNulleRangee").getBoundingClientRect(),q=document.getElementById("board").getBoundingClientRect();return b.top>=a.bottom-1&&b.bottom<=q.top+1})()`);
      if (!sous) p.push("la rangee n'est pas entre la pendule de l'adversaire et l'echiquier");
      const txt = await c.js(`document.getElementById("directNulleTexte").textContent`);
      if (!/Lea/.test(txt)) p.push("texte sans le nom : « " + txt + " »");
      dire("nulle", p);
      if ((l === "fr" || l === "de" || l === "ru") && elargi) await c.capture(path.join(SORTIE, "nulle-" + l + "-" + L + ".png"));
    }
    /* 2. Fin, revanche demandee par l'adversaire, puis par moi, puis adversaire parti. */
    for (const [nom, rev, la, attendu] of [["revanche demandee", "{b:false,n:true}", "{b:true,n:true}", "Lea"], ["revanche envoyee", "{b:true,n:false}", "{b:true,n:true}", ""], ["adversaire parti", "{b:true,n:false}", "{b:true,n:false}", "Lea"], ["revanche refusee", "{b:false,n:false},revNon:'n'", "{b:true,n:true}", "Lea"]]) {
      await c.js(ETAT("fin", rev, la)); await c.attendre(1500);
      /* Un badge gagne en fin de partie s'ouvre par-dessus : on le ferme. */
      await c.js(`(function(){if(typeof bravoFile!=="undefined")bravoFile=[];if(typeof bravoFermer==="function")bravoFermer();return 1})()`); await c.attendre(500); await c.js(OUTILS);
      const p = [...await c.js(`__m.deborde("#resultBanner .result-card")`), ...await c.js(`__m.cesures("#resultRevanche")`), ...await c.js(`__m.debuts("#resultRevanche")`)];
      const v = await c.js(dedans("#resultRevanche")); if (v !== "ok") p.push("ligne de revanche " + v);
      const ordre = await c.js(`(function(){const a=document.getElementById("resultRevanche"),b=["resultRevancheOui","resultNew","resultAnalyse"].map(x=>document.getElementById(x)).find(x=>x.getClientRects().length);return !!(a&&b)&&a.getBoundingClientRect().bottom<=b.getBoundingClientRect().top+1})()`);
      if (!ordre) p.push("la ligne n'est pas au-dessus de Revanche");
      const txt = await c.js(`document.getElementById("resultRevanche").textContent`);
      if (attendu && !txt.includes(attendu)) p.push("texte sans le nom : « " + txt + " »");
      if (await c.js(`!document.getElementById("directNulleRangee").classList.contains("hide")`)) p.push("la rangee de nulle reste affichee en fin de partie");
      for (const q of await c.js(`__m.cesures("#resultBanner .btn")`)) p.push(q);
      dire(nom, p);
      if (nom === "revanche demandee" && (l === "fr" || l === "de" || l === "ru") && elargi) await c.capture(path.join(SORTIE, "revanche-" + l + "-" + L + ".png"));
    }
    /* 3. Ailleurs : contre l'ordinateur, rien de tout ca. */
    await c.js(`directQuitter(true);setMode("play");1`); await c.attendre(300);
    const rien = await c.js(`document.getElementById("directNulleRangee").classList.contains("hide")&&document.getElementById("resultRevanche").classList.contains("hide")`);
    dire("contre l'ordinateur", rien ? [] : ["la rangee ou la ligne de revanche reste visible"]);
  }
  await c.fermer();
  for (const p of pb) console.log("  " + p);
  const fautes = new Set(pb.map(p => p.split(" : ")[0])).size;
  console.log("\n" + n + " ecrans mesures, captures dans " + SORTIE);
  console.log((n - fautes) + " OK, " + fautes + " FAIL");
  process.exit(pb.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
