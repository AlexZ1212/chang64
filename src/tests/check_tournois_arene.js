/* Verification automatique de chang64.
   Lancement : node tests/check_tournois_arene.js

   Tournois du week-end : l'arene (2026-11-30, phase 4 ; decisions d'Alexandre
   par QCM le 28/11 et le 30/11). Le serveur des parties (worker-parties/
   index.js et arene.js) execute tel quel sur un faux Cloudflare, avec le
   serveur des classes et celui des tournois, sur la meme base SQLite en
   memoire. Un tournoi entier est joue, du samedi 16 h 40 au dimanche soir.

   Ce que ce test garde :
   - un eleve d'une Classe ou une fiche privee n'entre JAMAIS dans un tournoi
     public (c'est le serveur qui refuse), et celui qui le devient en cours
     de route finit sa partie, n'est plus apparie et sort du classement ;
   - 2 points la victoire, 1 la nulle, 0 la defaite ; un abandon ou un temps
     ecoule donne bien les points a l'adversaire ; premier coup non joue en
     30 secondes : defaite, sans toucher a l'Elo ; deux fois : pause d'office ;
   - l'Elo (Blitz, le 5+3) ne bouge qu'UNE fois par partie, meme si l'arene
     est prevenue deux fois ;
   - jamais deux joueurs dont l'un a bloque l'autre ; jamais deux fois de
     suite le meme adversaire, sauf s'ils ne sont que deux depuis 20 secondes ;
   - on n'est apparie que la page du tournoi ouverte ; fermer la page pendant
     sa partie : la pendule continue, on perd au temps ;
   - a la 30e minute plus aucune partie ne commence, celles en cours comptent ;
   - le classement final est juste (points, moins de parties, Elo d'entree)
     et n'est ecrit dans la base qu'une fois, a la fin ; rien avant ;
   - 300 joueurs au plus ; 15 parties creees par reveil ; les ecritures par
     joueur restent dans le budget annonce a Alexandre ;
   - deux joueurs partis en laissant la page ouverte ne se donnent pas des
     points jusqu'a la fin ; un avis de fin de partie perdu est rattrape, par
     la partie puis par l'arene, sans jamais compter deux fois ;
   - l'arene survit au sommeil de l'objet, a une panne de la base, et
     s'efface un jour apres la fin. */
const path = require("path"), { pathToFileURL } = require("url"), crypto = require("crypto");
process.removeAllListeners("warning"); process.on("warning", () => {});

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const dit = x => JSON.stringify(x);

const { fausseD1 } = require("../serveur_local.js");
const { fauxCloudflare } = require("../worker-parties/faux_cloudflare.js");
/* Horloge du test : samedi 5 decembre 2026, 16 h 40 a Paris (15 h 40 en temps
   universel). Elle n'avance que par avancer() : le test ne depend pas de la
   vitesse de la machine. */
let horloge = Date.UTC(2026, 11, 5, 15, 40, 0);
Date.now = () => horloge;
const MIN = 60e3, HEURE = 3600e3;

(async () => {
  const dossier = path.join(__dirname, "..", "functions", "api");
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "index.js")).href);
  const A = (await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "arene.js")).href))._essai;
  const groupe = await import(pathToFileURL(path.join(dossier, "groupe", "[[route]].js")).href);
  const tournoi = await import(pathToFileURL(path.join(dossier, "tournoi", "[[route]].js")).href);
  const R = await import(pathToFileURL(path.join(dossier, "tournoi", "regles.js")).href);
  const env = { DB: fausseD1(), TOURNOIS: "1" };
  const faux = fauxCloudflare(mod.Partie, env);
  env.PARTIES = faux.espace;
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);
  const un = (sql, ...a) => lignes(sql, ...a)[0];
  const sql = (q, ...a) => env.DB.brut.prepare(q).run(...a);

  /* Le temps passe : par petits pas, en faisant sonner les reveils echus. */
  async function passer(ms, pas) {
    pas = pas || 500;
    for (let t = 0; t < ms; t += pas) { horloge += Math.min(pas, ms - t); await faux.sonner(horloge); }
  }
  const jusqua = async (quand, pas) => { if (quand > horloge) await passer(quand - horloge, pas); };

  /* Membres poses directement dans la base, avec une session chacun et un Elo Blitz. */
  const J = {};
  let numero = 0;
  function membre(pseudo, elo) {
    const jeton = crypto.randomBytes(32).toString("base64url"), id = ++numero;
    sql("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu, elo_blitz, elo_blitz_n) VALUES (?, ?, ?, 'x', 'x', ?, ?, ?, ?)", id, pseudo.toLowerCase(), pseudo, horloge, horloge, elo || 0, elo ? 30 : 0);
    sql("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)", crypto.createHash("sha256").update(jeton).digest("base64url"), id, horloge, horloge);
    J[pseudo] = { id, k: "__Secure-c64=" + jeton, a: null, elo: elo || 800 };
    return id;
  }
  const appel = async (route, qui, o) => {
    o = o || {};
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/" + route, {
      method: o.methode || "GET",
      headers: Object.assign({ Origin: o.origine || "https://chang64.com" }, qui ? { Cookie: J[qui].k } : {}, o.corps ? { "Content-Type": "application/json" } : {}),
      body: o.corps ? JSON.stringify(o.corps) : undefined
    }), env);
    let j = null; try { j = await r.json(); } catch (e) {}
    return { s: r.status, j };
  };
  const autre = async (m, base, methode, route, corps, qui) => {
    const req = new Request("https://chang64.com/api/" + base + "/" + route, { method: methode, headers: Object.assign({ Origin: "https://chang64.com", Cookie: J[qui].k }, corps ? { "Content-Type": "application/json" } : {}), body: corps ? JSON.stringify(corps) : undefined });
    const rep = await m.onRequest({ request: req, env, params: { route: route.split("?")[0].split("/") } });
    let j = null; try { j = await rep.json(); } catch (e) {}
    return { s: rep.status, j };
  };
  /* Entrer dans l'arene : ouvrir son fil. */
  async function entrer(p, id, o) {
    o = o || {};
    const h = {};
    if (!o.sansFil) h.Upgrade = "websocket";
    if (o.origine !== null) h.Origin = o.origine || "https://chang64.com";
    if (!o.sansSession) h.Cookie = J[p].k;
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/tournoi-ws?id=" + id, { headers: h }), env);
    let e = null;
    if (r.status === 101) J[p].a = r.webSocket; else { try { e = (await r.json()).erreur; } catch (x) {} }
    return { s: r.status, e, ws: r.webSocket || null };
  }
  const dernierArene = ws => { for (let i = ws.recus.length - 1; i >= 0; i--) { const m = JSON.parse(ws.recus[i]); if (m.t === "arene") return m; } return null; };
  const vue = p => dernierArene(J[p].a);
  /* La verite gardee par l'objet de l'arene. */
  let AR = "";
  const garde = cle => { const o = faux.objets.get(AR), x = o && o.donnees.get(cle); return x ? JSON.parse(x) : null; };
  const fiche = p => garde("j:" + J[p].id);
  const geste = (p, t) => faux.envoyer(AR, J[p].a, { t });
  const fermer = async p => { if (J[p].a) { await faux.quitter(AR, J[p].a); J[p].a = null; } };

  /* Les parties en cours, d'apres l'arene : [{ id, b, n }]. */
  const parties = noms => {
    const m = {};
    for (const p of noms) { const f = fiche(p); if (f && f.g) (m[f.g] = m[f.g] || { id: f.g })[f.gc] = p; }
    return Object.values(m);
  };
  const partieDe = (p, noms) => parties(noms).find(g => g.b === p || g.n === p) || null;
  /* Laisse passer le temps jusqu'a ce que ce joueur ait une partie (25 secondes
     au plus : deux joueurs qui viennent de jouer ensemble attendent 20 secondes). */
  async function attendrePartie(p, noms) {
    for (let i = 0; i < 50 && !partieDe(p, noms); i++) await passer(500);
    return partieDe(p, noms);
  }
  async function ouvrirPartie(id, p) {
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/ws?id=" + id, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: J[p].k } }), env);
    return r.webSocket || null;
  }
  async function fils(g) { if (!g.B) { g.B = await ouvrirPartie(g.id, g.b); g.N = await ouvrirPartie(g.id, g.n); g.nc = 0; } return g; }
  async function coups(g, liste) { await fils(g); for (const c of liste.split(" ")) await faux.envoyer(g.id, g.nc++ % 2 ? g.N : g.B, { t: "coup", c }); }
  /* Ce que le test attend de chacun, tenu a la main au fil des resultats. */
  const attendu = {};
  const att = p => attendu[p] || (attendu[p] = { pts: 0, v: 0, n: 0, d: 0, parties: 0, elo: 0 });
  function noter(g, r, sansElo) {
    const b = att(g.b), n = att(g.n);
    b.parties++; n.parties++;
    if (r === "1/2") { b.pts++; n.pts++; b.n++; n.n++; }
    else { const v = r === "1-0" ? b : n, d = v === b ? n : b; v.pts += 2; v.v++; d.d++; }
    if (!sansElo) { b.elo++; n.elo++; }
  }
  async function gagne(g, p) {
    await coups(g, p === g.b ? "e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7" : "f2f3 e7e5 g2g4 d8h4");
    noter(g, p === g.b ? "1-0" : "0-1");
  }
  async function nulle(g) {
    await coups(g, "e2e4 e7e5");
    await faux.envoyer(g.id, g.B, { t: "nulle" }); await faux.envoyer(g.id, g.N, { t: "nulle" });
    noter(g, "1/2");
  }
  async function abandonne(g, p) {
    await coups(g, "d2d4 d7d5");
    await faux.envoyer(g.id, p === g.b ? g.B : g.N, { t: "abandon" });
    noter(g, p === g.b ? "0-1" : "1-0");
  }
  const conforme = noms => noms.every(p => { const f = fiche(p), a = att(p); return f && f.pts === a.pts && f.v === a.v && f.n === a.n && f.d === a.d && f.parties === a.parties; });
  const ecart = noms => dit(noms.map(p => { const f = fiche(p) || {}, a = att(p); return [p, [f.pts, f.v, f.n, f.d], [a.pts, a.v, a.n, a.d]]; }));
  const eloN = p => un("SELECT elo_blitz_n AS n FROM comptes WHERE id = ?", J[p].id).n - 30;
  const base = p => un("SELECT elo_blitz AS e, elo_blitz_n AS n, elo AS r, elo_n AS rn, direct_v AS v, direct_n AS nu, direct_d AS d, direct_b_v AS bv, direct_b_d AS bd FROM comptes WHERE id = ?", J[p].id);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Les joueurs ---");
  const ACTIFS = ["Anna", "Bob", "Cleo", "Dan", "Zoe", "Lune", "Gus"];
  membre("Anna", 1000); membre("Bob", 950); membre("Cleo", 900); membre("Dan", 850); membre("Zoe", 820); membre("Lune", 810); membre("Gus", 790);
  membre("Fred", 780); membre("Eve", 990); membre("Tigre", 970); membre("Prof", 940); membre("Tard", 700); membre("Hugo", 760);
  const TOUS = Object.keys(J);
  sql("UPDATE comptes SET prive = 1 WHERE id = ?", J.Eve.id);
  let r = await autre(groupe, "groupe", "POST", "creer", { sorte: 1 }, "Prof");
  const codeClasse = r.j.code;
  r = await autre(groupe, "groupe", "POST", "rejoindre", { code: codeClasse }, "Tigre");
  T("une Classe, son eleve Tigre (fiche privee verrouillee)", r.s === 201 && un("SELECT prive FROM comptes WHERE id = ?", J.Tigre.id).prive === 1, dit(r));
  r = await autre(groupe, "groupe", "POST", "creer", { sorte: 2 }, "Prof");
  await autre(groupe, "groupe", "POST", "rejoindre", { code: r.j.code }, "Gus");
  T("un Club, son membre Gus (rien d'automatique)", un("SELECT prive FROM comptes WHERE id = ?", J.Gus.id).prive === 0);
  sql("INSERT INTO blocages (compte_id, bloque_id, cree) VALUES (?, ?, ?)", J.Anna.id, J.Bob.id, horloge);
  const SAM = R.tournoiParId("2026-12-05-17"), DIM = R.tournoiParId("2026-12-06-17");
  AR = "arene-" + SAM.id;

  /* ------------------------------------------------------------------ */
  console.log("\n--- L'interrupteur, la carte ---");
  env.TOURNOIS = "0";
  r = await appel("tournoi", "Anna");
  T("interrupteur eteint : la carte dit « pas de tournoi », rien d'autre", r.s === 200 && r.j.actif === 0 && r.j.prochain === undefined, dit(r.j));
  T("...et on n'entre nulle part (404 « ferme »)", dit(await entrer("Anna", SAM.id)).includes('"s":404,"e":"ferme"'));
  delete env.TOURNOIS;
  T("reglage absent : eteint aussi", (await appel("tournoi", "Anna")).j.actif === 0);
  /* Ouvert a quelques pseudos seulement : pour essayer en vrai avant d'annoncer. */
  env.TOURNOIS = "anna, Bob";
  T("ouvert a deux pseudos : eux voient le tournoi", (await appel("tournoi", "Anna")).j.actif === 1 && (await appel("tournoi", "Bob")).j.actif === 1);
  T("...les autres membres voient « pas de tournoi », comme s'il etait eteint", dit(Object.keys((await appel("tournoi", "Cleo")).j).sort()) === dit(["actif", "h"]) && (await appel("tournoi", "Cleo")).j.actif === 0);
  await jusqua(SAM.inscription - 5 * MIN);
  T("...et n'entrent pas (404 « ferme ») ; un pseudo de la liste passe ce barrage (ici : trop tot)", (await entrer("Cleo", SAM.id)).e === "ferme" && (await entrer("Anna", SAM.id)).e === "tot");
  env.TOURNOIS = "1";
  T("la carte demande une session (401)", (await appel("tournoi", null)).s === 401);
  r = await appel("tournoi", "Anna");
  T("la carte, avant 17 h : le prochain tournoi est celui de ce samedi, 17 h, Blitz 5+3", r.s === 200 && r.j.actif === 1 && r.j.prochain.id === SAM.id && r.j.prochain.debut === SAM.debut && r.j.prochain.cad === 1 && r.j.max === 300 && r.j.h === horloge && dit(r.j.seuils) === dit({ vainqueur: 4, podium: 6 }), dit(r.j));
  T("...rien ne lui ferme la porte, et l'arene n'existe pas encore", r.j.ferme === null && r.j.arene === null);
  T("...pour une fiche privee : « prive »", (await appel("tournoi", "Eve")).j.ferme === "prive");
  T("...pour un eleve d'une Classe : « classe »", (await appel("tournoi", "Tigre")).j.ferme === "classe");
  T("lire la carte n'a rien cree ni rien ecrit", !faux.objets.get(AR) || faux.ecrituresDe(AR) === 0);
  T("la carte ne s'ecrit pas (POST : 404)", (await appel("tournoi", "Anna", { methode: "POST", corps: {} })).s === 404);

  console.log("\n--- Entrer : qui, quand ---");
  T("un quart d'heure avant : trop tot (403 « tot »)", dit(await entrer("Anna", SAM.id)).includes('"s":403,"e":"tot"'));
  await jusqua(SAM.inscription);
  T("sans WebSocket : 426", (await entrer("Anna", SAM.id, { sansFil: true })).s === 426);
  T("sans session : 401", (await entrer("Anna", SAM.id, { sansSession: true })).s === 401);
  T("depuis un autre site, ou sans origine : 403", (await entrer("Anna", SAM.id, { origine: "https://ailleurs.example" })).s === 403 && (await entrer("Anna", SAM.id, { origine: null })).s === 403);
  for (const id of ["2026-12-04-17", "2026-12-05-18", "demain", ""]) T("tournoi inconnu " + dit(id) + " : 400", (await entrer("Anna", id)).s === 400);
  T("le tournoi du dimanche, la veille : trop tot", (await entrer("Anna", DIM.id)).e === "tot");
  T("le tournoi de samedi dernier : il n'existe plus (404)", (await entrer("Anna", "2026-11-28-17")).s === 404);
  T("rien n'existe encore", !faux.objets.get(AR) || faux.objets.get(AR).donnees.size === 0);
  r = await entrer("Eve", SAM.id);
  T("une fiche privee n'entre pas : 403 « prive »", r.s === 403 && r.e === "prive", dit(r));
  r = await entrer("Tigre", SAM.id);
  T("un eleve d'une Classe n'entre pas : 403 « classe »", r.s === 403 && r.e === "classe", dit(r));
  T("...et l'arene n'a rien garde d'eux (elle n'est meme pas nee)", !faux.objets.get(AR) || faux.objets.get(AR).donnees.size === 0);
  r = await entrer("Anna", SAM.id);
  T("dix minutes avant, Anna entre", r.s === 101 && vue("Anna").phase === "avant" && vue("Anna").nb === 1, dit(vue("Anna")));
  let v = vue("Anna");
  T("ce qu'elle recoit : le tournoi, l'heure du serveur, et sa part", v.id === SAM.id && v.debut === SAM.debut && v.fin === SAM.fin && v.cad === 1 && v.h === horloge && v.top.length === 0 && v.arrete === 0 && v.garde === 0 && v.moi.p === "Anna" && v.moi.rang === null && v.moi.pts === 0 && v.moi.partie === null && v.moi.elo0 === 1000, dit(v));
  T("l'arene est nee, avec son reveil pour 17 h", garde("ar").phase === "avant" && faux.objets.get(AR).alarme === SAM.debut);
  for (const p of ["Bob", "Cleo", "Dan", "Zoe", "Lune", "Gus", "Fred", "Prof", "Hugo"]) await entrer(p, SAM.id);
  T("le membre d'un Club entre ; l'enseignant aussi (il n'est pas eleve)", fiche("Gus") && fiche("Prof") && garde("ar").phase === "avant");
  T("Eve et Tigre ne sont nulle part dans l'arene", !fiche("Eve") && !fiche("Tigre") && faux.objets.get(AR).donnees.size === 11);
  r = await appel("tournoi", "Bob");
  T("la carte montre l'arene : 10 inscrits, moi dedans", dit(r.j.arene) === dit({ id: SAM.id, phase: "avant", nb: 10, jeu: 0, inscrit: 1, parties: 0, arrete: 0 }), dit(r.j.arene));
  T("...et pour qui n'y est pas : pas inscrit", (await appel("tournoi", "Tard")).j.arene.inscrit === 0);
  /* Sortir avant d'avoir joue : l'inscription disparait. */
  await passer(3000);
  await geste("Hugo", "sortir");
  T("sortir avant d'avoir joue : l'inscription disparait, son fil se ferme", !fiche("Hugo") && J.Hugo.a.pair.ferme === true && vue("Anna").nb <= 10);
  await passer(3000);
  T("...les autres voient 9 inscrits", vue("Anna").nb === 9, vue("Anna").nb);
  /* Trois onglets au plus. */
  const onglets = [J.Prof.a];
  for (let i = 0; i < 3; i++) onglets.push((await entrer("Prof", SAM.id)).ws);
  T("trois onglets au plus par joueur : le plus ancien se ferme, il reste inscrit une seule fois", onglets[0].pair.ferme === true && !onglets[3].pair.ferme && faux.objets.get(AR).donnees.size === 10);
  for (const ws of onglets.slice(1)) await faux.quitter(AR, ws);
  J.Prof.a = null;
  /* Fred et Prof se mettent en pause avant le debut. */
  await geste("Fred", "pause");
  T("Fred se met en pause", fiche("Fred").pause === 1 && vue("Fred").moi.pause === 1);
  await geste("Fred", "reprise");
  T("un geste toutes les 2 secondes : le second, trop rapide, est ignore", fiche("Fred").pause === 1);
  T("avant 17 h, personne n'est apparie", parties(TOUS).length === 0);
  T("jusqu'ici, rien dans la base : ni tournoi, ni resultat, ni compteur", un("SELECT COUNT(*) AS n FROM tournois").n === 0 && un("SELECT COUNT(*) AS n FROM tournois_joueurs").n === 0 && un("SELECT COUNT(*) AS n FROM stats").n === 0);

  /* ------------------------------------------------------------------ */
  console.log("\n--- 17 h : premieres parties ---");
  faux.dormir();
  await jusqua(SAM.debut);
  await passer(1000);
  let ps = parties(TOUS);
  T("apres un sommeil de l'objet, a 17 h : sept joueurs presents, trois parties, un qui attend", garde("ar").phase === "jeu" && ps.length === 3 && ACTIFS.filter(p => !fiche(p).g).length === 1, dit(ps));
  T("Fred, en pause, et Prof, page fermee, ne sont pas apparies", !fiche("Fred").g && !fiche("Prof").g);
  T("Anna a bloque Bob : ils ne sont pas face a face", !ps.some(g => [g.b, g.n].sort().join() === "Anna,Bob"));
  let g = partieDe("Anna", TOUS);
  v = vue("Anna");
  T("Anna est prevenue tout de suite : sa partie, sa couleur, son adversaire", v.moi.partie === g.id && v.moi.coul === (g.b === "Anna" ? "b" : "n") && v.moi.adv === (g.b === "Anna" ? g.n : g.b) && v.jeu === 3, dit(v.moi));
  await fils(g);
  let e = g.B.dernier();
  T("une partie ordinaire, deux joueurs deja assis, en 5+3, marquee « tournoi »", e.phase === "debut" && e.b === g.b && e.nr === g.n && e.cad.join("+") === "300+3" && e.ar === SAM.id && e.tb === 300000, dit(e));
  T("un troisieme membre n'y entre pas", (await ouvrirPartie(g.id, "Tard")) === null);
  /* Anna gagne par mat. */
  const avantAnna = base("Anna"), advAnna = g.b === "Anna" ? g.n : g.b, avantAdv = base(advAnna);
  await gagne(g, "Anna");
  T("victoire d'Anna par mat : 2 points pour elle, 0 pour l'autre", fiche("Anna").pts === 2 && fiche("Anna").v === 1 && fiche(advAnna).pts === 0 && fiche(advAnna).d === 1 && conforme(["Anna", advAnna]), ecart(["Anna", advAnna]));
  let apresAnna = base("Anna"), apresAdv = base(advAnna);
  T("l'Elo BLITZ des deux a bouge, une fois (le 5+3 est un Blitz) ; l'Elo Rapide n'a pas bouge", apresAnna.n === avantAnna.n + 1 && apresAdv.n === avantAdv.n + 1 && apresAnna.e > avantAnna.e && apresAdv.e < avantAdv.e && apresAnna.r === avantAnna.r && apresAnna.rn === avantAnna.rn, dit([avantAnna, apresAnna]));
  T("...et les compteurs de parties aussi, une fois", apresAnna.v === avantAnna.v + 1 && apresAnna.bv === avantAnna.bv + 1 && apresAdv.d === avantAdv.d + 1);
  T("l'arene connait le nouvel Elo d'Anna ; son Elo d'entree ne change pas", fiche("Anna").e === apresAnna.e && fiche("Anna").elo === 1000 && vue("Anna").moi.elo === apresAnna.e && vue("Anna").moi.elo0 === 1000);
  T("la partie finie montre le resultat, sans revanche possible", g.B.dernier().phase === "fin" && g.B.dernier().fin.m === "mat" && g.B.dernier().ar === SAM.id);
  await faux.envoyer(g.id, g.B, { t: "revanche" }); await faux.envoyer(g.id, g.N, { t: "revanche" });
  T("revanche demandee par les deux : refusee, c'est l'arene qui apparie", g.B.dernier().phase === "fin" && g.B.dernier().fin.m === "mat" && g.B.dernier().n === 1 && dit(g.B.dernier().rev) === dit({ b: false, n: false }), dit(g.B.dernier()));
  /* L'arene prevenue une seconde fois de la meme partie : rien ne bouge. */
  const redite = { partie: g.id, r: g.b === "Anna" ? "1-0" : "0-1", m: "mat", b: J[g.b].id, n: J[g.n].id, elo: null };
  const rr = await faux.espace.get(AR).fetch("https://partie/arene-resultat", { method: "POST", body: JSON.stringify(redite) });
  T("l'arene prevenue une seconde fois : « recu », mais ni point ni Elo de plus", rr.status === 204 && fiche("Anna").pts === 2 && fiche("Anna").parties === 1 && base("Anna").n === apresAnna.n && base("Anna").e === apresAnna.e && base(advAnna).n === apresAdv.n);
  T("une partie inventee, ou d'un joueur qui n'y est pas : ignoree", (await faux.espace.get(AR).fetch("https://partie/arene-resultat", { method: "POST", body: JSON.stringify({ partie: "zzzzzzzzzzzz", r: "1-0", m: "mat", b: J.Bob.id, n: J.Tard.id }) })).status === 204 && !fiche("Tard") && fiche("Bob").pts === 0);
  /* La partie de Bob (ou la deuxieme) : nulle par accord. */
  g = partieDe("Bob", TOUS) || parties(TOUS)[0];
  const [n1, n2] = [g.b, g.n];
  await nulle(g);
  T("nulle par accord : 1 point chacun", fiche(n1).pts === att(n1).pts && fiche(n2).pts === att(n2).pts && fiche(n1).n === 1 && fiche(n2).n === 1 && conforme([n1, n2]), ecart([n1, n2]));
  /* La troisieme : abandon apres deux coups. */
  g = parties(TOUS)[0];
  const [a1, a2] = [g.b, g.n], eloAv = [base(a1), base(a2)];
  await abandonne(g, a1);
  T("abandon : 2 points a l'adversaire, 0 a celui qui abandonne", fiche(a2).pts === att(a2).pts && fiche(a2).v === att(a2).v && fiche(a1).d === att(a1).d && conforme([a1, a2]), ecart([a1, a2]));
  T("...et l'Elo des deux bouge une fois", base(a1).n === eloAv[0].n + 1 && base(a2).n === eloAv[1].n + 1 && g.B.dernier().fin.m === "abandon");
  T("plus aucune partie en cours", parties(TOUS).length === 0);
  T("le classement ne part pas plus d'une fois toutes les 2 secondes : Dan n'a pas encore le dernier resultat", vue("Dan").n < 6);
  await passer(2100, 300);
  v = vue("Dan");
  T("le classement arrive a tous, le meme : rang, pseudo, points, parties", v.n === 6 && v.top.length === 6 && v.top[0][1] !== undefined && v.top.every(x => x.length === 5) && v.top[0][2] === 2 && dit(vue("Cleo").top) === dit(v.top), dit(v.top));
  T("...Anna (2 points, meilleur Elo des deux vainqueurs) est en tete", v.top[0][1] === "Anna" && v.top[0][0] === 1 && v.top[1][2] === 2 && v.top[1][0] === 2, dit(v.top));
  T("...celui qui n'a encore rien joue n'a pas de rang", ACTIFS.filter(p => fiche(p).parties === 0).every(p => vue(p).moi.rang === null) && vue("Fred").moi.rang === null);
  T("toujours rien dans la base des tournois", un("SELECT COUNT(*) AS n FROM tournois").n === 0 && un("SELECT COUNT(*) AS n FROM tournois_joueurs").n === 0);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Deuxieme tour : jamais deux fois de suite le meme adversaire ---");
  const dernierAdv = {}; for (const p of ACTIFS) dernierAdv[p] = fiche(p).adv;
  T("cinq secondes de repos : pas encore de nouvelle partie", (await passer(2000), parties(TOUS).length === 0) && vue("Anna").moi.libre > horloge);
  await passer(4000);
  ps = parties(TOUS);
  T("puis trois nouvelles parties", ps.length === 3, dit(ps));
  T("personne ne retrouve son adversaire d'avant", ps.every(x => dernierAdv[x.b] !== J[x.n].id && dernierAdv[x.n] !== J[x.b].id), dit(ps));
  T("toujours pas Anna contre Bob", !ps.some(x => [x.b, x.n].sort().join() === "Anna,Bob"));
  T("celui qui attendait au premier tour joue", ACTIFS.filter(p => fiche(p).parties === 0).every(p => fiche(p).g));
  /* Pendant ce tour : Zoe allume sa fiche privee, Lune entre dans la Classe. */
  sql("UPDATE comptes SET prive = 1 WHERE id = ?", J.Zoe.id);
  r = await autre(groupe, "groupe", "POST", "rejoindre", { code: codeClasse }, "Lune");
  T("pendant sa partie, Zoe allume sa fiche privee et Lune entre dans la Classe", r.s === 201 && un("SELECT prive FROM comptes WHERE id = ?", J.Lune.id).prive === 1);
  const gz = partieDe("Zoe", TOUS), gl = partieDe("Lune", TOUS);
  T("...leur partie en cours continue", (!gz || fiche("Zoe").g === gz.id) && (!gl || fiche("Lune").g === gl.id));
  /* Toutes les parties du tour finissent : le Blanc gagne. */
  for (const x of parties(TOUS)) await gagne(x, x.b);
  T("les points de ce tour sont justes", conforme(ACTIFS), ecart(ACTIFS));
  await passer(7000);
  ps = parties(TOUS);
  T("au tour suivant, Zoe et Lune ne sont plus appariees", !partieDe("Zoe", TOUS) && !partieDe("Lune", TOUS) && fiche("Zoe").sorti === 1 && fiche("Lune").sorti === 1, dit(ps));
  T("...elles sortent du classement que voient les autres ; leurs adversaires gardent leurs points", !vue("Anna").top.some(x => x[1] === "Zoe" || x[1] === "Lune") && vue("Zoe").moi.sorti === 1 && vue("Zoe").moi.rang === null && conforme(ACTIFS));
  T("Lune ne peut plus rouvrir l'arene : 403 « classe »", (await fermer("Lune"), (await entrer("Lune", SAM.id)).e === "classe"));
  for (const x of parties(TOUS)) await gagne(x, x.n);
  T("les points sont justes", conforme(ACTIFS), ecart(ACTIFS));

  /* ------------------------------------------------------------------ */
  console.log("\n--- A deux : la revanche apres 20 secondes ---");
  /* Tout le monde en pause sauf Cleo et Dan. */
  await passer(2500);
  for (const p of ["Anna", "Bob", "Gus", "Zoe"]) await geste(p, "pause");
  await passer(6000);
  let cd = partieDe("Cleo", TOUS);
  if (!cd || !(cd.b === "Dan" || cd.n === "Dan")) {
    /* Ils viennent peut-etre de jouer ensemble : il faut alors attendre les 20 secondes. */
    for (const x of parties(TOUS)) await gagne(x, x.b);
    await passer(22000);
    cd = partieDe("Cleo", TOUS);
  }
  T("seuls Cleo et Dan sont libres : ils jouent ensemble", cd && [cd.b, cd.n].sort().join() === "Cleo,Dan", dit(parties(TOUS)));
  await gagne(cd, "Cleo");
  await passer(15000);
  T("15 secondes apres : pas de revanche immediate (ils viennent de jouer ensemble)", parties(TOUS).length === 0);
  await passer(12000);
  cd = partieDe("Cleo", TOUS);
  T("apres 20 secondes a deux : ils rejouent ensemble (le tournoi ne s'arrete pas)", cd && [cd.b, cd.n].sort().join() === "Cleo,Dan", dit(parties(TOUS)));

  console.log("\n--- Premier coup non joue : defaite sans Elo, puis pause d'office ---");
  /* Dan ne joue pas. S'il a les Noirs, Cleo joue son premier coup, puis il ne repond pas. */
  const absence = async x => {
    const avant = [base("Cleo"), base("Dan")];
    await fils(x);
    if (x.n === "Dan") await coups(x, "e2e4");
    /* Les 30 secondes courent depuis le debut de la partie, ou depuis le coup des Blancs. */
    const limite = x.B.dernier().maj + 30e3;
    await jusqua(limite - 1000, 500);
    const encore = fiche("Dan").g === x.id;
    await jusqua(limite + 1500, 500);
    noter(x, x.b === "Dan" ? "0-1" : "1-0", true);
    return { encore, avant, fin: x.B.dernier().fin };
  };
  let ab = await absence(cd);
  T("a 29 secondes la partie attend encore ; a 31, Dan a perdu (fin « absence »)", ab.encore && ab.fin && ab.fin.m === "absence" && ab.fin.r === (cd.b === "Dan" ? "0-1" : "1-0"), dit(ab.fin));
  T("2 points pour Cleo, 0 pour Dan", conforme(["Cleo", "Dan"]) && fiche("Dan").abs === 1 && fiche("Dan").pause === 0, ecart(["Cleo", "Dan"]));
  T("l'Elo ne bouge pas (la partie n'a pas deux coups), ni les compteurs de parties", base("Cleo").n === ab.avant[0].n && base("Dan").n === ab.avant[1].n && base("Cleo").e === ab.avant[0].e && base("Cleo").v === ab.avant[0].v && base("Dan").d === ab.avant[1].d);
  await passer(28000);
  cd = partieDe("Dan", TOUS);
  T("ils sont reapparies", !!cd, dit(parties(TOUS)));
  ab = await absence(cd);
  T("deuxieme absence de suite : Dan est mis en pause d'office", ab.fin.m === "absence" && fiche("Dan").pause === 1 && fiche("Dan").office === 1 && vue("Dan").moi.pause === 1 && vue("Dan").moi.office === 1 && conforme(["Cleo", "Dan"]), dit(fiche("Dan")));
  await passer(30000);
  T("...et n'est plus apparie", parties(TOUS).length === 0);
  await geste("Dan", "reprise");
  T("il reprend : la pause est levee", fiche("Dan").pause === 0 && fiche("Dan").office === 0 && fiche("Dan").abs === 0);
  /* Abandon avant le premier coup : defaite aussi, sans Elo. */
  await passer(25000);
  cd = partieDe("Dan", TOUS);
  await fils(cd);
  const avAb = [base("Cleo"), base("Dan")];
  await faux.envoyer(cd.id, cd.b === "Dan" ? cd.B : cd.N, { t: "abandon" });
  noter(cd, cd.b === "Dan" ? "0-1" : "1-0", true);
  T("abandonner avant le premier coup, en tournoi : defaite (2 points a l'adversaire), sans Elo", cd.B.dernier().fin.m === "abandon" && conforme(["Cleo", "Dan"]) && base("Cleo").n === avAb[0].n && base("Dan").n === avAb[1].n, ecart(["Cleo", "Dan"]));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Temps ecoule ; fermer la page pendant sa partie ---");
  await passer(2500);
  await geste("Cleo", "pause"); await geste("Dan", "pause");
  await passer(2500);
  await geste("Gus", "reprise"); await geste("Bob", "reprise");
  let gb = await attendrePartie("Gus", TOUS);
  T("Gus et Bob reprennent et jouent ensemble", gb && [gb.b, gb.n].sort().join() === "Bob,Gus", dit(parties(TOUS)));
  await coups(gb, "e2e4 e7e5 g1f3");
  /* Gus ferme tout : la page du tournoi et la partie. */
  const avT = [base("Gus"), base("Bob")];
  await fermer("Gus");
  await faux.quitter(gb.id, gb.b === "Gus" ? gb.B : gb.N);
  /* C'est aux Noirs de jouer. Si Gus a les Noirs, sa pendule tombe ; sinon Bob joue et Gus ne repond plus. */
  if (gb.b === "Gus") await faux.envoyer(gb.id, gb.N, { t: "coup", c: "b8c6" });
  await passer(4 * MIN, 5000);
  T("quatre minutes apres : la partie dure encore, la pendule de Gus tourne", fiche("Gus").g === gb.id && fiche("Bob").g === gb.id);
  await passer(70e3, 2000);
  noter(gb, gb.b === "Gus" ? "0-1" : "1-0");
  const finT = (gb.b === "Gus" ? gb.N : gb.B).dernier().fin;
  T("temps ecoule : Gus perd au temps, 2 points pour Bob", finT && finT.m === "temps" && finT.r === (gb.b === "Gus" ? "0-1" : "1-0") && conforme(["Gus", "Bob"]), dit(finT) + ecart(["Gus", "Bob"]));
  T("...et l'Elo des deux bouge une fois", base("Gus").n === avT[0].n + 1 && base("Bob").n === avT[1].n + 1);
  /* Gus n'a pas rouvert la page : il n'est plus apparie. Anna revient : elle a bloque Bob. */
  await geste("Anna", "reprise");
  let lectures = 0;
  {
    const vraie = env.DB.prepare;
    env.DB.prepare = q => { if (/json_each/.test(q)) lectures++; return vraie(q); };
    await passer(10000);
    env.DB.prepare = vraie;
  }
  T("Gus, page fermee, n'est plus apparie ; Anna et Bob, bloques, non plus", parties(TOUS).length === 0 && !fiche("Gus").pause);
  T("...et deux joueurs bloques qui attendent seuls ne font pas relire la base a chaque essai", lectures <= 2, lectures);
  await entrer("Gus", SAM.id);
  gb = await attendrePartie("Gus", TOUS);
  T("Gus rouvre la page : il est apparie a nouveau (il retrouve ses points)", gb && vue("Gus").moi.pts === att("Gus").pts && vue("Gus").moi.partie === gb.id, dit(parties(TOUS)));
  await gagne(gb, "Gus");
  T("les points sont justes", conforme(ACTIFS), ecart(ACTIFS));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Panne de la base, limite du jour ---");
  await passer(2500);
  for (const p of ["Anna", "Bob", "Gus"]) await geste(p, "pause");
  await passer(2500);
  await geste("Cleo", "reprise"); await geste("Dan", "reprise");
  {
    const vraie = env.DB.prepare;
    env.DB.prepare = q => { if (/json_each/.test(q)) throw new Error("D1_ERROR: panne"); return vraie(q); };
    await passer(30000);
    T("la base ne repond pas : personne n'est apparie (dans le doute, on n'expose personne)", parties(TOUS).length === 0);
    env.DB.prepare = vraie;
    await passer(4000);
    T("la base revient : les parties reprennent", parties(TOUS).length === 1, dit(parties(TOUS)));
  }
  cd = partieDe("Cleo", TOUS);
  await nulle(cd);
  await passer(2500);
  faux.panne = true;
  await geste("Cleo", "pause");
  T("limite du jour atteinte : le fil recoit « limite », l'arene ne casse pas", J.Cleo.a.dernier().t === "erreur" && J.Cleo.a.dernier().e === "limite");
  faux.panne = false;
  horloge += 2500;
  await geste("Cleo", "pause");
  T("le lendemain de la panne : l'arene a relu son etat, rien n'est perdu", fiche("Cleo").pause === 1 && conforme(ACTIFS), ecart(ACTIFS));
  await passer(2500);
  await geste("Cleo", "reprise");

  /* ------------------------------------------------------------------ */
  console.log("\n--- La 30e minute ---");
  /* Tout le monde attend en pause ; juste avant la fin, Cleo et Dan commencent une derniere partie. */
  await passer(2500);
  await geste("Cleo", "pause"); await geste("Dan", "pause");
  await jusqua(SAM.fin - 30e3, 2000);
  T("pendant vingt minutes de pause generale : aucune partie, aucun point", parties(TOUS).length === 0 && conforme(ACTIFS), ecart(ACTIFS));
  await geste("Cleo", "reprise"); await geste("Dan", "reprise");
  cd = await attendrePartie("Cleo", TOUS);
  T("a quelques secondes de la fin, une partie commence encore", cd && horloge < SAM.fin, dit(parties(TOUS)) + " " + (SAM.fin - horloge));
  await coups(cd, "e2e4 e7e5");
  /* Tard essaie d'entrer apres la fin ; Anna et Gus, libres, attendent. */
  await passer(2500);
  await geste("Anna", "reprise"); await geste("Gus", "reprise");
  await jusqua(SAM.fin + 10e3, 1000);
  T("17 h 30 : plus aucune partie ne commence (Anna et Gus sont libres et presents)", garde("ar").phase === "prolongation" && parties(TOUS).length === 1 && !fiche("Anna").g && !fiche("Gus").g, dit(parties(TOUS)));
  T("s'inscrire apres la 30e minute : 403 « fini »", (await entrer("Tard", SAM.id)).e === "fini" && !fiche("Tard"));
  v = vue("Anna");
  T("classement provisoire : pas encore arrete, une partie en cours", v.phase === "prolongation" && v.arrete === 0 && v.garde === 0 && v.jeu === 1 && v.moi.cpt === null, dit([v.phase, v.arrete, v.jeu]));
  T("toujours rien dans la base des tournois", un("SELECT COUNT(*) AS n FROM tournois").n === 0 && un("SELECT COUNT(*) AS n FROM stats").n === 0);
  /* La derniere partie va a son terme, une minute apres la fin, et compte. */
  await passer(50e3, 2000);
  await faux.envoyer(cd.id, cd.b === "Cleo" ? cd.B : cd.N, { t: "abandon" });
  noter(cd, cd.b === "Dan" ? "1-0" : "0-1");
  T("la partie commencee avant la fin va a son terme et compte", conforme(["Cleo", "Dan"]), ecart(["Cleo", "Dan"]));
  await passer(3000);

  console.log("\n--- Le classement final ---");
  T("le classement est arrete", garde("ar").phase === "fini" && garde("ar").ecrit === 1);
  /* Le classement attendu, calcule ici a la main : points, puis moins de parties, puis Elo d'entree. */
  const classes = ["Anna", "Bob", "Cleo", "Dan", "Gus"].filter(p => att(p).parties > 0);
  const tri = classes.slice().sort((x, y) => att(y).pts - att(x).pts || att(x).parties - att(y).parties || J[y].elo - J[x].elo);
  const rangDe = {}; tri.forEach((p, i) => { const q = tri[i - 1]; rangDe[p] = i && att(q).pts === att(p).pts && att(q).parties === att(p).parties && J[q].elo === J[p].elo ? rangDe[q] : i + 1; });
  v = vue("Anna");
  T("tous recoivent le meme classement final, juste", v.arrete === 1 && v.garde === 1 && v.n === classes.length && dit(v.top.map(x => [x[0], x[1], x[2], x[3]])) === dit(tri.map(p => [rangDe[p], p, att(p).pts, att(p).parties])), dit(v.top) + " attendu " + dit(tri.map(p => [rangDe[p], p, att(p).pts, att(p).parties])));
  T("chacun y lit son rang et ses resultats", classes.filter(p => J[p].a).every(p => { const m = vue(p).moi; return m.rang === rangDe[p] && m.pts === att(p).pts && m.v === att(p).v && m.n === att(p).n && m.d === att(p).d; }));
  const tj = lignes("SELECT j.rang, c.pseudo AS p, j.points, j.v, j.n, j.d FROM tournois_joueurs j JOIN comptes c ON c.id = j.compte_id WHERE j.tournoi_id = ? ORDER BY j.rang, c.pseudo", SAM.id);
  T("dans la base : les memes rangs, points, gagnees, nulles, perdues", dit(tj.map(x => [x.rang, x.p, x.points, x.v, x.n, x.d]).sort()) === dit(tri.map(p => [rangDe[p], p, att(p).pts, att(p).v, att(p).n, att(p).d]).sort()), dit(tj));
  T("...une ligne pour le tournoi : fini, public, 5+3, " + classes.length + " joueurs classes", dit(un("SELECT debut, cad, groupe_id, etat, joueurs FROM tournois WHERE id = ?", SAM.id)) === dit({ debut: SAM.debut, cad: 1, groupe_id: 0, etat: 2, joueurs: classes.length }));
  T("Zoe (fiche devenue privee) et Lune (entree dans une Classe) ne sont ni classees ni gardees", !tj.some(x => x.p === "Zoe" || x.p === "Lune") && !v.top.some(x => x[1] === "Zoe" || x[1] === "Lune") && !un("SELECT 1 AS x FROM stats WHERE compte_id IN (?, ?)", J.Zoe.id, J.Lune.id));
  T("Fred et Prof, inscrits sans jouer : ni rang, ni ligne, ni badge", !tj.some(x => x.p === "Fred" || x.p === "Prof") && vue("Fred").moi.rang === null && !un("SELECT 1 AS x FROM stats WHERE compte_id IN (?, ?)", J.Fred.id, J.Prof.id));
  T("Eve et Tigre n'ont laisse aucune trace", !un("SELECT 1 AS x FROM tournois_joueurs WHERE compte_id IN (?, ?)", J.Eve.id, J.Tigre.id));
  const stat = (p, cle) => { const x = un("SELECT valeur FROM stats WHERE compte_id = ? AND cle = ?", J[p].id, cle); return x ? x.valeur : 0; };
  T("compteurs des badges : un tournoi pour chacun ; a 5 classes, un Vainqueur, pas de Podium", classes.every(p => stat(p, "tournoi.n") === 1) && stat(tri[0], "tournoi.v") === 1 && stat(tri[1], "tournoi.v") === (rangDe[tri[1]] === 1 ? 1 : 0) && classes.every(p => stat(p, "tournoi.podium") === 0), dit(lignes("SELECT * FROM stats")));
  T("l'ecran de fin recoit ses compteurs : [tournois, podiums, victoires]", dit(vue(tri[0]).moi.cpt) === "[1,0,1]" && dit(vue(tri[tri.length - 1]).moi.cpt) === "[1,0,0]" && vue("Fred").moi.cpt === null, dit(vue(tri[0]).moi));
  T("l'Elo de chacun a bouge exactement une fois par partie d'au moins deux coups", ACTIFS.every(p => eloN(p) === att(p).elo), dit(ACTIFS.map(p => [p, eloN(p), att(p).elo])));
  T("...et les compteurs de parties en direct aussi", ACTIFS.every(p => { const b = base(p); return b.v + b.nu + b.d === att(p).elo; }));
  /* Apres la fin. */
  const figes = dit(tj), statsFigees = dit(lignes("SELECT * FROM stats ORDER BY compte_id, cle"));
  await passer(2 * MIN, 5000);
  await faux.espace.get(AR).fetch("https://partie/arene-resultat", { method: "POST", body: JSON.stringify(redite) });
  faux.dormir();
  await passer(5 * MIN, 10000);
  T("reveils, sommeil, resultat tardif : la base ne change plus", dit(lignes("SELECT j.rang, c.pseudo AS p, j.points, j.v, j.n, j.d FROM tournois_joueurs j JOIN comptes c ON c.id = j.compte_id WHERE j.tournoi_id = ? ORDER BY j.rang, c.pseudo", SAM.id)) === figes && dit(lignes("SELECT * FROM stats ORDER BY compte_id, cle")) === statsFigees && un("SELECT COUNT(*) AS n FROM tournois").n === 1);
  await fermer("Anna");
  r = await entrer("Anna", SAM.id);
  T("une joueuse rouvre la page apres la fin : elle retrouve le classement arrete", r.s === 101 && vue("Anna").arrete === 1 && vue("Anna").moi.rang === rangDe.Anna && dit(vue("Anna").moi.cpt) !== "null");
  await passer(2500);
  await geste("Anna", "pause");
  T("apres la fin, plus de pause ni de reprise", fiche("Anna").pause === 0 && vue("Anna").moi.pause === 0);
  r = await appel("tournoi", "Anna");
  T("la carte, samedi soir : le prochain est celui du dimanche ; l'arene du samedi est encore la, arretee", r.j.prochain.id === DIM.id && r.j.arene && r.j.arene.id === SAM.id && r.j.arene.arrete === 1 && r.j.arene.inscrit === 1, dit(r.j));
  /* L'historique (serveur des tournois). */
  r = await autre(tournoi, "tournoi", "GET", "liste", undefined, tri[0]);
  T("l'historique : le tournoi du jour, mon rang, mes compteurs", r.s === 200 && r.j.recents[0].id === SAM.id && r.j.miens[0].rang === 1 && r.j.compteurs.n === 1 && r.j.compteurs.v === 1, dit(r.j));
  r = await autre(tournoi, "tournoi", "GET", "classement?id=" + SAM.id, undefined, "Tard");
  T("...et son classement, pour n'importe quel membre", r.s === 200 && dit(r.j.liste.map(x => x.p)) === dit(tri.slice().sort((x, y) => rangDe[x] - rangDe[y] || (x < y ? -1 : 1))) && r.j.moi === null, dit(r.j));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Les parties ordinaires ne changent pas ---");
  r = await appel("creer", "Anna", { methode: "POST", corps: { cad: 1, ar: SAM.id } });
  const ord = { id: r.j.id, b: "Anna", n: "Tard" };
  const wa = await ouvrirPartie(ord.id, "Anna"), wt = await ouvrirPartie(ord.id, "Tard");
  T("un joueur ne peut pas creer lui-meme une partie « de tournoi »", r.s === 200 && wa.dernier().ar === null && wt.dernier().phase === "debut");
  await passer(45e3, 5000);
  T("partie ordinaire : a 45 secondes sans premier coup, elle attend encore (une minute)", wa.dernier().phase === "debut");
  await passer(20e3, 5000);
  T("...puis elle est annulee, personne ne perd", wa.dernier().phase === "fin" && wa.dernier().fin.m === "annulee" && wa.dernier().fin.r === "");

  /* ------------------------------------------------------------------ */
  console.log("\n--- Le dimanche : 40 joueurs, les ecritures ---");
  await jusqua(DIM.inscription + 1000, 60e3);
  T("dimanche avant 17 h : l'arene du samedi est encore la (elle sert l'ecran de fin pendant un jour)", faux.objets.get(AR).donnees.size > 0);
  AR = "arene-" + DIM.id;
  const N = 40, foule = [];
  for (let i = 0; i < N; i++) { const p = "J" + String(i).padStart(2, "0"); membre(p, 600 + 10 * i); foule.push(p); }
  const ecrAvant = faux.ecritures;
  for (const p of foule) await entrer(p, DIM.id);
  T("40 inscriptions : une ligne par joueur, plus le tournoi et ses reveils", faux.ecrituresDe(AR) >= N + 2 && faux.ecrituresDe(AR) <= N + 4 && faux.objets.get(AR).donnees.size === N + 1, faux.ecrituresDe(AR));
  await jusqua(DIM.debut, 5000);
  await passer(200, 100);
  T("17 h : 15 parties au premier reveil, pas plus (un appel n'en ouvre pas des centaines)", parties(foule).length === A.PAIRES_PAR_PASSAGE, parties(foule).length);
  await passer(1000, 100);
  T("...les 20 parties sont la une seconde plus tard", parties(foule).length === 20, parties(foule).length);
  T("les plus proches en Elo jouent ensemble", parties(foule).every(x => Math.abs(J[x.b].elo - J[x.n].elo) === 10), dit(parties(foule).slice(0, 3)));
  T("chacun n'a qu'une partie a la fois", foule.every(p => fiche(p).g) && new Set(foule.map(p => fiche(p).g)).size === 20);
  /* Trois tours complets : chaque partie finit par un abandon apres deux coups. */
  let coupsJoues = 0, partiesJouees = 0, blancs = 0;
  for (let tour = 0; tour < 3; tour++) {
    const l = parties(foule);
    for (const x of l) { await abandonne(x, tour % 2 ? x.b : x.n); partiesJouees++; coupsJoues += 2; }
    await passer(8000, 500);
    if (tour < 2) T("tour " + (tour + 2) + " : tout le monde rejoue, jamais contre le meme", parties(foule).length === 20 && parties(foule).every(x => !l.some(y => [y.b, y.n].sort().join() === [x.b, x.n].sort().join())), parties(foule).length);
  }
  for (const p of foule) blancs += fiche(p).bl;
  T("les couleurs s'equilibrent : apres 4 appariements, personne n'a eu 4 fois la meme", foule.every(p => fiche(p).bl >= 1 && fiche(p).bl <= 3) && blancs === 80, dit(foule.map(p => fiche(p).bl)));
  T("les points de chacun sont justes", conforme(foule), ecart(foule.slice(0, 6)));
  const ecrArene = faux.ecrituresDe(AR), parJoueur = ecrArene / N;
  console.log("     mesure : arene " + ecrArene + " lignes ecrites pour " + N + " joueurs, 3 tours et un 4e appariement (" + parJoueur.toFixed(1) + " par joueur) ; " + faux.reveils + " reveils en tout");
  T("budget de l'arene : moins de 20 lignes ecrites par joueur pour trois parties (annonce : une douzaine, plus les reveils)", parJoueur < 20, parJoueur);
  const ecrParties = faux.ecritures - ecrAvant - ecrArene, parPartie = ecrParties / (partiesJouees + 20);
  console.log("     mesure : parties " + ecrParties + " lignes pour " + (partiesJouees + 20) + " parties creees et " + coupsJoues + " coups (hors coups : " + ((ecrParties - coupsJoues) / (partiesJouees + 20)).toFixed(1) + " lignes par partie)");
  T("budget d'une partie de tournoi : moins de 8 lignes en plus de ses coups (creation, reveils, fin, Elo, accuse de l'arene)", (ecrParties - coupsJoues) / (partiesJouees + 20) < 8, (ecrParties - coupsJoues) / (partiesJouees + 20));
  v = vue("J39");
  T("le classement envoye a tous ne porte que les 20 premiers ; chacun connait quand meme son rang", v.top.length === 20 && v.n === N && foule.every(p => vue(p).moi.rang >= 1), dit([v.top.length, v.n]));
  /* Le 4e tour finit, puis tout le monde ferme la page : plus aucune partie jusqu'a la fin. */
  for (const x of parties(foule)) { await abandonne(x, x.n); partiesJouees++; }
  for (const p of foule) await fermer(p);
  await jusqua(DIM.fin - 60e3, 10e3);
  T("tout le monde a ferme la page : plus personne n'est apparie", parties(foule).length === 0 && conforme(foule), ecart(foule.slice(0, 4)));
  await jusqua(DIM.fin + 5000, 5000);
  T("17 h 30, aucune partie en cours : le classement est arrete tout de suite", garde("ar").phase === "fini" && garde("ar").ecrit === 1 && conforme(foule), ecart(foule.slice(0, 4)));
  T("40 joueurs classes : Vainqueur et Podium tombent", un("SELECT joueurs FROM tournois WHERE id = ?", DIM.id).joueurs === N && un("SELECT COUNT(*) AS n FROM stats WHERE cle = 'tournoi.v'").n >= 2 && un("SELECT COUNT(*) AS n FROM stats WHERE cle = 'tournoi.podium'").n >= 3 && un("SELECT COUNT(*) AS n FROM tournois_joueurs WHERE tournoi_id = ?", DIM.id).n === N);
  const cl = lignes("SELECT j.rang, j.points, j.v + j.n + j.d AS parties, c.elo_blitz FROM tournois_joueurs j JOIN comptes c ON c.id = j.compte_id WHERE j.tournoi_id = ? ORDER BY j.rang", DIM.id);
  T("le classement garde est dans l'ordre : points, puis moins de parties", cl.every((x, i) => !i || cl[i - 1].points > x.points || (cl[i - 1].points === x.points && cl[i - 1].parties <= x.parties)), dit(cl.slice(0, 6)));
  T("la somme des points = 2 par partie comptee", cl.reduce((s, x) => s + x.points, 0) === 2 * partiesJouees && partiesJouees === 80, partiesJouees);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Le plafond de 300, la partie qui traine, la base sans tables ---");
  /* Samedi suivant : 300 inscrits (poses sans passer par la base), le 301e est refuse. */
  const SAM2 = R.tournoiParId("2026-12-12-17");
  await jusqua(SAM2.inscription + 1000, 600e3);
  T("un jour apres leur fin, les arenes du week-end se sont effacees toutes seules", ["arene-" + SAM.id, "arene-" + DIM.id].every(a => faux.objets.get(a).donnees.size === 0 && faux.objets.get(a).alarme === null) && J.Bob.a.pair.ferme === true);
  T("...l'historique, lui, reste dans la base", un("SELECT COUNT(*) AS n FROM tournois_joueurs WHERE tournoi_id = ?", SAM.id).n === classes.length && un("SELECT COUNT(*) AS n FROM tournois").n === 2);
  AR = "arene-" + SAM2.id;
  const direct = (i, p) => faux.espace.get(AR).fetch(new Request("https://partie/arene-ws", { headers: { Upgrade: "websocket", "X-Joueur": String(i), "X-Pseudo": p, "X-Elo": "800", "X-Tournoi": SAM2.id } }));
  let dernier = null;
  for (let i = 0; i < 300; i++) dernier = await direct(5000 + i, "F" + i);
  T("300 inscrits", dernier.status === 101 && faux.objets.get(AR).donnees.size === 301);
  const trop = await direct(9999, "Trop");
  T("le 301e : 403 « complet »", trop.status === 403 && (await trop.json()).erreur === "complet" && faux.objets.get(AR).donnees.size === 301);
  T("un inscrit, lui, peut toujours rouvrir sa page", (await direct(5000, "F0")).status === 101);
  const m300 = dernierArene(dernier.webSocket);
  T("a 300, le message de chacun reste court", JSON.stringify(m300).length < 2500 && m300.nb === 300, JSON.stringify(m300).length);
  /* Ces 300 n'ont pas de compte : a 17 h, la base dit qu'ils doivent tous sortir. Personne n'est apparie. */
  await jusqua(SAM2.debut + 5000, 5000);
  T("des inscrits sans compte ne sont jamais apparies", faux.objets.get(AR).donnees.get("j:5000").includes('"sorti":1') && ![...faux.objets.get(AR).donnees.values()].some(x => /"g":"[a-z2-9]{12}"/.test(x)));
  /* Dimanche suivant : deux joueurs, une partie qui ne finit pas ; et la base sans les tables des tournois. */
  const DIM2 = R.tournoiParId("2026-12-13-17");
  await jusqua(DIM2.debut - 60e3, 600e3);
  AR = "arene-" + DIM2.id;
  env.DB.brut.exec("DROP TABLE tournois_joueurs; DROP TABLE tournois;");
  membre("Lent", 900); membre("Lente", 890);
  await entrer("Lent", DIM2.id); await entrer("Lente", DIM2.id);
  await jusqua(DIM2.debut + 2000, 1000);
  let lg = partieDe("Lent", ["Lent", "Lente"]);
  await gagne(lg, "Lent");
  await passer(2500);
  await geste("Lent", "pause"); await geste("Lente", "pause");
  await jusqua(DIM2.fin - 30e3, 5000);
  await geste("Lent", "reprise"); await geste("Lente", "reprise");
  lg = await attendrePartie("Lent", ["Lent", "Lente"]);
  T("deux joueurs seuls : ils rejouent ensemble juste avant la fin", !!lg && horloge < DIM2.fin);
  /* Ils jouent un coup toutes les 20 secondes : avec l'increment, la partie ne finit pas. */
  await fils(lg);
  const cycle = ["g1f3", "g8f6", "f3g1", "f6g8"];
  let k = 0;
  /* Pour eviter la nulle par repetition, on s'arrete de jouer apres six coups et on laisse la pendule : */
  for (; k < 6; k++) await faux.envoyer(lg.id, k % 2 ? lg.N : lg.B, { t: "coup", c: cycle[k % 4] });
  /* 5 minutes de pendule ne suffisent pas a depasser 30 minutes : on prolonge en rejouant le reveil de l'arene sans celui de la partie. */
  const partieObj = faux.objets.get(lg.id);
  const geler = partieObj.alarme; partieObj.alarme = null;
  await jusqua(DIM2.fin + 29 * MIN, 30e3);
  T("29 minutes apres la fin, la partie traine : le classement attend toujours", garde("ar").phase === "prolongation" && fiche("Lent").g === lg.id);
  await passer(90e3, 10e3);
  T("30 minutes apres la fin : le classement est arrete sans elle", garde("ar").phase === "fini" && !fiche("Lent").g && fiche("Lent").pts === 2 && fiche("Lente").pts === 0 && fiche("Lent").parties === 1);
  partieObj.alarme = geler;
  await passer(3 * MIN, 10e3);
  T("base sans les tables des tournois : le tournoi s'est joue, le classement s'affiche, rien n'est garde (ni badge)", garde("ar").ecrit === 0 && garde("ar").essais >= 6 && vue("Lent").arrete === 1 && vue("Lent").garde === 0 && vue("Lent").moi.rang === 1 && vue("Lent").moi.cpt === null && !un("SELECT 1 AS x FROM stats WHERE compte_id = ?", J.Lent.id), dit(garde("ar")));
  T("...la partie qui trainait a fini par compter pour l'Elo, pas pour le tournoi", fiche("Lent").parties === 1 && eloN("Lent") === 2 && fiche("Lent").pts === 2, dit([fiche("Lent"), eloN("Lent")]));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Deux joueurs partis en laissant la page ouverte ---");
  const SAM3 = R.tournoiParId("2026-12-19-17");
  await jusqua(SAM3.debut - 60e3, 600e3);
  AR = "arene-" + SAM3.id;
  membre("Afk1", 900); membre("Afk2", 890);
  await entrer("Afk1", SAM3.id); await entrer("Afk2", SAM3.id);
  await jusqua(SAM3.debut + 6 * MIN, 1000);
  const afk = [fiche("Afk1"), fiche("Afk2")];
  T("personne ne joue : apres quelques parties perdues sans jouer, la pause d'office arrete tout", afk.some(x => x.pause === 1 && x.office === 1) && afk[0].parties <= 4 && afk[0].parties >= 2 && parties(["Afk1", "Afk2"]).length === 0, dit(afk.map(x => [x.pts, x.parties, x.abs, x.pause])));
  const figeAfk = dit(afk.map(x => [x.pts, x.parties]));
  await passer(5 * MIN, 2000);
  T("...et plus rien ne bouge ensuite : ils ne se donnent pas des points jusqu'a la fin", dit([fiche("Afk1"), fiche("Afk2")].map(x => [x.pts, x.parties])) === figeAfk);
  T("aucun Elo n'a bouge (aucune partie n'a eu deux coups)", eloN("Afk1") === 0 && eloN("Afk2") === 0);

  console.log("\n--- Un avis de fin de partie perdu ---");
  const DIM3 = R.tournoiParId("2026-12-20-17");
  await jusqua(DIM3.debut - 60e3, 600e3);
  AR = "arene-" + DIM3.id;
  membre("Rel1", 900); membre("Rel2", 890);
  await entrer("Rel1", DIM3.id); await entrer("Rel2", DIM3.id);
  await jusqua(DIM3.debut + 1500, 500);
  const RR = ["Rel1", "Rel2"];
  let rg = partieDe("Rel1", RR);
  /* Les avis des parties vers l'arene se perdent (coupure entre deux objets). */
  let perdus = 2, tentatives = 0;
  const vraiGet = faux.espace.get;
  faux.espace.get = nom => {
    const o = vraiGet(nom);
    return { fetch(req, init) {
      if (/arene-resultat/.test(typeof req === "string" ? req : req.url)) { tentatives++; if (perdus > 0) { perdus--; return Promise.reject(new Error("coupure")); } }
      return o.fetch(req, init);
    } };
  };
  await gagne(rg, "Rel1");
  T("la partie est finie, l'Elo compte, mais l'arene n'a rien recu", rg.B.dernier().phase === "fin" && eloN("Rel1") === 1 && fiche("Rel1").pts === 0 && fiche("Rel1").g === rg.id && tentatives === 1);
  await passer(12e3, 1000);
  T("dix secondes apres, la partie rappelle : encore perdu", tentatives === 2 && fiche("Rel1").pts === 0);
  await passer(12e3, 1000);
  T("au troisieme essai l'arene recoit le resultat : 2 points, une seule fois", tentatives === 3 && fiche("Rel1").pts === 2 && fiche("Rel1").parties === 1 && fiche("Rel2").d === 1 && !fiche("Rel1").g);
  await passer(40e3, 1000);
  T("la partie ne rappelle plus ; l'Elo n'a compte qu'une fois", tentatives === 3 && eloN("Rel1") === 1 && eloN("Rel2") === 1);
  /* Tous les avis se perdent : apres la fin, l'arene va chercher elle-meme le resultat. */
  await passer(2500);
  await geste("Rel1", "pause"); await geste("Rel2", "pause");
  rg = partieDe("Rel1", RR);
  if (rg) { await gagne(rg, "Rel1"); }
  await jusqua(DIM3.fin - 30e3, 5000);
  const ptsAvant = fiche("Rel1").pts, partiesAvant = fiche("Rel1").parties;
  await geste("Rel1", "reprise"); await geste("Rel2", "reprise");
  rg = await attendrePartie("Rel1", RR);
  await coups(rg, "e2e4 e7e5");
  await jusqua(DIM3.fin + 2000, 1000);
  perdus = 1e9;
  await faux.envoyer(rg.id, rg.b === "Rel2" ? rg.B : rg.N, { t: "abandon" });
  T("apres la 30e minute, la derniere partie finit et son avis se perd", rg.B.dernier().phase === "fin" && fiche("Rel1").g === rg.id && garde("ar").phase === "prolongation");
  await passer(40e3, 1000);
  T("l'arene va chercher elle-meme le resultat : il compte, et le classement est arrete sans attendre 30 minutes", garde("ar").phase === "fini" && fiche("Rel1").pts === ptsAvant + 2 && fiche("Rel1").parties === partiesAvant + 1 && !fiche("Rel1").g, dit([garde("ar").phase, fiche("Rel1").pts, ptsAvant]));
  perdus = 0;
  await passer(2 * MIN, 2000);
  T("les rappels tardifs de la partie ne changent plus rien", fiche("Rel1").pts === ptsAvant + 2 && fiche("Rel1").parties === partiesAvant + 1);
  faux.espace.get = vraiGet;

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
