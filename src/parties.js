/* chang64 - Analyser en trois cartes, « Tes parties », et le raccourci de Jouer (2026-11-29)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Chantier 28, decisions d'Alexandre du 28/11 :
 * - la liste des parties gardees sur l'appareil quitte le bas de Jouer pour
 *   Analyser ;
 * - dans Jouer restent « Tes parties en cours » (corr.js) et un raccourci :
 *   « Revoir ta derniere partie » et « Toutes mes parties » (#jouerDerniere) ;
 * - une partie ouverte depuis Analyser garde l'onglet Analyser allume.
 * Et du 29/11 (« sous la meme forme qu'ailleurs, la tout est en un ») :
 * Analyser s'ouvre sur trois cartes, comme Jouer et Resoudre : « Tes
 * parties » (toute la liste), « Charger une partie » (PGN, Lichess : le bloc
 * #pgnImportPanel, sorti de l'editeur) et « Editeur de position ». Chaque
 * ecran a « ‹ Analyser » en haut pour revenir au menu.
 * Le bloc des parties (#historyPanel : filtres, « Effacer l'historique », le
 * « i ») est toujours dessine par renderHistory (ui2.js). La carte « Revoir
 * tes parties » d'Apprendre le deplie toujours sur place (apprendre.js), puis
 * le rend a #anaParties.
 *
 * Choix d'interface proposes a Alexandre (QCM du 29/11) et appliques dans
 * leur version recommandee, en attente de sa reponse : raccourci sous les
 * trois cartes de Jouer, absent tant qu'aucune partie n'est finie ; « ‹ Tes
 * parties » en haut de la revue d'une partie rouverte depuis Analyser ; une
 * partie en cours (ordinateur, direct) remplace la liste par une phrase et
 * « Retour a la partie », car rouvrir une ancienne partie l'effacerait. */

/* D'ou vient la partie relue : "parties", "charger", ou "" (ailleurs). */
let partiesRetour = "";

/* ---------- Le menu d'Analyser ---------- */
/* Le dessin de l'editeur : la loupe ou le stylo, au choix d'Alexandre (29/11). */
const PARTIES_PICTOS = { anaCartePartiesPicto: "ana_parties", anaCarteChargerPicto: "ana_charger", anaCarteEditeurPicto: "stylo" };
function partiesMenuRendre() {
  for (const id in PARTIES_PICTOS) {
    const e = $(id);
    if (e && !e.firstChild && typeof pictoHtml === "function") poserHtml(e, pictoHtml(PARTIES_PICTOS[id], "grand"));
  }
}

/* ---------- L'ecran « Tes parties » ---------- */
function partiesChez() { const hp = $("historyPanel"), c = $("anaParties"); return !!hp && !!c && hp.parentNode === c; }
/* Une partie se joue (contre l'ordinateur, ou en direct) : la liste laisse la
   place a une phrase et a « Retour a la partie » (data-retour-jeu,
   navigation.js). La liste n'est pas redessinee ici : renderHistory la tient a
   jour (partie gardee, effacement, langue, compte), et son message sans partie
   est tire au hasard parmi plusieurs, qu'on ne veut pas voir changer a chaque visite. */
function partiesAnalyserRendre() {
  const hp = $("historyPanel"), enCours = $("anaPartiesEnCours"); if (!hp || !enCours) return;
  /* Meme garde que la carte d'Apprendre (apPartieEnAttente) : navPartie seul
     prend une partie relue pour une partie en cours. */
  let occupe = false;
  try { occupe = (typeof partieOrdiEnAttente === "function" && partieOrdiEnAttente()) || (typeof jouerPartieAmi === "function" && jouerPartieAmi()); } catch (e) {}
  if (partiesChez()) hp.classList.toggle("hide", occupe);
  enCours.classList.toggle("hide", !occupe);
  if (occupe) $("anaPartiesEnCoursTexte").textContent = t("You have a game in progress. Finish it before reviewing another one.");
}

/* ---------- Le raccourci de Jouer ---------- */
function partiesRaccourciRendre() {
  const p = $("jouerDerniere"); if (!p || typeof toutesParties !== "function") return;
  const d = toutesParties()[0];
  p.classList.toggle("hide", !d);
  if (!d) return;
  $("jouerDerniereTitre").textContent = t("Your last game");
  $("jouerDerniereRevoir").textContent = t("Review your last game");
  $("jouerDerniereToutes").textContent = t("All my games");
  const zone = $("jouerDerniereLigne"), l = partieLigne(d);
  l.onclick = partiesRevoirDerniere;
  poserHtml(zone, "");
  zone.appendChild(l);
}
function partiesRevoirDerniere() {
  try {
    if (typeof partieOrdiEnAttente === "function" && partieOrdiEnAttente()) { setMode("play"); goTop(); return; }
    if (typeof jouerPartieAmi === "function" && jouerPartieAmi()) { setMode("friend"); goTop(); return; }
  } catch (e) {}
  const d = toutesParties()[0]; if (!d) return;
  ouvrirPartieGardee(d.g, d.source);
  goTop();
}

/* ---------- Une partie ouverte depuis Analyser ---------- */
/* La ligne touchee (ou le PGN charge) ouvre la partie (son propre clic,
   ui2.js), puis l'evenement remonte ici : l'onglet Analyser reste allume, et
   la revue saura ou revenir. */
function partiesSuivre(bloc, nom) {
  const c = $(bloc); if (!c) return;
  let depuis = "";
  c.addEventListener("click", () => { depuis = mode; }, true);
  c.addEventListener("click", () => {
    const avant = depuis; depuis = "";
    if (avant !== nom || mode !== "play" || !isReviewGame) return;
    partiesRetour = nom;
    markTab($("tab-play"), false); markTab($("tab-jouer"), false); markTab($("tab-edit"), true);
    if (typeof navRetourMaj === "function") navRetourMaj();
    goTop();
  });
}
partiesSuivre("pane-parties", "parties");
partiesSuivre("pane-charger", "charger");

/* Le bouton « ‹ ... » en haut des ecrans d'Analyser et de la revue
   (navRetourCible, navigation.js) : null s'il n'a rien a faire la. */
function partiesRetourCible() {
  const premier = id => { const p = $(id); return p && [...p.querySelectorAll(".panel")].find(x => !x.classList.contains("hide")); };
  const menu = () => { setMode("analyser"); goTop(); };
  /* Une session lancee depuis « Tes erreurs a revoir » (analyser_erreurs.js). */
  { const e = anaErrRetour(); if (e) return e; }
  if (mode === "parties") { const l = premier("pane-parties"); return l ? { libelle: t("Analyse"), lieu: l, aller: menu } : null; }
  if (mode === "charger") { const l = premier("pane-charger"); return l ? { libelle: t("Analyse"), lieu: l, aller: menu } : null; }
  if (mode === "edit") { const l = $("editIntro"); return l ? { libelle: t("Analyse"), lieu: l, aller: menu } : null; }
  if (mode === "play" && partiesRetour && typeof isReviewGame !== "undefined" && isReviewGame) {
    const lieu = $("statusPanel"); if (!lieu) return null;
    const vers = partiesRetour;
    return { libelle: t(vers === "parties" ? "Your games" : "Load a game"), lieu: lieu, aller: () => { setMode(vers); goTop(); } };
  }
  return null;
}

/* ---------- Les ecrans (registre, aiguillage.js) ---------- */
ecranDeclarer("analyser", { onglets: ["tab-edit"], blocs: ["pane-analyser"], habille: "corps", ouvrir() { partiesMenuRendre(); anaErrRendre(); } });
ecranDeclarer("parties", { onglets: ["tab-edit"], blocs: ["pane-parties"], habille: "corps", ouvrir() { partiesAnalyserRendre(); } });
ecranDeclarer("charger", { onglets: ["tab-edit"], blocs: ["pane-charger"], habille: "corps" });

if ($("anaCarteParties")) {
  $("anaCarteParties").onclick = () => { setMode("parties"); goTop(); };
  $("anaCarteCharger").onclick = () => { setMode("charger"); goTop(); };
  $("anaCarteEditeur").onclick = () => { setMode("edit"); goTop(); };
}
if ($("jouerDerniereRevoir")) {
  $("jouerDerniereRevoir").onclick = partiesRevoirDerniere;
  $("jouerDerniereToutes").onclick = () => { setMode("parties"); goTop(); };
}

/* Abonne du point "ecran" : en arrivant sur Jouer, le raccourci se met a
   jour ; en quittant la revue, son retour s'oublie. */
/* 2026-11-29 (decision d'Alexandre, « Toujours Analyser ») : une partie
   relue allume toujours l'onglet Analyser, d'ou qu'on l'ouvre (Apprendre,
   « Ta derniere partie » de Jouer, Analyser), avec « ‹ Tes parties » en haut.
   Preferences et pages legales, ouvertes pendant la revue, gardent ce retour :
   leur bouton Retour ramene a la revue, toujours sous Analyser. */
abonner("ecran", "parties", {
  apres() {
    const relue = typeof isReviewGame !== "undefined" && isReviewGame;
    if (mode !== "play" && !(relue && (mode === "prefs" || mode === "legal"))) partiesRetour = "";
    if (mode === "play" && relue) {
      if (!partiesRetour) partiesRetour = "parties";
      markTab($("tab-play"), false); markTab($("tab-jouer"), false); markTab($("tab-edit"), true);
      if (typeof navRetourMaj === "function") navRetourMaj();
    }
    if (mode === "jouer") partiesRaccourciRendre();
  }
});
