/* Couleur qui joue (refonte UI, 2026-12-06) : maquette des deux codes devant
   « Les Blancs jouent... » sur l'ecran d'exercice. window.__roi vaut "carre"
   (le petit carre des pendules) ou "roi" (le roi dans un carre vert encadre
   de creme, signe du 02/12). Pose dans le Chrome du banc ; le site n'est pas
   touche. */
(function () {
  const re = /^(Les\s(Blancs|Noirs)\sjouent|Wei(ß|ss)|Schwarz)/;
  const cible = [...document.querySelectorAll("body *")].reverse().find(e => e.offsetParent && re.test((e.textContent || "").trim()) && !e.querySelector("div,p,h1,h2,h3,h4,section"));
  if (!cible) return;
  const blanc = /Blancs|Wei/.test(cible.textContent);
  const s = document.createElement("span");
  if (window.__roi === "roi") {
    s.style.cssText = "flex:none;width:30px;height:30px;border-radius:6px;background:var(--board);box-shadow:inset 0 0 0 2px var(--bone);display:inline-flex;align-items:center;justify-content:center";
    s.innerHTML = typeof pieceSVG === "function" ? pieceSVG("k", blanc ? "w" : "b") : "";
    const v = s.querySelector("svg"); if (v) { v.style.width = "24px"; v.style.height = "24px"; }
  } else {
    const ref = document.getElementById("clockTopSwatch"), cs = ref && getComputedStyle(ref);
    s.style.cssText = "flex:none;width:14px;height:14px;border-radius:3px;box-shadow:inset 0 0 0 1.5px var(--sage);background:" + (blanc ? "#F4F1EA" : "#111");
  }
  cible.style.display = "flex"; cible.style.alignItems = "center"; cible.style.gap = "10px";
  cible.prepend(s);
})();
