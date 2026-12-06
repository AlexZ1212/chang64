/* Verification automatique de chang64.
   Lancement : node tests/check_gels.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Gels de serie dans le calendrier de l'Exercice du jour (2026-12-01,
   QCM d'Alexandre : A partout).
   1. Un jour manque qu'un gel va sauver : pointille bleu, petit flocon, ne
      se touche pas ; une phrase sous la legende dit ce qui va se passer.
   2. L'Exercice du jour reussi : les gels sont depenses, les jours notes
      dans prog.gelJours (60 au plus) passent en bleu plein, ne se
      rattrapent pas ; la serie (anneau vert) passe par-dessus.
   3. Plus de jours manques que de gels : aucun pointillé, rien n'est
      depense, la serie recommence, et une annonce le dit.
   4. L'explication en quatre points sous « Gels en reserve », que
      l'annonce d'un gel ouvre d'un toucher. */
const SITE = require("path").join(__dirname, "..", "site");
const fs = require("fs"), jd = require("jsdom");
const html = require("./outils/page_langue.js").lire("" + SITE + "/index.html");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d ? "  -> " + d : "")); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
/* Date figee au 15 du mois courant, comme check_calendrier_etats.js : les
   jours d'avant restent dans la grille du mois affiche. */
const BASE = new Date(); BASE.setDate(15); BASE.setHours(12, 0, 0, 0);
const dom = new jd.JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/",
  virtualConsole: new jd.VirtualConsole(),
  beforeParse(w) {
    const D = w.Date;
    class Fige extends D { constructor(...a) { if (a.length) super(...a); else super(BASE.getTime()); } static now() { return BASE.getTime(); } }
    w.Date = Fige;
    w.fetch = u => {
      const p = SITE + String(u).replace(/^https?:\/\/[^/]+/, "");
      return fs.existsSync(p) ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, "utf8"))) })
        : Promise.resolve({ ok: false, status: 404 });
    };
  }
});
const w = dom.window, d = w.document, $ = id => d.getElementById(id);
const jour = n => { const x = new Date(BASE); x.setDate(x.getDate() - n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const caseDu = n => { const num = String(Number(jour(n).slice(8))); return [...d.querySelectorAll("#calFull .cal-day:not(.empty)")].find(c => c.textContent.trim() === num); };
const montrer = () => { w.eval("calFullOffset=0;renderFullCalendar();"); };

setTimeout(async () => {
  /* Serie de trois jours finissant a J-3, J-2 et J-1 manques, 2 gels. */
  const poser = (faits, lastDay, days, gels) => w.eval(`ensureProgFields();prog.dailyLog={${faits.map(n => `"${jour(n)}":1`).join(",")}};prog.days=${days};prog.lastDay="${lastDay}";delete prog.gelJours;objEtat().gels=${gels};objFile.length=0;`);
  poser([3, 4, 5], jour(3), 3, 2);
  montrer(); await wait(100);

  console.log("\n--- Avant l'Exercice du jour : les gels vont servir ---");
  for (const n of [1, 2]) {
    const c = caseDu(n);
    T("J-" + n + " en pointille bleu", c && c.classList.contains("gel-pret") && !c.classList.contains("missed"), c && c.className);
    T("J-" + n + " porte le flocon", c && !!c.querySelector("svg.cal-flocon"));
    T("J-" + n + " ne se touche pas (ni rattrapage ni role bouton)", c && !c.hasAttribute("data-date") && c.getAttribute("role") !== "button");
    T("J-" + n + " s'annonce", c && /\d{4}-\d\d-\d\d, /.test(c.getAttribute("aria-label") || ""), c && c.getAttribute("aria-label"));
  }
  T("J-6 reste un jour manque ordinaire", caseDu(6) && caseDu(6).classList.contains("missed"));
  T("la serie reste entouree tant que les gels attendent (J-3 a J-5)", [3, 4, 5].every(n => caseDu(n) && caseDu(n).classList.contains("streak")));
  const note = $("calGelNote");
  T("phrase sous la legende, visible", note && !note.hidden && /2/.test(note.textContent), note && note.textContent);
  const leg = $("calLegend");
  T("legende : pointille et plein bleus", leg && !!leg.querySelector(".cal-day.gel-pret") && !!leg.querySelector(".cal-day.gele"));

  console.log("\n--- Exercice du jour reussi : les gels sont depenses ---");
  w.eval(`prog.dailyLog["${jour(0)}"]=1;bumpStreak();`);
  T("plus aucun gel", w.eval("objEtat().gels") === 0, w.eval("objEtat().gels"));
  T("la serie continue (4 jours)", w.eval("prog.days") === 4, w.eval("prog.days"));
  T("J-1 et J-2 notes dans prog.gelJours", w.eval("JSON.stringify(prog.gelJours)") === JSON.stringify([jour(2), jour(1)]), w.eval("JSON.stringify(prog.gelJours)"));
  montrer(); await wait(100);
  for (const n of [1, 2]) {
    const c = caseDu(n);
    T("J-" + n + " en bleu plein", c && c.classList.contains("gele") && !c.classList.contains("gel-pret"), c && c.className);
    T("J-" + n + " ne se rattrape pas", c && !c.hasAttribute("data-date"));
  }
  T("la serie passe par-dessus les jours geles (J-3 a J-5 entoures)", [3, 4, 5].every(n => caseDu(n) && caseDu(n).classList.contains("streak")));
  T("plus de phrase sous la legende", $("calGelNote").hidden);
  T("annonce : serie sauvee", w.eval("objFile.some(a=>a.titre===t('Streak saved!'))") || ($("objAnnonce") && /./.test($("objAnnonce").textContent)));

  console.log("\n--- Plus de jours manques que de gels ---");
  poser([4, 5, 6], jour(4), 3, 2);
  montrer(); await wait(100);
  T("aucun pointille bleu", !d.querySelector("#calFull .cal-day.gel-pret"));
  T("J-1 a J-3 restent rattrapables", [1, 2, 3].every(n => caseDu(n) && caseDu(n).classList.contains("missed") && caseDu(n).hasAttribute("data-date")));
  T("la phrase dit que la serie va recommencer", !$("calGelNote").hidden && /3/.test($("calGelNote").textContent), $("calGelNote").textContent);
  w.eval(`objFile.length=0;prog.dailyLog["${jour(0)}"]=1;bumpStreak();`);
  T("aucun gel depense", w.eval("objEtat().gels") === 2);
  T("la serie recommence a 1", w.eval("prog.days") === 1);
  T("aucun jour gele note", !w.eval("prog.gelJours"));
  const annonce = w.eval("JSON.stringify((objFile.find(a=>a.titre===t('Your streak starts over'))||{}))");
  const dejaMontree = $("objAnnonce") && $("objAnnonce").textContent.includes(w.eval("t('Your streak starts over')"));
  T("annonce : la serie recommence, gels gardes", /3/.test(annonce) || dejaMontree, annonce);

  console.log("\n--- Sans aucun gel : rien ne change ---");
  poser([4, 5], jour(4), 2, 0);
  montrer(); await wait(100);
  T("ni pointille ni phrase", !d.querySelector("#calFull .cal-day.gel-pret") && $("calGelNote").hidden);

  console.log("\n--- Liste bornee ---");
  w.eval(`prog.gelJours=[];gelNoter(Array.from({length:70},(_,i)=>{const x=new Date(2026,0,1+i);return bxCle(x);}));`);
  T("60 jours geles au plus, les plus recents", w.eval("prog.gelJours.length") === 60 && w.eval("prog.gelJours[59]") === "2026-03-11", w.eval("prog.gelJours.length+' '+prog.gelJours[59]"));

  console.log("\n--- Explication sous les gels en reserve ---");
  w.eval("gelExpliquer()"); await wait(500);
  const vue = $("menuObjectifVue");
  T("l'annonce d'un gel ouvre Objectif du jour", vue && !vue.hidden);
  const lis = vue ? vue.querySelectorAll(".objv-gel-aide li") : [];
  T("quatre points", lis.length === 4, lis.length);
  T("« rien a faire » en gras", vue && !!vue.querySelector(".objv-gel-aide b"));
  T("les nombres sont poses (7 jours, 2 au plus)", lis.length === 4 && /7/.test(lis[2].textContent) && /2/.test(lis[3].textContent));

  console.log("\n--- Styles ---");
  for (const sel of [".cal-day.gele{", ".cal-day.gel-pret{", ".cal-day .cal-flocon{", ".objv-gel-aide{"])
    T("regle presente pour " + sel.slice(0, -1), html.includes(sel));
  T("pointille en bleu", /\.cal-day\.gel-pret\{[^}]*dashed var\(--glace-bord\)/.test(html) && /--glace-bord:#7FCBEF;/.test(html));

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
}, 1400);
setTimeout(() => { console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL === (delai depasse)"); process.exit(1); }, 60000);
