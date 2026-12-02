/* Mesures, dans un vrai navigateur, du chantier 14 (petits defauts, 01/12).

   Usage :  node serveur_local.js 0          (dans une autre fenetre : il dit son port)
            node mesure_petits_defauts.js http://localhost:<port> [avant] [dossier des captures]

   Dans les 10 langues, a 360 x 740, police telle quelle puis elargie
   (letter-spacing .05em : Safari sur iPhone dessine plus large que Chrome) :
   - Nouveautes : TOUTES les entrees ; aucun mot coupe en fin de ligne, en
     particulier sur son tiret (de « QR-Code », ru « по-русски », id
     « teka-teki »), aucun debordement ;
   - Statistiques d'un membre sans exercice reussi : la phrase du graphique
     vide (« Solve a few puzzles to see your progress here. ») tient dans
     son cadre.
   « avant » remet l'ancien comportement dans la page (mots a tiret libres,
   phrase du graphique sur une seule ligne) : pour les captures d'avant.
   Outils de mesure : ceux de mesure_correctifs_2711.js (relus, pas recopies). */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const { LANGUES } = require("./langues/registre.js");
const BASE = (process.argv[2] || "http://localhost:8071").replace(/\/$/, "");
const AVANT = process.argv[3] === "avant";
const SORTIE = process.argv[4] || path.join(__dirname, "..", "design", "petits-defauts", AVANT ? "avant" : "apres");
const SRC = fs.readFileSync(path.join(__dirname, "mesure_correctifs_2711.js"), "utf8");
const gabarit = brut => Function("return `" + brut + "`")();
const OUTILS = gabarit(SRC.slice(SRC.indexOf("const OUTILS = `") + 16, SRC.indexOf("`;\nconst ELARGIR")));
const ELARGIR = gabarit(SRC.slice(SRC.indexOf("const ELARGIR = `") + 17, SRC.indexOf("`;", SRC.indexOf("const ELARGIR = `"))));
if (!/window\.__m=/.test(OUTILS) || !/letter-spacing/.test(ELARGIR)) throw new Error("outils de mesure introuvables dans mesure_correctifs_2711.js");
const MEMBRE = `localStorage.setItem("chang64:compte",JSON.stringify({pseudo:"Moi",cle:"moi",version:1,dev:"abc123",n:0,sync:0}));` +
  `localStorage.setItem("chang64:progress",JSON.stringify({level:2,solved:0,best:0,rating:800,days:1}));`;
/* L'ancien comportement : les mots a tiret redeviennent libres ; la phrase
   du graphique vide revient sur une ligne (le texte complet dans <text>). */
const REMETTRE_AVANT = `(function(){let s=document.getElementById("__avant");if(!s){s=document.createElement("style");s.id="__avant";document.head.appendChild(s);}s.textContent=".menu-nouveaute .sans-coupure{white-space:normal!important}";` +
  `const x=document.querySelector("#menuJoursGraph svg text");if(x&&x.querySelector("tspan")){x.textContent=[...x.querySelectorAll("tspan")].map(t=>t.textContent).join(" ");x.setAttribute("y","35");}return 1})()`;
/* La phrase du graphique vide : chaque ligne (tspan, ou le text entier) dans le cadre du SVG. */
const GRAPHE = `(function(){const pb=[],g=document.querySelector("#menuJoursGraph svg");if(!g)return ["graphique absent"];const k=g.getBoundingClientRect(),x=g.querySelector("text");if(!x)return ["phrase du graphique vide absente"];
  const morceaux=x.querySelector("tspan")?[...x.querySelectorAll("tspan")]:[x];
  for(const m of morceaux){const r=m.getBoundingClientRect();if(r.left<k.left-1||r.right>k.right+1)pb.push("la phrase du graphique vide depasse de son cadre ("+Math.round(r.left-k.left)+" a "+Math.round(r.right-k.left)+" pour "+Math.round(k.width)+") : « "+m.textContent+" »");}
  if(morceaux.length>2)pb.push("phrase sur "+morceaux.length+" lignes");
  const l=morceaux.map(m=>m.getBoundingClientRect()),d=g.querySelector("line").getBoundingClientRect();if(l.some(r=>r.bottom>d.top+1))pb.push("la phrase touche la ligne pointillee");
  return pb;})()`;

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const c = await ouvrir({ largeur: 360, hauteur: 740, pause: 300 });
  const pb = [];
  let n = 0;
  for (const lg of LANGUES) {
    const l = lg.code, url = BASE + lg.accueil;
    for (const elargi of [false, true]) {
      const dire = (ecran, liste) => { n++; for (const p of liste) pb.push(l + (elargi ? " (elargie) " : " ") + ecran + " : " + p); };
      await c.taille(360, 740);
      await c.aller(url);
      await c.js(`localStorage.clear();localStorage.setItem("chang64:lang",${JSON.stringify(l)});${MEMBRE}1`);
      await c.aller(url); await c.attendre(800);
      await c.js(OUTILS);
      if (elargi) await c.js(ELARGIR);

      /* 1. Nouveautes : toutes les entrees. */
      await c.js(`menuOuvrir();menuVue("nouveautes");1`); await c.attendre(1200);
      if (AVANT) await c.js(REMETTRE_AVANT);
      await c.js(OUTILS);
      {
        const nb = await c.js(`document.querySelectorAll("#menuNouveautes .menu-nouveaute").length`);
        const p = nb > 10 ? [] : ["seulement " + nb + " entrees"];
        p.push(...await c.js(`__m.deborde("#menuNouveautes")`), ...await c.js(`__m.debuts("#menuNouveautes h3, #menuNouveautes p")`), ...await c.js(`__m.cesures("#menuNouveautes h3, #menuNouveautes p")`));
        dire("nouveautes", p);
        /* Capture : la premiere entree ou un mot a tiret etait coupe (meme entree avant et apres). */
        const cible = { de: "QR-Code", ru: "по-русски", id: "teka-teki" }[l];
        if (cible && elargi) {
          await c.js(`(function(){const e=[...document.querySelectorAll("#menuNouveautes .menu-nouveaute")].find(a=>a.textContent.includes(${JSON.stringify(cible)}));if(e)e.scrollIntoView({block:"center"});return 1})()`); await c.attendre(250);
          await c.capture(path.join(SORTIE, "nouveautes-" + l + "-elargie.png"));
        }
      }
      /* 2. Statistiques : le graphique des exercices par jour, vide. */
      await c.js(`menuVue("stats");1`); await c.attendre(900);
      /* Le badge « Premier jour » s'ouvre en Bravo par-dessus : on le ferme. */
      await c.js(`(function(){if(typeof bravoFile!=="undefined")bravoFile=[];if(typeof bravoFermer==="function")bravoFermer();return 1})()`); await c.attendre(400);
      if (AVANT) await c.js(REMETTRE_AVANT);
      dire("graphique vide", await c.js(GRAPHE));
      if ((l === "ru" || l === "id" || l === "fr") && elargi) {
        await c.js(`(function(){const e=document.getElementById("menuJoursGraph");if(e)e.scrollIntoView({block:"center"});return 1})()`); await c.attendre(250);
        await c.capture(path.join(SORTIE, "graphique-vide-" + l + "-elargie.png"));
      }
      await c.js(`menuFermer();1`);
    }
  }
  await c.fermer();
  for (const p of pb) console.log("  " + p);
  console.log("\n" + n + " ecrans mesures" + (AVANT ? " (comportement d'avant)" : "") + ", captures dans " + SORTIE);
  console.log((pb.length ? n - new Set(pb.map(p => p.split(" : ")[0])).size : n) + " OK, " + new Set(pb.map(p => p.split(" : ")[0])).size + " FAIL");
  process.exit(pb.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
