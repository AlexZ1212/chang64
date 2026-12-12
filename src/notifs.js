/* chang64 - notifications de la correspondance, cote page (2026-11-28)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Un membre peut demander a etre prevenu sur son appareil quand c'est a lui
 * de jouer dans une partie par correspondance (rappel avant la fin du delai,
 * invitation recue, partie finie). Le serveur des parties envoie
 * (worker-parties/notifs.js), le service worker affiche (sw.js, ecrit par
 * build_site.js) ; ce fichier-ci ne fait que proposer et abonner l'appareil.
 *
 * Decisions d'Alexandre (QCM du 28/11) :
 * - jamais demande d'office : la fenetre du navigateur ne s'ouvre que si le
 *   membre touche « Me prevenir » ou l'interrupteur ;
 * - une carte, une seule fois, apres son coup dans une partie par
 *   correspondance ; « Non merci » : on ne redemande plus ;
 * - l'interrupteur reste sous la liste « Tes parties en cours » ;
 * - sur iPhone sans l'application installee, les notifications n'existent
 *   pas : on l'explique et on mene au mode d'emploi de l'installation.
 *
 * Rien ne s'affiche tant que le serveur n'a pas donne sa cle publique
 * (notifsCle, appele avec la liste des parties) : sans les notifications en
 * place cote serveur, la page est exactement celle d'avant.
 *
 * Ce que l'appareil retient (localStorage, chang64:notifs) : le choix (oui ou
 * non), si la carte a deja ete montree, et le pseudo qui a choisi. Un autre
 * compte sur le meme appareil repart de zero.
 *
 * Rappel des tournois (2026-12-01, QCM d'Alexandre : reglages separes) : le
 * meme abonnement de l'appareil sert aussi au rappel (mes_tournois.js). Le
 * serveur sait, par appareil, si les avis de la correspondance sont voulus
 * (corr). rt : cet appareil s'est abonne pour le rappel. Eteindre l'un ne
 * retire l'abonnement que si l'autre n'en a plus besoin.
 *
 * Rappel de l'exercice du jour (2026-12-06, rappel_jour.js) : toujours le meme
 * abonnement. ej : le rappel est voulu sur cet appareil ; le serveur le sait
 * par appareil (jour), redit avec chaque abonnement.
 */
const NOTIFS_GARDE = "chang64:notifs";
let notifsServeur = "";       /* la cle publique du site ; vide = pas de notifications */
let notifsOccupe = false;
let notifsMessage = "";       /* dit sous l'interrupteur, apres un geste */
let notifsSuivi = false;      /* l'abonnement a ete remis d'accord avec le serveur */

function notifsPseudo() {
  try { if (cp && cp.pseudo) return cp.pseudo; } catch (e) {}
  try { const c = JSON.parse(localStorage.getItem("chang64:compte")); return c && typeof c.pseudo === "string" ? c.pseudo : ""; } catch (e) { return ""; }
}
/* Le choix fait sur cet appareil par le membre connecte : { v, carte, sync, sig }. */
function notifsChoix() {
  try {
    const o = JSON.parse(localStorage.getItem(NOTIFS_GARDE) || "{}");
    return o && typeof o === "object" && o.qui === notifsPseudo() ? o : {};
  } catch (e) { return {}; }
}
function notifsGarder(o) {
  o.qui = notifsPseudo();
  try { localStorage.setItem(NOTIFS_GARDE, JSON.stringify(o)); } catch (e) {}
}
function notifsSait() {
  try { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; } catch (e) { return false; }
}
function notifsIosSansApp() {
  return typeof appPlateforme === "function" && appPlateforme() === "ios" && !(typeof estDejaInstallee === "function" && estDejaInstallee());
}
/* "non" : rien a montrer ; "ios" : expliquer l'installation ; "bloque" : le
   membre a refuse dans son navigateur ; "pret". */
function notifsCas() {
  if (!notifsServeur || !(typeof estMembre === "function" && estMembre())) return "non";
  if (notifsIosSansApp()) return "ios";
  if (!notifsSait()) return "non";
  return Notification.permission === "denied" ? "bloque" : "pret";
}
function notifsAllumees() {
  return notifsCas() === "pret" && Notification.permission === "granted" && notifsChoix().v === "oui";
}

/* ---------- L'abonnement de l'appareil ---------- */
function notifsOctets(cle) {
  const b = atob(cle.replace(/-/g, "+").replace(/_/g, "/")), o = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
  return o;
}
function notifsTexte(octets) {
  let s = "";
  for (const o of new Uint8Array(octets)) s += String.fromCharCode(o);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/* Le service worker, ou rien au bout de quatre secondes (il n'y en a pas hors https). */
function notifsService() {
  return Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 4000))]);
}
/* L'abonnement de cet appareil ; pris avec une autre cle (cle du site
   changee), il est refait. creer : en prendre un s'il n'y en a pas. */
async function notifsAbonnement(creer) {
  const reg = await notifsService();
  if (!reg || !reg.pushManager) return null;
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options && sub.options.applicationServerKey && notifsTexte(sub.options.applicationServerKey) !== notifsServeur) {
    try { await sub.unsubscribe(); } catch (e) {}
    sub = null;
  }
  if (!sub && creer) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: notifsOctets(notifsServeur) });
  return sub;
}
function notifsFuseau() { return -new Date().getTimezoneOffset(); }
/* corr : les avis de la correspondance sont voulus sur cet appareil (1) ou non (0). */
async function notifsEnvoyer(sub, corr) {
  const j = sub.toJSON ? sub.toJSON() : {};
  if (!j.endpoint || !j.keys) return false;
  if (corr === undefined) corr = notifsChoix().v === "oui" ? 1 : 0;
  const a = { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, langue: LANG, fuseau: notifsFuseau(), corr: corr, jour: notifsChoix().ej ? 1 : 0 };
  /* Defis et invitations en direct (2026-12-12, notifs_reglages.js). */
  const df = typeof notifsDefisChamp === "function" ? notifsDefisChamp() : undefined;
  if (df !== undefined) a.defis = df;
  const r = await directPoster("notifs", { abonner: a });
  return !!(r && r.ok);
}
/* Le membre le demande : c'est ici, et seulement ici, que le navigateur pose
   sa question. */
async function notifsActiver() {
  if (notifsOccupe || notifsCas() !== "pret") return false;
  notifsOccupe = true; notifsMessage = "";
  let fait = false;
  try {
    let p = Notification.permission;
    if (p === "default") p = await new Promise(r => { const x = Notification.requestPermission(r); if (x && x.then) x.then(r, () => r("default")); });
    if (p === "granted") {
      const sub = await notifsAbonnement(true);
      if (!sub || !(await notifsEnvoyer(sub, 1))) throw new Error("abonnement");
      const o = notifsChoix();
      o.v = "oui"; o.carte = 1;
      notifsSuivi = true;   /* le serveur vient de le recevoir */
      notifsGarder(o);
      fait = true;
    } else if (p === "denied") { const o = notifsChoix(); o.carte = 1; notifsGarder(o); }
  } catch (e) { notifsMessage = t("Notifications could not be turned on. Try again later."); }
  notifsOccupe = false;
  notifsRendre();
  return fait;
}
async function notifsCouper() {
  if (notifsOccupe) return;
  notifsOccupe = true; notifsMessage = "";
  try {
    const sub = await notifsAbonnement(false);
    /* L'appareil sert encore au rappel des tournois ou a celui de l'exercice du jour : il reste abonne, sans les avis de la correspondance. */
    if (sub && (notifsChoix().rt || notifsChoix().ej || (typeof notifsBesoinAutre === "function" && notifsBesoinAutre("corr")))) await notifsEnvoyer(sub, 0);
    else if (sub) { await directPoster("notifs", { retirer: sub.endpoint }); try { await sub.unsubscribe(); } catch (e) {} }
  } catch (e) {}
  const o = notifsChoix();
  o.v = "non"; o.carte = 1;
  notifsGarder(o);
  notifsOccupe = false;
  notifsRendre();
}
/* A chaque visite d'un membre qui a dit oui : l'abonnement existe toujours
   (sinon il est repris, sans rien demander puisque la permission est donnee)
   et le serveur le connait avec la bonne langue, la bonne heure et la
   session en cours (apres une reconnexion, l'ancienne session ne vaut plus :
   la page ne peut pas le savoir, elle redit donc l'abonnement une fois par
   chargement). Le serveur n'ecrit que si quelque chose a change. */
async function notifsSuivre() {
  if (notifsSuivi || notifsOccupe || !(notifsAllumees() || notifsRappelAllume() || (typeof rjAllume === "function" && rjAllume()) || (typeof notifsDefisAllume === "function" && notifsDefisAllume()))) return;
  notifsSuivi = true;
  try {
    const sub = await notifsAbonnement(true);
    if (!sub) return;
    await notifsEnvoyer(sub);
  } catch (e) {}
}

/* ---------- Le rappel des tournois (2026-12-01, mes_tournois.js) ---------- */
function notifsRappelAllume() {
  return notifsCas() === "pret" && Notification.permission === "granted" && !!notifsChoix().rt;
}
/* oui : abonner l'appareil pour le rappel (la fenetre du navigateur ne s'ouvre
   qu'ici, apres un geste du membre) ; non : il n'en a plus besoin, et
   l'abonnement part si la correspondance n'en veut pas non plus. Rend vrai
   si l'appareil est pret. */
async function notifsRappelAppareil(oui) {
  if (notifsOccupe) return false;
  notifsOccupe = true;
  let fait = false;
  try {
    if (oui) {
      if (notifsCas() !== "pret") throw new Error("cas");
      let p = Notification.permission;
      if (p === "default") p = await new Promise(r => { const x = Notification.requestPermission(r); if (x && x.then) x.then(r, () => r("default")); });
      if (p === "granted") {
        const sub = await notifsAbonnement(true);
        if (!sub || !(await notifsEnvoyer(sub))) throw new Error("abonnement");
        const o = notifsChoix(); o.rt = 1; notifsGarder(o);
        notifsSuivi = true;
        fait = true;
      }
    } else {
      const o = notifsChoix(); o.rt = 0; notifsGarder(o);
      if (o.v !== "oui" && !o.ej && !(typeof notifsBesoinAutre === "function" && notifsBesoinAutre("rt"))) {
        const sub = await notifsAbonnement(false);
        if (sub) { await directPoster("notifs", { retirer: sub.endpoint }); try { await sub.unsubscribe(); } catch (e) {} }
      }
      fait = true;
    }
  } catch (e) {}
  notifsOccupe = false;
  return fait;
}

/* ---------- L'interrupteur, sous la liste des parties ---------- */
function notifsRendre() {
  const ligne = $("notifsLigne");
  if (ligne) {
    const cas = notifsCas(), parties = typeof corrParties !== "undefined" && corrParties.length > 0;
    ligne.classList.toggle("hide", cas === "non" || !parties);
    const b = $("notifsBascule"), note = $("notifsNote"), ios = $("notifsIos");
    if (b && note && ios) {
      const on = notifsAllumees();
      b.classList.toggle("hide", cas === "ios");
      ios.classList.toggle("hide", cas !== "ios");
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.disabled = notifsOccupe;
      const tx = $("notifsBasculeTexte"); if (tx) tx.textContent = t("Notify me when it's my turn");
      if (cas === "ios") { $("notifsIosTexte").textContent = t("On iPhone and iPad, install chang64 to be notified when it's your turn."); $("notifsIosVoir").textContent = t("See how"); }
      const dit = cas === "bloque" ? t("Notifications are blocked for chang64 in your browser settings.") : notifsMessage || (on ? t("On this device, never between 10 pm and 8 am.") : "");
      note.textContent = dit;
      note.classList.toggle("hide", !dit || cas === "ios");
      notifsAide(cas === "bloque");
    }
  }
  notifsCarte();
  /* Le rappel de l'exercice du jour suit les memes cas (rappel_jour.js). */
  if (typeof rjRendre === "function") rjRendre();
  /* Les reglages des Preferences aussi (notifs_reglages.js). */
  if (typeof nrPrefsRendre === "function") nrPrefsRendre();
}
/* Notifications refusees : la marche a suivre pour cet appareil, repliee
   sous « Comment faire » (chemins relus le 29/11 dans l'aide d'Apple et de
   Chrome ; quand l'intitule varie d'une version a l'autre, on reste general). */
function notifsAideEtapes() {
  const p = typeof appPlateforme === "function" ? appPlateforme() : "ordi";
  if (p === "ios") return "In your iPhone or iPad Settings, open Notifications, then chang64, and allow notifications.";
  if (p === "android") return typeof estDejaInstallee === "function" && estDejaInstallee()
    ? "In your phone's Settings, open Notifications, then the list of apps, and allow chang64."
    : "In Chrome, open the ⋮ menu, then the site's permissions, and allow Notifications.";
  return "Click the icon to the left of the address, then allow Notifications.";
}
function notifsAide(montrer) {
  const d = $("notifsAide"); if (!d) return;
  d.classList.toggle("hide", !montrer);
  if (!montrer) { d.open = false; return; }
  $("notifsAideTitre").textContent = t("How to fix it");
  $("notifsAideTexte").textContent = t(notifsAideEtapes()) + " " + t("Then come back here and turn the switch on.");
}
/* ---------- La carte, une fois, apres son coup ---------- */
function notifsCarteDue() {
  try {
    if (typeof directE === "undefined" || !directE || !directId || !directEstCorr()) return "";
    const e = directE, trait = e.coups.length % 2 ? "n" : "b";
    if ((e.phase !== "debut" && e.phase !== "jeu") || trait === e.moi || e.coups.length < (e.moi === "b" ? 1 : 2)) return "";
    if (notifsChoix().carte || notifsOccupe) return "";
    const cas = notifsCas();
    if (cas === "ios") return "ios";
    return cas === "pret" && Notification.permission === "default" ? "pret" : "";
  } catch (x) { return ""; }
}
function notifsCarte() {
  const c = $("notifsCarte"); if (!c) return;
  const due = notifsCarteDue();
  /* Une seule fois : la carte vue puis laissee sans reponse (le membre a
     quitte la partie) ne revient pas ; l'interrupteur reste dans la liste. */
  if (!due && c.dataset.cas && !(typeof directId !== "undefined" && directId)) { const o = notifsChoix(); if (!o.carte) { o.carte = 1; notifsGarder(o); } }
  if (c.dataset.cas === due) return;
  c.dataset.cas = due;
  c.classList.toggle("hide", !due);
  if (!due) { c.textContent = ""; return; }
  poserHtml(c, "<b>" + echapper(t(due === "ios" ? "On iPhone and iPad, install chang64 to be notified when it's your turn." : "Do you want to be notified when it's your turn?")) + "</b>" +
    (due === "ios" ? "" : "<span>" + echapper(t("On this device, never between 10 pm and 8 am.")) + "</span>") +
    '<span class="notifs-boutons"><button type="button" class="btn primary" data-notifs="' + (due === "ios" ? "voir" : "oui") + '">' + echapper(t(due === "ios" ? "See how" : "Notify me")) +
    '</button><button type="button" class="btn" data-notifs="non">' + echapper(t("No thanks")) + "</button></span>");
}
function notifsInstaller() {
  if (typeof menuOuvrir === "function" && typeof menuVue === "function") { menuOuvrir(); menuVue("app"); }
}

/* ---------- Appels venus du reste de la page ---------- */
/* Avec la liste des parties : la cle publique du site (ou rien). */
function notifsCle(cle) {
  const v = typeof cle === "string" && /^[A-Za-z0-9_-]{80,100}$/.test(cle) ? cle : "";
  if (v === notifsServeur) { if (v) notifsSuivre(); return; }
  notifsServeur = v;
  notifsRendre();
  if (v) notifsSuivre();
}
/* Un etat de partie vient d'arriver a l'ecran : la carte suit, et les
   notifications de cette partie encore affichees sur l'appareil s'effacent. */
function notifsPartie(e) {
  notifsCarte();
  try {
    if (!e || !e.id || !notifsSait() || Notification.permission !== "granted") return;
    notifsService().then(reg => reg && reg.getNotifications ? reg.getNotifications({ tag: "c64-" + e.id }) : []).then(l => { for (const n of l || []) n.close(); }).catch(() => {});
  } catch (x) {}
}
/* Un toucher sur une notification, page deja ouverte (message du service worker). */
function notifsToucher(d) {
  if (!d || d.c64 !== "notif") return;
  /* Le rappel des tournois : l'arene (tournoi.js). */
  if (d.g === "tournoi") { if (typeof tnAllerAuTournoi === "function") tnAllerAuTournoi(); return; }
  /* Le rappel de l'exercice du jour : l'exercice du jour. */
  if (d.g === "jour") { try { setMode("puzzles", { daily: true }); if (typeof goTop === "function") goTop(); } catch (x) {} return; }
  /* Un defi lance ou releve (2026-12-12) : les duels entre membres. */
  if (d.g === "defi" || d.g === "defiFini") { try { if (typeof cpdCharger === "function") cpdCharger(true); menuOuvrir(); menuVue("defisMembres"); } catch (x) {} return; }
  /* Une invitation en direct : l'onglet Jouer, ou l'invitation s'affiche. */
  if (d.g === "direct") { try { setMode("jouer"); if (typeof directGuetter === "function") directGuetter(); if (typeof goTop === "function") goTop(); } catch (x) {} return; }
  try {
    if (typeof corrEnPartie === "function" && corrEnPartie()) { if (typeof corrActualiser === "function") corrActualiser(); return; }
    if (typeof d.id === "string" && /^[a-z2-9]{12}$/.test(d.id) && d.g !== "invite" && typeof corrOuvrir === "function") corrOuvrir(d.id);
    else { setMode("jouer"); if (typeof corrActualiser === "function") corrActualiser(); if (typeof goTop === "function") goTop(); }
  } catch (x) {}
}

if (typeof DIRECT_OUVERT !== "undefined" && DIRECT_OUVERT && document.getElementById("notifsLigne")) {
  $("notifsBascule").addEventListener("click", () => {
    if (notifsCas() === "bloque") { notifsRendre(); return; }
    if (notifsAllumees()) notifsCouper(); else notifsActiver();
  });
  $("notifsIosVoir").addEventListener("click", notifsInstaller);
  if ($("notifsCarte")) $("notifsCarte").addEventListener("click", e => {
    const b = e.target.closest("button[data-notifs]"); if (!b) return;
    const quoi = b.dataset.notifs;
    if (quoi === "oui") { notifsActiver(); return; }
    const o = notifsChoix();
    o.carte = 1; if (quoi === "non") o.v = "non";
    notifsGarder(o);
    notifsCarte();
    if (quoi === "voir") notifsInstaller();
  });
  try { if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => notifsToucher(e.data)); } catch (e) {}
  /* La page se cache ou revient : le serveur le sait, pour prevenir celui
     qui a laisse la partie ouverte derriere une autre application. */
  document.addEventListener("visibilitychange", () => {
    try { if (directF && directF.loin) directF.loin(document.hidden); } catch (e) {}
    /* Revenu des reglages : l'autorisation a peut-etre change. */
    if (!document.hidden) notifsRendre();
  });
  /* Notification touchee, application fermee : elle s'ouvre sur #parties
     (ou #tournoi pour le rappel des tournois). */
  const versParties = () => {
    if (location.hash !== "#parties" && location.hash !== "#tournoi") return;
    const tournoi = location.hash === "#tournoi";
    try { window.history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (tournoi && typeof tnAllerAuTournoi === "function") { tnAllerAuTournoi(); return; }
    setMode("jouer"); if (typeof goTop === "function") goTop();
  };
  if (document.readyState === "complete") setTimeout(versParties, 0);
  else window.addEventListener("load", () => setTimeout(versParties, 0));
}
