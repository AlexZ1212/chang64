/* Verification automatique de chang64.
   Lancement : node tests/check_erreurs_lisibles.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Chantier 20, « Erreurs a revoir » plus lisible (2026-12-01, choix
   d'Alexandre par QCM, A partout) :
   1. une phrase qui dit a quoi sert l'ecran ;
   2. trois pastilles rondes : a revoir aujourd'hui | reviendront plus tard |
      sus par coeur (compteur bx.c.errSues, pose a la 5e reussite espacee) ;
   3. le mot du coach : des 3 erreurs, si un motif en compte au moins 2 et
      plus que chacun des autres, rien en cas d'egalite ; l'elephant du logo
      avec son oeil ; la lecon du motif dedans (lecons.js) ;
   4. trois medailles err_1, err_10, err_50 (Par coeur, Dix revanches,
      Memoire d'elephant), la derniere sans relief clair ;
   5. le compteur fusionne entre appareils (compte.js) ; textes en 10 langues ;
      Nouveaute en tete. */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("./outils/page_langue.js");
const SRC = path.join(__dirname, ".."), SITE = path.join(SRC, "site");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s).replace(/\s+/g, " ").trim();
const LANGUES = ["fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];
const CLES = ["The puzzles you got wrong come back here. Solve one five times, a few days apart, and you know it by heart.",
  "to review today", "will come back later", "known by heart", "Review it", "Review all {n}", "The coach's word",
  "What comes back most often: {pattern}, {n} of your {total} mistakes.", "Look at the lesson before redoing them.", "Medals for puzzles known by heart", "1 more puzzle to know by heart for the next medal", "{n} more puzzles to know by heart for the next medal"];

(async () => {
  const w = await ouvrir("fr", { fetch: true });
  const d = w.document, $ = id => d.getElementById(id), ev = s => w.eval(s), cache = id => $(id).classList.contains("hide");
  ev("setMode('puzzles',{screen:'puzzles'})"); await pause(1500);
  /* Les medailles et les lecons arrivent a la demande : on les attend. */
  ev("bxCharger()"); for (let i = 0; i < 50 && !ev("!!bxMedailles"); i++) await pause(100);
  T("les dessins des medailles sont charges", ev("!!bxMedailles"));
  /* lecons.js est a part (/prog/), comme dans check_liens_pedagogiques. */
  w.eval(require("./outils/page_langue.js").fichierProg("lecons"));
  await w.LECONS.charger();
  const box = $("mistakeGrid");
  /* file : [motif, echue ?] ; sues : compteur des exercices sus par coeur. */
  const poser = (file, sues, badges) => ev("ensureProgFields();bxEtat();(function(){const n=Date.now();prog.mistakeQueue=" + JSON.stringify(file) +
    ".map((x,i)=>({id:'q'+i,theme:x[0],ts:n,box:1,due:x[1]?n-1000:n+3*864e5}));prog.bx.c.errSues=" + (sues || 0) +
    ";prog.badges=prog.badges.filter(b=>!/^err_/.test(b)).concat(" + JSON.stringify(badges || []) + ");renderMistakeQueue();})()");
  const rond = k => net(box.querySelector(".erreurs-rond." + k + " .erreurs-rond-n").textContent);
  const nom = k => net(box.querySelector(".erreurs-rond." + k + " .erreurs-rond-nom").textContent);

  console.log("--- 1. La section et la phrase ---");
  poser([], 0);
  T("rien dans la file, rien de su : section cachee", cache("mistakeSection"));
  poser([], 2);
  T("seulement des exercices sus : la section reste, sans bouton", !cache("mistakeSection") && !$("btnMistakes") && rond("sues") === "2");
  poser([["Knight fork", 1], ["Pin", 1], ["Pin", 0], ["Skewer", 1], ["Skewer", 0]], 3);
  T("la phrase, en tete", net(box.querySelector(".erreurs-phrase").textContent) === "Les exercices que tu as ratés reviennent ici. Réussis-en un cinq fois, à quelques jours d'écart, et tu le sais par cœur.", box.querySelector(".erreurs-phrase") && box.querySelector(".erreurs-phrase").textContent);
  T("plus de note en bas du bloc", !d.querySelector(".erreurs-note"));

  console.log("--- 2. Les trois pastilles et le bouton ---");
  T("trois pastilles rondes, dans l'ordre", [...box.querySelectorAll(".erreurs-rond")].map(x => x.classList[1]).join("|") === "maintenant|plus-tard|sues");
  T("3 a revoir aujourd'hui, 2 plus tard, 3 sus par coeur", rond("maintenant") === "3" && rond("plus-tard") === "2" && rond("sues") === "3");
  T("pluriels : « reviendront plus tard », « maîtrisés » (plus de « sus », 08/12)", nom("plus-tard") === "reviendront plus tard" && nom("sues") === "maîtrisés" && nom("maintenant") === "à revoir aujourd'hui");
  T("« Revoir les 3 », qui lance la revision", net($("btnMistakes").textContent) === "Revoir les 3" && $("btnMistakes").onclick === w.lancerRevision);
  T("ni rangee des motifs ni barre de maitrise", !box.querySelector(".erreurs-pastille,.erreurs-barre,.erreurs-plus-tard,.defile"));
  poser([["Pin", 1], ["Pin", 0]], 1);
  T("singuliers : « reviendra plus tard », « maîtrisé », « Le revoir »", nom("plus-tard") === "reviendra plus tard" && nom("sues") === "maîtrisé" && net($("btnMistakes").textContent) === "Le revoir");
  const css = fs.readFileSync(path.join(SRC, "template.html"), "utf8");
  T("pastilles rondes (border-radius:50%)", /\.erreurs-rond-n\{[^}]*border-radius:50%/.test(css));
  T("bloc centre", /\.erreurs-carte\{[^}]*text-align:center/.test(css));
  const regles = css.match(/\.erreurs-[a-z-]+[^{]*\{[^}]*\}/g) || [];
  T("rien de transparent dans les regles du bloc", regles.length > 8 && !regles.some(r => /rgba|transparent|opacity/.test(r)), regles.filter(r => /rgba|transparent|opacity/.test(r)).join(" "));

  console.log("--- 3. Le mot du coach ---");
  const coach = () => box.querySelector(".erreurs-coach");
  poser([["Knight fork", 1], ["Knight fork", 0], ["Knight fork", 1], ["Pin", 1], ["Pin", 0], ["Skewer", 1]], 0);
  T("6 erreurs, fourchette 3 > clouage 2 : le coach parle", !!coach() && coach().dataset.motif === "Knight fork");
  T("son titre", coach() && net(coach().querySelector("b").textContent) === "Le mot du coach");
  T("il dit le motif et les vrais nombres (toute la file)", coach() && net(coach().querySelector(".erreurs-coach-texte p").textContent) === "Ce qui revient le plus souvent : Fourchette de cavalier, 3 de tes 6 erreurs.", coach() && coach().querySelector("p").textContent);
  const signe = coach() && coach().querySelector("svg.erreurs-coach-signe");
  const trace = fs.readFileSync(path.join(SRC, "ds", "signe.svg"), "utf8").match(/ d="([^"]+)"/)[1];
  T("l'elephant du logo, trace exact (ds/signe.svg)", signe && signe.querySelector("path").getAttribute("d") === trace);
  T("avec son oeil : pas de paupiere, trou en evenodd", signe && !signe.querySelector(".paupiere") && signe.querySelector("path").getAttribute("fill-rule") === "evenodd" && /M46\.5 19A2\.25/.test(trace));
  for (let i = 0; i < 50 && !(coach() && coach().querySelector(".lecons-revient")); i++) await pause(100);
  T("la lecon de la fourchette, dans le coach", coach() && !!coach().querySelector(".lecons-revient .lecon-volet[data-lecon=\"knight-fork\"]"));
  poser([["Knight fork", 1], ["Knight fork", 1]], 0);
  T("2 erreurs seulement : pas de coach", !coach());
  poser([["Knight fork", 1], ["Pin", 1], ["Skewer", 1]], 0);
  T("3 erreurs, 3 motifs differents (aucun a 2) : pas de coach", !coach());
  poser([["Knight fork", 1], ["Knight fork", 1], ["Pin", 1], ["Pin", 1]], 0);
  T("egalite 2-2 : pas de coach", !coach());
  poser([["Knight fork", 1], ["Knight fork", 1], ["Pin", 1]], 0);
  T("3 erreurs, fourchette 2 > clouage 1 : le coach parle", !!coach());

  console.log("--- 4. Les medailles ---");
  poser([["Pin", 1]], 3, ["err_1"]);
  const meds = [...box.querySelectorAll(".erreurs-medaille")];
  T("trois medailles : 1, 10, 50", meds.map(m => net(m.textContent)).join("|") === "1|10|50");
  T("seule la premiere est gagnee", meds.map(m => m.classList.contains("gagnee")).join() === "true,false,false");
  T("les autres dans le metal « ombre », sans relief", meds.slice(1).every(m => m.querySelector("svg.bx-ombre") && !m.querySelector(".bx-relief")));
  T("un titre dit ce que comptent les medailles (9/12)", net((box.querySelector(".erreurs-medailles-titre") || {}).textContent) === "Médailles des exercices maîtrisés");
  T("« Encore 7 exercices à maîtriser pour la prochaine médaille »", net(box.querySelector(".erreurs-prochaine").textContent) === "Encore 7 exercices à maîtriser pour la prochaine médaille", net(box.querySelector(".erreurs-prochaine").textContent));
  ev("prog.bx.c.errSues=9;renderMistakeQueue()");
  T("au singulier quand il en reste un", net(box.querySelector(".erreurs-prochaine").textContent) === "Encore 1 exercice à maîtriser pour la prochaine médaille", net(box.querySelector(".erreurs-prochaine").textContent));
  poser([["Pin", 1]], 50, ["err_1", "err_10", "err_50"]);
  T("toutes gagnees : plus de « Prochaine médaille »", !box.querySelector(".erreurs-prochaine") && box.querySelectorAll(".erreurs-medaille.gagnee").length === 3);
  T("Memoire d'elephant gagnee : sans relief clair", !box.querySelectorAll(".erreurs-medaille")[2].querySelector(".bx-relief") && !!box.querySelectorAll(".erreurs-medaille")[2].querySelector(".bx-reflet"));
  T("Par coeur gagnee : garde son relief", !!box.querySelectorAll(".erreurs-medaille")[0].querySelector(".bx-relief"));
  const M = JSON.parse(fs.readFileSync(path.join(SRC, "badges-medailles.json"), "utf8"));
  T("medailles : bronze, argent, or ; drapeau « sans-relief » sur la seule err_50", M.err_1[0] === "bronze" && M.err_10[0] === "argent" && M.err_50[0] === "or" && M.err_50[2] === "sans-relief" && !M.err_1[2] && !M.err_10[2]);
  T("Memoire d'elephant grave le trace exact du logo", M.err_50[1].includes(trace));
  T("aucune autre medaille sans relief", Object.keys(M).filter(k => Array.isArray(M[k]) && M[k][2]).join() === "err_50");

  console.log("--- 5. Le compteur et l'attribution ---");
  ev("prog.badges=prog.badges.filter(b=>!/^err_/.test(b));prog.bx.c.errSues=0;bravoAnnoncer=function(){window.__bravo=(window.__bravo||0)+1;}");
  ev("bxErreurSue()");
  T("une erreur sue : le compteur passe a 1 et Par coeur est gagnee", ev("prog.bx.c.errSues") === 1 && ev("prog.badges.includes('err_1')") && !ev("prog.badges.includes('err_10')"));
  T("annoncee par la fenetre Bravo", ev("window.__bravo") === 1);
  ev("for(let i=0;i<9;i++)bxErreurSue()");
  T("dix : Dix revanches", ev("prog.badges.includes('err_10')") && !ev("prog.badges.includes('err_50')"));
  const ui = fs.readFileSync(path.join(SRC, "ui.js"), "utf8");
  T("finishPuzzle compte la 5e reussite (sortie de la file), en fin d'exercice", /if\(m\.box>=5\)\{prog\.mistakeQueue\.splice\(mi,1\);if\(typeof bxErreurSue==="function"\)bxErreurSue\(\);\}/.test(ui));
  T("fusion entre appareils : les deux cotes s'additionnent", (() => {
    const o = ev("cpFusionProg({bx:{c:{errSues:3}}},{bx:{c:{errSues:5}}},{bx:{c:{errSues:2}}},false)");
    return o && o.bx && o.bx.c && o.bx.c.errSues === 6;
  })(), JSON.stringify(ev("cpFusionProg({bx:{c:{errSues:3}}},{bx:{c:{errSues:5}}},{bx:{c:{errSues:2}}},false)").bx));
  w.close();

  console.log("--- 6. Textes en 10 langues ---");
  for (const l of LANGUES) {
    const D = require(path.join(SRC, "langues", l, "app.js"));
    const manque = CLES.filter(k => D[k] === undefined);
    T(l + " : les " + CLES.length + " phrases sont traduites", !manque.length, manque.join(" | "));
    const B = JSON.parse(fs.readFileSync(path.join(SITE, "data", "badges-" + l + ".json"), "utf8"));
    T(l + " : la famille et les trois medailles", B._ui["famille:erreurs"] && B._ui["famille:erreurs"] !== "Mistakes to review" && ["err_1", "err_10", "err_50"].every(id => B[id] && B[id][0] && B[id][1] && B[id][2]));
  }
  const fr = require(path.join(SRC, "langues", "fr", "app.js"));
  T("aucun « · » dans les nouveaux textes", !CLES.some(k => /·/.test(JSON.stringify(fr[k]))));
  const N = JSON.parse(fs.readFileSync(path.join(SRC, "nouveautes.json"), "utf8"));
  T("Nouveaute presente, dans les 10 langues", (E => E && ["en"].concat(LANGUES).every(l => Array.isArray(E[l]) && E[l].length === 2 && E[l][1].length > 40))(N.find(e => /Erreurs à revoir/.test(e.fr[0]))));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
