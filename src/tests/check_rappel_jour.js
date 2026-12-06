/* Verification automatique de chang64.
   Lancement : node tests/check_rappel_jour.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Rappel de l'exercice du jour (2026-12-06, chantier 12, QCM d'Alexandre :
   un seul avis a 19 h a l'heure de l'appareil, seulement si l'exercice du
   jour n'est pas fait ; texte avec la serie ; carte une fois + interrupteur
   sous le calendrier ; membres seulement). Ce que ce test garde :
   - le serveur (worker-parties/jour.js, notifs.js) : qui prevenir (pas fait
     aujourd'hui, serie tenue si hier est fait), l'heure de l'appareil, les
     lots de 30, l'envoi chiffre, un seul envoi par heure, l'objet qui
     s'efface ; le reglage par appareil (colonne jour), garde quand une page
     d'avant redit son abonnement ; rien sans la colonne ;
   - le compte : l'export le montre ;
   - la page (jsdom) : la ligne sous le calendrier (sans compte, membre,
     bloque), la carte une fois apres l'exercice du jour, ce que le serveur
     recoit, le toucher de la notification ;
   - les dix langues : phrases de la page, textes de la notification,
     paragraphe Confidentialite, nouveaute. */
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});
const { fausseD1 } = require("../serveur_local.js");
const { ouvrir } = require("./outils/page_langue.js");
const { CODES } = require("../langues/registre.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + (typeof d === "string" ? d : JSON.stringify(d)) : "")); } };
const SRC = path.join(__dirname, "..");
const lire = f => fs.readFileSync(path.join(SRC, f), "utf8");
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const MIN = 60e3, H = 3600e3;

/* Un appareil d'essai, et le dechiffrement de reference (RFC 8291), ecrit ici. */
function appareil(nom) {
  const ecdh = crypto.createECDH("prime256v1"); ecdh.generateKeys();
  const secret = crypto.randomBytes(16);
  return { endpoint: "https://fcm.googleapis.com/fcm/send/" + nom, p256dh: ecdh.getPublicKey().toString("base64url"), auth: secret.toString("base64url"), ecdh, secret };
}
function dechiffrer(a, corps) {
  const b = Buffer.from(corps), sel = b.subarray(0, 16), n = b[20], serveur = b.subarray(21, 21 + n), chiffre = b.subarray(21 + n);
  const ikm = Buffer.from(crypto.hkdfSync("sha256", a.ecdh.computeSecret(serveur), a.secret, Buffer.concat([Buffer.from("WebPush: info\0"), a.ecdh.getPublicKey(), serveur]), 32));
  const cek = Buffer.from(crypto.hkdfSync("sha256", ikm, sel, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(crypto.hkdfSync("sha256", ikm, sel, Buffer.from("Content-Encoding: nonce\0"), 12));
  const d = crypto.createDecipheriv("aes-128-gcm", cek, nonce); d.setAuthTag(chiffre.subarray(chiffre.length - 16));
  const clair = Buffer.concat([d.update(chiffre.subarray(0, chiffre.length - 16)), d.final()]);
  let i = clair.length - 1; while (i >= 0 && clair[i] === 0) i--;
  return JSON.parse(clair.subarray(0, i).toString("utf8"));
}

(async () => {
  const N = await import(pathToFileURL(path.join(SRC, "worker-parties", "notifs.js")).href);
  const J = await import(pathToFileURL(path.join(SRC, "worker-parties", "jour.js")).href);

  /* ===== 1. Qui prevenir (fonction pure) ===== */
  /* Dimanche 6 decembre 2026, 18 h 17 UTC : 19 h 17 a Paris (fuseau +60). */
  const now0 = Date.UTC(2026, 11, 6, 18, 17);
  T("fait aujourd'hui : rien", J.jourAPrevenir({ fuseau: 60, dernier: "2026-12-06", jours: 5 }, now0) === null);
  T("fait hier, serie de 12 : prevenu, avec la serie", (J.jourAPrevenir({ fuseau: 60, dernier: "2026-12-05", jours: 12 }, now0) || {}).serie === 12);
  T("fait hier pour la premiere fois (1 jour) : prevenu, sans parler de serie", (J.jourAPrevenir({ fuseau: 60, dernier: "2026-12-05", jours: 1 }, now0) || {}).serie === 0);
  T("dernier jour il y a trois jours : prevenu, sans serie", (J.jourAPrevenir({ fuseau: 60, dernier: "2026-12-03", jours: 40 }, now0) || {}).serie === 0);
  T("jamais fait, ou progression illisible : prevenu, sans serie", (J.jourAPrevenir({ fuseau: 60, dernier: null, jours: null }, now0) || {}).serie === 0 && (J.jourAPrevenir({ fuseau: 60, dernier: 20261205, jours: "x" }, now0) || {}).serie === 0);
  /* Auckland (+780) : le 5 a 23 h 17 UTC, il est deja 12 h 17 le 6 la-bas. */
  T("le jour est celui de l'appareil : a Auckland on est deja le 6", J.jourAPrevenir({ fuseau: 780, dernier: "2026-12-06", jours: 3 }, Date.UTC(2026, 11, 5, 23, 17)) === null && (J.jourAPrevenir({ fuseau: 780, dernier: "2026-12-05", jours: 3 }, Date.UTC(2026, 11, 5, 23, 17)) || {}).serie === 3);
  T("...et a Los Angeles (-480) encore le 5 a 3 h 17 UTC le 6", J.jourAPrevenir({ fuseau: -480, dernier: "2026-12-05", jours: 3 }, Date.UTC(2026, 11, 6, 3, 17)) === null);
  T("la cle de l'heure servie", J.jourCle(now0) === "2026120618" && J.nomJour(J.jourCle(now0)) === "jour-2026120618");

  /* ===== 2. Les textes de la notification ===== */
  const fr0 = J.jourComposer("fr", 0), fr12 = J.jourComposer("fr", 12);
  T("francais, sans serie", fr0.t === "Exercice du jour" && fr0.c === "Ton exercice du jour t'attend.", fr0);
  T("francais, serie de 12 jours", fr12.t === "Exercice du jour" && fr12.c === "Ta série de 12 jours continue si tu le fais avant minuit.", fr12);
  T("les 10 langues : titre, avis sans serie, avis avec le nombre", CODES.every(l => { const a = J.jourComposer(l, 0), b = J.jourComposer(l, 12); return a.t && a.c && b.t === a.t && /12/.test(b.c) && !/[{}]/.test(a.c + b.c) && b.c !== a.c; }));
  T("le titre est le nom de l'exercice du jour sur le site, dans chaque langue", CODES.every(l => J.jourComposer(l, 0).t === (l === "en" ? "Puzzle of the day" : require("../langues/" + l + "/app.js")["Puzzle of the day"])), CODES.filter(l => l !== "en" && J.jourComposer(l, 0).t !== require("../langues/" + l + "/app.js")["Puzzle of the day"]).join());
  T("russe : le mot « jours » s'accorde (21 дня, 22 дней, 11 дней)", /из 21 дня /.test(J.jourComposer("ru", 21).c) && /из 22 дней /.test(J.jourComposer("ru", 22).c) && /из 11 дней /.test(J.jourComposer("ru", 11).c) && /из 2 дней /.test(J.jourComposer("ru", 2).c));
  T("langue inconnue : l'anglais", J.jourComposer("xx", 0).t === "Puzzle of the day");
  T("aucun tic : ni « · », ni tiret long, ni emoji", CODES.every(l => !/[·—\u{1F300}-\u{1FAFF}]/u.test(JSON.stringify(J._essai.TEXTES[l]))));

  /* ===== 3. La base : le reglage par appareil ===== */
  const paire = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = paire.privateKey.export({ format: "jwk" });
  const VAPID = { VAPID_PUBLIQUE: Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]).toString("base64url"), VAPID_PRIVEE: jwk.d };
  const recus = [];
  const service = async (url, init) => { recus.push({ url, init }); return new Response(null, { status: 201 }); };
  const env = Object.assign({ DB: fausseD1(), NOTIFS_ENVOI: service }, VAPID);
  const membres = {};
  const membre = (id, pseudo, progres) => {
    const donnees = progres === undefined ? null : typeof progres === "string" ? progres : JSON.stringify({ progress: progres });
    env.DB.brut.prepare("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu, donnees) VALUES (?, ?, ?, 'x', 'x', ?, ?, ?)").run(id, pseudo.toLowerCase(), pseudo, now0, now0, donnees);
    env.DB.brut.prepare("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)").run("j" + id, id, now0, now0);
    membres[pseudo] = { id, jeton: "j" + id, pseudo, app: [] };
    return membres[pseudo];
  };
  const abonner = async (m, nom, plus) => {
    const a = m.app.find(x => x.endpoint.endsWith("/" + nom)) || appareil(nom);
    if (!m.app.includes(a)) m.app.push(a);
    return N.notifsEcrire(env, { id: m.id, jeton: m.jeton }, { abonner: Object.assign({ endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth, langue: "fr", fuseau: 60 }, plus || {}) }, now0);
  };
  const ligne = a => env.DB.brut.prepare("SELECT corr, jour FROM abonnements WHERE endpoint = ?").get(a.endpoint);
  const anna = membre(1, "Anna", { lastDay: "2026-12-05", days: 12 }), bob = membre(2, "Bob", { lastDay: "2026-12-06", days: 3 });
  const cleo = membre(3, "Cleo", { lastDay: "2026-12-01", days: 9 }), dan = membre(4, "Dan"), eve = membre(5, "Eve", "{pas du json"), tok = membre(6, "Tok", { lastDay: "2026-12-05", days: 4 });
  const sans = membre(7, "Sans", { lastDay: "2026-12-05", days: 7 }), ferme = membre(8, "Ferme", { lastDay: "2026-12-05", days: 7 }), ru = membre(9, "Rus", { lastDay: "2026-12-05", days: 21 });
  T("la colonne est vue", (await N.jourPresent(env, now0)) === true);
  T("abonner un appareil pour le rappel du jour seul (corr: 0, jour: 1)", (await abonner(anna, "anna-tel", { corr: 0, jour: 1 })).ok === true && ligne(anna.app[0]).jour === 1 && ligne(anna.app[0]).corr === 0);
  T("un abonnement sans jour (page d'avant) : pas de rappel", (await abonner(sans, "sans-tel")).ok === true && ligne(sans.app[0]).jour === 0);
  T("une page d'avant redit l'abonnement d'Anna (sans jour) : le rappel reste", (await abonner(anna, "anna-tel", { corr: 0, langue: "en" })).ok === true && ligne(anna.app[0]).jour === 1);
  await abonner(anna, "anna-tel", { corr: 0, jour: 1 });
  T("jour: 0 l'eteint, jour: 1 le rallume", (await abonner(anna, "anna-tel", { corr: 0, jour: 0 })).ok && ligne(anna.app[0]).jour === 0 && (await abonner(anna, "anna-tel", { corr: 0, jour: 1 })).ok && ligne(anna.app[0]).jour === 1);
  T("le meme appareil repris par un autre compte, sans rien dire : le rappel ne suit pas", (await N.notifsEcrire(env, { id: sans.id, jeton: sans.jeton }, { abonner: { endpoint: anna.app[0].endpoint, p256dh: anna.app[0].p256dh, auth: anna.app[0].auth, langue: "fr", fuseau: 60 } }, now0)).ok && ligne(anna.app[0]).jour === 0);
  await abonner(anna, "anna-tel", { corr: 0, jour: 1 });
  for (const m of [bob, cleo, dan, eve, ferme]) await abonner(m, m.pseudo.toLowerCase() + "-tel", { jour: 1 });
  await abonner(ru, "rus-tel", { jour: 1, langue: "ru" });
  await abonner(tok, "tok-tel", { jour: 1, fuseau: 540 });           /* Tokyo : 3 h 17 du matin */
  await abonner(anna, "anna-ordi", { jour: 1, fuseau: 330 });         /* un second appareil regle sur l'Inde : 23 h 47 */
  env.DB.brut.prepare("DELETE FROM jetons WHERE compte_id = 8").run(); /* Ferme s'est deconnecte */

  /* ===== 4. Le lot : il est 19 h chez qui ? ===== */
  const lot = await J.jourLot(env, now0, "");
  const noms = lot.map(a => a.endpoint.split("/").pop()).sort();
  T("19 h 17 a Paris : les appareils a +60 qui veulent le rappel, session ouverte", noms.join() === "anna-tel,bob-tel,cleo-tel,dan-tel,eve-tel,rus-tel", noms.join());
  T("...ni Tokyo, ni l'Inde, ni l'appareil sans rappel, ni la session fermee", !noms.includes("tok-tel") && !noms.includes("anna-ordi") && !noms.includes("sans-tel") && !noms.includes("ferme-tel"));
  T("la progression est lue dans le compte : dernier jour et serie", lot.find(a => a.endpoint.endsWith("anna-tel")).dernier === "2026-12-05" && lot.find(a => a.endpoint.endsWith("anna-tel")).jours === 12);
  T("une progression illisible ne casse rien", lot.find(a => a.endpoint.endsWith("eve-tel")).dernier === null);
  T("a 10 h 17 UTC c'est le tour de Tokyo, et de lui seul", (await J.jourLot(env, Date.UTC(2026, 11, 6, 10, 17), "")).map(a => a.endpoint.split("/").pop()).join() === "tok-tel");
  T("decalage a la demi-heure (Inde, +330) : servi au passage de 13 h 17 UTC (18 h 47... 19 h 47 non)", (await J.jourLot(env, Date.UTC(2026, 11, 6, 13, 17), "")).length === 0 && (await J.jourLot(env, Date.UTC(2026, 11, 6, 14, 17), "")).map(a => a.endpoint.split("/").pop()).join() === "anna-ordi");
  /* Chaque decalage possible tombe dans un passage par jour, et un seul. */
  let unSeul = true;
  for (const f of [-720, -570, -480, -210, 0, 60, 330, 345, 525, 540, 765, 840]) {
    let n = 0;
    for (let h = 0; h < 24; h++) { const t = Date.UTC(2026, 11, 6, h, 17), m = (((Math.floor(t / MIN) % 1440) + f) % 1440 + 1440) % 1440; if (Math.floor(m / 60) === J.JOUR_HEURE) n++; }
    if (n !== 1) unSeul = false;
  }
  T("tout decalage (meme au quart d'heure) tombe dans un seul passage par jour", unSeul);

  /* ===== 5. L'objet « jour-<heure> » : les lots, un seul envoi ===== */
  for (let i = 0; i < 40; i++) { const m = membre(100 + i, "Lot" + i, { lastDay: "2026-12-05", days: 2 + i }); await abonner(m, "lot-" + String(i).padStart(2, "0"), { jour: 1 }); }
  const stock = new Map(); let reveil = null;
  const ctx = { storage: { get: async k => stock.get(k), put: async (k, v) => { stock.set(k, JSON.parse(JSON.stringify(v))); }, setAlarm: async t => { reveil = t; }, deleteAll: async () => stock.clear() } };
  T("une cle d'une autre heure : l'objet refuse de commencer", (await J.jourDebut(ctx, env, now0, "2026120617")).status === 409 && !stock.size);
  T("la bonne heure : l'objet commence et se reveille tout de suite", (await J.jourDebut(ctx, env, now0, "2026120618")).status === 204 && reveil === now0 && (await J.jourEnCours(ctx)) === true);
  let tours = 0;
  while (stock.get("rj") && !stock.get("rj").fini && tours < 10) { await J.jourAlarme(ctx, env, now0 + tours * 2000); tours++; }
  const rj = stock.get("rj");
  T("deux reveils pour 46 appareils (30 + 16)", tours === 2 && rj.fini === 1, tours);
  T("45 envois : Bob, qui a fait l'exercice aujourd'hui, n'est pas derange", recus.length === 45 && rj.n === 45 && !recus.some(x => x.url.includes("bob-tel")), recus.length);
  const envoi = nom => recus.find(x => x.url.endsWith("/" + nom));
  const msgAnna = dechiffrer(anna.app[0], envoi("anna-tel").init.body);
  T("Anna (hier fait, 12 jours) : le message dechiffre parle de sa serie", msgAnna.t === "Exercice du jour" && msgAnna.c === "Ta série de 12 jours continue si tu le fais avant minuit." && msgAnna.g === "jour" && msgAnna.l === "fr" && msgAnna.id === "", msgAnna);
  T("Cleo (plus rien depuis le 1er) : « Ton exercice du jour t'attend. »", dechiffrer(cleo.app[0], envoi("cleo-tel").init.body).c === "Ton exercice du jour t'attend.");
  T("Dan (jamais fait) et Eve (progression illisible) : le meme avis simple", dechiffrer(dan.app[0], envoi("dan-tel").init.body).c === "Ton exercice du jour t'attend." && dechiffrer(eve.app[0], envoi("eve-tel").init.body).c === "Ton exercice du jour t'attend.");
  T("l'appareil en russe recoit le russe", dechiffrer(ru.app[0], envoi("rus-tel").init.body).t === "Задача дня" && dechiffrer(ru.app[0], envoi("rus-tel").init.body).l === "ru");
  const ent = envoi("anna-tel").init.headers;
  T("urgence high, et une duree de vie jusqu'a minuit chez lui (19 h 17 : 4 h 43)", ent.Urgency === "high" && +ent.TTL === (4 * 60 + 43) * 60, ent.TTL);
  recus.length = 0;
  T("un second passage dans la meme heure ne renvoie rien", (await J.jourDebut(ctx, env, now0 + MIN, "2026120618")).status === 204 && recus.length === 0);
  T("l'objet s'efface deux heures plus tard", reveil === now0 + J.JOUR_GARDE && (await J.jourAlarme(ctx, env, now0 + J.JOUR_GARDE), stock.size === 0) && recus.length === 0);
  /* Un appareil disparu (410) est retire. */
  stock.clear();
  env.NOTIFS_ENVOI = async (url, init) => new Response(null, { status: url.endsWith("/dan-tel") ? 410 : 201 });
  await J.jourDebut(ctx, env, now0, "2026120618");
  for (let i = 0; i < 5 && stock.get("rj") && !stock.get("rj").fini; i++) await J.jourAlarme(ctx, env, now0 + i * 2000);
  T("un abonnement que le service ne connait plus est retire", !env.DB.brut.prepare("SELECT 1 FROM abonnements WHERE endpoint = ?").get(dan.app[0].endpoint));
  env.NOTIFS_ENVOI = service;

  /* ===== 6. Le passage de chaque heure ===== */
  let appele = [];
  const PARTIES = { idFromName: x => x, get: nom => ({ fetch: async u => { appele.push(nom + " " + u); return new Response(null, { status: 204 }); } }) };
  const envH = Object.assign({}, env, { PARTIES });
  T("19 h quelque part : le passage reveille l'objet « jour-2026120618 »", (await J.jourLancer(envH, now0)) === true && appele.length === 1 && appele[0] === "jour-2026120618 https://partie/jour-lancer?h=2026120618", appele);
  appele = [];
  T("personne chez qui il est 19 h (2 h 17 UTC) : aucun objet reveille", (await J.jourLancer(envH, Date.UTC(2026, 11, 6, 2, 17))) === false && appele.length === 0);
  T("sans les cles VAPID : rien", (await J.jourLancer(Object.assign({}, envH, { VAPID_PRIVEE: "" }), now0)) === false && appele.length === 0);
  const idx = lire("worker-parties/index.js");
  T("index.js : le passage de chaque heure appelle jourLancer, apres les avis de la nuit", /await rattraper\(env, dernier, now\);[\s\S]{0,400}await jourLancer\(env, Date\.now\(\)\);/.test(idx));
  T("index.js : le rappel des tournois garde ses deux declencheurs pour lui seul", /CRONS_RAPPEL\.includes\(evenement\.cron\)\) \{ await rappelsLancer\(env, Date\.now\(\)\); return; \}/.test(idx));
  T("index.js : l'objet « jour- » recoit /jour-lancer et ses reveils", idx.includes('url.pathname === "/jour-lancer"') && /jourEnCours\(this\.ctx\)\) return jourAlarme\(this\.ctx, this\.env, now\)/.test(idx));
  T("index.js : la liste des parties dit a la page que le rappel existe (pushJour)", /if \(cle && await jourPresent\(env, now\)\) rep\.pushJour = 1;/.test(idx));
  const wr = lire("worker-parties/wrangler.toml");
  T("wrangler.toml : aucun declencheur de plus (3 sur les 5 de l'offre gratuite)", /crons = \["17 \* \* \* \*", "50 14 \* \* sat,sun", "50 15 \* \* sat,sun"\]/.test(wr));

  /* ===== 7. Sans la colonne (avant le SQL) : tout marche comme avant ===== */
  const vieux = Object.assign({ DB: fausseD1(), NOTIFS_ENVOI: service }, VAPID);
  vieux.DB.brut.exec("ALTER TABLE abonnements DROP COLUMN jour");
  vieux.DB.brut.prepare("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu) VALUES (1, 'anna', 'Anna', 'x', 'x', ?, ?)").run(now0, now0);
  vieux.DB.brut.prepare("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES ('j1', 1, ?, ?)").run(now0, now0);
  N._oublier();
  const av = appareil("avant");
  const ecrire = plus => N.notifsEcrire(vieux, { id: 1, jeton: "j1" }, { abonner: Object.assign({ endpoint: av.endpoint, p256dh: av.p256dh, auth: av.auth, langue: "fr", fuseau: 60 }, plus) }, now0);
  T("sans la colonne : la colonne n'est pas vue", (await N.jourPresent(vieux, now0)) === false);
  T("...un abonnement ordinaire passe comme avant", (await ecrire({})).ok === true && (await ecrire({ jour: 0 })).ok === true && !!vieux.DB.brut.prepare("SELECT 1 FROM abonnements WHERE endpoint = ?").get(av.endpoint));
  T("...demander le rappel est refuse proprement (503), sans rien casser", (await ecrire({ jour: 1 })).statut === 503);
  appele = [];
  T("...et le passage de chaque heure ne fait rien", (await J.jourLancer(Object.assign({}, vieux, { PARTIES }), now0)) === false && appele.length === 0);
  N._oublier();

  /* ===== 8. Le compte, le schema, le service worker ===== */
  const compte = lire("functions/api/compte/[[route]].js");
  T("export du compte : le rappel de chaque appareil, avec repli sans la colonne", /rappel_de_l_exercice_du_jour: x\.jour === 1/.test(compte) && /SELECT endpoint, langue, fuseau, cree, corr, jour FROM abonnements/.test(compte) && /catch \(e\) \{ try \{ notifs = \(await env\.DB\.prepare\("SELECT endpoint, langue, fuseau, cree, corr FROM abonnements/.test(compte));
  T("schema : la colonne jour, a 0 par defaut", /jour INTEGER NOT NULL DEFAULT 0\n\);/.test(lire("compte-schema.sql")) && /ALTER TABLE abonnements ADD COLUMN jour INTEGER NOT NULL DEFAULT 0;/.test(lire("compte-schema.sql")));
  const build = lire("build_site.js");
  T("service worker : la notification du jour ouvre #daily, sous sa propre etiquette", /d\.g==="jour"\?"#daily"/.test(build) && /d\.g==="jour"\?"jour":"parties"/.test(build));
  T("le fichier de la page est dans le programme, apres notifs.js", /"notifs", "rappel_jour", "guet"/.test(build) && /\["rappel_jour", fs\.readFileSync/.test(lire("badges_build.js")));
  T("aiguillage : rappel_jour est range dans l'ordre de « exercice:fini »", /"exercice:fini": \["rappel_jour", "lecons"/.test(lire("aiguillage.js")));

  /* ===== 9. Les textes ===== */
  const cles = ["Remind me of the puzzle of the day", "On this device, at 7 pm, only if you haven't solved it yet.", "Do you want a reminder for the puzzle of the day?",
    "One notification in the evening, only if you haven't solved it yet.", "On iPhone and iPad, install chang64 to get a reminder for the puzzle of the day.", "Create an account to get a reminder in the evening."];
  const page = lire("rappel_jour.js");
  T("chaque phrase neuve est bien dans rappel_jour.js", cles.every(k => page.includes(JSON.stringify(k))), cles.filter(k => !page.includes(JSON.stringify(k))).join(" | "));
  const manque = [];
  for (const l of CODES.filter(x => x !== "en")) { const d = require("../langues/" + l + "/app.js"); for (const k of cles) if (!d[k] || d[k] === k) manque.push(l + ":" + k); }
  T("les phrases de la page dans les 9 autres langues", !manque.length, manque.slice(0, 5).join(" | "));
  T("...avec l'heure 19 dans la note de chaque langue", CODES.filter(x => x !== "en").every(l => /19/.test(require("../langues/" + l + "/app.js")[cles[1]])));
  const priv = { en: JSON.parse(lire("legal_en.json")).privacy };
  for (const l of CODES.filter(x => x !== "en")) priv[l] = require("../langues/" + l + "/app.js")["@privacy"];
  T("Confidentialite : le paragraphe du rappel du jour dans les 10 langues (7 pm / 19)", CODES.every(l => (priv[l].match(/<p>[^<]*(?:7 pm|19[ :.h]|19 )[^<]*<\/p>/g) || []).some(p => /server|serveur|servidor|Server|сервер|sunucu|serwer/.test(p))), CODES.filter(l => !(priv[l].match(/<p>[^<]*(?:7 pm|19[ :.h]|19 )[^<]*<\/p>/g) || []).some(p => /server|serveur|servidor|Server|сервер|sunucu|serwer/.test(p))).join());
  /* L'entree n'est plus forcement en tete : d'autres nouveautes du meme jour
     (refonte, 2026-12-06) peuvent passer devant. On la cherche par son texte. */
  const nouv = JSON.parse(lire("nouveautes.json")).find(x => x.d === "2026-12-06" && x.en && /7 pm/.test(x.en[1] || "")) || {};
  T("nouveautes : l'entree du 6/12, dans les 10 langues, sans champ « attend »", nouv.d === "2026-12-06" && !nouv.attend && CODES.every(l => Array.isArray(nouv[l]) && nouv[l].length === 2 && /19|7 pm/.test(nouv[l][1])), nouv.d);
  T("aucun « · » dans les textes neufs", ![page, JSON.stringify(nouv)].some(s => s.includes("·")) && CODES.filter(x => x !== "en").every(l => cles.every(k => !require("../langues/" + l + "/app.js")[k].includes("·"))));

  /* ===== 10. La page ===== */
  const CLE = VAPID.VAPID_PUBLIQUE;
  let postes = [], permission = "default", demandes = 0;
  const w = await ouvrir("fr", {
    attente: 1500,
    avant(win) {
      const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/page", options: { applicationServerKey: null }, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "p", auth: "a" } }; }, unsubscribe: async () => { pm.pris = false; return true; } };
      const pm = { getSubscription: async () => (pm.pris ? sub : null), subscribe: async o => { pm.pris = true; sub.options.applicationServerKey = o.applicationServerKey; return sub; } };
      Object.defineProperty(win.navigator, "serviceWorker", { value: { ready: Promise.resolve({ pushManager: pm }), addEventListener() {} }, configurable: true });
      win.PushManager = function () {};
      win.Notification = { get permission() { return permission; }, requestPermission: cb => { demandes++; permission = "granted"; if (cb) cb("granted"); return Promise.resolve("granted"); } };
      win.fetch = async (u, o) => {
        const s = String(u), rep = (j, st) => ({ status: st || 200, ok: (st || 200) < 300, json: async () => j });
        if (s.includes("/api/partie/notifs")) { postes.push(JSON.parse(o.body)); return rep({ ok: true }); }
        return new Promise(() => {});
      };
    }
  });
  const $ = id => w.document.getElementById(id), cache = id => !$(id) || $(id).classList.contains("hide");
  w.checkBadges = () => {}; w.bxVerifier = () => {};
  T("la ligne est posee a la fin du volet de l'exercice du jour, sous le calendrier", !!$("rjLigne") && $("rjLigne").parentElement.id === "solveDailySidebar" && $("rjLigne") === $("solveDailySidebar").lastElementChild && !!($("calWidget").compareDocumentPosition($("rjLigne")) & 4));
  T("la carte est posee dans le bloc montre apres l'exercice du jour", !!$("rjCarte") && $("rjCarte").parentElement.id === "dailyChallengeBlock" && cache("rjCarte"));
  w.rjRendre();
  T("sans compte : « Crée un compte pour recevoir un rappel le soir. » et le lien, pas d'interrupteur", !cache("rjLigne") && cache("rjBascule") && net($("rjAutre").textContent) === "Crée un compte pour recevoir un rappel le soir. Créer un compte", net($("rjLigne").textContent));
  w.eval("puzzle = Object.assign({}, typeof puzzle === 'object' && puzzle ? puzzle : {}, { daily: true }); delete puzzle.dailyCatchupKey;");
  w.rjExerciceFini(true);
  T("sans compte : pas de carte apres l'exercice du jour", cache("rjCarte"));
  /* Membre, mais le serveur n'a encore rien dit. */
  w.eval('cp = { pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 }');
  w.rjRendre();
  T("membre, serveur pas pret : rien", cache("rjLigne"));
  w.notifsCle(CLE); w.rjServeur(true); await pause(50);
  T("membre, serveur pret : l'interrupteur, eteint, sans note", !cache("rjLigne") && !cache("rjBascule") && $("rjBascule").getAttribute("aria-checked") === "false" && net($("rjBasculeTexte").textContent) === "Me rappeler l'exercice du jour" && cache("rjNote") && cache("rjAutre"), net($("rjLigne").textContent));
  T("rien n'a ete demande au navigateur ni envoye au serveur", demandes === 0 && postes.length === 0);
  /* Un jour rattrape ne propose rien ; l'exercice d'aujourd'hui, si. */
  w.eval("puzzle.dailyCatchupKey = '2026-12-01'"); w.rjExerciceFini(true);
  T("un jour rattrape dans le calendrier : pas de carte", cache("rjCarte"));
  w.eval("delete puzzle.dailyCatchupKey"); w.rjExerciceFini(false);
  T("exercice du jour rate : pas de carte", cache("rjCarte"));
  w.rjExerciceFini(true);
  T("exercice du jour reussi : la carte, avec ses deux boutons", !cache("rjCarte") && /^Veux-tu un rappel pour l'exercice du jour \?Un seul avis, le soir, seulement si tu ne l'as pas encore fait\.Me prévenirNon merci$/.test(net($("rjCarte").textContent)), net($("rjCarte").textContent));
  T("...notee comme montree (elle ne reviendra pas)", w.notifsChoix().ejc === 1 && !w.notifsChoix().ej);
  $("rjCarte").querySelector('[data-rj="non"]').click(); await pause(50);
  T("« Non merci » : la carte part, rien n'est demande", cache("rjCarte") && demandes === 0 && postes.length === 0);
  w.rjExerciceFini(true);
  T("le lendemain, exercice reussi : la carte ne revient pas", cache("rjCarte"));
  /* L'interrupteur. */
  $("rjBascule").click(); await pause(300);
  T("l'interrupteur : le navigateur pose sa question, l'appareil s'abonne avec jour: 1 et corr: 0", demandes === 1 && postes.length === 1 && postes[0].abonner && postes[0].abonner.jour === 1 && postes[0].abonner.corr === 0 && postes[0].abonner.fuseau === -new w.Date().getTimezoneOffset(), postes);
  T("...allume, avec la note « Sur cet appareil, à 19 h, seulement s'il n'est pas fait. »", $("rjBascule").getAttribute("aria-checked") === "true" && net($("rjNote").textContent) === "Sur cet appareil, à 19 h, seulement s'il n'est pas fait." && w.rjAllume() === true, net($("rjNote").textContent));
  T("...l'interrupteur de la correspondance, lui, n'a pas bouge", w.notifsAllumees() === false);
  postes = [];
  $("rjBascule").click(); await pause(300);
  T("eteindre : l'appareil ne servait qu'a cela, il se retire", $("rjBascule").getAttribute("aria-checked") === "false" && postes.length === 1 && typeof postes[0].retirer === "string" && cache("rjNote"), postes);
  /* Avec la correspondance allumee : l'appareil reste abonne. */
  postes = [];
  await w.notifsActiver(); await pause(50);
  T("la correspondance s'allume sans toucher au rappel du jour (corr: 1, jour: 0)", postes.length === 1 && postes[0].abonner.corr === 1 && postes[0].abonner.jour === 0);
  $("rjBascule").click(); await pause(300);
  T("rallumer le rappel du jour : pas de nouvelle question du navigateur, jour: 1 et corr: 1", demandes === 1 && postes[postes.length - 1].abonner.jour === 1 && postes[postes.length - 1].abonner.corr === 1);
  postes = [];
  await w.notifsCouper(); await pause(50);
  T("eteindre la correspondance : l'appareil reste abonne pour le rappel du jour (corr: 0, jour: 1)", postes.length === 1 && postes[0].abonner && postes[0].abonner.corr === 0 && postes[0].abonner.jour === 1, postes);
  postes = [];
  await w.rjCouper(); await pause(50);
  T("eteindre le rappel du jour, dernier besoin : l'appareil se retire", postes.length === 1 && typeof postes[0].retirer === "string");
  /* Notifications bloquees dans le navigateur. */
  permission = "denied"; w.rjRendre();
  T("notifications bloquees : c'est dit, avec « Comment faire »", /bloquées pour chang64/.test(net($("rjNote").textContent)) && !cache("rjAide") && net($("rjAideTitre").textContent) === "Comment faire", net($("rjLigne").textContent));
  permission = "granted"; w.rjRendre();
  /* Le toucher d'une notification, page ouverte. */
  let ouvert = null;
  w.eval("window.__sm = setMode");
  const avant = w.setMode; w.setMode = (m, o) => { ouvert = [m, o]; };
  w.notifsToucher({ c64: "notif", g: "jour", id: "" });
  w.setMode = avant;
  T("toucher la notification, page ouverte : l'exercice du jour", !!ouvert && ouvert[0] === "puzzles" && ouvert[1] && ouvert[1].daily === true, ouvert);
  /* Rien ne deborde a 360 px : pas de mot plus long que la place, dans les 10 langues. */
  const longs = [];
  for (const l of CODES.filter(x => x !== "en")) { const d = require("../langues/" + l + "/app.js"); for (const k of cles) for (const mot of d[k].split(/[\s ]+/)) if (mot.length > 24) longs.push(l + ":" + mot); }
  T("aucun mot de plus de 24 lettres dans les phrases neuves (360 px)", !longs.length, longs.join(" | "));

  try { w.close(); } catch (e) {}
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
