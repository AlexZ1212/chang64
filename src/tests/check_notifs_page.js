/* Verification automatique de chang64.
   Lancement : node tests/check_notifs_page.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-11-28) : les notifications de la correspondance
   cote page (notifs.js) et cote service worker (sw.js), dans la page ouverte
   par jsdom avec un faux serveur, un faux navigateur de notifications et un
   faux WebSocket que le test pilote. Decisions d'Alexandre du 28/11 :
   - jamais demande d'office : la question du navigateur ne se pose que si
     le membre touche « Me prevenir » ou l'interrupteur ;
   - une carte, une seule fois, apres son coup ; « Non merci » : plus jamais ;
   - l'interrupteur sous la liste « Tes parties en cours » ;
   - sur iPhone sans l'application installee : on explique, avec le mode
     d'emploi de l'installation.
   Et la regle du chantier : tant que le serveur ne donne pas sa cle, la page
   est exactement celle d'avant. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = path.join(__dirname, "..", "site");
const { CODES } = require("../langues/registre.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + (typeof d === "string" ? d : JSON.stringify(d)) : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
/* Fermer une page d'essai : on laisse d'abord finir ce qu'elle a lance. Changer
   d'ecran pour Jouer relit la liste des parties au serveur, et la reponse
   arrive un instant plus tard ; jsdom retire le document a la fermeture, la
   suite de cette lecture plantait alors tout le fichier (vu le 29/11 avec
   l'aiguillage central, ou la relecture part tout de suite et non plus par un
   minuteur que la fermeture annulait). Un vrai navigateur garde son document. */
const fermer = async w => { await pause(60); w.close(); };
async function jusqua(f, ms) { const fin = Date.now() + (ms || 5000); while (Date.now() < fin) { try { if (f()) return true; } catch (e) {} await pause(15); } return false; }
const net = s => String(s).replace(/[\u00a0\u202f\u2009]/g, " ").replace(/[\u2060\ufeff]/g, "");
const JOUR = 864e5;
const CLE = "B" + "A".repeat(86);   /* 65 octets en base64url : la forme d'une cle publique */
const ID = "abcdefghjkmn";

/* o.ios : un iPhone dans Safari (pas de PushManager). o.garde : localStorage de depart. */
function ouvrir(o) {
  o = o || {};
  const { JSDOM, VirtualConsole } = require("jsdom");
  const html = require("./outils/page_langue.js").lire(path.join(SITE, "fr", "index.html"));
  const s = { fils: [], appels: [], corr: [], push: "", reponses: {}, demandes: 0, permission: "granted", abonnements: [], desabonnements: 0, sub: null, ecouteurs: [], fermees: [] };
  return new Promise(res => {
    const dom = new JSDOM(html, {
      runScripts: "dangerously", pretendToBeVisual: true, url: "http://localhost:8067/fr/", virtualConsole: new VirtualConsole(),
      beforeParse(w) {
        for (const [k, v] of Object.entries(o.garde || {})) w.localStorage.setItem(k, v);
        w.fetch = (u, x) => {
          const m = String(u).match(/\/api\/partie\/([a-z-]+)/);
          if (!m) return new Promise(() => {});
          const rep = (statut, j) => Promise.resolve({ ok: statut === 200, status: statut, json: () => Promise.resolve(j) });
          if (m[1] === "invitations") return rep(200, Object.assign({ liste: [], corr: s.corr.map(y => Object.assign({ h: Date.now() }, y)) }, s.push ? { push: s.push } : {}));
          const corps = x && x.body ? JSON.parse(x.body) : {};
          s.appels.push(Object.assign({ route: m[1] }, corps));
          const r = s.reponses[m[1]] || { s: 200, j: { ok: true } };
          return rep(r.s, r.j);
        };
        w.WebSocket = class { constructor(u) { this.url = u; this.envois = []; this.ferme = false; s.fils.push(this); } send(m) { this.envois.push(m); } close() { this.ferme = true; if (this.onclose) this.onclose(); } };
        if (o.ios) {
          Object.defineProperty(w.navigator, "userAgent", { value: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", configurable: true });
          return;
        }
        const fauxSub = () => ({
          endpoint: "https://fcm.googleapis.com/fcm/send/essai", options: { applicationServerKey: Uint8Array.from(Buffer.from(s.cleSub || CLE, "base64url")).buffer },
          toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "P".repeat(87), auth: "S".repeat(22) } }; },
          unsubscribe() { s.desabonnements++; s.sub = null; return Promise.resolve(true); }
        });
        s.fauxSub = fauxSub;
        const reg = {
          pushManager: {
            getSubscription: () => Promise.resolve(s.sub),
            subscribe(opt) { s.abonnements.push(opt); if (s.refusAbonnement) return Promise.reject(new Error("refus")); s.cleSub = Buffer.from(opt.applicationServerKey).toString("base64url"); s.sub = fauxSub(); return Promise.resolve(s.sub); }
          },
          getNotifications: opt => Promise.resolve([{ tag: opt.tag, close() { s.fermees.push(opt.tag); } }])
        };
        Object.defineProperty(w.navigator, "serviceWorker", { value: { ready: Promise.resolve(reg), addEventListener(t, f) { s.ecouteurs.push([t, f]); } }, configurable: true });
        w.PushManager = function () {};
        w.Notification = { permission: o.permission || "default", requestPermission() { s.demandes++; w.Notification.permission = s.permission; return Promise.resolve(s.permission); } };
      }
    });
    setTimeout(() => res(Object.assign(s, { w: dom.window })), 1500);
  });
}
const etat = plus => Object.assign({ t: "etat", id: ID, n: 1, cad: [259200, 0], moi: "b", b: "Anna", nr: "Bob", coups: [], tb: 259200000, tn: 259200000, maj: Date.now(), h: Date.now(),
  phase: "debut", fin: null, nulle: null, rev: { b: false, n: false }, la: { b: true, n: false }, elo: null, inv: null }, plus || {});
const enJeu = atoi => [{ id: ID, s: "jeu", adv: "Bob", cad: 7, coul: "b", atoi, ech: Date.now() + 2 * JOUR }];
const MEMBRE = "cp={pseudo:'Anna',cle:'anna',version:1,dev:'x',n:0,sync:0};";

(async () => {
  /* ===== 1. Sans la cle du serveur : la page d'avant ===== */
  console.log("Sans les notifications cote serveur");
  let p = await ouvrir(), w = p.w, d = w.document;
  let $ = id => d.getElementById(id), cache = id => $(id).classList.contains("hide");
  const recevoir = async (x, e) => { x.fils[x.fils.length - 1].onmessage({ data: JSON.stringify(e) }); await pause(40); };
  p.corr = enJeu(false);
  w.eval(MEMBRE + "setMode('jouer')");
  await jusqua(() => w.eval("corrParties.length") === 1);
  T("la liste des parties est la, sans interrupteur", !cache("corrPanel") && cache("notifsLigne"));
  w.eval("corrOuvrir('" + ID + "')");
  await pause(40);
  p.fils[0].onopen();
  await recevoir(p, etat({ coups: ["e2e4"] }));
  T("apres un coup : aucune carte", cache("notifsCarte") && $("notifsCarte").textContent === "");
  T("rien n'est demande au navigateur, rien n'est ecrit au serveur", p.demandes === 0 && p.abonnements.length === 0 && !p.appels.some(a => a.route === "notifs"));
  await fermer(w);

  /* ===== 2. L'interrupteur et la carte ===== */
  console.log("Avec la cle du serveur");
  p = await ouvrir(); w = p.w; d = w.document;
  $ = id => d.getElementById(id); cache = id => $(id).classList.contains("hide");
  const notifs = () => p.appels.filter(a => a.route === "notifs");
  p.push = CLE;
  w.eval(MEMBRE + "setMode('jouer')");
  await pause(200);
  T("sans partie par correspondance : pas d'interrupteur", cache("notifsLigne"));
  p.corr = enJeu(true);
  w.eval("corrActualiser()");
  await jusqua(() => !cache("notifsLigne"));
  T("avec une partie : l'interrupteur est sous la liste, eteint", !cache("notifsLigne") && $("notifsLigne").parentNode.id === "corrPanel" && $("notifsLigne").previousElementSibling.id === "corrListe" && $("notifsBascule").getAttribute("aria-checked") === "false" && $("notifsBascule").getAttribute("role") === "switch");
  T("son texte", net($("notifsBasculeTexte").textContent) === "Me prévenir quand c'est à moi de jouer" && cache("notifsNote") && cache("notifsIos"), $("notifsBasculeTexte").textContent);
  T("jamais demande d'office : la page n'a rien demande au navigateur", p.demandes === 0 && p.abonnements.length === 0 && notifs().length === 0);

  w.eval("corrOuvrir('" + ID + "')");
  await pause(40);
  p.fils[0].onopen();
  await recevoir(p, etat());
  T("a moi de jouer : pas de carte", cache("notifsCarte"));
  await recevoir(p, etat({ coups: ["e2e4"] }));
  T("mon coup joue : la carte apparait, dans le bloc de la partie", !cache("notifsCarte") && $("notifsCarte").closest("#directPanel") !== null);
  T("sa question, sa precision, ses deux boutons", net($("notifsCarte").querySelector("b").textContent) === "Veux-tu être prévenu quand ce sera à toi de jouer ?" && net($("notifsCarte").querySelector("b + span").textContent) === "Sur cet appareil, jamais entre 22 h et 8 h."
    && [...$("notifsCarte").querySelectorAll("button")].map(b => net(b.textContent)).join("|") === "Me prévenir|Non merci", $("notifsCarte").textContent);
  T("la carte ne demande rien toute seule", p.demandes === 0);
  $("notifsCarte").querySelector('[data-notifs="non"]').click();
  await pause(30);
  T("« Non merci » : la carte part, rien n'est demande", cache("notifsCarte") && p.demandes === 0 && notifs().length === 0);
  await recevoir(p, etat({ coups: ["e2e4", "e7e5", "g1f3"], phase: "jeu" }));
  T("elle ne revient pas au coup suivant", cache("notifsCarte"));
  T("le refus est retenu sur l'appareil, pour ce membre", (() => { const o = JSON.parse(w.localStorage.getItem("chang64:notifs")); return o.carte === 1 && o.v === "non" && o.qui === "Anna"; })(), w.localStorage.getItem("chang64:notifs"));
  T("les notifications affichees pour cette partie s'effacent quand on l'ouvre : seulement une fois la permission donnee", p.fermees.length === 0);

  /* L'interrupteur. */
  w.eval("setMode('jouer')");
  await pause(100);
  $("notifsBascule").click();
  await jusqua(() => notifs().length === 1);
  await pause(30);
  T("toucher l'interrupteur : le navigateur pose sa question, une fois", p.demandes === 1);
  T("l'appareil s'abonne avec la cle du site, pour des notifications visibles", p.abonnements.length === 1 && p.abonnements[0].userVisibleOnly === true && Buffer.from(p.abonnements[0].applicationServerKey).toString("base64url") === CLE);
  const a = notifs()[0] && notifs()[0].abonner;
  T("le serveur recoit l'adresse, les deux cles, la langue, le decalage horaire, corr: 1 (2026-12-01) et jour: 0 (rappel de l'exercice du jour, 2026-12-06), rien d'autre", !!a && a.endpoint === "https://fcm.googleapis.com/fcm/send/essai" && a.p256dh === "P".repeat(87) && a.auth === "S".repeat(22) && a.langue === "fr" && a.fuseau === -new Date().getTimezoneOffset() && a.corr === 1 && a.jour === 0 && Object.keys(a).sort().join() === "auth,corr,endpoint,fuseau,jour,langue,p256dh", a);
  T("l'interrupteur est allume, avec sa precision", $("notifsBascule").getAttribute("aria-checked") === "true" && net($("notifsNote").textContent) === "Sur cet appareil, jamais entre 22 h et 8 h." && !cache("notifsNote"));
  /* La partie rouverte : ses notifications s'effacent de l'appareil. */
  w.eval("corrOuvrir('" + ID + "')");
  await pause(40);
  p.fils[p.fils.length - 1].onopen();
  await recevoir(p, etat({ coups: ["e2e4", "e7e5"], phase: "jeu" }));
  T("ouvrir la partie efface ses notifications de l'appareil", p.fermees.includes("c64-" + ID), p.fermees);
  /* Page cachee, page revenue. */
  const fil = p.fils[p.fils.length - 1];
  Object.defineProperty(d, "hidden", { value: true, configurable: true });
  d.dispatchEvent(new w.Event("visibilitychange"));
  Object.defineProperty(d, "hidden", { value: false, configurable: true });
  d.dispatchEvent(new w.Event("visibilitychange"));
  T("la page qui se cache puis revient le dit au serveur de la partie", fil.envois.slice(-2).join() === '{"t":"loin"},{"t":"la"}', fil.envois);
  /* Toucher une notification, application ouverte. */
  w.eval("setMode('jouer')");
  await pause(50);
  const avant = p.fils.length;
  const message = p.ecouteurs.find(x => x[0] === "message");
  T("la page ecoute le service worker", !!message);
  message[1]({ data: { c64: "notif", id: ID, g: "tour" } });
  await pause(60);
  T("notification touchee : la partie s'ouvre", p.fils.length === avant + 1 && p.fils[avant].url.includes("id=" + ID) && w.eval("mode") === "friend");
  message[1]({ data: { c64: "notif", id: "nopqrstuvwxy", g: "invite" } });
  await pause(60);
  T("invitation touchee : la liste des parties, jamais la partie elle-meme (y entrer, c'est accepter)", p.fils.length === avant + 1 && w.eval("mode") === "jouer");
  message[1]({ data: { c64: "autre", id: ID } }); message[1]({ data: null }); message[1]({ data: { c64: "notif", id: "<script>" } });
  await pause(30);
  T("un message inconnu ou mal forme ne fait rien de travers", p.fils.length === avant + 1);

  /* Eteindre. */
  $("notifsBascule").click();
  await jusqua(() => notifs().length === 2);
  await pause(30);
  T("eteindre : l'abonnement est retire du serveur et de l'appareil", notifs()[1].retirer === "https://fcm.googleapis.com/fcm/send/essai" && p.desabonnements === 1 && $("notifsBascule").getAttribute("aria-checked") === "false" && cache("notifsNote"));
  /* Rallumer : la permission est deja donnee, plus de question. */
  $("notifsBascule").click();
  await jusqua(() => notifs().length === 3);
  await pause(30);
  T("rallumer : plus de question du navigateur, l'appareil se reabonne", p.demandes === 1 && p.abonnements.length === 2 && $("notifsBascule").getAttribute("aria-checked") === "true");
  /* Le serveur refuse (table absente...) : dit simplement. */
  $("notifsBascule").click();
  await jusqua(() => notifs().length === 4);
  await pause(30);
  p.reponses.notifs = { s: 503, j: { erreur: "indisponible" } };
  $("notifsBascule").click();
  await jusqua(() => notifs().length === 5);
  await pause(30);
  T("le serveur ne peut pas : l'interrupteur reste eteint, avec une phrase simple", $("notifsBascule").getAttribute("aria-checked") === "false" && net($("notifsNote").textContent) === "Impossible d'activer les notifications. Réessaie plus tard.", $("notifsNote").textContent);
  delete p.reponses.notifs;
  /* Un autre compte sur le meme appareil repart de zero. */
  $("notifsBascule").click();
  await jusqua(() => notifs().length === 6);
  await pause(30);
  T("de nouveau allume", $("notifsBascule").getAttribute("aria-checked") === "true");
  w.eval("cp.pseudo='Zoe';notifsRendre()");
  T("un autre membre sur le meme appareil : eteint tant qu'il n'a rien demande", $("notifsBascule").getAttribute("aria-checked") === "false");
  w.eval("cp.pseudo='Anna';notifsRendre()");
  const garde = w.localStorage.getItem("chang64:notifs");
  await fermer(w);

  /* ===== 3. La visite suivante : remise d'accord sans rien demander ===== */
  console.log("A la visite suivante");
  p = await ouvrir({ permission: "granted", garde: { "chang64:notifs": garde } }); w = p.w; d = w.document;
  $ = id => d.getElementById(id); cache = id => $(id).classList.contains("hide");
  p.push = CLE; p.corr = enJeu(true); p.sub = p.fauxSub();
  w.eval(MEMBRE + "setMode('jouer')");
  await jusqua(() => !cache("notifsLigne"));
  await pause(100);
  /* La page redit l'abonnement une fois par chargement : apres une
     reconnexion, le serveur doit le rattacher a la nouvelle session, et la
     page ne peut pas savoir que la session a change. Le serveur n'ecrit rien
     si rien n'a change (check_notifs_serveur). */
  T("rien n'a change : allume, sans question ni nouvel abonnement ; l'abonnement est redit une fois au serveur", $("notifsBascule").getAttribute("aria-checked") === "true" && p.demandes === 0 && p.abonnements.length === 0 && p.appels.filter(x => x.route === "notifs").length === 1 && !!p.appels.find(x => x.route === "notifs").abonner);
  w.eval("corrActualiser()");
  await pause(150);
  T("une seule fois par chargement, pas a chaque lecture de la liste", p.appels.filter(x => x.route === "notifs").length === 1);
  await fermer(w);
  /* La carte vue puis laissee sans reponse ne revient pas. */
  p = await ouvrir(); w = p.w; d = w.document;
  $ = id => d.getElementById(id); cache = id => $(id).classList.contains("hide");
  p.push = CLE; p.corr = enJeu(false);
  w.eval(MEMBRE + "setMode('jouer')");
  await jusqua(() => !cache("notifsLigne"));
  w.eval("corrOuvrir('" + ID + "')");
  await pause(40);
  p.fils[0].onopen();
  await recevoir(p, etat({ coups: ["e2e4"] }));
  const vue = !cache("notifsCarte");
  w.eval("setMode('jouer')");
  await pause(80);
  w.eval("corrOuvrir('" + ID + "')");
  await pause(40);
  p.fils[p.fils.length - 1].onopen();
  await recevoir(p, etat({ coups: ["e2e4"] }));
  T("une seule fois : la carte vue puis laissee sans reponse ne revient pas", vue && cache("notifsCarte") && p.demandes === 0 && JSON.parse(w.localStorage.getItem("chang64:notifs")).carte === 1);
  T("l'interrupteur, lui, reste la", (w.eval("setMode('jouer')"), !cache("notifsLigne")) && $("notifsBascule").getAttribute("aria-checked") === "false");
  await fermer(w);
  const vieux = JSON.parse(garde);
  p = await ouvrir({ permission: "granted", garde: { "chang64:notifs": JSON.stringify(vieux) } }); w = p.w; d = w.document;
  $ = id => d.getElementById(id); cache = id => $(id).classList.contains("hide");
  p.push = CLE; p.corr = enJeu(true);     /* et l'abonnement a disparu du navigateur */
  w.eval(MEMBRE + "setMode('jouer')");
  await jusqua(() => p.appels.some(x => x.route === "notifs"));
  T("abonnement perdu par le navigateur : il est repris sans question et renvoye au serveur", p.demandes === 0 && p.abonnements.length === 1 && p.appels.filter(x => x.route === "notifs").length === 1 && !!p.appels.find(x => x.route === "notifs").abonner);
  await fermer(w);
  /* La cle du site a change : l'ancien abonnement ne vaut plus rien. */
  p = await ouvrir({ permission: "granted", garde: { "chang64:notifs": garde } }); w = p.w; d = w.document;
  $ = id => d.getElementById(id); cache = id => $(id).classList.contains("hide");
  p.push = "B" + "C".repeat(85) + "A"; p.corr = enJeu(true); p.sub = p.fauxSub();
  w.eval(MEMBRE + "setMode('jouer')");
  await jusqua(() => p.abonnements.length === 1);
  T("cle du site changee : l'abonnement est refait avec la nouvelle", p.desabonnements === 1 && Buffer.from(p.abonnements[0].applicationServerKey).toString("base64url") === "B" + "C".repeat(85) + "A");
  await fermer(w);

  /* ===== 4. Refus dans le navigateur ===== */
  console.log("Le membre refuse dans son navigateur");
  p = await ouvrir(); w = p.w; d = w.document;
  $ = id => d.getElementById(id); cache = id => $(id).classList.contains("hide");
  p.push = CLE; p.corr = enJeu(false); p.permission = "denied";
  w.eval(MEMBRE + "setMode('jouer')");
  await jusqua(() => !cache("notifsLigne"));
  w.eval("corrOuvrir('" + ID + "')");
  await pause(40);
  p.fils[0].onopen();
  await recevoir(p, etat({ coups: ["e2e4"] }));
  $("notifsCarte").querySelector('[data-notifs="oui"]').click();
  await jusqua(() => p.demandes === 1);
  await pause(60);
  T("« Me prevenir » pose la question du navigateur ; refusee, rien n'est abonne", p.demandes === 1 && p.abonnements.length === 0 && !p.appels.some(x => x.route === "notifs"));
  T("la carte part et ne reviendra pas", cache("notifsCarte"));
  w.eval("setMode('jouer')");
  await pause(60);
  T("l'interrupteur reste eteint et dit ou le debloquer", $("notifsBascule").getAttribute("aria-checked") === "false" && net($("notifsNote").textContent) === "Les notifications sont bloquées pour chang64 dans les réglages de ton navigateur.", $("notifsNote").textContent);
  /* « Comment faire » : replie, la marche a suivre de cet appareil. */
  const aide = () => net($("notifsAideTexte").textContent);
  T("« Comment faire » est propose, replie", !cache("notifsAide") && !$("notifsAide").open && net($("notifsAideTitre").textContent) === "Comment faire");
  T("sur ordinateur : l'icone a gauche de l'adresse", aide() === "Clique sur l'icône à gauche de l'adresse, puis autorise les notifications. Reviens ensuite ici et active l'interrupteur.", aide());
  w.eval("appPlateforme=()=>'android';estDejaInstallee=()=>false;notifsRendre()");
  T("sur Android, dans Chrome : le menu, puis les autorisations du site", /^Dans Chrome, ouvre le menu ⋮, puis les autorisations du site/.test(aide()), aide());
  w.eval("estDejaInstallee=()=>true;notifsRendre()");
  T("sur Android, application installee : les parametres du telephone", /^Dans les Paramètres du téléphone, ouvre Notifications/.test(aide()), aide());
  w.eval("appPlateforme=()=>'ios';notifsRendre()");
  T("sur iPhone, application installee : Reglages, Notifications, chang64", /^Dans les Réglages de ton iPhone ou iPad, ouvre Notifications, puis chang64/.test(aide()), aide());
  $("notifsBascule").click();
  await pause(60);
  T("le toucher ne redemande rien", p.demandes === 1);
  await fermer(w);

  /* « Me prevenir » accepte. */
  p = await ouvrir(); w = p.w; d = w.document;
  $ = id => d.getElementById(id); cache = id => $(id).classList.contains("hide");
  p.push = CLE; p.corr = enJeu(false);
  w.eval(MEMBRE + "setMode('jouer')");
  await jusqua(() => !cache("notifsLigne"));
  w.eval("corrOuvrir('" + ID + "')");
  await pause(40);
  p.fils[0].onopen();
  await recevoir(p, etat({ moi: "n", coups: ["e2e4"] }));
  T("avec les Noirs, avant mon premier coup : pas de carte", cache("notifsCarte"));
  await recevoir(p, etat({ moi: "n", coups: ["e2e4", "e7e5"], phase: "jeu" }));
  T("apres mon premier coup avec les Noirs : la carte", !cache("notifsCarte"));
  $("notifsCarte").querySelector('[data-notifs="oui"]').click();
  await jusqua(() => p.appels.some(x => x.route === "notifs"));
  await pause(40);
  T("« Me prevenir » accepte : abonne, et la carte part", p.demandes === 1 && p.abonnements.length === 1 && cache("notifsCarte") && w.eval("notifsAllumees()") === true);
  await recevoir(p, etat({ moi: "n", coups: ["e2e4", "e7e5", "g1f3", "b8c6"], phase: "jeu" }));
  T("elle ne revient pas", cache("notifsCarte"));
  await fermer(w);

  /* ===== 5. iPhone sans l'application installee ===== */
  console.log("iPhone, application pas installee");
  p = await ouvrir({ ios: true }); w = p.w; d = w.document;
  $ = id => d.getElementById(id); cache = id => $(id).classList.contains("hide");
  p.push = CLE; p.corr = enJeu(false);
  w.eval(MEMBRE + "setMode('jouer')");
  await jusqua(() => !cache("notifsLigne"));
  T("pas d'interrupteur : une phrase qui explique, et « Voir comment »", cache("notifsBascule") && !cache("notifsIos") && net($("notifsIosTexte").textContent) === "Sur iPhone et iPad, installe chang64 pour être prévenu quand c'est à toi de jouer." && net($("notifsIosVoir").textContent) === "Voir comment", $("notifsIos").textContent);
  $("notifsIosVoir").click();
  await pause(60);
  T("« Voir comment » ouvre le mode d'emploi de l'installation, dans le menu", $("menuAppVue") && !$("menuAppVue").hidden && /iPhone/.test($("menuAppVue").textContent));
  w.eval("if(typeof menuFermer==='function')menuFermer();corrOuvrir('" + ID + "')");
  await pause(40);
  p.fils[0].onopen();
  await recevoir(p, etat({ coups: ["e2e4"] }));
  T("apres un coup : la carte explique l'installation", !cache("notifsCarte") && net($("notifsCarte").querySelector("b").textContent) === "Sur iPhone et iPad, installe chang64 pour être prévenu quand c'est à toi de jouer."
    && [...$("notifsCarte").querySelectorAll("button")].map(b => net(b.textContent)).join("|") === "Voir comment|Non merci");
  $("notifsCarte").querySelector('[data-notifs="voir"]').click();
  await pause(60);
  T("« Voir comment » : le mode d'emploi, et la carte ne revient plus", !$("menuAppVue").hidden && cache("notifsCarte") && JSON.parse(w.localStorage.getItem("chang64:notifs")).carte === 1);
  await fermer(w);

  /* ===== 6. Le service worker ===== */
  console.log("Service worker");
  {
    const sw = fs.readFileSync(path.join(SITE, "sw.js"), "utf8");
    const ecouteurs = {}, montrees = [], ouvertes = [], postes = [];
    let clients = [];
    const bac = {
      URL, Response, Headers, Promise, JSON, console, location: { origin: "https://chang64.com" },
      caches: { open: () => Promise.resolve({ addAll: () => Promise.resolve(), match: () => Promise.resolve(), keys: () => Promise.resolve([]), put: () => Promise.resolve() }), keys: () => Promise.resolve([]), match: () => Promise.resolve() },
      fetch: () => Promise.reject(new Error("hors ligne")),
      self: {
        addEventListener: (t, f) => { ecouteurs[t] = f; }, skipWaiting() {},
        registration: { showNotification: (titre, o) => { montrees.push(Object.assign({ titre }, o)); return Promise.resolve(); } },
        clients: { claim() {}, matchAll: () => Promise.resolve(clients), openWindow: u => { ouvertes.push(u); return Promise.resolve(); } }
      }
    };
    vm.runInNewContext(sw, bac);
    T("le service worker ecoute les notifications et les touchers", typeof ecouteurs.push === "function" && typeof ecouteurs.notificationclick === "function");
    const pousser = async donnees => { let att; ecouteurs.push({ data: donnees, waitUntil: x => { att = x; } }); await att; return montrees[montrees.length - 1]; };
    let n = await pousser({ json: () => ({ t: "À toi de jouer", c: "Léa a joué. Tu as 3 jours pour répondre.", id: ID, g: "tour", l: "fr" }) });
    T("un message recu : la notification porte le titre, le texte, l'icone du site", n.titre === "À toi de jouer" && n.body === "Léa a joué. Tu as 3 jours pour répondre." && n.icon === "/icon-192.png" && n.lang === "fr");
    T("une notification par partie : la suivante remplace la precedente", n.tag === "c64-" + ID && n.renotify === true && n.data.id === ID && n.data.g === "tour" && n.data.l === "fr");
    n = await pousser({ json: () => { throw new Error("illisible"); } });
    T("un message illisible affiche quand meme quelque chose (sinon le navigateur retire la permission)", n.titre === "chang64" && n.body === "" && n.tag === "c64-parties");
    n = await pousser(null);
    T("un message vide aussi", montrees.length === 3 && n.titre === "chang64");
    n = await pousser({ json: () => ({ t: 12, c: { x: 1 }, id: "../../etc", g: "tour", l: "zz" }) });
    T("des champs mal formes sont ecartes", n.titre === "chang64" && n.body === "" && n.data.id === "" && n.data.l === "en");
    const toucher = async data => { let att, fermee = false; ecouteurs.notificationclick({ notification: { data, close() { fermee = true; } }, waitUntil: x => { att = x; } }); await att; return fermee; };
    clients = [];
    T("toucher, application fermee : elle s'ouvre sur la partie, dans la langue", await toucher({ id: ID, g: "tour", l: "fr" }) && ouvertes.pop() === "/fr/#partie=" + ID);
    await toucher({ id: ID, g: "rappel", l: "en" });
    T("en anglais : la racine du site", ouvertes.pop() === "/#partie=" + ID);
    await toucher({ id: ID, g: "invite", l: "de" });
    T("une invitation mene a la liste des parties, pas dans la partie", ouvertes.pop() === "/de/#parties");
    await toucher({ id: "javascript:alert(1)", g: "tour", l: "../x" });
    T("des donnees mal formees menent a la liste, a la racine", ouvertes.pop() === "/#parties");
    await toucher(undefined);
    T("une notification sans donnees aussi", ouvertes.pop() === "/#parties");
    let focus = 0;
    const client = (url, visible) => ({ url, visibilityState: visible ? "visible" : "hidden", postMessage: m => postes.push([url, m]), focus: () => { focus++; return Promise.resolve(); } });
    clients = [client("https://chang64.com/fr/ouvertures/", true), client("https://chang64.com/fr/", false)];
    await toucher({ id: ID, g: "tour", l: "fr" });
    T("application deja ouverte : elle recoit le message et passe devant, sans nouvelle fenetre", postes.length === 1 && postes[0][0] === "https://chang64.com/fr/" && postes[0][1].c64 === "notif" && postes[0][1].id === ID && focus === 1 && ouvertes.length === 0, postes);
    clients = [client("https://chang64.com/fr/ouvertures/", true)];
    await toucher({ id: ID, g: "tour", l: "fr" });
    T("seule une page de lecture est ouverte : l'application s'ouvre a part", ouvertes.pop() === "/fr/#partie=" + ID && postes.length === 1);
    T("le service worker garde ses trois roles d'avant", ["install", "activate", "fetch"].every(x => typeof ecouteurs[x] === "function"));
  }

  /* ===== 7. Les dix langues ===== */
  console.log("Dix langues");
  {
    const CLES = ["Notify me when it's my turn", "On this device, never between 10 pm and 8 am.", "Notifications are blocked for chang64 in your browser settings.", "Notifications could not be turned on. Try again later.",
      "Do you want to be notified when it's your turn?", "Notify me", "No thanks", "On iPhone and iPad, install chang64 to be notified when it's your turn.", "See how",
      "How to fix it", "In your iPhone or iPad Settings, open Notifications, then chang64, and allow notifications.", "In your phone's Settings, open Notifications, then the list of apps, and allow chang64.",
      "In Chrome, open the ⋮ menu, then the site's permissions, and allow Notifications.", "Click the icon to the left of the address, then allow Notifications.", "Then come back here and turn the switch on."];
    const source = fs.readFileSync(path.join(__dirname, "..", "notifs.js"), "utf8");
    T("les quinze textes de la page sont bien ceux du code", CLES.every(k => source.includes(JSON.stringify(k))));
    /* Les deux explications posees ailleurs : le guide d'installation (webapp.js) et le « i » de la cadence (template.html). */
    const INSTALLER = "Be notified when it's your turn in a correspondence game: on iPhone and iPad, only the installed app can do that.";
    const CADENCE = "To be notified on your phone or computer when it's your turn, turn on the switch in Play, under “Your games in progress”: it appears as soon as you have a correspondence game.";
    T("les deux explications sont bien celles du code", fs.readFileSync(path.join(__dirname, "..", "webapp.js"), "utf8").includes(JSON.stringify(INSTALLER)) && fs.readFileSync(path.join(__dirname, "..", "template.html"), "utf8").includes(">" + CADENCE + "<"));
    CLES.push(INSTALLER, CADENCE);
    const manque = [];
    for (const l of CODES.filter(x => x !== "en")) {
      const page = fs.readFileSync(path.join(SITE, l, "index.html"), "utf8");
      for (const k of CLES) {
        const m = page.match(new RegExp(JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ':"((?:[^"\\\\]|\\\\.)*)"'));
        if (!m || !m[1] || m[1] === k || /^\s|\s$/.test(m[1])) manque.push(l + " : " + k);
        else if (/[  ][:;!?]$/.test(m[1]) === false && /\s[:;!?]/.test(m[1]) && l !== "fr") manque.push(l + " : espace avant ponctuation dans « " + m[1] + " »");
      }
    }
    T("traduits dans les 9 autres langues, servis dans chaque page", CODES.length === 10 && !manque.length, manque.slice(0, 6));
    /* Hors de la page depuis le 2026-12-02 : data/legaux-<langue>.json. */
    const sansService = CODES.filter(l => !/Google, Apple, Mozilla/.test(JSON.parse(fs.readFileSync(path.join(SITE, "data", "legaux-" + l + ".json"), "utf8")).privacy));
    T("la page Confidentialite dit ce qui est garde pour les notifications, dans les 10 langues", !sansService.length, sansService);
    const nv = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "nouveautes.json"), "utf8")).find(e => e.en[0] === "Know when it's your move");
    T("l'entree de nouveautes existe, dans les 10 langues, titre et texte", !!nv && CODES.every(l => Array.isArray(nv[l]) && nv[l].length === 2 && nv[l][0].length > 10 && nv[l][1].length > 80));
    // Devant toute entree plus ancienne (d'autres nouveautes du meme jour ou plus recentes peuvent passer devant).
    const tousNv = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "nouveautes.json"), "utf8"));
    const rangNv = nv ? tousNv.findIndex(e => e.en[0] === nv.en[0]) : -1;
    T("la nouveaute est en tete des nouveautes du jour", rangNv >= 0 && tousNv.slice(0, rangNv).every(e => e.d >= nv.d));
  }

  /* ===== 8. Rangement du code ===== */
  {
    const prog = require("./outils/page_langue.js");
    T("notifs.js voyage dans le fichier des fonctions des membres", /function notifsRendre\(/.test(prog.fichierProg("app-fonctions-membres")) && /notifsBascule/.test(prog.fichierProg("app-demarrage")));
    const corr = fs.readFileSync(path.join(__dirname, "..", "corr.js"), "utf8");
    T("corr.js ne porte que de petits appels vers notifs.js", (corr.match(/notifs[A-Z]\w+/g) || []).length <= 6 /* 2026-12-12 : + notifsDefisServeur (deux mentions) */ && !/PushManager|Notification\./.test(corr));
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL erreur inattendue  -> " + (e && e.stack || e)); console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL ==="); process.exit(1); });
