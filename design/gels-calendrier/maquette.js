/* Maquette des gels de serie (01/12/2026) : jours geles dans le calendrier
   de l'Exercice du jour, et l'explication des gels.
   A coller dans la console du VRAI site construit (src/site, servi en local).
   Elle dessine avec les vraies classes du site, sur des donnees inventees.
   Rien n'est enregistre ni envoye.
   Usage : GELM.cal("avant"|"apres", "A"|"B") ; GELM.vue() ; GELM.annonce(). */
(function () {
  const E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const FLOCON = '<svg viewBox="0 0 256 256" aria-hidden="true">' + OBJ_ICONES.gel + "</svg>";
  const css = `
.cal-day{position:relative}
.cal-day.gele{background-color:var(--ink);background-image:linear-gradient(rgba(127,203,239,.16),rgba(127,203,239,.16));border:1px solid #7FCBEF;color:#9FD9F2;font-weight:600}
.cal-day.gel-pret{background-color:var(--ink);border:1px dashed #7FCBEF;color:#9FD9F2;font-weight:600}
.cal-day .cal-flocon{position:absolute;top:2px;right:2px;width:10px;height:10px;fill:#9FD9F2}
.gelB .cal-day.gele,.gelB .cal-day.gel-pret{font-size:0}
.gelB .cal-day .cal-flocon{position:static;width:18px;height:18px}
.cal-legend .cal-day .cal-flocon{display:none}
.objv-gel-aide{margin:12px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-size:13px;line-height:1.5;color:var(--sage)}
.objv-gel-aide li{display:flex;gap:8px}
.objv-gel-aide li::before{content:"";flex:none;width:6px;height:6px;margin-top:8px;border-radius:50%;background-color:#7FCBEF}
.objv-gel-aide b{color:var(--chalk);font-weight:600}
`;
  if (!document.getElementById("gelmCss")) { const s = document.createElement("style"); s.id = "gelmCss"; s.textContent = css; document.head.appendChild(s); }

  /* Novembre 2026, « aujourd'hui » = le 30. Une serie du 10 au 27, avec un
     jour gele le 19 (gel deja utilise), puis le 28 et le 29 manques. */
  function grille(etat, variante) {
    const auj = 30, faits = new Set(), geles = new Set([19]);
    for (let d = 10; d <= 27; d++) if (d !== 19) faits.add(d);
    [3, 4, 6].forEach(d => faits.add(d));
    if (etat === "apres") { faits.add(30); geles.add(28); geles.add(29); }
    const prets = etat === "avant" ? new Set([28, 29]) : new Set();
    const serie = new Set(); if (etat === "apres") serie.add(30);
    for (let d = 27; d >= 10; d--) if (faits.has(d)) serie.add(d);
    const wk = WEEKDAY_SHORT.fr;
    let h = '<div class="cal-head"><button type="button" class="cal-nav">‹</button><span class="cal-title">novembre 2026</span><button type="button" class="cal-nav" disabled>›</button></div><div class="cal-grid' + (variante === "B" ? " gelB" : "") + '">';
    for (const d of wk) h += '<div class="cal-dow">' + d + "</div>";
    for (let i = 0; i < 6; i++) h += '<div class="cal-day empty"></div>';
    for (let d = 1; d <= 30; d++) {
      const c = ["cal-day"];
      let fl = false;
      if (geles.has(d)) { c.push("gele"); fl = true; }
      else if (prets.has(d)) { c.push("gel-pret"); fl = true; }
      else if (faits.has(d)) c.push("done");
      else if (d === auj) c.push("todo");
      else c.push("missed");
      if (d === auj) c.push("today");
      if (serie.has(d) && !geles.has(d)) c.push("streak");
      h += '<div class="' + c.join(" ") + '">' + (fl ? FLOCON.replace("<svg", '<svg class="cal-flocon"') : "") + d + "</div>";
    }
    return h + "</div>";
  }
  function legende() {
    const items = [
      ["cal-day todo today", "Aujourd’hui, à faire"],
      ["cal-day done today", "Réussi aujourd’hui"],
      ["cal-day done", "Réussi, jour passé"],
      ["cal-day missed", "Pas réussi"],
      ["cal-day gel-pret", "Un gel va le sauver"],
      ["cal-day gele", "Sauvé par un gel"],
      ["cal-day done streak", "Série en cours"],
      ["cal-day future", "À venir"]
    ];
    return items.map(([c, l]) => '<span><i class="' + c + '" aria-hidden="true"></i>' + E(l) + "</span>").join("");
  }
  function cal(etat, variante) {
    if (typeof menuFermer === "function") try { menuFermer(); } catch (e) {}
    document.querySelectorAll("[id^='pane-']").forEach(p => p.classList.add("hide"));
    const p = document.getElementById("pane-calendar"); p.classList.remove("hide");
    renderFullCalendar();
    document.getElementById("calFull").innerHTML = grille(etat, variante || "A");
    document.getElementById("calLegend").innerHTML = legende();
    let n = document.getElementById("gelmNote");
    if (!n) { n = document.createElement("p"); n.id = "gelmNote"; n.className = "note"; document.getElementById("calLegend").after(n); }
    n.textContent = etat === "avant"
      ? "Tu as manqué 2 jours et tu as 2 gels. Réussis l’Exercice du jour : ils sauveront ta série."
      : "";
    n.hidden = etat !== "avant";
    window.scrollTo(0, 0);
  }
  function vue() {
    const c = objEtat(); c.gels = 1;
    menuOuvrir(); menuVue("objectif");
    const g = document.querySelector("#menuObjectifVue .objv-gels");
    if (!g) return;
    let u = g.querySelector(".objv-gel-aide");
    if (!u) { u = document.createElement("ul"); u.className = "objv-gel-aide"; g.appendChild(u); }
    u.innerHTML = [
      "Un gel protège ta série de jours de l’Exercice du jour.",
      "<b>Tu n’as rien à faire.</b> Si tu manques un jour, un gel s’active tout seul quand tu reviens réussir l’Exercice du jour. Un gel par jour manqué.",
      "Tu en gagnes un tous les 7 jours d’objectif atteint, ou avec une semaine parfaite de défis.",
      "Tu en gardes 2 au plus."
    ].map(x => "<li><span>" + x + "</span></li>").join("");
    setTimeout(() => { const b = g.closest(".objv-bloc") || g; b.scrollIntoView({ block: "center" }); }, 400);
  }
  function annonce(type) {
    if (type === "parfait") objAnnoncer("parfait", "Semaine parfaite !", "Tu gagnes un gel. Il protège ta série tout seul si tu manques un jour.");
    else objAnnoncer("gel", "Gel gagné !", "Il protège ta série tout seul si tu manques un jour. Touche pour en savoir plus.");
    const b = document.getElementById("objAnnonce"); if (b) clearTimeout(b._t);
  }
  window.GELM = { cal: cal, vue: vue, annonce: annonce };
})();
