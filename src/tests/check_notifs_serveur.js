/* Verification automatique de chang64.
   Lancement : node tests/check_notifs_serveur.js

   Ce que ce test garde (2026-11-28) : les notifications de la correspondance,
   cote serveur (worker-parties/notifs.js et ses branchements dans index.js).
   Decisions d'Alexandre du 28/11 : texte avec le pseudo ; rappel quand il
   reste 24 h (6 h pour un jour par coup), une seule fois par coup ; silence
   de 22 h a 8 h a l'heure de l'appareil ; on previent aussi pour une
   invitation et pour la fin d'une partie.
   - Le chiffrement Web Push (RFC 8291) est relu par un dechiffrement de
     reference ecrit ici avec node:crypto, sans rien partager avec le code.
   - La signature du site (VAPID, RFC 8292) est verifiee avec la cle publique.
   - Les envois partent vers un faux service de notification (env.NOTIFS_ENVOI),
     qui repond 201, 404, 410 ou 500 : un abonnement disparu est retire.
   - Sans les cles ou sans la table abonnements : aucun envoi, aucune erreur,
     et la partie se joue comme avant.
   Les cles d'essai sont tirees au hasard a chaque lancement, jamais ecrites. */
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
const MIN = 60e3, HEURE = 3600e3, JOUR = 24 * HEURE;

/* ---------- Un appareil, et le dechiffrement de reference ---------- */
const appareils = {};
function appareil(nom, hote) {
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const secret = crypto.randomBytes(16);
  const a = { endpoint: "https://" + (hote || "fcm.googleapis.com") + "/fcm/send/" + nom, p256dh: ecdh.getPublicKey().toString("base64url"), auth: secret.toString("base64url"), ecdh, secret, recus: [], statut: 201 };
  appareils[a.endpoint] = a;
  return a;
}
/* RFC 8291, section 3.4, et RFC 8188 pour l'en-tete : ecrit a part du code. */
function dechiffrer(a, corps) {
  const b = Buffer.from(corps);
  const sel = b.subarray(0, 16), rs = b.readUInt32BE(16), n = b[20], serveur = b.subarray(21, 21 + n), chiffre = b.subarray(21 + n);
  const partage = a.ecdh.computeSecret(serveur);
  const ikm = Buffer.from(crypto.hkdfSync("sha256", partage, a.secret, Buffer.concat([Buffer.from("WebPush: info\0"), a.ecdh.getPublicKey(), serveur]), 32));
  const cek = Buffer.from(crypto.hkdfSync("sha256", ikm, sel, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(crypto.hkdfSync("sha256", ikm, sel, Buffer.from("Content-Encoding: nonce\0"), 12));
  const d = crypto.createDecipheriv("aes-128-gcm", cek, nonce);
  d.setAuthTag(chiffre.subarray(chiffre.length - 16));
  const clair = Buffer.concat([d.update(chiffre.subarray(0, chiffre.length - 16)), d.final()]);
  let i = clair.length - 1;
  while (i >= 0 && clair[i] === 0) i--;
  if (clair[i] !== 2) throw new Error("delimiteur du dernier enregistrement absent");
  return { texte: clair.subarray(0, i).toString("utf8"), rs, n, sel: sel.toString("hex"), serveur: serveur.toString("hex"), taille: b.length };
}

(async () => {
  const N = await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "notifs.js")).href);
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "index.js")).href);

  /* Cles VAPID d'essai, en memoire seulement. */
  const paire = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = paire.privateKey.export({ format: "jwk" });
  const VAPID = { VAPID_PUBLIQUE: Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]).toString("base64url"), VAPID_PRIVEE: jwk.d };

  /* ===== 1. Chiffrement ===== */
  {
    const a = appareil("chiffre");
    const message = JSON.stringify({ t: "À toi de jouer", c: "Léa a joué. Tu as 3 jours pour répondre. ♞ ช้าง", id: "abcdefghjkmn" });
    const corps = await N.chiffrer(a.p256dh, a.auth, new TextEncoder().encode(message));
    const d = dechiffrer(a, corps);
    T("le dechiffrement de reference retrouve le message, accents compris", d.texte === message, d.texte);
    T("en-tete aes128gcm : enregistrements de 4096 octets, cle publique de 65 octets", d.rs === 4096 && d.n === 65);
    T("le corps tient dans un seul enregistrement", d.taille - 21 - 65 <= 4096);
    const d2 = dechiffrer(a, await N.chiffrer(a.p256dh, a.auth, new TextEncoder().encode(message)));
    T("un sel neuf et une cle neuve a chaque message", d2.sel !== d.sel && d2.serveur !== d.serveur && d2.texte === message);
    const autre = appareil("autre");
    let lu = false;
    try { dechiffrer(autre, corps); lu = true; } catch (e) {}
    T("un autre appareil ne peut pas lire le message", !lu);
    let refus = 0;
    for (const [p, s] of [["", a.auth], [a.p256dh, ""], [a.p256dh.slice(4), a.auth], [a.p256dh, a.auth + "AAAA"], ["A" + a.p256dh.slice(1), a.auth], [a.p256dh + "!", a.auth]]) {
      try { await N.chiffrer(p, s, new Uint8Array(3)); } catch (e) { refus++; }
    }
    T("des cles d'appareil mal formees sont refusees", refus === 6, refus);
    const vide = dechiffrer(a, await N.chiffrer(a.p256dh, a.auth, new Uint8Array(0)));
    T("un message vide se chiffre et se relit", vide.texte === "");
  }

  /* ===== 2. Signature du site et envoi ===== */
  let appels = [];
  const service = async (url, init) => {
    const a = appareils[url];
    appels.push({ url, init });
    if (!a) return new Response(null, { status: 404 });
    if (a.panne) throw new Error("reseau");
    if (a.statut === 201) a.recus.push(Object.assign(JSON.parse(dechiffrer(a, init.body).texte), { entetes: init.headers }));
    return new Response(null, { status: a.statut });
  };
  {
    const env = Object.assign({ NOTIFS_ENVOI: service }, VAPID);
    T("pret : vrai avec les deux cles, faux sans, faux si elles sont mal formees",
      N.pret(env) && !N.pret({}) && !N.pret({ VAPID_PUBLIQUE: VAPID.VAPID_PUBLIQUE }) && !N.pret({ VAPID_PUBLIQUE: "abc", VAPID_PRIVEE: VAPID.VAPID_PRIVEE }) && !N.pret(null));
    T("des cles collees avec un saut de ligne passent quand meme", N.pret({ VAPID_PUBLIQUE: VAPID.VAPID_PUBLIQUE + "\n", VAPID_PRIVEE: " " + VAPID.VAPID_PRIVEE }));
    const a = appareil("envoi");
    const now = Date.now();
    const r = await N.envoyer(env, a, { t: "x", c: "y" }, { now, sujet: "pabcdefghjkmn", ttl: 7200.4, urgence: "high" });
    const h = appels[0].init.headers;
    T("201 : l'envoi est bon et le message arrive dechiffrable", r === "ok" && a.recus.length === 1 && a.recus[0].t === "x");
    T("requete : POST, aes128gcm, TTL, urgence, sujet", appels[0].init.method === "POST" && h["Content-Encoding"] === "aes128gcm" && h.TTL === "7200" && h.Urgency === "high" && h.Topic === "pabcdefghjkmn", h);
    const m = /^vapid t=([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+), k=([A-Za-z0-9_-]+)$/.exec(h.Authorization || "");
    T("en-tete Authorization au format VAPID, avec la cle publique", !!m && m[4] === VAPID.VAPID_PUBLIQUE, h.Authorization);
    if (m) {
      const entete = JSON.parse(Buffer.from(m[1], "base64url").toString()), corps = JSON.parse(Buffer.from(m[2], "base64url").toString());
      T("jeton : ES256, pour le service de notification, 12 heures, contact du site",
        entete.alg === "ES256" && entete.typ === "JWT" && corps.aud === "https://fcm.googleapis.com" && corps.exp > now / 1000 + 11 * 3600 && corps.exp <= now / 1000 + 24 * 3600 && /^mailto:[^ ]+@chang64\.com$/.test(corps.sub), corps);
      T("la signature du jeton se verifie avec la cle publique",
        crypto.verify("sha256", Buffer.from(m[1] + "." + m[2]), { key: paire.publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(m[3], "base64url")));
      const faux2 = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
      T("et pas avec une autre", !crypto.verify("sha256", Buffer.from(m[1] + "." + m[2]), { key: faux2.publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(m[3], "base64url")));
    }
    await N.envoyer(env, a, { t: "x" }, { now });
    T("le jeton d'un service est reutilise d'un envoi au suivant", appels[1].init.headers.Authorization === h.Authorization);
    await N.envoyer(env, a, { t: "x" }, { now: now + 11.5 * HEURE });
    T("il est refait avant sa fin", appels[2].init.headers.Authorization !== h.Authorization);
    const apple = appareil("apple", "web.push.apple.com");
    await N.envoyer(env, apple, { t: "x" }, { now });
    T("chaque service a son jeton (aud)", JSON.parse(Buffer.from(appels[3].init.headers.Authorization.split(".")[1], "base64url").toString()).aud === "https://web.push.apple.com");
    {
      const pomme = Object.assign({}, a, { endpoint: "https://web.push.apple.com/QIOabc" }), avant = appels.length;
      await N.envoyer(env, pomme, { t: "x", c: "y" }, { now, sujet: "pabcdefghjkmn", ttl: 7200 });
      T("vers Apple : pas d en-tete Topic (Apple le refuse)", appels.length === avant + 1 && !("Topic" in appels[avant].init.headers), appels[avant] && appels[avant].init.headers);
      appels.splice(avant, 1);
    }
    T("sans sujet, pas d'en-tete Topic ; TTL d'un jour par defaut", !("Topic" in appels[3].init.headers) && appels[3].init.headers.TTL === "86400");
    a.statut = 410; T("410 : abonnement a retirer", await N.envoyer(env, a, { t: "x" }, { now }) === "parti");
    a.statut = 404; T("404 : abonnement a retirer", await N.envoyer(env, a, { t: "x" }, { now }) === "parti");
    a.statut = 500; T("500 : echec, l'abonnement reste", await N.envoyer(env, a, { t: "x" }, { now }) === "echec");
    a.statut = 429; T("429 : echec, l'abonnement reste", await N.envoyer(env, a, { t: "x" }, { now }) === "echec");
    a.statut = 201; a.panne = true; T("reseau en panne : echec, sans erreur levee", await N.envoyer(env, a, { t: "x" }, { now }) === "echec");
    a.panne = false;
    appels = [];
    const ailleurs = Object.assign({}, a, { endpoint: "https://exemple.org/hook" });
    T("une adresse hors des services de notification n'est jamais appelee", await N.envoyer(env, ailleurs, { t: "x" }, { now }) === "parti" && appels.length === 0);
    const bons = ["https://fcm.googleapis.com/fcm/send/abc", "https://web.push.apple.com/QGx", "https://updates.push.services.mozilla.com/wpush/v2/gAAA", "https://wns2-par02p.notify.windows.com/w/?token=x"];
    const mauvais = ["http://fcm.googleapis.com/fcm/send/abc", "https://fcm.googleapis.com.exemple.org/x", "https://exemple.org/fcm.googleapis.com", "https://faux-push.apple.com.evil.io/x", "https://user:mdp@fcm.googleapis.com/x", "https://fcm.googleapis.com:8443/x", "https://127.0.0.1/x", "ftp://fcm.googleapis.com/x", "", null, 12, "https://fcm.googleapis.com/" + "a".repeat(1000)];
    T("adresses acceptees : Google, Apple, Mozilla, Microsoft", bons.every(N.adresseAcceptee));
    T("adresses refusees : http, sosies, identifiants, autre port, adresse locale, trop longue", mauvais.every(x => !N.adresseAcceptee(x)), mauvais.filter(N.adresseAcceptee));
  }

  /* ===== 3. Textes ===== */
  {
    let defauts = [];
    for (const l of N.LANGUES) {
      for (const g of ["tour", "debut", "attend", "rappel", "invite", "fin"]) for (const cad of [6, 7, 8]) {
        const x = N.composer(l, g, { adv: "Léa_du_74", cad, h: 23 });
        if (!x.t || !x.c || /[{}]/.test(x.t + x.c) || x.t.length > 40 || x.c.length > 110 || x.t !== x.t.trim() || x.c !== x.c.trim() || /\s[:;!?]/.test(x.t + x.c) || /  /.test(x.t + x.c)) defauts.push(l + "/" + g + "/" + cad + " : " + x.t + " | " + x.c);
        if (g !== "rappel" && !(x.t + x.c).includes("Léa_du_74")) defauts.push(l + "/" + g + " sans le pseudo");
        if (g === "rappel" && (!x.t.includes("23") || !x.c.includes("Léa_du_74"))) defauts.push(l + "/rappel sans l'heure ou le pseudo");
      }
    }
    T("10 langues, 6 avis, 3 cadences : titre et corps complets, courts, avec le pseudo", N.LANGUES.length === 10 && !defauts.length, defauts.slice(0, 5));
    const fr = g => N.composer("fr", g, { adv: "Léa", cad: 7, h: 24 });
    T("francais : le texte choisi par Alexandre", fr("tour").t === "À toi de jouer" && fr("tour").c === "Léa a joué. Tu as 3 jours pour répondre." && fr("rappel").t === "Plus que 24 h" && fr("rappel").c === "Ta partie contre Léa t'attend.", fr("tour"));
    T("francais : invitation, debut et fin", fr("invite").t === "Léa t'invite" && fr("invite").c === "Une partie par correspondance, 3 jours par coup." && fr("debut").c === "Léa a rejoint la partie. Tu as 3 jours pour jouer." && fr("fin").t === "Partie terminée");
    T("les trois delais se disent bien", N.composer("fr", "tour", { adv: "A", cad: 6 }).c.includes("1 jour ") && N.composer("ru", "tour", { adv: "A", cad: 7 }).c.includes("3 дня") && N.composer("ru", "tour", { adv: "A", cad: 8 }).c.includes("7 дней") && N.composer("pl", "tour", { adv: "A", cad: 6 }).c.includes("1 dzień"));
    T("langue inconnue : anglais", N.composer("xx", "tour", { adv: "A", cad: 6 }).t === "Your move");
    T("un pseudo trop long est coupe, un pseudo absent ne casse rien", N.composer("fr", "tour", { adv: "x".repeat(80), cad: 6 }).c.length < 80 && !!N.composer("fr", "tour", { cad: 6 }).c);
  }

  /* ===== 4. La nuit et le moment du rappel ===== */
  {
    const utc = (j, h, m) => Date.UTC(2026, 10, j, h, m || 0);
    T("nuit : de 22 h a 8 h a l'heure de l'appareil", N.nuit(utc(28, 22), 0) && N.nuit(utc(28, 23, 59), 0) && N.nuit(utc(28, 0), 0) && N.nuit(utc(28, 7, 59), 0) && !N.nuit(utc(28, 8), 0) && !N.nuit(utc(28, 21, 59), 0) && !N.nuit(utc(28, 12), 0));
    T("nuit : le decalage de l'appareil compte (Paris +60, New York -300, Inde +330)", N.nuit(utc(28, 21, 30), 60) && !N.nuit(utc(28, 7, 30), 60) && N.nuit(utc(28, 12, 30), -300) && !N.nuit(utc(28, 13), -300) && N.nuit(utc(28, 2, 29), 330) && !N.nuit(utc(28, 2, 30), 330));
    T("reveil : le prochain 8 h de l'appareil", N.reveil(utc(28, 23), 0) === utc(29, 8) && N.reveil(utc(28, 3), 0) === utc(28, 8) && N.reveil(utc(28, 22, 30), 60) === utc(29, 7) && N.reveil(utc(28, 4), -300) === utc(28, 13) && N.reveil(utc(28, 1), 330) === utc(28, 2, 30));
    T("rappel a 3 et 7 jours : quand il reste 24 h", N.momentRappel(utc(30, 15), 7, 0) === utc(29, 15) && N.momentRappel(utc(30, 15), 8, 0) === utc(29, 15));
    T("rappel a 1 jour par coup : quand il reste 6 h", N.momentRappel(utc(30, 20), 6, 0) === utc(30, 14));
    T("rappel qui tomberait la nuit : a 21 h le soir d'avant", N.momentRappel(utc(30, 3), 7, 0) === utc(28, 21) && N.momentRappel(utc(30, 23), 7, 0) === utc(29, 21) && N.momentRappel(utc(30, 9), 6, 0) === utc(29, 21) && N.momentRappel(utc(30, 4), 6, 0) === utc(29, 21));
    T("rappel : a l'heure de l'appareil", N.momentRappel(utc(30, 21, 30), 7, 60) === utc(29, 20) && N.momentRappel(utc(30, 12), 7, -300) === utc(29, 2));
    let tard = 0;
    for (let h = 0; h < 48; h++) for (const cad of [6, 7, 8]) for (const fz of [0, 60, -300, 330, 840, -720]) {
      const ech = utc(20, 0) + h * HEURE / 2 + N._essai.DELAIS[cad], r = N.momentRappel(ech, cad, fz);
      if (N.nuit(r, fz) || r <= ech - N._essai.DELAIS[cad] || r >= ech) tard++;
    }
    T("le rappel tombe toujours de jour, apres le coup de l'adversaire et avant l'echeance", tard === 0, tard);

    /* Ce que le balayage envoie, ligne par ligne. */
    const base = { moi: 2, fuseau: 0, b: 1, n: 2, pour: 0, cad: 7, etat: 1, trait: 2, res: "", vu: 0, cree: 0, pb: "Anna", pn: "Bob" };
    const genres = (x, d, n) => N.aRattraper(Object.assign({}, base, x), d, n).map(e => e.genre + (e.h ? e.h : "")).join(",");
    const coupNuit = utc(20, 23), ech = coupNuit + 3 * JOUR;
    T("coup joue la nuit : « a toi de jouer » part au passage qui suit 8 h", genres({ ech }, utc(21, 7, 17), utc(21, 8, 17)) === "attend");
    T("ni avant, ni une seconde fois", genres({ ech }, utc(21, 6, 17), utc(21, 7, 17)) === "" && genres({ ech }, utc(21, 8, 17), utc(21, 9, 17)) === "");
    T("coup joue de jour : rien a rattraper (il est parti tout de suite)", genres({ ech: utc(20, 15) + 3 * JOUR }, utc(20, 15), utc(20, 16)) === "");
    T("rappel : au passage qui suit le moment, avec les heures qui restent", genres({ ech: utc(25, 15) }, utc(24, 14, 17), utc(24, 15, 17)) === "rappel23");
    T("rappel : une seule fois", genres({ ech: utc(25, 15) }, utc(24, 15, 17), utc(24, 16, 17)) === "" && genres({ ech: utc(25, 15) }, utc(24, 13, 17), utc(24, 14, 17)) === "");
    T("rappel avance au soir : il dit le vrai temps restant", genres({ ech: utc(25, 3) }, utc(23, 20, 17), utc(23, 21, 17)) === "rappel29");
    T("rien pour celui qui n'a pas le trait, ni pour une partie deja tombee", genres({ ech: utc(25, 15), trait: 1 }, utc(24, 14, 17), utc(24, 15, 17)) === "" && genres({ ech: utc(24, 15) }, utc(24, 14, 17), utc(24, 15, 17)) === "");
    T("invitation recue la nuit : annoncee a 8 h", genres({ etat: 0, b: 1, n: 0, pour: 2, pn: null, cree: utc(20, 23, 30), ech: utc(27, 23, 30) }, utc(21, 7, 17), utc(21, 8, 17)) === "invite");
    T("invitation recue de jour, ou envoyee par moi : rien", genres({ etat: 0, b: 1, n: 0, pour: 2, pn: null, cree: utc(20, 12), ech: utc(27, 12) }, utc(20, 12), utc(20, 13)) === "" && genres({ moi: 1, etat: 0, b: 1, n: 0, pour: 2, pn: null, cree: utc(20, 23, 30), ech: utc(27, 23, 30) }, utc(21, 7, 17), utc(21, 8, 17)) === "");
    const fin = utc(20, 2), gardee = fin + 14 * JOUR;
    T("partie finie la nuit, pas encore vue : annoncee a 8 h", genres({ etat: 2, trait: 0, res: "1-0", ech: gardee }, utc(20, 7, 17), utc(20, 8, 17)) === "fin");
    T("deja vue, ou invitation declinee : rien", genres({ etat: 2, trait: 0, res: "1-0", vu: 2, ech: gardee }, utc(20, 7, 17), utc(20, 8, 17)) === "" && genres({ etat: 2, trait: 0, res: "refus", ech: gardee }, utc(20, 7, 17), utc(20, 8, 17)) === "");
    T("adversaire sans pseudo (compte supprime) : rien", genres({ ech, pb: null }, utc(21, 7, 17), utc(21, 8, 17)) === "");
  }

  /* ===== 5. Avec le serveur des parties ===== */
  const env = Object.assign({ DB: fausseD1(), NOTIFS_ENVOI: service }, VAPID);
  const faux = fauxCloudflare(mod.Partie, env);
  env.PARTIES = faux.espace;
  N._oublier();
  const sql = (q, ...a) => env.DB.brut.prepare(q).all(...a);
  const cookies = {}, ids = {}, jetons = {};
  let numero = 0;
  function membre(pseudo) {
    const jeton = crypto.randomBytes(32).toString("base64url"), id = ++numero, now = Date.now();
    env.DB.brut.prepare("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu) VALUES (?, ?, ?, 'x', 'x', ?, ?)").run(id, pseudo.toLowerCase(), pseudo, now, now);
    jetons[pseudo] = crypto.createHash("sha256").update(jeton).digest("base64url");
    env.DB.brut.prepare("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)").run(jetons[pseudo], id, now, now);
    cookies[pseudo] = "__Secure-c64=" + jeton;
    return (ids[pseudo] = id);
  }
  for (const p of ["Anna", "Bob", "Cleo"]) membre(p);
  const appel = (methode, route, corps, qui, origine, e) => mod.default.fetch(new Request("https://chang64.com/api/partie/" + route, {
    method: methode,
    headers: Object.assign({ Origin: origine || "https://chang64.com" }, qui ? { Cookie: cookies[qui] } : {}, corps ? { "Content-Type": "application/json" } : {}),
    body: corps ? (typeof corps === "string" ? corps : JSON.stringify(corps)) : undefined
  }), e || env);
  const post = async (route, corps, qui, origine, e) => { const r = await appel("POST", route, corps, qui, origine, e); return Object.assign({ s: r.status }, await r.json().catch(() => ({}))); };
  const nouvelles = async (qui, e) => (await appel("GET", "invitations", null, qui, null, e)).json();
  async function ouvrir(id, qui) {
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/ws?id=" + id, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: cookies[qui] } }), env);
    return r.webSocket || null;
  }
  const dire = (id, ws, m) => faux.envoyer(id, ws, m);
  const coup = (id, ws, c) => dire(id, ws, { t: "coup", c });
  /* Le decalage qui met l'appareil a cette heure-ci, maintenant. */
  const fuseauPour = heure => { let f = Math.round(heure * 60 - (Date.now() / 60000) % 1440); while (f < -720) f += 1440; while (f > 840) f -= 1440; return f; };
  const abonner = (qui, a, heure, langue) => post("notifs", { abonner: { endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth, langue: langue || "fr", fuseau: fuseauPour(heure) } }, qui);
  const lignes = qui => sql("SELECT * FROM abonnements WHERE compte_id = ? ORDER BY cree", ids[qui]);
  const balayer = () => mod.default.scheduled({}, env);

  const tel = { Anna: appareil("anna"), Bob: appareil("bob") };
  const vider = () => { for (const a of Object.values(appareils)) a.recus = []; appels = []; };
  const recu = qui => tel[qui].recus;

  /* --- La route --- */
  T("la page recoit la cle publique du site avec ses parties", (await nouvelles("Anna")).push === VAPID.VAPID_PUBLIQUE);
  T("abonnement : accepte", (await abonner("Anna", tel.Anna, 12)).ok === true && (await abonner("Bob", tel.Bob, 12)).ok === true);
  {
    const l = lignes("Bob")[0];
    T("la ligne garde l'adresse, les deux cles, la langue, le decalage, la session, corr (2026-12-01), jour (rappel de l'exercice du jour, 2026-12-06) et defis (2026-12-12), rien d'autre",
      l.endpoint === tel.Bob.endpoint && l.p256dh === tel.Bob.p256dh && l.auth === tel.Bob.auth && l.langue === "fr" && l.fuseau === fuseauPour(12) && l.jeton === jetons.Bob && l.corr === 1 && l.jour === 0 && l.defis === 0 && Object.keys(l).sort().join() === "auth,compte_id,corr,cree,defis,endpoint,fuseau,jeton,jour,langue,p256dh", l);
    avancer(1000);
    await abonner("Bob", tel.Bob, 12);
    T("renvoyer le meme abonnement n'ecrit rien", lignes("Bob")[0].cree === l.cree);
    await abonner("Bob", tel.Bob, 12, "de");
    T("changer de langue met la ligne a jour, sans en ajouter", lignes("Bob").length === 1 && lignes("Bob")[0].langue === "de" && lignes("Bob")[0].cree > l.cree);
    await abonner("Bob", tel.Bob, 12);
  }
  T("sans session : 401", (await post("notifs", { abonner: tel.Bob })).s === 401);
  T("depuis un autre site : 403", (await post("notifs", { abonner: tel.Bob }, "Bob", "https://exemple.org")).s === 403);
  T("corps illisible ou vide : 400", (await post("notifs", "{", "Bob")).s === 400 && (await post("notifs", {}, "Bob")).s === 400);
  T("adresse hors des services de notification : 400, rien n'est range",
    (await post("notifs", { abonner: { endpoint: "https://exemple.org/x", p256dh: tel.Bob.p256dh, auth: tel.Bob.auth } }, "Cleo")).s === 400 && lignes("Cleo").length === 0);
  T("cles mal formees : 400", (await post("notifs", { abonner: { endpoint: tel.Bob.endpoint + "2", p256dh: "abc", auth: tel.Bob.auth } }, "Cleo")).s === 400 && (await post("notifs", { abonner: { endpoint: tel.Bob.endpoint + "2", p256dh: tel.Bob.p256dh, auth: "abc" } }, "Cleo")).s === 400);
  {
    const x = appareil("cleo");
    await post("notifs", { abonner: { endpoint: x.endpoint, p256dh: x.p256dh, auth: x.auth, langue: "klingon", fuseau: 99999 } }, "Cleo");
    T("langue inconnue : anglais ; decalage absurde : zero", lignes("Cleo")[0].langue === "en" && lignes("Cleo")[0].fuseau === 0);
    for (let i = 0; i < 6; i++) { avancer(1000); const y = appareil("cleo" + i); await post("notifs", { abonner: { endpoint: y.endpoint, p256dh: y.p256dh, auth: y.auth } }, "Cleo"); }
    const l = lignes("Cleo");
    T("cinq appareils au plus par membre : les plus anciens laissent la place", l.length === 5 && !l.some(z => z.endpoint === x.endpoint) && l.some(z => z.endpoint.endsWith("cleo5")), l.map(z => z.endpoint));
    T("retirer l'abonnement d'un autre membre : sans effet", (await post("notifs", { retirer: tel.Bob.endpoint }, "Cleo")).ok === true && lignes("Bob").length === 1);
    T("retirer le sien", (await post("notifs", { retirer: l[0].endpoint }, "Cleo")).ok === true && lignes("Cleo").length === 4);
    /* Un appareil qui change de compte : la ligne suit le nouveau membre. */
    await post("notifs", { abonner: { endpoint: l[1].endpoint, p256dh: l[1].p256dh, auth: l[1].auth } }, "Anna");
    T("un appareil qui change de compte n'appartient plus qu'au nouveau", lignes("Cleo").length === 3 && lignes("Anna").some(z => z.endpoint === l[1].endpoint));
    await post("notifs", { retirer: l[1].endpoint }, "Anna");
    sql("DELETE FROM abonnements WHERE compte_id = ?", ids.Cleo);
  }

  /* --- Invitation --- */
  vider();
  let inv = await post("creer", { cad: 7, adv: "Bob", coul: "b" }, "Anna");
  T("invitation par correspondance : l'invite est prevenu, avec le pseudo", recu("Bob").length === 1 && recu("Bob")[0].t === "Anna t'invite" && recu("Bob")[0].c === "Une partie par correspondance, 3 jours par coup." && recu("Bob")[0].g === "invite" && recu("Bob")[0].id === inv.id && recu("Bob")[0].l === "fr", recu("Bob"));
  T("celui qui invite ne recoit rien", recu("Anna").length === 0);
  T("sujet de l'envoi : l'invitation", recu("Bob")[0].entetes.Topic === "i" + inv.id);
  await post("retirer", { id: inv.id }, "Anna");
  vider();
  inv = await post("creer", { cad: 7, adv: "Bob", coul: "b" }, "Anna");
  T("retirer puis reinviter le meme membre ne le fait pas sonner de nouveau (3 heures)", !!inv.id && recu("Bob").length === 0);
  vider();
  const direct = await post("creer", { cad: 0, adv: "Bob" }, "Anna");
  T("une invitation en direct ne passe pas par les notifications", !!direct.id && appels.length === 0);

  /* --- Debut, coups, presence --- */
  vider();
  T("l'invite accepte", (await post("accepter", { id: inv.id }, "Bob")).ok === true);
  const id = inv.id;
  T("la partie commence : celui qui a le trait est prevenu que l'autre a rejoint", recu("Anna").length === 1 && recu("Anna")[0].c === "Bob a rejoint la partie. Tu as 3 jours pour jouer." && recu("Anna")[0].t === "À toi de jouer" && recu("Bob").length === 0, recu("Anna"));
  vider();
  let wa = await ouvrir(id, "Anna");
  await coup(id, wa, "e2e4");
  T("un coup : l'adversaire absent recoit « a toi de jouer »", recu("Bob").length === 1 && recu("Bob")[0].t === "À toi de jouer" && recu("Bob")[0].c === "Anna a joué. Tu as 3 jours pour répondre." && recu("Bob")[0].id === id && recu("Bob")[0].g === "tour", recu("Bob"));
  T("celui qui vient de jouer ne recoit rien ; sujet de l'envoi : la partie", recu("Anna").length === 0 && recu("Bob")[0].entetes.Topic === "p" + id && recu("Bob")[0].entetes.Urgency === "high");
  vider();
  let wb = await ouvrir(id, "Bob");
  await coup(id, wb, "e7e5");
  await coup(id, wa, "g1f3");
  T("les deux joueurs ont la partie sous les yeux : aucune notification", appels.length === 0);
  await dire(id, wa, { t: "loin" });
  await coup(id, wb, "b8c6");
  T("page cachee (message « loin ») : le joueur est prevenu", recu("Anna").length === 1 && recu("Anna")[0].g === "tour");
  vider();
  await dire(id, wa, { t: "la" });
  await coup(id, wa, "f1c4");
  avancer(4 * MIN);
  await coup(id, wb, "f8c5");
  T("fil ouvert mais muet depuis 4 minutes (telephone verrouille) : le joueur est prevenu", recu("Anna").length === 1);
  vider();
  await dire(id, wa, { t: "la" });
  await coup(id, wa, "d2d3");
  T("le message « loin » ou « la » ne change rien a la partie", (await nouvelles("Bob")).corr.find(x => x.id === id).atoi === true);
  T("Bob, lui aussi muet depuis 4 minutes, est prevenu", recu("Bob").length === 1);
  await coup(id, wb, "g8f6");
  await faux.quitter(id, wa); await faux.quitter(id, wb);

  /* --- La nuit : rien tout de suite, puis le matin --- */
  vider();
  await abonner("Bob", tel.Bob, 2);        /* il est 2 h du matin chez Bob */
  await abonner("Anna", tel.Anna, 12);
  await balayer();                         /* un premier passage note son heure */
  wa = await ouvrir(id, "Anna");
  await coup(id, wa, "c1g5");
  await faux.quitter(id, wa);
  T("coup joue pendant la nuit de l'adversaire : rien ne part", appels.length === 0);
  const echNuit = sql("SELECT echeance FROM correspondances WHERE partie = ?", id)[0].echeance;
  await balayer();
  avancer(3 * HEURE); await balayer();
  avancer(2 * HEURE + 50 * MIN); await balayer();
  T("avant 8 h : toujours rien", appels.length === 0, appels.length);
  avancer(20 * MIN); await balayer();      /* 8 h 10 chez Bob */
  T("au passage qui suit 8 h : « a toi de jouer », une fois", recu("Bob").length === 1 && recu("Bob")[0].t === "À toi de jouer" && recu("Bob")[0].c === "Ta partie contre Anna t'attend." && recu("Bob")[0].g === "attend" && recu("Bob")[0].id === id, recu("Bob"));
  avancer(HEURE); await balayer();
  T("pas une seconde fois au passage suivant", recu("Bob").length === 1);

  /* --- Le rappel --- */
  vider();
  /* Le coup a ete joue a 2 h : l'echeance tombe a 2 h dans 3 jours, le rappel
     des 24 h tomberait a 2 h du matin, il part donc a 21 h le soir d'avant. */
  const attendu = N.momentRappel(echNuit, 7, fuseauPour(2) - 0) ;
  const rappelA = N.momentRappel(echNuit, 7, sql("SELECT fuseau FROM abonnements WHERE endpoint = ?", tel.Bob.endpoint)[0].fuseau);
  while (Date.now() + HEURE < rappelA) { avancer(HEURE); await balayer(); }
  T("jusqu'au moment du rappel : rien", appels.length === 0, appels.length);
  avancer(HEURE); await balayer();
  const hReste = Math.floor((echNuit - Date.now()) / HEURE);
  T("le rappel part une fois, a 21 h le soir d'avant, avec les heures qui restent", recu("Bob").length === 1 && recu("Bob")[0].g === "rappel" && recu("Bob")[0].t === "Plus que " + hReste + " h" && hReste >= 28 && hReste <= 29 && recu("Bob")[0].c === "Ta partie contre Anna t'attend." && recu("Bob")[0].entetes.Urgency === "high", [recu("Bob"), hReste, attendu === rappelA]);
  avancer(HEURE); await balayer(); avancer(HEURE); await balayer();
  T("une seule fois par coup", recu("Bob").length === 1);
  T("Anna, qui n'a pas le trait, n'a rien recu", recu("Anna").length === 0);

  /* --- La fin --- */
  vider();
  await abonner("Bob", tel.Bob, 15); await abonner("Anna", tel.Anna, 15);
  wa = await ouvrir(id, "Anna");
  await dire(id, wa, { t: "abandon" });
  T("abandon : l'adversaire absent apprend que la partie est finie", recu("Bob").length === 1 && recu("Bob")[0].t === "Partie terminée" && recu("Bob")[0].c === "Ta partie contre Anna est finie. Viens voir le résultat." && recu("Bob")[0].g === "fin" && recu("Bob")[0].entetes.Urgency === "normal" && recu("Anna").length === 0, recu("Bob"));
  await faux.quitter(id, wa);
  vider();
  await balayer(); avancer(HEURE); await balayer();
  T("une partie finie de jour n'est pas annoncee une seconde fois", appels.length === 0);

  /* --- Abonnement disparu --- */
  avancer(3 * HEURE);
  vider();
  tel.Bob.statut = 410;
  inv = await post("creer", { cad: 6, adv: "Bob", coul: "n" }, "Anna");
  T("le service repond 410 : l'abonnement est retire de la base", appels.length === 1 && lignes("Bob").length === 0, [appels.length, lignes("Bob").length]);
  tel.Bob.statut = 201;
  await abonner("Bob", tel.Bob, 15);
  tel.Bob.statut = 500;
  avancer(3 * HEURE + MIN); await abonner("Bob", tel.Bob, 15); await abonner("Anna", tel.Anna, 15);
  await post("retirer", { id: inv.id }, "Anna");
  inv = await post("creer", { cad: 6, adv: "Bob", coul: "n" }, "Anna");
  T("le service repond 500 : l'abonnement reste, l'invitation est quand meme creee", !!inv.id && lignes("Bob").length === 1);
  tel.Bob.statut = 201;

  /* --- Temps ecoule : les deux absents sont prevenus --- */
  await post("accepter", { id: inv.id }, "Bob");
  const id2 = inv.id;
  wb = await ouvrir(id2, "Bob"); await coup(id2, wb, "e2e4"); await faux.quitter(id2, wb);
  wa = await ouvrir(id2, "Anna"); await coup(id2, wa, "e7e5"); await faux.quitter(id2, wa);
  vider();
  avancer(JOUR + MIN);
  await abonner("Bob", tel.Bob, 15); await abonner("Anna", tel.Anna, 15);
  await faux.sonner(Date.now());
  T("delai depasse sans personne : les deux joueurs apprennent la fin", recu("Bob").length === 1 && recu("Bob")[0].g === "fin" && recu("Anna").length === 1 && recu("Anna")[0].g === "fin" && recu("Anna")[0].c.includes("Bob"), [recu("Bob"), recu("Anna")]);

  /* --- Rappel d'une partie a un jour par coup, de jour --- */
  avancer(3 * HEURE + MIN);
  inv = await post("creer", { cad: 6, adv: "Bob", coul: "b" }, "Anna");
  await post("accepter", { id: inv.id }, "Bob");
  const id3 = inv.id;
  await abonner("Bob", tel.Bob, 10); await abonner("Anna", tel.Anna, 10);
  await balayer();
  wa = await ouvrir(id3, "Anna"); await coup(id3, wa, "d2d4"); await faux.quitter(id3, wa);   /* 10 h chez Bob : echeance demain 10 h, rappel a 4 h -> 21 h ce soir */
  vider();
  for (let i = 0; i < 10; i++) { avancer(HEURE); await balayer(); }
  T("un jour par coup, rappel qui tomberait a 4 h du matin : rien avant 21 h", appels.length === 0, appels.length);
  avancer(HEURE + 5 * MIN); await balayer();
  T("il part a 21 h, et dit qu'il reste 12 h", recu("Bob").length === 1 && recu("Bob")[0].t === "Plus que 12 h", recu("Bob"));
  for (let i = 0; i < 12; i++) { avancer(HEURE); await balayer(); }
  T("rien d'autre jusqu'a l'echeance", recu("Bob").length === 1);

  /* --- Session terminee : l'appareil ne recoit plus rien --- */
  vider();
  await abonner("Bob", tel.Bob, 15); await abonner("Anna", tel.Anna, 15);
  wb = await ouvrir(id3, "Bob");
  sql("DELETE FROM jetons WHERE hash = ?", jetons.Anna);
  await coup(id3, wb, "d7d5");
  T("deconnecte de son appareil, le membre n'y recoit plus les avis du compte", appels.length === 0 && lignes("Anna").length === 1);
  await faux.quitter(id3, wb);
  /* Le menage du compte retire ces lignes orphelines. */
  {
    const compte = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "compte", "[[route]].js")).href);
    sql("INSERT INTO abonnements (endpoint, compte_id, jeton, p256dh, auth, cree) VALUES ('https://fcm.googleapis.com/fcm/send/fantome', 9999, 'x', 'x', 'x', 1)");
    await compte._essai.nettoyer(env, Date.now());
    const reste = sql("SELECT endpoint FROM abonnements").map(x => x.endpoint);
    T("le menage du compte retire les abonnements d'un compte disparu ou d'une session finie", reste.length === 1 && reste[0] === tel.Bob.endpoint, reste);
    const source = require("fs").readFileSync(path.join(__dirname, "..", "functions", "api", "compte", "[[route]].js"), "utf8");
    T("supprimer son compte retire ses abonnements, et l'export les montre", /DELETE FROM abonnements WHERE compte_id = \?1/.test(source) && /notifications: notifs\.map/.test(source));
  }

  /* ===== 6. Sans les cles, ou sans la table ===== */
  {
    N._oublier();
    const env2 = { DB: fausseD1(), NOTIFS_ENVOI: service };
    const faux2 = fauxCloudflare(mod.Partie, env2);
    env2.PARTIES = faux2.espace;
    const pose = (e, pseudo, id) => {
      const now = Date.now();
      e.DB.brut.prepare("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu) VALUES (?, ?, ?, 'x', 'x', ?, ?)").run(id, pseudo.toLowerCase(), pseudo, now, now);
      e.DB.brut.prepare("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)").run(jetons[pseudo], id, now, now);
    };
    /* Les memes cookies : on remet la session d'Anna, effacee plus haut. */
    pose(env2, "Anna", 1); pose(env2, "Bob", 2);
    vider();
    const jouer = async e => {
      const f = e === env2 ? faux2 : faux3;
      const i = await post("creer", { cad: 7, adv: "Bob", coul: "b" }, "Anna", null, e);
      const acc = await post("accepter", { id: i.id }, "Bob", null, e);
      const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/ws?id=" + i.id, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: cookies.Anna } }), e);
      await f.envoyer(i.id, r.webSocket, { t: "coup", c: "e2e4" });
      await f.envoyer(i.id, r.webSocket, { t: "loin" });
      await f.quitter(i.id, r.webSocket);
      let erreurBalayage = "";
      try { await mod.default.scheduled({}, e); } catch (x) { erreurBalayage = x.message; }
      const n = await (await appel("GET", "invitations", null, "Bob", null, e)).json();
      return { cree: !!i.id, accepte: acc.ok === true, atoi: n.corr.some(x => x.id === i.id && x.atoi), push: n.push, erreurBalayage };
    };
    let r = await jouer(env2);
    T("sans les cles : la partie se joue comme avant", r.cree && r.accepte && r.atoi && !r.erreurBalayage, r);
    T("sans les cles : aucun envoi, et la page ne recoit pas de cle (pas d'interrupteur)", appels.length === 0 && r.push === undefined);
    T("sans les cles : s'abonner repond « indisponible », rien n'est range", (await post("notifs", { abonner: { endpoint: tel.Bob.endpoint, p256dh: tel.Bob.p256dh, auth: tel.Bob.auth } }, "Bob", null, env2)).s === 503 && env2.DB.brut.prepare("SELECT COUNT(*) AS n FROM abonnements").get().n === 0);

    N._oublier();
    var faux3;
    const env3 = Object.assign({ DB: fausseD1(), NOTIFS_ENVOI: service }, VAPID);
    faux3 = fauxCloudflare(mod.Partie, env3);
    env3.PARTIES = faux3.espace;
    env3.DB.brut.exec("DROP TABLE abonnements");
    pose(env3, "Anna", 1); pose(env3, "Bob", 2);
    vider();
    r = await jouer(env3);
    T("avec les cles mais sans la table : la partie se joue comme avant", r.cree && r.accepte && r.atoi && !r.erreurBalayage, r);
    T("sans la table : aucun envoi, pas de cle donnee a la page", appels.length === 0 && r.push === undefined);
    T("sans la table : s'abonner repond « indisponible »", (await post("notifs", { abonner: { endpoint: tel.Bob.endpoint, p256dh: tel.Bob.p256dh, auth: tel.Bob.auth } }, "Bob", null, env3)).s === 503);
    T("prevenir et rattraper ne levent jamais d'erreur", await N.prevenir(env3, 2, "tour", { adv: "Anna", cad: 7, partie: "x" }, Date.now()) === 0 && await N.rattraper(env3, 0, Date.now()) === 0 && await N.prevenir(null, 2, "tour", {}, 1) === 0 && await N.rattraper({}, 0, 1) === 0);
    /* La table arrive apres coup : dix minutes plus tard au plus, la page recoit la cle. */
    env3.DB.brut.exec(require("fs").readFileSync(path.join(__dirname, "..", "compte-schema.sql"), "utf8").match(/CREATE TABLE IF NOT EXISTS abonnements[\s\S]*?\);/)[0]);
    avancer(11 * MIN);
    T("la table creee apres coup est vue sans redemarrer", (await (await appel("GET", "invitations", null, "Bob", null, env3)).json()).push === VAPID.VAPID_PUBLIQUE);
    /* Sans la table balayages, le balayage prend la derniere heure. */
    env3.DB.brut.exec("DROP TABLE balayages");
    let leve = "";
    try { await mod.default.scheduled({}, env3); } catch (x) { leve = x.message; }
    T("sans la table temoin du balayage : aucun plantage", !leve, leve);
  }

  /* ===== 7. Le schema ===== */
  {
    const schema = require("fs").readFileSync(path.join(__dirname, "..", "compte-schema.sql"), "utf8");
    T("schema : table et index crees « IF NOT EXISTS »", /CREATE TABLE IF NOT EXISTS abonnements \(/.test(schema) && /CREATE INDEX IF NOT EXISTS abonnements_compte ON abonnements \(compte_id\);/.test(schema));
    const wrangler = require("fs").readFileSync(path.join(__dirname, "..", "worker-parties", "wrangler.toml"), "utf8");
    T("aucune cle dans wrangler.toml ni dans le code : elles sont des secrets du Worker", !/VAPID_PRIVEE\s*=/.test(wrangler) && !/VAPID_PUBLIQUE\s*=\s*"/.test(wrangler));
  }

  Date.now = VRAI_NOW;
  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL erreur inattendue  -> " + (e && e.stack || e)); console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL ==="); process.exit(1); });
