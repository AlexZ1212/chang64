/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_sections.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Les sections du chemin d'Apprendre (chemin_sections.js, 2026-12-01,
   decisions d'Alexandre au QCM de la section Tactique) :
   - un titre par section (« Section 1, Les bases », « Section 2, Tactique »),
     dans les 10 langues, la numerotation des chapitres continue ;
   - les chapitres d'une section suivante se voient tout de suite, fermes ;
   - une section finie se replie en une carte, sauf la derniere ; la carte se
     deplie au toucher, et se replie quand on quitte l'onglet ;
   - le test de placement ne couvre que les bases : qui trouve tout entre au
     premier chapitre d'apres, et un ancien « tout trouve » aussi ;
   - « Tombeur de boss » et « Sommet » restent ceux des bases. */
const { ouvrir } = require("./outils/page_langue.js");
const { CODES } = require("../langues/registre.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s).replace(/[   ]/g, " ");
const PLAN = require("../chemin/plan.json");
const CH = PLAN.chapitres, SEC = PLAN.sections || [];
const debutDe = k => CH.indexOf(SEC[k].de);
const finBases = SEC.length > 1 ? debutDe(1) : CH.length;
/* Toutes les lecons et tous les boss des chapitres [0, n) : passes. */
const fini = n => {
  const c = {};
  for (let i = 1; i < n; i++) { const k = require("../chemin/" + CH[i] + ".json").etapes.length; c[CH[i]] = { e: k, x: 0, f: Array.from({ length: k + 1 }, (_, j) => j) }; }
  return { "chang64:debut": { e: 6, x: 0, f: [0, 1, 2, 3, 4, 5] }, "chang64:chemin": { v: 2, c, o: [], p: { x: 1 } } };
};
const avec = o => ({ fetch: true, avant(w) { for (const k in o) w.localStorage.setItem(k, JSON.stringify(o[k])); } });

(async () => {
  console.log("--- Le plan ---");
  T("au moins deux sections, la premiere commence au chapitre 1", SEC.length >= 2 && debutDe(0) === 0, SEC.map(s => s.de).join());
  T("chaque section a son titre et sa phrase dans les 10 langues", SEC.every(s => CODES.every(l => s.titre[l] && s.desc[l])));

  console.log("--- Premiere visite, en francais ---");
  let w = await ouvrir("fr", { fetch: true });
  let $ = id => w.document.getElementById(id), ev = s => w.eval(s);
  $("tab-apprendre").click(); await pause(700);
  let titres = [...w.document.querySelectorAll("#apChemin .ap-section")];
  T("un titre par section, a sa place", titres.length === SEC.length && titres.every((li, k) => li.nextElementSibling && li.nextElementSibling.querySelector('.ap-chap[data-ch="' + SEC[k].de + '"]')), titres.length);
  T("« Section 1 » puis « Les bases »", net(titres[0].querySelector(".ap-sec-num").textContent) === "Section 1" && titres[0].querySelector("h3").textContent === SEC[0].titre.fr);
  T("« Section 2 » puis « " + SEC[1].titre.fr + " »", net(titres[1].querySelector(".ap-sec-num").textContent) === "Section 2" && titres[1].querySelector("h3").textContent === SEC[1].titre.fr);
  const chap = [...w.document.querySelectorAll("#apChemin .ap-chap")];
  T("tous les chapitres sont la, numerotes sans recommencer", chap.length === CH.length && chap.every((b, i) => b.querySelector(".ap-num").textContent === String(i + 1)));
  T("les chapitres de la section 2 se voient, fermes", chap.slice(finBases).every(b => b.classList.contains("verrou")));
  T("le chapitre " + (finBases + 1) + " dit quand il s'ouvre", /ouvre une fois le chapitre 9/.test(net(chap[finBases].textContent).replace(/[’']/g, "")), net(chap[finBases].textContent));
  T("rien n'est replie", !w.document.querySelector(".ap-replie"));
  w.close();

  console.log("--- Les bases finies ---");
  w = await ouvrir("fr", avec(fini(finBases)));
  $ = id => w.document.getElementById(id); ev = s => w.eval(s);
  $("tab-apprendre").click(); await pause(700);
  let carte = w.document.querySelector(".ap-replie");
  T("les bases se replient en une carte, sous leur titre", !!carte && carte.parentNode.previousElementSibling.classList.contains("ap-section"));
  T("la carte : « Tous les chapitres sont finis », « Leçons finies, boss battus | Revoir → »", carte && net(carte.querySelector("b").textContent) === "Tous les chapitres sont finis" && net(carte.querySelector(".ap-sub").textContent) === "Leçons finies, boss battus | Revoir →", carte && net(carte.textContent));
  T("les chapitres des bases sont caches, ceux d'apres restent", [...w.document.querySelectorAll("#apChemin .ap-chap[data-ch]")].filter(b => !b.parentNode.hidden).map(b => b.dataset.ch).join() === CH.slice(finBases).join());
  T("le chapitre " + (finBases + 1) + " est ouvert et en cours", ev("cheminOuvert(" + finBases + ")") === true && ev("cheminCourant()") === finBases && w.document.querySelector('.ap-chap[data-ch="' + CH[finBases] + '"]').classList.contains("encours"));
  T("l'accueil propose « Commencer le chapitre " + (finBases + 1) + " »", net($("heroDebut").textContent) === "Commencer le chapitre " + (finBases + 1), $("heroDebut").textContent);
  carte.click(); await pause(200);
  T("toucher la carte deplie les bases", !w.document.querySelector(".ap-replie") && [...w.document.querySelectorAll("#apChemin .ap-chap[data-ch]")].every(b => !b.parentNode.hidden));
  T("le focus va au premier chapitre de la section", w.document.activeElement === w.document.querySelector('.ap-chap[data-ch="' + SEC[0].de + '"]'));
  $("tab-jouer").click(); await pause(300); $("tab-apprendre").click(); await pause(500);
  T("quitter l'onglet replie a nouveau", !!w.document.querySelector(".ap-replie"));
  T("la derniere section ne se replie jamais", (() => { ev("cheminDeplies.clear()"); return ev("sectionRepliee(" + (SEC.length - 1) + ")") === false; })());
  /* Un boss perdu trois fois : la section est passee, mais pas « boss battus ». */
  w.close();
  const trois = fini(finBases); trois["chang64:chemin"].c[CH[finBases - 1]].f = [0, 1, 2, 3, 4]; trois["chang64:chemin"].c[CH[finBases - 1]].b = 3;
  w = await ouvrir("fr", avec(trois));
  $ = id => w.document.getElementById(id);
  $("tab-apprendre").click(); await pause(700);
  carte = w.document.querySelector(".ap-replie");
  T("un boss perdu trois fois : la carte dit seulement « Leçons finies »", carte && net(carte.querySelector(".ap-sub").textContent) === "Leçons finies | Revoir →", carte && net(carte.textContent));
  w.close();

  console.log("--- Badges : « Tombeur de boss » et « Sommet » restent ceux des bases ---");
  w = await ouvrir("fr", avec(fini(finBases)));
  const ids = w.eval("cheminBadgesIds()");
  T("les bases finies suffisent pour « Sommet » et « Tombeur de boss »", ids.includes("chemin_fini") && ids.includes("boss_tous"), ids.join());
  T("aucun badge du chapitre " + (finBases + 1) + " sans ses lecons", !ids.includes("ch_" + CH[finBases]));
  w.close();

  console.log("--- Test de placement ---");
  w = await ouvrir("fr", avec({ "chang64:chemin": { v: 2, c: {}, o: ["debut"], p: { t: 1, n: 19, q: 19, e: "fin" } } }));
  ev = s => w.eval(s);
  T("un ancien « tout trouve » entre au chapitre " + (finBases + 1), ev("chemin.p.e") === CH[finBases] && ev("cheminOuvert(" + finBases + ")") === true, ev("chemin.p.e"));
  T("le test ne couvre pas les chapitres d'apres : ils sont marques", ev("CHEMIN_PLAN.map(c=>c.h?1:0).join('')") === CH.map((c, i) => i >= finBases ? 1 : 0).join(""));
  w.close();

  console.log("--- Les 10 langues ---");
  for (const l of CODES) {
    w = await ouvrir(l, { fetch: true });
    w.document.getElementById("tab-apprendre").click(); await pause(600);
    const s = [...w.document.querySelectorAll("#apChemin .ap-section")];
    T(l + " : les titres de section, traduits", s.length === SEC.length && s.every((x, k) => x.querySelector("h3").textContent === SEC[k].titre[l] && /\d/.test(x.querySelector(".ap-sec-num").textContent)), s.map(x => x.textContent).join(" / "));
    T(l + " : les cinq libelles de la carte sont traduits", l === "en" || ["Section {n}", "All chapters finished", "Lessons done, bosses beaten", "Lessons done", "Review →"].every(k => typeof require("../langues/" + l + "/app.js")[k] === "string" && net(w.eval("t(" + JSON.stringify(k) + ")")) === net(require("../langues/" + l + "/app.js")[k])));
    w.close();
  }
  console.log(ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
