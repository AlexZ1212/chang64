/* chang64 - les autres coups acceptes au milieu d'une suite (2026-12-05)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Section Combinaisons (chapitres 36 a 38), reponse d'Alexandre au QCM 3 :
 * au milieu d'une suite, un autre coup peut faire mat aussi vite que celui de
 * la lecon (le moulin : chaque coup de la tour sur la colonne donne echec a la
 * decouverte). Ces coups, releves par Stockfish, sont ecrits dans le fichier
 * du chapitre : ex.suiteAussi = { <indice dans ex.suite> : [coups uci] }
 * (chemin/LISEZ-MOI.md). Joue l'un d'eux, l'exercice est reussi tout de suite,
 * avec sa phrase de fin. Rien de visuel en plus.
 *
 * Abonne au point « lecon:essai » (debutEssai, ui3.js) : remplace le coeur
 * pour ces coups-la seulement. Colle apres chemin_sections.js (badges_build.js). */
abonner("lecon:essai", "chemin_aussi", {
  avant(e) {
    const m = e.args[0], ex = e.args[1], k = lecon.suite;
    if (!m || !ex || !ex.suiteAussi || !ex.suite || !(k >= 0) || k >= ex.suite.length) return;
    const l = ex.suiteAussi[k], uci = game.uci(m);
    if (!l || uci === ex.suite[k] || !l.includes(uci)) return;
    selected = -1;
    game.makeMove(m); lastMove = m; marks = {}; legalCache = []; lecon.suite = -1;
    render();
    /* 2026-12-09 : phrase de fin qui reste vraie (leconFinAutre, ui3.js). */
    debutReussi(typeof leconFinAutre === "function" ? leconFinAutre(ex, k, uci) : ex);
    e.remplacer(undefined);
  }
});
