/* Verification automatique de chang64.
   Lancement : node tests/check_rappel_tournois.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Rappel des tournois du week-end (2026-12-01, QCM d'Alexandre : reglages
   separes de la correspondance, silence de 22 h a 8 h, deux interrupteurs,
   lien dans la carte de Jouer). Ce que ce test garde :
   - le serveur (worker-parties/rappels.js, notifs.js) : le bon des deux
     declencheurs a 16 h 50 a Paris, ete comme hiver ; le rappel garde par
     compte ; les envois par lots de 30, chiffres, vers les seuls appareils
     d'un membre qui l'a demande pour ce jour, session ouverte, fiche
     publique, pas eleve d'une Classe, pas la nuit ; un seul envoi par
     tournoi ; rien interrupteur eteint ; les avis de la correspondance ne
     vont plus a un appareil abonne pour le seul rappel (corr = 0) ;
   - le compte : la suppression efface le rappel, l'export le montre ;
   - la page (jsdom) : le lien « Me prevenir → » dans la carte de Jouer, les
     deux interrupteurs de Mes tournois, la carte « Autoriser » d'abord ;
   - les dix langues : phrases de la page, textes de la notification,
     paragraphe Confidentialite. */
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
const net = s => String(s || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
const MIN = 60e3;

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
  const R = await import(pathToFileURL(path.join(SRC, "worker-parties", "rappels.js")).href);
  const W = await import(pathToFileURL(path.join(SRC, "worker-parties", "index.js")).href);

  /* ===== 1. L'heure : 16 h 50 a Paris, ete comme hiver ===== */
  const hiver = Date.UTC(2026, 11, 5, 15, 50), ete = Date.UTC(2027, 5, 5, 14, 50);   /* samedi 5 decembre, samedi 5 juin */
  T("hiver : le passage de 15 h 50 UTC (16 h 50 a Paris) rappelle le tournoi du samedi", (R.tournoiARappeler(hiver) || {}).id === "2026-12-05-17" && R.tournoiARappeler(hiver).dimanche === false, R.tournoiARappeler(hiver));
  T("hiver : le passage de 14 h 50 UTC ne fait rien", R.tournoiARappeler(Date.UTC(2026, 11, 5, 14, 50)) === null);
  T("ete : le passage de 14 h 50 UTC (16 h 50 a Paris) rappelle le tournoi", (R.tournoiARappeler(ete) || {}).id === "2027-06-05-17");
  T("ete : le passage de 15 h 50 UTC (16 h 50... 17 h 50 a Paris) ne fait rien", R.tournoiARappeler(Date.UTC(2027, 5, 5, 15, 50)) === null);
  T("le dimanche est reconnu", (R.tournoiARappeler(Date.UTC(2026, 11, 6, 15, 50)) || {}).dimanche === true);
  T("un mardi : rien", R.tournoiARappeler(Date.UTC(2026, 11, 1, 15, 50)) === null);
  const wr = lire("worker-parties/wrangler.toml");
  T("wrangler.toml : jours en toutes lettres (chez Cloudflare 1 = dimanche), jamais en chiffres", !/\* \* [0-9,]+"/.test(wr));
  T("wrangler.toml : les deux declencheurs, en plus de celui de chaque heure", /crons = \["17 \* \* \* \*", "50 14 \* \* sat,sun", "50 15 \* \* sat,sun"\]/.test(wr) && R.CRONS_RAPPEL.every(c => wr.includes('"' + c + '"')));

  /* ===== 2. La base : le rappel, corr, les lots ===== */
  const paire = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = paire.privateKey.export({ format: "jwk" });
  const VAPID = { VAPID_PUBLIQUE: Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]).toString("base64url"), VAPID_PRIVEE: jwk.d };
  const recus = [];
  const service = async (url, init) => { recus.push({ url, init }); return new Response(null, { status: 201 }); };
  const env = Object.assign({ DB: fausseD1(), NOTIFS_ENVOI: service, TOURNOIS: "1" }, VAPID);
  const now0 = hiver;
  const membres = {};
  const membre = (id, pseudo, o) => {
    o = o || {};
    env.DB.brut.prepare("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu, prive) VALUES (?, ?, ?, 'x', 'x', ?, ?, ?)").run(id, pseudo.toLowerCase(), pseudo, now0, now0, o.prive ? 1 : 0);
    env.DB.brut.prepare("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)").run("j" + id, id, now0, now0);
    membres[pseudo] = { id, jeton: "j" + id, pseudo, app: [] };
    return membres[pseudo];
  };
  const abonner = async (m, nom, corr, fuseau) => {
    const a = appareil(nom); m.app.push(a);
    const r = await N.notifsEcrire(env, { id: m.id, jeton: m.jeton }, { abonner: { endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth, langue: "fr", fuseau: fuseau === undefined ? 60 : fuseau, corr } }, now0);
    return r;
  };
  const anna = membre(1, "Anna"), bob = membre(2, "Bob"), cle = membre(3, "Cle", { prive: true }), eleve = membre(4, "Eleve"), dim = membre(5, "Dim"), nuit = membre(6, "Nuit"), sans = membre(7, "Sans");
  T("abonner un appareil pour le seul rappel (corr: 0)", (await abonner(anna, "anna-tel", 0)).ok === true);
  T("...la colonne corr le garde", env.DB.brut.prepare("SELECT corr FROM abonnements WHERE endpoint = ?").get(anna.app[0].endpoint).corr === 0);
  await abonner(bob, "bob-tel"); await abonner(cle, "cle-tel"); await abonner(eleve, "eleve-tel"); await abonner(dim, "dim-tel"); await abonner(sans, "sans-tel");
  await abonner(nuit, "nuit-tel", 1, 7 * 60);   /* Jakarta : 16 h 50 a Paris = 22 h 50 la-bas */
  T("un abonnement sans corr (page d'avant) vaut corr = 1", env.DB.brut.prepare("SELECT corr FROM abonnements WHERE endpoint = ?").get(bob.app[0].endpoint).corr === 1);
  /* Une classe (sorte 1) pour Eleve. */
  env.DB.brut.prepare("INSERT INTO groupes (id, sorte, prof, code, cree, vu) VALUES (1, 1, 2, 'ABCDEF', ?, ?)").run(now0, now0);
  env.DB.brut.prepare("INSERT INTO groupes_membres (groupe_id, compte_id, cree) VALUES (1, 4, ?)").run(now0);
  const rappel = async (m, j) => N.notifsEcrire(env, { id: m.id, jeton: m.jeton }, { rappel: j }, now0);
  T("poser un rappel : samedi", (await rappel(anna, 1)).ok === true && (await N.rappelLire(env, anna.id)) === 1);
  T("...le changer : les deux jours", (await rappel(anna, 3)).ok === true && (await N.rappelLire(env, anna.id)) === 3);
  T("un rappel hors de 0 a 3 est refuse", (await rappel(anna, 4)).statut === 400 && (await rappel(anna, "1")).statut === 400);
  for (const m of [bob, cle, eleve, nuit]) await rappel(m, 1);
  await rappel(dim, 2);
  T("eteindre les deux jours efface la ligne", (await rappel(sans, 3)).ok && (await rappel(sans, 0)).ok && !env.DB.brut.prepare("SELECT 1 FROM rappels_tournoi WHERE compte_id = 7").get());

  /* Des appareils en plus pour Bob, pour passer un lot (30) : sessions differentes, un par membre fictif. */
  for (let i = 0; i < 40; i++) { const m = membre(100 + i, "Lot" + i); await abonner(m, "lot-" + String(i).padStart(2, "0")); await rappel(m, 3); }
  const lot1 = await N.rappelsLot(env, N.RAPPEL_SAMEDI, "");
  T("un lot : 30 appareils au plus, tries par adresse", lot1.length === 30 && lot1.every((a, i) => !i || lot1[i - 1].endpoint < a.endpoint));
  const tous = [];
  for (let apres = "", l; (l = await N.rappelsLot(env, N.RAPPEL_SAMEDI, apres)).length; apres = l[l.length - 1].endpoint) tous.push(...l);
  const qui = new Set(tous.map(a => a.pseudo));
  T("samedi : Anna, Bob, Nuit et les 40, chacun une fois", tous.length === 43 && qui.has("Anna") && qui.has("Bob") && qui.has("Nuit") && new Set(tous.map(a => a.endpoint)).size === 43, tous.length);
  T("...ni la fiche privee, ni l'eleve d'une classe, ni celui du dimanche", !qui.has("Cle") && !qui.has("Eleve") && !qui.has("Dim"));
  T("dimanche : Dim, Anna (les deux jours) et les 40", (await (async () => { const s = new Set(); for (let apres = "", l; (l = await N.rappelsLot(env, N.RAPPEL_DIMANCHE, apres)).length; apres = l[l.length - 1].endpoint) l.forEach(a => s.add(a.pseudo)); return s.size === 42 && s.has("Dim") && s.has("Anna") && !s.has("Bob"); })()));
  /* Session fermee : plus d'envoi. */
  env.DB.brut.prepare("DELETE FROM jetons WHERE compte_id = 2").run();
  T("une session fermee sur l'appareil : plus de rappel", !(await N.rappelsLot(env, 1, "")).some(a => a.pseudo === "Bob") && !(await N.rappelsLot(env, 1, "lot-29")).some(a => a.pseudo === "Bob"));
  env.DB.brut.prepare("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES ('j2', 2, ?, ?)").run(now0, now0);

  /* ===== 3. L'objet « rappels-<id> » : les lots, un seul envoi ===== */
  const stock = new Map(); let reveil = null;
  const ctx = { storage: { get: async k => stock.get(k), put: async (k, v) => { stock.set(k, JSON.parse(JSON.stringify(v))); }, setAlarm: async t => { reveil = t; }, deleteAll: async () => stock.clear() } };
  recus.length = 0;
  T("hors de 16 h 50 : l'objet refuse de commencer", (await R.rappelsDebut(ctx, env, Date.UTC(2026, 11, 5, 14, 50), "2026-12-05-17")).status === 409 && !stock.size);
  T("16 h 50 : l'objet commence et se reveille tout de suite", (await R.rappelsDebut(ctx, env, now0, "2026-12-05-17")).status === 204 && reveil === now0);
  let tours = 0;
  while (stock.get("rp") && !stock.get("rp").fini && tours < 10) { await R.rappelsAlarme(ctx, env, now0 + tours * 2000); tours++; }
  const rp = stock.get("rp");
  T("deux reveils pour 43 appareils (30 + 13), deux secondes d'ecart", tours === 2 && rp.fini === 1, tours);
  T("42 envois : la nuit de l'appareil (Jakarta, 22 h 50) est respectee", recus.length === 42 && rp.n === 42 && !recus.some(x => x.url.includes("nuit-tel")), recus.length);
  const envoiAnna = recus.find(x => x.url === anna.app[0].endpoint);
  const msg = envoiAnna ? dechiffrer(anna.app[0], envoiAnna.init.body) : {};
  T("le message, dechiffre : titre du samedi, « commence dans 10 minutes », lien vers le tournoi", msg.t === "Tournoi du samedi" && msg.c === "Le tournoi commence dans 10 minutes, tu peux entrer." && msg.g === "tournoi" && msg.l === "fr", msg);
  T("urgence high, pas de Topic vers Apple sans raison, et une duree de vie jusqu'a la fin du tournoi", envoiAnna && envoiAnna.init.headers.Urgency === "high" && +envoiAnna.init.headers.TTL === Math.floor((Date.UTC(2026, 11, 5, 16, 30) - now0) / 1000));
  recus.length = 0;
  T("un second passage le meme jour ne renvoie rien", (await R.rappelsDebut(ctx, env, now0 + MIN, "2026-12-05-17")).status === 204 && (await R.rappelsAlarme(ctx, env, now0 + MIN), recus.length === 0));
  T("l'objet s'efface le lendemain", (await R.rappelsAlarme(ctx, env, Date.UTC(2026, 11, 6, 17, 0)), stock.size === 0));
  /* Interrupteur reserve a deux pseudos (essais) : eux seuls. */
  stock.clear(); recus.length = 0;
  const envEssai = Object.assign({}, env, { TOURNOIS: "Anna,Dim" });
  await R.rappelsDebut(ctx, envEssai, now0, "2026-12-05-17");
  for (let i = 0; i < 5 && stock.get("rp") && !stock.get("rp").fini; i++) await R.rappelsAlarme(ctx, envEssai, now0 + i * 2000);
  T("interrupteur « Anna,Dim » : seule Anna est prevenue le samedi", recus.length === 1 && recus[0].url === anna.app[0].endpoint, recus.length);
  /* Interrupteur eteint : le declencheur ne fait rien. */
  let appele = 0;
  const envEteint = Object.assign({}, env, { TOURNOIS: "0", PARTIES: { idFromName: x => x, get: () => ({ fetch: async () => { appele++; return new Response(null, { status: 204 }); } }) } });
  T("interrupteur eteint : le declencheur ne reveille rien", (await R.rappelsLancer(envEteint, now0)) === false && appele === 0);
  const envAllume = Object.assign({}, envEteint, { TOURNOIS: "1" });
  T("interrupteur allume : le declencheur reveille l'objet « rappels-2026-12-05-17 »", (await R.rappelsLancer(envAllume, now0)) === true && appele === 1);
  T("...mais pas au mauvais des deux passages", (await R.rappelsLancer(envAllume, Date.UTC(2026, 11, 5, 14, 50))) === false && appele === 1);
  const idx = lire("worker-parties/index.js");
  T("index.js : scheduled() passe la main a rappels.js pour ses deux declencheurs", /CRONS_RAPPEL\.includes\(evenement\.cron\)\) \{ await rappelsLancer\(env, Date\.now\(\)\); return; \}/.test(idx));
  T("index.js : l'objet « rappels- » recoit /rappels-lancer et ses reveils", idx.includes('url.pathname === "/rappels-lancer"') && /rappelsEnCours\(this\.ctx\)\) return rappelsAlarme\(this\.ctx, this\.env, now\)/.test(idx));
  T("index.js : la route refuse un rappel tant que l'interrupteur est eteint pour ce membre", /d\.rappel !== undefined && !ouvertA\(env, s\.pseudo\)\) return erreur\("ferme", 404\)/.test(idx));

  /* ===== 4. La correspondance n'ecrit plus a un appareil du seul rappel ===== */
  recus.length = 0;
  const nPrev = await N.prevenir(env, anna.id, "tour", { adv: "Bob", cad: 7, partie: "abcdefghjkmn" }, Date.UTC(2026, 11, 5, 12, 0));
  T("avis de correspondance pour Anna (appareil corr = 0) : rien", nPrev === 0 && recus.length === 0);
  await N.prevenir(env, bob.id, "tour", { adv: "Anna", cad: 7, partie: "abcdefghjkmn" }, Date.UTC(2026, 11, 5, 12, 0));
  T("...pour Bob (corr = 1) : envoye comme avant", recus.length === 1);

  /* ===== 5. Le compte : suppression et export ===== */
  const compte = lire("functions/api/compte/[[route]].js");
  T("suppression du compte : le rappel part", /DELETE FROM rappels_tournoi WHERE compte_id = \?1/.test(compte));
  T("export du compte : le rappel et le reglage corr de chaque appareil", /rappel_des_tournois:/.test(compte) && /parties_par_correspondance:/.test(compte));
  const schema = lire("compte-schema.sql");
  T("schema : la table rappels_tournoi et la colonne corr", /CREATE TABLE IF NOT EXISTS rappels_tournoi/.test(schema) && /corr INTEGER NOT NULL DEFAULT 1/.test(schema));

  /* ===== 6. Les textes ===== */
  T("la notification : titre et corps dans les 10 langues", CODES.every(l => { const c = N.composer(l, "tournoi", { dimanche: 1 }); return c.t && c.c && /10/.test(c.c); }));
  const cles = ["Reminder on →", "Notify me →", "Notified on Saturday and Sunday at {time}", "Notified on Saturday at {time}", "Notified on Sunday at {time}", "Change",
    "On iPhone and iPad, install chang64 to be notified.", "Close", "To be notified, allow notifications on this device.", "Allow",
    "Notify me at {time}, when entry opens", "On Saturday", "On Sunday", "A notification on this device, never between 10 pm and 8 am. You can remove it at any time."];
  const manque = [];
  for (const l of CODES.filter(x => x !== "en")) { const d = require("../langues/" + l + "/app.js"); for (const k of cles) if (!d[k]) manque.push(l + ":" + k); }
  T("les phrases de la page dans les 9 autres langues", !manque.length, manque.slice(0, 5).join(" | "));
  const priv = { en: JSON.parse(lire("legal_en.json")).privacy };
  for (const l of CODES.filter(x => x !== "en")) priv[l] = require("../langues/" + l + "/app.js")["@privacy"];
  T("Confidentialite : le paragraphe du rappel dans les 10 langues (16:50 / 16 h 50, Paris)", CODES.every(l => /16[:.h ]+50|4:50 pm/.test(priv[l]) && /Par[ií]s|Paris|Parigi|Парижск|Pariser|paryskiego/i.test(priv[l])), CODES.filter(l => !/16[:.h ]+50|4:50 pm/.test(priv[l])).join());
  T("service worker : la notification du tournoi ouvre #tournoi", /d\.g==="tournoi"\?"#tournoi"/.test(lire("build_site.js")));

  /* ===== 7. La page ===== */
  const SAMEDI = Date.UTC(2026, 11, 5, 16, 0), CLE = VAPID.VAPID_PUBLIQUE;
  let maintenant = SAMEDI - 3 * 3600e3, rappelServeur = 0, postes = [], permission = "default";
  const w = await ouvrir("fr", {
    attente: 1500,
    avant(win) {
      const Vraie = win.Date;
      class FausseDate extends Vraie { constructor(...a) { if (a.length) super(...a); else super(maintenant); } static now() { return maintenant; } }
      win.Date = FausseDate;
      /* Un navigateur qui sait les notifications. */
      const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/page", options: { applicationServerKey: null }, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "p", auth: "a" } }; }, unsubscribe: async () => true };
      const pm = { getSubscription: async () => (pm.pris ? sub : null), subscribe: async o => { pm.pris = true; sub.options.applicationServerKey = o.applicationServerKey; return sub; } };
      Object.defineProperty(win.navigator, "serviceWorker", { value: { ready: Promise.resolve({ pushManager: pm }), addEventListener() {} }, configurable: true });
      win.PushManager = function () {};
      win.Notification = { get permission() { return permission; }, requestPermission: cb => { permission = "granted"; if (cb) cb("granted"); return Promise.resolve("granted"); } };
      win.fetch = async (u, o) => {
        const s = String(u), rep = (j, st) => ({ status: st || 200, ok: (st || 200) < 300, json: async () => j });
        if (s.includes("/api/partie/notifs")) { const d = JSON.parse(o.body); postes.push(d); if (d.rappel !== undefined) rappelServeur = d.rappel; return rep({ ok: true }); }
        if (s.includes("/api/partie/tournoi")) return rep({ actif: 1, h: maintenant, max: 300, prochain: { id: "2026-12-05-17", debut: SAMEDI, fin: SAMEDI + 30 * MIN, inscription: SAMEDI - 10 * MIN, cad: 1 }, ferme: null, arene: null, rappel: rappelServeur, cle: CLE });
        if (s.includes("/api/tournoi/liste")) return rep({ h: maintenant, prochain: null, recents: [], miens: [], compteurs: { n: 0, podium: 0, v: 0 } });
        return new Promise(() => {});
      };
    }
  });
  const $ = id => w.document.getElementById(id);
  w.checkBadges = () => {}; w.bxVerifier = () => {};
  w.eval('cp = { pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 }');
  w.bxEtat().c.tournois = 1;
  w.setMode("jouer"); await pause(50);
  await w.lotCharger("tournoi"); await w.tnCarteMaj(); await pause(100);
  const lien = $("tnCarte") && $("tnCarte").querySelector("[data-tn-rappel]");
  T("Jouer, samedi : « Me prévenir → » DANS la carte, a cote de « Les règles → »", !!lien && net(lien.textContent) === "Me prévenir →" && lien.parentElement.classList.contains("tn-liens") && /Les règles/.test(net(lien.parentElement.textContent)), $("tnCarte") && net($("tnCarte").textContent));
  lien.click(); await pause(400);
  const vue = $("menuTournoisVue");
  T("le lien ouvre Mes tournois, directement sur la carte « Autoriser » (notifications pas encore permises)", !vue.hidden && /autorise les notifications sur cet appareil/.test(net(vue.textContent)) && !!vue.querySelector('[data-mt-rp="autoriser"]'), net(vue.textContent).slice(0, 200));
  vue.querySelector('[data-mt-rp="autoriser"]').click(); await pause(300);
  T("« Autoriser » : le navigateur pose sa question, l'appareil s'abonne sans les avis de correspondance (corr: 0)", permission === "granted" && postes.some(p => p.abonner && p.abonner.corr === 0));
  const bascules = () => [...vue.querySelectorAll('[data-mt-rp="jour"]')];
  T("puis les deux interrupteurs, eteints, et l'heure de l'appareil (16:50 a Paris)", bascules().length === 2 && bascules().every(b => b.getAttribute("aria-checked") === "false") && /Me prévenir à 1\d:50, quand l'entrée ouvre/.test(net(vue.textContent)), net(vue.textContent).slice(0, 220));
  bascules()[0].click(); await pause(300);
  T("« Le samedi » : le serveur recoit rappel: 1", rappelServeur === 1 && bascules()[0].getAttribute("aria-checked") === "true");
  bascules()[1].click(); await pause(300);
  T("« Le dimanche » en plus : rappel: 3", rappelServeur === 3);
  vue.querySelector('[data-mt-rp="fermer"]').click(); await pause(100);
  T("fermé : « Prévenu le samedi et le dimanche à … » et « Modifier »", /Prévenu le samedi et le dimanche à 1\d:50/.test(net(vue.textContent)) && !!vue.querySelector('[data-mt-rp="ouvrir"]'));
  T("...et la carte de Jouer dit « Rappel posé → »", /Rappel posé →/.test(net($("tnCarte").textContent)));
  vue.querySelector('[data-mt-rp="ouvrir"]').click(); await pause(100);
  bascules()[0].click(); await pause(300); bascules()[1].click(); await pause(300);
  T("tout eteindre : rappel: 0, et l'appareil se retire (il ne servait qu'au rappel)", rappelServeur === 0 && postes.some(p => typeof p.retirer === "string"));
  /* Fiche privee : ni lien ni interrupteurs. */
  w.eval('TN.j.ferme = "prive"'); w.tnCarteDessiner();
  T("fiche privee : pas de lien de rappel dans la carte", !$("tnCarte").querySelector("[data-tn-rappel]"));
  /* Inscriptions ouvertes : le rappel a fait son travail, le lien s'en va (essai du 5/12). */
  w.eval('TN.j.ferme = null; TN.j.prochain = Object.assign({}, TN.j.prochain, { inscription: tnMaintenant() - 1000, debut: tnMaintenant() + 60000 })'); w.tnCarteDessiner();
  T("inscriptions ouvertes : « J'entre → », sans lien de rappel", /J'entre →/.test(net($("tnCarte").textContent)) && !$("tnCarte").querySelector("[data-tn-rappel]"), net($("tnCarte").textContent));
  w.eval('TN.j.prochain = Object.assign({}, TN.j.prochain, { debut: tnMaintenant() - 1000 })'); w.tnCarteDessiner();
  T("tournoi en cours : « Retour au tournoi → » ou « J'entre → », sans lien de rappel", /En cours/.test(net($("tnCarte").textContent)) && !$("tnCarte").querySelector("[data-tn-rappel]"), net($("tnCarte").textContent));

  try { w.close(); } catch (e) {}
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
