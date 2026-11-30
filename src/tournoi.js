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
  if (!enCours && !tnJourDeTournoi(Date.now())) { c.classList.add("hide"); return; }
  if (typeof lotCharger !== "function") return;
  lotCharger("tournoi").then(ok => { if (ok && typeof tnCarteMaj === "function") tnCarteMaj(); });
}
/* L'arene : un ecran de l'onglet Jouer. Son contenu est dessine par le lot. */
if ($("pane-tournoi")) ecranDeclarer("tournoi", { onglets: ["tab-jouer"], blocs: ["pane-tournoi"], habille: "corps",
  ouvrir() { if (typeof lotCharger === "function") lotCharger("tournoi").then(ok => { if (ok && typeof tnAreneOuvrir === "function") tnAreneOuvrir(); }); } });
