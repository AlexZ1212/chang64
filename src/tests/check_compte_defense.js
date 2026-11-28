/* Verification automatique de chang64.
   Lancement : node tests/check_compte_defense.js

   Etape 2, chantier 3 (2026-11-28) : la defense des creations de compte et
   des essais de code contre un script, sans gener les vrais joueurs. Contre
   le serveur du compte et une base SQLite en memoire.
   1. Reseau : en IPv6 on compte par bloc /64 (une box, un telephone), plus
      par adresse : changer d'adresse a chaque requete ne sert plus a rien.
   2. Sous pression (300 creations dans l'heure) : deux comptes par connexion
      et dix par reseau voisin (/24 en IPv4, /48 en IPv6) ; hors pression, le
      reseau voisin ne limite rien.
   3. Plafond absolu : 3 000 creations par jour, refuse sans rien ecrire.
   4. Cout d'un refus : une lecture, aucune ecriture, pas de menage.
   5. Menage : au plus une fois par heure.
   6. Faux codes : au plafond du compte, plus aucune ecriture. */
const path = require("path"), { pathToFileURL } = require("url");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const { fausseD1 } = require("../serveur_local.js");
const VRAI_NOW = Date.now;
/* Depart a 10 h 05 UTC : tout un bloc de tests tient dans la meme heure. */
let decalage = Date.UTC(2031, 2, 10, 10, 5, 0) - VRAI_NOW();
Date.now = () => VRAI_NOW() + decalage;
const avancer = ms => { decalage += ms; };
const JOUR = 864e5;

(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "compte", "[[route]].js")).href);
  const E = mod._essai;
  let env, requetes = [];
  /* Une base neuve, dont chaque requete preparee est notee. */
  const neuve = () => {
    const db = fausseD1(), prepare = db.prepare;
    db.prepare = sql => { requetes.push(sql); return prepare(sql); };
    env = { DB: db, POIVRE: "secret-de-test" };
    E.menageOublier();
  };
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);
  const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");
  async function appel(route, corps, ip) {
    const h = { Origin: "https://chang64.com", "Content-Type": "application/json" };
    if (ip) h["CF-Connecting-IP"] = ip;
    const rep = await mod.onRequest({ request: new Request("https://chang64.com/api/compte/" + route, { method: "POST", headers: h, body: JSON.stringify(corps) }), env, params: { route: [route] } });
    let j = null; try { j = JSON.parse(await rep.text()); } catch (e) {}
    return { s: rep.status, e: j && j.erreur };
  }
  let numero = 0;
  const creer = ip => appel("creer", { pseudo: "Joueur" + (++numero), code: code(1) }, ip);
  const sousPression = () => { const k = E.creationsCles(Date.now()); env.DB.brut.prepare("INSERT INTO creations (empreinte, jour, n) VALUES (?, ?, ?) ON CONFLICT(empreinte, jour) DO UPDATE SET n = excluded.n").run(k.h, k.jour, E.CREATIONS_PAR_HEURE); };
  const reseau = ip => E.adresseReseaux({ headers: { get: () => ip } });

  console.log("Reseau d'une adresse");
  T("IPv4 : l'adresse elle-meme, et son /24 pour le reseau voisin", reseau("203.0.113.7").proche === "203.0.113.7" && reseau("203.0.113.7").large === "203.0.113.0/24");
  T("IPv4 ecrite en IPv6 : la meme", reseau("::ffff:203.0.113.7").proche === "203.0.113.7");
  T("IPv6 : le bloc /64, et le /48 pour le reseau voisin", reseau("2001:db8:1:2:aaaa:bbbb:cccc:dddd").proche === "2001:db8:1:2::/64" && reseau("2001:db8:1:2:aaaa:bbbb:cccc:dddd").large === "2001:db8:1::/48", JSON.stringify(reseau("2001:db8:1:2:aaaa:bbbb:cccc:dddd")));
  T("deux adresses du meme bloc : meme reseau", reseau("2001:db8:1:2::1").proche === reseau("2001:DB8:1:2:ffff:ffff:ffff:ffff").proche);
  T("deux blocs differents : deux reseaux", reseau("2001:db8:1:2::1").proche !== reseau("2001:db8:1:3::1").proche);
  T("ecriture abregee : les zeros sont remis", reseau("2001:db8::1").proche === "2001:db8:0:0::/64" && reseau("::1").proche === "0:0:0:0::/64", JSON.stringify(reseau("2001:db8::1")));
  T("sans adresse : rien", reseau("") === null && reseau(null) === null);

  console.log("\nCreations : un bloc IPv6 compte pour une seule connexion");
  neuve();
  let r = null;
  for (let i = 1; i <= E.CREATIONS_PAR_ADRESSE; i++) r = await creer("2001:db8:aa:1::" + i.toString(16));
  T("vingt creations depuis vingt adresses du meme bloc : acceptees", r.s === 201 && lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === E.CREATIONS_PAR_ADRESSE);
  r = await creer("2001:db8:aa:1:ffff::99");
  T("la vingt et unieme, d'une adresse encore differente : refusee", r.s === 429 && r.e === "adresse", JSON.stringify(r));
  T("un autre bloc n'est pas touche", (await creer("2001:db8:aa:2::1")).s === 201);
  {
    const l = lignes("SELECT empreinte, n FROM creations WHERE empreinte NOT LIKE '#%' ORDER BY n DESC");
    T("en base : un compteur par bloc, rien de lisible", l.length === 2 && l[0].n === E.CREATIONS_PAR_ADRESSE && l.every(x => /^[A-Za-z0-9_-]{22}$/.test(x.empreinte)) && !/2001|db8/.test(JSON.stringify(lignes("SELECT * FROM creations")) + JSON.stringify(lignes("SELECT * FROM comptes"))), JSON.stringify(l));
  }

  console.log("\nHors pression : le reseau voisin ne limite rien");
  neuve();
  for (let i = 1; i <= 12; i++) r = await creer("2001:db8:bb:" + i.toString(16) + "::1");
  T("douze foyers du meme fournisseur, un compte chacun : acceptes", r.s === 201 && lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === 12);
  for (let i = 1; i <= 12; i++) r = await creer("198.51.100." + i);
  T("douze adresses IPv4 voisines, un compte chacune : acceptees", r.s === 201 && lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === 24);

  console.log("\nSous pression : deux par connexion, dix par reseau voisin");
  neuve(); sousPression();
  let bons = 0;
  for (let i = 1; i <= 5; i++) for (let k = 0; k < 2; k++) if ((await creer("2001:db8:cc:" + i + "::" + (k + 1))).s === 201) bons++;
  T("cinq foyers du meme reseau voisin, deux comptes chacun : acceptes", bons === 10, String(bons));
  r = await creer("2001:db8:cc:1::3");
  T("un troisieme compte du meme foyer : plus tard", r.s === 429 && r.e === "plus_tard", JSON.stringify(r));
  r = await creer("2001:db8:cc:6::1");
  T("un sixieme foyer du meme reseau voisin (le script qui change de bloc) : plus tard", r.s === 429 && r.e === "plus_tard", JSON.stringify(r));
  T("un nouveau venu d'un autre reseau passe toujours", (await creer("2001:db8:dd:1::1")).s === 201 && (await creer("192.0.2.200")).s === 201);
  bons = 0;
  for (let i = 1; i <= 5; i++) for (let k = 0; k < 2; k++) if ((await creer("203.0.113." + i)).s === 201) bons++;
  T("IPv4 : cinq adresses voisines, deux comptes chacune", bons === 10, String(bons));
  r = await creer("203.0.113.6");
  T("IPv4 : la sixieme adresse du meme /24 attend", r.s === 429 && r.e === "plus_tard", JSON.stringify(r));
  T("IPv4 : un autre /24 passe", (await creer("203.0.114.6")).s === 201);
  r = await creer("");
  T("sans adresse connue : plus tard, comme avant", r.s === 429 && r.e === "plus_tard");
  T("rien de lisible en base", !/2001|db8|203\.0|192\.0/.test(JSON.stringify(lignes("SELECT * FROM creations"))));

  console.log("\nPlafond absolu du jour");
  neuve();
  { const k = E.creationsCles(Date.now()); env.DB.brut.prepare("INSERT INTO creations (empreinte, jour, n) VALUES (?, ?, ?)").run(k.j, k.jour, E.CREATIONS_PAR_JOUR_MAX); }
  const avant = JSON.stringify(lignes("SELECT * FROM creations"));
  requetes = [];
  r = await creer("192.0.2.1");
  T("3 000 creations dans la journee : plus personne", r.s === 429 && r.e === "plus_tard", JSON.stringify(r));
  T("ce refus ne coute qu'une lecture : aucune ecriture, pas de menage", requetes.length === 1 && /^SELECT empreinte, n FROM creations/.test(requetes[0]) && JSON.stringify(lignes("SELECT * FROM creations")) === avant && lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === 0, requetes.join(" | ").slice(0, 300));
  avancer(JOUR);
  T("le lendemain, les inscriptions reprennent", (await creer("192.0.2.1")).s === 201);
  avancer(-JOUR);

  console.log("\nCout d'une creation et menage");
  neuve();
  requetes = [];
  r = await creer("192.0.2.10");
  T("une creation reussie ne recompte plus les comptes de l'heure", r.s === 201 && !requetes.some(q => /COUNT\(\*\)[^;]*FROM comptes WHERE cree/.test(q)), requetes.filter(q => /COUNT/.test(q)).join(" | "));
  const menages = () => requetes.filter(q => /^DELETE FROM comptes WHERE vu </.test(q)).length;
  T("elle fait le menage (premiere de l'heure)", menages() === 1, String(menages()));
  await creer("192.0.2.11"); await creer("192.0.2.12");
  await appel("connexion", { pseudo: "Joueur" + numero, code: code(1) }, "192.0.2.10");
  T("les suivantes de la meme heure, et les connexions, ne le refont pas", menages() === 1, String(menages()));
  avancer(3600e3 + 1000);
  await creer("192.0.2.13");
  T("une heure plus tard, il repasse", menages() === 2, String(menages()));
  {
    const k = E.creationsCles(Date.now() - 3601e3), k2 = E.creationsCles(Date.now());
    const l = lignes("SELECT empreinte, n FROM creations WHERE empreinte LIKE '#%' ORDER BY empreinte");
    T("les compteurs globaux : 3 dans l'heure d'avant, 1 dans celle-ci, 4 dans le jour", JSON.stringify(l) === JSON.stringify([{ empreinte: k.h, n: 3 }, { empreinte: k2.h, n: 1 }, { empreinte: "#jour", n: 4 }]), JSON.stringify(l));
  }
  r = await appel("creer", { pseudo: "Joueur" + numero, code: code(1) }, "192.0.2.20");
  T("un refus pour pseudo deja pris ne compte pas comme une creation", r.s === 409 && lignes("SELECT n FROM creations WHERE empreinte = '#jour'")[0].n === 4);

  console.log("\nFaux codes : un bloc IPv6 compte pour une seule connexion");
  neuve();
  await appel("creer", { pseudo: "Alice", code: code(1) }, "203.0.113.7");
  for (let i = 1; i <= 5; i++) r = await appel("connexion", { pseudo: "Alice", code: code(900 + i) }, "2001:db8:ee:1::" + i);
  T("cinq faux codes depuis cinq adresses du meme bloc : 401 au cinquieme", r.s === 401);
  r = await appel("connexion", { pseudo: "Alice", code: code(1) }, "2001:db8:ee:1::abcd");
  T("le bloc entier est ensuite bloque, meme avec le bon code", r.s === 429 && r.e === "bloque", JSON.stringify(r));
  T("la proprietaire, depuis chez elle, entre toujours", (await appel("connexion", { pseudo: "Alice", code: code(1) }, "203.0.113.7")).s === 200);

  console.log("\nFaux codes : au plafond du compte, plus aucune ecriture");
  neuve();
  await appel("creer", { pseudo: "Alice", code: code(1) }, "203.0.113.7");
  for (let i = 1; i <= E.ESSAIS_COMPTE_JOUR; i++) r = await appel("connexion", { pseudo: "Alice", code: code(900 + i) }, "198.51." + i + ".9");
  T("trente faux codes depuis trente connexions : le trentieme est encore verifie", r.s === 401, JSON.stringify(r));
  const pleines = lignes("SELECT COUNT(*) AS n FROM essais")[0].n;
  requetes = [];
  for (let i = 1; i <= 3; i++) r = await appel("connexion", { pseudo: "Alice", code: code(1) }, "192.0.2." + i);
  T("ensuite le code ne suffit plus jusqu'au lendemain, d'ou qu'on vienne", r.s === 429 && r.e === "bloque", JSON.stringify(r));
  T("et ces essais n'ecrivent plus rien (une ligne par requete avant)", lignes("SELECT COUNT(*) AS n FROM essais")[0].n === pleines && !requetes.some(q => /^(INSERT|UPDATE|DELETE)/.test(q)), requetes.filter(q => /^(INSERT|UPDATE|DELETE)/.test(q)).join(" | ").slice(0, 200));
  avancer(JOUR);
  T("le lendemain, le bon code ouvre de nouveau", (await appel("connexion", { pseudo: "Alice", code: code(1) }, "192.0.2.1")).s === 200);
  avancer(-JOUR);

  console.log("\nBase sans la table creations (code publie avant elle)");
  neuve();
  env.DB.brut.exec("DROP TABLE creations");
  T("hors pression : la creation marche", (await creer("192.0.2.30")).s === 201);
  env.DB.brut.exec("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < " + E.CREATIONS_PAR_HEURE + ") " +
    "INSERT INTO comptes (cle, pseudo, pin_hash, secours_hash, cree, vu) SELECT 'robot' || i, 'robot' || i, 'x', 'x', " + Date.now() + ", " + Date.now() + " FROM n");
  r = await creer("192.0.2.31");
  T("300 comptes dans l'heure : le plafond tient encore, compte dans la table des comptes", r.s === 429 && r.e === "plus_tard", JSON.stringify(r));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
