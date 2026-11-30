/* Mesure des debordements des ecrans des classes (phase 4, 2026-11-30).
   A charger dans le vrai site construit, connecte a un compte, la fenetre a
   360 px de large : MESURE.tout() rend, pour la langue de la page, la liste
   des ecrans ou un element depasse de sa boite (hors des bandes qui defilent
   volontairement sur une ligne : .cl-tab, .cl-boutons, .cl-themes, .cl-ligne,
   .defile). Le serveur est simule : clApi est remplace le temps de la mesure. */
(function () {
  const J = 86400000, now = Date.now();
  const membres = [
    { p: "Tigre_vert", s: 42, n: 910, j: 6, venu: 1, jours: 0, a: [["debut", 5, 0], ["regles", 4, 0]], o: [], pa: [5, 3, 1, 1] },
    { p: "Cavalier_noir_99", s: 31, n: 1845, j: 13, venu: 1, jours: 0, a: [["debut", 5, 0]], o: [], pa: [34, 20, 4, 10] },
    { p: "Pingouin_7", s: 0, n: 800, j: 0, venu: 0, jours: 9, a: null, o: null, pa: null }
  ];
  const ep = { id: 5, cree: now - J, fin: now + 2 * J, finie: 0, faits: 17 };
  const REP = {
    "GET liste": { crees: [{ id: 1, sorte: 1, code: "K7QM3P", ouvert: 1, n: 24, max: 40, cree: now, epreuves: [{ id: 5, fin: now + 2 * J, faits: 17 }] },
      { id: 2, sorte: 2, code: "ZZ4WQ2", ouvert: 0, n: 100, max: 100, cree: now, epreuves: [] }],
      rejoints: [{ id: 1, sorte: 1, prof: "Professeur_Lefort", n: 24, depuis: now, epreuves: [{ id: 5, fin: now + 2 * J, fait: 0 }] },
        { id: 3, sorte: 2, prof: "Club_Echecs_1909", n: 87, depuis: now, epreuves: [] }],
      max: { crees: 10, rejoints: 3, epreuves: 3 } },
    "GET tableau": { role: "prof", id: 1, sorte: 1, code: "K7QM3P", ouvert: 0, cree: now, semaine: "2026-11-30", max: 40, parties_max: 30, membres: membres,
      themes: ["mate-in-one", "knight-fork", "pin"], epreuves: [ep, { id: 4, cree: now - 9 * J, fin: now - 2 * J, finie: 1, faits: 23 }] },
    "GET epreuve": { id: 5, g: 1, role: "prof", sorte: 1, exos: "000100020003000400zz", cree: now - J, fin: now + 2 * J, finie: 0, n: 24, faits: 17, moi: { r: "22110", t: 130 },
      classement: [{ rang: 1, p: "Cavalier_noir_99", r: "22222", t: 108 }, { rang: 2, p: "Tigre_vert", r: "22110", t: 130, moi: 1 }, { rang: 3, p: "Pingouin_7", r: "10000", t: 35999 }] },
    "POST apercu": { prof: "Professeur_Lefort", sorte: 1, n: 39, max: 40, ouvert: 1, deja: 0, plein: 0, trop: 0 }
  };
  let vraie = null;
  function simuler() {
    if (!vraie) vraie = clApi;
    clApi = async (m, route) => { const k = m + " " + route.split("?")[0]; return REP[k] ? { s: 200, j: JSON.parse(JSON.stringify(REP[k])) } : { s: 200, j: { ok: true } }; };
  }
  function rendre() { if (vraie) { clApi = vraie; vraie = null; } }
  const LIBRES = ".cl-qui,.cl-tab,.cl-boutons,.cl-themes,.cl-ligne,.defile,.tc-cats,select,input";
  function debords(racine) {
    const out = [];
    const r0 = racine.getBoundingClientRect();
    if (racine.scrollWidth > racine.clientWidth + 1) out.push("la vue defile en largeur (" + racine.scrollWidth + " > " + racine.clientWidth + ")");
    for (const e of racine.querySelectorAll("*")) {
      if (e.closest(LIBRES) || !e.getClientRects().length) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0) continue;
      if (r.right > r0.right + 1 || r.left < r0.left - 1) out.push((e.className || e.tagName) + " sort de la vue : " + (e.textContent || "").trim().slice(0, 40));
      else if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "visible" && !/^(svg|path|g)$/i.test(e.tagName)) out.push((e.className || e.tagName) + " coupe son texte : " + (e.textContent || "").trim().slice(0, 40));
    }
    return out;
  }
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const ECRANS = [
    ["classes"], ["creer", 1], ["creer", 2], ["tableau", 1], ["tableauMsg", { g: 1, retire: "Cavalier_noir_99" }], ["epreuveNouvelle", 1], ["epreuve", 5],
    ["rejoindre"], ["apercu", { code: "K7QM3P", a: REP["POST apercu"] }], ["apercu", { code: "K7QM3P", a: Object.assign({}, REP["POST apercu"], { sorte: 2 }) }],
    ["maClasse", 1], ["maClasse", 3], ["retirer", { g: 1, p: "Cavalier_noir_99" }], ["supprimer", 1], ["quitter", 1], ["renommer", 1]
  ];
  async function tout() {
    simuler();
    const res = {};
    try {
      if (typeof menuOuvrir === "function") menuOuvrir();
      menuVue("classes"); await attendre(400);
      for (const [e, d] of ECRANS) {
        await clVue(e, d); await attendre(150);
        const v = $("menuClassesVue");
        const l = debords(v);
        if (l.length) res[e + (d !== undefined ? " " + JSON.stringify(d).slice(0, 20) : "")] = l;
      }
      /* L'eleve : la fiche d'un eleve dans le tableau. */
      await clVue("tableau", 1); await attendre(150);
      await clVue("eleve", { g: 1, j: clDonnees.j, p: "Cavalier_noir_99" }); await attendre(150);
      { const l = debords($("menuClassesVue")); if (l.length) res.eleve = l; }
      /* La fin d'epreuve, dans la fenetre des duels. */
      menuFermer(); await attendre(300);
      clFin(REP["GET epreuve"]); await attendre(600);
      { const l = debords($("duelContenu")); if (l.length) res.fin = l; }
      duelFermer();
      /* Mon compte d'un eleve de Classe. */
      menuOuvrir(); menuVue("compte"); await attendre(600);
      { const l = debords($("menuCompteVue")); if (l.length) res.compte = l; }
    } finally { rendre(); }
    return res;
  }
  window.MESURE = { tout, simuler, rendre, REP };
})();
