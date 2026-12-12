/* Verification automatique de chang64.
   Lancement : node tests/check_notifs_membres.js

   Ce que ce test garde (2026-12-12, choix « A partout » d'Alexandre) : les
   avis entre membres, cote serveur (worker-parties/notifs.js et la route
   notifs de worker-parties/index.js).
   - Un membre lance un duel (d'exercices, de Chang Sprint, de Coordonnees) :
     l'autre est prevenu, « Anna te defie ». Il le releve : celui qui l'a
     lance est prevenu, « Bob a releve ton defi ».
   - Une invitation a une partie en direct previent l'invite.
   - Seulement sur les appareils qui le veulent (colonne abonnements.defis) ;
     sans la colonne, rien ne part et rien n'echoue.
   - Le serveur relit la ligne du defi : seul l'auteur annonce son defi,
     seul le destinataire sa reponse, dans les dix minutes ; un meme membre
     ne fait sonner un autre qu'une fois toutes les trois heures.
   - La nuit de l'appareil (22 h - 8 h) : rien tout de suite, un avis a 8 h. */
const path = require("path"), { pathToFileURL } = require("url"), crypto = require("crypto");
process.removeAllListeners("warning"); process.on("warning", () => {});

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + (typeof d === "string" ? d : JSON.stringify(d)) : "")); } };

const { fausseD1 } = require("../serveur_local.js");
const { fauxCloudflare } = require("../worker-parties/faux_cloudflare.js");
const VRAI_NOW = Date.now;
let decalage = 0;
Date.now = () => VRAI_NOW() + decalage;
const avancer = ms => { decalage += ms; };
const MIN = 60e3, HEURE = 3600e3;

/* Un appareil et le dechiffrement de reference (RFC 8291), comme dans
   check_notifs_serveur.js. */
const appareils = {};
function appareil(nom) {
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const secret = crypto.randomBytes(16);
  const a = { endpoint: "https://fcm.googleapis.com/fcm/send/" + nom, p256dh: ecdh.getPublicKey().toString("base64url"), auth: secret.toString("base64url"), ecdh, secret, recus: [] };
  appareils[a.endpoint] = a;
  return a;
}
function dechiffrer(a, corps) {
  const b = Buffer.from(corps);
  const sel = b.subarray(0, 16), n = b[20], serveur = b.subarray(21, 21 + n), chiffre = b.subarray(21 + n);
  const partage = a.ecdh.computeSecret(serveur);
  const ikm = Buffer.from(crypto.hkdfSync("sha256", partage, a.secret, Buffer.concat([Buffer.from("WebPush: info\0"), a.ecdh.getPublicKey(), serveur]), 32));
  const cek = Buffer.from(crypto.hkdfSync("sha256", ikm, sel, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(crypto.hkdfSync("sha256", ikm, sel, Buffer.from("Content-Encoding: nonce\0"), 12));
  const d = crypto.createDecipheriv("aes-128-gcm", cek, nonce);
  d.setAuthTag(chiffre.subarray(chiffre.length - 16));
  const clair = Buffer.concat([d.update(chiffre.subarray(0, chiffre.length - 16)), d.final()]);
  let i = clair.length - 1;
  while (i >= 0 && clair[i] === 0) i--;
  return clair.subarray(0, i).toString("utf8");
}

(async () => {
  const N = await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "notifs.js")).href);
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "index.js")).href);

  /* ===== 1. Les textes ===== */
  {
    let manque = [];
    for (const l of N.LANGUES) {
      for (const g of ["defi", "defiFini", "direct"]) {
        for (const sorte of g === "defi" ? ["e", "s", "c"] : ["e"]) {
          const x = N.composer(l, g, { adv: "Lina", sorte });
          if (!x.t || !x.c || !x.t.includes("Lina") || /\{|\}/.test(x.t + x.c)) manque.push(l + ":" + g + ":" + sorte);
        }
      }
    }
    T("les trois avis existent dans les 10 langues, avec le pseudo dans le titre", manque.length === 0, manque);
    const fr = N.composer("fr", "defi", { adv: "Lina", sorte: "s" });
    T("francais : « Lina te defie », le Chang Sprint nomme", fr.t === "Lina te défie" && fr.c.startsWith("Un duel de Chang Sprint"), fr);
    let colle = [];
    for (const g of ["defi", "defiFini", "direct"]) for (const sorte of ["e", "s", "c"]) { const x = N.composer("fr", g, { adv: "A", sorte }); if (/ [:;!?]/.test(x.t + x.c)) colle.push(g + sorte); }
    T("francais : une espace insecable avant « : », jamais une espace simple", colle.length === 0, colle);
    T("la sorte d'un duel se lit dans sa serie", N.sorteDefi("0a1b2c3d4e5f6g7h8i9j") === "e" && N.sorteDefi("s" + "0001".repeat(120)) === "s" && N.sorteDefi("c123456w") === "c");
    T("une langue inconnue retombe sur l'anglais", N.composer("xx", "defiFini", { adv: "Max" }).t === "Max took up your challenge");
    /* Le balayage du matin, fonction pure. */
    const utc = (h, m) => Date.UTC(2026, 11, 20, h, m || 0);
    const r = (x, d, n) => N.defiARattraper(Object.assign({ fuseau: 0, recu: 1, cree: 0, repondu: 0 }, x), d, n).map(e => e.genre).join();
    T("defi recu a 23 h : annonce au passage qui suit 8 h, une seule fois", r({ cree: utc(1, 0) - 2 * HEURE }, utc(7, 17), utc(8, 17)) === "defi" && r({ cree: utc(1, 0) - 2 * HEURE }, utc(8, 17), utc(9, 17)) === "");
    T("defi recu de jour : rien a rattraper (parti tout de suite)", r({ cree: utc(15) }, utc(15), utc(16)) === "");
    T("defi releve a 3 h : annonce a 8 h a celui qui l'a lance", r({ recu: 0, repondu: utc(3) }, utc(7, 17), utc(8, 17)) === "defiFini");
  }

  /* ===== 2. Avec le serveur ===== */
  const paire = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = paire.privateKey.export({ format: "jwk" });
  const VAPID = { VAPID_PUBLIQUE: Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]).toString("base64url"), VAPID_PRIVEE: jwk.d };
  let appels = [];
  const service = async (url, init) => {
    const a = appareils[url];
    appels.push(url);
    if (!a) return new Response(null, { status: 404 });
    a.recus.push(Object.assign(JSON.parse(dechiffrer(a, init.body)), { entetes: init.headers }));
    return new Response(null, { status: 201 });
  };
  const env = Object.assign({ DB: fausseD1(), NOTIFS_ENVOI: service }, VAPID);
  const faux = fauxCloudflare(mod.Partie, env);
  env.PARTIES = faux.espace;
  N._oublier();
  const sql = (q, ...a) => env.DB.brut.prepare(q).all(...a);
  const run = (q, ...a) => env.DB.brut.prepare(q).run(...a);
  const cookies = {}, ids = {};
  let numero = 0;
  for (const pseudo of ["Anna", "Bob", "Cleo"]) {
    const jeton = crypto.randomBytes(32).toString("base64url"), id = ++numero, now = Date.now();
    run("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu) VALUES (?, ?, ?, 'x', 'x', ?, ?)", id, pseudo.toLowerCase(), pseudo, now, now);
    run("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)", crypto.createHash("sha256").update(jeton).digest("base64url"), id, now, now);
    cookies[pseudo] = "__Secure-c64=" + jeton;
    ids[pseudo] = id;
  }
  const post = async (route, corps, qui) => {
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/" + route, {
      method: "POST", headers: { Origin: "https://chang64.com", Cookie: cookies[qui], "Content-Type": "application/json" }, body: JSON.stringify(corps)
    }), env);
    return Object.assign({ s: r.status }, await r.json().catch(() => ({})));
  };
  const fuseauPour = heure => { let f = Math.round(heure * 60 - (Date.now() / 60000) % 1440); while (f < -720) f += 1440; while (f > 840) f -= 1440; return f; };
  const abonner = (qui, a, heure, defis) => post("notifs", { abonner: Object.assign({ endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth, langue: "fr", fuseau: fuseauPour(heure) }, defis === undefined ? {} : { defis }) }, qui);
  const tel = { Anna: appareil("anna"), Bob: appareil("bob"), Cleo: appareil("cleo") };
  const vider = () => { for (const a of Object.values(appareils)) a.recus = []; appels = []; };
  const recu = qui => tel[qui].recus;
  const defi = (de, a, exos) => run("INSERT INTO defis (de, a, exos, r1, t1, cree) VALUES (?, ?, ?, ?, ?, ?)", ids[de], ids[a], exos || "0a1b2c3d4e5f6g7h8i9j", "22110", 90, Date.now()).lastInsertRowid;
  const relever = id => run("UPDATE defis SET r2 = '21100', t2 = 80, repondu = ? WHERE id = ?", Date.now(), id);
  const attendre = () => new Promise(r => setTimeout(r, 30));

  /* --- L'interrupteur de l'appareil --- */
  T("abonnement avec defis : 1, accepte et garde", (await abonner("Bob", tel.Bob, 12, 1)).ok === true && sql("SELECT defis FROM abonnements WHERE compte_id = ?", ids.Bob)[0].defis === 1);
  await abonner("Bob", tel.Bob, 12);
  T("une page qui ne dit rien des defis ne change pas le choix", sql("SELECT defis FROM abonnements WHERE compte_id = ?", ids.Bob)[0].defis === 1);
  T("Anna et Cleo : Anna veut les defis, Cleo non", (await abonner("Anna", tel.Anna, 12, 1)).ok === true && (await abonner("Cleo", tel.Cleo, 12, 0)).ok === true);

  /* --- Un defi lance --- */
  vider();
  let d1 = Number(defi("Anna", "Bob", "s" + "0001".repeat(120)));
  let r = await post("notifs", { avis: "defi", id: d1 }, "Anna");
  await attendre();
  T("Anna annonce son defi : Bob est prevenu", r.ok === true && recu("Bob").length === 1, [r, recu("Bob")]);
  T("le texte : « Anna te defie », un duel de Chang Sprint, genre defi", recu("Bob")[0] && recu("Bob")[0].t === "Anna te défie" && /Chang Sprint/.test(recu("Bob")[0].c) && recu("Bob")[0].g === "defi" && recu("Bob")[0].l === "fr", recu("Bob")[0]);
  T("un defi attend des jours : l'avis vit deux jours, urgence haute", recu("Bob")[0] && recu("Bob")[0].entetes.TTL === String(2 * 86400) && recu("Bob")[0].entetes.Urgency === "high");
  T("Anna n'a rien recu", recu("Anna").length === 0);
  vider();
  const d2 = Number(defi("Anna", "Bob"));
  await post("notifs", { avis: "defi", id: d2 }, "Anna"); await attendre();
  T("un second defi d'Anna a Bob dans les 3 heures : pas de second avis", recu("Bob").length === 0);
  T("Bob ne peut pas annoncer un defi qu'il n'a pas lance", (await post("notifs", { avis: "defi", id: d2 }, "Bob")).s === 404);
  T("un numero qui n'est pas un nombre entier est refuse", (await post("notifs", { avis: "defi", id: "1" }, "Anna")).s === 400);
  avancer(11 * MIN);
  const d3 = Number(defi("Cleo", "Bob"));
  avancer(11 * MIN);
  T("plus de dix minutes apres l'envoi : refuse", (await post("notifs", { avis: "defi", id: d3 }, "Cleo")).s === 404);

  /* --- Le defi releve --- */
  vider();
  relever(d1);
  r = await post("notifs", { avis: "defiFini", id: d1 }, "Bob"); await attendre();
  T("Bob releve le defi : Anna est prevenue, « Bob a releve ton defi »", r.ok === true && recu("Anna").length === 1 && recu("Anna")[0].t === "Bob a relevé ton défi" && recu("Anna")[0].g === "defiFini", recu("Anna"));
  T("la fin d'un duel peut attendre : urgence normale", recu("Anna")[0] && recu("Anna")[0].entetes.Urgency === "normal");
  await post("notifs", { avis: "defiFini", id: d1 }, "Bob"); await attendre();
  T("une reponse ne sonne qu'une fois", recu("Anna").length === 1);
  T("Anna ne peut pas annoncer la reponse de Bob, ni un defi pas encore releve", (await post("notifs", { avis: "defiFini", id: d1 }, "Anna")).s === 404 && (await post("notifs", { avis: "defiFini", id: d2 }, "Bob")).s === 404);

  /* --- Un appareil qui ne veut pas les defis --- */
  vider();
  const d4 = Number(defi("Anna", "Cleo"));
  await post("notifs", { avis: "defi", id: d4 }, "Anna"); await attendre();
  T("Cleo a dit non aux defis sur son appareil : rien ne part", appels.length === 0 && recu("Cleo").length === 0);

  /* --- Invitation en direct --- */
  vider();
  avancer(3 * HEURE + MIN);
  const inv = await post("creer", { cad: 0, adv: "Bob" }, "Anna"); await attendre();
  T("une invitation en direct previent Bob, « Anna t'invite »", !!inv.id && recu("Bob").length === 1 && recu("Bob")[0].t === "Anna t'invite" && recu("Bob")[0].g === "direct" && recu("Bob")[0].id === inv.id, recu("Bob"));
  const ttl = recu("Bob")[0] ? +recu("Bob")[0].entetes.TTL : 0;
  T("l'avis ne vit que le temps de l'invitation (30 minutes)", ttl > 0 && ttl <= 30 * 60, ttl);
  const inv2 = await post("creer", { cad: 0, adv: "Bob" }, "Anna"); await attendre();
  T("une seconde invitation dans les dix minutes : pas de second avis", !!inv2.id && recu("Bob").length === 1);
  vider();
  await post("creer", { cad: 0, adv: "Cleo" }, "Anna"); await attendre();
  T("Cleo, sans les defis sur son appareil, n'est pas prevenue", recu("Cleo").length === 0);
  const invCorr = await post("creer", { cad: 7, adv: "Cleo", coul: "b" }, "Anna"); await attendre();
  T("la correspondance suit toujours son propre interrupteur (corr)", !!invCorr.id && recu("Cleo").length === 1 && recu("Cleo")[0].g === "invite");

  /* --- La nuit --- */
  vider();
  avancer(3 * HEURE + MIN);
  await abonner("Bob", tel.Bob, 2, 1);           /* 2 h du matin chez Bob */
  await mod.default.scheduled({}, env);           /* le passage note son heure */
  const d5 = Number(defi("Cleo", "Bob", "c123456w"));
  await post("notifs", { avis: "defi", id: d5 }, "Cleo"); await attendre();
  T("defi recu pendant la nuit de Bob : rien tout de suite", recu("Bob").length === 0);
  for (let i = 0; i < 5; i++) { avancer(HEURE); await mod.default.scheduled({}, env); }
  T("avant 8 h : toujours rien", recu("Bob").length === 0, recu("Bob").length);
  avancer(HEURE + 15 * MIN); await mod.default.scheduled({}, env);
  T("au passage qui suit 8 h : « Cleo te defie », duel de Coordonnees, une fois", recu("Bob").length === 1 && recu("Bob")[0].t === "Cleo te défie" && /Coordonnées/.test(recu("Bob")[0].c), recu("Bob"));
  avancer(HEURE); await mod.default.scheduled({}, env);
  T("pas une seconde fois", recu("Bob").length === 1);

  /* --- Sans la colonne --- */
  {
    const env2 = Object.assign({ DB: fausseD1(), NOTIFS_ENVOI: service }, VAPID);
    env2.DB.brut.prepare("ALTER TABLE abonnements DROP COLUMN defis").run();
    const faux2 = fauxCloudflare(mod.Partie, env2);
    env2.PARTIES = faux2.espace;
    N._oublier();
    const now = Date.now(), jeton = crypto.randomBytes(32).toString("base64url");
    env2.DB.brut.prepare("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu) VALUES (1, 'dan', 'Dan', 'x', 'x', ?, ?)").run(now, now);
    env2.DB.brut.prepare("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, 1, ?, ?)").run(crypto.createHash("sha256").update(jeton).digest("base64url"), now, now);
    const a = appareil("dan");
    const p = async corps => (await mod.default.fetch(new Request("https://chang64.com/api/partie/notifs", { method: "POST", headers: { Origin: "https://chang64.com", Cookie: "__Secure-c64=" + jeton, "Content-Type": "application/json" }, body: JSON.stringify(corps) }), env2)).status;
    T("sans la colonne : demander les defis est refuse (503), sans rien casser", await p({ abonner: { endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth, langue: "fr", fuseau: 0, defis: 1 } }) === 503);
    T("sans la colonne : un abonnement d'avant marche comme avant", await p({ abonner: { endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth, langue: "fr", fuseau: 0 } }) === 200);
    T("sans la colonne : prevenir d'un defi ne part pas et ne leve rien", await N.prevenir(env2, 1, "defi", { adv: "X", sorte: "e" }, Date.now()) === 0);
    N._oublier();
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("ERREUR", e && e.stack || e); console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL ==="); process.exit(1); });
