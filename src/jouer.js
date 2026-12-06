/* chang64 - l'onglet « Jouer » et les pictogrammes des cartes (2026-11-19)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Un seul onglet « Jouer » (decision d'Alexandre, apres comparaison avec
 * Lichess et Chess.com) : il ouvre sur deux grandes cartes, « Contre
 * l'ordinateur » et « Contre un ami », qui menent chacune a son propre ecran.
 * Les deux jeux ne sont pas fusionnes, seule la porte d'entree est commune.
 *
 * Les anciens onglets #tab-play et #tab-friend restent dans la page, masques,
 * avec leur comportement d'avant : tout ce qui les declenche (liens profonds,
 * cartes de l'accueil, tests) continue de marcher. L'onglet visible est
 * #tab-jouer ; il reste allume dans les trois cas (choix, ordinateur, ami).
 *
 * PICTOS vient de pictos_build.js (colle juste avant ce fichier). */
function pictoHtml(nom, taille) {
  if (typeof PICTOS === "undefined" || !PICTOS[nom]) return "";
  return '<span class="picto' + (taille ? " " + taille : "") + '" aria-hidden="true"><svg viewBox="-24 -24 48 48" focusable="false">' + PICTOS[nom] + "</svg></span>";
}
/* Le picto de chaque carte de Resoudre et de chaque rubrique d'Explorer. */
const PICTOS_RESOUDRE = { cardSolvePuzzles: "exercices", cardSolveDaily: "jour", cardSolveDuel: "defi", cardSolveMistakes: "erreurs",
  cardSolveSprint: "sprint", cardSolveCoord: "coord", cardSolveOuvertures: "ouvertures", cardSolveEndgames: "finales", cardSolveMotifs: "motif" };
const PICTOS_EXPLORER = { openings: "ouvertures", learn: "regles", glossary: "lexique", endgames: "finales", traps: "pieges", puzzles: "biblio" };

/* Une partie contre l'ordinateur est-elle en cours ? Alors « Jouer » y ramene
   au lieu de reposer la question. */
function jouerPartieOrdi() {
  try {
    /* Une partie revue (rouverte, chargee en PGN) n'est pas en cours : Jouer
       ouvre ses cartes (2026-11-29, accord d'Alexandre). */
    if (typeof isReviewGame !== "undefined" && isReviewGame) return false;
    if (mode === "play") return !!gameStarted && !resultInfo;
    return !!(mainGame && mainStarted);
  } catch (e) { return false; }
}
/* Une partie par correspondance ouverte a l'ecran ne retient pas l'onglet :
   elle attend sur le serveur, et « Jouer » ramene a la liste des parties. */
function jouerPartieAmi() { return typeof directOccupe === "function" && directOccupe() && !(typeof directEstCorr === "function" && directEstCorr()); }

/* Eleve d une Classe (cp.classe, pose par classes_ecrans.js) : pas
   d adversaire au hasard. */
function jouerProtege() { return typeof cp !== "undefined" && !!cp && cp.classe === 1; }
function jouerRendre() {
  const p = $("pane-jouer"); if (!p) return;
  /* « Tes parties en cours » : la liste se redessine a chaque arrivee sur cet
     ecran, pour un visiteur aussi (sa partie par lien y figure, 2026-11-22). */
  if (typeof corrRendre === "function") corrRendre();
  /* Le tournoi du week-end (tournoi.js) : la carte, le samedi et le dimanche. */
  if (typeof tnJouer === "function") tnJouer();
  /* Le direct est reserve aux membres : un visiteur lit la partie par lien,
     qu'il peut jouer tout de suite (2026-11-21, ouverture a tous). */
  const direct = typeof DIRECT_OUVERT !== "undefined" && DIRECT_OUVERT && typeof estMembre === "function" && estMembre();
  const d = $("jouerAmiTexte");
  if (d) d.textContent = t(direct ? "You choose your opponent: invite a member by username, live on the clock or by correspondence."
    : "Every move becomes a link. Send it on WhatsApp or Messenger, your friend replies whenever they like. Nothing to install, and no excuse not to play.");
  for (const [id, nom] of [["jouerOrdiPicto", "ordinateur"], ["jouerAmiPicto", "ami"], ["jouerEnLignePicto", "enligne"]]) {
    const e = $(id); if (e && !e.firstChild) poserHtml(e, pictoHtml(nom, "grand"));
  }
  /* « Contre un joueur en ligne » : reservee aux membres. Un visiteur la voit
     verrouillee, et elle le mene a la creation de compte. */
  const c = $("jouerEnLigne"), go = $("jouerEnLigneGo");
  /* Eleve d une Classe (2026-11-30, choix A d Alexandre) : la carte reste,
     grisee, et dit pourquoi ; le serveur refuse aussi (403 protege). */
  const protege = jouerProtege();
  if (c && go) {
    c.classList.toggle("verrou", !direct || protege);
    go.textContent = t(protege ? "Closed while you are in a class" : direct ? "Find an opponent →" : "Free with an account →");
  }
}

/* L'ecran du choix (2026-11-28, registre des ecrans, aiguillage.js). Il
   passait par l'ecran Explorer pour tout masquer, puis rallumait son onglet a
   la main ; il se declare maintenant comme les autres. L'onglet Jouer reste
   allume sur les ecrans « play » et « friend » : c'est ecrit dans leurs
   fiches (ui.js). */
if ($("pane-jouer")) ecranDeclarer("jouer", { onglets: ["tab-jouer"], blocs: ["pane-jouer"], habille: "corps", ouvrir() { jouerRendre(); } });

if ($("tab-jouer")) {
  $("tab-jouer").onclick = () => {
    setMode(jouerPartieOrdi() ? "play" : jouerPartieAmi() ? "friend" : "jouer");
    goTop();
  };
  /* Apres une relecture, la partie relue reste rangee (mainGame) : la carte
     prepare une nouvelle partie au lieu de la rouvrir (2026-11-29). */
  $("jouerOrdi").onclick = () => {
    if (typeof isReviewGame !== "undefined" && isReviewGame) { mainGame = null; mainStarted = false; }
    setMode("play"); goTop();
  };
  $("jouerAmi").onclick = () => { setMode("friend"); if (typeof amiCadenceDefaut === "function") amiCadenceDefaut(); if (typeof amiModeRegler === "function") amiModeRegler(amiModeDefaut()); goTop(); };
  if ($("jouerEnLigne")) $("jouerEnLigne").onclick = () => {
    if (!(typeof estMembre === "function" && estMembre())) { if (typeof menuOuvrir === "function") { menuOuvrir(); menuVue("compte"); } return; }
    if (jouerProtege()) return;
    setMode("friend"); if (typeof amiCadenceDefaut === "function") amiCadenceDefaut(); if (typeof amiModeRegler === "function") amiModeRegler("hasard"); goTop();
  };
  /* La carte de l'accueil mene au meme ecran, dans son etat par defaut. */
  if ($("cardFriend")) $("cardFriend").addEventListener("click", () => { if (typeof amiCadenceDefaut === "function") amiCadenceDefaut(); if (typeof amiModeRegler === "function") amiModeRegler(amiModeDefaut()); });
}

/* Les cartes de Resoudre recoivent leur picto a gauche ; leur texte est
   regroupe pour que la mise en page ne depende pas du nombre de lignes. */
for (const id in PICTOS_RESOUDRE) {
  const c = $(id);
  if (!c || c.querySelector(".picto")) continue;
  const texte = document.createElement("span");
  texte.className = "solveCard-texte";
  while (c.firstChild) texte.appendChild(c.firstChild);
  c.insertAdjacentHTML("afterbegin", pictoHtml(PICTOS_RESOUDRE[id]));
  c.appendChild(texte);
  c.classList.add("avec-picto");
}
/* Les trois cartes de l'accueil portent les memes pictos que les ecrans ou
   elles menent : meme dessin pour « contre l'ordinateur » ici et dans Jouer. */
for (const [id, nom] of [["icoPlay", "ordinateur"], ["icoPuzzles", "exercices"], ["icoFriend", "ami"]]) {
  const e = $(id), h = pictoHtml(nom);
  if (e && h) { poserHtml(e, h); e.classList.add("avec-picto"); }
}
/* Parties entre membres qui attendent : le carre de notification et la ligne
   « Parties en cours » du menu portent les deux pions de la carte « Contre un
   ami » (2026-11-22, choix d'Alexandre : l'enveloppe faisait penser a un message). */
if (typeof PICTOS !== "undefined" && PICTOS.ami) {
  const c = $("carreDessin");
  if (c && !c.firstChild) poserHtml(c, '<svg viewBox="-24 -24 48 48" focusable="false">' + PICTOS.ami + "</svg>");
  const s = document.querySelector("#menuCorrLigne svg.tiroir-ico");
  if (s) { s.setAttribute("viewBox", "-24 -24 48 48"); poserHtml(s, PICTOS.ami); }
}
/* Menu : « Duels entre membres » porte le dessin des fenetres de duel et de la
   carte « Duel d'exercices ». Un meme symbole, une meme forme : deux cavaliers
   face a face (refonte UI, lot 2, 2026-12-06 ; avant, deux epees croisees).
   Le dessin est large et bas : sa fenetre est recadree sur lui (classe duo,
   template.html) pour que les cavaliers gardent une taille lisible. */
{
  const s = document.querySelector('[data-vue-defis-membres] svg.tiroir-ico');
  if (s && typeof PICTOS !== "undefined" && PICTOS.defi) { s.setAttribute("viewBox", "-24 -16.5 48 33"); s.classList.add("duo"); poserHtml(s, PICTOS.defi); }
}
