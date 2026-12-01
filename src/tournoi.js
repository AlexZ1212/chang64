/* chang64 - tournois du week-end, la porte d'entree (2026-11-30, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Le seul morceau des tournois qui part avec le demarrage : tout le reste
 * (carte, arene, bandeau, fin) est dans tournoi_ecrans.js, le lot
 * « tournoi » charge a la demande (lots_build.js).
 *
 * Choix d'Alexandre (QCM du 30/11, A partout) : la carte du tournoi ne
 * s'affiche dans Jouer que le samedi et le dimanche, jusqu'a la fin du
 * tournoi. Les autres jours, rien n'est demande au serveur et le lot ne
 * vient pas. Le jour d'un tournoi, le lot vient et demande au serveur s'il
 * y a un tournoi : tant que l'interrupteur TOURNOIS du serveur des parties
 * est eteint, il repond { actif: 0 } et rien ne se voit (ni carte, ni
 * badge, ni ligne du menu).
 *
 * Le jour se lit a l'heure de Paris (17 h a Paris, ete comme hiver), avec
 * l'horloge de l'appareil : la carte elle-meme compte contre l'heure du
 * serveur (champ h de chaque reponse). */
function tnJourDeTournoi(ms) {
  try {
    const j = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Paris", weekday: "short" }).format(new Date(ms));
    return j === "Sat" || j === "Sun";
  } catch (e) { return true; }
}
/* Appele a chaque arrivee sur Jouer (jouerRendre, jouer.js). */
function tnJouer() {
  const c = $("tnCarte"); if (!c) return;
  const enCours = typeof tnFilOuvert === "function" && tnFilOuvert();
  /* Tournoi de classe (2026-12) : la liste des classes dit s'il y en a un
     (cp.tnClasse, classes_ecrans.js) ; elle est relue en arrivant sur Jouer,
     une fois par minute au plus, et redessine Jouer si quelque chose change. */
  const membre = typeof cp !== "undefined" && cp, cl = $("tnCarteClasse");
  if (membre && (cp.groupes || cp.crees) && typeof clListeCharger === "function") clListeCharger();
  if (!enCours && !(membre && cp.tnClasse) && !tnJourDeTournoi(Date.now())) { c.classList.add("hide"); if (cl) cl.classList.add("hide"); return; }
  if (typeof lotCharger !== "function") return;
  lotCharger("tournoi").then(ok => { if (ok && typeof tnCarteMaj === "function") tnCarteMaj(); });
}
/* L'arene : un ecran de l'onglet Jouer. Son contenu est dessine par le lot. */
if ($("pane-tournoi")) ecranDeclarer("tournoi", { onglets: ["tab-jouer"], blocs: ["pane-tournoi"], habille: "corps",
  ouvrir() { if (typeof lotCharger === "function") lotCharger("tournoi").then(ok => { if (ok && typeof tnAreneOuvrir === "function") tnAreneOuvrir(); }); } });

/* ---------- « Mes tournois » dans le menu (2026-12-01, phase 4) ----------
   La ligne se montre a un membre connecte une fois les tournois ouverts :
   le meme repere que les badges des tournois (bxEtat().c.tournois, pose
   par tnLire quand le serveur des parties repond actif: 1, garde avec le
   compte). Tant que l'interrupteur TOURNOIS est eteint, rien ne le pose et
   la ligne reste cachee, comme la carte dans Jouer. Le samedi et le
   dimanche, ouvrir le menu demande au serveur s'il y a un tournoi (au plus
   une fois par minute, tnLire) ; les autres jours, aucune requete.
   La vue elle-meme est dessinee par mes_tournois.js, dans le lot
   « tournoi », qui vient a la premiere ouverture. */
function tnMenuOuvert() { return !!(typeof cp !== "undefined" && cp && typeof bxEtat === "function" && bxEtat().c.tournois); }
function tnMenuLigne() { const l = $("menuTournoisLigne"); if (l) l.hidden = !tnMenuOuvert(); }
if (typeof abonner === "function") abonner("menu:ouvrir", "tournoi", () => {
  tnMenuLigne();
  if (typeof cp === "undefined" || !cp || tnMenuOuvert() || !tnJourDeTournoi(Date.now()) || typeof lotCharger !== "function") return;
  lotCharger("tournoi").then(ok => { if (ok && typeof tnLire === "function") tnLire(false).then(tnMenuLigne); });
});
if (typeof abonner === "function") abonner("menu:vue", "tournoi", {
  avant(ev) {
    const v = $("menuTournoisVue");
    if (ev.args[0] !== "tournois") { if (v) v.hidden = true; return; }
    ev.args = ["accueil"];
    return { v: v };
  },
  apres(ev, g) {
    if (!g || !g.v) return;
    const v = g.v, tiroir = $("menuTiroir");
    for (const e of document.querySelectorAll("#menuTiroir .tiroir-vue")) e.hidden = e !== v;
    $("menuRetour").hidden = false;
    $("menuTitre").textContent = t("My tournaments");
    poserHtml(v, '<p class="cp-note cp-centre">' + echapper(t("Loading…")) + "</p>"); v.scrollTop = 0;
    if (!mouvementCalme() && v.animate) v.animate([{ opacity: 0, transform: "translateX(18px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.22,.7,.3,1)" });
    ev.resultat = undefined;
    const ok = typeof lotCharger === "function" ? lotCharger("tournoi") : Promise.resolve(false);
    ok.then(pret => {
      if (v.hidden || !tiroir || tiroir.hidden) return;
      if (!pret || typeof mtVue !== "function") { poserHtml(v, '<p class="cp-msg">' + echapper(t("No connection. Check your network and try again.")) + "</p>"); return; }
      mtVue("liste");
    });
  }
});
document.addEventListener("click", ev => {
  if (ev.target.closest && ev.target.closest("[data-vue-tournois]")) menuVue("tournois");
});

/* Rappel des tournois (2026-12-01) : la notification touchee ouvre l'arene du
   prochain tournoi (le lien #tournoi, notifs.js), ou Jouer s'il n'y en a pas. */
function tnAllerAuTournoi() {
  if (typeof setMode === "function") setMode("jouer");
  if (typeof lotCharger !== "function") return;
  lotCharger("tournoi").then(ok => {
    if (!ok || typeof tnLire !== "function") return;
    tnLire(true).then(j => {
      if (!j || !j.actif || !j.prochain || typeof tnMaintenant !== "function" || tnMaintenant() < j.prochain.inscription - 15 * 60e3) { if (typeof tnCarteMaj === "function") tnCarteMaj(); return; }
      TN.vue = j.prochain.id;
      setMode("tournoi");
      if (typeof goTop === "function") goTop();
    });
  });
}
