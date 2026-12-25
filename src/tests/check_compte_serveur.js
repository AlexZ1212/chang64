/* Verification automatique de chang64.
   Lancement : node tests/check_compte_serveur.js

   Ce que ce test garde (2026-11-16) : le serveur du compte
   (functions/api/compte/[[route]].js), execute tel quel contre une vraie base
   SQLite en memoire qui imite D1 (node:sqlite, tables de compte-schema.sql).
   Tout ce qui protege un compte est verifie ici : limite d'essais meme sous
   requetes simultanees, rien de lisible en base (ni code, ni jeton, ni code
   de secours), cookie ferme au script, origine, version de synchronisation,
   code de secours a usage unique, lien d'appareil a usage unique, suppression
   complete, effacement apres deux ans. */
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };

const { fausseD1 } = require("../serveur_local.js");

/* L'horloge du test part d'une heure fixe (2026-11-29) : midi en temps
   universel, un mercredi. Avec l'heure reelle, le test echouait chaque nuit
   entre 0 h 14 et 1 h a Paris : ses 46 premieres minutes d'avance
   franchissaient minuit en temps universel, et les compteurs du jour
   repartaient de zero au milieu de la limite d'essais. Elle avance ensuite
   comme la vraie. CHECK_DEPART (une date ISO) deplace ce depart, pour
   essayer une autre heure. */
const VRAI_NOW = Date.now;
const DEPART = process.env.CHECK_DEPART ? Date.parse(process.env.CHECK_DEPART) : Date.UTC(2026, 10, 25, 12, 0, 0);
if (!Number.isFinite(DEPART)) throw new Error("CHECK_DEPART illisible : " + process.env.CHECK_DEPART);
const LANCEMENT = VRAI_NOW();
let decalage = 0;
Date.now = () => DEPART + (VRAI_NOW() - LANCEMENT) + decalage;
const avancer = ms => { decalage += ms; };

(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "compte", "[[route]].js")).href);
  const E = mod._essai;
  let env = { DB: fausseD1() };
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);

  /* Un code etire, tel que le navigateur l'envoie : 32 octets en base64url. */
  const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");
  async function appel(methode, route, corps, o) {
    o = o || {};
    const h = { Origin: o.origine || "https://chang64.com" };
    if (corps !== undefined) h["Content-Type"] = o.type || "application/json";
    if (o.cookie) h.Cookie = o.cookie;
    const req = new Request("https://chang64.com/api/compte/" + route, { method: methode, headers: h, body: corps === undefined ? undefined : (typeof corps === "string" ? corps : JSON.stringify(corps)) });
    const rep = await mod.onRequest({ request: req, env, params: { route: route.split("/") } });
    const texte = await rep.text();
    let j = null; try { j = JSON.parse(texte); } catch (e) {}
    const sc = rep.headers.get("Set-Cookie") || "";
    return { s: rep.status, j, texte, sc, cookie: sc.split(";")[0], h: rep.headers };
  }

  console.log("\nPseudo");
  const pv = E.pseudoValider;
  T("un pseudo simple passe", pv("Tour_Noire-7").ok);
  T("trop court refuse", pv("ab").raison === "longueur");
  T("trop long refuse", pv("a".repeat(21)).raison === "longueur");
  T("espace refuse", pv("deux mots").raison === "caracteres");
  T("adresse e-mail refusee", pv("moi@exemple.fr").raison === "caracteres");
  T("balise refusee", pv("<b>x</b>").raison === "caracteres");
  T("que des tirets refuse", pv("---").raison === "caracteres");
  T("ecritures melangees refusees", pv("Аlex").raison === "melange", JSON.stringify(pv("Аlex")));
  T("cyrillique seul accepte", pv("Вова").ok);
  T("accents acceptes", pv("Élodie").ok && pv("Élodie").cle === "elodie");
  T("sosie cyrillique : meme cle que le latin", pv("сосо").cle === pv("coco").cle);
  T("majuscules : meme cle", pv("ALEX").cle === pv("alex").cle);
  T("i turc : meme cle", pv("Işık").cle === "isik");
  for (const m of ["Admin", "chang64_fan", "Moderateur", "xX_fuck_Xx", "sh1t", "p-u-t-e", "con", "Hitler88", "сука"])
    T("interdit : " + m, pv(m).raison === "interdit", JSON.stringify(pv(m)));
  for (const m of ["Concorde", "Bitebeat", "Assassin", "Grape", "Cavalier", "Analyse"])
    T("pas de faux positif : " + m, pv(m).ok, JSON.stringify(pv(m)));

  console.log("\nCreation");
  let r = await appel("POST", "pseudo", { pseudo: "Alexandre" });
  T("pseudo libre avant creation", r.s === 200 && r.j.libre === true);
  r = await appel("POST", "creer", { pseudo: "Alexandre", code: code(1), donnees: { progress: { solved: 40, rating: 950, days: 3, badges: ["a", "b"], rushBest: 7, coordBest: 6 } } });
  T("creation : 201", r.s === 201 && r.j.pseudo === "Alexandre" && r.j.version === 1, r.texte);
  T("code de secours rendu, 4 groupes de 4", /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/.test(r.j.secours), r.j.secours);
  const secours1 = r.j.secours, cookieA = r.cookie;
  T("cookie HttpOnly, Secure, SameSite=Strict", /HttpOnly/.test(r.sc) && /Secure/.test(r.sc) && /SameSite=Strict/.test(r.sc) && /Path=\/api\//.test(r.sc), r.sc);
  T("reponse jamais gardee en cache", r.h.get("Cache-Control") === "no-store");
  let l = lignes("SELECT * FROM comptes")[0];
  T("la base ne contient ni le code ni le code de secours", !JSON.stringify(l).includes(code(1)) && !JSON.stringify(l).includes(secours1) && !JSON.stringify(l).includes(secours1.replace(/-/g, "")));
  T("la base ne contient pas le jeton de session", !JSON.stringify(lignes("SELECT * FROM jetons")).includes(cookieA.split("=")[1]));
  T("chiffres du classement lus a la creation", l.note === 950 && l.resolus === 40 && l.serie === 3 && l.badges === 2 && l.sprint === 7 && l.coord === 6 && l.sem_resolus === 0, JSON.stringify(l));
  T("aucune colonne d'adresse IP ni d'e-mail", !Object.keys(l).some(k => /ip|mail|agent/i.test(k)));
  r = await appel("POST", "pseudo", { pseudo: "alexandre" });
  T("pseudo pris, sans casse", r.j.libre === false && r.j.raison === "pris");
  for (const p of ["ALEXANDRE", "Aléxandre", "Alexandrе" /* e cyrillique : melange */]) {
    r = await appel("POST", "creer", { pseudo: p, code: code(2) });
    T("doublon refuse : " + p, r.s === 409 || r.s === 400, r.texte);
  }
  T("un seul compte en base", lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === 1);
  r = await appel("POST", "creer", { pseudo: "Autre", code: "123456" });
  T("code non etire refuse", r.s === 400 && r.j.erreur === "code");
  r = await appel("POST", "creer", { pseudo: "Autre", code: code(3), donnees: { x: "y".repeat(E.TAILLE_MAX) } });
  T("progression trop grosse refusee", r.s === 413);

  console.log("\nSession");
  r = await appel("GET", "etat", undefined, { cookie: cookieA });
  T("etat avec le cookie", r.s === 200 && r.j.pseudo === "Alexandre");
  r = await appel("GET", "etat");
  T("etat sans cookie : 401", r.s === 401);
  r = await appel("GET", "etat", undefined, { cookie: "__Secure-c64=" + "A".repeat(43) });
  T("jeton invente : 401", r.s === 401);
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(1) }, { origine: "https://mechant.example" });
  T("autre origine : 403", r.s === 403);
  r = await appel("POST", "connexion", JSON.stringify({ pseudo: "Alexandre", code: code(1) }), { type: "text/plain" });
  T("corps non JSON : 400", r.s === 400);
  r = await appel("GET", "nimportequoi", undefined, { cookie: cookieA });
  T("route inconnue : 404", r.s === 404);

  console.log("\nConnexion et limite d'essais");
  r = await appel("POST", "connexion", { pseudo: "aLEXANDRE", code: code(1) });
  T("connexion, pseudo sans casse", r.s === 200 && r.j.pseudo === "Alexandre" && !!r.cookie);
  const cookieB = r.cookie;
  const inconnu = await appel("POST", "connexion", { pseudo: "Personne", code: code(1) });
  const faux = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(9) });
  T("pseudo inconnu et mauvais code : meme reponse", inconnu.s === 401 && faux.s === 401 && inconnu.texte === faux.texte, inconnu.texte + " / " + faux.texte);
  for (let i = 0; i < 4; i++) r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(9) });
  T("5e mauvais essai : encore 401", r.s === 401);
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(1) });
  T("ensuite bloque, meme avec le bon code", r.s === 429 && r.j.erreur === "bloque" && r.j.attendre > 800 && r.j.attendre <= 900, r.texte);
  r = await appel("GET", "etat", undefined, { cookie: cookieB });
  T("les appareils deja connectes restent connectes pendant le blocage", r.s === 200);
  avancer(E.BLOCAGE + 1000);
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(9) });
  T("apres 15 min, un essai rate", r.s === 401);
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(1) });
  T("puis blocage double (30 min)", r.s === 429 && r.j.attendre > 1700 && r.j.attendre <= 1800, r.texte);
  avancer(2 * E.BLOCAGE + 1000);
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(1) });
  T("apres le blocage, le bon code passe", r.s === 200);
  l = lignes("SELECT echecs, bloque_jusqu FROM comptes")[0];
  T("compteur remis a zero", l.echecs === 0 && l.bloque_jusqu === 0 && lignes("SELECT COUNT(*) AS n FROM essais")[0].n === 0);
  /* 60 essais lances d'un coup, le bon code au milieu. */
  const salve = await Promise.all(Array.from({ length: 60 }, (_, i) => appel("POST", "connexion", { pseudo: "Alexandre", code: code(i === 40 ? 1 : 100 + i) })));
  const verifies = salve.filter(x => x.s === 401).length, passes = salve.filter(x => x.s === 200).length;
  T("salve de 60 essais simultanes : 5 verifies au plus, aucun succes", verifies <= 5 && passes === 0 && salve.filter(x => x.s === 429).length >= 55, verifies + " verifies, " + passes + " succes");
  avancer(E.BLOCAGE * 2000);
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(1) });
  T("blocage plafonne a 24 h", r.s === 200);
  /* Les essais sont comptes dans la table essais (2026-11-21), par connexion. */
  await appel("POST", "connexion", { pseudo: "Alexandre", code: code(9) });
  /* La ligne de la connexion (posee la premiere), pas celle du compte : depuis
     le 2026-11-28, le plafond du compte se lit avant toute ecriture. */
  env.DB.brut.exec("UPDATE essais SET n = 30 WHERE rowid = (SELECT MIN(rowid) FROM essais)");
  await appel("POST", "connexion", { pseudo: "Alexandre", code: code(9) });
  l = lignes("SELECT MAX(jusqu) AS bloque_jusqu FROM essais")[0];
  T("meme apres 30 echecs, pas plus de 24 h", l.bloque_jusqu - Date.now() <= 864e5 && l.bloque_jusqu - Date.now() > 864e5 - 5000, String(l.bloque_jusqu - Date.now()));
  avancer(864e5 + 1000);
  await appel("POST", "connexion", { pseudo: "Alexandre", code: code(1) });

  console.log("\nSynchronisation");
  r = await appel("GET", "synchro", undefined, { cookie: cookieA });
  T("lecture : version 1 et la progression", r.s === 200 && r.j.version === 1 && r.j.donnees.progress.solved === 40);
  r = await appel("PUT", "synchro", { version: 1, donnees: { progress: { solved: 52, rating: 990, days: 4, badges: ["a", "b", "c"], rushBest: 9, coordBest: 11 } } }, { cookie: cookieA });
  T("ecriture a la bonne version", r.s === 200 && r.j.version === 2, r.texte);
  l = lignes("SELECT * FROM comptes")[0];
  T("chiffres mis a jour, 12 exercices cette semaine", l.note === 990 && l.resolus === 52 && l.badges === 3 && l.coord === 11 && l.sem_resolus === 12, JSON.stringify([l.note, l.resolus, l.sem_resolus]));
  r = await appel("PUT", "synchro", { version: 1, donnees: { progress: { solved: 1 } } }, { cookie: cookieB });
  T("version perimee : 409 avec l'etat actuel", r.s === 409 && r.j.version === 2 && r.j.donnees.progress.solved === 52, r.texte);
  T("rien n'a ete ecrase", lignes("SELECT resolus FROM comptes")[0].resolus === 52);
  r = await appel("PUT", "synchro", { version: 2, donnees: { progress: { solved: 5000, rating: 99999, days: -4, rushBest: "x", coordBest: 99999 } } }, { cookie: cookieB });
  l = lignes("SELECT * FROM comptes")[0];
  T("valeurs absurdes bornees, saut de la semaine plafonne", l.note === 3500 && l.serie === 0 && l.sprint === 0 && l.coord === 500 && l.sem_resolus === 312, JSON.stringify([l.note, l.serie, l.sprint, l.sem_resolus]));
  avancer(8 * 864e5);
  r = await appel("PUT", "synchro", { version: 3, donnees: { progress: { solved: 5004 } } }, { cookie: cookieB });
  T("nouvelle semaine : le compteur repart", lignes("SELECT sem_resolus FROM comptes")[0].sem_resolus === 4);
  r = await appel("PUT", "synchro", { version: 4, donnees: [1, 2] }, { cookie: cookieA });
  T("progression qui n'est pas un objet refusee", r.s === 413 || r.s === 400);
  r = await appel("PUT", "synchro", { version: 4, donnees: { a: 1 } });
  T("synchro sans session : 401", r.s === 401);

  console.log("\nExport");
  r = await appel("GET", "exporter", undefined, { cookie: cookieA });
  T("export : pseudo, dates, progression", r.s === 200 && r.j.pseudo === "Alexandre" && r.j.progression.progress.solved === 5004 && /^\d{4}-/.test(r.j.cree_le));
  T("export : fichier a telecharger, sans empreinte", /attachment/.test(r.h.get("Content-Disposition")) && !/v1\.p0/.test(r.texte) && !/hash/.test(r.texte));

  console.log("\nChangement de code");
  r = await appel("POST", "code", { ancien: code(9), nouveau: code(5) }, { cookie: cookieA });
  T("ancien code faux : refuse", r.s === 401);
  r = await appel("POST", "code", { ancien: code(1), nouveau: code(5) }, { cookie: cookieA });
  T("changement accepte", r.s === 200, r.texte);
  T("l'appareil qui change reste connecte", (await appel("GET", "etat", undefined, { cookie: cookieA })).s === 200);
  T("les autres appareils sont deconnectes", (await appel("GET", "etat", undefined, { cookie: cookieB })).s === 401);
  T("l'ancien code ne marche plus", (await appel("POST", "connexion", { pseudo: "Alexandre", code: code(1) })).s === 401);
  T("le nouveau marche", (await appel("POST", "connexion", { pseudo: "Alexandre", code: code(5) })).s === 200);

  console.log("\nCode de secours");
  r = await appel("POST", "secours", { pseudo: "Alexandre", secours: "0000-0000-0000-0000", code: code(6) });
  T("mauvais code de secours : 401", r.s === 401);
  for (let i = 0; i < 6; i++) await appel("POST", "connexion", { pseudo: "Alexandre", code: code(9) });
  T("compte bloque par des essais", (await appel("POST", "connexion", { pseudo: "Alexandre", code: code(5) })).s === 429);
  r = await appel("POST", "secours", { pseudo: "alexandre", secours: secours1.toLowerCase().replace(/-/g, " "), code: code(6) });
  T("le code de secours passe, meme bloque, meme mal recopie", r.s === 200 && !!r.cookie && r.j.secours !== secours1, r.texte);
  const secours2 = r.j.secours, cookieC = r.cookie;
  T("toutes les anciennes sessions tombent", (await appel("GET", "etat", undefined, { cookie: cookieA })).s === 401);
  T("le nouveau code marche, le blocage est leve", (await appel("POST", "connexion", { pseudo: "Alexandre", code: code(6) })).s === 200);
  T("le code de secours ne sert qu'une fois", (await appel("POST", "secours", { pseudo: "Alexandre", secours: secours1, code: code(7) })).s === 401);
  r = await appel("POST", "secours-nouveau", { code: code(6) }, { cookie: cookieC });
  T("nouveau code de secours avec le code", r.s === 200 && r.j.secours !== secours2);
  T("l'ancien code de secours est perime", (await appel("POST", "secours", { pseudo: "Alexandre", secours: secours2, code: code(7) })).s === 401);
  T("le code est reste le meme", (await appel("POST", "connexion", { pseudo: "Alexandre", code: code(6) })).s === 200);

  console.log("\nAjout d'un appareil");
  r = await appel("POST", "lien", {}, { cookie: cookieC });
  T("code de 6 caracteres, 10 minutes", r.s === 200 && /^[A-HJKMNP-Z2-9]{6}$/.test(r.j.code) && r.j.expire - Date.now() <= E.DUREE_LIEN, r.texte);
  const lien1 = r.j.code;
  T("le code n'est pas en clair dans la base", !JSON.stringify(lignes("SELECT * FROM liens_appareil")).includes(lien1));
  T("sans session, pas de lien", (await appel("POST", "lien", {})).s === 401);
  T("mauvais code de lien : 401", (await appel("POST", "lien-connexion", { pseudo: "Alexandre", code: "AAAAAA" })).s === 401);
  r = await appel("POST", "lien-connexion", { pseudo: "alexandre", code: lien1.toLowerCase() });
  T("le nouvel appareil se connecte", r.s === 200 && !!r.cookie && r.j.pseudo === "Alexandre", r.texte);
  T("sa session marche", (await appel("GET", "etat", undefined, { cookie: r.cookie })).s === 200);
  T("le lien ne sert qu'une fois", (await appel("POST", "lien-connexion", { pseudo: "Alexandre", code: lien1 })).s === 401);
  r = await appel("POST", "lien", {}, { cookie: cookieC });
  for (let i = 0; i < 5; i++) await appel("POST", "lien-connexion", { pseudo: "Alexandre", code: "BBBBB" + "23456"[i] });
  T("5 essais rates tuent le lien", (await appel("POST", "lien-connexion", { pseudo: "Alexandre", code: r.j.code })).s === 401);
  r = await appel("POST", "lien", {}, { cookie: cookieC });
  avancer(E.DUREE_LIEN + 1000);
  T("lien perime apres 10 minutes", (await appel("POST", "lien-connexion", { pseudo: "Alexandre", code: r.j.code })).s === 401);
  r = await appel("POST", "lien", {}, { cookie: cookieC });
  const deux = await Promise.all([1, 2].map(() => appel("POST", "lien-connexion", { pseudo: "Alexandre", code: r.j.code })));
  T("deux appareils, un seul lien : un seul entre", deux.filter(x => x.s === 200).length === 1);

  console.log("\nSessions");
  for (let i = 0; i < 14; i++) { avancer(1000); await appel("POST", "connexion", { pseudo: "Alexandre", code: code(6) }); }
  T("10 sessions au plus par compte", lignes("SELECT COUNT(*) AS n FROM jetons")[0].n === 10, String(lignes("SELECT COUNT(*) AS n FROM jetons")[0].n));
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(6) });
  const cookieD = r.cookie;
  r = await appel("POST", "deconnexion", {}, { cookie: cookieD });
  T("deconnexion : cookie efface", r.s === 200 && /Max-Age=0/.test(r.sc));
  T("le jeton ne vaut plus rien", (await appel("GET", "etat", undefined, { cookie: cookieD })).s === 401);
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(6) });
  const cookieE = r.cookie;
  avancer(E.DUREE_JETON + 864e5);
  T("session inutilisee 6 mois : expiree", (await appel("GET", "etat", undefined, { cookie: cookieE })).s === 401);

  console.log("\nSecret hors de la base (POIVRE)");
  env.POIVRE = "un-secret-du-projet";
  r = await appel("POST", "connexion", { pseudo: "Alexandre", code: code(6) });
  T("le compte cree sans secret se connecte encore", r.s === 200);
  T("son empreinte est refaite avec le secret", /^v1\.p1\./.test(lignes("SELECT pin_hash FROM comptes")[0].pin_hash));
  const cookieF = r.cookie;
  delete env.POIVRE;
  T("sans le secret, la base seule ne permet plus de verifier", (await appel("POST", "connexion", { pseudo: "Alexandre", code: code(6) })).s === 401);
  env.POIVRE = "un-secret-du-projet";
  T("avec le secret, oui", (await appel("POST", "connexion", { pseudo: "Alexandre", code: code(6) })).s === 200);
  r = await appel("POST", "secours-nouveau", { code: code(6) }, { cookie: cookieF });
  const secours3 = r.j.secours;

  console.log("\nSuppression");
  r = await appel("POST", "supprimer", { code: code(9) }, { cookie: cookieF });
  T("suppression sans le bon code : refusee", r.s === 401 && lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === 1);
  await appel("POST", "lien", {}, { cookie: cookieF });
  r = await appel("POST", "supprimer", { code: code(6) }, { cookie: cookieF });
  T("suppression avec le code", r.s === 200 && /Max-Age=0/.test(r.sc), r.texte);
  T("plus rien en base : compte, sessions, liens", ["comptes", "jetons", "liens_appareil"].every(t => lignes("SELECT COUNT(*) AS n FROM " + t)[0].n === 0));
  T("la session ne marche plus", (await appel("GET", "etat", undefined, { cookie: cookieF })).s === 401);
  T("le code de secours ne ressuscite rien", (await appel("POST", "secours", { pseudo: "Alexandre", secours: secours3, code: code(7) })).s === 401);
  /* Reserve 30 jours (2026-11-21) : voir check_compte_securite.js. */
  r = await appel("POST", "pseudo", { pseudo: "Alexandre" });
  T("le pseudo du compte supprime reste reserve", r.j.libre === false && r.j.raison === "pris", r.texte);

  console.log("\nEffacement apres deux ans");
  r = await appel("POST", "creer", { pseudo: "Dormeur", code: code(1) });
  const cookieG = r.cookie;
  r = await appel("POST", "creer", { pseudo: "Actif", code: code(1) });
  const cookieH = r.cookie;
  avancer(E.INACTIF - 30 * 864e5);
  r = await appel("POST", "connexion", { pseudo: "Actif", code: code(1) });
  T("un compte actif se reconnecte apres 23 mois", r.s === 200);
  avancer(60 * 864e5);
  await E.nettoyer(env, Date.now());
  const restants = lignes("SELECT pseudo FROM comptes").map(x => x.pseudo);
  T("le compte inactif depuis deux ans est efface, l'actif reste", restants.length === 1 && restants[0] === "Actif", restants.join(","));
  T("ses sessions aussi", lignes("SELECT COUNT(*) AS n FROM jetons j LEFT JOIN comptes c ON c.id = j.compte_id WHERE c.id IS NULL")[0].n === 0);
  T("le menage se fait a la creation d'un compte", (await appel("POST", "creer", { pseudo: "Dormeur", code: code(2) })).s === 201);

  console.log("\nGarde-fous");
  env = { DB: fausseD1() };
  /* Depuis le 2026-11-28, les creations reussies se comptent dans la table
     creations (une ligne pour l'heure, une pour le jour). */
  { const k = E.creationsCles(Date.now()); env.DB.brut.prepare("INSERT INTO creations (empreinte, jour, n) VALUES (?, ?, ?)").run(k.h, k.jour, E.CREATIONS_PAR_HEURE); }
  r = await appel("POST", "creer", { pseudo: "Suivant", code: code(1) });
  T("trop de creations dans l'heure : 429", r.s === 429 && r.j.erreur === "plus_tard", r.texte);
  avancer(3700e3);
  T("une heure plus tard, ca repart", (await appel("POST", "creer", { pseudo: "Suivant", code: code(1) })).s === 201);
  env = { DB: { prepare() { throw new Error("secret interne : table comptes introuvable"); }, batch() { throw new Error("x"); } } };
  r = await appel("POST", "pseudo", { pseudo: "Alexandre" });
  T("une panne ne laisse rien fuir", r.s === 500 && r.texte === '{"erreur":"serveur"}', r.texte);
  env = {};
  T("sans base : 503", (await appel("POST", "pseudo", { pseudo: "Alexandre" })).s === 503);

  console.log("\nChangement de pseudo");
  {
    env = { DB: fausseD1() };
    /* Le navigateur etire le code avec le pseudo pour sel : ici, un code par pseudo. */
    let r = await appel("POST", "creer", { pseudo: "Avant", code: code(11) });
    const cA = r.cookie, secoursA = r.j.secours;
    const cAutre = (await appel("POST", "creer", { pseudo: "Voisin", code: code(12) })).cookie;
    r = await appel("POST", "connexion", { pseudo: "Avant", code: code(11) });
    const cA2 = r.cookie;
    T("sans session : 401", (await appel("POST", "pseudo-changer", { pseudo: "Apres", ancien: code(11), nouveau: code(21) })).s === 401);
    T("mauvais code : refuse", (await appel("POST", "pseudo-changer", { pseudo: "Apres", ancien: code(99), nouveau: code(21) }, { cookie: cA })).s === 401);
    T("pseudo interdit : refuse", (await appel("POST", "pseudo-changer", { pseudo: "Admin", ancien: code(11), nouveau: code(21) }, { cookie: cA })).s === 400);
    r = await appel("POST", "pseudo-changer", { pseudo: "voisin", ancien: code(11), nouveau: code(21) }, { cookie: cA });
    T("pseudo deja pris : 409", r.s === 409 && r.j.raison === "pris", r.texte);
    T("nouveau code non etire : refuse", (await appel("POST", "pseudo-changer", { pseudo: "Apres", ancien: code(11), nouveau: "123456" }, { cookie: cA })).s === 400);
    r = await appel("POST", "pseudo-changer", { pseudo: "Apres", ancien: code(11), nouveau: code(21) }, { cookie: cA });
    T("changement accepte", r.s === 200 && r.j.pseudo === "Apres", r.texte);
    T("la session reste ouverte, sous le nouveau pseudo", (await appel("GET", "etat", undefined, { cookie: cA })).j.pseudo === "Apres");
    T("l'autre appareil reste connecte et apprend le nouveau pseudo par la synchronisation", (await appel("GET", "synchro", undefined, { cookie: cA2 })).j.pseudo === "Apres");
    T("l'ancien pseudo ne permet plus de se connecter", (await appel("POST", "connexion", { pseudo: "Avant", code: code(11) })).s === 401);
    T("le nouveau pseudo, avec le code etire pour lui, oui", (await appel("POST", "connexion", { pseudo: "apres", code: code(21) })).s === 200);
    T("l'ancien pseudo reste reserve : pris pour les autres, libre pour son ancien proprietaire", (await appel("POST", "pseudo", { pseudo: "Avant" })).j.libre === false && (await appel("POST", "pseudo", { pseudo: "Avant" }, { cookie: cA })).j.libre === true);
    T("le voisin n'a pas bouge", (await appel("GET", "etat", undefined, { cookie: cAutre })).j.pseudo === "Voisin");
    r = await appel("POST", "pseudo-changer", { pseudo: "Encore", ancien: code(21), nouveau: code(22) }, { cookie: cA });
    T("second changement dans la semaine : refuse", r.s === 429 && r.j.erreur === "pseudo_recent" && r.j.attendre > 6 * 86400 && r.j.attendre <= 7 * 86400, r.texte);
    T("le pseudo n'a pas bouge", (await appel("GET", "etat", undefined, { cookie: cA })).j.pseudo === "Apres" && (await appel("POST", "connexion", { pseudo: "Apres", code: code(21) })).s === 200);
    const salvePseudo = await Promise.all(["Un_A", "Un_B", "Un_C"].map(p => appel("POST", "pseudo-changer", { pseudo: p, ancien: code(12), nouveau: code(13) }, { cookie: cAutre })));
    T("trois changements simultanes : un seul passe", salvePseudo.filter(x => x.s === 200).length === 1, salvePseudo.map(x => x.s).join());
    avancer(7 * 864e5 + 60000);
    r = await appel("POST", "pseudo-changer", { pseudo: "APRÈS", ancien: code(21), nouveau: code(21) }, { cookie: cA });
    T("changer seulement la casse ou un accent de son propre pseudo : accepte", r.s === 200 && r.j.pseudo === "APRÈS", r.texte);
    r = await appel("POST", "secours", { pseudo: "Après", secours: secoursA, code: code(31) });
    T("le code de secours marche toujours apres le changement", r.s === 200);
  }

  console.log("\nMini-enquetes");
  {
    env = { DB: fausseD1() };
    const cA = (await appel("POST", "creer", { pseudo: "Avis", code: code(1) })).cookie;
    const cB = (await appel("POST", "creer", { pseudo: "Autre", code: code(1) })).cookie;
    T("sans session : 401", (await appel("GET", "enquete")).s === 401 && (await appel("POST", "enquete", { question: "site", note: 4 })).s === 401);
    let r = await appel("GET", "enquete", undefined, { cookie: cA });
    T("jamais repondu : une enquete est possible", r.s === 200 && r.j.possible === true && Object.keys(r.j.dernieres).length === 0);
    for (const mauvais of [{ question: "autre" }, { question: "site; DROP TABLE comptes" }, { note: 0 }, { note: 6 }, { note: 3.5 }, { note: "4" }, { commentaire: 12 }, { commentaire: "x".repeat(501) }])
      T("reponse mal formee refusee : " + JSON.stringify(mauvais).slice(0, 50), (await appel("POST", "enquete", Object.assign({ question: "site", note: 4 }, mauvais), { cookie: cA })).s === 400);
    r = await appel("POST", "enquete", { question: "site", note: 5, commentaire: "  Super site,\u0007 <b>merci</b> !  ", langue: "fr" }, { cookie: cA });
    T("reponse acceptee", r.s === 201, r.texte);
    let l = lignes("SELECT * FROM enquetes")[0];
    T("gardee telle quelle, sans caractere de controle, liee au compte", l.question === "site" && l.note === 5 && l.commentaire === "Super site, <b>merci</b> !" && l.langue === "fr" && l.compte_id > 0, JSON.stringify(l));
    T("ni adresse IP ni appareil dans la table", !Object.keys(l).some(k => /ip|agent|appareil/i.test(k)));
    T("une seconde reponse dans la foulee : refusee", (await appel("POST", "enquete", { question: "interface", note: 3 }, { cookie: cA })).s === 429);
    const deux = await Promise.all([1, 2, 3].map(() => appel("POST", "enquete", { question: "interface", note: 3 }, { cookie: cB })));
    T("trois reponses simultanees : une seule passe", deux.filter(x => x.s === 201).length === 1);
    r = await appel("GET", "enquete", undefined, { cookie: cA });
    T("juste apres : plus d'enquete possible, la question faite est connue", r.j.possible === false && r.j.dernieres.site > 0);
    avancer(26 * 864e5);
    r = await appel("GET", "enquete", undefined, { cookie: cA });
    T("26 jours plus tard : de nouveau possible", r.j.possible === true && r.j.dernieres.site > 0);
    T("reponse sans commentaire acceptee", (await appel("POST", "enquete", { question: "exercices", note: 2 }, { cookie: cA })).s === 201 && lignes("SELECT commentaire FROM enquetes WHERE question = 'exercices'")[0].commentaire === null);
    r = await appel("GET", "exporter", undefined, { cookie: cA });
    T("l'export contient ses reponses, pas celles des autres", r.j.reponses_aux_enquetes.length === 2 && r.j.reponses_aux_enquetes.every(x => x.question !== "interface"));
    T("les tableaux des joueurs et les defis n'en disent rien", !/Super site/.test(JSON.stringify((await appel("GET", "defis", undefined, { cookie: cB })).j)));
    T("supprimer son compte efface ses reponses", (await appel("POST", "supprimer", { code: code(1) }, { cookie: cA })).s === 200 && lignes("SELECT COUNT(*) AS n FROM enquetes WHERE question IN ('site', 'exercices')")[0].n === 0 && lignes("SELECT COUNT(*) AS n FROM enquetes")[0].n === 1);
    env = { DB: fausseD1() };
    env.DB.brut.exec("DROP TABLE enquetes");
    r = await appel("POST", "creer", { pseudo: "Avant", code: code(1) });
    T("sans la table enquetes : creation, export et suppression marchent encore", r.s === 201 && (await appel("GET", "exporter", undefined, { cookie: r.cookie })).s === 200 && (await appel("POST", "supprimer", { code: code(1) }, { cookie: r.cookie })).s === 200);
  }

  console.log("\nDefis entre membres");
  {
    env = { DB: fausseD1() };
    const ouvrir = async p => (await appel("POST", "creer", { pseudo: p, code: code(1) })).cookie;
    const cA = await ouvrir("Anna"), cB = await ouvrir("Boris"), cC = await ouvrir("Chloe");
    const EXOS = "000a000b000c000d000e", envoi = (a, o) => Object.assign({ a, exos: EXOS, r: "22102", t: 95 }, o || {});
    const liste = async c => (await appel("GET", "defis", undefined, { cookie: c })).j;
    T("sans session : 401", (await appel("GET", "defis")).s === 401 && (await appel("POST", "defi-envoyer", envoi("Boris"))).s === 401);
    T("membre inconnu : 404", (await appel("POST", "defi-envoyer", envoi("Personne"), { cookie: cA })).s === 404);
    T("se defier soi-meme : refuse", (await appel("POST", "defi-envoyer", envoi("anna"), { cookie: cA })).s === 400);
    for (const mauvais of [{ exos: "abc" }, { exos: EXOS + "<b>" }, { r: "22302" }, { r: "2210" }, { t: -1 }, { t: 99999 }, { t: "95" }])
      T("envoi mal forme refuse : " + JSON.stringify(mauvais), (await appel("POST", "defi-envoyer", envoi("Boris", mauvais), { cookie: cA })).s === 400);
    let r = await appel("POST", "defi-envoyer", envoi("boris"), { cookie: cA });
    T("Anna defie Boris", r.s === 201 && Number.isInteger(r.j.id) && r.j.a === "Boris", r.texte);
    const id1 = r.j.id;
    let lb = await liste(cB), la = await liste(cA);
    T("Boris le trouve dans ses defis recus, avec le resultat a battre", lb.recus.length === 1 && lb.recus[0].p === "Anna" && lb.recus[0].r1 === "22102" && lb.recus[0].t1 === 95 && lb.recus[0].exos === EXOS && lb.recus[0].r2 === null && lb.envoyes.length === 0);
    T("Anna le voit dans ses defis envoyes", la.envoyes.length === 1 && la.envoyes[0].p === "Boris" && la.recus.length === 0);
    T("Chloe ne voit rien", (await liste(cC)).recus.length === 0 && (await liste(cC)).envoyes.length === 0);
    T("la liste ne porte que pseudo, exercices, scores et dates", Object.keys(lb.recus[0]).sort().join() === "cree,exos,id,p,r1,r2,repondu,t1,t2");
    T("un tiers ne peut pas repondre", (await appel("POST", "defi-repondre", { id: id1, r: "22222", t: 10 }, { cookie: cC })).s === 404);
    T("l'auteur ne peut pas repondre a son propre defi", (await appel("POST", "defi-repondre", { id: id1, r: "22222", t: 10 }, { cookie: cA })).s === 404);
    T("reponse mal formee refusee", (await appel("POST", "defi-repondre", { id: id1, r: "9", t: 10 }, { cookie: cB })).s === 400);
    T("Boris repond", (await appel("POST", "defi-repondre", { id: id1, r: "22220", t: 120 }, { cookie: cB })).s === 200);
    T("une seule reponse par defi", (await appel("POST", "defi-repondre", { id: id1, r: "22222", t: 5 }, { cookie: cB })).s === 404);
    la = await liste(cA);
    T("Anna voit la reponse de Boris", la.envoyes[0].r2 === "22220" && la.envoyes[0].t2 === 120 && la.envoyes[0].repondu > 0);
    for (let i = 0; i < 3; i++) r = await appel("POST", "defi-envoyer", envoi("Boris"), { cookie: cA });
    T("trois defis en attente vers le meme membre : acceptes", r.s === 201);
    T("le quatrieme est refuse", (await appel("POST", "defi-envoyer", envoi("Boris"), { cookie: cA })).s === 429);
    const salve = await Promise.all(Array.from({ length: 10 }, () => appel("POST", "defi-envoyer", envoi("Anna"), { cookie: cC })));
    T("dix envois simultanes : trois passent", salve.filter(x => x.s === 201).length === 3 && salve.filter(x => x.s === 429).length === 7);
    const ids = n => lignes("SELECT id FROM comptes WHERE pseudo = ?", n)[0].id;
    const ins = env.DB.brut.prepare("INSERT INTO defis (de, a, exos, r1, t1, cree, r2) VALUES (?, ?, ?, '22222', 10, ?, ?)");
    env.DB.brut.exec("DELETE FROM defis WHERE a = " + ids("Chloe"));
    for (let i = 0; i < 30; i++) ins.run(ids("Boris"), ids("Chloe"), EXOS, Date.now() - 2 * 864e5, null);
    T("boite pleine (30 en attente) : envoi refuse", (await appel("POST", "defi-envoyer", envoi("Chloe"), { cookie: cA })).s === 429);
    env.DB.brut.exec("DELETE FROM defis WHERE a = " + ids("Chloe"));
    for (let i = 0; i < 16; i++) ins.run(ids("Anna"), ids("Boris"), EXOS, Date.now(), "22222");
    T("20 envois dans la journee : le suivant est refuse", (await appel("POST", "defi-envoyer", envoi("Chloe"), { cookie: cA })).s === 429, String(lignes("SELECT COUNT(*) AS n FROM defis WHERE de = ?", ids("Anna"))[0].n));
    avancer(864e5 + 1000);
    r = await appel("POST", "defi-envoyer", envoi("Chloe"), { cookie: cA });
    T("le lendemain, ca repart", r.s === 201);
    const id2 = r.j.id;
    T("un tiers ne peut pas effacer un defi", (await appel("POST", "defi-supprimer", { id: id2 }, { cookie: cB })).s === 404);
    T("le destinataire peut effacer un defi recu", (await appel("POST", "defi-supprimer", { id: id2 }, { cookie: cC })).s === 200 && (await liste(cA)).envoyes.every(x => x.id !== id2));
    r = await appel("POST", "defi-envoyer", envoi("Chloe"), { cookie: cA });
    T("l'auteur peut retirer un defi envoye", (await appel("POST", "defi-supprimer", { id: r.j.id }, { cookie: cA })).s === 200 && (await liste(cC)).recus.length === 0);
    /* Ne plus recevoir de defis d'un joueur. */
    {
      const cD = await ouvrir("Dora"), cE = await ouvrir("Emil");
      const envoiE = () => appel("POST", "defi-envoyer", envoi("Dora"), { cookie: cE });
      const d1 = (await envoiE()).j.id; await envoiE();
      T("bloquer sans session, ou un defi qui n'est pas pour soi : refuse", (await appel("POST", "defi-bloquer", { id: d1 })).s === 401 && (await appel("POST", "defi-bloquer", { id: d1 }, { cookie: cB })).s === 404 && (await appel("POST", "defi-bloquer", { id: d1 }, { cookie: cE })).s === 404);
      r = await appel("POST", "defi-bloquer", { id: d1 }, { cookie: cD });
      T("Dora bloque Emil a partir d'un defi recu", r.s === 200, r.texte);
      let ld = await liste(cD);
      T("ses defis en attente disparaissent, il figure parmi les joueurs bloques", ld.recus.length === 0 && ld.bloques.join() === "Emil", JSON.stringify(ld));
      r = await envoiE();
      T("les envois suivants d'Emil sont refuses, sans lui dire pourquoi", r.s === 429 && r.j.erreur === "trop" && (await liste(cD)).recus.length === 0, r.texte);
      T("Emil ne voit nulle part qu'il est bloque", !JSON.stringify(await liste(cE)).includes("Dora") || (await liste(cE)).bloques.length === 0);
      T("les autres joueurs peuvent toujours defier Dora", (await appel("POST", "defi-envoyer", envoi("Dora"), { cookie: cB })).s === 201);
      T("Dora peut toujours defier Emil", (await appel("POST", "defi-envoyer", envoi("Emil"), { cookie: cD })).s === 201);
      T("bloquer deux fois le meme joueur ne casse rien", (await appel("POST", "defi-bloquer", { id: (await liste(cD)).recus[0].id }, { cookie: cD })).s === 200 && (await liste(cD)).bloques.sort().join() === "Boris,Emil");
      r = await appel("GET", "exporter", undefined, { cookie: cD });
      T("l'export liste les joueurs bloques", r.j.joueurs_bloques.sort().join() === "Boris,Emil");
      T("debloquer : Emil peut de nouveau envoyer", (await appel("POST", "defi-debloquer", { pseudo: "emil" }, { cookie: cD })).s === 200 && (await envoiE()).s === 201 && (await liste(cD)).bloques.join() === "Boris");
      T("supprimer son compte efface ses blocages, dans les deux sens", (await appel("POST", "supprimer", { code: code(1) }, { cookie: cD })).s === 200 && lignes("SELECT COUNT(*) AS n FROM blocages")[0].n === 0);
    }
    T("la liste est plafonnee a 30", (await liste(cA)).envoyes.length <= 30);
    r = await appel("GET", "exporter", undefined, { cookie: cB });
    T("l'export contient les defis du compte, avec les pseudos", r.j.defis_entre_membres.length > 0 && r.j.defis_entre_membres.every(x => x.de === "Anna" || x.a === "Anna" || x.de === "Boris" || x.a === "Boris"));
    ins.run(ids("Boris"), ids("Chloe"), EXOS, Date.now() - 61 * 864e5, null);
    await E.nettoyer(env, Date.now());
    T("un defi de plus de 60 jours est efface", lignes("SELECT COUNT(*) AS n FROM defis WHERE cree < ?", Date.now() - 60 * 864e5)[0].n === 0);
    T("supprimer son compte efface ses defis, recus et envoyes", (await appel("POST", "supprimer", { code: code(1) }, { cookie: cA })).s === 200 && lignes("SELECT COUNT(*) AS n FROM defis WHERE de = ? OR a = ?", 1, 1)[0].n === 0 && (await liste(cB)).recus.length === 0);
    /* Une base ou la table defis n'existe pas encore (code publie avant le SQL). */
    env = { DB: fausseD1() };
    env.DB.brut.exec("DROP TABLE defis");
    r = await appel("POST", "creer", { pseudo: "Avant", code: code(1) });
    T("sans la table defis : la creation de compte marche encore", r.s === 201);
    T("sans la table defis : la liste echoue proprement", (await appel("GET", "defis", undefined, { cookie: r.cookie })).s === 500);
    T("sans la table defis : l'export et la suppression marchent encore", (await appel("GET", "exporter", undefined, { cookie: r.cookie })).s === 200 && (await appel("POST", "supprimer", { code: code(1) }, { cookie: r.cookie })).s === 200);
  }

  console.log("\nCreations de compte par appareil");
  {
    /* Deux comptes au plus par appareil sur 30 jours (2026-11-18), comptes
       dans un cookie signe. Un frein, pas un mur : sans cookie, on repart de zero. */
    env = { DB: fausseD1(), POIVRE: "secret-de-test" };
    const marque = r => (r.sc.match(/__Secure-c64n=[^;]+/) || [""])[0];
    let r = await appel("POST", "creer", { pseudo: "Premier", code: code(1) });
    const m1 = marque(r);
    T("la creation pose le cookie de l'appareil, ferme au script et limite a /api/compte/", r.s === 201 && /^__Secure-c64n=\d+\.[A-Za-z0-9_-]{43}$/.test(m1) && /__Secure-c64n=[^,]*Path=\/api\/compte\/; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict/.test(r.sc), r.sc);
    T("le cookie de session est toujours pose", /__Secure-c64=[A-Za-z0-9_-]{43};/.test(r.sc));
    T("le cookie de l'appareil ne contient ni pseudo ni identifiant de compte", !/Premier|premier/.test(m1) && m1.split("=")[1].split(".").length === 2);
    r = await appel("POST", "creer", { pseudo: "Deuxieme", code: code(2) }, { cookie: m1 });
    const m2 = marque(r);
    T("deuxieme compte du meme appareil : accepte", r.s === 201 && m2.split("=")[1].split(".").length === 3, m2);
    r = await appel("POST", "creer", { pseudo: "Troisieme", code: code(3) }, { cookie: m2 });
    T("troisieme compte du meme appareil : refuse, avec le delai", r.s === 429 && r.j.erreur === "appareil" && r.j.attendre > 29 * 86400 && r.j.attendre <= 30 * 86400, r.texte);
    T("le compte refuse n'existe pas", lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === 2);
    T("la connexion a un compte existant n'est pas touchee", (await appel("POST", "connexion", { pseudo: "Premier", code: code(1) }, { cookie: m2 })).s === 200);
    /* Cookie trafique : ignore, on ne peut pas le fabriquer. */
    const faux = "__Secure-c64n=" + m2.split("=")[1].split(".").slice(0, 2).join(".") + "." + "A".repeat(43);
    r = await appel("POST", "creer", { pseudo: "Trafique", code: code(4) }, { cookie: faux });
    T("cookie a la signature fausse : traite comme absent", r.s === 201 && marque(r).split("=")[1].split(".").length === 2);
    const vide = "__Secure-c64n=" + m1.split("=")[1].split(".")[1];
    T("cookie mal forme : pas de plantage", (await appel("POST", "creer", { pseudo: "Malforme", code: code(5) }, { cookie: vide })).s === 201);
    /* Trente jours plus tard, la place est rendue. */
    avancer(E.APPAREIL_DUREE + 60000);
    r = await appel("POST", "creer", { pseudo: "PlusTard", code: code(6) }, { cookie: m2 });
    T("30 jours apres : de nouveau possible", r.s === 201 && marque(r).split("=")[1].split(".").length === 2, r.texte);
    avancer(-(E.APPAREIL_DUREE + 60000));
    /* Sans secret POIVRE (essai local) : meme comportement. */
    env = { DB: fausseD1() };
    r = await appel("POST", "creer", { pseudo: "SansSel", code: code(1) });
    r = await appel("POST", "creer", { pseudo: "SansSel2", code: code(2) }, { cookie: marque(r) });
    T("sans secret : la limite tient aussi", (await appel("POST", "creer", { pseudo: "SansSel3", code: code(3) }, { cookie: marque(r) })).s === 429);
  }

  console.log("\nCreations de compte par connexion");
  {
    /* 20 creations par jour et par connexion (2026-11-18) : un script ne peut
       plus saturer a lui seul le plafond global. L'adresse n'est pas gardee. */
    env = { DB: fausseD1(), POIVRE: "secret-de-test" };
    const creerDepuis = async (adresse, pseudo) => {
      const h = { Origin: "https://chang64.com", "Content-Type": "application/json" };
      if (adresse) h["CF-Connecting-IP"] = adresse;
      const rep = await mod.onRequest({ request: new Request("https://chang64.com/api/compte/creer", { method: "POST", headers: h, body: JSON.stringify({ pseudo, code: code(1) }) }), env, params: { route: ["creer"] } });
      let j = null; try { j = JSON.parse(await rep.text()); } catch (e) {}
      return { s: rep.status, j };
    };
    let dernier = null;
    for (let i = 1; i <= E.CREATIONS_PAR_ADRESSE; i++) dernier = await creerDepuis("203.0.113.7", "Classe" + i);
    T("vingt creations depuis la meme connexion : acceptees", dernier.s === 201 && lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === E.CREATIONS_PAR_ADRESSE);
    const refus = await creerDepuis("203.0.113.7", "DeTrop");
    T("la vingt et unieme : refusee, sans compte cree", refus.s === 429 && refus.j.erreur === "adresse" && lignes("SELECT COUNT(*) AS n FROM comptes")[0].n === E.CREATIONS_PAR_ADRESSE, JSON.stringify(refus));
    T("une autre connexion n'est pas touchee", (await creerDepuis("198.51.100.4", "Ailleurs")).s === 201);
    T("sans adresse (essai local) : pas de plafond par connexion", (await creerDepuis("", "SansAdresse")).s === 201);
    const garde = lignes("SELECT empreinte, jour, n FROM creations WHERE empreinte NOT LIKE '#%' ORDER BY n DESC");
    T("a cote : les deux compteurs globaux, de l'heure et du jour", lignes("SELECT empreinte, n FROM creations WHERE empreinte LIKE '#%' ORDER BY empreinte").map(x => x.empreinte.replace(/\d+/, "") + "=" + x.n).join() === "#heure-=22,#jour=22", JSON.stringify(lignes("SELECT empreinte, n FROM creations WHERE empreinte LIKE '#%'")));
    T("en base : une empreinte et un compteur, jamais l'adresse", garde.length === 2 && garde[0].n === E.CREATIONS_PAR_ADRESSE && garde.every(x => /^[A-Za-z0-9_-]{22}$/.test(x.empreinte) && /^\d{4}-\d{2}-\d{2}$/.test(x.jour)) && !/203\.0\.113|198\.51\.100/.test(JSON.stringify(garde)), JSON.stringify(garde));
    T("l'adresse n'apparait nulle part dans la base", !/203\.0\.113\.7/.test(JSON.stringify(lignes("SELECT * FROM comptes")) + JSON.stringify(lignes("SELECT * FROM jetons"))));
    /* Le lendemain : l'empreinte change, le compteur repart, les lignes de la veille sont effacees. */
    avancer(86400e3);
    T("le lendemain : de nouveau possible", (await creerDepuis("203.0.113.7", "Lendemain")).s === 201);
    const apres = lignes("SELECT empreinte, jour, n FROM creations WHERE empreinte NOT LIKE '#%'");
    T("les compteurs de la veille sont effaces, l'empreinte du jour est differente", apres.length === 1 && apres[0].n === 1 && apres[0].empreinte !== garde[0].empreinte, JSON.stringify(apres));
    avancer(-86400e3);
    /* Sans la table (code publie avant sa creation) : la creation marche. */
    env.DB.brut.exec("DROP TABLE creations");
    T("sans la table creations : la creation de compte marche encore", (await creerDepuis("203.0.113.7", "SansTable")).s === 201);
  }

  console.log("\nAmis");
  {
    env = { DB: fausseD1() };
    const creer = async (p, n, prog) => (await appel("POST", "creer", { pseudo: p, code: code(n), donnees: { progress: prog } })).cookie;
    const cA = await creer("Anna", 1, { solved: 40, rating: 1000, days: 2, badges: ["a"], rushBest: 5 });
    const cB = await creer("Boris", 2, { solved: 80, rating: 1200, days: 6, badges: ["a", "b"], rushBest: 9 });
    const cC = await creer("Chloe", 3, { solved: 10, rating: 900, days: 1, badges: [], rushBest: 0 });
    let r = await appel("GET", "amis", undefined, { cookie: cA });
    T("liste vide au depart, avec ses propres chiffres", r.s === 200 && r.j.amis.length === 0 && r.j.moi.p === "Anna" && r.j.moi.n === 1000 && r.j.moi.r === 40, r.texte);
    T("sans session : refuse", (await appel("GET", "amis")).s === 401 && (await appel("POST", "ami-ajouter", { pseudo: "Boris" })).s === 401 && (await appel("POST", "ami-retirer", { pseudo: "Boris" })).s === 401);
    T("autre origine : refuse", (await appel("POST", "ami-ajouter", { pseudo: "Boris" }, { cookie: cA, origine: "https://mechant.example" })).s === 403);
    /* Demandes d'amis (2026-11-19) : « ajouter » envoie une demande ; l'autre
       accepte ou refuse ; accepter rend les deux amis d'un coup. */
    const amisDe = async c => (await appel("GET", "amis", undefined, { cookie: c })).j;
    r = await appel("POST", "ami-ajouter", { pseudo: "bORIS" }, { cookie: cA });
    T("demander un joueur en ami par son pseudo, casse indifferente", r.s === 202 && r.j.pseudo === "Boris" && r.j.etat === "demande", r.texte);
    T("demander deux fois : une seule demande, pas encore d'ami", (await appel("POST", "ami-ajouter", { pseudo: "Boris" }, { cookie: cA })).s === 202 && lignes("SELECT COUNT(*) AS n FROM demandes_amis")[0].n === 1 && lignes("SELECT COUNT(*) AS n FROM amis")[0].n === 0);
    T("s'ajouter soi-meme : refuse", (await appel("POST", "ami-ajouter", { pseudo: "Anna" }, { cookie: cA })).s === 400);
    T("pseudo inconnu ou invalide : 404", (await appel("POST", "ami-ajouter", { pseudo: "Personne" }, { cookie: cA })).s === 404 && (await appel("POST", "ami-ajouter", { pseudo: "<b>" }, { cookie: cA })).s === 404 && (await appel("POST", "ami-ajouter", {}, { cookie: cA })).s === 404);
    T("celui qui demande voit sa demande envoyee, celui qui recoit la voit arriver", (await amisDe(cA)).envoyees.join() === "Boris" && (await amisDe(cA)).demandes.length === 0 && (await amisDe(cB)).demandes.join() === "Anna" && (await amisDe(cB)).amis.length === 0);
    T("un tiers ne voit rien de la demande", (await amisDe(cC)).demandes.length === 0 && (await amisDe(cC)).envoyees.length === 0);
    T("accepter sans demande recue : 404", (await appel("POST", "ami-accepter", { pseudo: "Chloe" }, { cookie: cB })).s === 404 && (await appel("POST", "ami-accepter", { pseudo: "Boris" }, { cookie: cA })).s === 404);
    T("accepter, refuser : sans session ou d'une autre origine, refuse", (await appel("POST", "ami-accepter", { pseudo: "Anna" })).s === 401 && (await appel("POST", "ami-refuser", { pseudo: "Anna" })).s === 401 && (await appel("POST", "ami-accepter", { pseudo: "Anna" }, { cookie: cB, origine: "https://mechant.example" })).s === 403);
    r = await appel("POST", "ami-accepter", { pseudo: "anna" }, { cookie: cB });
    T("accepter : les deux sont amis d'un coup, la demande disparait", r.s === 201 && r.j.etat === "amis" && (await amisDe(cA)).amis.find(x => x.p === "Boris").m === 1 && (await amisDe(cB)).amis.find(x => x.p === "Anna").m === 1 && lignes("SELECT COUNT(*) AS n FROM demandes_amis")[0].n === 0 && (await amisDe(cA)).envoyees.length === 0);
    T("redemander un ami deja ami : rien ne change", (await appel("POST", "ami-ajouter", { pseudo: "Boris" }, { cookie: cA })).s === 201 && lignes("SELECT COUNT(*) AS n FROM amis")[0].n === 2 && lignes("SELECT COUNT(*) AS n FROM demandes_amis")[0].n === 0);
    await appel("POST", "ami-ajouter", { pseudo: "Chloe" }, { cookie: cA });
    T("refuser : la demande disparait, personne n'est ami", (await appel("POST", "ami-refuser", { pseudo: "Anna" }, { cookie: cC })).s === 200 && (await amisDe(cC)).demandes.length === 0 && (await amisDe(cA)).envoyees.length === 0 && (await amisDe(cA)).amis.map(x => x.p).join() === "Boris");
    await appel("POST", "ami-ajouter", { pseudo: "Chloe" }, { cookie: cA });
    T("annuler sa propre demande", (await appel("POST", "ami-retirer", { pseudo: "Chloe" }, { cookie: cA })).s === 200 && (await amisDe(cC)).demandes.length === 0);
    await appel("POST", "ami-ajouter", { pseudo: "Chloe" }, { cookie: cA });
    r = await appel("POST", "ami-ajouter", { pseudo: "Anna" }, { cookie: cC });
    T("demandes croisees : la seconde vaut acceptation", r.s === 201 && r.j.etat === "amis" && (await amisDe(cA)).amis.length === 2 && (await amisDe(cC)).amis.map(x => x.p).join() === "Anna");
    r = await appel("GET", "amis", undefined, { cookie: cA });
    const boris = r.j.amis.find(x => x.p === "Boris");
    T("la liste donne les six chiffres de chaque ami, rien d'autre", r.j.amis.length === 2 && r.j.amis.every(x => Object.keys(x).join() === "p,s,n,r,j,b,k,m") && boris.n === 1200 && boris.r === 80 && boris.j === 6 && boris.b === 2 && boris.k === 9, r.texte);
    T("la liste n'est pas mise en cache", /no-store/.test(r.h.get("Cache-Control")));
    r = await appel("GET", "exporter", undefined, { cookie: cA });
    T("l'export contient la liste d'amis", r.s === 200 && JSON.parse(r.texte).amis.sort().join() === "Boris,Chloe", r.texte.slice(0, 300));
    T("retirer un ami defait le lien des deux cotes", (await appel("POST", "ami-retirer", { pseudo: "Chloe" }, { cookie: cA })).s === 200 && (await amisDe(cA)).amis.map(x => x.p).join() === "Boris" && (await amisDe(cC)).amis.length === 0);
    T("retirer un inconnu ne casse rien", (await appel("POST", "ami-retirer", { pseudo: "Personne" }, { cookie: cA })).s === 200);
    /* Amis d'avant les demandes : une ligne a sens unique reste telle quelle,
       et l'autre devient ami des qu'il ajoute a son tour. */
    await appel("POST", "ami-retirer", { pseudo: "Boris" }, { cookie: cA });
    env.DB.brut.prepare("INSERT INTO amis (compte_id, ami_id, cree) SELECT a.id, b.id, 1 FROM comptes a, comptes b WHERE a.pseudo = 'Anna' AND b.pseudo = 'Boris'").run();
    T("ami d'avant, a sens unique : garde tel quel, sans marque", (await amisDe(cA)).amis.find(x => x.p === "Boris").m === 0 && (await amisDe(cB)).amis.length === 0);
    r = await appel("POST", "ami-ajouter", { pseudo: "Anna" }, { cookie: cB });
    T("l'autre l'ajoute a son tour : amis tout de suite, sans demande", r.s === 201 && r.j.etat === "amis" && (await amisDe(cA)).amis.find(x => x.p === "Boris").m === 1 && lignes("SELECT COUNT(*) AS n FROM demandes_amis")[0].n === 0);
    /* Blocage : la demande ne part pas, sans que cela se voie. */
    env.DB.brut.prepare("INSERT INTO blocages (compte_id, bloque_id, cree) SELECT a.id, b.id, 1 FROM comptes a, comptes b WHERE a.pseudo = 'Chloe' AND b.pseudo = 'Boris'").run();
    r = await appel("POST", "ami-ajouter", { pseudo: "Chloe" }, { cookie: cB });
    T("demande a un membre qui m'a bloque : meme reponse, rien d'enregistre", r.s === 202 && lignes("SELECT COUNT(*) AS n FROM demandes_amis")[0].n === 0);
    env.DB.brut.exec("DELETE FROM blocages");
    /* Une demande vit 60 jours. */
    await appel("POST", "ami-ajouter", { pseudo: "Chloe" }, { cookie: cB });
    avancer(61 * 864e5);
    T("demande de plus de 60 jours : effacee", (await amisDe(cC)).demandes.length === 0 && lignes("SELECT COUNT(*) AS n FROM demandes_amis")[0].n === 0);
    avancer(-61 * 864e5);
    /* Sans la table (code publie avant sa creation) : l'ajout direct d'avant. */
    await appel("POST", "ami-retirer", { pseudo: "Chloe" }, { cookie: cA });
    env.DB.brut.exec("DROP TABLE demandes_amis");
    r = await appel("POST", "ami-ajouter", { pseudo: "Chloe" }, { cookie: cA });
    T("sans la table des demandes : ajout direct, la liste se lit toujours", r.s === 201 && (await amisDe(cA)).amis.some(x => x.p === "Chloe") && (await amisDe(cA)).demandes.length === 0);
    await appel("POST", "ami-retirer", { pseudo: "Chloe" }, { cookie: cA });

    /* Recherche de membres par le debut du pseudo (2026-11-18). */
    {
      const chercher = async (q, cookie) => {
        const h = { Origin: "https://chang64.com" }; if (cookie) h.Cookie = cookie;
        const rep = await mod.onRequest({ request: new Request("https://chang64.com/api/compte/membres?q=" + encodeURIComponent(q), { headers: h }), env, params: { route: ["membres"] } });
        let j = null; try { j = JSON.parse(await rep.text()); } catch (e) {}
        return { s: rep.status, j };
      };
      T("recherche : sans session, refusee", (await chercher("bo")).s === 401);
      let q = await chercher("bo", cA);
      T("recherche : le debut du pseudo suffit, casse indifferente", q.s === 200 && q.j.membres.join() === "Boris" && (await chercher("BOR", cA)).j.membres.join() === "Boris", JSON.stringify(q.j));
      T("recherche : on ne se trouve pas soi-meme", (await chercher("an", cA)).j.membres.length === 0);
      T("recherche : une lettre ne suffit pas", (await chercher("b", cA)).j.membres.length === 0);
      T("recherche : les jokers ne ramassent pas tout", (await chercher("%%", cA)).j.membres.length === 0 && (await chercher("__", cA)).j.membres.length === 0 && (await chercher("b%", cA)).j.membres.length === 0);
      T("recherche : seuls des pseudos sortent", (await chercher("ch", cA)).j.membres.every(x => typeof x === "string") && Object.keys((await chercher("ch", cA)).j).join() === "membres");
      const insM = env.DB.brut.prepare("INSERT INTO comptes (cle, pseudo, pin_hash, secours_hash, cree, vu) VALUES (?, ?, 'h', 's', ?, ?)");
      for (let i = 0; i < 12; i++) insM.run("zoe" + i, "Zoe" + i, Date.now(), Date.now() - i * 1000);
      q = await chercher("zo", cA);
      T("recherche : huit resultats au plus, les plus recemment actifs d'abord", q.j.membres.length === 8 && q.j.membres[0] === "Zoe0", JSON.stringify(q.j.membres));
      env.DB.brut.exec("DELETE FROM comptes WHERE cle LIKE 'zoe%'");
    }

    /* Pays de la fiche (2026-11-18). */
    T("pays : vide au depart, dans etat et sur la fiche", (await appel("GET", "etat", undefined, { cookie: cA })).j.pays === "");
    T("pays : sans session, refuse", (await appel("POST", "pays", { pays: "FR" })).s === 401);
    T("pays : valeur invalide refusee", (await appel("POST", "pays", { pays: "France" }, { cookie: cA })).s === 400 && (await appel("POST", "pays", { pays: "fr" }, { cookie: cA })).s === 400 && (await appel("POST", "pays", { pays: "<b" }, { cookie: cA })).s === 400 && (await appel("POST", "pays", {}, { cookie: cA })).s === 400);
    r = await appel("POST", "pays", { pays: "FR" }, { cookie: cA });
    T("pays : choisi par le joueur", r.s === 200 && (await appel("GET", "etat", undefined, { cookie: cA })).j.pays === "FR" && lignes("SELECT pays FROM comptes WHERE pseudo = 'Anna'")[0].pays === "FR");
    {
      const rep = await mod.onRequest({ request: new Request("https://chang64.com/api/compte/profil?p=Anna"), env, params: { route: ["profil"] } });
      const j = await rep.json();
      T("pays : visible sur la fiche, pas celui des autres", j.pays === "FR" && lignes("SELECT pays FROM comptes WHERE pseudo = 'Boris'")[0].pays === "");
    }
    T("pays : present dans l'export", JSON.parse((await appel("GET", "exporter", undefined, { cookie: cA })).texte).pays === "FR");
    T("pays : on peut le retirer", (await appel("POST", "pays", { pays: "" }, { cookie: cA })).s === 200 && (await appel("GET", "etat", undefined, { cookie: cA })).j.pays === "");
    {
      /* Sans la colonne (code publie avant son ajout) : le compte marche, le pays reste vide. */
      const env2 = { DB: fausseD1() };
      env2.DB.brut.exec("ALTER TABLE comptes DROP COLUMN pays");
      const garde = env; env = env2;
      const c2 = (await appel("POST", "creer", { pseudo: "SansPays", code: code(7) })).cookie;
      const e2 = await appel("GET", "etat", undefined, { cookie: c2 });
      const rep = await mod.onRequest({ request: new Request("https://chang64.com/api/compte/profil?p=SansPays"), env, params: { route: ["profil"] } });
      T("sans la colonne pays : creation, etat et fiche marchent", !!c2 && e2.s === 200 && e2.j.pays === "" && rep.status === 200 && (await rep.json()).pays === "");
      T("sans la colonne pays : l'enregistrement echoue proprement", (await appel("POST", "pays", { pays: "FR" }, { cookie: c2 })).s === 500);
      env = garde;
    }

    {
      /* Sans la colonne coord (base pas encore mise a jour, 2026-12-09) : le
         compte marche, la fiche montre 0 sans rang, le tableau est vide. */
      const env3 = { DB: fausseD1() };
      env3.DB.brut.exec("DROP INDEX comptes_coord; ALTER TABLE comptes DROP COLUMN coord");
      const garde = env; env = env3;
      const c3r = await appel("POST", "creer", { pseudo: "SansCoord", code: code(7), donnees: { progress: { solved: 12, coordBest: 8 } } });
      const s3 = await appel("PUT", "synchro", { version: 1, donnees: { progress: { solved: 14, coordBest: 9 } } }, { cookie: c3r.cookie });
      const rep = await mod.onRequest({ request: new Request("https://chang64.com/api/compte/profil?p=SansCoord"), env, params: { route: ["profil"] } });
      const fiche = await rep.json();
      T("sans la colonne coord : creation, envoi et fiche marchent", c3r.s === 201 && s3.s === 200 && rep.status === 200 && fiche.c === 0 && fiche.rangs.c === null && fiche.r === 14, JSON.stringify([c3r.s, s3.s, fiche.c, fiche.rangs]));
      const cl3 = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "classement.js")).href);
      const tab = async par => { const r = await cl3.onRequestGet({ request: new Request("https://chang64.com/api/classement?par=" + par), env }); return { s: r.status, j: await r.json() }; };
      const tc = await tab("coord"), tt = await tab("tout");
      T("sans la colonne coord : tableau des Coordonnees vide, grand tableau sans elle", tc.s === 200 && tc.j.joueurs.length === 0 && tt.s === 200 && tt.j.joueurs.length === 1 && tt.j.joueurs[0].c === 0 && tt.j.joueurs[0].r === 14, JSON.stringify([tc, tt]));
      T("sans la colonne coord : l'export marche", (await appel("GET", "exporter", undefined, { cookie: c3r.cookie })).s === 200);
      env = garde;
    }
    T("export : record aux Coordonnees", JSON.parse((await appel("GET", "exporter", undefined, { cookie: cA })).texte).record_coordonnees === 0);

    /* Plafond. */
    const now = Date.now();
    const insC = env.DB.brut.prepare("INSERT INTO comptes (cle, pseudo, pin_hash, secours_hash, cree, vu) VALUES (?, ?, 'h', 's', ?, ?)");
    const insA = env.DB.brut.prepare("INSERT INTO amis (compte_id, ami_id, cree) VALUES (?, ?, ?)");
    const idA = lignes("SELECT id FROM comptes WHERE pseudo = 'Anna'")[0].id;
    for (let i = 0; i < 99; i++) { insC.run("plein" + i, "Plein" + i, now, now); insA.run(idA, lignes("SELECT id FROM comptes WHERE cle = ?", "plein" + i)[0].id, now); }
    T("100 amis au plus", lignes("SELECT COUNT(*) AS n FROM amis WHERE compte_id = ?", idA)[0].n === 100 && (await appel("POST", "ami-ajouter", { pseudo: "Chloe" }, { cookie: cA })).s === 429);
    T("au plafond, un ami deja la reste accepte", (await appel("POST", "ami-ajouter", { pseudo: "Boris" }, { cookie: cA })).s === 201);
    /* Suppression d'un compte : il disparait des listes, et sa liste avec lui. */
    await appel("POST", "ami-ajouter", { pseudo: "Anna" }, { cookie: cB });
    T("supprimer son compte efface sa liste et le retire de celles des autres", (await appel("POST", "supprimer", { code: code(2) }, { cookie: cB })).s === 200 &&
      lignes("SELECT COUNT(*) AS n FROM amis WHERE compte_id NOT IN (SELECT id FROM comptes) OR ami_id NOT IN (SELECT id FROM comptes)")[0].n === 0 &&
      !(await appel("GET", "amis", undefined, { cookie: cA })).j.amis.some(x => x.p === "Boris"));
    /* Sans la table (code publie avant sa creation) : rien d'autre ne casse. */
    env.DB.brut.exec("DROP TABLE amis");
    T("sans la table amis : la liste echoue proprement", (await appel("GET", "amis", undefined, { cookie: cA })).s === 500);
    T("sans la table amis : creation, export et suppression marchent encore", (await appel("POST", "creer", { pseudo: "Derniere", code: code(9) })).s === 201 &&
      (await appel("GET", "exporter", undefined, { cookie: cA })).s === 200 && (await appel("POST", "supprimer", { code: code(1) }, { cookie: cA })).s === 200);
  }

  console.log("\nTableaux des joueurs");
  {
    const cl = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "classement.js")).href);
    env = { DB: fausseD1() };
    const now = Date.now(), sem = E.lundi(now);
    const ins = env.DB.brut.prepare("INSERT INTO comptes (cle, pseudo, pin_hash, secours_hash, cree, vu, note, resolus, serie, badges, sprint, sem, sem_resolus) VALUES (?, ?, 'h', 's', ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (let i = 1; i <= 60; i++) ins.run("j" + i, "Joueur" + i, now, now, 800 + i, i * 3, i % 9, i % 12, i % 20, i % 2 ? sem : "2020-01-06", i);
    const tableau = async par => { const r = await cl.onRequestGet({ request: new Request("https://chang64.com/api/classement" + (par ? "?par=" + par : "")), env }); return { s: r.status, j: r.status === 200 ? await r.json() : null, h: r.headers }; };
    let r = await tableau("note");
    T("note : 50 joueurs au plus, du meilleur au moins bon", r.s === 200 && r.j.joueurs.length === 50 && r.j.joueurs[0].p === "Joueur60" && r.j.joueurs[0].v === 860 && r.j.joueurs[49].v === 811);
    T("seuls le pseudo et le chiffre sortent", r.j.joueurs.every(x => Object.keys(x).join() === "p,v"));
    T("mis en cache cinq minutes", /s-maxage=300/.test(r.h.get("Cache-Control")));
    r = await tableau("");
    T("par defaut : la semaine en cours, sans les semaines passees", r.j.par === "semaine" && r.j.semaine === sem && r.j.joueurs.length === 30 && r.j.joueurs[0].p === "Joueur59");
    r = await tableau("note");
    T("moins de 10 exercices : absent du tableau des notes", !r.j.joueurs.some(x => ["Joueur1", "Joueur2", "Joueur3"].includes(x.p)));
    for (const par of ["resolus", "serie", "badges", "sprint"]) { r = await tableau(par); T("tableau " + par, r.s === 200 && r.j.joueurs.length > 0 && r.j.joueurs.every((x, i, l) => !i || l[i - 1].v >= x.v)); }
    r = await tableau("tout");
    T("tableau complet : les huit chiffres de chaque joueur (duels compris), rien d'autre", r.s === 200 && r.j.par === "tout" && r.j.joueurs.length > 0 && r.j.joueurs.every(x => Object.keys(x).join() === "p,s,n,r,j,b,k,d,u,c"), JSON.stringify(r.j && r.j.joueurs[0]));
    const j59 = r.j.joueurs.find(x => x.p === "Joueur59"), j60 = r.j.joueurs.find(x => x.p === "Joueur60");
    T("tableau complet : valeurs exactes, semaine passee comptee zero", j59 && j59.s === 59 && j59.n === 859 && j59.r === 177 && j60 && j60.s === 0 && j60.n === 860, JSON.stringify([j59, j60]));
    T("tableau complet : reunion des six tableaux, sans doublon", r.j.joueurs.length <= 300 && new Set(r.j.joueurs.map(x => x.p)).size === r.j.joueurs.length);
    /* Record aux Coordonnees (2026-12-09) : colonne coord, tableau, rang. */
    env.DB.brut.exec("UPDATE comptes SET coord = 0");
    env.DB.brut.exec("UPDATE comptes SET coord = 25 WHERE cle = 'j3'; UPDATE comptes SET coord = 31 WHERE cle = 'j4'; UPDATE comptes SET coord = 25 WHERE cle = 'j5'");
    r = await tableau("coord");
    T("tableau coord : seuls les records non nuls, du meilleur au moins bon", r.s === 200 && r.j.joueurs.map(x => x.p + ":" + x.v).join() === "Joueur4:31,Joueur3:25,Joueur5:25", JSON.stringify(r.j && r.j.joueurs));
    /* Deux joueurs absents de tous les autres tableaux : l'un n'a que des
       duels gagnes, l'autre qu'un record aux Coordonnees. */
    ins.run("seulduel", "SeulDuel", now, now, 800, 0, 0, 0, 0, "2020-01-06", 0);
    ins.run("seulcoord", "SeulCoord", now, now, 800, 0, 0, 0, 0, "2020-01-06", 0);
    env.DB.brut.exec("UPDATE comptes SET duel_v = 4 WHERE cle = 'seulduel'; UPDATE comptes SET coord = 9 WHERE cle = 'seulcoord'");
    r = await tableau("tout");
    const j4 = r.j.joueurs.find(x => x.p === "Joueur4"), sc = r.j.joueurs.find(x => x.p === "SeulCoord");
    T("tableau complet : le record aux Coordonnees (c) de chaque joueur", j4 && j4.c === 31 && j4.r === 12 && r.j.joueurs.filter(x => x.c > 0).length === 4, JSON.stringify(j4));
    T("tableau complet : un joueur present seulement aux Coordonnees y figure", sc && sc.c === 9 && sc.r === 0, JSON.stringify(sc));
    /* Avant le 9/12, la requete des duels se greffait dans celle des
       exercices resolus : un joueur des duels loin aux resolus manquait. */
    T("tableau complet : un joueur present seulement aux duels y figure", r.j.joueurs.some(x => x.p === "SeulDuel" && x.u === 4), JSON.stringify(r.j.joueurs.map(x => x.p)));
    env.DB.brut.exec("DELETE FROM comptes WHERE cle IN ('seulduel', 'seulcoord'); UPDATE comptes SET coord = 0");
    T("critere inconnu : 400", (await tableau("pin_hash")).s === 400 && (await tableau("note;DROP")).s === 400);

    /* Profil public (2026-11-18) : memes chiffres, rang dans chaque tableau. */
    console.log("\nProfil d'un membre");
    const profil = async p => {
      const rep = await mod.onRequest({ request: new Request("https://chang64.com/api/compte/profil?p=" + encodeURIComponent(p)), env, params: { route: ["profil"] } });
      const texte = await rep.text(); let j = null; try { j = JSON.parse(texte); } catch (e) {}
      return { s: rep.status, j, texte, h: rep.headers };
    };
    r = await profil("j60");
    T("profil : sans session, 200", r.s === 200 && r.j.p === "Joueur60", r.texte);
    T("profil : rien d'autre que pseudo, mois, sept chiffres, parties en direct, rangs, Elo contre l'ordinateur et sa journee (auj, 2026-12-25)", Object.keys(r.j).join() === "p,depuis,s,n,r,j,b,k,d,dir,rangs,u,du,c,eo,auj,em,ef,bl,pays" && r.j.u === 0 && JSON.stringify(r.j.du) === "{\"v\":0,\"n\":0,\"d\":0}" && r.j.eo === null && r.j.em === null && r.j.ef === null && Object.keys(r.j.dir).join() === "v,n,d,f" && JSON.stringify(r.j.dir.f) === JSON.stringify({ b: [0, 0, 0], r: [0, 0, 0], c: [0, 0, 0], k: [0, 0, 0] }) && Array.isArray(r.j.bl) && r.j.pays === "" && Object.keys(r.j.rangs).join() === "s,n,r,j,b,k,d,u,c" && r.j.c === 0 && r.j.rangs.c === null && /^\d{4}-\d{2}$/.test(r.j.depuis), JSON.stringify(r.j));
    T("profil : premier a la note et aux exercices", r.j.n === 860 && r.j.rangs.n === 1 && r.j.r === 180 && r.j.rangs.r === 1);
    T("profil : rang = 1 + ceux qui font strictement mieux", r.j.j === 6 && r.j.rangs.j === 13, JSON.stringify(r.j.rangs));
    T("profil : hors tableau (zero, ou semaine passee) : pas de rang", r.j.s === 0 && r.j.rangs.s === null && r.j.rangs.b === null && r.j.rangs.k === null, JSON.stringify(r.j));
    T("profil : mis en cache cinq minutes", /s-maxage=300/.test(r.h.get("Cache-Control")));
    /* Record aux Coordonnees (2026-12-09) : le chiffre et son rang. */
    env.DB.brut.exec("UPDATE comptes SET coord = 25 WHERE cle = 'j23'; UPDATE comptes SET coord = 31 WHERE cle = 'j24'; UPDATE comptes SET coord = 25 WHERE cle = 'j25'");
    r = await profil("j23");
    T("profil : record aux Coordonnees et son rang (ex aequo au meme rang)", r.j.c === 25 && r.j.rangs.c === 2 && (await profil("j25")).j.rangs.c === 2 && (await profil("j24")).j.rangs.c === 1, JSON.stringify([r.j.c, r.j.rangs.c, (await profil("j25")).j.rangs.c, (await profil("j24")).j.rangs.c]));
    env.DB.brut.exec("UPDATE comptes SET prive = 1 WHERE cle = 'j24'");
    T("profil : le rang ne compte que les fiches publiques", (await profil("j23")).j.rangs.c === 1);
    env.DB.brut.exec("UPDATE comptes SET prive = 0 WHERE cle = 'j24'; UPDATE comptes SET coord = 0");
    r = await profil("J10");
    T("profil : rang au-dela des 50 premiers", r.s === 200 && r.j.rangs.r === 51 && r.j.rangs.n === 51, JSON.stringify(r.j));
    ins.run("petit", "Petit", now, now, 2000, 3, 0, 0, 0, sem, 1);
    r = await profil("petit");
    T("profil : moins de 10 exercices, pas de rang a la note", r.s === 200 && r.j.rangs.n === null && r.j.n === 2000 && r.j.rangs.r === 60 && r.j.rangs.s === 30, JSON.stringify(r.j));
    T("profil : pseudo inconnu ou invalide : 404", (await profil("personne")).s === 404 && (await profil("")).s === 404 && (await profil("<b>")).s === 404 && (await profil("a' OR 1=1 --")).s === 404);
    T("profil : sans progression gardee, liste de badges vide", Array.isArray((await profil("j10")).j.bl) && (await profil("j10")).j.bl.length === 0);
    env.DB.brut.prepare("UPDATE comptes SET donnees = ? WHERE cle = 'j11'").run(JSON.stringify({ progress: { badges: ["solved_1", "days_3", "solved_1", "<img src=x>", 12, "MAJ", "ouv_italienne"], rating: 999 }, secret: "ne doit pas sortir" }));
    r = await profil("j11");
    T("profil : badges gagnes, dans l'ordre, sans doublon ni valeur douteuse", r.s === 200 && r.j.bl.join() === "solved_1,days_3,ouv_italienne", JSON.stringify(r.j.bl));
    T("profil : rien d'autre de la progression ne sort", !/secret|ne doit pas sortir|999/.test(r.texte));
    env.DB.brut.prepare("UPDATE comptes SET donnees = ? WHERE cle = 'j12'").run("{pas du json");
    T("profil : progression illisible, la fiche repond quand meme", (await profil("j12")).s === 200 && (await profil("j12")).j.bl.length === 0);
    T("profil : la route n'existe qu'en lecture", (await appel("POST", "profil", { p: "j1" })).s !== 200);

    /* Parties gagnees, nulles, perdues par famille de cadences (2026-11-23,
       SQL accepte par Alexandre) : comptees par le serveur des parties, lues
       par la fiche (dir.f) et par l'export. */
    console.log("\nResultats par famille de cadences");
    env.DB.brut.prepare("UPDATE comptes SET direct_v = 9, direct_n = 2, direct_d = 4, direct_b_v = 3, direct_b_n = 1, direct_k_v = 2, direct_k_d = 4 WHERE cle = 'j13'").run();
    r = await profil("j13");
    T("profil : les quatre familles, chacune [gagnees, nulles, perdues], a cote du total", r.s === 200 && JSON.stringify(r.j.dir) === JSON.stringify({ v: 9, n: 2, d: 4, f: { b: [3, 1, 0], r: [0, 0, 0], c: [0, 0, 0], k: [2, 0, 4] } }), JSON.stringify(r.j.dir));
    T("profil : toujours les memes cles, rien de plus", Object.keys(r.j).join() === "p,depuis,s,n,r,j,b,k,d,dir,rangs,u,du,c,eo,auj,em,ef,bl,pays");
    const cF = (await appel("POST", "creer", { pseudo: "Famille", code: code(7) })).cookie;
    env.DB.brut.prepare("UPDATE comptes SET direct_v = 5, direct_d = 1, direct_r_v = 5, direct_c_d = 1 WHERE cle = 'famille'").run();
    r = await appel("GET", "exporter", undefined, { cookie: cF });
    const zero = { gagnees: 0, nulles: 0, perdues: 0 };
    T("export : le total, puis le detail par cadence en clair", r.s === 200 && JSON.stringify(r.j.parties_en_direct) === JSON.stringify({ gagnees: 5, nulles: 0, perdues: 1, par_cadence: { blitz: zero, rapide: { gagnees: 5, nulles: 0, perdues: 0 }, classique: { gagnees: 0, nulles: 0, perdues: 1 }, correspondance: zero } }), JSON.stringify(r.j && r.j.parties_en_direct));
    env.DB.brut.exec("ALTER TABLE comptes RENAME COLUMN direct_k_d TO direct_k_x");
    r = await profil("j13");
    T("base sans les colonnes des familles : la fiche repond, avec le total seul", r.s === 200 && JSON.stringify(r.j.dir) === JSON.stringify({ v: 9, n: 2, d: 4 }), JSON.stringify(r.j && r.j.dir));
    r = await appel("GET", "exporter", undefined, { cookie: cF });
    T("base sans les colonnes des familles : l'export repond, avec le total seul", r.s === 200 && JSON.stringify(r.j.parties_en_direct) === JSON.stringify({ gagnees: 5, nulles: 0, perdues: 1 }), JSON.stringify(r.j && r.j.parties_en_direct));
    env.DB.brut.exec("ALTER TABLE comptes RENAME COLUMN direct_k_x TO direct_k_d");
    T("suppression du compte : ses compteurs partent avec lui", (await appel("POST", "supprimer", { code: code(7) }, { cookie: cF })).s === 200 && env.DB.brut.prepare("SELECT COUNT(*) AS n FROM comptes WHERE cle = 'famille'").get().n === 0);
  }

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
