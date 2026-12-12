/* chang64 - notifications par type, defis notifies, liste « A faire » (2026-12-12)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Choix « A partout » d'Alexandre (12/12) :
 * A. Prevenir des defis et de leurs resultats : un membre lance un duel
 *    (d'exercices, de Chang Sprint, de Coordonnees), l'autre est prevenu ;
 *    il le releve, celui qui l'a lance est prevenu. Une invitation a une
 *    partie en direct previent aussi. Le serveur envoie
 *    (worker-parties/notifs.js) ; la page sonne au bon moment (notifsAvis)
 *    parce que le serveur du compte, qui garde les defis, n'a pas de lien
 *    vers celui des parties.
 * B. Les choses a faire en un endroit : le carre de notification (corr.js,
 *    en bas a droite depuis le 22/11) compte aussi les defis a relever et les
 *    reponses pas encore vues ; un appui ouvre la liste « A faire ».
 * C. Un reglage par type dans les Preferences : correspondance, defis et
 *    invitations en direct, exercice du jour, tournois du week-end.
 *
 * Meme regles que le reste des notifications (notifs.js) : jamais demande
 * d'office, rien la nuit (22 h - 8 h, heure de l'appareil), rien tant que
 * le serveur n'a pas dit qu'il sait faire (notifsDefisServeur, appele avec
 * la liste des parties). Ce que l'appareil retient, avec les autres choix
 * (chang64:notifs) : df, les defis et invitations sont voulus ici (1) ou non
 * (0). Un appareil qui avait deja les avis de la correspondance les garde
 * aussi pour les defis : c'est le meme geste, « previens-moi ».
 *
 * La section des Preferences et la liste sont posees par ce fichier : les
 * dix pages ne grossissent pas.
 */
let notifsDefisPropose = false;   /* le serveur sait envoyer ces avis */
let nrOccupe = false;
let nrMessage = "";               /* dit sous les interrupteurs, apres un geste */

/* ---------- L'etat ---------- */
function notifsDefisServeur(v) {
  const a = !!v;
  if (a === notifsDefisPropose) return;
  notifsDefisPropose = a;
  /* Le premier passage fixe le choix de l'appareil : il suit la
     correspondance, puis vit sa vie. */
  if (a) { const o = notifsChoix(); if (o.df === undefined && notifsPseudo()) { o.df = o.v === "oui" ? 1 : 0; notifsGarder(o); } }
  nrRendre();
}
function notifsDefisVoulus() { return notifsChoix().df === 1; }
function notifsDefisAllume() {
  try { return notifsDefisPropose && notifsCas() === "pret" && Notification.permission === "granted" && notifsDefisVoulus(); } catch (e) { return false; }
}
/* Ce que l'abonnement dit au serveur pour les defis (notifsEnvoyer) : rien
   tant que le serveur ne sait pas faire (il refuserait l'abonnement). */
function notifsDefisChamp() { return notifsDefisPropose ? (notifsDefisVoulus() ? 1 : 0) : undefined; }
/* Un autre avis que celui-ci a-t-il encore besoin de l'abonnement ? */
function notifsBesoinAutre(sauf) {
  const o = notifsChoix();
  return (sauf !== "corr" && o.v === "oui") || (sauf !== "rt" && !!o.rt) || (sauf !== "ej" && !!o.ej) || (sauf !== "df" && notifsDefisPropose && o.df === 1);
}

/* ---------- La page sonne (route notifs, avis) ---------- */
function notifsAvis(avis, id) {
  try { if (Number.isInteger(id) && id > 0 && typeof directPoster === "function") directPoster("notifs", { avis, id }); } catch (e) {}
}

/* ---------- Allumer, couper ---------- */
async function notifsDefisActiver() {
  if (nrOccupe || notifsOccupe || !notifsDefisPropose || notifsCas() !== "pret") return false;
  nrOccupe = true; nrMessage = ""; nrRendre();
  let fait = false;
  try {
    let p = Notification.permission;
    if (p === "default") p = await new Promise(r => { const x = Notification.requestPermission(r); if (x && x.then) x.then(r, () => r("default")); });
    if (p === "granted") {
      let o = notifsChoix(); o.df = 1; notifsGarder(o);
      const sub = await notifsAbonnement(true);
      if (!sub || !(await notifsEnvoyer(sub))) { o = notifsChoix(); o.df = 0; notifsGarder(o); throw new Error("abonnement"); }
      notifsSuivi = true;
      fait = true;
    }
  } catch (e) { nrMessage = t("Notifications could not be turned on. Try again later."); }
  nrOccupe = false;
  nrRendre();
  return fait;
}
async function notifsDefisCouper() {
  if (nrOccupe || notifsOccupe) return;
  nrOccupe = true; nrMessage = ""; nrRendre();
  const o = notifsChoix(); o.df = 0; notifsGarder(o);
  try {
    const sub = await notifsAbonnement(false);
    if (sub && notifsBesoinAutre("df")) await notifsEnvoyer(sub);
    else if (sub) { await directPoster("notifs", { retirer: sub.endpoint }); try { await sub.unsubscribe(); } catch (e) {} }
  } catch (e) {}
  nrOccupe = false;
  nrRendre();
}

/* ---------- C. La section des Preferences ---------- */
function nrE(s, v) { return echapper(t(s, v)); }
function nrBascule(quoi, on, texte, occupe) {
  return '<button type="button" class="adapte cp-prive" role="switch" data-nr="' + quoi + '" aria-checked="' + (on ? "true" : "false") + '"' + (occupe ? " disabled" : "") +
    '><span class="adapte-pastille" aria-hidden="true"></span><span class="adapte-texte">' + nrE(texte) + "</span></button>";
}
function nrTournoisVisibles() { const l = $("menuTournoisLigne"); return !!(l && !l.hidden); }
function nrPrefsHtml() {
  const cas = notifsCas();
  let h = '<div class="eyebrow" id="nrTitre">' + nrE("Notifications") + "</div>";
  if (cas === "ios") return h + '<p class="note" style="margin-top:0">' + nrE("On iPhone and iPad, install chang64 to be notified.") + '</p><div class="cpd-boutons"><button type="button" class="btn" data-nr="installer">' + nrE("See how") + "</button></div>";
  h += '<p class="note" style="margin-top:0;margin-bottom:10px">' + nrE("A notification on this device, never between 10 pm and 8 am. You can remove it at any time.") + "</p>";
  if (cas === "bloque") return h + '<p class="note">' + nrE("Notifications are blocked for chang64 in your browser settings.") + " " + echapper(t(notifsAideEtapes())) + "</p>";
  const occupe = nrOccupe || notifsOccupe;
  h += '<div class="nr-bascules">' + nrBascule("corr", notifsAllumees(), "When it's my turn in a correspondence game", occupe);
  if (notifsDefisPropose) h += nrBascule("df", notifsDefisAllume(), "Duels and live invitations from members", occupe);
  if (typeof rjPropose !== "undefined" && rjPropose) h += nrBascule("ej", typeof rjAllume === "function" && rjAllume(), "Remind me of the puzzle of the day", occupe || (typeof rjOccupe !== "undefined" && rjOccupe));
  h += "</div>";
  /* Les tournois se reglent jour par jour (samedi, dimanche) dans leur
     ecran : un lien y mene, sans doubler le reglage. */
  if (nrTournoisVisibles()) h += '<button type="button" class="linkbtn nr-lien" data-nr="tournois">' + nrE("Weekend tournaments") + ' <span aria-hidden="true">›</span></button>';
  if (nrMessage) h += '<p class="cp-msg" role="status">' + echapper(nrMessage) + "</p>";
  return h;
}
function nrPrefsRendre() {
  const pane = $("pane-prefs"); if (!pane) return;
  let z = $("nrPrefs");
  const voir = notifsCas() !== "non";
  if (!z) {
    if (!voir) return;
    /* Apres les sons, avant la ligne qui ouvre l'accessibilite. */
    const son = $("segSon"), champ = son && son.closest(".field");
    if (!champ) return;
    z = document.createElement("div");
    z.className = "field"; z.id = "nrPrefs";
    champ.after(z);
    z.addEventListener("click", nrPrefsGeste);
  }
  z.hidden = !voir;
  if (voir) poserHtml(z, nrPrefsHtml());
}
async function nrPrefsGeste(e) {
  const b = e.target.closest("[data-nr]"); if (!b || b.disabled) return;
  const quoi = b.dataset.nr, on = b.getAttribute("aria-checked") === "true";
  if (quoi === "installer") { if (typeof notifsInstaller === "function") notifsInstaller(); return; }
  if (quoi === "tournois") {
    if (typeof TN !== "undefined" && TN) TN.rappelOuvrir = true;
    if (typeof menuOuvrir === "function") { menuOuvrir(); menuVue("tournois"); }
    return;
  }
  nrMessage = "";
  if (quoi === "corr") { if (on) await notifsCouper(); else await notifsActiver(); }
  else if (quoi === "df") { if (on) await notifsDefisCouper(); else await notifsDefisActiver(); }
  else if (quoi === "ej") { if (on) await rjCouper(); else await rjActiver(); }
  nrRendre();
}

/* ---------- A. Apres un defi envoye : « Me prevenir de sa reponse » ---------- */
function nrApresDefi(msg) {
  try {
    if (!msg || !notifsDefisPropose || notifsCas() !== "pret" || notifsDefisAllume() || Notification.permission === "denied") return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "linkbtn cp-lien nr-apres"; b.textContent = t("Notify me when they answer");
    b.addEventListener("click", async () => {
      b.disabled = true;
      const ok = await notifsDefisActiver();
      if (ok) b.remove(); else b.disabled = false;
    });
    msg.append(" ", b);
  } catch (e) {}
}

/* ---------- B. La liste « A faire » ---------- */
function nrDefisRecus() {
  if (typeof cpdListe === "undefined" || !cpdListe || typeof cp === "undefined" || !cp) return [];
  return cpListe(cpdListe.recus).filter(x => x.r2 === null);
}
function nrDefisReleves() {
  if (typeof cpdListe === "undefined" || !cpdListe || typeof cp === "undefined" || !cp) return [];
  const vus = typeof cpdVus === "function" ? cpdVus() : [];
  return cpListe(cpdListe.envoyes).filter(x => x.r2 !== null && !vus.includes(x.id));
}
/* Le nombre que montre le carre : parties qui attendent et defis. */
function nrNombreDefis() { return nrDefisRecus().length + nrDefisReleves().length; }
function nrSorte(exos) {
  const x = String(exos || "");
  return x[0] === "s" ? "Chang Sprint" : x[0] === "c" ? t("Coordinates") : t("Puzzle duel");
}
function nrLignes() {
  const l = [];
  const parties = typeof corrParties !== "undefined" ? corrParties.filter(corrATraiter) : [];
  const rang = x => (x.s === "jeu" ? 0 : x.s === "invite" ? 1 : 2);
  for (const x of parties.slice().sort((a, b) => rang(a) - rang(b) || a.ech - b.ech)) {
    const nom = x.adv || t("Opponent");
    if (x.s === "jeu") l.push({ titre: t("Against {name}", { name: nom }), sous: t("Your turn") + " | " + corrCadence(x), partie: x.id });
    else if (x.s === "invite") l.push({ titre: t("{name} invites you", { name: nom }), sous: corrCadence(x), liste: 1 });
    else l.push({ titre: t("Against {name}", { name: nom }), sous: x.r === "refus" ? t("Invitation declined") : t({ win: "Game over: you won.", loss: "Game over: you lost.", draw: "Game over: a draw." }[x.r] || "Game cancelled"), partie: x.r === "refus" ? "" : x.id, liste: x.r === "refus" ? 1 : 0 });
  }
  for (const x of nrDefisRecus()) l.push({ titre: t("{name} challenges you", { name: x.p }), sous: nrSorte(x.exos), defis: 1 });
  for (const x of nrDefisReleves()) l.push({ titre: t("{name} took up your challenge", { name: x.p }), sous: nrSorte(x.exos), defis: 1 });
  return l;
}
function nrListeOuverte() { const z = $("nrListe"); return !!(z && !z.hidden); }
function nrListeFermer() { const z = $("nrListe"); if (z) z.hidden = true; const c = $("carreParties"); if (c) c.setAttribute("aria-expanded", "false"); }
function nrListeOuvrir() {
  const l = nrLignes();
  if (!l.length) { nrListeFermer(); return false; }
  let z = $("nrListe");
  if (!z) {
    z = document.createElement("div");
    z.id = "nrListe"; z.className = "nr-liste"; z.setAttribute("role", "dialog"); z.setAttribute("aria-labelledby", "nrListeTitre");
    document.body.appendChild(z);
    z.addEventListener("click", nrListeGeste);
  }
  poserHtml(z, '<div class="nr-tete"><b id="nrListeTitre">' + nrE("To do") + '</b><button type="button" class="nr-fermer" data-nr-fermer aria-label="' + nrE("Close") + '">&times;</button></div>' +
    '<div class="nr-corps">' + l.map((x, i) => '<button type="button" class="history-item corr-item nr-item" data-nr-i="' + i + '"><span class="meta"><b>' + echapper(x.titre) + "</b><span>" + echapper(x.sous) + '</span></span><span class="corr-fleche" aria-hidden="true">›</span></button>').join("") + "</div>");
  z._lignes = l;
  z.hidden = false;
  const c = $("carreParties"); if (c) c.setAttribute("aria-expanded", "true");
  const premier = z.querySelector(".nr-item"); if (premier) try { premier.focus({ preventScroll: true }); } catch (e) {}
  return true;
}
function nrListeGeste(e) {
  const z = $("nrListe");
  if (e.target.closest("[data-nr-fermer]")) { nrListeFermer(); try { $("carreParties").focus(); } catch (x) {} return; }
  const b = e.target.closest("[data-nr-i]"); if (!b || !z || !z._lignes) return;
  const x = z._lignes[+b.dataset.nrI]; if (!x) return;
  nrListeFermer();
  if (x.defis) { if (typeof menuOuvrir === "function") { menuOuvrir(); menuVue("defisMembres"); } return; }
  if (x.partie && typeof corrOuvrir === "function") { corrOuvrir(x.partie); return; }
  setMode("jouer"); if (typeof goTop === "function") goTop();
}
/* Le carre touche : la liste, sauf pendant qu'une partie attend sur un autre
   ecran (le carre ramene alors a l'echiquier, comme avant). */
function nrCarreTouche() {
  if (nrListeOuverte()) { nrListeFermer(); return true; }
  const p = typeof navPartie === "function" ? navPartie() : "";
  if (p && mode !== p) return false;
  /* Des parties seulement : tout droit a « Tes parties en cours », comme avant
     (la liste n apporterait rien). La liste quand un defi attend. */
  if (!nrNombreDefis()) return false;
  return nrListeOuvrir();
}

/* ---------- Tout redessiner ---------- */
function nrRendre() {
  nrPrefsRendre();
  if (nrListeOuverte()) nrListeOuvrir();
  if (typeof corrCarre === "function") corrCarre();
}

document.addEventListener("keydown", e => { if (e.key === "Escape" && nrListeOuverte()) { nrListeFermer(); try { $("carreParties").focus(); } catch (x) {} } });
document.addEventListener("click", e => {
  if (!nrListeOuverte()) return;
  if (e.target.closest && (e.target.closest("#nrListe") || e.target.closest("#carreParties"))) return;
  nrListeFermer();
}, true);
/* Notification touchee, application fermee : elle s'ouvre sur #defis-membres. */
(function () {
  const vers = () => {
    if (location.hash !== "#defis-membres") return;
    try { window.history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (typeof menuOuvrir === "function") { menuOuvrir(); menuVue("defisMembres"); }
  };
  if (document.readyState === "complete") setTimeout(vers, 0);
  else window.addEventListener("load", () => setTimeout(vers, 0));
})();
