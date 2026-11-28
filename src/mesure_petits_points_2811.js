/* Mesures, dans un vrai navigateur, des petits points du 28/11.

   Usage :  node serveur_local.js 0          (dans une autre fenetre : il dit son port)
            node mesure_petits_points_2811.js http://localhost:<port> [dossier des captures]

   Dans les 10 langues, a 360 x 740, police telle quelle puis elargie
   (letter-spacing .05em, Safari sur iPhone dessine plus large que Chrome) :
   - badge « Bebe robot » (jeu_niv6) : sa carte dans la collection, sa fiche,
     la fenetre Bravo comme a l'instant ou il est gagne ; les titres des
     familles sur une ligne, dans l'ordre choisi (Makruk en dernier) ;
   - l'entree en tete des Nouveautes ;
   - Statistiques, « Comment marche cet Elo ? » et « Comment marche le niveau
     exercices ? » deplies : aucun mot compose coupe sur son tiret
     (« FIDE-Wertung », « teka-teki ») ;
   - la pendule du joueur reste a l'ecran sur les petits telephones :
     320 x 568 (iPhone SE de 2016) et 375 x 548 (iPhone SE dans Safari), en
     francais et en allemand, police telle quelle puis elargie.
   Aucun debordement, aucun mot coupe, aucune ligne qui commence par « : ; ! ? ».
   Outils de mesure : ceux de mesure_correctifs_2711.js (relus, pas recopies). */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./tests/outils/chrome_sans_fenetre.js");
const { LANGUES } = require("./langues/registre.js");
const { ORDRE_FAMILLES } = require("./badges_build.js");
const BASE = (process.argv[2] || "http://localhost:8071").replace(/\/$/, "");
const SORTIE = process.argv[3] || path.join(__dirname, "..", "design", "petits-points-2811", "captures");
const SRC = fs.readFileSync(path.join(__dirname, "mesure_correctifs_2711.js"), "utf8");
const gabarit = brut => Function("return `" + brut + "`")();
const OUTILS = gabarit(SRC.slice(SRC.indexOf("const OUTILS = `") + 16, SRC.indexOf("`;\nconst ELARGIR")));
const ELARGIR = gabarit(SRC.slice(SRC.indexOf("const ELARGIR = `") + 17, SRC.indexOf("`;", SRC.indexOf("const ELARGIR = `"))));
if (!/window\.__m=/.test(OUTILS) || !/letter-spacing/.test(ELARGIR)) throw new Error("outils de mesure introuvables dans mesure_correctifs_2711.js");
const std = async (c, sel) => [...await c.js(`__m.deborde(${JSON.stringify(sel)})`), ...await c.js(`__m.debuts(${JSON.stringify(sel)})`), ...await c.js(`__m.cesures(${JSON.stringify(sel)})`)];
const MEMBRE = `localStorage.setItem("chang64:compte",JSON.stringify({pseudo:"Moi",cle:"moi",version:1,dev:"abc123",n:0,sync:0}));` +
  `localStorage.setItem("chang64:progress",JSON.stringify({level:2,solved:20,best:4,rating:850,days:2,badges:["jeu_niv6","jeu_victoire"],badgeDates:{jeu_niv6:1764300000000,jeu_victoire:1764300000000},bx:{f:{jeu_niv6:1},j:{},c:{vic:1}}}));`;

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
      await c.js(`bxCharger().then(()=>1)`);
      await c.js(OUTILS);
      if (elargi) await c.js(ELARGIR);

      /* 1. Collection : la carte, les titres des familles et leur ordre. */
      await c.js(`menuOuvrir();menuVue("badges");1`); await c.attendre(700);
      await c.js(`(function(){const e=document.querySelector('#menuBadgeGrid [data-bx="jeu_niv6"]');if(e)e.scrollIntoView({block:"center"});return 1})()`); await c.attendre(200);
      await c.js(OUTILS);
      {
        const p = await std(c, '#menuBadgeGrid [data-bx="jeu_niv6"]');
        const carte = await c.js(`(function(){const b=document.querySelector('#menuBadgeGrid [data-bx="jeu_niv6"]');if(!b)return null;const s=b.querySelector(".bx-nom"),r=s.getBoundingClientRect(),k=b.getBoundingClientRect();return {nom:s.textContent,hors:r.right>k.right+2||r.left<k.left-2,svg:!!b.querySelector("svg.bx-bronze"),suivant:b.nextElementSibling&&b.nextElementSibling.dataset.bx}})()`);
        if (!carte) p.push("carte absente");
        else {
          if (carte.hors) p.push("le nom « " + carte.nom + " » depasse de sa carte");
          if (!carte.svg) p.push("medaille de bronze absente");
          if (carte.suivant !== "jeu_niv1") p.push("Robot apprenti ne suit pas (" + carte.suivant + ")");
        }
        p.push(...await c.js(`__m.uneLigne("#menuBadgeGrid .bx-famille")`));
        const titres = await c.js(`[...document.querySelectorAll("#menuBadgeGrid .bx-famille")].map(h=>h.textContent)`);
        const attendus = await c.js(`[...new Set(BADGES.filter(bxVisible).map(b=>b.f))].map(f=>bxUi("famille:"+f))`);
        if (JSON.stringify(titres) !== JSON.stringify(attendus)) p.push("titres des familles : " + titres.join(" | "));
        const fams = await c.js(`[...new Set(BADGES.filter(bxVisible).map(b=>b.f))]`);
        if (JSON.stringify(fams) !== JSON.stringify(ORDRE_FAMILLES.filter(f => fams.includes(f)))) p.push("ordre des familles : " + fams.join(","));
        if (fams[fams.length - 1] !== "makruk") p.push("le Makruk n'est pas en dernier");
        dire("collection", p);
        if (l === "fr" || l === "de" || l === "ru") await c.capture(path.join(SORTIE, "collection-" + l + (elargi ? "-elargie" : "") + ".png"));
      }
      /* 2. La fiche du badge. */
      await c.js(`bxFiche("jeu_niv6");1`); await c.attendre(200); await c.js(OUTILS);
      dire("fiche", [...await std(c, "#bravo .bravo-fenetre"), ...await c.js(`__m.uneLigne("#bravoOk")`)]);
      await c.js(`bravoFermer();menuFermer();1`);
      /* 3. La fenetre Bravo, comme au moment ou il est gagne. */
      await c.js(`bravoFile=[BADGES.find(b=>b.id==="jeu_niv6")];bravoTenter();1`); await c.attendre(300); await c.js(OUTILS);
      {
        const p = [...await std(c, "#bravo .bravo-fenetre"), ...await c.js(`__m.uneLigne("#bravoOk")`)];
        const ouvert = await c.js(`!document.getElementById("bravo").hidden&&document.getElementById("bravoNoms").textContent.trim().length>1`);
        if (!ouvert) p.push("la fenetre ne s'ouvre pas");
        const rf = await c.js(`(function(){const r=document.querySelector("#bravo .bravo-fenetre").getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]})()`);
        if (rf[0] < 0 || rf[1] > 740) p.push("la fenetre sort de l'ecran " + JSON.stringify(rf));
        dire("Bravo", p);
        if (l === "fr" || l === "de" || l === "ru" || l === "id") { await c.attendre(1200); await c.capture(path.join(SORTIE, "bravo-" + l + (elargi ? "-elargie" : "") + ".png")); }
      }
      await c.js(`bravoFermer();bravoFile=[];1`);
      /* 4. Nouveautes : l'entree en tete. */
      await c.js(`menuOuvrir();menuVue("nouveautes");1`); await c.attendre(1200); await c.js(OUTILS);
      {
        /* Seulement l'entree de ce lot, la premiere : les anciennes ne sont pas de ce chantier. */
        const p = await std(c, "#menuNouveautes > :first-child");
        const premier = await c.js(`(function(){const e=document.querySelector("#menuNouveautes");return e?e.textContent.trim().slice(0,80):""})()`);
        if (!/Tout doux|Gentle|Suave|Sanft|Мягкий|Dolce|Yumuşak|Łagodny|Lembut/.test(premier)) p.push("l'entree du badge n'est pas en tete : « " + premier + " »");
        dire("nouveautes", p);
        if (l === "fr" && elargi) await c.capture(path.join(SORTIE, "nouveautes-fr-elargie.png"));
      }
      /* 5. Statistiques : les deux explications depliees. */
      await c.js(`menuVue("stats");1`); await c.attendre(900);
      await c.js(`(function(){for(const d of document.querySelectorAll('.menu-explication'))d.open=true;return 1})()`); await c.attendre(200);
      await c.js(OUTILS);
      {
        const p = [];
        for (const sel of [".menu-explication > p", ".menu-explication summary"]) p.push(...await c.js(`__m.debuts(${JSON.stringify(sel)})`), ...await c.js(`__m.cesures(${JSON.stringify(sel)})`));
        /* Debordements : dans chacune des explications seulement (les tuiles au-dessus ne sont pas de ce chantier). */
        await c.js(`(function(){document.querySelectorAll(".menu-explication").forEach((e,k)=>e.id="__expl"+k);return 1})()`);
        for (const k of [0, 1]) p.push(...await c.js(`__m.deborde("#__expl${k}")`));
        const coupes = await c.js(`[...document.querySelectorAll(".menu-explication .sans-coupure")].filter(s=>{const r=document.createRange();r.selectNodeContents(s);return new Set([...r.getClientRects()].filter(x=>x.width>1).map(x=>Math.round(x.top/3))).size>1}).map(s=>s.textContent)`);
        for (const m of coupes) p.push("mot compose coupe : « " + m + " »");
        dire("explications", p);
        if ((l === "de" || l === "id") && elargi) {
          await c.js(`(function(){const d=[...document.querySelectorAll('.menu-explication')].pop();d.scrollIntoView({block:"end"});return 1})()`); await c.attendre(200);
          await c.capture(path.join(SORTIE, "explication-" + l + "-elargie.png"));
        }
      }
      await c.js(`menuFermer();1`);
    }
  }
  /* 6. La pendule du joueur sur les petits telephones. */
  for (const [L, H] of [[320, 568], [375, 548], [360, 640]]) for (const l of ["fr", "de"]) for (const elargi of [false, true]) {
    await c.taille(L, H);
    const url = BASE + "/" + l + "/";
    await c.aller(url);
    await c.js(`localStorage.clear();localStorage.setItem("chang64:lang",${JSON.stringify(l)});1`);
    await c.aller(url); await c.attendre(700);
    if (elargi) await c.js(ELARGIR);
    await c.js(`setMode("play");document.getElementById("btnNew").click();1`); await c.attendre(500);
    await c.js(`(function(){const r=document.getElementById("readyBanner");if(r&&!r.classList.contains("hide"))document.getElementById("readyStart").click();})();1`); await c.attendre(500);
    await c.js(`window.scrollTo(0,0);1`); await c.attendre(300);
    const r = await c.js(`(function(){const b=document.getElementById("clockBottom").getBoundingClientRect(),p=document.getElementById("board").getBoundingClientRect();return {bas:Math.round(b.bottom),plateau:Math.round(p.width),large:document.documentElement.scrollWidth}})()`);
    n++;
    const nom = l + (elargi ? " (elargie) " : " ") + L + " x " + H;
    console.log("  " + nom + " : pendule du joueur jusqu'a " + r.bas + " px, plateau de " + r.plateau + " px");
    if (r.bas > H) pb.push(nom + " : la pendule du joueur sort de l'ecran (" + r.bas + " px pour " + H + ")");
    if (r.large > L + 1) pb.push(nom + " : la page deborde en largeur (" + r.large + " px)");
    if (r.plateau < 240) pb.push(nom + " : plateau trop petit (" + r.plateau + " px)");
    if (l === "fr" && elargi && L !== 360) await c.capture(path.join(SORTIE, "pendule-" + L + "x" + H + "-elargie.png"));
  }
  await c.fermer();
  console.log(n + " ecrans mesures ; captures dans " + SORTIE);
  console.log(pb.length ? pb.join("\n") : "Aucun probleme.");
  console.log("\n" + pb.length + " probleme(s).");
  process.exit(pb.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
