/* ==========================================================
   PROVISION HORS LIGNE (2026-12-05)
   ========================================================== */
/* Essai d'Alexandre sur iPhone le 05/12, application installee :
   1. application quittee, mode avion, ouverture : Resoudre n'avait aucun
      exercice ;
   2. quelques exercices faits en ligne, puis mode avion : trois ou quatre
      exercices seulement.
   Le premier venait du service worker (une publication effacait le cache des
   exercices, voir BANQUE_CACHE dans build_site.js), le second de la montee
   de niveau : trois reussites de suite font passer au niveau suivant, dont
   rien n'avait encore ete charge.
   Ici, quand le reseau est la, on range d'avance ce qu'il faut pour jouer
   sans reseau : l'index et le premier morceau (500 exercices) du niveau du
   joueur, du niveau au-dessus et du niveau au-dessous, les petits fichiers
   de Resoudre, et les textes d'Apprendre dans la langue de la page. Il
   suffit de les demander : le service worker les garde au passage. Un
   fichier de la banque deja garde est servi par le cache, sans reseau.
   Rien n'est demande hors ligne, ni en economie de donnees, ni sans service
   worker (rien ne serait garde). Environ 450 Ko la premiere fois, bien sous
   le plafond de 5 Mo (DATA_PLAFOND dans sw.js).
   Le morceau 0 suffit : prog.seen ne retient que les 200 derniers exercices
   vus, il en reste donc au moins 300 neufs dans un morceau de 500. */
let provisionNiveau = null, provisionMinuteur = null;
function provisionPossible() {
  try {
    if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller) return false;
    if (navigator.onLine === false) return false;
    const c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""))) return false;
    return typeof fetch === "function";
  } catch (e) { return false; }
}
function provisionListe(lvl) {
  const max = typeof LEVELS !== "undefined" && LEVELS.length ? LEVELS.length : 8;
  const l = typeof LANG === "string" ? LANG : "en";
  const liste = ["/data/theme-counts.json", "/data/theme-levels.json", "/data/jour.json"];
  for (const n of [lvl, lvl + 1, lvl - 1]) if (n >= 1 && n <= max) liste.push("/data/level-" + n + ".json", "/data/level-" + n + "-0.json");
  for (const f of ["chemin", "lecons", "fiches", "finales"]) liste.push("/data/" + f + "-" + l + ".json");
  return liste;
}
/* Un fichier a la fois, pour ne pas gener ce que le joueur demande. */
function provisionHorsLigne() {
  clearTimeout(provisionMinuteur);
  if (!provisionPossible()) return;
  const lvl = (typeof prog === "object" && prog && +prog.level) || 1;
  provisionNiveau = lvl;
  provisionListe(lvl).reduce((p, u) => p.then(() => fetch(u).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)), Promise.resolve());
}
function provisionPlusTard(ms) {
  clearTimeout(provisionMinuteur);
  provisionMinuteur = setTimeout(provisionHorsLigne, ms);
}
/* Le niveau a change (montee ou descente) : on range les voisins du nouveau. */
function provisionSuivreNiveau() {
  if (typeof prog === "object" && prog && provisionNiveau !== null && +prog.level !== provisionNiveau) provisionPlusTard(1500);
}
try {
  if (document.readyState === "complete") provisionPlusTard(4000);
  else window.addEventListener("load", () => provisionPlusTard(4000));
  window.addEventListener("online", () => provisionPlusTard(2000));
  /* Un service worker neuf (publication) efface l'ancien cache de la banque
     quand il prend la main : ce qui vient d'etre range sous l'ancien est
     perdu. On recommence sous le nouveau. */
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("controllerchange", () => provisionPlusTard(1500));
  if (typeof abonner === "function") abonner("exercice:charge", "provision", { apres() { provisionSuivreNiveau(); } });
} catch (e) {}
