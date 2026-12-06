/* ==========================================================
   ENTRAINEUR D'OUVERTURES, L'ECRAN (2026-12-06, chantier 12)
   ========================================================== */
/* Lot « ouvertures » (lots_build.js), demande par ouvOuvrir (ouvertures.js).
   L'ecran reprend celui des Finales (titre, phrase, lien vers l'article,
   message, puces, trois chiffres, bouton en bas) : aucun element visuel
   nouveau. Ses textes viennent de data/entraineur-<langue>.json.

   Une seance = une ligne d'une ouverture, choisie au hasard parmi celles a
   revoir (jamais jouees comprises), les lignes pas encore sues d'abord.
   L'ordinateur joue les coups de la ligne, le joueur les siens :
   - coup jamais montre : une fleche et son idee, puis le joueur le joue ;
   - bon coup : « Bien. », l'ordinateur repond ;
   - autre bon coup (releve de Stockfish, « aussi ») : « se joue aussi »,
     pas de rouge, le coup est repris et la fleche montre celui de la ligne ;
   - vraie faute : case rouge, coup repris, fleche, une faute de plus ;
   - « Montre-moi » : la fleche, et une faute.
   En fin de ligne, sans faute et a revoir : palier suivant (retour dans 1,
   3, 7, 21 jours) ; avec faute : retour demain, un palier de moins. */
let ouvD = null, ouvAttente = null, ouv = null, ouvGen = 0;
function ouvEcranPret() {
  if (ouvD) return Promise.resolve(true);
  if (!ouvAttente) {
    const lire = l => fetch("/data/entraineur-" + l + ".json").then(r => { if (!r.ok) throw new Error("entraineur"); return r.json(); });
    ouvAttente = lire(LANG).catch(() => lire("en")).then(d => { ouvD = d; ouvTextes(); return true; })
      .catch(() => { ouvAttente = null; return false; });
  }
  return ouvAttente;
}
function ouvMot(cle, v) {
  const s = (ouvD.t.ui || {})[cle] || "";
  return v ? s.replace(/\{(\w+)\}/g, (m, k) => v[k] !== undefined ? v[k] : m) : s;
}
function ouvJours(n) { return (ouvD.t.ui.jours || {})[n] || String(n); }
function ouvO(id) { return ouvD.o.find(o => o.id === id) || null; }

/* ---------- L'ecran ---------- */
/* La charpente est posee des l'arrivee du lot (le registre des ecrans veut
   son bloc dans la page) ; les textes, des l'arrivee des donnees. */
function ouvDom() {
  if ($("pane-ouvertures")) return;
  const train = $("pane-train");
  if (!train || !train.parentNode) return;
  const p = document.createElement("div");
  p.id = "pane-ouvertures";
  p.className = "hide";
  poserHtml(p, '<div class="panel">' +
    '<div class="bloc"><h2 id="ouvNom"></h2><p class="sub" id="ouvBrief"></p><p class="opening eg-article" id="ouvArticle"></p>' +
    '<div class="status" id="ouvStatut" role="status" aria-live="polite"></div></div>' +
    '<div class="bloc"><div class="eyebrow" id="ouvEtiqW"></div><div class="tc-chips" id="ouvPucesW"></div>' +
    '<div class="eyebrow" id="ouvEtiqB"></div><div class="tc-chips" id="ouvPucesB"></div>' +
    '<div class="stats" style="margin-top:14px">' +
    '<div class="stat"><b id="ouvCoups">0</b><span id="ouvCoupsMot"></span></div>' +
    '<div class="stat"><b id="ouvFautes">0</b><span id="ouvFautesMot"></span></div>' +
    '<div class="stat"><b id="ouvSues">0</b><span id="ouvSuesMot"></span></div></div>' +
    '<div class="btnrow barre-actions"><button type="button" class="btn" id="btnOuvMontre"></button>' +
    '<button type="button" class="btn primary" id="btnOuvSuivante"></button></div></div></div>');
  train.parentNode.insertBefore(p, train);
  $("btnOuvMontre").onclick = ouvMontrer;
  $("btnOuvSuivante").onclick = () => { if (ouv) ouvDemarrer(ouv.o.id); };
}
function ouvTextes() {
  ouvDom();
  if (!$("pane-ouvertures") || $("ouvPucesW").firstChild) return;
  const mots = { ouvEtiqW: "avecBlancs", ouvEtiqB: "avecNoirs", ouvCoupsMot: "coups", ouvFautesMot: "fautes", ouvSuesMot: "sues", btnOuvMontre: "montreMoi", btnOuvSuivante: "suivante" };
  for (const id in mots) $(id).textContent = ouvMot(mots[id]);
  for (const c of ["w", "b"]) {
    const box = $(c === "w" ? "ouvPucesW" : "ouvPucesB");
    for (const o of ouvD.o.filter(x => x.c === c)) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.dataset.id = o.id;
      b.textContent = ouvD.t.noms[o.id] || o.id;
      b.onclick = () => ouvDemarrer(o.id);
      box.appendChild(b);
    }
  }
}
ouvDom();
ecranDeclarer("ouvertures", { onglets: ["tab-puzzles"], blocs: ["pane-ouvertures"], plateau: true, commun: true, habille: "non",
  ouvrir(opts) {
    /* Habille comme Resoudre : meme taille d'echiquier et barre d'actions en
       bas sur telephone (CSS en data-mode="puzzles"), d'ou que l'on vienne. */
    $("appLayout").dataset.mode = "puzzles";
    document.body.dataset.mode = "puzzles";
    const aller = () => {
      const e = ouvEtat(), id = opts && opts.id && ouvO(opts.id) ? opts.id : e.d && ouvO(e.d) ? e.d : ouvD.o[0].id;
      ouvDemarrer(id);
    };
    /* Arrivee sans les donnees (Retour du navigateur apres un rechargement) : on les attend. */
    if (ouvD) aller();
    else ouvEcranPret().then(ok => { if (ok && mode === "ouvertures") aller(); });
  },
  fermer() { ouvGen++; ouv = null; busy = false; flipped = false; fleches = []; marks = {}; }
});

/* ---------- Une seance ---------- */
const OUV_JOUR = 864e5;
function ouvMinuit() { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
/* La ligne de la seance : a revoir (ou jamais jouee) d'abord, pas sue
   d'abord, au hasard ; jamais deux fois de suite la meme si on a le choix.
   Rien a revoir : entrainement libre, rien ne change a la fin. */
function ouvChoisir(o, avant) {
  const e = ouvEtat(), now = Date.now(), ks = o.lignes.map((x, k) => k);
  const l = k => e.l[o.id + ":" + k];
  const dues = ks.filter(k => !l(k) || l(k).due <= now);
  let pool = dues.filter(k => !(l(k) && l(k).p >= 4));
  if (!pool.length) pool = dues;
  const libre = !pool.length;
  if (libre) pool = ks.filter(k => !(l(k) && l(k).p >= 4));
  if (!pool.length) pool = ks;
  if (pool.length > 1 && avant !== undefined) pool = pool.filter(k => k !== avant);
  return { k: pool[Math.floor(Math.random() * pool.length)], libre };
}
function ouvDemarrer(id) {
  const o = ouvO(id);
  if (!o) return;
  const gen = ++ouvGen;
  const avant = ouv && ouv.o.id === id ? ouv.k : undefined;
  const ch = ouvChoisir(o, avant);
  const e = ouvEtat();
  e.d = id; ouvGarder(e);
  ouv = { o, k: ch.k, libre: ch.libre, coups: o.lignes[ch.k].split(" "), i: 0, fautes: 0, montre: false, fini: false, gen, fleche: null };
  game = new Game(); legalCache = game.moves(); lastMove = null; selected = -1; marks = {}; fleches = [];
  flipped = o.c === "b"; busy = false;
  ouvEntete();
  ouvDire((ch.libre ? ouvMot("libre") + " " : "") + ouvMot(o.c === "w" ? "debutBlancs" : "debutNoirs"), "");
  ouvChiffres();
  render();
  ouvTour(ch.libre ? ouvMot("libre") : "");
}
function ouvEntete() {
  const o = ouv.o;
  $("ouvNom").textContent = ouvD.t.noms[o.id] || o.id;
  $("ouvBrief").textContent = ouvD.t.briefs[o.id] || "";
  const href = typeof openingHref === "function" ? openingHref(o.famille) : null;
  poserHtml($("ouvArticle"), href ? '<a href="' + echapper(href) + '">' + echapper(ouvMot("article")) + "</a>" : "");
  for (const b of document.querySelectorAll("#pane-ouvertures .chip")) b.setAttribute("aria-pressed", b.dataset.id === o.id ? "true" : "false");
}
function ouvDire(txt, genre) {
  const s = $("ouvStatut");
  if (!s) return;
  s.className = "status" + (genre ? " " + genre : "");
  s.textContent = txt;
}
function ouvAuJoueur() { return (ouv.i % 2 === 0) === (ouv.o.c === "w"); }
function ouvPrefixe() { return ouv.coups.slice(0, ouv.i).join(" "); }
function ouvChiffres() {
  if (!ouv) return;
  const n = ouv.coups.filter((x, i) => (i % 2 === 0) === (ouv.o.c === "w")).length;
  let faits = 0;
  for (let i = 0; i < ouv.i; i++) if ((i % 2 === 0) === (ouv.o.c === "w")) faits++;
  $("ouvCoups").textContent = faits + "/" + n;
  $("ouvFautes").textContent = ouv.fautes;
  $("ouvFautesMot").textContent = ouvMot(ouv.fautes === 1 ? "faute1" : "fautes");
  const b = ouvBilan();
  $("ouvSues").textContent = (b.par[ouv.o.id] || 0) + "/" + ouv.o.lignes.length;
  const m = $("btnOuvMontre");
  if (m) m.classList.toggle("hide", ouv.fini);
}
/* Le coup attendu, en coup du moteur (pour la fleche et le coup joue). */
function ouvAttendu(san) {
  const g = game;
  for (const m of g.moves()) if (cleanSan(g.san(m)) === san) return m;
  return null;
}
function ouvFleche() {
  fleches = ouv && ouv.fleche ? [{ from: ouv.fleche.from, to: ouv.fleche.to }] : [];
  if (typeof flechesRendre === "function") flechesRendre();
}
/* A qui le tour : l'ordinateur joue apres un court temps ; au joueur, un coup
   jamais montre arrive avec sa fleche et son idee. dit : ce qui precede. */
function ouvTour(dit) {
  if (!ouv) return;
  if (ouv.i >= ouv.coups.length) { ouvFin(dit); return; }
  const gen = ouv.gen;
  if (!ouvAuJoueur()) {
    busy = true;
    setTimeout(() => {
      if (!ouv || ouv.gen !== gen || ouvGen !== gen) return;
      const san = ouv.coups[ouv.i], m = ouvAttendu(san);
      busy = false;
      if (!m) return;
      game.makeMove(m); lastMove = m; legalCache = game.moves(); ouv.i++;
      render(); ouvChiffres();
      const qui = ouvMot(ouv.o.c === "w" ? "jouentB" : "jouentW", { coup: san });
      ouvTour((dit ? dit + " " : "") + qui);
    }, 650);
    return;
  }
  const san = ouv.coups[ouv.i], e = ouvEtat(), cle = ouv.o.id + "|" + ouvPrefixe();
  ouv.montre = false;
  if (!e.m[cle]) {
    const m = ouvAttendu(san);
    ouv.fleche = m ? { from: m.from, to: m.to } : null;
    ouvDire((dit ? dit + " " : "") + ouvMot("nouveau", { coup: san, idee: ouvIdee() }).trim(), "");
  } else {
    ouv.fleche = null;
    if (dit) ouvDire(dit + " " + ouvMot("aToi"), "");
  }
  ouvFleche();
}
function ouvIdee() {
  const code = ouv.o.idees[ouvPrefixe()];
  return code ? (ouvD.t.idees[code] || "") : "";
}
/* Clic sur une case (onSquare, ui.js, et glisser-deposer, ui3.js). */
function ouvClic(sq) {
  if (!ouv || ouv.fini || busy || !ouvAuJoueur()) { ouvFleche(); return; }
  const p = game.board[sq];
  if (selected >= 0) {
    const r = pickMove(selected, sq);
    if (r) {
      marks = {};
      if (r.promo) { askPromo(r.promo, m => ouvJouer(m)); selected = -1; render(); ouvFleche(); return; }
      ouvJouer(r.move); return;
    }
  }
  if (p && pC(p) === game.turn) { selected = sq; marks = {}; } else selected = -1;
  render();
  ouvFleche();
}
function ouvJouer(m) {
  const attendu = ouv.coups[ouv.i], prefixe = ouvPrefixe();
  const san = cleanSan(game.san(m));
  selected = -1;
  if (san === attendu) {
    game.makeMove(m); lastMove = m; legalCache = game.moves(); ouv.i++;
    marks = {}; marks[m.to] = "good"; ouv.fleche = null;
    const e = ouvEtat(); e.m[ouv.o.id + "|" + prefixe] = 1; ouvGarder(e);
    render(); ouvFleche(); ouvChiffres();
    ouvDire(ouvMot("bien"), "win");
    ouvTour(ouvMot("bien"));
    return;
  }
  /* Le coup est pose un instant, puis repris : on voit ce qu'on a joue. */
  const aussi = (ouv.o.aussi[prefixe] || []).includes(san);
  const avant = lastMove, gen = ouv.gen;
  const bon = ouvAttendu(attendu);
  game.makeMove(m); lastMove = m; legalCache = [];
  marks = {};
  if (!aussi) { marks[m.to] = "bad"; ouv.fautes++; if (typeof SON !== "undefined" && SON.erreur) try { SON.erreur(); } catch (x) {} }
  ouv.fleche = null;
  busy = true;
  render(); ouvFleche(); ouvChiffres();
  const idee = ouvIdee();
  if (aussi) ouvDire(ouvMot("aussi", { joue: san, coup: attendu, idee }).trim(), "");
  else ouvDire(ouvMot("faute", { coup: attendu, idee }).trim(), "lose");
  setTimeout(() => {
    if (!ouv || ouv.gen !== gen || ouvGen !== gen) return;
    game.undoMove(); lastMove = avant; legalCache = game.moves(); marks = {};
    /* Le coup d'avant revient en dernier coup : sans ceci, render() le
       rejouerait (glissement et son). */
    if (typeof lastAnimated !== "undefined") lastAnimated = avant;
    ouv.fleche = bon ? { from: bon.from, to: bon.to } : null;
    busy = false;
    render(); ouvFleche();
  }, 1200);
}
function ouvMontrer() {
  if (!ouv || ouv.fini || busy || !ouvAuJoueur()) return;
  const san = ouv.coups[ouv.i], m = ouvAttendu(san);
  if (!ouv.montre) { ouv.montre = true; ouv.fautes++; }
  ouv.fleche = m ? { from: m.from, to: m.to } : null;
  ouvDire(ouvMot("montre", { coup: san, idee: ouvIdee() }).trim(), "");
  ouvChiffres(); ouvFleche();
}
/* Fin de la ligne : le rendez-vous suivant. */
function ouvFin(dit) {
  ouv.fini = true; busy = false; ouv.fleche = null; ouvFleche();
  const e = ouvEtat(), cle = ouv.o.id + ":" + ouv.k, l = e.l[cle], now = Date.now();
  const du = !l || l.due <= now, p0 = l ? l.p : 0;
  let fin = ouv.fautes === 0 ? ouvMot("finSans") : ouv.fautes === 1 ? ouvMot("finUne") : ouvMot("finPlus", { n: ouv.fautes });
  if (ouv.fautes) {
    e.l[cle] = { p: Math.max(0, p0 - 1), due: ouvMinuit() + OUV_JOUR };
    fin += " " + ouvMot("demain");
  } else if (du) {
    const p = Math.min(4, p0 + 1), j = OUV_PALIERS[p - 1];
    e.l[cle] = { p, due: ouvMinuit() + j * OUV_JOUR };
    fin += " " + (p >= 4 ? ouvMot("sue", { jours: ouvJours(j) }) : j === 1 ? ouvMot("demain") : ouvMot("dansJours", { jours: ouvJours(j) }));
  } else fin += " " + ouvMot("pasDue");
  ouvGarder(e);
  ouvDire((dit ? dit + " " : "") + fin, ouv.fautes ? "" : "win");
  ouvChiffres();
  if (typeof SON !== "undefined" && SON.reussite && !ouv.fautes) try { SON.reussite(); } catch (x) {}
  /* Medailles : en fin de ligne seulement (regle des recompenses). */
  if (typeof checkBadges === "function") try { checkBadges(); } catch (x) {}
}
