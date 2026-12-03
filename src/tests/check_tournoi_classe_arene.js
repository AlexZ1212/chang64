/* Verification automatique de chang64.
   Lancement : node tests/check_tournoi_classe_arene.js

   Tournoi de classe : le serveur des parties (2026-12, phase 4, chantier 33 ;
   QCM d'Alexandre du 01/12, « A partout »). Le Worker (worker-parties/index.js
   et arene.js) execute tel quel sur un faux Cloudflare, avec le serveur des
   classes, sur la meme base SQLite en memoire. Une classe joue un tournoi
   entier un mercredi.

   Ce que ce test garde :
   - seul l'enseignant de la classe lance, annule et termine ; un seul
     tournoi annonce ou en cours par classe, 3 en 24 heures, 7 jours a
     l'avance au plus ; cadences 3+2, 5+3, 10+5 ; durees 20, 30, 45, 60 ;
   - seuls les membres de la classe et son enseignant entrent : pour tout
     autre membre le tournoi n'existe pas (c'est le serveur qui refuse) ; une
     fiche privee n'empeche PAS d'entrer (c'est le tournoi des eleves
     proteges) ; base en panne : personne n'entre ;
   - l'enseignant regarde sans jouer : ni inscrit, ni apparie, ni classe ; il
     recoit tout le classement et, avant le debut, la liste des entres ; il
     peut entrer pour jouer ; un eleve ne peut pas « regarder » ;
   - un eleve retire de la classe en cours de route finit sa partie, n'est
     plus apparie et sort du classement ;
   - annuler avant le debut efface l'annonce et fait sortir ceux qui
     attendaient ; terminer avant l'heure arrete les appariements, garde le
     classement et raccourcit l'annonce ;
   - a la fin, la ligne annoncee passe a « fini » avec le numero de la
     classe, les resultats et les compteurs des badges sont ecrits une fois ;
   - personne n'a joue : l'annonce s'efface, rien n'est garde ;
   - le plafond du site (300 places par jour, 150 le samedi et le dimanche)
     est dans l'insertion ;
   - l'interrupteur TOURNOIS eteint : pas de tournoi de classe non plus. */
const path = require("path"), { pathToFileURL } = require("url"), crypto = require("crypto");
process.removeAllListeners("warning"); process.on("warning", () => {});

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const dit = x => JSON.stringify(x);

const { fausseD1 } = require("../serveur_local.js");
const { fauxCloudflare } = require("../worker-parties/faux_cloudflare.js");
/* Horloge du test : mercredi 2 decembre 2026, 14 h a Paris. Elle n'avance que
   par passer(). */
let horloge = Date.UTC(2026, 11, 2, 13, 0, 0);
Date.now = () => horloge;
const MIN = 60e3, HEURE = 3600e3, JOUR = 864e5;

(async () => {
  const dossier = path.join(__dirname, "..", "functions", "api");
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "index.js")).href);
  const groupe = await import(pathToFileURL(path.join(dossier, "groupe", "[[route]].js")).href);
  const R = await import(pathToFileURL(path.join(dossier, "tournoi", "regles.js")).href);
  const env = { DB: fausseD1() };
  const faux = fauxCloudflare(mod.Partie, env);
  env.PARTIES = faux.espace;
  const lignes = (q, ...a) => env.DB.brut.prepare(q).all(...a);
  const un = (q, ...a) => lignes(q, ...a)[0];
  const sql = (q, ...a) => env.DB.brut.prepare(q).run(...a);
  async function passer(ms, pas) {
    pas = pas || 500;
    for (let t = 0; t < ms; t += pas) { horloge += Math.min(pas, ms - t); await faux.sonner(horloge); }
  }
  const jusqua = async (quand, pas) => { if (quand > horloge) await passer(quand - horloge, pas); };

  const J = {};
  let numero = 0;
  function membre(pseudo, elo) {
    const jeton = crypto.randomBytes(32).toString("base64url"), id = ++numero;
    sql("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu, elo_blitz, elo_blitz_n) VALUES (?, ?, ?, 'x', 'x', ?, ?, ?, ?)", id, pseudo.toLowerCase(), pseudo, horloge, horloge, elo || 0, elo ? 30 : 0);
    sql("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)", crypto.createHash("sha256").update(jeton).digest("base64url"), id, horloge, horloge);
    J[pseudo] = { id, k: "__Secure-c64=" + jeton, a: null };
    return id;
  }
  const appel = async (route, qui, corps, o) => {
    o = o || {};
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/" + route, {
      method: corps ? "POST" : "GET",
      headers: Object.assign({ Origin: o.origine || "https://chang64.com" }, qui ? { Cookie: J[qui].k } : {}, corps ? { "Content-Type": "application/json" } : {}),
      body: corps ? JSON.stringify(corps) : undefined
    }), env);
    let j = null; try { j = await r.json(); } catch (e) {}
    return { s: r.status, j: j || {} };
  };
  const classe = async (methode, route, corps, qui) => {
    const req = new Request("https://chang64.com/api/groupe/" + route, { method: methode, headers: Object.assign({ Origin: "https://chang64.com", Cookie: J[qui].k }, corps ? { "Content-Type": "application/json" } : {}), body: corps ? JSON.stringify(corps) : undefined });
    const rep = await groupe.onRequest({ request: req, env, params: { route: route.split("?")[0].split("/") } });
    let j = null; try { j = await rep.json(); } catch (e) {}
    return { s: rep.status, j: j || {} };
  };
  async function entrer(p, id, o) {
    o = o || {};
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/tournoi-ws?id=" + id + (o.voir ? "&voir=1" : ""), {
      headers: Object.assign({ Upgrade: "websocket", Origin: "https://chang64.com", Cookie: J[p].k }, o.entetes || {})
    }), env);
    let e = null;
    if (r.status === 101) { if (o.voir) J[p].v = r.webSocket; else J[p].a = r.webSocket; } else { try { e = (await r.json()).erreur; } catch (x) {} }
    return { s: r.status, e };
  }
  const dernier = ws => { for (let i = ws.recus.length - 1; i >= 0; i--) { const m = JSON.parse(ws.recus[i]); if (m.t === "arene") return m; } return null; };
  const vue = p => dernier(J[p].a);
  let AR = "";
  const garde = cle => { const o = faux.objets.get(AR), x = o && o.donnees.get(cle); return x ? JSON.parse(x) : null; };
  const fiche = p => garde("j:" + J[p].id);
  const parties = noms => {
    const m = {};
    for (const p of noms) { const f = fiche(p); if (f && f.g) (m[f.g] = m[f.g] || { id: f.g })[f.gc] = p; }
    return Object.values(m);
  };
  const partieDe = (p, noms) => parties(noms).find(g => g.b === p || g.n === p) || null;
  async function attendreParties(noms, combien) {
    for (let i = 0; i < 60 && parties(noms).length < combien; i++) await passer(500);
    return parties(noms);
  }
  async function ouvrirPartie(id, p) {
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/ws?id=" + id, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: J[p].k } }), env);
    return r.webSocket || null;
  }
  async function coups(g, liste) {
    if (!g.B) { g.B = await ouvrirPartie(g.id, g.b); g.N = await ouvrirPartie(g.id, g.n); g.nc = 0; }
    for (const c of liste.split(" ")) await faux.envoyer(g.id, g.nc++ % 2 ? g.N : g.B, { t: "coup", c });
  }
  /* Les Blancs gagnent (mat du berger), ou les Noirs (mat du sot). */
  const gagne = (g, p) => coups(g, p === g.b ? "e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7" : "f2f3 e7e5 g2g4 d8h4");

  /* ------------------------------------------------------------------ */
  console.log("\n--- La classe ---");
  const ELEVES = ["Anna", "Bob", "Cleo", "Dan", "Eve", "Fred"];
  membre("Prof", 1200); membre("Anna", 1000); membre("Bob", 950); membre("Cleo", 900); membre("Dan", 850); membre("Eve", 820); membre("Fred", 800);
  membre("Hors", 990); membre("Autre", 900);
  let r = await classe("POST", "creer", { sorte: 1 }, "Prof");
  const G = r.j.id, CODE = r.j.code;
  for (const p of ELEVES) await classe("POST", "rejoindre", { code: CODE }, p);
  T("une Classe de 6 eleves, tous en fiche privee", un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", G).n === 6 && un("SELECT COUNT(*) AS n FROM comptes WHERE prive = 1").n === 6);
  r = await classe("POST", "creer", { sorte: 2 }, "Autre");
  const G2 = r.j.id;

  console.log("\n--- L'interrupteur ---");
  r = await appel("tournoi-classe", "Prof");
  T("interrupteur eteint : rien d'ouvert", r.s === 200 && r.j.actif === 0, dit(r));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 30 });
  T("interrupteur eteint : on ne lance pas", r.s === 404 && r.j.erreur === "ferme" && !un("SELECT 1 AS x FROM tournois"), dit(r));
  env.TOURNOIS = "Prof,Anna";
  r = await appel("tournoi-classe", "Bob");
  T("interrupteur reserve a deux pseudos : ferme pour les autres", r.s === 200 && r.j.actif === 0, dit(r));
  env.TOURNOIS = "1";
  r = await appel("tournoi-classe", "Prof");
  T("ouvert : cadences 3+2, 5+3, 10+5 et durees 20, 30, 45, 60", r.j.actif === 1 && dit(r.j.cadences) === "[9,1,10]" && dit(r.j.durees) === "[20,30,45,60]", dit(r.j));
  r = await appel("tournoi-classe", null);
  T("sans session : 401", r.s === 401, dit(r));

  console.log("\n--- Lancer ---");
  r = await appel("tournoi-classe", "Anna", { g: G, quand: 0, cad: 1, duree: 30 });
  T("un eleve ne lance pas", r.s === 404 && r.j.erreur === "groupe", dit(r));
  r = await appel("tournoi-classe", "Autre", { g: G, quand: 0, cad: 1, duree: 30 });
  T("l'enseignant d'une autre classe non plus", r.s === 404 && r.j.erreur === "groupe", dit(r));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 0, duree: 30 });
  T("cadence hors de la liste (10+0) : refusee", r.s === 400, dit(r));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 25 });
  T("duree hors de la liste : refusee", r.s === 400, dit(r));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: horloge + 8 * JOUR, cad: 1, duree: 30 });
  T("plus de 7 jours a l'avance : refuse", r.s === 400, dit(r));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: horloge - HEURE, cad: 1, duree: 30 });
  T("dans le passe : refuse", r.s === 400, dit(r));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 30 }, { origine: "https://ailleurs.example" });
  T("depuis un autre site : refuse", r.s === 403 && !un("SELECT 1 AS x FROM tournois"), dit(r));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: horloge + 2 * HEURE, cad: 1, duree: 30 });
  let ID = r.j.id;
  let l = un("SELECT * FROM tournois WHERE id = ?", ID);
  T("a une heure choisie : annonce ecrite (etat 0, la classe, la duree)", r.s === 201 && R.CLASSE_ID.test(ID) && l && l.etat === 0 && l.groupe_id === G && l.duree === 30 && l.cad === 1 && l.debut === horloge + 2 * HEURE && r.j.fin === l.debut + 30 * MIN, dit([r, l]));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 30 });
  T("un seul tournoi annonce par classe", r.s === 409 && r.j.erreur === "deja", dit(r));

  console.log("\n--- Ou en est le tournoi, et qui entre ---");
  r = await appel("tournoi-classe?id=" + ID, "Anna");
  T("un eleve voit l'annonce de sa classe", r.s === 200 && r.j.role === "membre" && r.j.tournoi.id === ID && r.j.arene === null, dit(r));
  r = await appel("tournoi-classe?id=" + ID, "Prof");
  T("l'enseignant aussi", r.j.role === "prof", dit(r));
  r = await appel("tournoi-classe?id=" + ID, "Hors");
  T("pour un autre membre, ce tournoi n'existe pas", r.s === 404, dit(r));
  r = await entrer("Anna", ID);
  T("trop tot : l'entree ouvre 10 minutes avant", r.s === 403 && r.e === "tot", dit(r));

  console.log("\n--- Annuler avant le debut ---");
  await passer(2 * HEURE - 8 * MIN, 60e3);
  AR = "arene-" + ID;
  r = await entrer("Anna", ID);
  T("Anna entre, fiche privee ou non", r.s === 101 && vue("Anna").phase === "avant" && vue("Anna").g === 1, dit(r));
  r = await entrer("Hors", ID);
  T("un membre hors de la classe n'entre pas", r.s === 404 && r.e === "tournoi", dit(r));
  r = await entrer("Hors", ID, { entetes: { "X-Groupe": String(G), "X-Voir": "1" } });
  T("meme avec des en-tetes inventes", r.s === 404 && !fiche("Hors"), dit(r));
  r = await appel("tournoi-classe-fin", "Anna", { id: ID });
  T("un eleve n'annule pas", r.s === 404 && !!un("SELECT 1 AS x FROM tournois WHERE id = ?", ID), dit(r));
  r = await appel("tournoi-classe-fin", "Prof", { id: ID });
  T("l'enseignant annule : l'annonce disparait, Anna sort, l'arene s'efface", r.j.fait === "annule" && !un("SELECT 1 AS x FROM tournois WHERE id = ?", ID) && J.Anna.a.pair.ferme && J.Anna.a.pair.raison === "annule" && !garde("ar"), dit([r, J.Anna.a.pair.raison]));
  r = await entrer("Anna", ID);
  T("le tournoi annule n'existe plus", r.s === 404, dit(r));

  console.log("\n--- Maintenant : 3 minutes pour entrer ---");
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 9, duree: 20 });
  ID = r.j.id; AR = "arene-" + ID;
  const DEBUT = r.j.debut;
  T("lance maintenant en Blitz 3+2 pour 20 minutes : debut dans 3 minutes", r.s === 201 && DEBUT === horloge + 3 * MIN && r.j.fin === DEBUT + 20 * MIN, dit(r));
  r = await entrer("Anna", ID, { voir: true });
  T("un eleve ne peut pas « regarder »", r.s === 404, dit(r));
  r = await entrer("Prof", ID, { voir: true });
  T("l'enseignant regarde avant tout le monde : l'arene nait, sans inscrit", r.s === 101 && garde("ar").g === G && !fiche("Prof") && dernier(J.Prof.v).nb === 0 && dernier(J.Prof.v).moi === null, dit(dernier(J.Prof.v)));
  for (const p of ["Anna", "Bob", "Cleo", "Dan", "Eve"]) await entrer(p, ID);
  await passer(2500);
  let v = dernier(J.Prof.v);
  T("avant le debut, il voit qui est entre", v.phase === "avant" && v.nb === 5 && dit(v.ins.slice().sort()) === dit(["Anna", "Bob", "Cleo", "Dan", "Eve"]), dit(v));
  env.DB.panne = true;
  const vraiPrepare = env.DB.prepare;
  env.DB.prepare = () => { throw new Error("panne"); };
  r = await entrer("Fred", ID);
  env.DB.prepare = vraiPrepare;
  T("base en panne : personne n'entre", r.s !== 101 && !fiche("Fred"), dit(r));

  console.log("\n--- Le tournoi ---");
  await jusqua(DEBUT + 1000);
  let ps = await attendreParties(ELEVES, 2);
  T("au debut, deux parties ; l'enseignant qui regarde n'est pas apparie", ps.length === 2 && !fiche("Prof") && vue("Anna").phase === "jeu", dit(ps));
  const banc = ["Anna", "Bob", "Cleo", "Dan", "Eve"].find(p => !partieDe(p, ELEVES));
  T("cinq eleves : un seul sur le banc", !!banc, banc);
  let etat = JSON.parse((await ouvrirPartie(ps[0].id, ps[0].b)).recus.slice(-1)[0]);
  T("une partie de tournoi de classe : Blitz 3+2, champ ar, sans rien d'autre", etat.ar === ID && dit(etat.cad) === "[180,2]", dit(etat));
  /* L'enseignant entre pour jouer : il prend le joueur du banc. */
  r = await entrer("Prof", ID);
  T("« Jouer aussi » : l'enseignant entre", r.s === 101 && !!fiche("Prof"), dit(r));
  ps = await attendreParties(ELEVES.concat("Prof"), 3);
  T("il joue contre l'eleve qui attendait", ps.length === 3 && !!partieDe("Prof", ELEVES.concat("Prof")) && [partieDe("Prof", ELEVES.concat("Prof")).b, partieDe("Prof", ELEVES.concat("Prof")).n].includes(banc), dit(ps));
  const TOUS = ELEVES.concat("Prof");
  /* Premier tour : les Blancs gagnent partout. */
  const tour1 = parties(TOUS);
  for (const g of tour1) await gagne(g, g.b);
  await passer(3000);
  v = dernier(J.Prof.v);
  T("le fil de l'enseignant recoit tout le classement, sans part a lui", v.n === 6 && v.top.length === 6 && v.moi === null && v.g === 1, dit(v));
  T("le fil ou il joue, lui, a sa part", vue("Prof").moi && vue("Prof").moi.parties === 1, dit(vue("Prof").moi));
  T("2 points la victoire", tour1.every(g => fiche(g.b).pts === 2 && fiche(g.n).pts === 0), dit(tour1.map(g => [fiche(g.b).pts, fiche(g.n).pts])));
  T("l'Elo Blitz a bouge une fois pour chacun", ["Anna", "Bob", "Cleo", "Dan", "Eve"].every(p => un("SELECT elo_blitz_n AS n FROM comptes WHERE id = ?", J[p].id).n === 31));
  T("rien n'est ecrit dans la base avant la fin, hors l'annonce", un("SELECT etat FROM tournois WHERE id = ?", ID).etat === 0 && !un("SELECT 1 AS x FROM tournois_joueurs"));

  console.log("\n--- Un eleve est retire de la classe ---");
  r = await classe("POST", "retirer", { g: G, pseudo: "Eve" }, "Prof");
  await passer(12e3);
  ps = parties(TOUS);
  T("Eve n'est plus appariee et sort du classement", fiche("Eve").sorti === 1 && !fiche("Eve").g && !dernier(J.Prof.v).top.some(x => x[1] === "Eve"), dit([fiche("Eve"), dernier(J.Prof.v).top]));
  r = await entrer("Eve", ID);
  T("elle ne peut plus rentrer", r.s === 404, dit(r));
  for (const g of ps) await gagne(g, g.n);
  await passer(3000);

  console.log("\n--- Terminer avant l'heure ---");
  r = await appel("tournoi-classe-fin", "Bob", { id: ID });
  T("un eleve ne termine pas", r.s === 404 && garde("ar").phase === "jeu", dit(r));
  await attendreParties(TOUS, 1);
  const encours = parties(TOUS);
  r = await appel("tournoi-classe-fin", "Prof", { id: ID });
  const FIN = horloge;
  T("l'enseignant termine : plus d'appariement, les parties en cours continuent", r.j.fait === "termine" && garde("ar").phase === "prolongation" && garde("ar").fin === FIN && encours.length >= 1, dit([r, garde("ar")]));
  l = un("SELECT duree, etat FROM tournois WHERE id = ?", ID);
  T("l'annonce est raccourcie a ce qui a ete joue", l.etat === 0 && l.duree < 20 && l.duree === Math.floor((FIN - DEBUT) / MIN), dit(l));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 30 });
  T("la classe peut en relancer un", r.s === 201, dit(r));
  const ID3 = r.j.id;
  for (const g of encours) await gagne(g, g.b);
  await passer(5000);
  T("la derniere partie finie, le classement est arrete et garde", garde("ar").phase === "fini" && garde("ar").ecrit === 1, dit(garde("ar")));
  l = un("SELECT * FROM tournois WHERE id = ?", ID);
  const classes = lignes("SELECT * FROM tournois_joueurs WHERE tournoi_id = ? ORDER BY rang", ID);
  T("la ligne annoncee passe a « fini », avec la classe et le nombre de joueurs", l.etat === 2 && l.groupe_id === G && l.joueurs === 5 && classes.length === 5, dit([l, classes.length]));
  T("Eve, retiree, n'est pas dans les resultats ; l'enseignant qui a joue y est", !classes.some(x => x.compte_id === J.Eve.id) && classes.some(x => x.compte_id === J.Prof.id));
  const recalcul = R.classer(["Anna", "Bob", "Cleo", "Dan", "Prof"].map(p => fiche(p)));
  T("les rangs gardes sont ceux du classement", classes.every(x => recalcul.find(y => y.id === x.compte_id).rang === x.rang && recalcul.find(y => y.id === x.compte_id).pts === x.points), dit(classes));
  const stats = lignes("SELECT compte_id AS c, cle, valeur AS v FROM stats WHERE cle LIKE 'tournoi.%'");
  T("les badges : un tournoi joue pour chacun, « Vainqueur » des 4 classes, pas de « Podium » a 5", stats.filter(x => x.cle === "tournoi.n").length === 5 && stats.filter(x => x.cle === "tournoi.v").length === recalcul.filter(x => x.rang === 1).length && !stats.some(x => x.cle === "tournoi.podium"), dit(stats));
  const avant = dit(lignes("SELECT * FROM stats ORDER BY compte_id, cle"));
  await R.tournoiEcrire(env, { id: ID, debut: DEBUT, cad: 9, groupe: G }, recalcul);
  T("un second passage ne change rien", avant === dit(lignes("SELECT * FROM stats ORDER BY compte_id, cle")) && lignes("SELECT 1 AS x FROM tournois_joueurs WHERE tournoi_id = ?", ID).length === 5);
  T("a la fin, chacun recoit ses compteurs pour ses badges", vue("Anna").garde === 1 && Array.isArray(vue("Anna").moi.cpt) && vue("Anna").moi.cpt[0] === 1, dit(vue("Anna").moi));

  console.log("\n--- Personne ne joue ---");
  AR = "arene-" + ID3;
  const l3 = un("SELECT debut, duree FROM tournois WHERE id = ?", ID3);
  await jusqua(l3.debut - MIN, 5000);
  r = await entrer("Prof", ID3, { voir: true });
  await entrer("Anna", ID3);
  await jusqua(l3.debut + l3.duree * MIN + 10e3, 5000);
  T("un seul joueur, aucune partie : l'annonce s'efface, rien n'est garde", !un("SELECT 1 AS x FROM tournois WHERE id = ?", ID3) && garde("ar").ecrit === 1 && lignes("SELECT 1 AS x FROM tournois_joueurs WHERE tournoi_id = ?", ID3).length === 0, dit(garde("ar")));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 10, duree: 45 });
  const ID4 = r.j.id;
  T("un troisieme tournoi le meme jour : permis (l'annonce effacee ne compte pas)", r.s === 201, dit(r));
  r = await appel("tournoi-classe-fin", "Prof", { id: ID4 });
  T("annule avant que personne n'entre", r.j.fait === "annule" && !un("SELECT 1 AS x FROM tournois WHERE id = ?", ID4), dit(r));

  console.log("\n--- Terminer quand aucune partie n'est en cours ---");
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 30 });
  const ID6 = r.j.id, DEBUT6 = r.j.debut;
  AR = "arene-" + ID6;
  await entrer("Anna", ID6); await entrer("Bob", ID6);
  await jusqua(DEBUT6 + 1000);
  ps = await attendreParties(["Anna", "Bob"], 1);
  await gagne(ps[0], ps[0].b);
  await passer(1000);
  r = await appel("tournoi-classe-fin", "Prof", { id: ID6 });
  l = un("SELECT etat, duree, joueurs FROM tournois WHERE id = ?", ID6);
  T("termine entre deux parties : le classement est arrete et garde dans le meme geste, la duree raccourcie", r.j.fait === "termine" && garde("ar").phase === "fini" && l.etat === 2 && l.joueurs === 2 && l.duree < 30, dit([r, l, garde("ar")]));
  r = await appel("tournoi-classe-fin", "Prof", { id: ID6 });
  T("le terminer une seconde fois ne change rien", r.j.fait === "fini" && un("SELECT duree FROM tournois WHERE id = ?", ID6).duree === l.duree, dit(r));

  console.log("\n--- Les plafonds ---");
  sql("INSERT INTO tournois (id, debut, cad, groupe_id, etat, joueurs, duree) VALUES ('cplafond2222a', ?, 1, ?, 2, 4, 30), ('cplafond2222b', ?, 1, ?, 2, 4, 30)", horloge - HEURE, G, horloge - 2 * HEURE, G);
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 30 });
  T("3 tournois en 24 heures pour une classe : le suivant est refuse", r.s === 429 && r.j.erreur === "trop", dit(r));
  sql("DELETE FROM tournois WHERE id LIKE 'cplafond%'");
  /* Le site : 300 places un mercredi. D'autres classes en ont deja pris 290. */
  T("300 places en semaine, 150 le samedi et le dimanche", R.classePlaces(Date.UTC(2026, 11, 2, 13)) === 300 && R.classePlaces(Date.UTC(2026, 11, 5, 13)) === 150 && R.classePlaces(Date.UTC(2026, 11, 6, 13)) === 150);
  for (let i = 0; i < 29; i++) sql("INSERT INTO groupes_membres (groupe_id, compte_id, cree) VALUES (?, ?, ?)", G2, 1000 + i, horloge);
  sql("INSERT INTO tournois (id, debut, cad, groupe_id, etat, joueurs, duree) VALUES ('cplafond3333a', ?, 1, ?, 2, 20, 60)", horloge - 3 * HEURE, G2);
  for (let i = 0; i < 10; i++) sql("INSERT INTO tournois (id, debut, cad, groupe_id, etat, joueurs, duree) VALUES (?, ?, 1, ?, 2, 5, 60)", "cplafond4444" + "abcdefghjk"[i], horloge - 4 * HEURE, 900 + i);
  /* 29 membres x 60 min = 58 places ; 10 classes vides comptees pour 10 membres x 60 min = 200 places : 258. */
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 60 });
  T("258 places prises : une classe de 5 (comptee pour 10) en 60 minutes passe encore (278)", r.s === 201, dit(r));
  await appel("tournoi-classe-fin", "Prof", { id: r.j.id });
  sql("INSERT INTO tournois (id, debut, cad, groupe_id, etat, joueurs, duree) VALUES ('cplafond5555a', ?, 1, 950, 2, 5, 60), ('cplafond5555b', ?, 1, 951, 2, 5, 45)", horloge - 5 * HEURE, horloge - 5 * HEURE);
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 30 });
  T("293 places prises : plus de place aujourd'hui pour 10 de plus", r.s === 409 && r.j.erreur === "plein", dit(r));
  r = await appel("tournoi-classe", "Prof", { g: G, quand: horloge + JOUR, cad: 1, duree: 30 });
  T("demain, il y a de la place", r.s === 201, dit(r));
  const ID5 = r.j.id;

  console.log("\n--- Le menage ---");
  await R.tournoisNettoyer(env, horloge + JOUR + 2 * JOUR + HEURE);
  T("une annonce que personne n'a jouee s'efface au bout de deux jours ; les tournois finis restent", !un("SELECT 1 AS x FROM tournois WHERE id = ?", ID5) && !!un("SELECT 1 AS x FROM tournois WHERE id = ?", ID));
  T("les tournois d'une classe qui n'existe plus partent au menage", !un("SELECT 1 AS x FROM tournois WHERE id LIKE 'cplafond4444%'") && !!un("SELECT 1 AS x FROM tournois WHERE id = 'cplafond3333a'"));
  sql("DELETE FROM tournois WHERE id = ?", ID);
  await R.tournoisNettoyer(env, horloge);
  T("les resultats d'un tournoi disparu aussi", !un("SELECT 1 AS x FROM tournois_joueurs WHERE tournoi_id = ?", ID));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
