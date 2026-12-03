/* Verification automatique de chang64.
   Lancement : node tests/check_tournoi_club_proteges.js

   Le tournoi d'un CLUB est ferme aux eleves d'une Classe (decision
   d'Alexandre du 3/12/2026, apres la relecture du serveur des tournois).
   Un Club ne relie personne : partout ailleurs sur le site, un eleve protege
   ne joue qu'avec sa classe. Avant, le tournoi du club l'appariait avec les
   membres du club.

   Le serveur des parties et les routes des classes executes tels quels sur le
   faux Cloudflare, comme dans check_tournoi_classe_arene.js.

   Ce que ce test garde :
   - l'eleve d'une Classe membre d'un Club ne voit pas la carte du tournoi du
     club (« Mes classes », page du club), n'y entre pas (404), et le tournoi
     n'existe pas pour lui ;
   - un membre du club qui entre dans une Classe pendant le tournoi finit sa
     partie, puis sort du tournoi ;
   - le tournoi de SA classe lui reste ouvert ;
   - un eleve protege qui a cree un club lance et regarde son tournoi, sans y
     jouer ;
   - la base en panne : personne n'entre. */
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
  console.log("\n--- Une Classe, un Club, et Emma dans les deux ---");
  env.TOURNOIS = "1";
  for (const p of ["Prof", "Emma", "Zoe", "Chef", "Marc", "Lina", "Nina", "Hors"]) membre(p, 900);
  let r = await classe("POST", "creer", { sorte: 1 }, "Prof");
  const G = r.j.id, CODE = r.j.code;
  await classe("POST", "rejoindre", { code: CODE }, "Emma");
  await classe("POST", "rejoindre", { code: CODE }, "Zoe");
  r = await classe("POST", "creer", { sorte: 2 }, "Chef");
  const GC = r.j.id, CODEC = r.j.code;
  r = await classe("POST", "rejoindre", { code: CODEC }, "Emma");
  T("Emma, eleve d'une Classe (fiche privee), rejoint aussi un Club", r.s === 201 && un("SELECT prive FROM comptes WHERE id = ?", J.Emma.id).prive === 1, dit(r));
  for (const p of ["Marc", "Lina", "Nina"]) await classe("POST", "rejoindre", { code: CODEC }, p);
  r = await appel("creer", "Emma", { cad: 1, adv: "Marc" });
  T("partout ailleurs, Emma ne peut pas inviter Marc, membre du meme club (403 classe)", r.s === 403 && r.j.erreur === "classe", dit(r));
  r = await appel("creer", "Marc", { cad: 1, adv: "Emma" });
  T("...ni Marc inviter Emma (pseudo inconnu)", r.s === 404, dit(r));

  console.log("\n--- Le tournoi du Club ---");
  r = await appel("tournoi-classe", "Chef", { g: GC, quand: 0, cad: 1, duree: 20 });
  T("le createur du club lance un tournoi", r.s === 201, dit(r));
  const ID = r.j.id, DEBUT = r.j.debut;
  AR = "arene-" + ID;
  const carte = async (p, g) => { const l = (await classe("GET", "liste", null, p)).j; const x = (l.rejoints || []).concat(l.crees || []).find(y => y.id === g); return x ? x.tournoi : undefined; };
  T("« Mes classes » : Marc voit la carte du tournoi de son club", ((await carte("Marc", GC)) || {}).id === ID, dit(await carte("Marc", GC)));
  T("...Emma ne la voit pas", (await carte("Emma", GC)) === null, dit(await carte("Emma", GC)));
  T("...le createur du club la voit", ((await carte("Chef", GC)) || {}).id === ID);
  r = await classe("GET", "tableau?g=" + GC, null, "Emma");
  T("« Ma classe » (la page du club) : pas de tournoi pour Emma, le reste de la page est la", r.s === 200 && r.j.role === "membre" && r.j.tournoi === null && Array.isArray(r.j.membres), dit(r).slice(0, 300));
  r = await classe("GET", "tableau?g=" + GC, null, "Marc");
  T("...pour Marc, le tournoi y est", r.s === 200 && !!r.j.tournoi && r.j.tournoi.id === ID, dit(r).slice(0, 300));
  r = await appel("tournoi-classe?id=" + ID, "Emma");
  T("pour Emma, ce tournoi n'existe pas (404)", r.s === 404 && r.j.erreur === "tournoi", dit(r));
  r = await appel("tournoi-classe?id=" + ID, "Marc");
  T("...pour Marc, si", r.s === 200 && r.j.role === "membre", dit(r));
  await jusqua(DEBUT - 60e3);
  r = await entrer("Emma", ID);
  T("Emma n'entre pas dans l'arene du club (404, comme un membre du dehors)", r.s === 404 && r.e === "tournoi" && (await entrer("Hors", ID)).s === 404, dit(r));
  for (const p of ["Marc", "Lina", "Nina"]) await entrer(p, ID);
  r = await entrer("Chef", ID, { voir: 1 });
  T("les trois autres entrent, le createur regarde", r.s === 101 && !!fiche("Marc") && !!fiche("Lina") && !!fiche("Nina") && !fiche("Emma") && !fiche("Chef"));
  await jusqua(DEBUT + 1000);
  let g = (await attendreParties(["Marc", "Lina", "Nina", "Emma"], 1))[0];
  T("au debut : une partie entre deux des trois, Emma n'y est pas", !!g && g.b !== "Emma" && g.n !== "Emma" && !dernier(J.Chef.v).top.some(x => x[1] === "Emma"), dit(g));

  console.log("\n--- En cours de route, Nina entre dans une Classe ---");
  await gagne(g, g.b);
  await passer(8000);
  r = await classe("POST", "rejoindre", { code: CODE }, "Nina");
  T("Nina rejoint la Classe : sa fiche devient privee", r.s === 201 && un("SELECT prive FROM comptes WHERE id = ?", J.Nina.id).prive === 1, dit(r));
  /* Elle finit sa partie en cours, s'il y en a une ; ensuite elle n'est plus appariee. */
  for (let i = 0; i < 6; i++) {
    for (const x of parties(["Marc", "Lina", "Nina"])) { if (x.b && x.n) await gagne(x, x.b); }
    await passer(25e3);
    if (fiche("Nina").sorti) break;
  }
  T("...elle sort du tournoi du club (au plus une minute et sa partie plus tard)", fiche("Nina").sorti === 1 && !dernier(J.Chef.v).top.some(x => x[1] === "Nina"), dit([fiche("Nina"), dernier(J.Chef.v).top]));
  T("...Marc et Lina restent dans le tournoi", fiche("Marc").sorti !== 1 && fiche("Lina").sorti !== 1);
  for (let i = 0; i < 4; i++) { for (const x of parties(["Marc", "Lina", "Nina"])) { if (x.b && x.n) await gagne(x, x.b); } await passer(30e3); }
  T("...elle n'est plus jamais appariee, et ne rentre plus", !fiche("Nina").g && (await entrer("Nina", ID)).s === 404, dit(fiche("Nina")));
  T("...sa carte a disparu de « Mes classes »", (await carte("Nina", GC)) === null);

  console.log("\n--- Ce qui ne change pas ---");
  r = await appel("tournoi-classe", "Prof", { g: G, quand: 0, cad: 1, duree: 20 });
  const IDK = r.j.id;
  T("le tournoi de SA classe reste ouvert a Emma : carte et role", r.s === 201 && ((await carte("Emma", G)) || {}).id === IDK && (await appel("tournoi-classe?id=" + IDK, "Emma")).j.role === "membre", dit(r));
  await jusqua(r.j.debut - 60e3);
  AR = "arene-" + IDK;
  T("...elle y entre", (await entrer("Emma", IDK)).s === 101 && !!fiche("Emma"));
  /* Zoe, eleve de la Classe, a cree son propre club. */
  r = await classe("POST", "creer", { sorte: 2 }, "Zoe");
  const GZ = r.j.id;
  await classe("POST", "rejoindre", { code: r.j.code }, "Marc");
  r = await appel("tournoi-classe", "Zoe", { g: GZ, quand: 0, cad: 1, duree: 20 });
  const IDZ = r.j.id;
  T("une eleve protegee qui a cree un club y lance un tournoi et en voit la carte", r.s === 201 && ((await carte("Zoe", GZ)) || {}).id === IDZ, dit(r));
  await jusqua(r.j.debut - 60e3);
  AR = "arene-" + IDZ;
  r = await entrer("Zoe", IDZ);
  T("...elle n'y joue pas (403 classe)", r.s === 403 && r.e === "classe" && !fiche("Zoe"), dit(r));
  r = await entrer("Zoe", IDZ, { voir: 1 });
  T("...elle peut le regarder", r.s === 101 && !fiche("Zoe"), dit(r));
  T("...Marc y entre", (await entrer("Marc", IDZ)).s === 101);
  /* La base en panne : personne n'entre. */
  const vraie = env.DB.prepare.bind(env.DB);
  env.DB.prepare = q => { if (/groupes_membres m JOIN groupes g/.test(q)) throw new Error("D1_ERROR"); return vraie(q); };
  r = await entrer("Marc", IDZ);
  env.DB.prepare = vraie;
  T("la base ne dit pas si un membre est eleve d'une Classe : il n'entre pas (503)", r.s === 503, dit(r));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
