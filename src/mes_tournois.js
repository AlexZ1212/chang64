/* chang64 - « Mes tournois », la vue du menu (2026-12-01, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Dans le lot « tournoi » (lots_build.js), avec tournoi_ecrans.js dont il
 * reprend les outils (tnLire, tnTitre, tnMeta, tnLigne, tnFermePhrase...).
 * La ligne du menu et l'ouverture de la vue sont dans tournoi.js (demarrage).
 *
 * Deux ecrans, dans #menuTournoisVue, comme « Mes classes » :
 *   - liste : le prochain tournoi (ou celui en cours), mes compteurs, mes
 *     tournois passes (les lignes de « Tes parties ») ;
 *   - classement : le classement d'un tournoi passe.
 *
 * Le serveur (functions/api/tournoi/[[route]].js) garde, un an, le rang, les
 * points et les victoires, nulles et defaites de chaque tournoi ; ici rien
 * n'est ecrit. Le prochain tournoi et la raison d'une porte fermee (fiche
 * privee, eleve d'une classe) viennent de /api/partie/tournoi (tnLire). */
let mtEcran = "";
const MT_LIGNES = 50;   /* lignes du classement renvoyees par le serveur (LIGNES, functions/api/tournoi) */
const mtE = s => echapper(t(s));
const mtNote = h => '<p class="cp-note">' + h + "</p>";
const mtSect = s => '<p class="tiroir-section">' + mtE(s) + "</p>";

async function mtApi(chemin) {
  try {
    const r = await fetch("/api/tournoi/" + chemin, { credentials: "same-origin" });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  } catch (e) { return { s: 0, j: {} }; }
}
function mtErreur(r) {
  if (r.s === 401) return t("Create a free account to play in tournaments.");
  if (r.s === 503) return tnFermePhrase("indisponible");
  if (r.s === 404) return t("This tournament is over.");
  return t("No connection. Check your network and try again.");
}
/* « samedi 5 décembre » : le jour du tournoi, dans la langue du site. */
function mtJour(ms) {
  try { return new Intl.DateTimeFormat(typeof LANG_INTL === "string" ? LANG_INTL : "en", { weekday: "long", day: "numeric", month: "long" }).format(new Date(ms)); }
  catch (e) { return typeof fmtDate === "function" ? fmtDate(ms) : ""; }
}
/* « 3 victoires, 1 nulle, 1 défaite » : des virgules, comme la fin du tournoi. */
function mtBilan(x) {
  const v = tnNb(x.v), n = tnNb(x.n), d = tnNb(x.d);
  return [t(v === 1 ? "{n} win" : "{n} wins", { n: v }), t(n === 1 ? "{n} draw" : "{n} draws", { n }), t(d === 1 ? "{n} loss" : "{n} losses", { n: d })].join(", ");
}
const mtPts = p => t(tnNb(p) === 1 ? "{n} pt" : "{n} pts", { n: tnNb(p) });

/* ---------- Le prochain tournoi, ou celui en cours ---------- */
function mtProchain(j) {
  if (!j || !j.actif || !j.prochain) return "";
  const p = j.prochain, now = tnMaintenant(), a = j.arene && j.arene.id === p.id ? j.arene : null;
  const aujourdhui = tnJourDe(p.id) === tnParis(now).date;
  let etat = "", bouton = "";
  if (j.ferme) etat = mtNote(echapper(tnFermePhrase(j.ferme)));
  else if (now >= p.debut) {
    etat = mtNote(echapper(t("In progress")) + ", " + echapper(t("{time} left", { time: tnDuree(p.fin - now) })) + (a && a.nb ? ", " + echapper(tnJoueurs(a.nb)) : ""));
    bouton = a && a.inscrit ? "Back to the tournament" : "Join the tournament";
  } else if (aujourdhui) {
    etat = mtNote(echapper(t("Starts in {time}", { time: tnDuree(p.debut - now) })) + (a && a.nb ? ", " + echapper(tnJoueurs(a.nb)) : ""));
    bouton = a && a.inscrit ? "Back to the tournament" : now >= p.inscription ? "Join the tournament" : "See the tournament";
  } else etat = mtNote(mtE("Entry opens 10 minutes before the start."));
  return mtSect(now >= p.debut ? "In progress" : "Next tournament") +
    '<div class="cpd-carte mt-prochain"><p class="cpd-titre">' + echapper(tnTitre(p.debut)) + "</p>" +
    '<p class="mt-meta">' + echapper(mtJour(p.debut)) + '</p><p class="mt-meta">' + echapper(tnMeta(p)) + "</p>" + etat +
    (bouton ? '<div class="cpd-boutons"><button type="button" class="btn primary" data-mt-ouvrir="' + echapper(p.id) + '">' + mtE(bouton) + "</button></div>" : "") + "</div>";
}

/* ---------- Les ecrans ---------- */
async function mtVue(ecran, d) {
  const v = $("menuTournoisVue"); if (!v) return;
  mtEcran = ecran;
  const poser = (titre, h) => { if (mtEcran !== ecran || v.hidden) return; $("menuTitre").textContent = titre; poserHtml(v, h); v.scrollTop = 0; };
  const retour = '<button type="button" class="linkbtn cp-lien" data-mt="liste">' + mtE("Back") + "</button>";
  if (typeof cp === "undefined" || !cp) {
    poser(t("My tournaments"), mtNote(mtE("Create a free account to play in tournaments.")) + '<button type="button" class="btn primary cp-large" data-vue-compte="1">' + mtE("Create an account") + "</button>");
    return;
  }
  if (ecran === "liste") {
    const [j, r] = await Promise.all([tnLire(false), mtApi("liste")]);
    if (r.s !== 200) { poser(t("My tournaments"), mtProchain(j) + '<p class="cp-msg">' + echapper(mtErreur(r)) + "</p>"); return; }
    const l = r.j || {}, miens = Array.isArray(l.miens) ? l.miens : [], c = l.compteurs || {};
    let h = mtProchain(j);
    if (j && j.ferme && !miens.length) { poser(t("My tournaments"), h); return; }
    if (tnNb(c.n)) h += '<div class="menu-tuiles trois mt-tuiles">' + [["Tournaments", tnNb(c.n)], ["Podiums", tnNb(c.podium)], ["First places", tnNb(c.v)]]
      .map(([e, x]) => '<div class="menu-tuile">' + tuileChiffre(x) + "<span>" + mtE(e) + "</span></div>").join("") + "</div>";
    h += mtSect("Your tournaments");
    if (!miens.length) h += mtNote(echapper(t("You have not played a tournament yet. There is one every Saturday and Sunday at {time}, a 30-minute Blitz arena open to all members.", { time: tnHeure(l.prochain && l.prochain.debut ? l.prochain.debut : Date.UTC(2026, 11, 5, 16)) })));
    else {
      h += '<div class="history mt-liste">' + miens.map(x => {
        const podium = tnNb(x.rang) >= 1 && tnNb(x.rang) <= 3;
        return '<button type="button" class="history-item" data-mt="classement" data-mt-d="' + echapper(String(x.id)) + '">' +
          '<span class="res ' + (podium ? "win" : "draw") + '">' + echapper(x.rang ? String(x.rang) : "–") + "</span>" +
          '<span class="meta"><b>' + echapper(tnTitre(x.debut)) + "</b>" +
          "<span>" + echapper(fmtDate(x.debut)) + " | " + echapper(x.rang ? t("Rank {n} of {m}", { n: x.rang, m: tnNb(x.joueurs) }) : tnJoueurs(tnNb(x.joueurs))) + " | " + echapper(mtPts(x.points)) + "</span>" +
          '<span class="ouv">' + echapper(mtBilan(x)) + "</span></span></button>";
      }).join("") + "</div>";
      h += mtNote(mtE("Your results are kept for one year."));
    }
    poser(t("My tournaments"), h);
    return;
  }
  if (ecran === "classement") {
    poser(t("My tournaments"), '<p class="cp-note cp-centre">' + mtE("Loading…") + "</p>");
    const r = await mtApi("classement?id=" + encodeURIComponent(String(d || "")));
    if (r.s !== 200) { poser(t("My tournaments"), '<p class="cp-msg">' + echapper(mtErreur(r)) + "</p>" + retour); return; }
    const x = r.j || {}, liste = Array.isArray(x.liste) ? x.liste : [], moi = x.moi;
    let lignes = liste.map(y => tnLigne(y.rang, y.p, y.points, tnNb(y.v) + tnNb(y.n) + tnNb(y.d), 0, !!y.moi));
    if (moi && !liste.some(y => y.moi)) lignes.push('<li class="tn-sep" aria-hidden="true">…</li>' + tnLigne(moi.rang, moi.p, moi.points, tnNb(moi.v) + tnNb(moi.n) + tnNb(moi.d), 0, true));
    let h = '<p class="mt-meta mt-centre">' + echapper(mtJour(x.debut)) + "</p>";
    if (moi) h += '<p class="mt-rang">' + echapper(t("Rank {n} of {m}", { n: moi.rang, m: tnNb(x.joueurs) })) + '</p><p class="mt-meta mt-centre">' + echapper(mtBilan(moi) + ", " + mtPts(moi.points)) + "</p>";
    h += mtSect("Ranking") + (lignes.length ? '<ol class="cpj-liste tn-liste">' + lignes.join("") + "</ol>" : mtNote(mtE("The ranking starts after the first games.")));
    if (tnNb(x.joueurs) > MT_LIGNES) h += mtNote(echapper(tnJoueurs(tnNb(x.joueurs))) + ". " + mtE("The first 50 are shown."));
    poser(tnTitre(x.debut), h + retour);
  }
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("#menuTournoisVue [data-mt], #menuTournoisVue [data-mt-ouvrir]");
  if (!b) return;
  if (b.dataset.mtOuvrir) {
    /* Le meme chemin que la carte de Jouer : l'arene, ecran de l'onglet Jouer. */
    TN.vue = b.dataset.mtOuvrir;
    if (typeof menuFermer === "function") menuFermer();
    setMode("tournoi");
    if (typeof goTop === "function") goTop();
    return;
  }
  mtVue(b.dataset.mt, b.dataset.mtD);
});
