/* Maquette du rappel des tournois (2026-12-01), a coller apres
   design/mes-tournois/maquette.js dans la console du site construit. Rien
   n'est code : le HTML est pose a la main dans les vrais blocs du site (carte
   du prochain tournoi de « Mes tournois », carte du tournoi dans Jouer), avec
   leurs vraies classes CSS. Usage : await RTQ("bouton") ; cas : bouton,
   choix, autoriser, ios, regle, jouer. */
(function () {
  const E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const CLOCHE = "M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z";
  const cloche = '<svg viewBox="0 0 256 256" width="18" height="18" fill="currentColor" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="' + CLOCHE + '"/></svg>';
  const bascule = (txt, on) => '<button type="button" class="adapte cp-prive" role="switch" aria-checked="' + on + '"><span class="adapte-pastille" aria-hidden="true"></span><span class="adapte-texte">' + E(txt) + "</span></button>";
  const bouton = (txt, prim) => '<div class="cpd-boutons"><button type="button" class="btn' + (prim ? " primary" : "") + '">' + txt + "</button></div>";
  const css = document.createElement("style");
  css.textContent = ".rt-bloc{margin-top:10px;padding-top:10px;border-top:1px solid var(--rule)}.rt-bloc .adapte{margin:0 0 6px}.rt-bloc .cp-note{margin:4px 0 8px}" +
    ".rt-etat{margin:8px 0 10px;font-size:13.5px;color:var(--chalk)}.rt-jouer{display:flex;justify-content:center;margin:8px 0 0;grid-column:1/-1}";
  document.head.appendChild(css);
  const carte = () => document.querySelector("#menuTournoisVue .mt-prochain");
  const remplacerFin = h => { const c = carte(); const n = c.querySelector(".cp-note, .cpd-boutons"); c.querySelectorAll(".cp-note, .cpd-boutons").forEach(x => x.remove()); c.insertAdjacentHTML("beforeend", h); };
  window.RTQ = async nom => {
    if (nom === "jouer") {
      /* La carte du tournoi dans Jouer, un samedi a 15 h : dessinee par le vrai code. */
      menuFermer(); await new Promise(r => setTimeout(r, 300));
      setMode("jouer");
      await lotCharger("tournoi");
      TN.lu = 0; await tnLire(true);
      const sam = TN.j.prochain.debut; TN.ecart = sam - 2 * 3600e3 - Date.now();
      tnCarteDessiner();
      const c = document.getElementById("tnCarte");
      document.querySelectorAll(".rt-jouer").forEach(x => x.remove());
      c.insertAdjacentHTML("afterend", '<div class="rt-jouer"><button type="button" class="btn">' + cloche + E("Me prévenir") + "</button></div>");
      c.scrollIntoView({ block: "start" }); window.scrollBy(0, -12);
      return 1;
    }
    await MTQ(nom === "ios" || nom === "autoriser" ? "plusieurs" : "plusieurs");
    if (nom === "bouton") remplacerFin('<p class="cp-note">' + E("L'inscription ouvre 10 minutes avant le début.") + "</p>" + bouton(cloche + E("Me prévenir")));
    if (nom === "choix") remplacerFin('<div class="rt-bloc"><p class="cpd-titre">' + E("Me prévenir à 16:50, quand l'entrée ouvre") + "</p>" +
      bascule("Le samedi", true) + bascule("Le dimanche", false) +
      '<p class="cp-note">' + E("Une notification sur cet appareil. Tu peux l'enlever à tout moment.") + "</p>" + bouton(E("Fermer")) + "</div>");
    if (nom === "autoriser") remplacerFin('<div class="notifs-carte"><b>' + E("Pour être prévenu, autorise les notifications sur cet appareil.") + "</b><span>" + E("Sur cet appareil, jamais entre 22 h et 8 h.") + "</span>" +
      '<span class="notifs-boutons"><button type="button" class="btn primary">' + E("Autoriser") + '</button><button type="button" class="btn">' + E("Non merci") + "</button></span></div>");
    if (nom === "ios") remplacerFin('<div class="notifs-carte"><b>' + E("Sur iPhone et iPad, installe chang64 pour être prévenu.") + "</b>" +
      '<span class="notifs-boutons"><button type="button" class="btn primary">' + E("Voir comment") + '</button><button type="button" class="btn">' + E("Non merci") + "</button></span></div>");
    if (nom === "regle") remplacerFin('<p class="rt-etat">' + cloche + E("Prévenu le samedi à 16:50") + "</p>" + bouton(E("Modifier")));
    await new Promise(r => setTimeout(r, 300));
    return 1;
  };
})();
