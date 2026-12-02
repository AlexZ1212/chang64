/* chang64 - les sections du chemin d'Apprendre (2026-12-01)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Decisions d'Alexandre (01/12/2026, QCM de la section Tactique) :
 * - un titre par section dans la liste des chapitres (« Section 1, Les
 *   bases », « Section 2, Tactique »...), la numerotation des chapitres
 *   continue d'une section a l'autre ;
 * - une section dont tous les chapitres sont passes (lecons finies, boss
 *   battu ou perdu trois fois) se replie en une seule carte, sauf la derniere
 *   section du chemin ; toucher la carte la deplie jusqu'a ce qu'on quitte
 *   l'onglet ;
 * - les sections suivantes se voient tout de suite, leurs chapitres fermes
 *   comme les autres.
 *
 * Les sections viennent de chemin/plan.json (chemin_build.js) : CHEMIN_PLAN
 * porte la section de chaque chapitre (s), data/chemin-<langue>.json leurs
 * titres. Colle juste apres apprendre.js (badges_build.js). */
const cheminDeplies = new Set();   /* sections depliees a la main, le temps de la visite */

/* Les chapitres de la section k, par leur rang dans le chemin. */
function sectionChapitres(k) {
  const r = [];
  CHEMIN_PLAN.forEach((c, i) => { if ((c.s | 0) === k) r.push(i); });
  return r;
}
/* Repliee : tous ses chapitres sont passes, une section la suit, et le joueur
   ne l'a pas depliee. */
function sectionRepliee(k) {
  const S = cheminD && cheminD.sections;
  if (!S || k >= S.length - 1 || cheminDeplies.has(k)) return false;
  const L = sectionChapitres(k);
  return L.length > 0 && L.every(i => cheminPasse(i));
}
function sectionsPoser() {
  const S = cheminD && cheminD.sections, liste = $("apChemin");
  if (!S || !S.length || !liste) return;
  S.forEach((s, k) => {
    const b = liste.querySelector('.ap-chap[data-ch="' + s.de + '"]');
    if (!b) return;
    const li = document.createElement("li");
    li.className = "ap-section";
    poserHtml(li, '<span class="ap-sec-num">' + echapper(t("Section {n}", { n: k + 1 })) + "</span><h3>" + echapper(s.titre) + "</h3>" +
      (s.desc ? "<p>" + echapper(s.desc) + "</p>" : ""));
    liste.insertBefore(li, b.parentNode);
    if (!sectionRepliee(k)) return;
    const L = sectionChapitres(k);
    for (const i of L) { const x = liste.querySelector('.ap-chap[data-ch="' + CHEMIN_PLAN[i].id + '"]'); if (x) x.parentNode.hidden = true; }
    const tousBattus = L.every(i => !CHEMIN_PLAN[i].boss || cheminEtat(i).boss);
    const carte = document.createElement("li"), bt = document.createElement("button");
    bt.type = "button";
    bt.className = "ap-chap fait ap-replie";
    bt.dataset.section = String(k);
    const titre = t("All chapters finished"),
      sous = (tousBattus ? t("Lessons done, bosses beaten") : t("Lessons done")) + " | " + t("Review →");
    poserHtml(bt, '<span class="ap-num" aria-hidden="true">' + L.length + '</span><span class="ap-txt"><b>' + echapper(titre) + "</b>" +
      '<span class="ap-sub">' + echapper(sous) + "</span></span>");
    bt.setAttribute("aria-label", s.titre + ". " + titre + ". " + sous);
    bt.setAttribute("aria-expanded", "false");
    bt.onclick = () => {
      cheminDeplies.add(k);
      apRendre();
      const p = $("apChemin").querySelector('.ap-chap[data-ch="' + s.de + '"]');
      if (p) p.focus();
    };
    carte.appendChild(bt);
    liste.insertBefore(carte, li.nextSibling);
  });
}
/* Apres le dessin de l'onglet (point « apprendre:rendu », aiguillage.js). */
abonner("apprendre:rendu", "chemin_sections", { apres() { try { sectionsPoser(); } catch (e) {} } });
/* Quitter l'onglet replie a nouveau les sections finies : apprendre.js,
   abonne « apprendre » du point « ecran », vide cheminDeplies. */
