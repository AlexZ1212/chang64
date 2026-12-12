/* chang64 - rappel de l'exercice du jour, cote page (2026-12-06, chantier 12)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Un membre peut demander, sur cet appareil, un avis le soir quand son
 * exercice du jour n'est pas fait. Le serveur des parties envoie
 * (worker-parties/jour.js) ; l'abonnement de l'appareil est celui des autres
 * notifications (notifs.js) ; ce fichier-ci ne fait que proposer.
 *
 * Decisions d'Alexandre (QCM du 06/12) :
 * - un seul avis, a 19 h a l'heure de l'appareil, seulement si l'exercice du
 *   jour n'est pas fait ;
 * - une carte, une seule fois, apres un exercice du jour reussi, et un
 *   interrupteur sous le calendrier de l'exercice du jour ;
 * - membres seulement ; sans compte, une ligne invite a en creer un.
 *
 * Jamais demande d'office : la fenetre du navigateur ne s'ouvre que si le
 * membre touche « Me prevenir » ou l'interrupteur. Rien ne s'affiche pour un
 * membre tant que le serveur n'a pas dit qu'il sait faire (rjServeur, appele
 * avec la liste des parties).
 *
 * Ce que l'appareil retient, avec les autres choix (chang64:notifs) :
 * ej : le rappel est voulu ici ; ejc : la carte a deja ete montree.
 *
 * La carte et la ligne sont posees par ce fichier, pas ecrites dans la page :
 * les dix pages ne grossissent pas. Aucun style neuf : ce sont ceux de la
 * carte et de l'interrupteur de la correspondance.
 */
let rjPropose = false;        /* le serveur sait envoyer ce rappel */
let rjOccupe = false;
let rjMessage = "";           /* dit sous l'interrupteur, apres un geste */

function rjAllume() {
  try { return rjPropose && notifsCas() === "pret" && Notification.permission === "granted" && !!notifsChoix().ej; } catch (e) { return false; }
}
/* "non" : rien a montrer ; "compte" : inviter a creer un compte ; "ios" :
   expliquer l'installation ; "bloque" ; "pret". */
function rjCas() {
  if (!(typeof estMembre === "function" && estMembre())) return notifsSait() || notifsIosSansApp() ? "compte" : "non";
  return rjPropose ? notifsCas() : "non";
}
function rjDemander() {
  return new Promise(r => { const x = Notification.requestPermission(r); if (x && x.then) x.then(r, () => r("default")); });
}
/* Le membre le demande : c'est ici, et seulement ici, que le navigateur pose
   sa question (sauf s'il a deja dit oui pour une autre notification). */
async function rjActiver() {
  if (rjOccupe || notifsOccupe || rjCas() !== "pret") return false;
  rjOccupe = true; rjMessage = "";
  let fait = false;
  try {
    let p = Notification.permission;
    if (p === "default") p = await rjDemander();
    if (p === "granted") {
      const sub = await notifsAbonnement(true);
      let o = notifsChoix(); o.ej = 1; o.ejc = 1; notifsGarder(o);
      if (!sub || !(await notifsEnvoyer(sub))) { o = notifsChoix(); o.ej = 0; notifsGarder(o); throw new Error("abonnement"); }
      notifsSuivi = true;   /* le serveur vient de le recevoir */
      fait = true;
    } else if (p === "denied") { const o = notifsChoix(); o.ejc = 1; notifsGarder(o); }
  } catch (e) { rjMessage = t("Notifications could not be turned on. Try again later."); }
  rjOccupe = false;
  rjRendre();
  return fait;
}
/* L'appareil reste abonne si la correspondance ou le rappel des tournois en
   ont encore besoin ; sinon l'abonnement part. */
async function rjCouper() {
  if (rjOccupe || notifsOccupe) return;
  rjOccupe = true; rjMessage = "";
  const o = notifsChoix(); o.ej = 0; o.ejc = 1; notifsGarder(o);
  try {
    const sub = await notifsAbonnement(false);
    if (sub && (o.v === "oui" || o.rt || (typeof notifsBesoinAutre === "function" && notifsBesoinAutre("ej")))) await notifsEnvoyer(sub);
    else if (sub) { await directPoster("notifs", { retirer: sub.endpoint }); try { await sub.unsubscribe(); } catch (e) {} }
  } catch (e) {}
  rjOccupe = false;
  rjRendre();
}

/* ---------- L'interrupteur, sous le calendrier ---------- */
function rjRendre() {
  const ligne = $("rjLigne");
  if (ligne) {
    const cas = rjCas(), on = rjAllume();
    ligne.classList.toggle("hide", cas === "non");
    const b = $("rjBascule"), note = $("rjNote"), autre = $("rjAutre"), aide = $("rjAide");
    b.classList.toggle("hide", cas === "ios" || cas === "compte" || cas === "non");
    b.setAttribute("aria-checked", on ? "true" : "false");
    b.disabled = rjOccupe;
    $("rjBasculeTexte").textContent = t("Remind me of the puzzle of the day");
    autre.classList.toggle("hide", cas !== "ios" && cas !== "compte");
    if (cas === "ios") { $("rjAutreTexte").textContent = t("On iPhone and iPad, install chang64 to get a reminder for the puzzle of the day."); $("rjAutreVoir").textContent = t("See how"); }
    if (cas === "compte") { $("rjAutreTexte").textContent = t("Create an account to get a reminder in the evening."); $("rjAutreVoir").textContent = t("Create an account"); }
    const dit = cas === "bloque" ? t("Notifications are blocked for chang64 in your browser settings.") : cas !== "pret" ? "" : rjMessage || (on ? t("On this device, at 7 pm, only if you haven't solved it yet.") : "");
    note.textContent = dit;
    note.classList.toggle("hide", !dit);
    aide.classList.toggle("hide", cas !== "bloque");
    if (cas !== "bloque") aide.open = false;
    else { $("rjAideTitre").textContent = t("How to fix it"); $("rjAideTexte").textContent = t(notifsAideEtapes()) + " " + t("Then come back here and turn the switch on."); }
  }
  rjCarte();
  if (typeof nrPrefsRendre === "function") nrPrefsRendre();
}

/* ---------- La carte, une fois, apres un exercice du jour reussi ---------- */
let rjCarteVoulue = false;    /* l'exercice du jour vient d'etre reussi sous ses yeux */
function rjCarteDue() {
  try {
    if (!rjCarteVoulue || rjOccupe) return "";
    const o = notifsChoix();
    if (o.ej) return "";
    const cas = rjCas();
    return cas === "ios" || cas === "pret" ? cas : "";
  } catch (e) { return ""; }
}
function rjCarte() {
  const c = $("rjCarte"); if (!c) return;
  const due = rjCarteDue();
  if (c.dataset.cas === due) return;
  c.dataset.cas = due;
  c.classList.toggle("hide", !due);
  if (!due) { c.textContent = ""; return; }
  poserHtml(c, "<b>" + echapper(t(due === "ios" ? "On iPhone and iPad, install chang64 to get a reminder for the puzzle of the day." : "Do you want a reminder for the puzzle of the day?")) + "</b>" +
    (due === "ios" ? "" : "<span>" + echapper(t("One notification in the evening, only if you haven't solved it yet.")) + "</span>") +
    '<span class="notifs-boutons"><button type="button" class="btn primary" data-rj="' + (due === "ios" ? "voir" : "oui") + '">' + echapper(t(due === "ios" ? "See how" : "Notify me")) +
    '</button><button type="button" class="btn" data-rj="non">' + echapper(t("No thanks")) + "</button></span>");
}
/* L'exercice du jour d'aujourd'hui vient d'etre reussi (pas un jour rattrape).
   Une seule fois : la carte montree est notee tout de suite ; laissee sans
   reponse, elle ne reviendra pas, l'interrupteur reste sous le calendrier. */
function rjExerciceFini(reussi) {
  try {
    if (!reussi || typeof puzzle === "undefined" || !puzzle || !puzzle.daily || puzzle.dailyCatchupKey) return;
    if (rjCas() === "non" || rjCas() === "compte" || rjCas() === "bloque") return;
    const o = notifsChoix();
    if (o.ej || o.ejc) return;
    rjCarteVoulue = true;
    rjCarte();
    if ($("rjCarte") && $("rjCarte").dataset.cas) { o.ejc = 1; notifsGarder(o); }
  } catch (e) {}
}

/* ---------- Appels venus du reste de la page ---------- */
/* Avec la liste des parties : le serveur sait-il envoyer ce rappel ? */
function rjServeur(v) {
  v = !!v;
  if (v === rjPropose) return;
  rjPropose = v;
  rjRendre();
  if (v && typeof notifsSuivre === "function") notifsSuivre();
}
/* Les deux blocs, poses une fois : la ligne a la fin du volet de l'exercice
   du jour (sous le calendrier), la carte a la fin du bloc montre apres un
   exercice du jour reussi. */
function rjInstaller() {
  const volet = $("solveDailySidebar"), bloc = $("dailyChallengeBlock");
  if (!volet || $("rjLigne")) return;
  const ligne = document.createElement("div");
  ligne.className = "notifs-ligne hide"; ligne.id = "rjLigne";
  poserHtml(ligne, '<button type="button" class="adapte" id="rjBascule" role="switch" aria-checked="false" aria-describedby="rjNote"><span class="adapte-pastille" aria-hidden="true"></span><span class="adapte-texte" id="rjBasculeTexte"></span></button>' +
    '<p class="notifs-ios hide" id="rjAutre"><span id="rjAutreTexte"></span> <button type="button" class="linkbtn" id="rjAutreVoir"></button></p>' +
    '<p class="note hide" id="rjNote" role="status"></p>' +
    '<details class="notifs-aide hide" id="rjAide"><summary id="rjAideTitre"></summary><p id="rjAideTexte"></p></details>');
  volet.appendChild(ligne);
  $("rjBascule").addEventListener("click", () => {
    if (rjCas() === "bloque") { rjRendre(); return; }
    if (rjAllume()) rjCouper(); else rjActiver();
  });
  $("rjAutreVoir").addEventListener("click", () => {
    if (rjCas() === "compte") { if (typeof menuOuvrir === "function" && typeof menuVue === "function") { menuOuvrir(); menuVue("compte"); } }
    else notifsInstaller();
  });
  if (bloc) {
    const carte = document.createElement("div");
    carte.className = "notifs-carte hide"; carte.id = "rjCarte"; carte.setAttribute("role", "group");
    bloc.appendChild(carte);
    carte.addEventListener("click", e => {
      const b = e.target.closest("button[data-rj]"); if (!b) return;
      const quoi = b.dataset.rj;
      rjCarteVoulue = false;
      if (quoi === "oui") { rjActiver(); return; }
      rjCarte();
      if (quoi === "voir") notifsInstaller();
    });
  }
  rjRendre();
}

if (typeof DIRECT_OUVERT !== "undefined" && DIRECT_OUVERT && document.getElementById("solveDailySidebar")) {
  rjInstaller();
  if (typeof abonner === "function") abonner("exercice:fini", "rappel_jour", e => { rjExerciceFini(e.args[0]); });
}
