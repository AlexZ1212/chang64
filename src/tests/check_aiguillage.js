/* Verification automatique de chang64.

   Lancement : node tests/check_aiguillage.js (apres node build_site.js)

   Ce que ce test garde (2026-11-28, etape 1B du plan capacite a grandir) :
   L'AIGUILLAGE CENTRAL (aiguillage.js), qui remplace les enveloppes.

   1. L'outil seul, hors de toute page : l'ordre des abonnes est celui de
      AIG_ORDRE et non celui de leur arrivee ; chaque abonne retrouve apres le
      coeur ce qu'il a rendu avant ; les trois sortes d'enveloppes
      d'autrefois (ajouter, modifier, remplacer) ; un abonne sans rang est
      signale et range a l'interieur ; se reabonner sous le meme nom
      remplace l'abonne precedent.
   2. Dans les sources : chaque nom de AIG_ORDRE a son abonnement, un seul,
      et chaque abonnement a son rang. C'est ce qui interdit d'ajouter un
      abonne sans dire ou il passe.
   3. Dans la page : le registre des ecrans. Chaque bloc `pane-...` et chaque
      onglet de la barre appartient a un ecran declare ; ouvrir un ecran
      allume ses onglets et pas d'autres, montre ses blocs et masque tous les
      autres ; setMode n'est plus remplace par personne.
   4. Les pieges que le registre supprime : Jouer et Apprendre ne passent plus
      par l'ecran Explorer (il n'est plus redessine ni marque d'une animation
      d'arrivee), et la liste des parties par correspondance est redemandee
      au serveur a l'instant ou Jouer s'ouvre, sans minuteur.
*/
const fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..");
const { ouvrir } = require("./outils/page_langue.js");

let ok = 0, ko = 0;
function T(nom, vrai, detail) {
  if (vrai) { ok++; console.log("  ok  " + nom); }
  else { ko++; console.log(" FAIL " + nom + (detail !== undefined ? "  -> " + detail : "")); }
}

/* ---------- 1. L'outil seul ---------- */
console.log("\n--- L'outil, hors de la page ---");
{
  const erreurs = [];
  const bac = vm.createContext({ console: { error: m => erreurs.push(m) } });
  vm.runInContext(fs.readFileSync(path.join(SRC, "aiguillage.js"), "utf8") +
    "\nAIG_ORDRE.essai=['dehors','milieu','dedans'];this.abonner=abonner;this.aiguiller=aiguiller;this.AIG_COUCHES=AIG_COUCHES;this.ecranDeclarer=ecranDeclarer;this.ecranConnu=ecranConnu;this.onglets=()=>AIG_ONGLETS;this.blocs=()=>AIG_BLOCS;", bac);
  const j = [];
  /* Abonnes dans le desordre : l'ordre vient de la liste. */
  bac.abonner("essai", "dedans", { avant(e) { j.push("dedans avant"); return 3; }, apres(e, g) { j.push("dedans apres " + g); } });
  bac.abonner("essai", "dehors", { avant(e) { j.push("dehors avant"); return 1; }, apres(e, g) { j.push("dehors apres " + g); } });
  bac.abonner("essai", "milieu", { avant(e) { j.push("milieu avant"); return 2; }, apres(e, g) { j.push("milieu apres " + g); } });
  const r = bac.aiguiller("essai", null, [4, 5], (a, b) => { j.push("coeur " + a + " " + b); return a + b; });
  T("les « avant » passent de l'exterieur vers l'interieur, puis le coeur, puis les « apres » en sens inverse",
    j.join(" | ") === "dehors avant | milieu avant | dedans avant | coeur 4 5 | dedans apres 3 | milieu apres 2 | dehors apres 1", j.join(" | "));
  T("le resultat du coeur revient a l'appelant", r === 9, r);
  T("l'ordre ne depend pas de l'ordre d'abonnement", bac.AIG_COUCHES.essai.map(c => c.nom).join() === "dehors,milieu,dedans", bac.AIG_COUCHES.essai.map(c => c.nom).join());

  /* Une simple fonction vaut « apres ». */
  let vu = null;
  bac.AIG_COUCHES.essai = [];
  bac.abonner("essai", "milieu", e => { vu = e.args.join("+") + "=" + e.resultat; });
  bac.aiguiller("essai", null, [1, 2], (a, b) => a + b);
  T("une simple fonction s'abonne a « apres » et lit les arguments et le resultat", vu === "1+2=3", vu);

  /* Modifier : les arguments a l'aller, le resultat au retour. */
  bac.AIG_COUCHES.essai = [];
  bac.abonner("essai", "dehors", { apres(e) { e.resultat = "[" + e.resultat + "]"; } });
  bac.abonner("essai", "milieu", { avant(e) { e.args[0] = e.args[0] * 10; } });
  T("modifier : « avant » change un argument, « apres » change le resultat", bac.aiguiller("essai", null, [2], a => "v" + a) === "[v20]", bac.aiguiller("essai", null, [2], a => "v" + a));

  /* Remplacer : ni l'interieur ni le coeur ; l'exterieur finit son tour. */
  bac.AIG_COUCHES.essai = [];
  const k = [];
  bac.abonner("essai", "dehors", { avant() { k.push("dehors avant"); }, apres(e) { k.push("dehors apres " + e.resultat); } });
  bac.abonner("essai", "milieu", { avant(e) { k.push("milieu avant"); if (e.args[0] === "stop") e.remplacer("remplace"); }, apres() { k.push("milieu apres"); } });
  bac.abonner("essai", "dedans", { avant() { k.push("dedans avant"); }, apres() { k.push("dedans apres"); } });
  const r2 = bac.aiguiller("essai", null, ["stop"], () => { k.push("coeur"); return "coeur"; });
  T("remplacer : le coeur et l'interieur ne tournent pas, l'exterieur finit, l'abonne qui remplace n'a pas d'« apres »",
    k.join(" | ") === "dehors avant | milieu avant | dehors apres remplace" && r2 === "remplace", k.join(" | ") + " => " + r2);
  k.length = 0;
  bac.aiguiller("essai", null, ["va"], () => { k.push("coeur"); return "coeur"; });
  T("sans remplacement, le meme abonne laisse tout passer", k.join(" | ") === "dehors avant | milieu avant | dedans avant | coeur | dedans apres | milieu apres | dehors apres coeur", k.join(" | "));

  /* Enfin : comme un try/finally autour de tout ce qui est plus a l'interieur. */
  bac.AIG_COUCHES.essai = [];
  const f = [];
  bac.abonner("essai", "dehors", { avant() { f.push("dehors avant"); return "D"; }, apres() { f.push("dehors apres"); }, enfin(e, garde) { f.push("dehors enfin " + garde); } });
  bac.abonner("essai", "milieu", { avant() { f.push("milieu avant"); return "M"; }, apres() { f.push("milieu apres"); }, enfin(e, garde) { f.push("milieu enfin " + garde); } });
  bac.abonner("essai", "dedans", { apres() { f.push("dedans apres"); } });
  bac.aiguiller("essai", null, [], () => { f.push("coeur"); });
  T("enfin : sans erreur, il passe apres l'« apres » du meme abonne, de l'interieur vers l'exterieur",
    f.join(" | ") === "dehors avant | milieu avant | coeur | dedans apres | milieu apres | milieu enfin M | dehors apres | dehors enfin D", f.join(" | "));
  f.length = 0;
  let recue = null;
  try { bac.aiguiller("essai", null, [], () => { f.push("coeur"); throw new Error("boum"); }); } catch (x) { recue = x.message; }
  T("enfin : si le coeur leve une erreur, les « enfin » passent, les « apres » non, et l'erreur arrive a l'appelant",
    f.join(" | ") === "dehors avant | milieu avant | coeur | milieu enfin M | dehors enfin D" && recue === "boum", f.join(" | ") + " => " + recue);
  bac.AIG_COUCHES.essai = [];
  f.length = 0; recue = null;
  bac.abonner("essai", "dehors", { enfin() { f.push("dehors enfin"); } });
  bac.abonner("essai", "milieu", { avant() { throw new Error("avant casse"); }, enfin() { f.push("milieu enfin"); } });
  try { bac.aiguiller("essai", null, [], () => { f.push("coeur"); }); } catch (x) { recue = x.message; }
  T("enfin : un « avant » qui leve une erreur arrete tout, sauf les « enfin » des abonnes plus a l'exterieur",
    f.join(" | ") === "dehors enfin" && recue === "avant casse", f.join(" | ") + " => " + recue);

  /* Appel dans l'appel : chaque appel a ses propres gardes. */
  bac.AIG_COUCHES.essai = [];
  const g = [];
  bac.abonner("essai", "dehors", { avant(e) { return e.args[0]; }, apres(e, garde) { g.push(garde); } });
  bac.aiguiller("essai", null, ["un"], () => { bac.aiguiller("essai", null, ["deux"], () => 0); });
  T("un appel dans l'appel ne melange pas ce que chacun a garde", g.join() === "deux,un", g.join());

  /* Sans rang : signale, et tout a l'interieur. Meme nom : remplace. */
  bac.AIG_COUCHES.essai = [];
  bac.abonner("essai", "inconnu", {});
  bac.abonner("essai", "dedans", {});
  T("un abonne sans rang est signale dans la console", erreurs.length === 1 && /inconnu/.test(erreurs[0]) && /AIG_ORDRE/.test(erreurs[0]), erreurs.join(" | "));
  T("un abonne sans rang passe apres tous ceux qui en ont un", bac.AIG_COUCHES.essai.map(c => c.nom).join() === "dedans,inconnu", bac.AIG_COUCHES.essai.map(c => c.nom).join());
  let n = 0;
  bac.abonner("essai", "dedans", () => { n += 1; });
  bac.abonner("essai", "dedans", () => { n += 10; });
  bac.aiguiller("essai", null, [], () => 0);
  T("se reabonner sous le meme nom remplace l'abonne precedent", n === 10 && bac.AIG_COUCHES.essai.filter(c => c.nom === "dedans").length === 1, n);
  T("un point sans abonne appelle simplement le coeur", bac.aiguiller("personne", null, [3], a => a * 2) === 6);

  bac.ecranDeclarer("a", { onglets: ["t1"], blocs: ["b1", "b2"] });
  bac.ecranDeclarer("b", { onglets: ["t1", "t2"], blocs: ["b3"], plateau: true });
  T("le registre retient les ecrans, leurs onglets et leurs blocs, sans doublon",
    bac.ecranConnu("a") && bac.ecranConnu("b") && !bac.ecranConnu("c") && !bac.ecranConnu("toString") && bac.onglets().join() === "t1,t2" && bac.blocs().join() === "b1,b2,b3",
    bac.onglets().join() + " / " + bac.blocs().join());
}

/* ---------- 2. Dans les sources ---------- */
console.log("\n--- Les abonnements dans les sources ---");
const ORDRE = vm.runInNewContext(fs.readFileSync(path.join(SRC, "aiguillage.js"), "utf8") + "\nAIG_ORDRE;", { console });
{
  const sources = ["ui.js", "ui2.js", "ui3.js", "lecons.js", "lots.js", ...require(path.join(SRC, "lots_build.js")).fichiers(),
    ...fs.readFileSync(path.join(SRC, "badges_build.js"), "utf8").match(/readFileSync\(path\.join\(__dirname, "([a-z_0-9]+\.js)"\)/g).map(x => x.match(/"([^"]+)"\)$/)[1])];
  const abonnements = [];
  for (const f of sources) {
    const code = fs.readFileSync(path.join(SRC, f), "utf8");
    for (const m of code.matchAll(/\babonner\(\s*"([^"]+)"\s*,\s*"([^"]+)"/g)) abonnements.push({ f, point: m[1], nom: m[2] });
    const libres = [...code.matchAll(/\babonner\(\s*(?!")/g)].length;
    T(f + " : chaque abonnement ecrit son point et son nom en clair", libres === 0, libres + " appel(s) a abonner() sans chaines");
  }
  for (const point of Object.keys(ORDRE)) {
    for (const nom of ORDRE[point]) {
      const l = abonnements.filter(a => a.point === point && a.nom === nom);
      T("« " + point + " » : l'abonne « " + nom + " » existe, une seule fois", l.length === 1, l.length + " abonnement(s) : " + l.map(a => a.f).join(", "));
    }
    T("« " + point + " » : aucun nom en double dans l'ordre", new Set(ORDRE[point]).size === ORDRE[point].length);
  }
  const sansRang = abonnements.filter(a => !(ORDRE[a.point] || []).includes(a.nom));
  T("chaque abonnement des sources a son rang dans AIG_ORDRE (" + abonnements.length + " abonnements)", !sansRang.length, sansRang.map(a => a.f + " : " + a.point + " / " + a.nom).join(" ; "));
}

/* ---------- 3 et 4. Dans la page ---------- */
(async () => {
  console.log("\n--- Le registre des ecrans, dans la page ---");
  const w = await ouvrir("fr", { fetch: true, attente: 2500 });
  const d = w.document, lire = x => w.eval(x);
  const ECRANS = lire("AIG_ECRANS"), noms = Object.keys(ECRANS);
  const attendus = ["home", "play", "puzzles", "debut", "friend", "legal", "prefs", "explore", "calendar", "train", "edit", "analyse", "jouer", "tournoi", "apprendre", "analyser", "parties", "charger", "ouvertures"];
  /* 2026-12-06 : l'entraineur d'ouvertures, « ouvertures » (lot ouvertures_ecran.js). */
  /* 2026-11-30 : l'arene des tournois du week-end, « tournoi » (tournoi.js). */
  /* 2026-11-29 (chantier 28) : Analyser s'ouvre sur un menu, « analyser »,
     et ses ecrans « parties » et « charger » (parties.js). */
  T("les 19 ecrans sont declares", attendus.every(n => noms.includes(n)) && noms.length === attendus.length, noms.join(", "));
  T("setMode passe par l'aiguillage et n'a ete remplace par personne", /aiguiller\("ecran"/.test(String(w.setMode)), String(w.setMode).slice(0, 80));
  T("chaque abonne de « ecran » est en place, dans l'ordre ecrit", lire("AIG_COUCHES.ecran.map(c=>c.nom).join()") === ORDRE.ecran.join(), lire("AIG_COUCHES.ecran.map(c=>c.nom).join()"));
  /* Lot 2 (29/11) : les points migres ont tous leurs abonnes dans la page
     (lecons.js se charge a part et peut manquer ici : il est tout a
     l'exterieur, on compare donc la fin de la liste). */
  /* Etape 1C (29/11) : les points du lot « coach », recolle par lire() comme deja venu. */
  for (const p of ["menu:vue", "partie:enregistree", "progression", "exercice:rate", "exercice:charge",
    "exercice:par-id", "exercice:resolu", "exercice:partiel", "exercice:explication", "coach:phrase", "coach:affiche",
    /* Etape 1C, deuxieme lot (29/11) : les fonctions que compte.js enveloppait. */
    "bilan:ouvrir", "badges:verifier", "menu:fermer", "menu:point", "menu:ouvrir", "compte:vue", "duel:cree", "duel:reponse",
    "lien:lire", "lien:appliquer"]) {
    const vus = lire("(AIG_COUCHES[" + JSON.stringify(p) + "]||[]).map(c=>c.nom).join()");
    const ecrit = ORDRE[p] || [];
    T("chaque abonne de « " + p + " » est en place, dans l'ordre ecrit", ecrit.join().endsWith(vus) && vus.split(",").length >= ecrit.length - (ecrit[0] === "lecons" ? 1 : 0), vus);
  }
  /* Le bouton « Recommencer l'exercice » repasse par loadPuzzle et tous ses
     abonnes (QCM du 29/11 : avant, pose avant les enveloppes, il les sautait). */
  T("btnRetry recharge l'exercice par loadPuzzle, avec ses abonnes",
    lire("(function(){const n=[];const v=AIG_COUCHES['exercice:charge'];AIG_COUCHES['exercice:charge']=[{nom:'espion',rang:-1,avant(){n.push('vu');},apres:null,enfin:null}].concat(v||[]);" +
      "const c=exerciceCharger;let coeur=0;exerciceCharger=function(){coeur++;};try{$('btnRetry').onclick();}finally{exerciceCharger=c;AIG_COUCHES['exercice:charge']=v;}return n.length===1&&coeur===1;})()"));

  const blocsPage = [...d.querySelectorAll('[id^="pane-"]')].map(e => e.id);
  const blocsDeclares = noms.flatMap(n => ECRANS[n].blocs);
  T("chaque bloc pane-... de la page appartient a un ecran declare", blocsPage.every(b => blocsDeclares.includes(b)), blocsPage.filter(b => !blocsDeclares.includes(b)).join(", "));
  T("chaque bloc declare existe dans la page", blocsDeclares.every(b => d.getElementById(b)), blocsDeclares.filter(b => !d.getElementById(b)).join(", "));
  T("aucun bloc n'appartient a deux ecrans", new Set(blocsDeclares).size === blocsDeclares.length);
  const onglets = [...d.querySelectorAll("#tabsNav button")].map(b => b.id), ongletsDeclares = noms.flatMap(n => ECRANS[n].onglets);
  T("chaque onglet de la barre est allume par au moins un ecran", onglets.every(o => ongletsDeclares.includes(o)), onglets.filter(o => !ongletsDeclares.includes(o)).join(", "));
  T("chaque onglet declare existe dans la barre", ongletsDeclares.every(o => onglets.includes(o)), ongletsDeclares.filter(o => !onglets.includes(o)).join(", "));
  for (const n of noms) {
    const visibles = ECRANS[n].onglets.filter(o => !d.getElementById(o).hidden);
    if (visibles.length > 1) T("« " + n + " » n'allume qu'un onglet visible", false, visibles.join(", "));
  }
  T("aucun ecran n'allume deux onglets visibles", true);

  const cache = id => d.getElementById(id).classList.contains("hide");
  const allumes = () => onglets.filter(o => d.getElementById(o).getAttribute("aria-current") === "page");
  let pb = [];
  for (const n of attendus) {
    w.setMode("home"); w.setMode(n);
    const f = ECRANS[n];
    if (lire("mode") !== n) pb.push(n + " : mode = " + lire("mode"));
    if (allumes().sort().join() !== f.onglets.slice().sort().join()) pb.push(n + " : onglets " + allumes().join("+"));
    for (const b of f.blocs) if (cache(b)) pb.push(n + " : son bloc " + b + " est masque");
    if (cache("appLayout") !== !f.plateau) pb.push(n + " : #appLayout " + (cache("appLayout") ? "masque" : "montre"));
    /* Depuis l'accueil, qui masque tout : aucun autre bloc ne doit etre a l'ecran. */
    const autres = blocsDeclares.filter(b => !f.blocs.includes(b) && !cache(b));
    if (autres.length) pb.push(n + " : blocs en trop " + autres.join("+"));
  }
  T("ouvrir un ecran depuis l'accueil : son nom, ses onglets et pas d'autres, ses blocs et pas d'autres (14 ecrans)", !pb.length, pb.join(" ; "));

  /* Tous les passages : les onglets allumes sont toujours ceux de la fiche,
     et aucun bloc d'un autre ecran n'est montre, sans exception. L'ancien
     programme laissait les Preferences sous l'ecran du sprint et le panneau
     d'une lecon sous l'editeur, le sprint ou l'exploration (corrige le
     2026-11-29, accord d'Alexandre) : sans accueil entre les deux, ces
     passages-la sont rejoues ici. */
  pb = [];
  for (const a of attendus) for (const b of attendus) {
    w.setMode("home"); w.setMode(a); w.setMode(b);
    const f = ECRANS[b];
    if (lire("mode") !== b) pb.push(a + ">" + b + " : mode");
    if (allumes().sort().join() !== f.onglets.slice().sort().join()) pb.push(a + ">" + b + " : onglets " + allumes().join("+"));
    const autres = blocsDeclares.filter(x => !f.blocs.includes(x) && !cache(x));
    if (autres.length) pb.push(a + ">" + b + " : blocs en trop " + autres.join("+"));
    for (const x of f.blocs) if (cache(x)) pb.push(a + ">" + b + " : " + x + " masque");
  }
  T("les 196 passages d'un ecran a l'autre : onglets et blocs de la fiche d'arrivee", !pb.length, pb.slice(0, 8).join(" ; "));
  w.setMode("home"); w.setMode("pas-un-ecran");
  T("un nom inconnu s'ouvre comme avant : sans bloc ni onglet, sur le plateau", lire("mode") === "pas-un-ecran" && !allumes().length && !cache("appLayout") && blocsDeclares.every(cache), lire("mode") + " " + allumes().join());
  T("le registre n'a pas retenu le nom inconnu", !lire('ecranConnu("pas-un-ecran")'));
  w.setMode("home");
  T("aucune fiche ne porte plus d'exception (garde, laisseTourner)", noms.every(n => !("garde" in ECRANS[n]) && !("laisseTourner" in ECRANS[n])), noms.filter(n => "garde" in ECRANS[n] || "laisseTourner" in ECRANS[n]).join(", "));
  /* Trois ecrans de suite, sans repasser par l'accueil : le bloc d'un ecran
     du plateau ne doit pas reparaitre apres un detour par une page. */
  pb = [];
  for (const [a, b, c] of [["debut", "explore", "edit"], ["debut", "prefs", "train"], ["debut", "jouer", "analyse"], ["puzzles", "prefs", "train"], ["train", "prefs", "train"], ["debut", "edit", "analyse"]]) {
    w.setMode("home"); w.setMode(a); w.setMode(b); w.setMode(c);
    const autres = blocsDeclares.filter(x => !ECRANS[c].blocs.includes(x) && !cache(x));
    if (autres.length) pb.push(a + ">" + b + ">" + c + " : " + autres.join("+"));
  }
  T("un detour par une page ne laisse aucun bloc en trop (lecon, preferences)", !pb.length, pb.join(" ; "));

  console.log("\n--- Arriver sur Analyser range ce qui trainait (defauts d'origine corriges le 2026-11-29) ---");
  const fin = d.getElementById("resultBanner");
  for (const ecran of ["edit", "analyse"]) {
    w.setMode("home"); w.setMode("play");
    fin.classList.remove("hide");
    w.setMode(ecran);
    T("« " + ecran + " » : le bandeau de fin de la partie d'avant est masque", fin.classList.contains("hide"));
  }
  /* Un sprint, puis une seance de coordonnees, simules par leur etat seul. */
  w.setMode("home"); w.setMode("train");
  lire('rush={timer:0,score:3,history:[]};document.body.classList.add("rush-on");1');
  w.setMode("edit");
  T("Analyser arrete un sprint en cours, comme les autres onglets", lire("rush===null") && !d.body.classList.contains("rush-on") && lire("mode") === "edit", String(lire("rush")));
  T("le bandeau « Sprint termine » ne reste pas sur l'editeur", fin.classList.contains("hide"));
  w.setMode("home"); w.setMode("train");
  lire("coord={timer:0,score:2};1");
  w.setMode("analyse");
  T("l'exploration arrete une seance de coordonnees en cours", lire("coord===null") && lire("mode") === "analyse", String(lire("coord")));
  T("le bandeau de fin des coordonnees ne reste pas sur l'exploration", fin.classList.contains("hide"));
  w.setMode("home"); w.setMode("train");
  lire('rush={timer:0,score:1,history:[]};1');
  w.setMode("train");
  T("revenir sur l'ecran du sprint ne l'arrete pas", lire("rush!==null"));
  lire("rush=null;1");
  w.setMode("home");

  console.log("\n--- Jouer et Apprendre n'empruntent plus Explorer ---");
  const appels = [];
  for (const n of ["renderExplore", "corrActualiser", "corrRendre", "jouerRendre", "apRendre"]) { const av = w[n]; w[n] = function () { appels.push(n); return av.apply(this, arguments); }; }
  const modesVus = [];
  const obs = new w.MutationObserver(l => { for (const m of l) modesVus.push(d.body.dataset.mode); });
  obs.observe(d.body, { attributes: true, attributeFilter: ["data-mode"] });
  /* Les passages plus haut ont ouvert Explorer pour de bon : on efface la
     marque de son arrivee, pour voir que Jouer ne la repose pas. */
  d.getElementById("pane-explore").classList.remove("arrivee", "arrivee-d", "arrivee-g");
  d.getElementById("tab-jouer").click();
  T("Jouer : l'ecran s'ouvre sans redessiner Explorer", lire("mode") === "jouer" && appels.includes("jouerRendre") && !appels.includes("renderExplore"), appels.join(","));
  T("Jouer : la liste des parties est redemandee au serveur tout de suite, sans attendre un minuteur", appels.filter(x => x === "corrActualiser").length === 1, appels.join(","));
  T("Jouer : le bloc d'Explorer reste masque et sans marque d'arrivee", cache("pane-explore") && !/arrivee/.test(d.getElementById("pane-explore").className), d.getElementById("pane-explore").className);
  appels.length = 0;
  d.getElementById("tab-apprendre").click();
  T("Apprendre : l'ecran s'ouvre sans redessiner Explorer", lire("mode") === "apprendre" && appels.includes("apRendre") && !appels.includes("renderExplore"), appels.join(","));
  T("Apprendre : la liste des parties par correspondance n'est pas redemandee", !appels.includes("corrActualiser"), appels.join(","));
  await new Promise(r => setTimeout(r, 50));
  obs.disconnect();
  T("body n'a jamais porte data-mode=\"explore\" pendant ces deux ouvertures", !modesVus.includes("explore") && modesVus.length >= 2, modesVus.join(","));
  appels.length = 0;
  d.getElementById("tab-explore").click();
  T("Explorer, lui, se redessine toujours a l'ouverture", lire("mode") === "explore" && appels.includes("renderExplore") && !cache("pane-explore"), appels.join(","));
  const corr = fs.readFileSync(path.join(SRC, "corr.js"), "utf8"), jouer = fs.readFileSync(path.join(SRC, "jouer.js"), "utf8"), ap = fs.readFileSync(path.join(SRC, "apprendre.js"), "utf8");
  T("corr.js n'a plus de contournement par minuteur sur l'ecran Explorer", !/"explore"/.test(corr));
  T("jouer.js et apprendre.js ne nomment plus l'ecran Explorer", !/"explore"/.test(jouer) && !/"explore"/.test(ap) && !/pane-explore/.test(jouer + ap));

  console.log("\n" + "=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
