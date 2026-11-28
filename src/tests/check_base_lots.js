/* Verification automatique de chang64.
   Lancement : node tests/check_base_lots.js

   Etape 2, lots A et B de la base (2026-11-28, design/capacite/etat-des-lieux.md) :
   les lectures ne dependent plus du nombre de comptes, et les prochains
   compteurs ont une forme souple. Contre le serveur du compte, les tableaux
   et une base SQLite en memoire.
   Lot A
   1. Recherche d'un membre par intervalle : memes membres que le LIKE d'avant.
   2. Rangs de la fiche bornes a 1 000 : au-dela, 1001 (« 1000+ » a l'ecran).
   3. La fiche ne charge plus la progression entiere.
   4. La synchronisation n'ecrit plus la date de derniere activite.
   5. Les six index : pris par la base, et sans eux tout repond pareil.
   Lot B
   6. Table stats : ajouter, lire, tableau, export, effacement ; sans la
      table, rien ne casse. */
const path = require("path"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const { fausseD1 } = require("../serveur_local.js");
const INDEX = ["comptes_serie", "comptes_badges", "comptes_sprint", "comptes_direct", "comptes_duels", "comptes_note_classes"];

(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "compte", "[[route]].js")).href);
  const cl = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "classement.js")).href);
  const E = mod._essai;
  let env, requetes = [];
  const neuve = () => {
    const db = fausseD1(), prepare = db.prepare;
    db.prepare = sql => { requetes.push(sql); return prepare(sql); };
    env = { DB: db };
  };
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);
  const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");
  async function appel(methode, route, corps, cookie) {
    const h = { Origin: "https://chang64.com" };
    if (corps !== undefined) h["Content-Type"] = "application/json";
    if (cookie) h.Cookie = cookie;
    const req = new Request("https://chang64.com/api/compte/" + route, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const rep = await mod.onRequest({ request: req, env, params: { route: route.split("?")[0].split("/") } });
    const texte = await rep.text();
    let j = null; try { j = JSON.parse(texte); } catch (e) {}
    return { s: rep.status, j, cookie: (rep.headers.get("Set-Cookie") || "").split(";")[0] };
  }
  const tableau = async par => (await (await cl.onRequestGet({ request: new Request("https://chang64.com/api/classement?par=" + par), env })).json()).joueurs;
  /* Un compte pose directement en base, avec la cle que calcule le serveur. */
  let t0 = 1000;
  const poser = (pseudo, c) => {
    c = Object.assign({ note: 800, resolus: 0, serie: 0, badges: 0, sprint: 0, direct_v: 0, duel_v: 0, prive: 0, donnees: null }, c || {});
    const v = E.pseudoValider(pseudo);
    if (!v.ok) throw new Error("pseudo de test refuse : " + pseudo);
    env.DB.brut.prepare("INSERT INTO comptes (cle, pseudo, pin_hash, secours_hash, cree, vu, note, resolus, serie, badges, sprint, direct_v, duel_v, prive, donnees) VALUES (?, ?, 'x', 'x', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(v.cle, v.pseudo, 1, t0++, c.note, c.resolus, c.serie, c.badges, c.sprint, c.direct_v, c.duel_v, c.prive, c.donnees);
  };
  /* Le plan que la base choisit pour une requete (parametres factices). */
  const plan = sql => env.DB.brut.prepare("EXPLAIN QUERY PLAN " + sql).all(...Array((sql.match(/\?\d+/g) || []).reduce((m, x) => Math.max(m, +x.slice(1)), 0)).fill(1)).map(x => x.detail).join(" / ");

  console.log("--- Lot A : recherche d'un membre par intervalle ---");
  neuve();
  const cMoi = (await appel("POST", "creer", { pseudo: "Chercheur", code: code(1) })).cookie;
  for (const p of ["Anna", "anna_b", "Anne", "Ana-1", "An_na", "ANNABELLE", "Annie99", "an7", "Zoe", "Émile", "emile2", "Emilie", "Анна", "Борис", "an-na", "a_n", "Bob", "bobby", "Bo_b"]) poser(p);
  poser("AnnaCachee", { prive: 1 });
  /* La recherche d'avant, telle qu'elle etait ecrite, pour comparer. */
  const avant = brut => {
    const bas = brut.normalize("NFC").trim().normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
    const cle = Array.from(bas).map(c => ({ "а": "a", "н": "h", "о": "o", "р": "p", "с": "c", "е": "e", "б": "б" }[c] || c)).join("");
    const motif = cle.replace(/[\\%_]/g, c => "\\" + c) + "%";
    return lignes("SELECT pseudo FROM comptes WHERE cle LIKE ? ESCAPE '\\' AND pseudo <> 'Chercheur' AND prive = 0 ORDER BY vu DESC LIMIT 8", motif).map(x => x.pseudo);
  };
  let pareil = true, detail = "";
  for (const q of ["an", "An", "ann", "anna", "ANNA", "an_", "an-", "a_", "ém", "em", "emil", "Ан", "bo", "bob", "bo_", "zo", "zz", "an7", "annabelle", "annabellex"]) {
    const r = await appel("GET", "membres?q=" + encodeURIComponent(q), undefined, cMoi);
    const a = avant(q);
    if (r.s !== 200 || JSON.stringify(r.j.membres) !== JSON.stringify(a)) { pareil = false; detail += q + " : " + JSON.stringify(r.j && r.j.membres) + " au lieu de " + JSON.stringify(a) + " ; "; }
  }
  T("vingt recherches : memes membres, dans le meme ordre, que le LIKE d'avant", pareil, detail);
  T("le tiret bas saisi n'est pas un joker : « an_ » ne trouve que An_na", JSON.stringify((await appel("GET", "membres?q=an_", undefined, cMoi)).j.membres) === '["An_na"]');
  T("les lettres cyrilliques sosies sont ramenees a la meme cle", (await appel("GET", "membres?q=" + encodeURIComponent("Ан"), undefined, cMoi)).j.membres.includes("Анна"));
  T("une fiche privee reste absente, soi-meme aussi", !(await appel("GET", "membres?q=ann", undefined, cMoi)).j.membres.includes("AnnaCachee") && (await appel("GET", "membres?q=ch", undefined, cMoi)).j.membres.length === 0);
  T("huit au plus, les plus recemment actifs d'abord", (await appel("GET", "membres?q=an", undefined, cMoi)).j.membres.length === 8 && (await appel("GET", "membres?q=an", undefined, cMoi)).j.membres[0] === "an-na");
  T("jokers et caracteres interdits : rien, sans erreur", (await appel("GET", "membres?q=" + encodeURIComponent("a%"), undefined, cMoi)).j.membres.length === 0 && (await appel("GET", "membres?q=" + encodeURIComponent("a'--"), undefined, cMoi)).j.membres.length === 0);
  {
    const sql = requetes.filter(q => /SELECT pseudo FROM comptes WHERE cle >=/.test(q)).pop() || "";
    T("la base passe par l'index unique des pseudos, plus par toute la table", /SEARCH comptes USING INDEX sqlite_autoindex_comptes_1 \(cle>\? AND cle<\?\)/.test(plan(sql)), plan(sql));
    T("plus aucun LIKE dans la recherche", !requetes.some(q => /cle LIKE/.test(q)));
  }
  env.DB.brut.exec("ALTER TABLE comptes RENAME COLUMN prive TO prive_x");
  T("base sans la colonne prive : la recherche marche encore", (await appel("GET", "membres?q=ann", undefined, cMoi)).j.membres.includes("Anna"));

  console.log("--- Lot A : rangs bornes a 1 000 ---");
  neuve();
  /* 1 005 joueurs devant « Dernier » dans quatre tableaux, 3 fiches privees qui ne comptent pas. */
  env.DB.brut.exec("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 1005) " +
    "INSERT INTO comptes (cle, pseudo, pin_hash, secours_hash, cree, vu, note, resolus, serie, badges, sprint, direct_v, duel_v) SELECT 'foule' || i, 'Foule' || i, 'x', 'x', 1, i, 1000 + i, 20 + i, 10 + i, 0, 0, 5 + i, 0 FROM n");
  for (let i = 0; i < 3; i++) poser("Cache" + i, { note: 3000, resolus: 5000, serie: 4000, badges: 50, sprint: 50, direct_v: 4000, duel_v: 50, prive: 1 });
  poser("Dernier", { note: 900, resolus: 12, serie: 1, badges: 3, sprint: 4, direct_v: 1, duel_v: 2 });
  poser("Milieu", { note: 1000 + 505, resolus: 20 + 505, serie: 10 + 505, badges: 2, sprint: 0, direct_v: 5 + 505, duel_v: 1 });
  poser("Premier", { note: 2900, resolus: 4000, serie: 3000, badges: 9, sprint: 9, direct_v: 3000, duel_v: 9 });
  const fiche = async p => (await appel("GET", "profil?p=" + p)).j;
  requetes = [];
  let f = await fiche("Dernier");
  T("plus de 1 000 joueurs devant : le rang rendu est 1001", f.rangs.n === 1001 && f.rangs.r === 1001 && f.rangs.j === 1001 && f.rangs.d === 1001, JSON.stringify(f.rangs));
  T("dans les petits tableaux, son rang exact (les fiches privees ne comptent pas)", f.rangs.b === 2 && f.rangs.k === 2 && f.rangs.u === 2, JSON.stringify(f.rangs));
  T("les chiffres eux-memes ne changent pas", f.n === 900 && f.r === 12 && f.j === 1 && f.d === 1);
  {
    const sql = requetes.find(q => /^SELECT \(SELECT COUNT\(\*\) FROM \(SELECT 1 FROM comptes WHERE prive = 0 AND sem =/.test(q)) || "", p = plan(sql);
    T("chaque comptage s'arrete a 1 000 lignes", (sql.match(/LIMIT 1000\)/g) || []).length === 7, sql.slice(0, 200));
    T("serie, badges, sprint, parties : lus dans leur index seul, sans ouvrir les comptes", ["comptes_serie", "comptes_badges", "comptes_sprint", "comptes_direct", "comptes_note_classes"].every(i => p.includes("USING COVERING INDEX " + i)), p);
    const duel = requetes.find(q => /duel_v > 0 AND duel_v > \?1 LIMIT 1000/.test(q)) || "";
    T("duels : pareil", plan(duel).includes("USING COVERING INDEX comptes_duels"), plan(duel));
  }
  f = await fiche("Milieu");
  T("un joueur du milieu garde son rang exact", f.rangs.n === 502 && f.rangs.r === 502 && f.rangs.j === 502 && f.rangs.d === 502, JSON.stringify(f.rangs));
  f = await fiche("Premier");
  T("le premier est premier partout", ["n", "r", "j", "b", "k", "d", "u"].every(k => f.rangs[k] === 1), JSON.stringify(f.rangs));
  const reference = { tableaux: {}, fiches: {} };
  for (const par of ["semaine", "note", "resolus", "serie", "badges", "sprint", "direct", "duels", "tout"]) reference.tableaux[par] = JSON.stringify(await tableau(par));
  for (const p of ["Dernier", "Milieu", "Premier"]) reference.fiches[p] = JSON.stringify(await fiche(p));
  T("les tableaux ont leurs 50 premiers, Premier en tete", JSON.parse(reference.tableaux.serie).length === 50 && JSON.parse(reference.tableaux.serie)[0].p === "Premier" && JSON.parse(reference.tableaux.tout).some(x => x.p === "Premier"));
  {
    const pub = sql => sql.replace(/FROM comptes WHERE /g, "FROM comptes WHERE prive = 0 AND ");
    const requis = { serie: "comptes_serie", badges: "comptes_badges", sprint: "comptes_sprint", direct: "comptes_direct", duels: "comptes_duels", note: "comptes_note_classes" };
    const source = require("fs").readFileSync(path.join(__dirname, "..", "functions", "api", "classement.js"), "utf8");
    let bons = true, d = "";
    for (const par of Object.keys(requis)) {
      const m = source.match(new RegExp("^\\s+" + par + ': "(SELECT[^"]+)"', "m")), p = m ? plan(pub(m[1])) : "requete introuvable";
      if (!p.includes("INDEX " + requis[par]) || /SCAN comptes(?! USING INDEX)/.test(p) || /B-TREE FOR ORDER BY/.test(p)) { bons = false; d += par + " : " + p + " ; "; }
    }
    T("chaque tableau prend son index et ne trie plus toute la table", bons, d);
  }

  console.log("--- Lot A : sans les index (code publie avant eux), tout repond pareil ---");
  for (const i of INDEX) env.DB.brut.exec("DROP INDEX " + i);
  let memes = true, ecart = "";
  for (const par of Object.keys(reference.tableaux)) if (JSON.stringify(await tableau(par)) !== reference.tableaux[par]) { memes = false; ecart += par + " "; }
  T("les neuf tableaux : identiques", memes, ecart);
  memes = true; ecart = "";
  for (const p of Object.keys(reference.fiches)) if (JSON.stringify(await fiche(p)) !== reference.fiches[p]) { memes = false; ecart += p + " "; }
  T("les fiches et leurs rangs : identiques", memes, ecart);

  console.log("--- Lot A : la fiche ne charge plus la progression entiere ---");
  neuve();
  const gros = "x".repeat(50000);
  let r = await appel("POST", "creer", { pseudo: "Lourd", code: code(1), donnees: { progress: { solved: 30, rating: 950, badges: ["a1", "b2", "a1", "Pas Bon!", 7, "c3"], eloOrdi: { r: 900, n: 5, pic: 910, h: [] }, bourre: gros } } });
  const cLourd = r.cookie;
  requetes = [];
  f = await fiche("Lourd");
  T("les badges sortent, dedoublonnes et filtres, dans l'ordre", JSON.stringify(f.bl) === '["a1","b2","c3"]', JSON.stringify(f.bl));
  T("l'Elo contre l'ordinateur aussi", f.eo && f.eo.r === 900 && f.eo.n === 5, JSON.stringify(f.eo));
  T("aucune requete de la fiche ne demande la colonne donnees entiere", !requetes.some(q => /\bdonnees\b(?!, '\$| IS NOT NULL)/.test(q)) && requetes.some(q => /json_extract\(donnees, '\$\.progress\.badges'\)/.test(q)), requetes.filter(q => /donnees/.test(q)).join(" | ").slice(0, 300));
  T("rien de la progression ne sort a part cela", !JSON.stringify(f).includes("xxxx"));
  poser("Abime", { resolus: 3, donnees: "{ceci n'est pas du JSON" });
  poser("Vide", { resolus: 3 });
  poser("Etrange", { resolus: 3, donnees: JSON.stringify({ progress: { badges: "pas une liste", eloOrdi: 12 } }) });
  f = await fiche("Abime");
  T("progression illisible : la fiche s'ouvre, sans badges", f.p === "Abime" && f.bl.length === 0 && f.eo === null, JSON.stringify(f));
  T("pas de progression, ou des champs d'un autre type : pareil", (await fiche("Vide")).bl.length === 0 && (await fiche("Etrange")).bl.length === 0 && (await fiche("Etrange")).eo === null);

  console.log("--- Lot A : la synchronisation n'ecrit plus la date de derniere activite ---");
  const VIEUX = Date.now() - 5 * 3600e3;
  env.DB.brut.prepare("UPDATE comptes SET vu = ? WHERE pseudo = 'Lourd'").run(VIEUX);
  requetes = [];
  r = await appel("PUT", "synchro", { version: 1, donnees: { progress: { solved: 31, rating: 960, days: 2, badges: ["a1"], rushBest: 3 } } }, cLourd);
  let l = lignes("SELECT vu, version, resolus, note, serie, badges, sprint, sem_resolus FROM comptes WHERE pseudo = 'Lourd'")[0];
  T("l'envoi passe et les chiffres suivent", r.s === 200 && r.j.version === 2 && l.version === 2 && l.resolus === 31 && l.note === 960 && l.serie === 2 && l.badges === 1 && l.sprint === 3 && l.sem_resolus === 1, JSON.stringify(l));
  T("la date de derniere activite n'a pas bouge", l.vu === VIEUX, String(l.vu - VIEUX));
  T("la requete d'envoi ne nomme plus vu", !requetes.some(q => /^UPDATE comptes SET donnees[^;]*\bvu\b/.test(q)));
  T("un conflit de version rend toujours l'etat du serveur", (await appel("PUT", "synchro", { version: 1, donnees: { progress: { solved: 99 } } }, cLourd)).s === 409);
  env.DB.brut.prepare("UPDATE jetons SET vu = ?").run(Date.now() - 2 * 864e5);
  await appel("GET", "etat", undefined, cLourd);
  l = lignes("SELECT vu FROM comptes WHERE pseudo = 'Lourd'")[0];
  T("elle avance toujours une fois par jour, a la lecture de la session (les deux ans d'inactivite)", l.vu > VIEUX + 3600e3);

  console.log("--- Lot B : table stats ---");
  neuve();
  const cA = (await appel("POST", "creer", { pseudo: "Anna", code: code(1) })).cookie;
  await appel("POST", "creer", { pseudo: "Boris", code: code(2) });
  await appel("POST", "creer", { pseudo: "Chloe", code: code(3) });
  const id = p => lignes("SELECT id FROM comptes WHERE pseudo = ?", p)[0].id;
  T("un nouveau compteur est une nouvelle cle : 3, puis 5", await E.statAjouter(env, id("Anna"), "tournoi.v", 3) === 3 && await E.statAjouter(env, id("Anna"), "tournoi.v", 2) === 5);
  T("il peut redescendre", await E.statAjouter(env, id("Anna"), "tournoi.v", -1) === 4);
  await E.statAjouter(env, id("Anna"), "club.17.points", 120);
  await E.statAjouter(env, id("Boris"), "tournoi.v", 9);
  await E.statAjouter(env, id("Chloe"), "tournoi.v", 6);
  T("une ligne par compte et par compteur", lignes("SELECT COUNT(*) AS n FROM stats")[0].n === 4);
  T("cle mal formee, compte ou valeur farfelus : rien n'est ecrit", await E.statAjouter(env, id("Anna"), "Tournoi V", 1) === null && await E.statAjouter(env, id("Anna"), "a'; DROP TABLE stats;--", 1) === null && await E.statAjouter(env, "1", "tournoi.v", 1) === null &&
    await E.statAjouter(env, id("Anna"), "tournoi.v", 1.5) === null && await E.statAjouter(env, id("Anna"), "tournoi.v", 0) === null && lignes("SELECT COUNT(*) AS n FROM stats")[0].n === 4);
  T("valeur bornee", await E.statAjouter(env, id("Boris"), "borne", 5e12) === 1e9);
  T("lire les compteurs d'un compte", JSON.stringify(await E.statsLire(env, id("Anna"))) === '{"club.17.points":120,"tournoi.v":4}', JSON.stringify(await E.statsLire(env, id("Anna"))));
  T("le tableau d'un compteur, du plus grand au plus petit", JSON.stringify(await E.statsTableau(env, "tournoi.v", 50)) === '[{"p":"Boris","v":9},{"p":"Chloe","v":6},{"p":"Anna","v":4}]', JSON.stringify(await E.statsTableau(env, "tournoi.v", 50)));
  T("limite respectee", (await E.statsTableau(env, "tournoi.v", 2)).length === 2 && (await E.statsTableau(env, "inconnu", 50)).length === 0);
  env.DB.brut.prepare("UPDATE comptes SET prive = 1 WHERE pseudo = 'Boris'").run();
  T("une fiche privee n'est pas dans le tableau", JSON.stringify((await E.statsTableau(env, "tournoi.v", 50)).map(x => x.p)) === '["Chloe","Anna"]');
  {
    const sql = requetes.filter(q => /FROM stats s JOIN comptes/.test(q)).pop() || "";
    T("le tableau se lit dans l'index (cle, valeur)", /USING COVERING INDEX stats_tableau \(cle=\? AND valeur>\?\)/.test(plan(sql)) && !/B-TREE/.test(plan(sql)), plan(sql));
  }
  r = await appel("GET", "exporter", undefined, cA);
  T("l'export du compte contient ses compteurs", r.s === 200 && JSON.stringify(r.j.autres_compteurs) === '{"club.17.points":120,"tournoi.v":4}', JSON.stringify(r.j.autres_compteurs));
  T("supprimer son compte efface ses compteurs", (await appel("POST", "supprimer", { code: code(1) }, cA)).s === 200 && lignes("SELECT COUNT(*) AS n FROM stats WHERE compte_id NOT IN (SELECT id FROM comptes)")[0].n === 0 && lignes("SELECT COUNT(*) AS n FROM stats")[0].n === 3);
  env.DB.brut.prepare("INSERT INTO stats (compte_id, cle, valeur) VALUES (99999, 'tournoi.v', 1)").run();
  await E.nettoyer(env, Date.now());
  T("le menage retire les compteurs d'un compte disparu", lignes("SELECT COUNT(*) AS n FROM stats WHERE compte_id = 99999")[0].n === 0);

  console.log("--- Lot B : base sans la table stats (code publie avant elle) ---");
  env.DB.brut.exec("DROP TABLE stats");
  T("ajouter, lire, tableau : rien, sans erreur", await E.statAjouter(env, id("Chloe"), "tournoi.v", 1) === null && JSON.stringify(await E.statsLire(env, id("Chloe"))) === "{}" && (await E.statsTableau(env, "tournoi.v", 50)).length === 0);
  const cC = (await appel("POST", "connexion", { pseudo: "Chloe", code: code(3) })).cookie;
  r = await appel("GET", "exporter", undefined, cC);
  T("l'export marche, sans compteurs", r.s === 200 && JSON.stringify(r.j.autres_compteurs) === "{}");
  await E.nettoyer(env, Date.now());
  T("le menage et la suppression de compte marchent", (await appel("POST", "supprimer", { code: code(3) }, cC)).s === 200 && lignes("SELECT COUNT(*) AS n FROM comptes WHERE pseudo = 'Chloe'")[0].n === 0);

  console.log("--- Dans la page : « 1000+ » ---");
  {
    const { ouvrir } = require("./outils/page_langue.js");
    /* Les fichiers du site (dessins des badges...) sont servis ; les appels au serveur sont joues ici. */
    const w = await ouvrir("fr", { fetch: true }), site = w.fetch, d = w.document, net = x => String(x).replace(/\s+/g, " ").trim();
    T("cppRang : exact jusqu'a 1 000, « 1000+ » au-dela", w.eval("cppRang(1)") === "1" && w.eval("cppRang(1000)") === "1000" && w.eval("cppRang(1001)") === "1000+" && w.eval("cppRang(5000)") === "1000+");
    const refus = () => Promise.resolve({ status: 401, ok: false, json: () => Promise.resolve({ erreur: "session" }) });
    const j = { p: "Lea", depuis: "2026-03", s: 0, n: 900, r: 12, j: 1, b: 3, k: 4, d: 1, u: 2, rangs: { s: null, n: 1001, r: 1001, j: 1001, b: 2, k: 845, d: 1001, u: 2 }, bl: [], pays: "" };
    w.fetch = url => String(url).includes("/api/compte/profil") ? Promise.resolve({ status: 200, ok: true, json: () => Promise.resolve(j) }) : String(url).includes("/api/") ? refus() : site(url);
    w.eval("cppCache={}"); await w.eval("cppOuvrir('Lea')");
    const rangs = Array.from(d.querySelectorAll("#cpProfilContenu .cpp-rang")).map(e => net(e.textContent));
    T("la fiche ecrit « #1000+ », jamais « #1001 »", rangs.filter(x => x === "#1000+").length === 4 && rangs.includes("#845") && rangs.includes("#2") && rangs.includes("–") && !rangs.includes("#1001"), rangs.join(" "));
    w.eval("cppFermer()");
    w.eval("cp={pseudo:'Lea',cle:'lea',pays:'',prive:0,sync:Date.now()};cpjCache={};cppCache={}");
    w.fetch = url => {
      const u = String(url);
      if (u.includes("/api/classement")) return Promise.resolve({ status: 200, ok: true, json: () => Promise.resolve({ par: "resolus", semaine: "2026-11-23", joueurs: [{ p: "Autre", v: 500 }] }) });
      if (u.includes("/api/compte/profil")) return Promise.resolve({ status: 200, ok: true, json: () => Promise.resolve(j) });
      return u.includes("/api/") ? refus() : site(url);
    };
    w.eval("menuVue('joueurs')"); await w.eval("cpjVue('resolus')");
    for (let i = 0; i < 100 && !(d.getElementById("cpjMonRang") && /1000/.test(d.getElementById("cpjMonRang").textContent)); i++) await new Promise(r => setTimeout(r, 10));
    const e = d.getElementById("cpjMonRang");
    T("sous le tableau : « Ton rang : 1000+ »", !!e && net(e.textContent) === "Ton rang : 1000+", e ? net(e.textContent) : "ligne absente");
    w.close();
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL ==="); process.exit(1); });
