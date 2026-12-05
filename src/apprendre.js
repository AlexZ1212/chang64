/* chang64 - l'onglet « Apprendre » : le chemin de chapitres, le test de
 * placement, les boss, « Reprendre un coup » (2026-11-22)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Decisions d'Alexandre (21 et 22/11/2026) :
 * - un cinquieme onglet, en deuxieme position ; Jouer reste l'accueil ;
 * - « Je debute » est le chapitre 1 du chemin : sa progression (chang64:debut),
 *   son badge et l'adresse #start ne changent pas ;
 * - le chapitre suivant s'ouvre quand les lecons du precedent sont finies ET
 *   que son boss est battu (decision du 22/11 au soir, qui remplace « le boss
 *   est facultatif ») ; apres trois defaites contre un boss, la suite s'ouvre
 *   quand meme, pour que personne ne reste bloque ; un chapitre deja ouvert
 *   chez un joueur le reste ; seul le test de placement fait sauter des
 *   chapitres ;
 * - le test se propose par une carte dans l'onglet, jamais par une fenetre ; il
 *   s'arrete apres deux erreurs de suite ;
 * - le boss des chapitres 2 et 3 est l'ordinateur debutant avec un handicap ;
 * - « Reprendre un coup » n'existe que dans les parties du chemin (premiere
 *   partie, boss) ; une partie a handicap, ou dans laquelle on a repris un
 *   coup, est un entrainement : ni Elo ni badges ;
 * - le bouton « Je debute » de l'accueil suit la progression, puis disparait.
 *
 * Le contenu des chapitres est dans chemin/ (un fichier par chapitre, voir
 * chemin/LISEZ-MOI.md) ; chemin_build.js en tire data/chemin-<langue>.json et
 * le resume CHEMIN_PLAN pose ici. Le moteur des lecons est celui de « Je
 * debute » (ui3.js), qui joue le chapitre designe par lecon / leconCh.
 *
 * Colle apres jouer.js et avant navigation.js (badges_build.js). */
const CHEMIN_PLAN = __CHEMIN_PLAN__;   /* [{id:"debut"},{id,n,boss,s,h,d,k}] dans l'ordre du chemin (s : section, h : hors du test, k : le joueur a les Noirs, v : la nulle bat le boss, l : ouvert apres les bases, m : makruk) */
const CHEMIN_TEST = __CHEMIN_TEST__;   /* nombre de positions du test de placement */
const CHEMIN_CLE = "chang64:chemin";
/* Le badge de chaque section apres les bases, par rang de section (2026-12-01,
   « Tacticien » valide par Alexandre ; « Stratege » le 02/12 ; « Finaliste », « Grand ouvert » et « Dur à cuire » le 03/12, « Tête froide », « Bâtisseur », « Fin connaisseur » et « Magicien » le 05/12). */
const CHEMIN_SECTION_BADGE = { 1: "tactique_fini", 2: "strategie_fini", 3: "finales_fini", 4: "ouvertures_fini", 5: "defendre_fini", 6: "penser_fini", 7: "milieu_fini", 8: "finales5_fini", 9: "combinaisons_fini" };
/* Le meme, repere par le premier chapitre de la section (2026-12-05) : son
   rang change quand d'autres sections arrivent avant elle. « Grand voyageur ». */
const CHEMIN_SECTION_BADGE_DE = { pendule: "autour_fini" };
/* Defaites contre un boss apres lesquelles le chapitre suivant s'ouvre quand meme. */
const BOSS_ESSAIS = 3;

/* Progression du chemin, hors chapitre 1 :
   v : 2 depuis que le boss ouvre la suite (2026-11-22) ;
   c : par chapitre, { e, x, f, b } (etape et exercice ou l'on est, etapes
       reussies ; l'indice n, celui du boss, y entre quand il est battu ;
       b : parties perdues contre le boss, de 1 a BOSS_ESSAIS, absent sinon) ;
   o : chapitres ouverts d'office : par le test de placement, ou parce qu'ils
       l'etaient deja sous la regle d'avant (voir cheminHerite) ;
   p : le test, { t: date, n: bonnes reponses, e: chapitre d'entree ou "fin",
       f: force de l'ordinateur retenue } ou { x: 1 } s'il a ete ecarte. */
let chemin = { v: 2, c: {}, o: [], p: null };
let cheminD = null;            /* data/chemin-<langue>.json */
let cheminFiches = null;       /* data/fiches-<langue>.json */
let cheminLu = false;
let cheminOrigine = "home";    /* l'ecran ou la croix d'une lecon ramene */
const leconsEtat = {};         /* etat a l'ecran des chapitres deja ouverts */

function cheminIndex(id) { return CHEMIN_PLAN.findIndex(c => c.id === id); }
/* Le premier chapitre que le test de placement ne couvre pas, ou -1. */
function cheminHors() { return CHEMIN_PLAN.findIndex(c => c.h); }
function cheminCh(id) { return cheminD ? cheminD.chapitres.find(c => c.id === id) || null : null; }
function cheminEtapes(id) { const c = cheminCh(id); return c && c.etapes ? c.etapes : null; }

/* Les chapitres ouverts sous la regle d'avant le 2026-11-22 (les lecons du
   precedent finies, boss battu ou non), pour une progression ecrite avant
   (v different de 2) : ils restent ouverts. Sert aussi a la fusion du compte
   (cpFusion, compte.js), qui recoit la progression d'un autre appareil. */
function cheminHerite(d) {
  const out = [];
  if (!d || typeof d !== "object" || d.v === 2 || !d.c || typeof d.c !== "object") return out;
  for (let i = 2; i < CHEMIN_PLAN.length; i++) {
    const av = CHEMIN_PLAN[i - 1], s = d.c[av.id];
    if (s && Array.isArray(s.f) && new Set(s.f.filter(k => Number.isInteger(k) && k >= 0 && k < av.n)).size >= av.n) out.push(CHEMIN_PLAN[i].id);
  }
  return out;
}
function cheminNormaliser(d) {
  const o = { v: 2, c: {}, o: [], p: null };
  if (!d || typeof d !== "object") return o;
  if (d.c && typeof d.c === "object") for (const id in d.c) {
    const i = cheminIndex(id), s = d.c[id];
    if (i < 1 || !s || typeof s !== "object") continue;
    const n = CHEMIN_PLAN[i].n;
    o.c[id] = { e: Number.isInteger(s.e) && s.e >= 0 && s.e <= n ? s.e : 0, x: Number.isInteger(s.x) && s.x >= 0 ? s.x : 0,
      f: Array.isArray(s.f) ? Array.from(new Set(s.f.filter(k => Number.isInteger(k) && k >= 0 && k <= n))).sort((a, b) => a - b) : [] };
    if (Number.isInteger(s.b) && s.b > 0) o.c[id].b = Math.min(s.b, BOSS_ESSAIS);
  }
  if (Array.isArray(d.o)) o.o = d.o.filter(id => cheminIndex(id) >= 0);
  o.o = Array.from(new Set(o.o.concat(cheminHerite(d))));
  if (d.p && typeof d.p === "object") o.p = d.p;
  /* « Tout trouve » au test (entree « fin ») date d'avant les chapitres que
     le test ne couvre pas (2026-12-01, section Tactique) : le joueur entre au
     premier d'entre eux, au lieu de rester devant une porte fermee. */
  const hors = cheminHors();
  if (o.p && o.p.e === "fin" && hors >= 0) {
    o.p = Object.assign({}, o.p, { e: CHEMIN_PLAN[hors].id });
    if (!o.o.includes(CHEMIN_PLAN[hors].id)) o.o.push(CHEMIN_PLAN[hors].id);
  }
  return o;
}
async function cheminLire() {
  if (cheminLu) return;
  cheminLu = true;
  try { const r = await window.storage.get(CHEMIN_CLE); if (r && r.value) chemin = cheminNormaliser(JSON.parse(r.value)); } catch (e) {}
}
function cheminEcrire() {
  try { window.storage.set(CHEMIN_CLE, JSON.stringify(chemin)); } catch (e) {}
  cheminMaj();
}
/* Appele par debutSauver (ui3.js) quand la lecon a l'ecran n'est pas « Je debute ». */
function cheminSauver() {
  if (lecon === debut || !leconCh) return;
  const perdues = (chemin.c[leconCh] || {}).b;
  chemin.c[leconCh] = { e: lecon.e, x: lecon.x, f: lecon.faites.slice().sort((a, b) => a - b) };
  if (perdues) chemin.c[leconCh].b = perdues;
  cheminEcrire();
}
/* Une progression venue du compte (compte.js) : on l'adopte sans l'ecrire. */
function cheminAdopter(v) {
  chemin = cheminNormaliser(v); cheminLu = true;
  for (const id in leconsEtat) if (chemin.c[id] && lecon !== leconsEtat[id]) delete leconsEtat[id];
  if (chemin.p && chemin.p.f && typeof botLevel !== "undefined" && mode !== "play") { botLevel = chemin.p.f; if (typeof syncForce === "function") syncForce(); }
  cheminMaj();
  cheminRattraper();
}
function debutAdopter(v) {
  if (!v || typeof v !== "object") return;
  const E = debutEtapes();
  if (Array.isArray(v.f)) debut.faites = Array.from(new Set(debut.faites.concat(v.f.filter(i => Number.isInteger(i) && i >= 0 && i < E.length))));
  if (!(mode === "debut" && lecon === debut) && Number.isInteger(v.e) && v.e >= 0 && v.e < E.length) {
    debut.e = v.e; debut.x = Number.isInteger(v.x) && v.x >= 0 && v.x < E[v.e].exos.length ? v.x : 0;
  }
  debut.charge = true;
  cheminMaj();
  cheminRattraper();
}

/* ---------- Ou en est chaque chapitre ---------- */
function cheminEtat(i) {
  const c = CHEMIN_PLAN[i];
  if (c.id === "debut") {
    const E = debutEtapes(), avec = E.map((et, k) => et.exos.length ? k : -1).filter(k => k >= 0);
    const faits = avec.filter(k => debut.faites.includes(k)).length;
    return { total: avec.length, faits: faits, fini: faits >= avec.length, boss: debut.faites.includes(E.length - 1), defaites: 0,
      etape: Math.min(debut.e, E.length - 1) + 1, etapes: E.length, commence: debut.faites.length > 0 || debut.e > 0 || debut.x > 0 };
  }
  const s = chemin.c[c.id] || { e: 0, x: 0, f: [] }, faits = s.f.filter(k => k < c.n).length;
  return { total: c.n, faits: faits, fini: faits >= c.n, boss: s.f.includes(c.n), defaites: s.b || 0,
    etape: Math.min(s.e, c.n) + 1, etapes: c.n + (c.boss ? 1 : 0), commence: s.f.length > 0 || s.e > 0 || s.x > 0 };
}
/* Un chapitre est passe quand ses lecons sont finies et son boss battu, ou
   perdu BOSS_ESSAIS fois. « Je debute » n'a pas de boss. */
function cheminPasse(i) {
  const c = CHEMIN_PLAN[i], e = cheminEtat(i);
  return e.fini && (!c.boss || e.boss || e.defaites >= BOSS_ESSAIS);
}
function cheminOuvert(i) {
  if (i <= 0) return true;
  return chemin.o.includes(CHEMIN_PLAN[i].id) || cheminPasse(i - 1) || (!!CHEMIN_PLAN[i].l && cheminBasesPassees());
}
/* Chapitres libres (l, chapitres 39 a 41, QCM d'Alexandre du 05/12) : ouverts
   des que « Les bases » (section 0) sont passees, chacun sans attendre les autres. */
function cheminBasesPassees() {
  let der = -1;
  CHEMIN_PLAN.forEach((c, i) => { if (!c.s) der = i; });
  return der >= 0 && cheminPasse(der);
}
/* Les lecons du chapitre sont finies, mais son boss tient encore la suite
   fermee ; avant un chapitre libre, deja ouvert, le boss non passe compte encore. */
function cheminBossBarre(i) {
  if (i + 1 >= CHEMIN_PLAN.length || !cheminEtat(i).fini) return false;
  return CHEMIN_PLAN[i + 1].l ? !cheminPasse(i) : !cheminOuvert(i + 1);
}
/* Le chapitre a continuer : le premier non fini a partir de l'entree donnee
   par le test, ou celui dont le boss barre la suite ; -1 quand il n'en reste
   pas. */
function cheminCourant() {
  let d = 0;
  if (chemin.p && chemin.p.e) d = chemin.p.e === "fin" ? CHEMIN_PLAN.length : Math.max(0, cheminIndex(chemin.p.e));
  for (let i = d; i < CHEMIN_PLAN.length; i++) if (!cheminEtat(i).fini || cheminBossBarre(i)) return i;
  return -1;
}
function cheminCommence() {
  if (chemin.p && chemin.p.t) return true;
  for (let i = 0; i < CHEMIN_PLAN.length; i++) if (cheminEtat(i).commence) return true;
  return false;
}

/* ---------- Chargement ---------- */
let cheminAttente = null;
function cheminCharger() {
  if (cheminD) return Promise.resolve(cheminD);
  if (!cheminAttente) {
    const lire = l => fetch("/data/chemin-" + l + ".json").then(r => { if (!r.ok) throw new Error("chemin"); return r.json(); });
    cheminAttente = lire(LANG).catch(() => lire("en")).then(d => { cheminD = d; return d; })
      .catch(() => { cheminAttente = null; return null; });
  }
  return cheminAttente;
}
function fichesCharger() {
  if (cheminFiches) return Promise.resolve(cheminFiches);
  const lire = l => fetch("/data/fiches-" + l + ".json").then(r => { if (!r.ok) throw new Error("fiches"); return r.json(); });
  return lire(LANG).catch(() => lire("en")).then(d => { cheminFiches = d; return d; }).catch(() => null);
}
async function cheminPret(avecDonnees) {
  await Promise.all([typeof debutLire === "function" ? debutLire() : null, cheminLire()]);
  if (avecDonnees) await cheminCharger();
}

/* ---------- Ouvrir un chapitre ---------- */
function cheminActiver(id) {
  leconCh = id;
  if (id === "debut") { lecon = debut; return; }
  if (!leconsEtat[id]) {
    const s = chemin.c[id] || {};
    leconsEtat[id] = { e: s.e | 0, x: s.x | 0, faites: Array.isArray(s.f) ? s.f.slice() : [], ok: false, occupe: false, gen: 0 };
  }
  lecon = leconsEtat[id];
}
async function cheminOuvrirChapitre(i, origine) {
  const c = CHEMIN_PLAN[i]; if (!c) return;
  await cheminPret(c.id !== "debut");
  if (!cheminOuvert(i)) return;
  if (c.id !== "debut" && !cheminEtapes(c.id)) {
    /* Hors ligne et jamais charge : on le dit, sans ouvrir un ecran vide. */
    if (typeof objAnnoncer === "function") objAnnoncer("defi", t("Lesson not loaded"), t("Check your connection and try again."));
    return;
  }
  testArreter();
  cheminActiver(c.id);
  cheminOrigine = origine || (mode === "home" ? "home" : "apprendre");
  if (mode === "debut") debutCharger(); else setMode("debut");
  goTop();
}
function cheminRetour() { return cheminOrigine === "home" ? "home" : "apprendre"; }

/* ---------- Fin d'etape : le boss, puis la suite (appele par debutCharger) ---------- */
function leconFinRendre(et, ex) {
  const L = $("appLayout");
  if (L) delete L.dataset.test;
  const titre = leconCh === "debut" ? t("I'm a beginner") : (cheminCh(leconCh) || {}).titre || "";
  if ($("debutTeteTitre")) $("debutTeteTitre").textContent = titre;
  if ($("leconChap")) $("leconChap").textContent = titre;
  for (const id of ["testPastilles", "testActions", "testResultat"]) if ($(id)) $(id).classList.add("hide");
  for (const id of ["debutActions", "debutTitre", "debutIntro"]) if ($(id)) $(id).classList.remove("hide");
  const zone = $("leconBoss"); if (!zone) return;
  const boss = !ex && et && et.boss;
  zone.classList.toggle("hide", !boss);
  if (!boss) return;
  const i = cheminIndex(leconCh), battu = lecon.faites.includes(lecon.e), suivant = i + 1 < CHEMIN_PLAN.length && cheminOuvert(i + 1);
  const fait = $("leconBossFait");
  fait.classList.toggle("hide", !battu);
  fait.textContent = battu ? (et.boss.gagne || t("Boss beaten")) : "";
  $("btnLeconBoss").textContent = battu ? t("Play the boss again") : t("Face the boss");
  /* Ce que le boss ouvre, dit sous les boutons. Le dernier chapitre n'ouvre rien. */
  const dernier = i + 1 >= CHEMIN_PLAN.length, perdues = cheminEtat(i).defaites, passe = suivant && perdues >= BOSS_ESSAIS;
  const note = $("leconBossNote");
  if (note) {
    const texte = battu || dernier ? "" : !suivant ? (perdues ? bossCompte(i, perdues) : t("Beat the boss to open the next chapter."))
      : passe ? t("The next chapter is open. Come back and beat this boss whenever you like.") : "";
    note.textContent = texte;
    note.classList.toggle("hide", !texte);
  }
  $("btnLeconBoss").classList.toggle("primary", !battu && !passe);
  $("btnLeconSuite").textContent = suivant ? t("Next chapter") : t("Back to the path");
  $("btnLeconSuite").classList.toggle("primary", battu || passe);
  /* Sous le boss : le motif du chapitre dans Resoudre, ou sa finale dans
     Explorer (champ finale, chapitres 17 et 18 ; QCM du 02/12). */
  const th = (cheminCh(leconCh) || {}).theme, fin = leconFinale();
  $("leconTheme").classList.toggle("hide", !th && !fin);
  $("btnLeconTheme").textContent = fin ? t("Practise: {nom} →", { nom: t(fin.name) }) : t("Practise this theme in Solve →");
}
function leconFinale() {
  const id = (cheminCh(leconCh) || {}).finale;
  return id && typeof ENDGAMES !== "undefined" ? ENDGAMES.find(x => x.id === id) || null : null;
}
if ($("btnLeconSuite")) $("btnLeconSuite").onclick = () => {
  const i = cheminIndex(leconCh);
  if (i + 1 < CHEMIN_PLAN.length && cheminOuvert(i + 1)) cheminOuvrirChapitre(i + 1, cheminOrigine);
  else { setMode("apprendre"); goTop(); }
};
if ($("btnLeconTheme")) $("btnLeconTheme").onclick = () => {
  const th = (cheminCh(leconCh) || {}).theme, fin = leconFinale();
  if (fin && typeof applyDeepLink === "function") { applyDeepLink({ kind: "train", id: fin.id }); goTop(); return; }
  if (th && typeof applyDeepLink === "function") { applyDeepLink({ kind: "theme", name: th }); goTop(); }
};

/* ---------- Parties du chemin : le boss, et « Reprendre un coup » ---------- */
/* La partie lancee par le chemin : { ch, fen, r } (r : un coup a ete repris).
   Gardee hors du compte : elle ne vaut que pour la partie en cours ici. */
let cheminPartie = null, cheminDepart = false;
try { cheminPartie = JSON.parse(localStorage.getItem("chang64:cheminPartie") || "null"); } catch (e) { cheminPartie = null; }
function cheminPartieGarder() {
  try { if (cheminPartie) localStorage.setItem("chang64:cheminPartie", JSON.stringify(cheminPartie)); else localStorage.removeItem("chang64:cheminPartie"); } catch (e) {}
}
function cheminPartieActive() {
  try {
    return !!cheminPartie && mode === "play" && !!gameStarted && !isReviewGame && (cheminPartie.fen || null) === (gameStartFen || null);
  } catch (e) { return false; }
}
/* Entrainement : un handicap, un coup repris, ou le reglage « Entrainement »
   allume au depart (e). Ni Elo (elo.js) ni badges de partie (badges.js) ; la
   partie reste dans « Tes parties ». */
function partieEntrainement() { return cheminPartieActive() && !!(cheminPartie.fen || cheminPartie.r || cheminPartie.e); }

/* ---------- Reglage « Entrainement » (2026-11-24) ----------
   Choix d'Alexandre (QCM du 24/11) : un interrupteur sous la force, choisi
   AVANT la partie et jamais pendant (il se grise en partie, ui.js). Allume,
   toute partie contre l'ordinateur est un entrainement des le depart :
   « Reprendre le coup » est la toute la partie, ni Elo ni badges. Eteint, la
   partie est classee et rien ne l'aide. La pendule garde la cadence choisie :
   reprendre rend la position, pas les secondes (undoGame, ui.js). Le reglage
   reste comme on l'a laisse d'une partie a l'autre, « Jouer maintenant » de
   l'accueil compris ; la fenetre « Pret » le rappelle. La partie elle-meme
   devient une « partie du chemin » sans chapitre (ch: null, e: 1) : le bouton,
   la note et les exclusions existent deja pour elles. */
const ENTRAINEMENT_CLE = "chang64:entrainement";
let entrainementOn = false;
try { entrainementOn = localStorage.getItem(ENTRAINEMENT_CLE) === "1"; } catch (e) {}
function entrainementSync() {
  const b = $("entrainementSwitch"), a = $("entrainementAide");
  if (b) b.setAttribute("aria-checked", String(entrainementOn));
  if (a) a.classList.toggle("hide", !entrainementOn);
}
if ($("entrainementSwitch")) $("entrainementSwitch").addEventListener("click", () => {
  if (typeof gameStarted !== "undefined" && gameStarted && typeof gameFinished === "function" && !gameFinished() && mode === "play") return;
  entrainementOn = !entrainementOn;
  try { localStorage.setItem(ENTRAINEMENT_CLE, entrainementOn ? "1" : "0"); } catch (e) {}
  entrainementSync();
});
entrainementSync();
/* Boss a la pendule (champ pendule, chapitre 39, QCM d'Alexandre du 05/12) :
   la cadence du boss est posee pour sa partie ; celle choisie dans Jouer revient
   a la partie neuve suivante (la cadence de la partie sert encore a sa fin :
   badges, partie gardee, PGN). */
let cheminCadence = null;
function cheminCadenceRendre() {
  if (!cheminCadence) return;
  const c = cheminCadence; cheminCadence = null;
  /* Le joueur a choisi une autre cadence dans Jouer entre-temps : la sienne reste. */
  if (tcCat !== c.boss.cat || tcIdx !== c.boss.idx) return;
  tcCat = c.cat; tcIdx = c.idx;
  if (typeof syncTC === "function") syncTC();
}
function cheminLancerPartie(ch, fen, niveau, pendule) {
  cheminCadenceRendre();
  cheminPartie = Object.assign({ ch: ch, fen: fen || null, r: 0 }, pendule ? { pendule: pendule } : {}); cheminPartieGarder();
  /* Le joueur a les Noirs (champ noir du chapitre, 2026-12-03) : pour cette
     partie seulement, la couleur choisie dans Jouer est rendue aussitot. */
  const noir = !!(CHEMIN_PLAN[cheminIndex(ch)] || {}).k, choix = colorMode;
  colorMode = noir ? "b" : "w"; myColor = noir ? B : W;
  if (typeof syncColorSeg === "function") syncColorSeg();
  botLevel = niveau || 1;
  if (typeof syncForce === "function") syncForce();
  let cadence = null;
  if (pendule) {
    const [m, inc] = pendule.split("+").map(Number);
    for (const c of TC_CATS) c.items.forEach((it, k) => { if (!cadence && it[0] === m && it[1] === inc) cadence = { cat: c.id, idx: k }; });
  }
  if (cadence) { cheminCadence = { cat: tcCat, idx: tcIdx, boss: cadence }; tcCat = cadence.cat; tcIdx = cadence.idx; if (typeof syncTC === "function") syncTC(); }
  else pendingNoClock = true;
  if (fen) pendingStartFen = fen;
  cheminDepart = true;
  try { setMode("play", { fresh: true }); } finally {
    cheminDepart = false;
    if (noir) { colorMode = choix; if (typeof syncColorSeg === "function") syncColorSeg(); }
  }
  goTop();
}
if ($("btnLeconBoss")) $("btnLeconBoss").onclick = () => {
  const et = leconEtapes()[lecon.e];
  if (et && et.boss && et.boss.makruk) cheminMakrukBoss(leconCh, et.boss);
  else if (et && et.boss) cheminLancerPartie(leconCh, et.boss.fen, et.boss.niveau, et.boss.pendule);
};
/* Boss du makruk (chapitre 40, QCM d'Alexandre du 05/12) : une partie contre
   l'ordinateur du makruk, sur son plateau. niveau 1 du chapitre = Facile
   (NIVEAUX[0] de makruk.js). Chaque partie finie contre lui compte comme
   celle d'un boss d'echecs ; a la fermeture, la lecon se redessine. */
function cheminMakrukBoss(ch, boss) {
  const i = cheminIndex(ch); if (i < 1 || typeof makrukCharger !== "function") return;
  makrukCharger(() => window.ouvrirMakruk($("btnLeconBoss"), { boss: { niveau: Math.max(0, (boss.niveau || 1) - 1), gagne: boss.gagne,
    fin: issue => { cheminBossCompter(i, issue); },
    ferme: () => { if (mode === "debut" && leconCh === ch) debutCharger(); } } }));
}
/* La premiere partie de « Je debute » est une partie du chemin : on peut y
   reprendre un coup. Sans reprise, elle compte comme avant. */
if (typeof debutPremierePartie === "function") {
  const av = debutPremierePartie;
  debutPremierePartie = function () {
    cheminPartie = { ch: "debut", fen: null, r: 0 }; cheminPartieGarder();
    cheminDepart = true;
    try { return av.apply(this, arguments); } finally { cheminDepart = false; }
  };
  if ($("btnDebutPartie")) $("btnDebutPartie").onclick = debutPremierePartie;
}
/* Toute autre partie neuve n'est plus une partie du chemin ; avec le reglage
   « Entrainement » allume, elle est un entrainement des le depart (avant
   newGame : la fenetre « Pret » qu'elle ouvre le dit deja). Sa position de
   depart est notee, pour « Jouer contre l'ordinateur depuis ici » (Analyser). */
if (typeof newGame === "function") {
  const av = newGame;
  newGame = function () {
    if (!cheminDepart) {
      cheminCadenceRendre();
      cheminPartie = entrainementOn ? { ch: null, fen: pendingStartFen || null, r: 0, e: 1 } : null;
      cheminPartieGarder();
    }
    return av.apply(this, arguments);
  };
}
function repriseMaj() {
  const b = $("btnReprendre"), n = $("entrainementNote"); if (!b || !n) return;
  const active = cheminPartieActive();
  let finie = false;
  try { finie = !!resultInfo || resigned !== null || isFlagged() || !game.moves().length || game.isDraw(); } catch (e) {}
  b.classList.toggle("hide", !active || finie);
  let bloque = true;
  try { bloque = busy || game.turn !== myColor || game.history.length < 2; } catch (e) {}
  b.disabled = bloque;
  n.classList.toggle("hide", !(active && partieEntrainement()));
}
if (typeof refreshGame === "function") {
  const av = refreshGame;
  refreshGame = function () { const r = av.apply(this, arguments); repriseMaj(); return r; };
}
if ($("btnReprendre")) $("btnReprendre").onclick = () => {
  if (!cheminPartieActive() || busy || game.turn !== myColor || game.history.length < 2) return;
  if (reviewGame && typeof vueActuelle === "function") vueActuelle();
  undoGame();
  cheminPartie.r = 1; cheminPartieGarder();
  repriseMaj();
  if (typeof focusBoard === "function") focusBoard();
};
/* Le boss est battu : la marque entre dans la progression, une fois la
   partie enregistree (jamais pendant qu'elle se joue). Une partie perdue
   contre lui se compte : a la troisieme, le chapitre suivant s'ouvre. */
if (typeof saveFinishedGame === "function") {
  /* Point « partie:enregistree » (aiguillage.js). */
  abonner("partie:enregistree", "apprendre", {
    avant() { return gameSaved; },
    apres(e, avant) {
      if (!avant && gameSaved && resultInfo) { try { bossFin(); } catch (x) {} }
      repriseMaj();
    }
  });
}
/* Ce qui est compte contre le boss : les defaites, et les nulles dans une finale. */
function bossCompte(i, n) {
  return CHEMIN_PLAN[i].d ? t("Losses and draws against this boss: {n} of 3. At three, the next chapter opens anyway.", { n: n })
    : t("Losses against this boss: {n} of 3. At three, the next chapter opens anyway.", { n: n });
}
function bossFin() {
  bossCarte = null;
  if (!cheminPartie || !cheminPartie.fen || !cheminPartieActive() || !resultInfo) return;
  const i = cheminIndex(cheminPartie.ch); if (i < 1) return;
  /* Sauver une partie perdue (v, chapitre 23, QCM d'Alexandre du 03/12) : la
     nulle bat ce boss, et lui seul. */
  const issue = resultInfo.kind === "draw" && CHEMIN_PLAN[i].v ? "win" : resultInfo.kind;
  const ouvre = cheminBossCompter(i, issue);
  /* La suite se propose sur la carte de fin (bossCarteMontrer, ci-dessous). */
  bossCarte = { jeu: game, i: i, issue: issue, ouvre: ouvre, ch: cheminPartie.ch, fen: cheminPartie.fen, niveau: botLevel, pendule: cheminPartie.pendule };
}
/* Une partie finie contre le boss du chapitre i : victoire, defaite, ou nulle
   (qui ne compte que dans une finale) ; rend vrai quand elle ouvre la suite. */
function cheminBossCompter(i, issue) {
  const id = CHEMIN_PLAN[i].id, n = CHEMIN_PLAN[i].n;
  let ouvre = false;
  /* Une finale gagnante au depart (d : chapitres 8 et 17 a 19) : la nulle y
     compte comme une defaite, sinon qui fait toujours nulle n'ouvrirait jamais
     la suite (QCM d'Alexandre du 02/12). */
  if (issue === "win" || issue === "lose" || (issue === "draw" && CHEMIN_PLAN[i].d)) {
    const s = chemin.c[id] || (chemin.c[id] = { e: n, x: 0, f: [] });
    if (s.f.includes(n)) { /* boss deja battu : rien ne change */ }
    else if (issue !== "win") {
      if ((s.b || 0) < BOSS_ESSAIS) {
        const fermee = i + 1 < CHEMIN_PLAN.length && !cheminOuvert(i + 1);
        s.b = (s.b || 0) + 1;
        cheminEcrire();
        ouvre = fermee && cheminOuvert(i + 1);
      }
    } else {
      s.f.push(n); s.f.sort((a, b) => a - b);
      if (leconsEtat[id] && !leconsEtat[id].faites.includes(n)) leconsEtat[id].faites.push(n);
      cheminEcrire();
      /* Les badges du chemin : la partie est finie et enregistree. */
      cheminBadgesGagner();
    }
  }
  return ouvre;
}

/* ---------- La carte de fin d'une partie contre un boss (2026-11-23) ----------
   Demande d'Alexandre : « A la fin de chaque boss, il faudrait proposer
   d'aller au niveau d'apprentissage suivant. » Ses choix (QCM du 23/11, avec
   maquettes a 360 px) : la suite se propose sur la carte de fin, posee sur
   l'echiquier (plus de petite annonce de 4 s qui le dirait une seconde fois) ;
   - victoire : « Chapitre suivant » en avant (sa premiere lecon, ou la ou l'on
     en etait), puis « Retour au chemin » ;
   - defaite (ou nulle) quand la suite est encore fermee : « Reessayer le
     boss », puis « Retour au chemin » ;
   - troisieme defaite, qui ouvre la suite, et toute defaite une fois la suite
     ouverte : « Chapitre suivant » en avant, puis « Reessayer le boss » ;
   - dernier boss battu : « Resoudre des exercices », « Jouer une partie », et
     « Retour au chemin » en lien a la place de « Masquer ».
   La carte n'apparait qu'en fin de partie, comme toujours ; la fenetre Bravo
   des badges s'ouvre par-dessus et la carte attend dessous. Les deux boutons
   et le lien de la carte gardent leur role ailleurs (bossCarteActive). */
let bossCarte = null;
function bossCarteActive() {
  try { return !!bossCarte && bossCarte.jeu === game && mode === "play" && !!resultInfo && !isReviewGame; } catch (e) { return false; }
}
function bossCarteContenu() {
  const k = bossCarte, i = k.i, dernier = i + 1 >= CHEMIN_PLAN.length;
  const suivantOuvert = !dernier && cheminOuvert(i + 1), e = cheminEtat(i);
  const auChemin = [t("Back to the path"), () => { setMode("apprendre"); goTop(); }];
  const suivant = [t("Next chapter"), () => cheminOuvrirChapitre(i + 1, "apprendre")];
  const encore = [t("Try the boss again"), () => cheminLancerPartie(k.ch, k.fen, k.niveau, k.pendule)];
  const perdu = k.issue === "lose" ? t("The boss won") : resultInfo.title;
  if (k.issue === "win") {
    if (dernier) return { titre: t("Boss beaten"), sous: t("That was the last boss of the path."),
      b: [[t("Solve puzzles"), () => { if ($("tab-puzzles")) $("tab-puzzles").click(); }], [t("Play a game"), () => { setMode($("pane-jouer") ? "jouer" : "play"); goTop(); }]],
      lien: auChemin };
    /* Boss battu avant la fin des lecons (les pastilles permettent d'y sauter) :
       la suite reste fermee, la carte ramene au chemin et garde « Revoir ». */
    if (!suivantOuvert) return { titre: t("Boss beaten"), sous: resultInfo.sub, b: [auChemin, null], lien: null };
    return { titre: t("Boss beaten"), sous: t("Chapter {n} is open", { n: i + 2 }) + ".", b: [suivant, auChemin], lien: null };
  }
  if (suivantOuvert) {
    if (k.ouvre) return { titre: t("Chapter {n} is open", { n: i + 2 }), sous: t("Three tries against the boss: you can move on, and come back to beat it later."), b: [suivant, encore], lien: null };
    return { titre: perdu, sous: e.boss ? resultInfo.sub : t("The next chapter is open. Come back and beat this boss whenever you like."), b: [suivant, encore], lien: null };
  }
  const sous = dernier ? resultInfo.sub : k.issue === "lose" || CHEMIN_PLAN[i].d ? bossCompte(i, e.defaites)
    : t("Beat the boss to open the next chapter.");
  return { titre: perdu, sous: sous, b: [encore, auChemin], lien: null };
}
function bossCarteMontrer() {
  const b = $("resultBanner");
  if (!b || b.classList.contains("hide") || !bossCarteActive()) return;
  const c = bossCarteContenu();
  $("resultTitle").textContent = c.titre;
  $("resultSub").textContent = c.sous;
  $("resultNew").textContent = c.b[0][0];
  if (c.b[1]) { $("resultAnalyse").textContent = c.b[1][0]; $("resultAnalyse").classList.remove("hide"); }
  $("resultClose").textContent = c.lien ? c.lien[0] : t("Dismiss");
  b.classList.add("boss-fin");
}
if (typeof renderResult === "function") {
  const av = renderResult;
  renderResult = function () {
    const b = $("resultBanner"); if (b) b.classList.remove("boss-fin");
    const r = av.apply(this, arguments); bossCarteMontrer(); return r;
  };
}
[["resultNew", 0], ["resultAnalyse", 1], ["resultClose", 2]].forEach(([id, k]) => {
  const el = $(id); if (!el) return;
  const av = el.onclick;
  el.onclick = function (ev) {
    const b = $("resultBanner");
    if (b && !b.classList.contains("hide") && bossCarteActive()) {
      const c = bossCarteContenu(), f = k < 2 ? c.b[k] && c.b[k][1] : c.lien && c.lien[1];
      /* Le bouton a ici un autre role : les ecouteurs de son role ordinaire
         (le badge « analyser une partie » sur « Revoir », badges.js) ne
         doivent pas s'y declencher. */
      if (f) { if (ev && ev.stopImmediatePropagation) ev.stopImmediatePropagation(); f(); return; }
    }
    return av ? av.call(this, ev) : undefined;
  };
});

/* ---------- Badges du chemin (2026-11-23, liste validee par Alexandre) ----------
   Quarante-huit badges (quatorze le 23/11, cinq de tactique le 01/12, quatre de strategie le 02/12, quatre de finales, trois d'ouvertures et quatre de defense le 03/12, quatre de penser avant de jouer, cinq de milieu de partie et cinq de finales avancees le 05/12), famille « apprendre » :
   - ch_<chapitre> : toutes les lecons du chapitre sont reussies (chapitres 2 a
     9 ; le chapitre 1 a deja les siens, famille « debut »). Le boss n'est pas
     demande, et le test de placement ne donne aucun badge de chapitre : il
     faut faire les lecons ;
   - boss_1 : un boss battu ; boss_net : un boss battu sans avoir perdu contre
     lui avant ; boss_tous : tous les boss battus ;
   - chemin_fini : les lecons de tous les chapitres des bases, « Je debute » compris ;
   - tactique_fini (« Tacticien », 01/12) : les lecons des quatre chapitres de tactique ;
   - strategie_fini (« Stratege », 02/12) : les lecons des trois chapitres de strategie ;
   - finales_fini (« Finaliste », 03/12) : les lecons des trois chapitres de finales ;
   - ouvertures_fini (« Grand ouvert », 03/12) : les lecons des deux chapitres d'ouvertures ;
   - defendre_fini (« Dur à cuire », 03/12) : les lecons des trois chapitres de Défendre et sauver ;
   - penser_fini (« Tête froide », 05/12) : les lecons des trois chapitres de Penser avant de jouer ;
   - milieu_fini (« Bâtisseur », 05/12) : les lecons des quatre chapitres de Milieu de partie ;
   - finales5_fini (« Fin connaisseur », 05/12) : les lecons des quatre chapitres de Finales avancées ;
   - combinaisons_fini (« Magicien », 05/12) : les lecons des trois chapitres de Combinaisons ;
   - test_fait : le test de placement mene jusqu'au resultat ; test_parfait :
     toutes ses positions trouvees.
   Tout se lit dans la progression (chemin, debut) : rien de plus a garder ni a
   envoyer au compte. Un badge merite devient un fait acquis (bxMarquer,
   prog.bx.f), que checkBadges (badges.js) reconnait.
   Regle du site : la fenetre Bravo ne s'ouvre qu'a la fin d'une lecon, d'une
   partie contre un boss ou du test (cheminBadgesGagner est appelee a ces trois
   moments, et seulement la). Ce qui a ete merite avant ce lot, ou sur un autre
   appareil, entre dans la collection sans fenetre (cheminRattraper). */
function cheminBadgesIds() {
  const ids = [], avecBoss = [], bossBases = [];
  let tous = true;
  for (let i = 0; i < CHEMIN_PLAN.length; i++) {
    const c = CHEMIN_PLAN[i], e = cheminEtat(i), bases = !(c.s > 0);
    if (!e.fini && bases) tous = false;
    if (i < 1) continue;
    if (e.fini) ids.push("ch_" + c.id);
    if (c.boss) avecBoss.push(e);
    if (c.boss && bases) bossBases.push(e);
  }
  const battus = avecBoss.filter(e => e.boss);
  if (battus.length) ids.push("boss_1");
  if (battus.some(e => !e.defaites)) ids.push("boss_net");
  /* « Tombeur de boss » et « Sommet » restent ceux des bases (section 1),
     decision d'Alexandre du 01/12 : leurs textes disent « des bases ». */
  if (bossBases.length && bossBases.every(e => e.boss)) ids.push("boss_tous");
  if (tous) ids.push("chemin_fini");
  /* Un badge par section apres les bases (2026-12-01) : toutes ses lecons finies. */
  for (const k in CHEMIN_SECTION_BADGE) {
    const L = CHEMIN_PLAN.map((c, i) => i).filter(i => CHEMIN_PLAN[i].s === +k);
    if (L.length && L.every(i => cheminEtat(i).fini)) ids.push(CHEMIN_SECTION_BADGE[k]);
  }
  for (const de in CHEMIN_SECTION_BADGE_DE) {
    const j = cheminIndex(de); if (j < 0) continue;
    const L = CHEMIN_PLAN.map((c, i) => i).filter(i => CHEMIN_PLAN[i].s === CHEMIN_PLAN[j].s);
    if (L.every(i => cheminEtat(i).fini)) ids.push(CHEMIN_SECTION_BADGE_DE[de]);
  }
  const p = chemin.p;
  if (p && p.t) {
    ids.push("test_fait");
    /* Un resultat d'avant ce lot ne dit pas sur combien de positions : le
       test d'aujourd'hui sert alors de mesure. */
    if (p.n > 0 && p.n >= (p.q > 0 ? p.q : CHEMIN_TEST)) ids.push("test_parfait");
  }
  return ids;
}
/* A la fin d'une lecon, d'une partie contre un boss ou du test : ce qui vient
   d'etre merite est note, puis annonce par la fenetre Bravo. */
function cheminBadgesGagner() {
  if (typeof bxMarquer !== "function" || typeof bxVerifier !== "function") return;
  try { if (cheminBadgesIds().filter(id => bxMarquer(id)).length) bxVerifier(); } catch (e) {}
}
/* Rattrapage : au chargement, et quand une progression arrive du compte. Sans
   fenetre : une seule annonce discrete dit combien de badges ont ete ajoutes
   (bxAdopter, badges.js). On attend la fin d'une synchronisation en cours :
   elle peut apporter des badges deja gagnes, et deja fetes, sur un autre
   appareil. */
let cheminRattrapeT = 0;
function cheminRattraper() {
  if (typeof bxMarquer !== "function" || typeof bxAdopter !== "function") return;
  clearTimeout(cheminRattrapeT);
  if (typeof cpEnCours !== "undefined" && cpEnCours) { cheminRattrapeT = setTimeout(cheminRattraper, 1000); return; }
  cheminPret(false).then(() => {
    try {
      const ids = cheminBadgesIds();
      for (const id of ids) bxMarquer(id);
      bxAdopter(ids, "chemin");
    } catch (e) {}
  });
}
/* Au chargement, avec le rattrapage des autres badges (badges.js) : la
   progression du joueur est lue a ce moment-la. */
if (typeof bxAdopterLocal === "function") {
  const av = bxAdopterLocal;
  bxAdopterLocal = function () { const r = av.apply(this, arguments); cheminRattraper(); return r; };
}
/* La derniere lecon d'un chapitre vient d'etre reussie (debutReussi, ui3.js). */
if (typeof debutReussi === "function") {
  const av = debutReussi;
  debutReussi = function () { const r = av.apply(this, arguments); cheminBadgesGagner(); return r; };
}

/* ---------- Test de placement ---------- */
let test = { actif: false, i: 0, rep: [], fin: false, occupe: false, gen: 0, res: null };
function testEnCours() { return test.actif && !test.fin; }
/* Le test tient l'ecran des lecons (positions ou resultat) : la lecon restee
   derriere n'est pas « en cours » (bravoOccupe, badges.js). */
function testOuvert() { return test.actif; }
function testArreter() { test.actif = false; test.gen++; }
/* Le glisser-deposer de l'echiquier (ui3.js) demande si la lecon accepte un coup. */
function leconBloquee() { return test.actif ? (test.fin || test.occupe) : (lecon.ok || lecon.occupe); }
async function testLancer() {
  await cheminPret(true);
  if (!cheminD || !cheminD.placement || !cheminD.placement.length) {
    if (typeof objAnnoncer === "function") objAnnoncer("defi", t("Lesson not loaded"), t("Check your connection and try again."));
    return;
  }
  test = { actif: true, i: 0, rep: [], fin: false, occupe: false, gen: test.gen + 1, res: null };
  cheminOrigine = "apprendre";
  if (mode === "debut") debutCharger(); else setMode("debut");
  goTop();
}
/* Les pastilles du test : une par position, trouvee, manquee, en cours ou a
   venir. La coche et la croix doublent la couleur. */
const TEST_COCHE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TEST_CROIX = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
function testPastilles() {
  const P = cheminD.placement, box = $("testPastilles");
  let bons = 0, h = "";
  for (let k = 0; k < P.length; k++) {
    const r = test.rep[k];
    if (r) bons++;
    h += '<i class="' + (r === 1 ? "bon" : r === 0 ? "rate" : !test.fin && k === test.i ? "ici" : "") + '">' + (r === 1 ? TEST_COCHE : r === 0 ? TEST_CROIX : "") + "</i>";
  }
  poserHtml(box, h);
  /* Le role d'image est pose avec son nom, jamais sans : dans la page au
     repos, la rangee est vide et ne doit pas s'annoncer (check_texte_alternatif). */
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", t("Correct answers: {n} out of {total}", { n: bons, total: P.length }));
  box.classList.remove("hide");
}
/* Deux positions manquees de suite, ou la derniere : le test est fini. */
function testFini() {
  const P = cheminD.placement, r = test.rep, n = r.length;
  return n >= P.length || (n >= 2 && !r[n - 1] && !r[n - 2]);
}
function testRendre() {
  const P = cheminD.placement, L = $("appLayout");
  $("debutTeteTitre").textContent = t("Placement test");
  $("leconChap").textContent = t("Placement test");
  for (const id of ["debutPas", "debutFin", "leconBoss", "debutActions", "debutTitre", "debutIntro"]) $(id).classList.add("hide");
  if (test.fin) { testResultat(); return; }
  delete L.dataset.test;
  $("testResultat").classList.add("hide");
  const p = P[test.i];
  test.gen++; test.occupe = false;
  game = new Game(p.fen);
  /* L'echiquier se place du cote de celui qui REPOND : avec un coup prealable
     de l'adversaire, ce n'est pas le camp au trait dans la position de depart
     (defaut vu par Alexandre le 22/11 : la position 4 s'affichait a l'envers). */
  const joueur = p.avant ? (game.turn === W ? B : W) : game.turn;
  flipped = joueur === B; selected = -1; lastMove = null; marks = {};
  legalCache = game.moves();
  $("debutEtape").textContent = t("Position {n} of {total}", { n: test.i + 1, total: P.length });
  testPastilles();
  $("debutStatus").classList.remove("hide");
  $("testActions").classList.remove("hide");
  $("btnTestPasse").classList.remove("hide");
  $("btnTestPasse").disabled = false;
  $("btnTestSuite").classList.add("hide");
  const consigne = () => debutStatut("", t(game.turn === W ? "White to play. Find the best move." : "Black to play. Find the best move."));
  if (p.avant) {
    const g = test.gen;
    legalCache = []; test.occupe = true;
    $("btnTestPasse").disabled = true;
    debutStatut("", t("Watch the move that has just been played…"));
    setTimeout(() => {
      if (g !== test.gen || !test.actif || mode !== "debut") return;
      const m = game.moves().find(x => game.uci(x) === p.avant);
      if (m) { game.makeMove(m); lastMove = m; }
      legalCache = game.moves(); test.occupe = false;
      $("btnTestPasse").disabled = false;
      consigne(); render();
    }, 650);
  } else consigne();
  render();
}
function testClic(sq) {
  if (test.occupe || !legalCache.length) return;
  if (selected >= 0) {
    const r = pickMove(selected, sq);
    if (r && r.promo) { askPromo(r.promo, m => testReponse(m)); selected = -1; render(); return; }
    if (r && r.move) { testReponse(r.move); return; }
  }
  const p = game.board[sq];
  selected = p && pC(p) === game.turn ? sq : -1;
  marks = {};
  render();
}
/* Un seul essai par position ; m absent : « Je ne sais pas ». Le resultat est
   dit nettement, avec une phrase qui explique l'idee (demandes d'Alexandre,
   22/11). On passe a la suite quand on le decide. */
function testReponse(m) {
  if (!testEnCours() || test.occupe) return;
  const p = cheminD.placement[test.i];
  let bon = false;
  if (m) {
    bon = p.sol.includes(game.uci(m));
    game.makeMove(m);
    if (p.mat) bon = game.isCheckmate();
    lastMove = m;
  }
  test.rep[test.i] = bon ? 1 : 0;
  test.occupe = true; legalCache = []; selected = -1; marks = {};
  if (!bon) {
    /* Pourquoi ce n'etait pas le bon coup (demande d'Alexandre, 22/11) : le
       coup joue est repris, sa case reste marquee, et le meilleur coup est
       montre sur l'echiquier comme un indice. La phrase dit l'idee. */
    if (m) { game.undoMove(); lastMove = game.history.length ? game.history[game.history.length - 1].m : null; marks[m.to] = "bad"; }
    const u = p.sol[0];
    selected = debutCase(u.slice(0, 2));
    marks[debutCase(u.slice(2, 4))] = "hint";
  }
  if (bon) { try { SON.reussite(); } catch (e) {} }
  debutStatut(bon ? "win" : m ? "lose" : "", (bon ? t("Correct.") : m ? t("That was not the best move.") : t("Position skipped.")) + (p.ex ? " " + p.ex : ""));
  testPastilles();
  $("btnTestPasse").classList.add("hide");
  const suite = $("btnTestSuite");
  suite.textContent = testFini() ? t("See the result") : t("Next");
  suite.classList.remove("hide");
  render();
  try { suite.focus({ preventScroll: true }); } catch (e) {}
}
function testSuivant() {
  if (!test.actif || test.fin || !test.occupe || test.rep.length <= test.i) return;
  if (testFini()) { test.fin = true; testCalculer(); }
  else test.i = test.rep.length;
  if (mode === "debut") { testRendre(); leconAjuster(true); if (!test.fin && typeof focusBoard === "function") focusBoard(); }
  /* Le test est fini, son resultat est a l'ecran : ses badges. */
  if (test.fin) cheminBadgesGagner();
}
/* Ce que le test regle. Une position jamais vue compte comme manquee. */
const TEST_NIVEAUX = [[1, 700], [1, 700], [1, 700], [1, 700], [1, 800], [1, 800], [2, 900], [3, 1000], [4, 1150], [5, 1300], [6, 1450]];
function testCalculer() {
  const P = cheminD.placement, r = test.rep;
  let score = 0;
  for (let k = 0; k < P.length; k++) if (r[k]) score++;
  /* Chapitre d'entree : le premier que le test ne montre pas acquis. Un
     chapitre est acquis quand toutes ses positions sont trouvees, ou quand
     une seule est manquee alors qu'au moins deux positions plus dures (d'un
     chapitre suivant, ou au-dela des chapitres sortis) sont trouvees : une
     erreur isolee est pardonnee (decision d'Alexandre du 22/11, qui avait ete
     renvoye au chapitre 2 avec 9 sur 10). Une position jamais vue est manquee. */
  const rang = p => { const i = cheminIndex(p.ch); return i < 0 ? CHEMIN_PLAN.length : i; };
  const acquis = i => {
    const manquees = P.filter((p, k) => rang(p) === i && !r[k]).length;
    if (!manquees) return true;
    return manquees === 1 && P.filter((p, k) => rang(p) > i && r[k]).length >= 2;
  };
  let entree = CHEMIN_PLAN.length;
  for (let i = 0; i < CHEMIN_PLAN.length && entree === CHEMIN_PLAN.length; i++) if (!acquis(i)) entree = i;
  /* Le test ne fait jamais sauter un chapitre qu'il ne couvre pas (2026-12-01). */
  const hors = cheminHors();
  if (hors >= 0 && entree > hors) entree = hors;
  const palier = TEST_NIVEAUX[Math.round(score * 10 / P.length)] || TEST_NIVEAUX[0];
  const force = score * 10 / P.length >= 10 ? 3 : score * 10 / P.length >= 7 ? 2 : 1;
  /* Ce qui a deja ete gagne en jouant n'est jamais ecrase par le test. */
  const dejaExercices = (prog.solved || 0) >= 5, dejaParties = !!(prog.eloOrdi && prog.eloOrdi.n >= 1);
  test.res = { score: score, total: P.length, arret: r.length < P.length, entree: entree, niveau: dejaExercices ? null : { palier: palier[0], note: palier[1] }, force: dejaParties ? null : force };
  /* Le chemin s'ouvre tout de suite, quoi que le joueur decide des reglages. */
  const ouverts = CHEMIN_PLAN.slice(0, Math.min(entree + 1, CHEMIN_PLAN.length)).map(c => c.id);
  chemin.o = Array.from(new Set(chemin.o.concat(ouverts)));
  /* q : le nombre de positions du test ce jour-la (il est passe de 10 a 19 le
     22/11) : un sans-faute se reconnait encore plus tard (badge « Sans faute »). */
  chemin.p = { t: Date.now(), n: score, q: P.length, e: entree >= CHEMIN_PLAN.length ? "fin" : CHEMIN_PLAN[entree].id };
  cheminEcrire();
  try { if (typeof bxActivite === "function") bxActivite(); } catch (e) {}
}
function testResultat() {
  const R = test.res, L = $("appLayout"), fin = R.entree >= CHEMIN_PLAN.length;
  L.dataset.test = "resultat";
  $("testActions").classList.add("hide");
  $("debutStatus").classList.add("hide");
  testPastilles();
  /* L'arret avant la dixieme position est explique : sans cela, on croit
     avoir manque une partie du test. */
  $("testArret").textContent = R.arret ? t("The test stopped after two missed positions in a row: we already know where to start you.") : "";
  $("testArret").classList.toggle("hide", !R.arret);
  $("debutEtape").textContent = t("Correct answers: {n} out of {total}", { n: R.score, total: R.total });
  $("debutTitre").classList.remove("hide"); $("debutIntro").classList.remove("hide");
  $("debutTitre").textContent = t("Here is your starting point");
  $("debutIntro").textContent = fin ? t("You already know everything the chapters released so far cover.")
    : R.entree === 0 ? t("We start at the beginning: the right place to build good habits.")
    : t("You already know part of the path. Here is what we suggest.");
  const ch = fin ? null : cheminCh(CHEMIN_PLAN[R.entree].id);
  const lignes = [[t("Path"), fin
    ? t("The chapters already out stay open if you want to go over them. More are on the way; until then, the Solve tab is the place to practise.")
    : t("You start at chapter {n}: {titre}.", { n: R.entree + 1, titre: ch ? ch.titre : "" }) + (R.entree > 0 ? " " + t("The earlier chapters stay open.") : "")]];
  lignes.push([t("Puzzle rating"), R.niveau ? t("Level {n} | puzzle rating {r}", { n: R.niveau.palier, r: R.niveau.note })
    : t("Unchanged: it comes from the puzzles you have already solved.")]);
  lignes.push([t("Computer"), R.force ? t("{force} strength, about {elo} Elo.", { force: t(["", "Beginner", "Casual", "Solid", "Tough"][R.force]), elo: (typeof NIVEAU_ELO !== "undefined" && NIVEAU_ELO[R.force]) || "" })
    : t("Unchanged: your games against the computer have already set it.")]);
  poserHtml($("testLignes"), lignes.map(l => '<div class="test-ligne"><b>' + echapper(l[0]) + "</b>" + echapper(l[1]) + "</div>").join(""));
  $("testNote").textContent = t("You can change all of this later, and take the test again whenever you like from the Learn tab.");
  $("btnTestAppliquer").textContent = fin ? t("Back to the path") : t("Start chapter {n}", { n: R.entree + 1 });
  $("btnTestGarder").parentNode.classList.toggle("hide", !R.niveau && !R.force);
  $("testResultat").classList.remove("hide");
  if (typeof announce === "function") announce($("debutTitre").textContent + ". " + lignes.map(l => l[0] + " : " + l[1]).join(" "), "status");
  render();
}
function testSortir(appliquer) {
  const R = test.res; if (!R) return;
  if (appliquer) {
    if (R.niveau) {
      prog.level = R.niveau.palier; prog.rating = R.niveau.note; prog.correctRun = 0; prog.wrongRun = 0;
      if (Array.isArray(prog.ratingHistory)) prog.ratingHistory.push({ t: Date.now(), r: R.niveau.note });
      if (typeof saveProg === "function") saveProg();
      if (typeof renderProgress === "function") renderProgress();
    }
    if (R.force) {
      chemin.p.f = R.force; cheminEcrire();
      botLevel = R.force; if (typeof syncForce === "function") syncForce();
    }
  }
  testArreter();
  if (R.entree < CHEMIN_PLAN.length) cheminOuvrirChapitre(R.entree, "apprendre");
  else { setMode("apprendre"); goTop(); }
}
if ($("btnTestPasse")) $("btnTestPasse").onclick = () => testReponse(null);
if ($("btnTestSuite")) $("btnTestSuite").onclick = () => testSuivant();
if ($("btnTestAppliquer")) $("btnTestAppliquer").onclick = () => testSortir(true);
if ($("btnTestGarder")) $("btnTestGarder").onclick = () => testSortir(false);
/* L'echiquier des lecons garde la meme taille et la meme place (2026-11-22,
   Alexandre : « je prefere scroller que diminuer ou agrandir l'echiquier a
   chaque clic »). Sa taille vient seulement de la feuille de style ; on efface
   ici une largeur posee a la main par une ancienne version. */
function leconAjuster() {
  const L = $("appLayout"), cadre = L && L.querySelector(".board-frame");
  if (cadre && cadre.style.maxWidth) cadre.style.maxWidth = "";
}
/* Le moteur des lecons cede l'ecran au test tant qu'il est ouvert. */
if (typeof debutCharger === "function") {
  const av = debutCharger;
  debutCharger = function () {
    if (test.actif && cheminD) { testRendre(); leconAjuster(true); return; }
    const r = av.apply(this, arguments);
    leconAjuster(true);
    return r;
  };
}
if (typeof handleDebutClick === "function") {
  const av = handleDebutClick;
  handleDebutClick = function (sq) { if (test.actif) { if (testEnCours()) testClic(sq); return; } return av.apply(this, arguments); };
}

/* ---------- L'onglet ---------- */
/* L'onglet dessine (2026-12-02) : passe par le point « apprendre:rendu »
   (aiguillage.js), ou chemin_sections.js pose les titres des sections apres
   le coeur. */
function apRendre(){return aiguiller("apprendre:rendu",this,arguments,apRendreSocle);}
function apRendreSocle() {
  const pane = $("pane-apprendre"); if (!pane) return;
  /* Carte du test : tant qu'il n'a ete ni fait ni ecarte. */
  $("apTest").classList.toggle("hide", !!chemin.p);
  $("apRefaire").classList.toggle("hide", !chemin.p);
  $("apTestRefaire").textContent = chemin.p && chemin.p.t ? t("Take the placement test again") : t("Take the placement test");
  const courant = cheminCourant(), liste = $("apChemin");
  poserHtml(liste, "");
  CHEMIN_PLAN.forEach((c, i) => {
    const e = cheminEtat(i), ouvert = cheminOuvert(i), d = cheminCh(c.id);
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button";
    b.className = "ap-chap" + (e.fini ? " fait" : "") + (i === courant ? " encours" : "") + (ouvert ? "" : " verrou");
    b.dataset.ch = c.id;
    if (!ouvert) b.setAttribute("aria-disabled", "true");
    const titre = d ? d.titre : c.id === "debut" ? t("I'm a beginner") : "…";
    /* Ferme : par les lecons du chapitre d'avant, ou par son boss seulement. */
    const sous = !ouvert ? (cheminEtat(i - 1).fini ? t("Beat the boss of chapter {n} to open this one", { n: i }) : t("Opens once chapter {n} is finished", { n: i }))
      /* « Je debute » finit par une premiere partie a jouer, pas par un boss a battre. */
      : e.fini ? (c.id === "debut" || !c.boss ? t("Chapter completed") : e.boss ? t("Chapter completed, boss beaten")
        : cheminBossBarre(i) ? t("Lessons done. Beat the boss to open the next chapter →") : t("Chapter completed. The boss is waiting →"))
      : e.commence ? t("Step {n} of {total}", { n: e.etape, total: e.etapes }) + " | " + t("Continue →")
      : t("Start →");
    poserHtml(b, '<span class="ap-num" aria-hidden="true">' + (i + 1) + '</span><span class="ap-txt"><b>' + echapper(titre) + "</b>" +
      '<span class="ap-desc">' + echapper(d ? d.desc : "") + "</span>" +
      (ouvert && e.commence && !e.fini ? '<span class="ap-barre" aria-hidden="true"><i style="width:' + Math.round(100 * e.faits / Math.max(1, e.total)) + '%"></i></span>' : "") +
      '<span class="ap-sub">' + echapper(sous) + "</span></span>");
    b.setAttribute("aria-label", t("Chapter {n}", { n: i + 1 }) + " : " + titre + ". " + sous);
    b.onclick = () => { if (cheminOuvert(i)) cheminOuvrirChapitre(i, "apprendre"); };
    li.appendChild(b); liste.appendChild(li);
  });
  const av = $("apVenir");
  av.textContent = cheminD ? cheminD.aVenir || "" : "";
  av.classList.toggle("hide", !av.textContent);
  /* « Revoir tes parties » : la liste existante, posee sous la carte. Meme
     picto que la carte « Tes parties » d'Analyser (2026-11-29). */
  if (!$("apPartiesPicto").firstChild && typeof pictoHtml === "function") poserHtml($("apPartiesPicto"), pictoHtml("ana_parties"));
  let n = 0;
  try { n = toutesParties().length; } catch (e) {}
  const attente = apPartieEnAttente();
  $("apPartiesSub").textContent = attente ? t("Game in progress") + " →" : n ? t("Games to review: {n} →", { n: n }) : t("Play a game first: it will be waiting for you here.");
  /* Fiches de regles : memes pages, memes adresses. */
  const f = cheminFiches, boite = $("apFiches");
  if (f && !boite.firstChild) {
    poserHtml(boite, f.fiches.slice(0, 8).map(x => '<a href="' + echapper(x.u) + '">' + echapper(x.t) + "</a>").join(""));
    $("apFichesToutes").href = f.index;
    $("apFichesToutes").textContent = t("All the rule sheets →");
  }
}
function apPartieEnAttente() {
  try { return (typeof partieOrdiEnAttente === "function" && partieOrdiEnAttente()) || (typeof jouerPartieAmi === "function" && jouerPartieAmi()); } catch (e) { return false; }
}
/* Le bloc unique #historyPanel vient sous la carte, puis retourne a sa place,
   en haut d'Analyser (#anaParties, parties.js, depuis le 2026-11-29), quand
   on quitte l'onglet. */
function apPartiesOuvrir() {
  const hp = $("historyPanel"), bloc = $("apPartiesBloc"), carte = $("apParties"); if (!hp || !bloc) return;
  if (apPartieEnAttente()) { setMode(typeof navPartie === "function" && navPartie() || "play"); goTop(); return; }
  if (bloc.hidden) {
    if (hp.parentNode !== bloc) bloc.appendChild(hp);
    hp.classList.remove("hide");
    if (typeof renderHistory === "function") renderHistory();
    bloc.hidden = false; carte.setAttribute("aria-expanded", "true");
    try { bloc.scrollIntoView({ behavior: mouvementCalme() ? "auto" : "smooth", block: "nearest" }); } catch (e) {}
  } else { apPartiesRanger(); }
}
function apPartiesRanger() {
  const hp = $("historyPanel"), bloc = $("apPartiesBloc"), chez = $("anaParties"); if (!hp || !bloc) return;
  if (hp.parentNode === bloc && chez) chez.insertBefore(hp, chez.firstChild);
  bloc.hidden = true;
  if ($("apParties")) $("apParties").setAttribute("aria-expanded", "false");
}

/* ---------- Le bouton de l'accueil, et tout ce qui suit la progression ---------- */
/* Ce que propose le bouton de l'accueil (2026-11-24, decision d'Alexandre
   « 4 cas ») : { cas, i } avec cas = "debut" (rien commence : « Je debute »),
   "continuer" (un chapitre en cours), "commencer" (entre deux chapitres) ou
   "revoir" (tout est fait : l'onglet Apprendre). Le bouton est TOUJOURS la.
   Avant, il disparaissait des que cheminCourant() rendait -1 : c'etait le cas
   d'un joueur qui avait reussi tout le test de placement (entree « fin »),
   meme s'il travaillait ensuite un chapitre (constat d'Alexandre en ligne).
   Un chapitre commence passe donc avant ce que disait le test. */
function cheminBouton() {
  /* Fait : ses lecons finies, et son boss ne retient plus la suite (meme regle
     que cheminCourant : le dernier boss ne retient rien). */
  const fait = i => cheminEtat(i).fini && !cheminBossBarre(i);
  let enCours = -1, dernier = -1;
  for (let i = 0; i < CHEMIN_PLAN.length; i++) {
    if (!cheminEtat(i).commence) continue;
    dernier = i;
    if (!fait(i)) enCours = i;
  }
  if (enCours >= 0) return { cas: "continuer", i: enCours };
  if (dernier >= 0) {
    for (let j = dernier + 1; j < CHEMIN_PLAN.length; j++) if (!fait(j)) return { cas: "commencer", i: j };
    const c = cheminCourant();
    return c >= 0 ? { cas: cheminEtat(c).commence ? "continuer" : "commencer", i: c } : { cas: "revoir", i: -1 };
  }
  const c = cheminCourant();
  if (c < 0) return { cas: "revoir", i: -1 };
  /* Le test de placement fait, le chemin est commence : « Commencer le chapitre N », meme pour le 1. */
  return c === 0 && !(chemin.p && chemin.p.t) ? { cas: "debut", i: 0 } : { cas: "commencer", i: c };
}
function cheminMaj() {
  const h = $("heroDebut");
  if (h) {
    const b = cheminBouton();
    h.textContent = b.cas === "debut" ? t("I'm a beginner") : b.cas === "continuer" ? t("Continue: chapter {n}", { n: b.i + 1 })
      : b.cas === "commencer" ? t("Start chapter {n}", { n: b.i + 1 }) : t("Review the path");
    h.dataset.cas = b.cas;
    /* Plus de « I'm a beginner » qui clignote au chargement : le bouton garde
       sa place, invisible, jusqu'a ce que la progression soit lue. */
    h.classList.remove("hide", "attente");
  }
  if (mode === "apprendre") apRendre();
}
if ($("heroDebut")) $("heroDebut").onclick = () => {
  const b = cheminBouton();
  if (b.i >= 0 && cheminOuvert(b.i)) cheminOuvrirChapitre(b.i, "home"); else { setMode("apprendre"); goTop(); }
};

/* ---------- Ecran ---------- */
if (typeof ORDRE_ONGLETS !== "undefined") { ORDRE_ONGLETS.apprendre = 1.5; ORDRE_ONGLETS.debut = 1.5; ORDRE_ONGLETS.play = 1; ORDRE_ONGLETS.jouer = 1; }
/* L'ecran du chemin (2026-11-28, registre des ecrans, aiguillage.js). Il
   passait par l'ecran Explorer, comme jouer.js ; il se declare maintenant
   comme les autres. L'onglet Apprendre reste allume pendant une lecon : c'est
   ecrit dans la fiche de « debut » (ui.js). */
if ($("pane-apprendre")) ecranDeclarer("apprendre", { onglets: ["tab-apprendre"], blocs: ["pane-apprendre"], habille: "corps", ouvrir(opts, d) {
  const pa = $("pane-apprendre");
  apRendre();
  cheminPret(true).then(() => { fichesCharger().then(() => { if (mode === "apprendre") apRendre(); }); if (mode === "apprendre") apRendre(); });
  if (d !== "apprendre" && typeof arriveePrete !== "undefined" && arriveePrete && !mouvementCalme() && pa.animate) {
    const a = ORDRE_ONGLETS[d], sens = a === undefined || a === 1.5 ? 0 : a < 1.5 ? 1 : -1;
    pa.animate([{ opacity: 0, transform: "translateX(" + (24 * sens) + "px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.22,.7,.3,1)" });
  }
} });
/* Quitter une lecon arrete le test de placement ; quitter le chemin range
   « Revoir tes parties ». */
abonner("ecran", "apprendre", {
  avant(e) {
    const m = e.args[0], d = mode;
    if (d === "debut" && m !== "debut" && test.actif) testArreter();
    if (d === "apprendre" && m !== "apprendre") { apPartiesRanger(); if (typeof cheminDeplies !== "undefined") cheminDeplies.clear(); }
    return d;
  },
  apres(e, d) { if (e.args[0] !== "apprendre" && d === "debut" && mode !== "debut") leconAjuster(true); }
});
if ($("tab-apprendre")) {
  $("tab-apprendre").onclick = () => { setMode("apprendre"); goTop(); };
  $("apTestGo").onclick = () => testLancer();
  $("apTestRefaire").onclick = () => testLancer();
  $("apTestPlusTard").onclick = () => { if (!chemin.p) { chemin.p = { x: 1 }; cheminEcrire(); } apRendre(); $("apTestRefaire").focus(); };
  $("apParties").onclick = apPartiesOuvrir;
}
/* L'adresse directe #start mene toujours au chapitre 1. */
/* Point « lien:appliquer » (aiguillage.js) : avant le coeur. */
abonner("lien:appliquer", "apprendre", {
  avant(e) {
    const d = e.args[0];
    if (d && d.kind === "start") { testArreter(); cheminActiver("debut"); cheminOrigine = "home"; }
  }
});
/* Au chargement : la progression gardee, la force retenue par le test, puis
   le bouton de l'accueil. */
cheminPret(false).then(() => {
  try {
    if (chemin.p && chemin.p.f && NIVEAU_ELO[chemin.p.f] && !(typeof gameStarted !== "undefined" && gameStarted)) { botLevel = chemin.p.f; if (typeof syncForce === "function") syncForce(); }
  } catch (e) {}
  cheminMaj();
  repriseMaj();
});
