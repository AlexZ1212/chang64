/* chang64 - « Tes parties » dans Analyser, et le raccourci de Jouer (2026-11-29)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Chantier 28, decisions d'Alexandre du 28/11 :
 * - la liste des parties gardees sur l'appareil quitte le bas de Jouer pour
 *   le haut d'Analyser, au-dessus de l'editeur de position (#anaParties, un
 *   bloc de l'ecran « edit », ui3.js) ;
 * - dans Jouer restent « Tes parties en cours » (corr.js) et un raccourci :
 *   « Revoir ta derniere partie » et « Toutes mes parties » (#jouerDerniere) ;
 * - une partie ouverte depuis Analyser garde l'onglet Analyser allume.
 * Le bloc lui-meme (#historyPanel : filtres, « Effacer l'historique », le
 * « i ») est toujours dessine par renderHistory (ui2.js). La carte « Revoir
 * tes parties » d'Apprendre le deplie toujours sur place (apprendre.js).
 *
 * Choix d'interface proposes a Alexandre (QCM du 29/11, en attente) et
 * appliques ici dans leur version recommandee :
 * - Analyser montre les 5 dernieres parties, puis « Voir toutes mes parties » ;
 * - le raccourci est sous les trois cartes, et absent tant qu'aucune partie
 *   n'est finie ;
 * - une partie rouverte depuis Analyser a un bouton « ‹ Tes parties » en haut
 *   de la revue (navRetourCible, navigation.js) ;
 * - une partie en cours (ordinateur, direct) remplace la liste par une phrase
 *   et « Retour a la partie » : rouvrir une ancienne partie l'effacerait. */

const PARTIES_REPLI = 5;
let partiesDeplie = false;          /* « Voir toutes mes parties » touche */
let partiesDepuisAnalyser = false;  /* la partie relue a ete ouverte depuis Analyser */

/* ---------- Analyser ---------- */
function partiesChez() { const hp = $("historyPanel"), c = $("anaParties"); return !!hp && !!c && hp.parentNode === c; }
/* Le bouton « Voir toutes mes parties (N) », sous la liste, seulement en
   Analyser et quand la liste a plus de cinq lignes. Rappele a chaque fois que
   renderHistory redessine la liste (filtre, partie gardee, effacement). */
function partiesRepli() {
  const box = $("historyList"); if (!box) return;
  const chez = partiesChez(), n = box.querySelectorAll(".history-item").length;
  box.classList.toggle("replie", chez && !partiesDeplie);
  let b = $("partiesVoir");
  const montrer = chez && !partiesDeplie && n > PARTIES_REPLI;
  if (!montrer) { if (b) b.hidden = true; return; }
  if (!b) {
    b = document.createElement("button");
    b.type = "button"; b.id = "partiesVoir"; b.className = "btn parties-voir";
    b.addEventListener("click", () => {
      partiesDeplie = true; partiesRepli();
      const l = $("historyList").querySelectorAll(".history-item")[PARTIES_REPLI];
      if (l) try { l.focus({ preventScroll: true }); } catch (e) {}
    });
  }
  if (b.parentNode !== box.parentNode || b.previousElementSibling !== box) box.after(b);
  const txt = t("See all my games ({n})", { n: n });
  if (b.textContent !== txt) b.textContent = txt;
  b.hidden = false;
}
/* Une partie se joue (contre l'ordinateur, ou en direct) : la liste laisse la
   place a une phrase et a « Retour a la partie » (data-retour-jeu,
   navigation.js). L'editeur, dessous, reste utilisable. */
function partiesAnalyserRendre() {
  const hp = $("historyPanel"), enCours = $("anaPartiesEnCours"); if (!hp || !enCours) return;
  /* Meme garde que la carte d'Apprendre (apPartieEnAttente) : navPartie seul
     prend une partie relue pour une partie en cours. */
  let occupe = false;
  try { occupe = (typeof partieOrdiEnAttente === "function" && partieOrdiEnAttente()) || (typeof jouerPartieAmi === "function" && jouerPartieAmi()); } catch (e) {}
  if (partiesChez()) hp.classList.toggle("hide", occupe);
  enCours.classList.toggle("hide", !occupe);
  /* La liste n'est pas redessinee ici : renderHistory la tient a jour (partie
     gardee, effacement, langue, compte), et son message sans partie est tire
     au hasard parmi plusieurs (t), qu'on ne veut pas voir changer a chaque visite. */
  if (occupe) $("anaPartiesEnCoursTexte").textContent = t("You have a game in progress. Finish it before reviewing another one.");
  partiesRepli();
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
  partiesDepuisAnalyser = false;
  ouvrirPartieGardee(d.g, d.source);
  goTop();
}

/* ---------- Ouvrir une partie depuis Analyser ---------- */
/* La ligne touchee ouvre la partie (son onclick, ui2.js), puis l'evenement
   remonte ici : l'onglet Analyser reste allume, comme pour un PGN charge. */
{
  const c = $("anaParties");
  if (c) {
    let depuis = "";
    c.addEventListener("click", () => { depuis = mode; }, true);
    c.addEventListener("click", e => {
      const item = e.target.closest && e.target.closest("#historyList .history-item");
      const avant = depuis; depuis = "";
      if (!item || avant !== "edit" || mode !== "play") return;
      partiesDepuisAnalyser = true;
      markTab($("tab-play"), false); markTab($("tab-jouer"), false); markTab($("tab-edit"), true);
      if (typeof navRetourMaj === "function") navRetourMaj();
      goTop();
    });
  }
}
/* Le bouton « ‹ Tes parties » en haut de la revue (navRetourCible,
   navigation.js) : null s'il n'a rien a faire la. */
function partiesRetourCible() {
  if (!partiesDepuisAnalyser || mode !== "play" || typeof isReviewGame === "undefined" || !isReviewGame) return null;
  const lieu = $("statusPanel"); if (!lieu) return null;
  return { libelle: t("Your games"), lieu: lieu, aller: () => { setMode("edit"); goTop(); } };
}

/* La liste se redessine : le bouton de repli suit. */
if ($("historyList") && typeof MutationObserver === "function")
  new MutationObserver(() => partiesRepli()).observe($("historyList"), { childList: true });

if ($("jouerDerniereRevoir")) {
  $("jouerDerniereRevoir").onclick = partiesRevoirDerniere;
  $("jouerDerniereToutes").onclick = () => { setMode("edit"); goTop(); };
}

/* Abonne du point "ecran" (aiguillage.js) : en arrivant sur Analyser ou sur
   Jouer, le bloc se met a jour ; en quittant la revue, le retour vers
   Analyser s'oublie. */
abonner("ecran", "parties", {
  apres() {
    if (mode !== "play") partiesDepuisAnalyser = false;
    if (mode === "edit") partiesAnalyserRendre();
    else if (mode === "jouer") partiesRaccourciRendre();
  }
});
