/* chang64 - « Tes erreurs a revoir » dans Analyser (2026-12-02)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Choix d'Alexandre (maquette design/analyser-erreurs, QCM du 02/12) : le menu
 * d'Analyser est classe en deux groupes titres, « Parties et positions » (les
 * trois cartes de parties.js) et « Tes erreurs a revoir » : erreurs en partie,
 * erreurs d'exercices, erreurs au Sprint. Six dessins differents. Une carte
 * sans erreur reste en place et le dit. « Erreurs a revoir » reste dans
 * Resoudre et melange toujours les trois.
 *
 * Rien de nouveau n'est garde : une seule file, prog.mistakeQueue (ui2.js).
 * pj = position tiree d'une partie (coach.js), sp = ratee pendant un Chang
 * Sprint (exerciceRate, ui.js, depuis le 02/12), sinon un exercice. Une carte
 * lance la session de revision habituelle, limitee a sa sorte. Pendant cette
 * session l'onglet Analyser reste allume et « ‹ Analyser » y ramene. */

/* La sorte en cours de revision : "partie", "exercice", "sprint", ou "". */
let anaErr = "";

function anaErrSorte(m) { return m.pj ? "partie" : m.sp ? "sprint" : "exercice"; }

/* La feuille de style voyage avec le programme : la page est pres de son plafond. */
{
  const st = document.createElement("style");
  st.textContent = "#pane-analyser .ana-groupe{grid-column:1/-1;margin:0;font-family:inherit;line-height:1.4}" +
    "#pane-analyser .jouer-carte+.ana-groupe{margin-top:10px}" +
    ".jouer-carte.ana-err:disabled{cursor:default}.jouer-carte.ana-err:disabled:hover{border-color:var(--rule)}" +
    ".jouer-carte.ana-err:disabled .jouer-go{color:var(--sage)}";
  document.head.appendChild(st);
}
function anaErrCartes() {
  return {
    partie: { id: "anaErrPartie", picto: "ana_err_partie", titre: t("Mistakes in games"), desc: t("The moves you missed, one by one. Find the right move, just like a puzzle.") },
    exercice: { id: "anaErrExercice", picto: "ana_err_exercice", titre: t("Mistakes in puzzles"), desc: t("The puzzles you missed come back, further apart each time, until you know them.") },
    sprint: { id: "anaErrSprint", picto: "ana_err_sprint", titre: t("Sprint mistakes"), desc: t("The puzzles you missed in Chang Sprint, to solve again without the clock.") }
  };
}
/* Les deux titres et les trois cartes, une seule fois, au premier passage. */
function anaErrPoser() {
  const cartes = document.querySelector("#pane-analyser .jouer-cartes");
  if (!cartes || $("anaErrPartie")) return;
  const el = (balise, classe, texte) => { const e = document.createElement(balise); e.className = classe; if (texte) e.textContent = texte; return e; };
  cartes.insertBefore(el("h2", "eyebrow ana-groupe", t("Games and positions")), cartes.firstChild);
  cartes.appendChild(el("h2", "eyebrow ana-groupe", t("Your mistakes to review")));
  const liste = anaErrCartes();
  for (const k in liste) {
    const c = liste[k], b = el("button", "jouer-carte ana-err"), tx = el("span", "jouer-texte"), p = document.createElement("span");
    b.type = "button"; b.id = c.id;
    poserHtml(p, pictoHtml(c.picto, "grand"));
    tx.appendChild(el("b", "", c.titre));
    tx.appendChild(el("span", "jouer-desc", c.desc));
    tx.appendChild(el("span", "jouer-go"));
    b.appendChild(p); b.appendChild(tx);
    b.onclick = () => anaErrOuvrir(k);
    cartes.appendChild(b);
  }
}
/* Le bas de chaque carte, a chaque passage sur le menu (parties.js). */
function anaErrRendre() {
  anaErrPoser();
  if (!$("anaErrPartie")) return;
  const dues = erreursEchues(), liste = anaErrCartes();
  for (const k in liste) {
    const b = $(liste[k].id), n = dues.filter(m => anaErrSorte(m) === k).length;
    /* Aucune partie n'a encore donne d'erreur : la carte mene a « Tes parties ». */
    const inviter = k === "partie" && !prog.mistakeQueue.some(m => m.pj);
    b.disabled = !n && !inviter;
    b.querySelector(".jouer-go").textContent = inviter ? t("Analyse a game") + " →"
      : n ? (n === 1 ? t("Review it") : t("Review all {n}", { n: n })) + " →" : t("Nothing to review right now");
  }
}
function anaErrOuvrir(k) {
  const dues = erreursEchues();
  if (!dues.some(m => anaErrSorte(m) === k)) {
    if (k === "partie") { setMode("parties"); goTop(); }
    return;
  }
  anaErr = k;
  revisionEnCours = true; revisionVus.clear();
  for (const m of dues) if (anaErrSorte(m) !== k) revisionVus.add(m.id);
  suiteRevision();
  goTop();
}
/* Plus rien a revoir (suiteRevision, ui2.js) : retour au menu d'Analyser. */
function anaErrFin() {
  if (!anaErr) return false;
  anaErr = "";
  setMode("analyser"); goTop();
  return true;
}
/* « ‹ Analyser » pendant la session (partiesRetourCible, parties.js). */
function anaErrRetour() {
  return anaErr && mode === "puzzles" && $("exPanel") ? { libelle: t("Analyse"), lieu: $("exPanel"), aller: () => { setMode("analyser"); goTop(); } } : null;
}
abonner("ecran", "analyser_erreurs", {
  apres() {
    if (!anaErr) return;
    /* Preferences et pages legales ramenent a l'exercice : la session continue. */
    if (mode === "prefs" || mode === "legal") return;
    if (mode === "puzzles" && solveScreen === "puzzles" && revisionEnCours) {
      markTab($("tab-puzzles"), false); markTab($("tab-edit"), true);
      if (typeof navRetourMaj === "function") navRetourMaj();
      return;
    }
    anaErr = "";
    /* Partie ailleurs : la session s'arrete, comme en revenant au menu de Resoudre. */
    if (mode !== "puzzles") { revisionEnCours = false; revisionId = null; revisionVus.clear(); }
  }
});
