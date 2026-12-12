/* chang64 - notifications de la correspondance, cote serveur (2026-11-28)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Previent un membre quand c'est a lui de jouer dans une partie par
 * correspondance, lui rappelle un delai qui va tomber, lui annonce une
 * invitation et la fin d'une partie. Web Push standard : le navigateur du
 * membre donne une adresse chez son service de notification (Google, Apple,
 * Mozilla, Microsoft) et deux cles ; le message part chiffre pour ces cles
 * (RFC 8291, aes128gcm), signe par les cles VAPID du site (RFC 8292). Le
 * service de notification ne peut pas le lire. Tout se fait avec Web Crypto,
 * sans dependance.
 *
 * Decisions d'Alexandre (QCM du 28/11) :
 * - texte avec le pseudo de l'adversaire ;
 * - rappel quand il reste 24 h (parties a 3 et 7 jours par coup) ou 6 h
 *   (1 jour par coup), une seule fois par coup ;
 * - silence de 22 h a 8 h, a l'heure de l'appareil : ce qui arrive la nuit
 *   attend 8 h, et un rappel qui tomberait la nuit part la veille a 21 h ;
 * - on previent aussi pour une invitation recue et pour la fin d'une partie.
 *
 * Rien n'est note pour savoir ce qui a deja ete envoye. Ce qui arrive le jour
 * part tout de suite (prevenir). Ce qui doit attendre se deduit de l'annuaire
 * des parties : l'heure du coup, de l'invitation ou de la fin s'y lit, et le
 * balayage de chaque heure envoie ce dont le moment tombe entre son passage
 * precedent et celui-ci (rattraper). Aucune ecriture, et pas de doublon tant
 * que le balayage note l'heure de son passage (table balayages).
 *
 * Sans les cles VAPID (secrets VAPID_PUBLIQUE et VAPID_PRIVEE) ou sans la
 * table abonnements, rien ne part et rien n'echoue : la page ne propose
 * meme pas l'interrupteur (voir pret et cleSiPret).
 */
const enc = new TextEncoder();
const H = 3600e3, JOUR = 864e5;
const NUIT_DEBUT = 22 * 60, NUIT_FIN = 8 * 60;   /* minutes, heure de l'appareil */
const SOIR = 21 * 60;                            /* le rappel d'avant la nuit */
const CORR_GARDE = 14 * JOUR;                    /* comme index.js */
const DELAIS = { 6: JOUR, 7: 3 * JOUR, 8: 7 * JOUR };
const APPAREILS_MAX = 5;                         /* par membre */
const ENVOIS_PAR_BALAYAGE = 30;                  /* requetes sortantes permises par passage */
export const LANGUES = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"];

/* ---------- Outils ---------- */
export function b64u(octets) {
  let s = "";
  for (const o of new Uint8Array(octets)) s += String.fromCharCode(o);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function b64uLire(s) {
  if (typeof s !== "string" || !/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return null;
  try {
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    const o = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
    return o;
  } catch (e) { return null; }
}
function coller(...morceaux) {
  const o = new Uint8Array(morceaux.reduce((n, m) => n + m.length, 0));
  let i = 0;
  for (const m of morceaux) { o.set(m, i); i += m.length; }
  return o;
}
const propre = v => (typeof v === "string" ? v.trim() : "");

/* ---------- Chiffrement (RFC 8291, aes128gcm) ---------- */
async function hkdf(sel, cle, info, octets) {
  const k = await crypto.subtle.importKey("raw", cle, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sel, info }, k, octets * 8));
}
function clesValides(p256dh, auth) {
  const pub = b64uLire(p256dh), secret = b64uLire(auth);
  return pub && pub.length === 65 && pub[0] === 4 && secret && secret.length === 16 ? { pub, secret } : null;
}
/* Rend le corps de la requete : sel (16), taille d'enregistrement (4),
   longueur de la cle (1), cle publique d'un jour (65), puis le message
   chiffre. Une cle neuve et un sel neuf a chaque message. */
export async function chiffrer(p256dh, auth, clair) {
  const k = clesValides(p256dh, auth);
  if (!k) throw new Error("abonnement");
  const appareil = await crypto.subtle.importKey("raw", k.pub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const paire = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const publique = new Uint8Array(await crypto.subtle.exportKey("raw", paire.publicKey));
  const partage = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: appareil }, paire.privateKey, 256));
  const ikm = await hkdf(k.secret, partage, coller(enc.encode("WebPush: info\0"), k.pub, publique), 32);
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sel, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(sel, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const cle = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  /* 2 = dernier enregistrement (il n'y en a qu'un). */
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, cle, coller(clair, new Uint8Array([2]))));
  const entete = new Uint8Array(21);
  entete.set(sel);
  new DataView(entete.buffer).setUint32(16, 4096);
  entete[20] = publique.length;
  return coller(entete, publique, chiffre);
}

/* ---------- Signature du site (VAPID, RFC 8292) ---------- */
/* Vrai si les deux cles sont posees et ont la bonne forme. */
export function pret(env) {
  if (!env) return false;
  const pub = b64uLire(propre(env.VAPID_PUBLIQUE)), d = b64uLire(propre(env.VAPID_PRIVEE));
  return !!(pub && pub.length === 65 && pub[0] === 4 && d && d.length === 32);
}
/* Un jeton par service de notification, valable 12 heures, refait une heure
   avant sa fin : une signature par service et par demi-journee, pas par envoi. */
const jetons = new Map();
async function vapid(env, audience, now) {
  const pub = propre(env.VAPID_PUBLIQUE), memo = jetons.get(audience);
  if (memo && memo.pour === pub && memo.exp > now + H) return memo.t;
  const p = b64uLire(pub);
  const cle = await crypto.subtle.importKey("jwk",
    { kty: "EC", crv: "P-256", d: propre(env.VAPID_PRIVEE), x: b64u(p.subarray(1, 33)), y: b64u(p.subarray(33)), ext: true },
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const exp = now + 12 * H;
  const corps = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." +
    b64u(enc.encode(JSON.stringify({ aud: audience, exp: Math.floor(exp / 1000), sub: propre(env.VAPID_CONTACT) || "mailto:contact@chang64.com" })));
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cle, enc.encode(corps));
  const t = "vapid t=" + corps + "." + b64u(signature) + ", k=" + pub;
  if (jetons.size > 20) jetons.clear();
  jetons.set(audience, { t, exp, pour: pub });
  return t;
}

/* ---------- Envoi ---------- */
/* Le serveur n'ecrit qu'aux services de notification des navigateurs : une
   adresse donnee par une page ne peut pas le faire appeler n'importe ou. */
const HOTES = [/^fcm\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
export function adresseAcceptee(adresse) {
  if (typeof adresse !== "string" || adresse.length > 1000) return false;
  let u;
  try { u = new URL(adresse); } catch (e) { return false; }
  return u.protocol === "https:" && !u.username && !u.password && (u.port === "" || u.port === "443") && HOTES.some(h => h.test(u.hostname));
}
/* Rend "ok", "parti" (l'abonnement n'existe plus : a retirer) ou "echec". */
export async function envoyer(env, a, message, o) {
  o = o || {};
  if (!adresseAcceptee(a.endpoint) || !clesValides(a.p256dh, a.auth)) return "parti";
  try {
    const now = o.now || Date.now();
    const corps = await chiffrer(a.p256dh, a.auth, enc.encode(JSON.stringify(message)));
    const entetes = {
      Authorization: await vapid(env, new URL(a.endpoint).origin, now),
      "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream",
      TTL: String(Math.max(60, Math.round(o.ttl || 86400))), Urgency: o.urgence || "normal"
    };
    /* Apple refuse nos sujets (400 BadWebPushTopic, essai reel du 29/11) : pas
       de Topic vers Apple. Le remplacement d une notification par la suivante
       reste assure par le tag du service worker. */
    if (o.sujet && /^[A-Za-z0-9_-]{1,32}$/.test(o.sujet) && !/(^|.)push.apple.com$/.test(new URL(a.endpoint).hostname)) entetes.Topic = o.sujet;
    const init = { method: "POST", headers: entetes, body: corps };
    try { init.signal = AbortSignal.timeout(8000); } catch (e) {}
    const r = await (env.NOTIFS_ENVOI || fetch)(a.endpoint, init);
    /* Trace sans adresse ni contenu, visible seulement dans le flux en direct
       des journaux du Worker (rien n est garde) : le service et sa reponse. */
    try { console.log("notif", new URL(a.endpoint).host, r.status, r.status >= 300 ? (await r.clone().text()).slice(0, 120) : ""); } catch (x) {}
    if (r.status === 404 || r.status === 410) return "parti";
    return r.status >= 200 && r.status < 300 ? "ok" : "echec";
  } catch (e) { try { console.log("notif erreur", String(e && e.message || e).slice(0, 120)); } catch (x) {} return "echec"; }
}

/* ---------- Textes ---------- */
/* Sept avis : tournoi (le rappel des tournois du week-end, 2026-12-01 :
   titre du samedi ou du dimanche, puis le corps) ; tour (l'adversaire a joue), debut (il a rejoint la partie),
   attend (le meme, dit le matin apres une nuit), rappel, invite, fin.
   j : le delai de la partie, 1, 3 ou 7 jours. {adv} : le pseudo de l'autre. */
const TEXTES = {
  en: { j: ["1 day", "3 days", "7 days"], atoi: "Your move",
    tour: "{adv} has moved. You have {j} to reply.", debut: "{adv} has joined the game. You have {j} to move.",
    attend: "Your game against {adv} is waiting for you.", rappel: "{h} h left",
    invite: ["{adv} invites you", "A correspondence game, {j} per move."],
    fin: ["Game over", "Your game against {adv} has ended. Come and see the result."],
    tournoi: [["Saturday tournament", "Sunday tournament"], "The tournament starts in 10 minutes. You can join now."] },
  fr: { j: ["1 jour", "3 jours", "7 jours"], atoi: "À toi de jouer",
    tour: "{adv} a joué. Tu as {j} pour répondre.", debut: "{adv} a rejoint la partie. Tu as {j} pour jouer.",
    attend: "Ta partie contre {adv} t'attend.", rappel: "Plus que {h} h",
    invite: ["{adv} t'invite", "Une partie par correspondance, {j} par coup."],
    fin: ["Partie terminée", "Ta partie contre {adv} est finie. Viens voir le résultat."],
    tournoi: [["Tournoi du samedi", "Tournoi du dimanche"], "Le tournoi commence dans 10 minutes, tu peux entrer."] },
  es: { j: ["1 día", "3 días", "7 días"], atoi: "Te toca",
    tour: "{adv} ha jugado. Tienes {j} para responder.", debut: "{adv} se ha unido a la partida. Tienes {j} para jugar.",
    attend: "Tu partida contra {adv} te espera.", rappel: "Te quedan {h} h",
    invite: ["{adv} te invita", "Una partida por correspondencia, {j} por jugada."],
    fin: ["Partida terminada", "Tu partida contra {adv} ha terminado. Ven a ver el resultado."],
    tournoi: [["Torneo del sábado", "Torneo del domingo"], "El torneo empieza en 10 minutos. Ya puedes entrar."] },
  pt: { j: ["1 dia", "3 dias", "7 dias"], atoi: "Sua vez",
    tour: "{adv} jogou. Você tem {j} para responder.", debut: "{adv} entrou na partida. Você tem {j} para jogar.",
    attend: "Sua partida contra {adv} está esperando por você.", rappel: "Faltam {h} h",
    invite: ["{adv} convida você", "Uma partida por correspondência, {j} por lance."],
    fin: ["Partida encerrada", "Sua partida contra {adv} terminou. Venha ver o resultado."],
    tournoi: [["Torneio de sábado", "Torneio de domingo"], "O torneio começa em 10 minutos. Você já pode entrar."] },
  de: { j: ["1 Tag", "3 Tage", "7 Tage"], atoi: "Du bist am Zug",
    tour: "{adv} hat gezogen. Du hast {j} Zeit für deine Antwort.", debut: "{adv} ist der Partie beigetreten. Du hast {j} Zeit für deinen Zug.",
    attend: "Deine Partie gegen {adv} wartet auf dich.", rappel: "Noch {h} Std.",
    invite: ["{adv} lädt dich ein", "Eine Fernpartie, {j} pro Zug."],
    fin: ["Partie beendet", "Deine Partie gegen {adv} ist zu Ende. Sieh dir das Ergebnis an."],
    tournoi: [["Samstagsturnier", "Sonntagsturnier"], "Das Turnier beginnt in 10 Minuten. Du kannst jetzt teilnehmen."] },
  ru: { j: ["1 день", "3 дня", "7 дней"], atoi: "Твой ход",
    tour: "{adv} сделал ход. У тебя {j} на ответ.", debut: "{adv} в игре. У тебя {j} на ход.",
    attend: "Партия против {adv} ждёт тебя.", rappel: "Осталось {h} ч",
    invite: ["{adv} приглашает тебя", "Партия по переписке, {j} на ход."],
    fin: ["Партия окончена", "Партия против {adv} закончилась. Посмотри результат."],
    tournoi: [["Турнир субботы", "Турнир воскресенья"], "Турнир начнётся через 10 минут. Уже можно войти."] },
  it: { j: ["1 giorno", "3 giorni", "7 giorni"], atoi: "Tocca a te",
    tour: "{adv} ha mosso. Hai {j} per rispondere.", debut: "{adv} è entrato nella partita. Hai {j} per muovere.",
    attend: "La tua partita contro {adv} ti aspetta.", rappel: "Mancano {h} h",
    invite: ["{adv} ti invita", "Una partita per corrispondenza, {j} per mossa."],
    fin: ["Partita finita", "La tua partita contro {adv} è finita. Vieni a vedere il risultato."],
    tournoi: [["Torneo del sabato", "Torneo della domenica"], "Il torneo inizia tra 10 minuti. Puoi già entrare."] },
  tr: { j: ["1 gün", "3 gün", "7 gün"], atoi: "Sıra sende",
    tour: "{adv} hamlesini yaptı. Cevap vermek için {j} süren var.", debut: "{adv} oyuna katıldı. Hamle yapmak için {j} süren var.",
    attend: "{adv} ile oyunun seni bekliyor.", rappel: "{h} saat kaldı",
    invite: ["{adv} seni davet ediyor", "Yazışmalı bir oyun, hamle başına {j}."],
    fin: ["Oyun bitti", "{adv} ile oyunun sona erdi. Gel, sonuca bak."],
    tournoi: [["Cumartesi turnuvası", "Pazar turnuvası"], "Turnuva 10 dakika sonra başlıyor. Artık katılabilirsin."] },
  pl: { j: ["1 dzień", "3 dni", "7 dni"], atoi: "Twój ruch",
    tour: "{adv} wykonał ruch. Masz {j} na odpowiedź.", debut: "{adv} dołączył do partii. Masz {j} na ruch.",
    attend: "Twoja partia przeciwko {adv} czeka na ciebie.", rappel: "Zostało {h} godz.",
    invite: ["{adv} cię zaprasza", "Partia korespondencyjna, {j} na ruch."],
    fin: ["Partia zakończona", "Twoja partia przeciwko {adv} dobiegła końca. Zobacz wynik."],
    tournoi: [["Turniej sobotni", "Turniej niedzielny"], "Turniej zaczyna się za 10 minut. Możesz już wejść."] },
  id: { j: ["1 hari", "3 hari", "7 hari"], atoi: "Giliranmu",
    tour: "{adv} sudah melangkah. Kamu punya {j} untuk membalas.", debut: "{adv} sudah bergabung. Kamu punya {j} untuk melangkah.",
    attend: "Permainanmu melawan {adv} menunggumu.", rappel: "Tinggal {h} jam",
    invite: ["{adv} mengundangmu", "Permainan korespondensi, {j} per langkah."],
    fin: ["Permainan selesai", "Permainanmu melawan {adv} sudah selesai. Yuk, lihat hasilnya."],
    tournoi: [["Turnamen Sabtu", "Turnamen Minggu"], "Turnamen dimulai 10 menit lagi. Kamu sudah bisa masuk."] }
};
/* Avis entre membres (2026-12-12, choix A d'Alexandre) : defi (un membre te
   lance un duel : d'exercices e, de Chang Sprint s, de Coordonnees c),
   defiFini (le membre que tu as defie a joue), direct (une invitation a une
   partie en direct). Noms des modes : ceux de l'application (langues/<l>/app.js). */
const TEXTES_MEMBRES = {
  en: { defi: ["{adv} challenges you", { e: "A puzzle duel: play the same puzzles and beat the score.", s: "A Chang Sprint duel: play the same run and beat the score.", c: "A Coordinates duel: play the same run and beat the score." }],
    defiFini: ["{adv} took up your challenge", "Come and see who won."], direct: ["{adv} invites you", "A live game, right now."] },
  fr: { defi: ["{adv} te défie", { e: "Un duel d'exercices : joue les mêmes et bats son score.", s: "Un duel de Chang Sprint : joue la même série et bats son score.", c: "Un duel de Coordonnées : joue la même série et bats son score." }],
    defiFini: ["{adv} a relevé ton défi", "Viens voir qui a gagné."], direct: ["{adv} t'invite", "Une partie en direct, tout de suite."] },
  es: { defi: ["{adv} te reta", { e: "Un duelo de ejercicios: juega los mismos y supera su puntuación.", s: "Un duelo de Chang Sprint: juega la misma serie y supera su puntuación.", c: "Un duelo de Coordenadas: juega la misma serie y supera su puntuación." }],
    defiFini: ["{adv} aceptó tu reto", "Ven a ver quién ganó."], direct: ["{adv} te invita", "Una partida en vivo, ahora mismo."] },
  pt: { defi: ["{adv} desafia você", { e: "Um duelo de exercícios: jogue os mesmos e supere a pontuação.", s: "Um duelo de Chang Sprint: jogue a mesma série e supere a pontuação.", c: "Um duelo de Coordenadas: jogue a mesma série e supere a pontuação." }],
    defiFini: ["{adv} aceitou seu desafio", "Venha ver quem ganhou."], direct: ["{adv} convida você", "Uma partida ao vivo, agora mesmo."] },
  de: { defi: ["{adv} fordert dich heraus", { e: "Ein Aufgaben-Duell: Löse dieselben Aufgaben und übertriff das Ergebnis.", s: "Ein Chang-Sprint-Duell: Spiel dieselbe Serie und übertriff das Ergebnis.", c: "Ein Koordinaten-Duell: Spiel dieselbe Serie und übertriff das Ergebnis." }],
    defiFini: ["{adv} hat deine Herausforderung angenommen", "Sieh nach, wer gewonnen hat."], direct: ["{adv} lädt dich ein", "Eine Live-Partie, jetzt sofort."] },
  ru: { defi: ["{adv} вызывает тебя", { e: "Дуэль задач: реши те же задачи и превзойди результат.", s: "Дуэль Chang Sprint: пройди ту же серию и превзойди результат.", c: "Дуэль «Координаты»: пройди ту же серию и превзойди результат." }],
    defiFini: ["{adv} принял твой вызов", "Посмотри, кто победил."], direct: ["{adv} приглашает тебя", "Партия вживую, прямо сейчас."] },
  it: { defi: ["{adv} ti sfida", { e: "Un duello di esercizi: gioca gli stessi e batti il punteggio.", s: "Un duello di Chang Sprint: gioca la stessa serie e batti il punteggio.", c: "Un duello di Coordinate: gioca la stessa serie e batti il punteggio." }],
    defiFini: ["{adv} ha accettato la tua sfida", "Vieni a vedere chi ha vinto."], direct: ["{adv} ti invita", "Una partita dal vivo, subito."] },
  tr: { defi: ["{adv} sana meydan okuyor", { e: "Bir bulmaca düellosu: aynı bulmacaları çöz ve skoru geç.", s: "Bir Chang Sprint düellosu: aynı seriyi oyna ve skoru geç.", c: "Bir Koordinatlar düellosu: aynı seriyi oyna ve skoru geç." }],
    defiFini: ["{adv} meydan okumanı kabul etti", "Gel, kimin kazandığına bak."], direct: ["{adv} seni davet ediyor", "Canlı bir oyun, hemen şimdi."] },
  pl: { defi: ["{adv} rzuca ci wyzwanie", { e: "Pojedynek na zadania: rozwiąż te same i pobij wynik.", s: "Pojedynek w Chang Sprint: zagraj tę samą serię i pobij wynik.", c: "Pojedynek we Współrzędnych: zagraj tę samą serię i pobij wynik." }],
    defiFini: ["{adv} przyjął twoje wyzwanie", "Zobacz, kto wygrał."], direct: ["{adv} cię zaprasza", "Partia na żywo, od razu."] },
  id: { defi: ["{adv} menantangmu", { e: "Duel teka-teki: mainkan yang sama dan kalahkan skornya.", s: "Duel Chang Sprint: mainkan seri yang sama dan kalahkan skornya.", c: "Duel Koordinat: mainkan seri yang sama dan kalahkan skornya." }],
    defiFini: ["{adv} menerima tantanganmu", "Yuk, lihat siapa yang menang."], direct: ["{adv} mengundangmu", "Permainan langsung, sekarang juga."] }
};
/* Le genre d'un duel d'apres sa serie (table defis, colonne exos) : 20 signes
   pour un duel d'exercices, « s... » pour le Chang Sprint, « c... » pour les
   Coordonnees (duel_jeux.js). */
export function sorteDefi(exos) {
  const x = String(exos || "");
  return x[0] === "s" ? "s" : x[0] === "c" ? "c" : "e";
}
/* Les avis qui suivent l'interrupteur « Defis et invitations » (colonne defis). */
export const GENRES_MEMBRES = ["defi", "defiFini", "direct"];
/* Le titre et le corps d'un avis. d : { adv, cad, h? }. */
export function composer(langue, genre, d) {
  const T = TEXTES[langue] || TEXTES.en;
  const j = T.j[d.cad === 6 ? 0 : d.cad === 7 ? 1 : 2];
  /* Un pseudo ne contient ni accolade ni saut de ligne ; on borne quand meme. */
  const adv = String(d.adv || "").slice(0, 24) || "?";
  const mettre = s => s.replace("{adv}", adv).replace("{j}", j).replace("{h}", String(d.h || 0));
  if (genre === "invite" || genre === "fin") return { t: mettre(T[genre][0]), c: mettre(T[genre][1]) };
  if (genre === "rappel") return { t: mettre(T.rappel), c: mettre(T.attend) };
  if (genre === "tournoi") return { t: T.tournoi[0][d.dimanche ? 1 : 0], c: T.tournoi[1] };
  if (GENRES_MEMBRES.includes(genre)) {
    const M = (TEXTES_MEMBRES[langue] || TEXTES_MEMBRES.en)[genre];
    return { t: mettre(M[0]), c: genre === "defi" ? M[1][d.sorte] || M[1].e : mettre(M[1]) };
  }
  return { t: T.atoi, c: mettre(T[genre] || T.attend) };
}

/* ---------- La nuit ---------- */
/* Minutes ecoulees depuis minuit, a l'heure de l'appareil (fuseau : minutes a
   ajouter a l'heure universelle). */
function minutes(t, fuseau) { return (((Math.floor(t / 60000) + fuseau) % 1440) + 1440) % 1440; }
export function nuit(t, fuseau) { const m = minutes(t, fuseau); return m >= NUIT_DEBUT || m < NUIT_FIN; }
/* Le prochain 8 h du matin de l'appareil apres t. */
export function reveil(t, fuseau) {
  const m = minutes(t, fuseau), minuit = Math.floor(t / 60000) * 60000 - m * 60000;
  return minuit + (m < NUIT_FIN ? NUIT_FIN : 1440 + NUIT_FIN) * 60000;
}
/* Le moment du rappel d'un coup : quand il reste 24 h (6 h pour un jour par
   coup) ; si c'est la nuit, a 21 h le soir d'avant. */
export function momentRappel(echeance, cad, fuseau) {
  const base = echeance - (cad === 6 ? 6 * H : 24 * H);
  if (!nuit(base, fuseau)) return base;
  const m = minutes(base, fuseau), minuit = Math.floor(base / 60000) * 60000 - m * 60000;
  return minuit + (m >= NUIT_DEBUT ? SOIR : SOIR - 1440) * 60000;
}

/* ---------- Les abonnements ---------- */
/* La table existe-t-elle ? Une fois vue, on n'y revient plus ; sinon on
   regarde de nouveau au bout de dix minutes (elle est creee a la main). */
let tableVue = false, tableRegardee = 0;
async function tablePresente(env, now) {
  if (tableVue) return true;
  if (now - tableRegardee < 600e3) return false;
  tableRegardee = now;
  try { await env.DB.prepare("SELECT 1 AS x FROM abonnements LIMIT 1").first(); tableVue = true; } catch (e) {}
  return tableVue;
}
/* Rappel de l'exercice du jour (2026-12-06, jour.js) : la colonne
   abonnements.jour existe-t-elle ? Meme prudence que pour la table : elle est
   ajoutee a la main, et sans elle tout marche comme avant. */
let jourVu = false, jourRegarde = 0;
export async function jourPresent(env, now) {
  if (jourVu) return true;
  if (now - jourRegarde < 600e3) return false;
  jourRegarde = now;
  try { await env.DB.prepare("SELECT jour FROM abonnements LIMIT 1").first(); jourVu = true; } catch (e) {}
  return jourVu;
}
/* Avis entre membres (2026-12-12) : la colonne abonnements.defis existe-t-elle ?
   Ajoutee a la main ; sans elle, aucun avis de defi ni d'invitation en direct,
   et le reste marche comme avant. */
let defisVu = false, defisRegarde = 0;
export async function defisPresent(env, now) {
  if (defisVu) return true;
  if (now - defisRegarde < 600e3) return false;
  defisRegarde = now;
  try { await env.DB.prepare("SELECT defis FROM abonnements LIMIT 1").first(); defisVu = true; } catch (e) {}
  return defisVu;
}
/* La cle publique a donner a la page, ou null tant que tout n'est pas en place. */
export async function cleSiPret(env, now) {
  try { return pret(env) && await tablePresente(env, now) ? propre(env.VAPID_PUBLIQUE) : null; } catch (e) { return null; }
}
/* Les appareils d'un membre. Un abonnement ne vaut que tant que la session
   qui l'a pris existe : se deconnecter d'un appareil suffit a ne plus y
   recevoir les avis du compte. */
/* col : l'interrupteur qui decide, corr (la correspondance) ou defis (defis et
   invitations en direct, 2026-12-12). */
async function appareils(env, compte, col) {
  return (await env.DB.prepare(
    "SELECT a.endpoint, a.p256dh, a.auth, a.langue, a.fuseau FROM abonnements a JOIN jetons j ON j.hash = a.jeton AND j.compte_id = a.compte_id " +
    "WHERE a.compte_id = ?1 AND a." + (col === "defis" ? "defis" : "corr") + " = 1 ORDER BY a.cree DESC LIMIT ?2"
  ).bind(compte, APPAREILS_MAX).all()).results || [];
}
async function pousser(env, a, genre, d, now) {
  const texte = composer(a.langue, genre, d);
  const reste = d.ech ? Math.max(3600, Math.floor((d.ech - now) / 1000)) : 86400;
  const membres = genre === "defi" || genre === "defiFini";
  const etat = await envoyer(env, a, { t: texte.t, c: texte.c, id: d.partie || "", g: genre, l: LANGUES.includes(a.langue) ? a.langue : "en" }, {
    now, sujet: membres ? "d" + (d.defi || "") : (genre === "invite" || genre === "direct" ? "i" : "p") + (d.partie || ""),
    /* Un defi attend des jours : l'avis vit deux jours. Une invitation en
       direct ne vaut que le temps qu'elle reste ouverte (ech). */
    ttl: genre === "rappel" ? Math.min(reste, 6 * 3600) : genre === "fin" || membres ? 2 * 86400 :
      genre === "direct" ? Math.max(60, Math.floor(((d.ech || now) - now) / 1000)) : Math.min(reste, 86400),
    /* Apple ne livre tout de suite que l urgence high : en normal, un iPhone
       verrouille garde l avis pour plus tard (essai reel du 29/11). La fin
       d une partie peut attendre. */
    urgence: genre === "fin" || genre === "defiFini" ? "normal" : "high"
  });
  if (etat === "parti") { try { await env.DB.prepare("DELETE FROM abonnements WHERE endpoint = ?1").bind(a.endpoint).run(); } catch (e) {} }
  return etat === "ok" ? 1 : 0;
}
/* Previent un membre tout de suite, sur chacun de ses appareils ou il ne
   fait pas nuit (les autres seront servis le matin par rattraper). Ne leve
   jamais d'erreur : une panne ici ne doit pas toucher la partie.
   genre : tour | debut | invite | fin ; d : { adv, cad, partie, ech? }.
   Entre membres (2026-12-12) : defi | defiFini ({ adv, sorte, defi }) et
   direct ({ adv, partie, ech }), seulement sur les appareils qui les veulent. */
export async function prevenir(env, compte, genre, d, now) {
  try {
    if (!compte || !env || !env.DB || !pret(env)) return 0;
    const membres = GENRES_MEMBRES.includes(genre);
    if (membres && !(await defisPresent(env, now))) return 0;
    let n = 0;
    const liste = await appareils(env, compte, membres ? "defis" : "corr");
    try { console.log("notif", genre, "appareils", liste.length); } catch (x) {}
    for (const a of liste) {
      if (nuit(now, a.fuseau)) continue;
      n += await pousser(env, a, genre, d, now);
    }
    return n;
  } catch (e) { return 0; }
}

/* Ce qu'une ligne de l'annuaire, pour un appareil, demande d'envoyer entre
   les deux passages du balayage (dernier exclu, now inclus). Fonction pure.
   x : { moi, fuseau, b, n, pour, cad, etat, trait, ech, res, vu, cree, pb, pn }. */
export function aRattraper(x, dernier, now) {
  const dans = t => t > dernier && t <= now, apresLaNuit = t => nuit(t, x.fuseau) && dans(reveil(t, x.fuseau));
  const adv = x.b === x.moi ? x.pn : x.pb, out = [];
  if (x.etat === 1 && x.trait === x.moi && x.ech > now && DELAIS[x.cad]) {
    /* Par correspondance le delai repart entier a chaque coup : l'heure du
       coup de l'adversaire est l'echeance moins le delai. */
    if (apresLaNuit(x.ech - DELAIS[x.cad])) out.push({ genre: "attend", adv });
    if (dans(momentRappel(x.ech, x.cad, x.fuseau))) out.push({ genre: "rappel", adv, h: Math.max(1, Math.floor((x.ech - now) / H)) });
  } else if (x.etat === 0 && x.pour === x.moi && x.ech > now) {
    if (apresLaNuit(x.cree)) out.push({ genre: "invite", adv: x.pb || x.pn });
  } else if (x.etat === 2 && x.res !== "refus" && (x.b === x.moi || x.n === x.moi) && !(x.vu & (x.b === x.moi ? 1 : 2))) {
    /* Une partie finie est gardee 14 jours : l'heure de la fin s'en deduit. */
    if (apresLaNuit(x.ech - CORR_GARDE)) out.push({ genre: "fin", adv });
  }
  return out.filter(e => e.adv);
}
/* Le meme calcul pour un defi (2026-12-12). Fonction pure.
   x : { fuseau, recu (1 : il m'est lance, 0 : il a ete releve), cree, repondu }. */
export function defiARattraper(x, dernier, now) {
  const t = x.recu ? x.cree : x.repondu;
  if (!t || !nuit(t, x.fuseau)) return [];
  const r = reveil(t, x.fuseau);
  return r > dernier && r <= now ? [{ genre: x.recu ? "defi" : "defiFini" }] : [];
}
/* Le balayage de chaque heure : les avis de la nuit, a 8 h, et les rappels.
   Une lecture de la base, aucune ecriture (sauf un abonnement disparu, qu'on
   retire). dernier : l'heure du passage precedent. Rend le nombre d'envois. */
export async function rattraper(env, dernier, now) {
  try {
    if (!env || !env.DB || !pret(env)) return 0;
    /* Un passage manque ne rattrape pas plus de trois heures : mieux vaut un
       rappel perdu qu'une rafale de vieux avis. */
    dernier = Math.min(now, Math.max(Number(dernier) || 0, now - 3 * H));
    /* Une fois par jour : les abonnements dont la session n'existe plus. */
    if (new Date(now).getUTCHours() === 3) { try { await env.DB.prepare("DELETE FROM abonnements WHERE jeton NOT IN (SELECT hash FROM jetons)").run(); } catch (e) {} }
    const debut = dernier - 11 * H;   /* une nuit dure dix heures */
    const l = (await env.DB.prepare(
      "SELECT a.endpoint, a.p256dh, a.auth, a.langue, a.fuseau, a.compte_id AS moi, x.partie, x.b, x.n, x.pour, x.cad, x.etat, x.trait, x.echeance AS ech, x.res, x.vu, x.cree, cb.pseudo AS pb, cn.pseudo AS pn " +
      "FROM correspondances x JOIN abonnements a ON (x.etat = 1 AND a.compte_id = x.trait) OR (x.etat = 0 AND a.compte_id = x.pour) OR (x.etat = 2 AND a.compte_id IN (x.b, x.n)) " +
      "JOIN jetons j ON j.hash = a.jeton AND j.compte_id = a.compte_id LEFT JOIN comptes cb ON cb.id = x.b LEFT JOIN comptes cn ON cn.id = x.n " +
      "WHERE a.corr = 1 AND ((x.etat = 1 AND x.echeance > ?1 AND (x.echeance < ?2 OR x.echeance > ?3 + CASE x.cad WHEN 6 THEN 86400000 WHEN 7 THEN 259200000 ELSE 604800000 END)) " +
      "OR (x.etat = 0 AND x.pour <> 0 AND x.cree > ?3 AND x.echeance > ?1) OR (x.etat = 2 AND x.res <> 'refus' AND x.echeance > ?3 + ?4)) " +
      "ORDER BY x.echeance LIMIT 400"
    ).bind(now, now + 36 * H, debut, CORR_GARDE).all()).results || [];
    let n = 0, envois = 0;
    const invites = new Set();
    for (const x of l) {
      for (const e of aRattraper(x, dernier, now)) {
        if (envois >= ENVOIS_PAR_BALAYAGE) return n;
        if (e.genre === "invite") {
          /* Une seule invitation annoncee par appareil et par matin, et jamais
             celle d'un membre bloque entre-temps. */
          if (invites.has(x.endpoint)) continue;
          try {
            if (await env.DB.prepare("SELECT 1 AS x FROM blocages WHERE (compte_id = ?1 AND bloque_id = ?2) OR (compte_id = ?2 AND bloque_id = ?1) LIMIT 1").bind(x.moi, x.b || x.n).first()) continue;
          } catch (err) {}
          invites.add(x.endpoint);
        }
        envois++;
        n += await pousser(env, x, e.genre, { adv: e.adv, cad: x.cad, partie: x.partie, h: e.h, ech: e.genre === "fin" ? 0 : x.ech }, now);
      }
    }
    /* Les defis de la nuit (2026-12-12) : un defi recu ou un defi releve
       pendant la nuit de l'appareil part a 8 h, un seul de chaque sorte par
       appareil et par matin. Ceux du jour sont partis tout de suite (route
       notifs, avis). */
    if (await defisPresent(env, now)) {
      const dl = (await env.DB.prepare(
        "SELECT a.endpoint, a.p256dh, a.auth, a.langue, a.fuseau, d.id, d.exos, d.cree, d.repondu, CASE WHEN a.compte_id = d.a THEN 1 ELSE 0 END AS recu, c.pseudo AS adv " +
        "FROM defis d JOIN abonnements a ON (a.compte_id = d.a AND d.r2 IS NULL AND d.cree > ?1) OR (a.compte_id = d.de AND d.repondu > ?1) " +
        "JOIN jetons j ON j.hash = a.jeton AND j.compte_id = a.compte_id JOIN comptes c ON c.id = (CASE WHEN a.compte_id = d.a THEN d.de ELSE d.a END) " +
        "WHERE a.defis = 1 ORDER BY d.id LIMIT 400"
      ).bind(debut).all()).results || [];
      const servis = new Set();
      for (const x of dl) {
        for (const e of defiARattraper(x, dernier, now)) {
          if (envois >= ENVOIS_PAR_BALAYAGE) return n;
          const cle = x.endpoint + "|" + e.genre;
          if (servis.has(cle)) continue;
          servis.add(cle);
          envois++;
          n += await pousser(env, x, e.genre, { adv: x.adv, sorte: sorteDefi(x.exos), defi: x.id }, now);
        }
      }
    }
    return n;
  } catch (e) { return 0; }
}

/* ---------- La route /api/partie/notifs ---------- */
/* POST { abonner: { endpoint, p256dh, auth, langue, fuseau, corr } }  cet appareil veut etre prevenu
        (corr : 1 = aussi des parties par correspondance, 0 = seulement du
        rappel des tournois ; 1 si absent, comme avant le 01/12)
        (jour : 1 = le rappel de l'exercice du jour sur cet appareil, 0 = non ;
        absent, il reste comme il etait)
        (defis : 1 = les defis et les invitations en direct sur cet appareil,
        0 = non ; absent, il reste comme il etait ; 2026-12-12)
   POST { retirer: endpoint }                                    il ne le veut plus
   POST { rappel: 0 a 3 }   le rappel des tournois du compte (1 samedi,
        2 dimanche, 3 les deux, 0 aucun). Une ligne par membre, aucun texte.
   s : la session (id du compte, empreinte du jeton). Rend { ok } ou { erreur }. */
export const RAPPEL_SAMEDI = 1, RAPPEL_DIMANCHE = 2;
/* Le rappel du compte (0 sans rappel, ou sans la table). */
export async function rappelLire(env, compte) {
  try { const r = await env.DB.prepare("SELECT jours FROM rappels_tournoi WHERE compte_id = ?1").bind(compte).first(); return r ? r.jours | 0 : 0; } catch (e) { return 0; }
}
export async function notifsEcrire(env, s, d, now) {
  if (!d || typeof d !== "object") return { erreur: "requete", statut: 400 };
  if (!pret(env)) return { erreur: "indisponible", statut: 503 };
  try {
    if (d.rappel !== undefined) {
      const j = d.rappel;
      if (!Number.isInteger(j) || j < 0 || j > 3) return { erreur: "requete", statut: 400 };
      if (j === 0) await env.DB.prepare("DELETE FROM rappels_tournoi WHERE compte_id = ?1").bind(s.id).run();
      else await env.DB.prepare("INSERT INTO rappels_tournoi (compte_id, jours, cree) VALUES (?1, ?2, ?3) ON CONFLICT(compte_id) DO UPDATE SET jours = ?2")
        .bind(s.id, j, now).run();
      return { ok: true, rappel: j };
    }
    if (typeof d.retirer === "string") {
      await env.DB.prepare("DELETE FROM abonnements WHERE endpoint = ?1 AND compte_id = ?2").bind(d.retirer.slice(0, 1000), s.id).run();
      return { ok: true };
    }
    const a = d.abonner;
    if (!a || typeof a !== "object" || !adresseAcceptee(a.endpoint) || !clesValides(a.p256dh, a.auth)) return { erreur: "requete", statut: 400 };
    const langue = LANGUES.includes(a.langue) ? a.langue : "en";
    const fuseau = Number.isInteger(a.fuseau) && a.fuseau >= -720 && a.fuseau <= 840 ? a.fuseau : 0;
    const corr = a.corr === 0 ? 0 : 1;
    /* Le rappel de l'exercice du jour (2026-12-06) : voulu sur cet appareil
       (1) ou non (0). Sans la colonne, on ne peut pas le promettre. */
    const avecJour = await jourPresent(env, now);
    if (a.jour === 1 && !avecJour) return { erreur: "indisponible", statut: 503 };
    /* Defis et invitations en direct (2026-12-12) : meme regle, colonne defis. */
    const avecDefis = await defisPresent(env, now);
    if (a.defis === 1 && !avecDefis) return { erreur: "indisponible", statut: 503 };
    const plus = [].concat(avecJour ? ["jour"] : [], avecDefis ? ["defis"] : []);
    /* Rien n'a change depuis la derniere visite : aucune ecriture. */
    const deja = await env.DB.prepare("SELECT compte_id, jeton, p256dh, auth, langue, fuseau, corr" + plus.map(c => ", " + c).join("") + " FROM abonnements WHERE endpoint = ?1").bind(a.endpoint).first();
    /* Une page d'avant le 06/12 (ou le 12/12) ne dit rien du rappel (ou des
       defis) : il reste comme il etait. */
    const garde = (v, col) => v === 1 ? 1 : v === 0 ? 0 : deja && deja.compte_id === s.id && deja[col] === 1 ? 1 : 0;
    const vals = { jour: garde(a.jour, "jour"), defis: garde(a.defis, "defis") };
    if (deja && deja.compte_id === s.id && deja.jeton === s.jeton && deja.p256dh === a.p256dh && deja.auth === a.auth && deja.langue === langue && deja.fuseau === fuseau && deja.corr === corr && plus.every(c => deja[c] === vals[c])) return { ok: true };
    await env.DB.prepare(
      "INSERT INTO abonnements (endpoint, compte_id, jeton, p256dh, auth, langue, fuseau, cree, corr" + plus.map(c => ", " + c).join("") + ") VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9" + plus.map((c, i) => ", ?" + (10 + i)).join("") + ") " +
      "ON CONFLICT(endpoint) DO UPDATE SET compte_id = ?2, jeton = ?3, p256dh = ?4, auth = ?5, langue = ?6, fuseau = ?7, cree = ?8, corr = ?9" + plus.map((c, i) => ", " + c + " = ?" + (10 + i)).join("")
    ).bind(...[a.endpoint, s.id, s.jeton, a.p256dh, a.auth, langue, fuseau, now, corr].concat(plus.map(c => vals[c]))).run();
    /* Cinq appareils au plus par membre : les plus anciens laissent la place. */
    if (!deja || deja.compte_id !== s.id) {
      await env.DB.prepare("DELETE FROM abonnements WHERE compte_id = ?1 AND endpoint NOT IN (SELECT endpoint FROM abonnements WHERE compte_id = ?1 ORDER BY cree DESC LIMIT ?2)").bind(s.id, APPAREILS_MAX).run();
    }
    tableVue = true;
    return { ok: true };
  } catch (e) { return { erreur: "indisponible", statut: 503 }; }
}

/* ---------- Le rappel des tournois (2026-12-01, rappels.js) ---------- */
/* Le lot suivant d'appareils a prevenir : membres qui ont demande ce jour
   (bit : RAPPEL_SAMEDI ou RAPPEL_DIMANCHE), session encore ouverte, fiche
   publique, pas eleve d'une Classe (meme regle que l'entree au tournoi,
   functions/api/tournoi/regles.js). Tri par adresse : la suite repart de la
   derniere adresse servie. Sans les tables des classes, personne n'est dans
   une classe. */
export const RAPPELS_PAR_LOT = ENVOIS_PAR_BALAYAGE;
export async function rappelsLot(env, bit, apres) {
  const base = "SELECT a.endpoint, a.p256dh, a.auth, a.langue, a.fuseau, c.pseudo FROM rappels_tournoi r JOIN abonnements a ON a.compte_id = r.compte_id " +
    "JOIN jetons j ON j.hash = a.jeton AND j.compte_id = a.compte_id JOIN comptes c ON c.id = r.compte_id " +
    "WHERE (r.jours & ?1) <> 0 AND c.prive = 0 AND a.endpoint > ?2";
  const classe = " AND NOT EXISTS (SELECT 1 FROM groupes_membres m JOIN groupes g ON g.id = m.groupe_id WHERE m.compte_id = r.compte_id AND g.sorte = 1)";
  const fin = " ORDER BY a.endpoint LIMIT ?3";
  try { return (await env.DB.prepare(base + classe + fin).bind(bit, apres || "", RAPPELS_PAR_LOT).all()).results || []; }
  catch (e) {
    if (!/no such table: groupe/i.test(String(e && e.message))) throw e;
    return (await env.DB.prepare(base + fin).bind(bit, apres || "", RAPPELS_PAR_LOT).all()).results || [];
  }
}
/* Un rappel, sur un appareil : jamais la nuit de l'appareil (22 h - 8 h,
   choix d'Alexandre du 01/12). Urgence high (sinon un iPhone verrouille le
   garde pour plus tard) ; il ne sert plus a rien une fois le tournoi fini.
   t : { id, fin, dimanche }. Rend 1 si parti. */
export async function rappelEnvoyer(env, a, t, now) {
  if (!pret(env) || nuit(now, a.fuseau)) return 0;
  const texte = composer(a.langue, "tournoi", { dimanche: t.dimanche });
  const etat = await envoyer(env, a, { t: texte.t, c: texte.c, id: "", g: "tournoi", l: LANGUES.includes(a.langue) ? a.langue : "en" }, {
    now, sujet: "t" + String(t.id).replace(/[^0-9]/g, ""), ttl: Math.max(60, Math.floor((t.fin - now) / 1000)), urgence: "high"
  });
  if (etat === "parti") { try { await env.DB.prepare("DELETE FROM abonnements WHERE endpoint = ?1").bind(a.endpoint).run(); } catch (e) {} }
  return etat === "ok" ? 1 : 0;
}

/* Pour les tests : repartir d'un serveur qui n'a encore rien vu. */
export function _oublier() { tableVue = false; tableRegardee = 0; jourVu = false; jourRegarde = 0; defisVu = false; defisRegarde = 0; jetons.clear(); }
export const _essai = { TEXTES, DELAIS, APPAREILS_MAX, ENVOIS_PAR_BALAYAGE, minutes };
