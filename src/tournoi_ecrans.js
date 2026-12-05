/* chang64 - tournois du week-end : les ecrans (2026-11-30, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Le lot « tournoi » (lots_build.js), charge a la demande par tournoi.js le
 * samedi et le dimanche seulement. Maquette acceptee par Alexandre le 30/11
 * (design/phase4-tournois-ecrans/, QCM : A partout) :
 *   - la carte du tournoi en tete de Jouer, large, au-dessus des trois autres ;
 *   - l'arene, un ecran de l'onglet Jouer (#pane-tournoi) : compte a rebours,
 *     Reste / Rang / Points, pause, classement en direct ;
 *   - pendant une partie, le bandeau Tournoi / Rang / Points au-dessus de
 *     l'echiquier, comme le Sprint ;
 *   - a la fin, la fenetre des duels avec le podium, puis la fenetre
 *     « Felicitations » habituelle pour les badges.
 *
 * Le serveur (worker-parties/arene.js) decide de tout : qui entre, qui joue
 * contre qui, les points, la fin. Voir le compte rendu de la session du
 * serveur (routes, messages, erreurs). Ce fichier ne remplace aucune
 * fonction : il s'abonne a l'aiguillage (point « ecran ») et le reste du
 * programme l'appelle derriere une garde (typeof ... === "function").
 *
 * Regles d'Alexandre tenues ici :
 *   - on n'est apparie que la page du tournoi ouverte : le fil de l'arene
 *     n'est ouvert que sur l'ecran de l'arene et pendant une partie du
 *     tournoi ; quitter pour un autre ecran le ferme (le serveur ne nous
 *     apparie plus), revenir le rouvre ;
 *   - pas de revanche, la pendule ne s'arrete jamais, aucun texte libre ;
 *   - recompenses, podium et badges a la fin seulement : les badges des
 *     parties du tournoi sont notes en chemin et annonces a la fin
 *     (badges_membres.js) ;
 *   - tous les comptes a rebours se calculent contre l'heure du serveur. */
const TN_PING = 25000, TN_LECTURE = 60000, TN_RETOUR = 3000, TN_ESSAIS = 8;
const TN_COUPE = "M232,64H208V48a8,8,0,0,0-8-8H56a8,8,0,0,0-8,8V64H24A16,16,0,0,0,8,80V96a40,40,0,0,0,40,40h3.65A80.13,80.13,0,0,0,120,191.61V216H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16H136V191.58c31.94-3.23,58.44-25.64,68.08-55.58H208a40,40,0,0,0,40-40V80A16,16,0,0,0,232,64ZM48,120A24,24,0,0,1,24,96V80H48v32q0,4,.39,8ZM232,96a24,24,0,0,1-24,24h-.5a81.81,81.81,0,0,0,.5-8.9V80h24Z";
/* Ce que la page sait du tournoi.
   j : la derniere reponse de /api/partie/tournoi (ou { visiteur: 1 }) ;
   ecart : heure du serveur moins heure de l'appareil ;
   m : le dernier message « arene » recu ; id : le tournoi de l'arene ;
   partie : ma derniere partie de tournoi ; refus : pourquoi on n'entre pas. */
const TN = { j: null, lu: 0, ecart: 0, m: null, id: "", partie: "", refus: "", fin: {}, badges: {}, finOuverte: false, finVue: "", tic: 0, vu: {} };
let tnWs = null, tnVoulu = false, tnEchecs = 0, tnMinuteur = 0, tnBattement = 0, tnRecuUnFois = false;

function tnMaintenant() { return Date.now() + TN.ecart; }
const tnE = s => echapper(t(s));
const tnNb = x => (typeof x === "number" && isFinite(x) ? x : 0);

/* ---------- Le picto ----------
   Grammaire des pictos de Jouer (pictos_build.js) : le pion de « Contre un
   joueur en ligne », la coupe de « Meilleurs joueurs » (Phosphor) en accent. */
function tnPicto(grand) {
  let d = typeof PICTOS !== "undefined" && PICTOS.enligne ? PICTOS.enligne : "";
  const coupe = '<g transform="translate(12 -12) scale(.48)"><g transform="scale(.1875) translate(-128 -128)"><path fill="currentColor" d="' + TN_COUPE + '"/></g></g>';
  const i = d.lastIndexOf('<g transform="translate(12 -12)');
  d = i < 0 ? d + coupe : d.slice(0, i) + coupe + "</g>";
  return '<span class="picto' + (grand ? " grand" : "") + '" aria-hidden="true"><svg viewBox="-24 -24 48 48" focusable="false">' + d + "</svg></span>";
}

/* ---------- Heures et durees ---------- */
function tnParis(ms) {
  try {
    const p = {};
    for (const x of new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" }).formatToParts(new Date(ms))) p[x.type] = x.value;
    return { date: p.year + "-" + p.month + "-" + p.day, samedi: p.weekday === "Sat" };
  } catch (e) { return { date: "", samedi: new Date(ms).getUTCDay() === 6 }; }
}
/* « 2026-12-05-17 » : le jour du tournoi, a Paris. */
const tnJourDe = id => String(id || "").slice(0, 10);
function tnTitre(debut) { return t(tnParis(debut).samedi ? "Saturday tournament" : "Sunday tournament"); }
function tnHeure(ms) {
  try { return new Intl.DateTimeFormat(typeof LANG_INTL === "string" ? LANG_INTL : "en", { hour: "2-digit", minute: "2-digit" }).format(new Date(ms)); }
  catch (e) { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
}
/* m:ss sous l'heure, « 2 h 14 min » au-dela. */
function tnDuree(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 3600) return t("{h} h {m} min", { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60) });
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
/* Separateur « | », jamais « · » (choix d Alexandre, 01/12 : « plus joli »). */
function tnMeta(p) { return tnHeure(p.debut) + " | " + t("{n} min", { n: Math.round((p.fin - p.debut) / 60000) }) + " | Blitz 5+3"; }
const tnJoueurs = n => t(n === 1 ? "{n} player" : "{n} players", { n });
const tnEnCours = n => t(n === 1 ? "{n} game in progress" : "{n} games in progress", { n });

/* ---------- Le serveur ---------- */
async function tnLire(force) {
  const now = Date.now();
  if (!force && TN.j && now - TN.lu < TN_LECTURE) return TN.j;
  TN.lu = now;
  try {
    const r = await fetch(directAdresse("tournoi"), { credentials: "same-origin", headers: (typeof directEntetes !== "undefined" && directEntetes) || {} });
    const d = await r.json().catch(() => null);
    if (r.status === 401) TN.j = { visiteur: 1 };
    else if (r.ok && d && typeof d.actif === "number") {
      TN.j = d;
      if (typeof d.h === "number") TN.ecart = d.h - Date.now();
      /* Rappel des tournois : la cle des notifications du site (notifs.js). */
      if (d.cle && typeof notifsCle === "function") notifsCle(d.cle);
    }
  } catch (e) {}
  /* Les badges des tournois ne se montrent qu'une fois les tournois ouverts (bxVisible). */
  if (TN.j && (TN.j.actif || TN.j.visiteur) && typeof bxEtat === "function" && !bxEtat().c.tournois) {
    bxEtat().c.tournois = 1; if (typeof saveProg === "function") saveProg();
  }
  return TN.j;
}

/* ---------- La carte dans Jouer ---------- */
/* Ce que la carte montre : null (rien), ou { p, arene, etat }. */
function tnCarteEtat() {
  const j = TN.j;
  if (!j || (!j.actif && !j.visiteur)) return null;
  if (j.visiteur) return null;
  const now = tnMaintenant(), aujourdhui = tnParis(now).date, a = j.arene, p = j.prochain;
  /* Le tournoi d'aujourd'hui est fini, et j'y etais : son classement. */
  if (a && p && a.id !== p.id && a.inscrit && tnJourDe(a.id) === aujourdhui) return { p: { id: a.id, debut: Date.parse(a.id.slice(0, 10) + "T00:00:00Z"), fin: 0 }, arene: a, etat: "fini" };
  if (!p || tnJourDe(p.id) !== aujourdhui) return null;
  const ar = a && a.id === p.id ? a : null;
  if (j.ferme) return { p, arene: ar, etat: "ferme" };
  if (now < p.inscription) return { p, arene: ar, etat: "avant" };
  if (ar && !ar.inscrit && ar.nb >= tnNb(j.max || 300)) return { p, arene: ar, etat: "complet" };
  return { p, arene: ar, etat: now < p.debut ? "ouvert" : "jeu" };
}
function tnCarteHtml(c) {
  const now = tnMaintenant(), p = c.p, a = c.arene, nb = a ? tnNb(a.nb) : 0;
  const titre = c.etat === "fini" ? t(tnParis(Date.parse(tnJourDe(a.id) + "T12:00:00Z")).samedi ? "Saturday tournament" : "Sunday tournament") : tnTitre(p.debut);
  let quand = "", desc = "", go = "", ferme = "";
  if (c.etat === "fini") {
    quand = echapper(t(a.phase === "fini" ? "The tournament is over." : "Last games in progress"));
    go = t("See the ranking →");
  } else if (now < p.debut) {
    quand = echapper(t("Starts in {time}", { time: "\u0001" })).replace("\u0001", tnCompte(p.debut)) + (nb && c.etat !== "avant" ? ", " + echapper(tnJoueurs(nb)) : "");
  } else {
    quand = echapper(t("In progress")) + ", " + echapper(t("{time} left", { time: "\u0001" })).replace("\u0001", tnCompte(p.fin)) + (nb ? ", " + echapper(tnJoueurs(nb)) : "");
  }
  if (c.etat === "avant") {
    desc = t("A 30-minute arena: you play game after game, and each win is worth 2 points. Entry opens 10 minutes before.");
    go = t("The rules →");
  } else if (c.etat === "ouvert" || c.etat === "jeu") go = t(a && a.inscrit ? "Back to the tournament →" : "Join →");
  else if (c.etat === "complet") ferme = t("Full: 300 players are already in.");
  else if (c.etat === "ferme") ferme = tnFermePhrase(TN.j.ferme);
  return tnPicto(true) + '<span class="jouer-texte"><b>' + echapper(titre) + "</b>" +
    (c.etat === "fini" ? "" : '<span class="tn-meta">' + echapper(tnMeta(p)) + "</span>") +
    '<span class="tn-quand">' + quand + "</span>" +
    (desc ? '<span class="jouer-desc">' + echapper(desc) + "</span>" : "") +
    (ferme ? '<span class="tn-ferme">' + echapper(ferme) + "</span>" : "") +
    (go || tnRappelLien(c) ? '<span class="tn-liens">' + (go ? '<span class="jouer-go">' + echapper(go) + "</span>" : "") + tnRappelLien(c) + "</span>" : "") + "</span>";
}
/* Rappel des tournois (2026-12-01, choix d'Alexandre : DANS la carte, a cote
   de « Les regles → ») : il ouvre « Mes tournois » sur les deux interrupteurs.
   Pas pour une porte fermee, ni sans notifications possibles sur l'appareil.
   Seulement avant l'ouverture des inscriptions : le rappel part a 16 h 50,
   apres il n'a plus rien a dire (essai du 5/12). */
function tnRappelLien(c) {
  const j = TN.j;
  if (!c || c.etat !== "avant") return "";
  if (!j || !j.actif || j.ferme || !j.cle || typeof notifsCas !== "function" || notifsCas() === "non") return "";
  return '<span class="jouer-go tn-rappel" data-tn-rappel="1">' + tnE(j.rappel ? "Reminder on →" : "Notify me →") + "</span>";
}
function tnFermePhrase(f) {
  if (f === "prive") return t("Tournaments are open to all members. Your private profile closes them.");
  if (f === "classe") return t("Closed while you are in a class");
  return t("Tournaments are not available right now. Try again later.");
}
let tnCarteDessin = "";
function tnCarteDessiner() {
  const el = $("tnCarte"); if (!el) return;
  const c = tnCarteEtat();
  TN.carte = c;
  if (!c) { el.classList.add("hide"); tnCarteDessin = ""; return; }
  const h = tnCarteHtml(c);
  el.classList.remove("hide");
  el.classList.toggle("verrou", c.etat === "ferme" || c.etat === "complet");
  if (h !== tnCarteDessin) { poserHtml(el, h); tnCarteDessin = h; }
  tnComptes(el);
}
/* Appele par tournoi.js a chaque arrivee sur Jouer. */
async function tnCarteMaj() {
  await tnLire(false);
  tnCarteDessiner();
  tnTicDemarrer();
}
function tnCarteClic() {
  const c = TN.carte; if (!c || c.etat === "ferme" || c.etat === "complet") return;
  TN.vue = c.p.id;
  if (c.etat === "fini") TN.vue = c.arene.id;
  setMode("tournoi");
  if (typeof goTop === "function") goTop();
}

/* ---------- Le fil de l'arene ---------- */
function tnFilOuvert() { return !!(tnWs && tnVoulu); }
function tnFilOuvrir(id) {
  if (tnWs && TN.id === id && tnVoulu) return;
  tnFilFermer();
  if (TN.id !== id) { TN.m = null; TN.partie = ""; }
  TN.id = id; TN.refus = ""; tnVoulu = true; tnEchecs = 0; tnRecuUnFois = false;
  tnBrancher();
}
function tnBrancher() {
  tnMinuteur = 0;
  if (!tnVoulu) return;
  let ws;
  try { ws = new WebSocket(directAdresse("tournoi-ws?id=" + TN.id, true)); } catch (e) { return tnRetenter(); }
  tnWs = ws;
  ws.onopen = () => {
    clearInterval(tnBattement);
    tnBattement = setInterval(() => { try { ws.send("ping"); } catch (e) {} }, TN_PING);
  };
  ws.onmessage = m => {
    if (m.data === "pong") return;
    let d = null;
    try { d = JSON.parse(m.data); } catch (e) { return; }
    if (!d) return;
    tnEchecs = 0; tnRecuUnFois = true;
    if (d.t === "arene") tnRecu(d);
    else if (d.t === "erreur" && d.e === "limite") { TN.refus = "limite"; tnRendre(); }
  };
  ws.onclose = ev => {
    if (tnWs !== ws) return;
    clearInterval(tnBattement); tnWs = null;
    /* Fermetures voulues par le serveur : sortie, quatrieme onglet, arene effacee. */
    const raison = ev && ev.code === 1000 ? ev.reason : "";
    if (raison === "sorti" || raison === "onglets" || raison === "fin") {
      tnVoulu = false;
      if (raison !== "sorti") TN.refus = raison;
      else { TN.m = null; TN.id = ""; }
      tnRendre(); return;
    }
    if (tnVoulu) tnRetenter();
  };
  ws.onerror = () => {};
}
/* Un fil refuse ne dit pas pourquoi au navigateur : on le demande a la carte. */
async function tnRetenter() {
  tnEchecs++;
  if (!tnRecuUnFois) {
    const j = await tnLire(true);
    const p = j && j.prochain, a = j && j.arene;
    let refus = "";
    if (!j || j.visiteur) refus = "session";
    else if (!j.actif) refus = "ferme";
    else if (j.ferme) refus = j.ferme;
    else if (p && p.id === TN.id && tnMaintenant() < p.inscription) refus = "tot";
    else if (p && p.id === TN.id && a && a.id === p.id && !a.inscrit && a.nb >= tnNb(j.max || 300)) refus = "complet";
    else if (!(a && a.id === TN.id) && !(p && p.id === TN.id)) refus = "fini";
    if (refus) { tnVoulu = false; TN.refus = refus; tnRendre(); return; }
  }
  if (tnEchecs > TN_ESSAIS) { tnVoulu = false; TN.refus = "reseau"; tnRendre(); return; }
  tnRendre();
  tnMinuteur = setTimeout(tnBrancher, Math.min(15000, 1000 * Math.pow(2, tnEchecs - 1)));
}
function tnFilFermer() {
  tnVoulu = false;
  clearTimeout(tnMinuteur); clearInterval(tnBattement);
  const ws = tnWs; tnWs = null;
  if (ws) { try { ws.close(1000); } catch (e) {} }
}
function tnEnvoyer(o) { if (tnWs && tnWs.readyState === 1) { try { tnWs.send(JSON.stringify(o)); return true; } catch (e) {} } return false; }

/* ---------- Un message de l'arene ---------- */
function tnRecu(d) {
  if (d.id !== TN.id) return;
  TN.m = d;
  if (typeof d.h === "number") TN.ecart = d.h - Date.now();
  const moi = d.moi || {};
  /* Apparie : la partie s'ouvre sur l'ecran de partie ordinaire. */
  if (moi.partie && moi.partie !== TN.partie) {
    TN.partie = moi.partie;
    if (typeof duelFermer === "function" && !TN.finOuverte) duelFermer();
    tnVersPartie(moi.partie);
    if (typeof goTop === "function") goTop();
  }
  /* Classement arrete : le podium, une fois par tournoi. Les badges suivent,
     quand les resultats sont gardes (garde). */
  if (d.arrete && moi.rang && !TN.fin[d.id] && !(typeof directOccupe === "function" && directOccupe())) { TN.fin[d.id] = 1; tnFinOuvrir(); }
  if (d.garde && Array.isArray(moi.cpt) && !TN.badges[d.id]) { TN.badges[d.id] = 1; tnBadges(moi.cpt); }
  tnRendre();
  tnBandeau();
}

/* ---------- L'arene ---------- */
function tnAreneOuvrir() {
  const id = TN.vue || TN.id || (TN.carte && TN.carte.p && TN.carte.p.id) || "";
  TN.vue = "";
  if (!id) { setMode("jouer"); return; }
  const j = TN.j, p = j && j.prochain;
  /* Avant l'ouverture des inscriptions : on montre les regles, sans entrer. */
  if (p && p.id === id && tnMaintenant() < p.inscription) { TN.id = id; TN.apercu = 1; tnRendre(); tnTicDemarrer(); return; }
  TN.apercu = 0;
  tnFilOuvrir(id);
  tnRendre(); tnTicDemarrer();
}
/* Un ecran quitte : le fil ne reste ouvert que sur l'arene et pendant une
   partie du tournoi. */
abonner("ecran", "tournoi", {
  apres() {
    /* L'adresse dit #tournoi tant que l'arene est ouverte : une page
       rechargee y revient (notifs.js lit #tournoi au chargement), au lieu de
       l'accueil (essai du 5/12). L'etat de l'historique est garde tel quel. */
    try {
      const ici = location.pathname + location.search;
      if (mode === "tournoi" && location.hash !== "#tournoi") window.history.replaceState(window.history.state, "", ici + "#tournoi");
      else if (mode !== "tournoi" && location.hash === "#tournoi") window.history.replaceState(window.history.state, "", ici);
    } catch (e) {}
    if (!tnWs && !tnVoulu) return;
    if (mode === "tournoi") return;
    if (mode === "friend" && TN.partie && (TN.entrant || directId === TN.partie)) return;
    tnFilFermer();
  }
});
/* Ma partie de tournoi s'ouvre sur l'ecran de partie ordinaire ; le fil de
   l'arene reste ouvert pendant le passage d'un ecran a l'autre. */
function tnVersPartie(id) {
  TN.entrant = true;
  try { setMode("friend"); } finally { TN.entrant = false; }
  if (directId !== id) directBrancher(id);
  if (typeof goTop === "function") goTop();
}
function tnRetour() {
  if (typeof directQuitter === "function" && directE && directE.ar && directE.phase === "fin") directQuitter(true);
  TN.vue = TN.id;
  setMode("tournoi");
  if (typeof goTop === "function") goTop();
}
function tnRendre() {
  if (typeof mode === "undefined" || mode !== "tournoi") return;
  const p = $("pane-tournoi"); if (!p) return;
  const h = tnAreneHtml();
  if (h !== TN.dessin || !p.firstChild) { poserHtml(p, '<div class="panel tn-arene">' + h + "</div>"); TN.dessin = h; }
  tnComptes(p);
}
function tnTete(sous, tuiles) {
  const m = TN.m, j = TN.j, debut = m ? m.debut : j && j.prochain ? j.prochain.debut : tnMaintenant();
  return '<div class="tn-tete">' + tnPicto(false) + '<div class="tn-tete-texte"><h2>' + echapper(tnTitre(debut)) + "</h2><small>" + echapper(sous) + "</small></div></div>" +
    (tuiles ? '<div class="rushbar">' + tuiles.map(x => '<span class="rushitem">' + (x[0] && x[0].fin ? tnCompte(x[0].fin) : "<b>" + echapper(String(x[0])) + "</b>") + "<span>" + tnE(x[1]) + "</span></span>").join("") + "</div>" : "");
}
/* Un compte a rebours : rempli chaque seconde par tnComptes, sans redessiner. */
const tnCompte = quand => '<b data-tn-fin="' + Math.round(tnNb(quand)) + '"></b>';
function tnComptes(racine) {
  if (!racine) return;
  const now = tnMaintenant();
  for (const e of racine.querySelectorAll("[data-tn-fin]")) { const v = tnDuree(+e.dataset.tnFin - now); if (e.textContent !== v) e.textContent = v; }
}
function tnAttente(quand, legende) { return '<div class="cpl-attente">' + tnCompte(quand) + "<span>" + tnE(legende) + "</span></div>"; }
const tnStatut = txt => '<div class="status" role="status">' + echapper(txt) + "</div>";
const tnBouton = (action, txt, primaire) => '<div class="btnrow"><button type="button" class="btn' + (primaire ? " primary" : "") + '" data-tn="' + action + '">' + tnE(txt) + "</button></div>";
function tnRegles() {
  return '<p class="cp-note">' + tnE("Keep this page open: you are only paired while it is.") +
    ' <button type="button" class="info-tip" aria-expanded="false" aria-controls="tnRegles" aria-label="' + tnE("More info") + '">i</button></p>' +
    '<p class="info-tip-pop hide" id="tnRegles">' + tnE("Each game: a win is worth 2 points, a draw 1, a loss 0. A new game starts by itself after the last one. You have 30 seconds to play your first move. The clock never stops.") + "</p>";
}
function tnAreneHtml() {
  const now = tnMaintenant(), j = TN.j, m = TN.m;
  if (TN.refus) {
    const R = { session: "Create a free account to play in tournaments.", ferme: "There is no tournament right now.", prive: tnFermePhrase("prive"), classe: tnFermePhrase("classe"),
      indisponible: tnFermePhrase("indisponible"), tot: "Entry opens 10 minutes before the start.", complet: "Full: 300 players are already in.", fini: "This tournament is over.",
      onglets: "The tournament is open in another tab.", limite: "Live games are closed until tomorrow. The rest of the site still works.", reseau: "Connection lost. Open the tournament again in a moment." };
    return tnTete(j && j.prochain ? tnMeta(j.prochain) : "") + tnStatut(t(R[TN.refus] || R.reseau)) + tnBouton("jouer", "Back");
  }
  if (TN.apercu) {
    const p = j && j.prochain;
    if (!p) return tnTete("") + tnBouton("jouer", "Back");
    /* Les inscriptions ouvrent pendant qu'on lit les regles : un bouton, on
       n'entre pas sans l'avoir demande. */
    if (now >= p.inscription) return tnTete(tnMeta(p)) + tnAttente(p.debut, "before the first game") + tnRegles() + tnBouton("entrer", "Join the tournament", true);
    return tnTete(tnMeta(p)) + tnAttente(p.debut, "before the first game") +
      '<p class="tn-ligne">' + echapper(t("Entry opens at {time}.", { time: tnHeure(p.inscription) })) + "</p>" + tnRegles();
  }
  if (!m) return tnTete(j && j.prochain ? tnMeta(j.prochain) : "") + tnStatut(t(tnVoulu && tnEchecs ? "Connection lost. Reconnecting…" : "Entering the tournament…"));
  const moi = m.moi || {}, meta = { debut: m.debut, fin: m.fin };
  if (m.phase === "avant") {
    return tnTete(tnMeta(meta)) + tnAttente(m.debut, "before the first game") +
      '<p class="tn-ligne">' + echapper(tnJoueurs(tnNb(m.nb))) + "</p>" + tnRegles() + tnBouton("sortir", "Leave the tournament");
  }
  const tuiles = [[{ fin: m.fin }, "Left"], [moi.rang ? moi.rang : "–", "Rank"], [tnNb(moi.pts), "Points"]];
  const sous = "Blitz 5+3 | " + tnJoueurs(tnNb(m.nb)) + " | " + tnEnCours(tnNb(m.jeu));
  let milieu = "";
  if (m.arrete || m.phase === "fini") milieu = tnStatut(t("The tournament is over.")) + (moi.rang ? tnBouton("resultat", "See the result", true) : "");
  else if (moi.sorti) milieu = tnStatut(t("You no longer play in this tournament: your profile is private, or you are in a class."));
  else if (moi.partie) milieu = tnStatut(t("Your game is in progress.")) + tnBouton("partie", "Back to my game", true);
  else if (m.phase === "prolongation") milieu = tnStatut(t(tnNb(m.jeu) === 1 ? "No new games. Provisional ranking: 1 game still in progress." : "No new games. Provisional ranking: {n} games still in progress.", { n: tnNb(m.jeu) }));
  else if (moi.pause) milieu = tnStatut(t(moi.office ? "You are on a break: you did not play your first move twice in a row. Resume when you are ready." : "You are on a break: you will not be paired.")) + tnBouton("reprise", "Resume", true);
  else if (moi.libre && moi.libre > now) milieu = tnAttente(moi.libre, "before your next game") + tnBouton("pause", "Take a break");
  /* « Les parties en cours vont bientot finir » seulement s'il y en a (essai du 5/12). */
  else milieu = tnStatut(t(tnNb(m.jeu) ? "Looking for your opponent… Games in progress will finish soon." : "Looking for your opponent…")) + tnBouton("pause", "Take a break");
  return tnTete(m.phase === "jeu" || m.phase === "prolongation" ? sous : tnMeta(meta), tuiles) + milieu +
    '<p class="eyebrow">' + tnE("Ranking") + "</p>" + tnClassement(m) +
    '<p class="cp-note">' + echapper(tnJoueurs(tnNb(m.n))) + ". " + tnE("The dot: playing now.") + "</p>";
}
function tnLigne(r, p, pts, n, joue, moi) {
  return "<li" + (moi ? ' class="cpj-moi"' : "") + '><span class="cpj-rang">' + echapper(String(r)) + '</span><span class="cpj-nom">' + echapper(String(p)) +
    (moi ? " <em>(" + tnE("You") + ")</em>" : "") + "</span>" + '<span class="' + (joue ? "tn-joue" : "tn-libre") + '"></span>' +
    '<span class="tn-nb">' + echapper(t(tnNb(n) === 1 ? "{n} game" : "{n} games", { n: tnNb(n) })) + '</span><b class="tn-pts">' + echapper(t(tnNb(pts) === 1 ? "{n} pt" : "{n} pts", { n: tnNb(pts) })) + "</b></li>";
}
function tnClassement(m) {
  const moi = m.moi || {}, top = Array.isArray(m.top) ? m.top : [];
  let dedans = false;
  const lignes = top.map(x => { const c = moi.p && x[1] === moi.p; if (c) dedans = true; return tnLigne(x[0], x[1], x[2], x[3], x[4], c); });
  if (!dedans && moi.rang && moi.p) lignes.push('<li class="tn-sep" aria-hidden="true">…</li>' + tnLigne(moi.rang, moi.p, moi.pts, moi.parties, moi.partie ? 1 : 0, true));
  if (!lignes.length) return '<p class="cp-note">' + tnE("The ranking starts after the first games.") + "</p>";
  return '<ol class="cpj-liste tn-liste">' + lignes.join("") + "</ol>";
}
document.addEventListener("click", ev => {
  const c = ev.target.closest && ev.target.closest("#tnCarte");
  if (c && ev.target.closest("[data-tn-rappel]")) { TN.rappelOuvrir = true; if (typeof menuOuvrir === "function") { menuOuvrir(); menuVue("tournois"); } return; }
  if (c) { tnCarteClic(); return; }
  const b = ev.target.closest && ev.target.closest("[data-tn]");
  if (!b || !b.closest("#pane-tournoi")) return;
  const a = b.dataset.tn;
  if (a === "jouer") { TN.refus = ""; setMode("jouer"); return; }
  if (a === "sortir") { tnEnvoyer({ t: "sortir" }); return; }
  if (a === "entrer" && TN.id) { TN.apercu = 0; tnFilOuvrir(TN.id); tnRendre(); return; }
  if (a === "pause" || a === "reprise") { b.disabled = true; tnEnvoyer({ t: a }); return; }
  if (a === "partie" && TN.m && TN.m.moi && TN.m.moi.partie) { tnVersPartie(TN.m.moi.partie); return; }
  if (a === "resultat") tnFinOuvrir();
});

/* ---------- Le bandeau pendant la partie ---------- */
function tnDansPartie() {
  return typeof directActif === "function" && directActif() && directE && directE.ar && TN.m && directE.ar === TN.m.id;
}
function tnBandeau() {
  const b = $("tnBandeau"); if (!b) return;
  const voir = tnDansPartie();
  b.classList.toggle("hide", !voir);
  if (!voir) return;
  const m = TN.m, moi = m.moi || {};
  const v = [{ fin: m.fin }, moi.rang ? String(moi.rang) : "–", String(tnNb(moi.pts))];
  const h = v.map((x, i) => '<span class="rushitem">' + (x.fin ? tnCompte(x.fin) : "<b>" + echapper(x) + "</b>") + "<span>" + tnE(["Tournament", "Rank", "Points"][i]) + "</span></span>").join("");
  if (b.dataset.h !== h) { poserHtml(b, h); b.dataset.h = h; }
  tnComptes(b);
}
/* Une seconde : comptes a rebours de la carte, de l'arene et du bandeau ; et,
   une partie du tournoi finie, le retour a l'arene. */
function tnTicDemarrer() { if (!TN.tic) TN.tic = setInterval(tnTic, 1000); }
function tnTic() {
  if (typeof mode === "undefined") return;
  if (mode === "jouer") tnCarteDessiner();
  if (mode === "tournoi") tnRendre();
  tnBandeau();
  if (tnDansPartie() && directE.phase === "fin") {
    const cle = directE.id + "/" + directE.n;
    if (!TN.vu[cle]) TN.vu[cle] = Date.now();
    else if (Date.now() - TN.vu[cle] >= TN_RETOUR && !(TN.m.moi && TN.m.moi.partie && TN.m.moi.partie !== directE.id)) tnRetour();
  }
  if (mode !== "jouer" && mode !== "tournoi" && !tnFilOuvert() && !tnDansPartie()) { clearInterval(TN.tic); TN.tic = 0; }
}

/* ---------- La fin : le podium, puis les badges ---------- */
function tnFinOuvrir() {
  const m = TN.m; if (!m || typeof duelOuvrir !== "function") return;
  const moi = m.moi || {}, top = Array.isArray(m.top) ? m.top : [];
  const marche = (x, rang) => x ? '<div class="tn-marche m' + rang + '"><span class="popin-medaille tn-metal" data-metal="' + ["or", "argent", "bronze"][rang - 1] + '" aria-hidden="true"></span><span class="tn-nom">' + echapper(String(x[1])) + "</span><i>" + rang + "</i></div>" : '<div class="tn-marche m' + rang + '"></div>';
  const v = tnNb(moi.v), n = tnNb(moi.n), d = tnNb(moi.d);
  const bilan = [t(v === 1 ? "{n} win" : "{n} wins", { n: v }), t(n === 1 ? "{n} draw" : "{n} draws", { n }), t(d === 1 ? "{n} loss" : "{n} losses", { n: d }), t(tnNb(moi.pts) === 1 ? "{n} point" : "{n} points", { n: tnNb(moi.pts) })].join(", ");
  const elo = moi.elo0 && moi.elo ? moi.elo0 + " → " + moi.elo : "–";
  TN.finOuverte = true;
  duelOuvrir('<p class="bilan-entete">' + echapper(t(tnParis(m.debut).samedi ? "Saturday tournament finished" : "Sunday tournament finished")) + '</p><h2 id="duelTitre">' +
    echapper(moi.rang ? t("Rank {n} of {m}", { n: moi.rang, m: tnNb(m.n) }) : t("The tournament is over.")) + "</h2>" + '<p class="bilan-sous">' + echapper(bilan) + "</p>" +
    '<div class="tn-podium">' + marche(top[1], 2) + marche(top[0], 1) + marche(top[2], 3) + "</div>" +
    '<div class="bilan-tuiles"><div class="bilan-tuile tn-elo" style="--i:0"><b>' + echapper(elo) + "</b><span>" + tnE("Blitz Elo") + '</span></div><div class="bilan-tuile" style="--i:1"><b>' + tnNb(moi.parties) + "</b><span>" + tnE("Games") + "</span></div></div>" +
    '<div class="duel-boutons"><button type="button" class="btn" data-duel-fermer data-tn-fin="parties" data-duel-premier>' + tnE("Review my games") + '</button><button type="button" class="btn" data-duel-fermer data-tn-fin="fermer">' + tnE("Close") + "</button></div>");
  /* Les trois metaux du site, sur la medaille de la victoire (mp_victoire). */
  const poser = () => {
    if (typeof bxMedailles === "undefined" || !bxMedailles || !bxMedailles.mp_victoire || typeof bxMedaille !== "function") return;
    for (const e of document.querySelectorAll(".tn-metal")) {
      const md = bxMedailles.mp_victoire, avant = md[0];
      md[0] = e.dataset.metal;
      try { poserHtml(e, bxMedaille("mp_victoire", true)); } finally { md[0] = avant; }
    }
  };
  poser();
  if (typeof bxCharger === "function") bxCharger().then(poser);
  for (const b of document.querySelectorAll("[data-tn-fin]")) b.addEventListener("click", () => {
    TN.finOuverte = false;
    if (b.dataset.tnFin === "parties") { setMode("parties"); if (typeof goTop === "function") goTop(); }
    /* La fenetre « Felicitations » habituelle, juste apres (choix A d'Alexandre). */
    setTimeout(tnAnnoncer, 300);
  });
}
/* Les badges du tournoi : donnes a la fin, d'apres les compteurs du serveur
   (moi.cpt = [tournois joues, podiums, victoires], ce tournoi compris). */
function tnBadges(cpt) {
  if (typeof bxMarquer !== "function") return;
  if (tnNb(cpt[0]) >= 1) bxMarquer("tn_1");
  if (tnNb(cpt[0]) >= 10) bxMarquer("tn_10");
  if (tnNb(cpt[1]) >= 1) bxMarquer("tn_podium");
  if (tnNb(cpt[2]) >= 1) bxMarquer("tn_vainqueur");
  if (typeof bxEtat === "function" && !bxEtat().c.tournois) bxEtat().c.tournois = 1;
  if (!TN.finOuverte) tnAnnoncer();
}
/* La fenetre « Felicitations » attend (bravoOccupe, ui2.js) : pendant tout le
   tournoi, fil ouvert ou partie du tournoi a l'ecran, jusqu'au classement
   arrete ; puis tant que la fenetre de fin est ouverte. */
function tnBravoAttend() {
  if (TN.finOuverte) return true;
  if (!tnFilOuvert() && !tnDansPartie()) return false;
  return !(TN.m && (TN.m.arrete || TN.m.phase === "fini"));
}
/* Tout ce qui a ete note pendant le tournoi (badges des parties comprises)
   est annonce maintenant. */
function tnAnnoncer() { if (typeof bxVerifier === "function") bxVerifier(); }
