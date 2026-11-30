/* Verification automatique de chang64.
   Lancement : node tests/check_tournois_serveur.js

   Tournois du week-end (2026-11-30, phase 4 ; decisions d'Alexandre par QCM
   le 28/11 et le 30/11). Ce qui ne depend pas de l'arene : les regles
   (functions/api/tournoi/regles.js), l'historique (functions/api/tournoi/)
   et ce que les tournois changent dans le serveur du compte, executes tels
   quels contre une vraie base SQLite en memoire qui imite D1. L'arene
   elle-meme est gardee par check_tournois_arene.js.

   Ce que ce test garde :
   - le calendrier : samedi et dimanche a 17 h, heure de PARIS, ete comme
     hiver, sans table ; une date inventee ne designe aucun tournoi ;
   - un eleve d'une Classe ou une fiche privee n'entre pas dans un tournoi
     public, et sort du tournoi s'il le devient en route ; base en panne :
     personne n'entre ;
   - le classement : points, puis moins de parties, puis meilleur Elo ;
   - l'ecriture des resultats : une seule fois, meme rappelee ; « Vainqueur »
     a partir de 4 joueurs classes, « Podium » a partir de 6 ;
   - l'historique ne montre que des pseudos et des chiffres, jamais une fiche
     privee ;
   - supprimer son compte emporte ses resultats ; un tournoi part au bout
     d'un an ; l'export les contient ;
   - une base sans les tables des tournois : le reste du site marche. */
const path = require("path"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});
const { fausseD1 } = require("../serveur_local.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");
const dit = x => JSON.stringify(x);

/* Horloge du test : un mercredi a midi en temps universel. */
const VRAI_NOW = Date.now, DEPART = Date.UTC(2026, 11, 2, 12, 0, 0), LANCEMENT = VRAI_NOW();
let decalage = 0;
Date.now = () => DEPART + (VRAI_NOW() - LANCEMENT) + decalage;
const avancer = ms => { decalage += ms; };
const JOUR = 864e5, MIN = 60e3, HEURE = 3600e3;

(async () => {
  const dossier = path.join(__dirname, "..", "functions", "api");
  const compte = await import(pathToFileURL(path.join(dossier, "compte", "[[route]].js")).href);
  const groupe = await import(pathToFileURL(path.join(dossier, "groupe", "[[route]].js")).href);
  const tournoi = await import(pathToFileURL(path.join(dossier, "tournoi", "[[route]].js")).href);
  const R = await import(pathToFileURL(path.join(dossier, "tournoi", "regles.js")).href);
  const E = compte._essai;
  let env = { DB: fausseD1() };
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);
  const un = (sql, ...a) => lignes(sql, ...a)[0];
  const idDe = p => un("SELECT id FROM comptes WHERE pseudo = ?", p).id;

  async function appelA(mod, base, methode, route, corps, cookie, o) {
    o = o || {};
    const h = { Origin: o.origine || "https://chang64.com" };
    if (corps !== undefined) h["Content-Type"] = "application/json";
    if (cookie) h.Cookie = cookie;
    const req = new Request("https://chang64.com/api/" + base + "/" + route, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const rep = await mod.onRequest({ request: req, env, params: { route: route.split("?")[0].split("/") } });
    const texte = await rep.text();
    let j = null; try { j = JSON.parse(texte); } catch (e) {}
    return { s: rep.status, j, texte, cookie: (rep.headers.get("Set-Cookie") || "").split(";")[0] };
  }
  const C = (methode, route, corps, cookie, o) => appelA(compte, "compte", methode, route, corps, cookie, o);
  const Gr = (methode, route, corps, cookie, o) => appelA(groupe, "groupe", methode, route, corps, cookie, o);
  const To = (route, cookie, methode) => appelA(tournoi, "tournoi", methode || "GET", route, undefined, cookie);
  const creer = async p => {
    const r = await C("POST", "creer", { pseudo: p, code: code(1), donnees: { progress: { solved: 20, rating: 900, days: 2 } } });
    if (r.s !== 201) throw new Error("compte " + p + " : " + r.texte);
    return r.cookie;
  };

  /* ------------------------------------------------------------------ */
  console.log("\n--- Le calendrier : samedi et dimanche, 17 h a Paris ---");
  const iso = ms => new Date(ms).toISOString().slice(0, 16);
  /* L'heure de Paris, verifiee contre le calendrier de la machine (Intl). */
  const heureParis = ms => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", hour: "2-digit", minute: "2-digit", hour12: false }).format(ms);
  let t = R.tournoiParId("2026-12-05-17");
  T("samedi 5 decembre 2026 : 17 h a Paris = 16 h en temps universel", t && iso(t.debut) === "2026-12-05T16:00" && t.fin - t.debut === 30 * MIN && t.debut - t.inscription === 10 * MIN && t.cad === 1, dit(t));
  T("...et c'est bien un samedi 17 h pour Paris", /samedi/.test(heureParis(t.debut)) && /17[:h ]00/.test(heureParis(t.debut)), heureParis(t.debut));
  t = R.tournoiParId("2026-12-06-17");
  T("dimanche 6 decembre : un tournoi aussi", t && iso(t.debut) === "2026-12-06T16:00");
  t = R.tournoiParId("2027-07-10-17");
  T("un samedi d'ete : 17 h a Paris = 15 h en temps universel", t && iso(t.debut) === "2027-07-10T15:00" && /17[:h ]00/.test(heureParis(t.debut)), t && heureParis(t.debut));
  T("le dimanche du passage a l'heure d'ete (28 mars 2027) : deja l'heure d'ete", iso(R.tournoiParId("2027-03-28-17").debut) === "2027-03-28T15:00" && /17[:h ]00/.test(heureParis(R.tournoiParId("2027-03-28-17").debut)));
  T("la veille (samedi 27 mars) : encore l'heure d'hiver", iso(R.tournoiParId("2027-03-27-17").debut) === "2027-03-27T16:00");
  T("le dimanche du retour a l'heure d'hiver (31 octobre 2027)", iso(R.tournoiParId("2027-10-31-17").debut) === "2027-10-31T16:00" && iso(R.tournoiParId("2027-10-30-17").debut) === "2027-10-30T15:00");
  let justes = 0, total = 0;
  for (let k = 0; k < 730; k++) {
    const d = new Date(Date.UTC(2026, 11, 1 + k, 12)), id = d.toISOString().slice(0, 10) + "-17", x = R.tournoiParId(id);
    if ([6, 0].includes(d.getUTCDay())) { total++; if (x && /(samedi|dimanche)/.test(heureParis(x.debut)) && /17[:h ]00/.test(heureParis(x.debut))) justes++; }
    else if (x) justes = -9999;
  }
  T("deux ans de week-ends : toujours 17 h a Paris, jamais un jour de semaine", justes === total && total > 200, justes + "/" + total);
  for (const faux of ["2026-12-04-17", "2026-12-05-18", "2026-12-05", "2026-13-05-17", "2026-02-30-17", "2025-12-06-17", "", null, 12, "2026-12-05-17 ", "arene"]) {
    T("pas un tournoi : " + dit(faux), R.tournoiParId(faux) === null);
  }
  /* Autour d'un instant. Le test part d'un mercredi 2 decembre a midi. */
  let a = R.tournoisAutour(Date.now());
  T("un mercredi : le prochain est samedi, le dernier etait dimanche", a.prochain.id === "2026-12-05-17" && a.dernier.id === "2026-11-29-17", dit(a));
  const samedi = R.tournoiParId("2026-12-05-17"), dimanche = R.tournoiParId("2026-12-06-17");
  a = R.tournoisAutour(samedi.debut + 10 * MIN);
  T("pendant le tournoi du samedi : c'est lui, le « prochain »", a.prochain.id === samedi.id && a.dernier.id === "2026-11-29-17");
  a = R.tournoisAutour(samedi.fin);
  T("a la 30e minute : le prochain est celui du dimanche, le dernier celui du samedi", a.prochain.id === dimanche.id && a.dernier.id === samedi.id);
  a = R.tournoisAutour(dimanche.fin + HEURE);
  T("dimanche soir : le prochain est samedi suivant", a.prochain.id === "2026-12-12-17" && a.dernier.id === dimanche.id);
  a = R.tournoisAutour(Date.UTC(2026, 11, 5, 23, 30));
  T("samedi a 0 h 30 a Paris (deja dimanche la-bas) : le prochain est bien celui du dimanche", a.prochain.id === dimanche.id && a.dernier.id === samedi.id);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Qui entre dans un tournoi public ---");
  const kProf = await creer("M_Lefort"), kTigre = await creer("Tigre_vert"), kLune = await creer("Lune88"), kZoe = await creer("Zoe_libre"), kPriv = await creer("Discrete");
  const kClub = await creer("Chef_club"), kMembre = await creer("Membre_club");
  const id = {}; for (const p of ["M_Lefort", "Tigre_vert", "Lune88", "Zoe_libre", "Discrete", "Chef_club", "Membre_club"]) id[p] = idDe(p);
  T("un membre ordinaire entre", await R.tournoiFerme(env, id.Zoe_libre) === "");
  let r = await C("POST", "prive", { prive: 1, code: code(1) }, kPriv);
  T("fiche privee allumee", r.s === 200 && un("SELECT prive FROM comptes WHERE id = ?", id.Discrete).prive === 1, r.texte);
  T("une fiche privee n'entre pas : « prive »", await R.tournoiFerme(env, id.Discrete) === "prive");
  r = await Gr("POST", "creer", { sorte: 1 }, kProf);
  const classe = r.j.id, codeClasse = r.j.code;
  r = await Gr("POST", "rejoindre", { code: codeClasse }, kTigre);
  T("Tigre rejoint une Classe", r.s === 201 && r.j.prive === 1, r.texte);
  T("un eleve d'une Classe n'entre pas : « classe »", await R.tournoiFerme(env, id.Tigre_vert) === "classe");
  T("son enseignant, lui, entre (il n'est pas eleve)", await R.tournoiFerme(env, id.M_Lefort) === "");
  /* Ceinture et bretelles : meme si sa fiche etait redevenue publique par un autre chemin, l'eleve reste dehors. */
  env.DB.brut.prepare("UPDATE comptes SET prive = 0 WHERE id = ?").run(id.Tigre_vert);
  T("eleve d'une Classe dont la fiche serait publique : toujours « classe »", await R.tournoiFerme(env, id.Tigre_vert) === "classe");
  T("...et il sort d'un tournoi en cours", (await R.tournoiSortis(env, [id.Tigre_vert, id.Zoe_libre])).has(id.Tigre_vert));
  env.DB.brut.prepare("UPDATE comptes SET prive = 1 WHERE id = ?").run(id.Tigre_vert);
  r = await Gr("POST", "creer", { sorte: 2 }, kClub);
  await Gr("POST", "rejoindre", { code: r.j.code }, kMembre);
  T("le membre d'un Club entre (rien d'automatique dans un club)", await R.tournoiFerme(env, id.Membre_club) === "");
  T("un compte qui n'existe pas n'entre pas", await R.tournoiFerme(env, 999999) === "indisponible");
  {
    const vraie = env.DB;
    env.DB = { prepare() { throw new Error("D1_ERROR: panne"); } };
    T("base en panne : personne n'entre", await R.tournoiFerme(env, id.Zoe_libre) === "indisponible");
    T("base en panne : on ne sait pas qui doit sortir (null), l'arene n'appariera personne", await R.tournoiSortis(env, [id.Zoe_libre]) === null);
    T("base en panne : pas de blocage connu, sans erreur", dit(await R.tournoiBlocages(env, [1, 2])) === "[]");
    env.DB = vraie;
  }

  console.log("\n--- Qui sort en cours de route ---");
  let s = await R.tournoiSortis(env, [id.Zoe_libre, id.Lune88, id.Discrete, id.Tigre_vert, id.M_Lefort, id.Membre_club, 999999]);
  T("sortent : la fiche privee, l'eleve, le compte supprime ; les autres restent", dit([...s].sort((x, y) => x - y)) === dit([id.Tigre_vert, id.Discrete, 999999].sort((x, y) => x - y)), dit([...s]));
  await Gr("POST", "rejoindre", { code: codeClasse }, kLune);
  s = await R.tournoiSortis(env, [id.Zoe_libre, id.Lune88]);
  T("Lune entre dans la Classe pendant le tournoi : elle sort du tournoi", s.has(id.Lune88) && !s.has(id.Zoe_libre));
  T("liste vide : personne", (await R.tournoiSortis(env, [])).size === 0);
  env.DB.brut.prepare("INSERT INTO blocages (compte_id, bloque_id, cree) VALUES (?, ?, ?)").run(id.Zoe_libre, id.Membre_club, Date.now());
  env.DB.brut.prepare("INSERT INTO blocages (compte_id, bloque_id, cree) VALUES (?, ?, ?)").run(id.Zoe_libre, 424242, Date.now());
  T("blocages entre les joueurs presents seulement", dit(await R.tournoiBlocages(env, [id.Zoe_libre, id.Membre_club, id.M_Lefort])) === dit([[id.Zoe_libre, id.Membre_club]]));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Le classement : points, puis moins de parties, puis Elo ---");
  const J = (i, pts, parties, elo) => ({ id: i, pts, parties, elo, v: 0, n: 0, d: 0 });
  let cl = R.classer([J(1, 4, 3, 900), J(2, 6, 3, 800), J(3, 4, 2, 700), J(4, 4, 2, 950), J(5, 0, 1, 1500)]);
  T("ordre : 6 pts ; puis 4 pts en 2 parties (meilleur Elo devant) ; puis 4 pts en 3 parties ; puis 0", dit(cl.map(x => x.id)) === "[2,4,3,1,5]" && dit(cl.map(x => x.rang)) === "[1,2,3,4,5]", dit(cl.map(x => [x.id, x.rang])));
  cl = R.classer([J(1, 4, 2, 900), J(2, 4, 2, 900), J(3, 6, 3, 800), J(4, 2, 2, 800)]);
  T("ex aequo complets : meme rang, le suivant saute une place (1, 2, 2, 4)", dit(cl.map(x => x.rang)) === "[1,2,2,4]" && cl[0].id === 3, dit(cl.map(x => [x.id, x.rang])));
  const depart = [J(1, 4, 2, 900), J(2, 6, 3, 800)];
  R.classer(depart);
  T("la liste recue n'est pas modifiee", depart[0].id === 1 && depart[0].rang === undefined);
  T("personne : liste vide", R.classer([]).length === 0);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Ecrire les resultats : une seule fois ---");
  const noms = ["Zoe_libre", "M_Lefort", "Membre_club", "Chef_club"];
  const kAutres = {}; for (const p of ["Sixte", "Septime", "Octave"]) { kAutres[p] = await creer(p); id[p] = idDe(p); }
  const res = (p, rang, pts, v, n, d) => ({ id: id[p], rang, pts, v, n, d });
  const T1 = { id: "2026-11-28-17", debut: R.tournoiParId("2026-11-28-17").debut, cad: 1, groupe: 0 };
  const classes6 = [res("Zoe_libre", 1, 6, 3, 0, 0), res("M_Lefort", 2, 4, 2, 0, 1), res("Membre_club", 3, 3, 1, 1, 1), res("Chef_club", 4, 2, 1, 0, 2), res("Sixte", 5, 1, 0, 1, 2), res("Septime", 6, 0, 0, 0, 3)];
  T("ecriture reussie", await R.tournoiEcrire(env, T1, classes6) === true);
  T("une ligne pour le tournoi : fini, 6 joueurs, public, cadence 1", dit(un("SELECT etat, joueurs, groupe_id, cad, debut FROM tournois WHERE id = ?", T1.id)) === dit({ etat: 2, joueurs: 6, groupe_id: 0, cad: 1, debut: T1.debut }));
  T("six resultats", un("SELECT COUNT(*) AS n FROM tournois_joueurs WHERE tournoi_id = ?", T1.id).n === 6 && dit(un("SELECT rang, points, v, n, d FROM tournois_joueurs WHERE tournoi_id = ? AND compte_id = ?", T1.id, id.Membre_club)) === dit({ rang: 3, points: 3, v: 1, n: 1, d: 1 }));
  const stat = (p, cle) => { const x = un("SELECT valeur FROM stats WHERE compte_id = ? AND cle = ?", id[p], cle); return x ? x.valeur : 0; };
  T("chacun compte un tournoi", noms.concat(["Sixte", "Septime"]).every(p => stat(p, "tournoi.n") === 1));
  T("a 6 joueurs classes : podium pour les trois premiers, victoire pour le premier", dit(["Zoe_libre", "M_Lefort", "Membre_club", "Chef_club"].map(p => stat(p, "tournoi.podium"))) === "[1,1,1,0]" && dit(["Zoe_libre", "M_Lefort"].map(p => stat(p, "tournoi.v"))) === "[1,0]");
  /* Rappel de la meme ecriture, et avec d'autres chiffres : rien ne change. */
  await R.tournoiEcrire(env, T1, classes6);
  await R.tournoiEcrire(env, T1, [res("Octave", 1, 99, 9, 9, 9)].concat(classes6));
  T("ecrit une seconde et une troisieme fois : ni resultat ni compteur ne bougent", un("SELECT COUNT(*) AS n FROM tournois_joueurs WHERE tournoi_id = ?", T1.id).n === 6 && stat("Zoe_libre", "tournoi.n") === 1 && stat("Zoe_libre", "tournoi.v") === 1 && stat("Zoe_libre", "tournoi.podium") === 1 && stat("Octave", "tournoi.n") === 0 && un("SELECT joueurs FROM tournois WHERE id = ?", T1.id).joueurs === 6);
  /* Un tournoi a 5 : Vainqueur oui (>= 4), Podium non (< 6). */
  const T2 = { id: "2026-11-29-17", debut: R.tournoiParId("2026-11-29-17").debut, cad: 1, groupe: 0 };
  await R.tournoiEcrire(env, T2, classes6.slice(0, 5));
  T("a 5 joueurs classes : le badge Vainqueur tombe, pas le Podium", stat("Zoe_libre", "tournoi.v") === 2 && stat("Zoe_libre", "tournoi.podium") === 1 && stat("M_Lefort", "tournoi.podium") === 1 && stat("Zoe_libre", "tournoi.n") === 2);
  /* Un tournoi a 3 : ni l'un ni l'autre. */
  const T3 = { id: "2026-11-22-17", debut: R.tournoiParId("2026-11-22-17").debut, cad: 1, groupe: 0 };
  await R.tournoiEcrire(env, T3, [res("Octave", 1, 4, 2, 0, 0), res("Sixte", 2, 2, 1, 0, 1), res("Septime", 3, 0, 0, 0, 2)]);
  T("a 3 joueurs classes : ni Vainqueur ni Podium, mais le tournoi compte", stat("Octave", "tournoi.v") === 0 && stat("Octave", "tournoi.podium") === 0 && stat("Octave", "tournoi.n") === 1 && un("SELECT joueurs FROM tournois WHERE id = ?", T3.id).joueurs === 3);
  /* Deux premiers ex aequo a 4 joueurs : les deux sont vainqueurs. */
  const T4 = { id: "2026-11-21-17", debut: R.tournoiParId("2026-11-21-17").debut, cad: 1, groupe: 0 };
  await R.tournoiEcrire(env, T4, [res("Octave", 1, 4, 2, 0, 0), res("Sixte", 1, 4, 2, 0, 0), res("Septime", 3, 0, 0, 0, 2), res("Chef_club", 4, 0, 0, 0, 3)]);
  T("deux premiers ex aequo : deux vainqueurs", stat("Octave", "tournoi.v") === 1 && stat("Sixte", "tournoi.v") === 1 && stat("Septime", "tournoi.v") === 0);
  T("personne de classe : rien n'est ecrit", await R.tournoiEcrire(env, { id: "2026-11-15-17", debut: 1, cad: 1 }, []) === true && !un("SELECT 1 AS x FROM tournois WHERE id = '2026-11-15-17'"));
  const cpt = await R.tournoiCompteurs(env, [id.Zoe_libre, id.Octave, id.Tigre_vert]);
  T("compteurs lus pour l'ecran de fin : [tournois, podiums, victoires]", dit(cpt[id.Zoe_libre]) === "[2,1,2]" && dit(cpt[id.Octave]) === "[2,0,1]" && cpt[id.Tigre_vert] === undefined, dit(cpt));
  /* 300 joueurs : toujours un seul lot, peu d'instructions. */
  {
    const base = 100000, tout = [];
    for (let i = 0; i < 300; i++) tout.push({ id: base + i, rang: i + 1, pts: 600 - 2 * i, v: 1, n: 0, d: 0 });
    let instructions = 0;
    const vraiLot = env.DB.batch.bind(env.DB);
    env.DB.batch = l => { instructions = l.length; return vraiLot(l); };
    const T5 = { id: "2026-11-14-17", debut: R.tournoiParId("2026-11-14-17").debut, cad: 1, groupe: 0 };
    const fait = await R.tournoiEcrire(env, T5, tout);
    env.DB.batch = vraiLot;
    T("300 joueurs : ecrits en un seul lot de 5 instructions (D1 en permet 50 par appel)", fait && instructions === 5 && un("SELECT COUNT(*) AS n FROM tournois_joueurs WHERE tournoi_id = ?", T5.id).n === 300 && un("SELECT COUNT(*) AS n FROM stats WHERE cle = 'tournoi.podium' AND compte_id >= ?", base).n === 3, instructions);
    env.DB.brut.exec("DELETE FROM tournois_joueurs WHERE tournoi_id = '2026-11-14-17'; DELETE FROM tournois WHERE id = '2026-11-14-17'; DELETE FROM stats WHERE compte_id >= 100000;");
  }

  /* ------------------------------------------------------------------ */
  console.log("\n--- L'historique ---");
  r = await To("liste");
  T("sans session : 401", r.s === 401 && r.j.erreur === "session");
  T("route inconnue : 404 ; ecriture : 404", (await To("autre", kZoe)).s === 404 && (await To("liste", kZoe, "POST")).s === 404);
  r = await To("liste", kZoe);
  T("liste : le prochain tournoi, d'apres l'heure", r.s === 200 && r.j.prochain.id === "2026-12-05-17" && r.j.prochain.cad === 1, r.texte);
  T("liste : les tournois recents, du plus recent au plus ancien", dit(r.j.recents.map(x => x.id)) === dit(["2026-11-29-17", "2026-11-28-17", "2026-11-22-17", "2026-11-21-17"]) && r.j.recents[0].joueurs === 5, dit(r.j.recents));
  T("liste : les miens, avec mon rang et mes points", dit(r.j.miens.map(x => [x.id, x.rang, x.points, x.v, x.n, x.d, x.joueurs])) === dit([["2026-11-29-17", 1, 6, 3, 0, 0, 5], ["2026-11-28-17", 1, 6, 3, 0, 0, 6]]), dit(r.j.miens));
  T("liste : mes compteurs et les seuils des badges", dit(r.j.compteurs) === dit({ n: 2, podium: 1, v: 2 }) && dit(r.j.seuils) === dit({ vainqueur: 4, podium: 6, max: 300 }), dit(r.j.compteurs));
  r = await To("liste", kLune);
  T("celle qui n'a joue aucun tournoi : listes vides pour elle, compteurs a zero", r.s === 200 && r.j.miens.length === 0 && dit(r.j.compteurs) === dit({ n: 0, podium: 0, v: 0 }) && r.j.recents.length === 4);
  r = await To("classement?id=2026-11-28-17", kZoe);
  T("classement d'un tournoi : pseudos et chiffres, dans l'ordre", r.s === 200 && r.j.joueurs === 6 && dit(r.j.liste.map(x => [x.rang, x.p, x.points])) === dit([[1, "Zoe_libre", 6], [2, "M_Lefort", 4], [3, "Membre_club", 3], [4, "Chef_club", 2], [5, "Sixte", 1], [6, "Septime", 0]]), r.texte);
  T("...ma ligne est marquee", r.j.liste[0].moi === 1 && r.j.moi.rang === 1 && r.j.liste.filter(x => x.moi).length === 1);
  T("...ni numero de compte, ni autre chose que des chiffres", !/"id":\d/.test(r.texte.replace(/"id":"2026/, "")) && Object.keys(r.j.liste[1]).sort().join() === "d,n,p,points,rang,v");
  T("identifiant mal forme : 400 ; tournoi qui n'a pas eu lieu : 404", (await To("classement?id=demain", kZoe)).s === 400 && (await To("classement?id=2026-12-05-17", kZoe)).s === 404 && (await To("classement", kZoe)).s === 400);
  /* M_Lefort allume sa fiche privee apres coup : il disparait du classement pour les autres. */
  r = await C("POST", "prive", { prive: 1, code: code(1) }, kProf);
  r = await To("classement?id=2026-11-28-17", kZoe);
  T("une fiche devenue privee n'apparait plus aux autres", r.s === 200 && !r.j.liste.some(x => x.p === "M_Lefort") && r.j.liste.length === 5 && r.j.joueurs === 6, dit(r.j.liste.map(x => x.p)));
  r = await To("classement?id=2026-11-28-17", kProf);
  T("...mais lui se voit toujours", r.j.liste.some(x => x.p === "M_Lefort" && x.moi === 1) && r.j.moi.rang === 2);
  await C("POST", "prive", { prive: 0, code: code(1) }, kProf);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Export, suppression, menage ---");
  r = await C("GET", "exporter", undefined, kZoe);
  let ex = JSON.parse(r.texte);
  T("l'export contient mes tournois", r.s === 200 && Array.isArray(ex.tournois) && ex.tournois.length === 2 && dit(Object.keys(ex.tournois[0]).sort()) === dit(["gagnees", "joue_le", "joueurs_classes", "nulles", "perdues", "points", "rang", "sorte"]) && ex.tournois[0].sorte === "public" && ex.tournois[0].rang === 1, dit(ex.tournois));
  T("...et mes compteurs de tournois", ex.autres_compteurs["tournoi.n"] === 2 && ex.autres_compteurs["tournoi.v"] === 2);
  r = await C("POST", "supprimer", { code: code(1) }, kZoe);
  T("supprimer son compte emporte ses resultats et ses compteurs", r.s === 200 && un("SELECT COUNT(*) AS n FROM tournois_joueurs WHERE compte_id = ?", id.Zoe_libre).n === 0 && un("SELECT COUNT(*) AS n FROM stats WHERE compte_id = ?", id.Zoe_libre).n === 0, r.texte);
  T("...les autres gardent leur rang, le tournoi reste", un("SELECT rang FROM tournois_joueurs WHERE tournoi_id = '2026-11-28-17' AND compte_id = ?", id.M_Lefort).rang === 2 && un("SELECT joueurs FROM tournois WHERE id = '2026-11-28-17'").joueurs === 6);
  /* Un resultat orphelin (compte parti sans passer par la suppression) : le menage le retire. */
  env.DB.brut.prepare("INSERT INTO tournois_joueurs (tournoi_id, compte_id, rang, points, v, n, d) VALUES ('2026-11-28-17', 777777, 9, 0, 0, 0, 1)").run();
  E.menageOublier(); await E.nettoyer(env, Date.now());
  T("menage : le resultat d'un compte disparu part", un("SELECT COUNT(*) AS n FROM tournois_joueurs WHERE compte_id = 777777").n === 0 && un("SELECT COUNT(*) AS n FROM tournois").n === 4);
  /* Un an plus tard. */
  avancer(350 * JOUR);
  E.menageOublier(); await E.nettoyer(env, Date.now());
  T("350 jours apres : tous les tournois sont encore la", un("SELECT COUNT(*) AS n FROM tournois").n === 4);
  avancer(25 * JOUR);
  E.menageOublier(); await E.nettoyer(env, Date.now());
  T("un an passe : les tournois de novembre et leurs resultats sont effaces", un("SELECT COUNT(*) AS n FROM tournois").n === 0 && un("SELECT COUNT(*) AS n FROM tournois_joueurs").n === 0, dit(lignes("SELECT id FROM tournois")));
  T("...mais les badges gagnes restent", stat("Octave", "tournoi.n") === 2 && stat("Octave", "tournoi.v") === 1);
  avancer(-375 * JOUR);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Une base sans les tables des tournois : le reste marche ---");
  env = { DB: fausseD1() };
  env.DB.brut.exec("DROP TABLE tournois_joueurs; DROP TABLE tournois;");
  E.menageOublier();
  const kA = await creer("Avant_tournois");
  const idA = idDe("Avant_tournois");
  T("creation de compte et etat", (await C("GET", "etat", undefined, kA)).s === 200);
  T("on entre quand meme dans un tournoi (il se joue, sans historique)", await R.tournoiFerme(env, idA) === "");
  T("l'ecriture des resultats echoue sans casse, et sans toucher aux compteurs", await R.tournoiEcrire(env, T1, [{ id: idA, rang: 1, pts: 2, v: 1, n: 0, d: 0 }]) === false && un("SELECT COUNT(*) AS n FROM stats").n === 0);
  r = await To("liste", kA);
  T("historique : « indisponible » (503)", r.s === 503 && r.j.erreur === "indisponible", r.texte);
  r = await C("GET", "exporter", undefined, kA);
  T("export : rubrique tournois a null", r.s === 200 && JSON.parse(r.texte).tournois === null);
  await E.nettoyer(env, Date.now());
  T("menage sans erreur", true);
  T("suppression du compte", (await C("POST", "supprimer", { code: code(1) }, kA)).s === 200 && !un("SELECT 1 AS x FROM comptes WHERE pseudo = 'Avant_tournois'"));
  /* Sans la table stats : les resultats sont gardes, sans compteurs. */
  env = { DB: fausseD1() };
  env.DB.brut.exec("DROP TABLE stats;");
  T("sans la table stats : les resultats sont ecrits quand meme", await R.tournoiEcrire(env, T1, [{ id: 1, rang: 1, pts: 2, v: 1, n: 0, d: 0 }, { id: 2, rang: 2, pts: 0, v: 0, n: 0, d: 1 }]) === true && un("SELECT COUNT(*) AS n FROM tournois_joueurs").n === 2 && dit(await R.tournoiCompteurs(env, [1, 2])) === "{}");
  /* Sans les tables des classes : personne n'est eleve. */
  env = { DB: fausseD1() };
  env.DB.brut.exec("DROP TABLE epreuves_resultats; DROP TABLE epreuves; DROP TABLE groupes_membres; DROP TABLE groupes;");
  E.menageOublier();
  const kB = await creer("Sans_classes"), idB = idDe("Sans_classes");
  T("sans les tables des classes : un membre entre, et ne sort pas", await R.tournoiFerme(env, idB) === "" && (await R.tournoiSortis(env, [idB])).size === 0);
  await C("POST", "prive", { prive: 1, code: code(1) }, kB);
  T("...une fiche privee reste dehors", await R.tournoiFerme(env, idB) === "prive" && (await R.tournoiSortis(env, [idB])).has(idB));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
