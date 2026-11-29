/* chang64 - mesure du lot 5A (2026-11-29, design/capacite/etat-des-lieux.md,
 * « Lot 5A. Deux allegements, avant le lancement »)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Compte les requetes vers /api/ que fait la vraie page (site/fr/index.html,
 * dans jsdom), sur une horloge simulee : la demi-heure passe en quelques
 * secondes. Deux seances :
 *   - un visiteur sans compte qui fait 15 exercices en 20 minutes, puis
 *     quitte la page ;
 *   - un membre (un ami, aucune partie en cours) pendant 30 minutes, dont 10
 *     sur Jouer et 20 sur les exercices (8 exercices, un par minute), qui
 *     touche l'ecran chaque minute sauf pendant les 12 dernieres (inactif),
 *     puis quitte la page ;
 *   - pour les invitations seules : un membre sans ami ni partie (10 min
 *     sur Jouer, 10 ailleurs, 10 sur Jouer), et un membre inactif 30 min.
 * Lancement : node build_site.js, puis node mesure_allegements_5a.js
 * Le meme script sert avant et apres : il ne suppose rien du code mesure. */
const fs = require("fs"), path = require("path"), { JSDOM, VirtualConsole } = require("jsdom");
const SITE = path.join(__dirname, "site");
const MIN = 60e3;

/* L'horloge simulee : tests/outils/horloge_simulee.js. */
const { horloge } = require("./tests/outils/horloge_simulee.js");

function ouvrir(membre, sansAmi) {
  const html = require("./tests/outils/page_langue.js").lire(path.join(SITE, "fr", "index.html"));
  const appels = [];
  let h;
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/fr/", virtualConsole: new VirtualConsole(),
    beforeParse(w) {
      h = horloge(w);
      if (membre) w.localStorage.setItem("chang64:compte", JSON.stringify({ pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 }));
      const rep = (statut, j) => Promise.resolve({ ok: statut >= 200 && statut < 300, status: statut, json: () => Promise.resolve(j), text: () => Promise.resolve(JSON.stringify(j)) });
      w.fetch = (u, o) => {
        const p = new URL(u, "https://chang64.com/").pathname;
        if (p.startsWith("/api/")) {
          appels.push({ route: p, t: h.maintenant(), corps: o && o.body });
          if (p === "/api/partie/invitations") return rep(200, { liste: [], corr: [] });
          if (p === "/api/compte/amis") return rep(200, { amis: sansAmi ? [] : [{ p: "Bob", m: true }], demandes: [], envoyees: [] });
          if (p === "/api/resultat") return rep(204, null);
          return rep(200, {});
        }
        const f = path.join(SITE, decodeURIComponent(p));
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return rep(404, null);
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8"))), text: () => Promise.resolve(fs.readFileSync(f, "utf8")) });
      };
      w.navigator.sendBeacon = (u, b) => { appels.push({ route: new URL(u, "https://chang64.com/").pathname, t: h.maintenant(), balise: true }); return true; };
    }
  });
  return { w: dom.window, h, appels };
}
function quitter(w) {
  Object.defineProperty(w.document, "visibilityState", { value: "hidden", configurable: true });
  Object.defineProperty(w.document, "hidden", { value: true, configurable: true });
  w.document.dispatchEvent(new w.Event("visibilitychange"));
  w.dispatchEvent(new w.Event("pagehide"));
}
const resume = appels => {
  const par = {};
  for (const a of appels) par[a.route] = (par[a.route] || 0) + 1;
  return { total: appels.length, par };
};

(async () => {
  /* ---------- Visiteur : 15 exercices en 20 minutes ---------- */
  {
    const { w, h, appels } = ouvrir(false), d = w.document;
    await h.avancer(3000);
    d.getElementById("tab-puzzles").click(); await h.avancer(1000);
    d.getElementById("cardSolvePuzzles").click(); await h.avancer(3000);
    const ids = [];
    for (let k = 0; k < 15; k++) {
      ids.push(w.eval("puzzle&&puzzle.id"));
      w.eval("finishPuzzle(" + (k % 3 ? "true" : "false") + ")");
      await h.avancer(5000);
      const b = d.getElementById("btnNext"); if (b) b.click();
      await h.avancer(75000);
    }
    quitter(w); await h.avancer(1000);
    console.log("Visiteur, 15 exercices (" + new Set(ids).size + " differents) :", JSON.stringify(resume(appels)));
  }
  /* ---------- Membre : 30 minutes, dont 10 sur Jouer ---------- */
  {
    const { w, h, appels } = ouvrir(true), d = w.document;
    await h.avancer(3000);
    const toucher = () => w.dispatchEvent(new w.Event("pointerdown"));
    w.eval("setMode('jouer')");
    for (let m = 0; m < 10; m++) { toucher(); await h.avancer(MIN); }
    d.getElementById("tab-puzzles").click(); await h.avancer(1000);
    d.getElementById("cardSolvePuzzles").click(); await h.avancer(3000);
    /* 8 minutes d'exercices (un par minute), puis 12 minutes sans toucher a rien. */
    for (let m = 0; m < 20; m++) {
      if (m < 8) { toucher(); w.eval("finishPuzzle(true)"); await h.avancer(5000); const b = d.getElementById("btnNext"); if (b) b.click(); await h.avancer(MIN - 5000); }
      else await h.avancer(MIN);
    }
    const avant = appels.length;
    quitter(w); await h.avancer(1000);
    const r = resume(appels);
    console.log("Membre, 30 min (10 sur Jouer) :", JSON.stringify(r), "dont en quittant :", appels.length - avant);
    const inv = appels.filter(a => a.route === "/api/partie/invitations").map(a => Math.round((a.t - appels[0].t) / 1000) + "s");
    console.log("  invitations a :", inv.join(" "));
  }
  /* ---------- Membre sans ami ni partie, puis membre inactif : 30 minutes ---------- */
  for (const [nom, sansAmi, gestes] of [["Membre sans ami ni partie, 30 min (10 sur Jouer)", true, 30], ["Membre avec un ami, inactif, 30 min sur les exercices", false, 0]]) {
    const { w, h, appels } = ouvrir(true, sansAmi);
    await h.avancer(3000);
    const toucher = () => w.dispatchEvent(new w.Event("pointerdown"));
    w.eval(gestes ? "setMode('jouer')" : "setMode('puzzles')");
    for (let m = 0; m < 30; m++) { if (m < gestes) toucher(); if (gestes && m === 10) w.eval("setMode('puzzles')"); if (gestes && m === 20) w.eval("setMode('jouer')"); await h.avancer(MIN); }
    const inv = appels.filter(a => a.route === "/api/partie/invitations").map(a => Math.round((a.t - appels[0].t) / 1000) + "s");
    console.log(nom + " : invitations " + inv.length + " (a " + inv.join(" ") + ")");
  }
  process.exit(0);
})();
