/* ==========================================================
   FINALES A JOUER JUSQU'AU BOUT (2026-12-06, chantier 12)
   ========================================================== */
/* Choix d'Alexandre (QCM du 06/12) : dans Resoudre > Finales, sous les cinq
   mats, dix positions faites main, par paires (meme materiel, deux buts) :
   « gagner » (au mat) ou « tenir la nulle ». L'ordinateur joue a son plus fort
   (Coriace, 1900), essais illimites, Recommencer, pas de retour en arriere ;
   une coche par finale reussie, une medaille (fj_toutes) quand toutes le sont,
   annoncee en fin de finale.

   Positions et textes : src/finales_jouables.json, livre par la construction
   en data/finales-<langue>.json (finales_jouables_build.js), hors de la page.
   Chaque position est prouvee par tests/check_finales_a_jouer.js (tables
   exactes ou Stockfish).

   La partie vit dans la finale de l'entraineur (eg, ui3.js) : eg.scen.fj porte
   la position. Deux appels seulement dans ui3.js, sans rien envelopper :
   renderEndgame() demande d'abord fjRendre(), playEndgame() passe la main a
   fjJouer() pour une finale d'ici. Le reste (clics, promotion, retour sur
   l'ecran) est celui de l'entraineur.

   Fin de partie :
   - gagner : reussie au mat de l'ordinateur ; ratee sur une nulle (pat,
     materiel, trois fois la meme position, 50 coups), sur un mat recu, ou
     quand le joueur n'a plus de quoi mater (plus de pion, au plus une piece
     mineure) ;
   - tenir : reussie sur une nulle, sur un mat donne, ou quand l'ordinateur n'a
     plus de pion et plus de quoi gagner : pas plus de materiel que le joueur,
     et rien a prendre ni de mat a donner tout de suite (recherche courte) ;
     ratee sur un mat recu. */
const FJ_FORCE = 1900;
let fjD = null, fjAttente = null, fjListeVue = false;
function fjCharger() {
  if (fjD) return Promise.resolve(fjD);
  if (!fjAttente) {
    /* Dans la promesse : sans fetch (vieux navigateur, page de test), un refus, jamais une erreur qui couperait renderEndgame. */
    const lire = l => Promise.resolve().then(() => fetch("/data/finales-" + l + ".json")).then(r => { if (!r.ok) throw new Error("finales"); return r.json(); });
    fjAttente = lire(typeof LANG === "string" ? LANG : "en").catch(() => lire("en")).then(d => { fjD = d; return d; })
      .catch(() => { fjAttente = null; return null; });
  }
  return fjAttente;
}
function fjTx(k) { return fjD && fjD.ui && fjD.ui[k] || ""; }
function fjReussies() { return (typeof prog === "object" && prog && prog.fjReussies) || {}; }
/* Toutes reussies : la medaille fj_toutes (badges.js). Le nombre vient de la
   construction (FJ_TOTAL) : la condition ne depend pas du fichier charge. */
const FJ_TOTAL = __FJ_TOTAL__;
function fjToutesReussies() { return Object.keys(fjReussies()).length >= FJ_TOTAL; }
function fjEnCours() { return typeof eg !== "undefined" && !!eg && !!eg.scen && !!eg.scen.fj; }

/* ---------- La liste ---------- */
function fjListeRendre() {
  const box = $("fjListe"); if (!box || !fjD) return;
  const faites = fjReussies(), cur = fjEnCours() ? eg.scen.fj.id : null;
  let h = '<div class="motif-groupe"><div class="eyebrow">' + echapper(fjTx("titre")) + '</div><p class="sub fj-intro">' + echapper(fjTx("intro")) +
    '</p><div class="motif-grille">';
  fjD.positions.forEach((p, i) => {
    h += '<button type="button" class="motif-tuile" data-fj="' + i + '"' + (p.id === cur ? ' aria-current="true"' : "") + '><span class="motif-texte"><b>' +
      (i + 1) + ". " + echapper(fjD.familles[p.famille] || "") + '</b><span class="motif-compte">' + echapper(fjTx(p.but)) +
      (faites[p.id] ? ' | <span class="motif-fait">' + echapper(fjTx("reussie")) + "</span>" : "") + "</span></span></button>";
  });
  poserHtml(box, h + "</div></div>");
  for (const b of box.querySelectorAll("button[data-fj]")) b.onclick = () => fjOuvrir(+b.getAttribute("data-fj"));
}

/* ---------- Une finale ---------- */
function fjOuvrir(i) {
  if (!fjD || !fjD.positions[i]) return;
  if (typeof coord !== "undefined" && coord && typeof stopCoord === "function") stopCoord();
  const p = fjD.positions[i];
  game = new Game(p.fen);
  eg = { scen: { id: "fj:" + p.id, fj: p, i: i }, moves: 0, done: false, g: game, fjEtat: "jouer", fjFin: "" };
  flipped = false; selected = -1; marks = {}; lastMove = null; busy = false;
  legalCache = game.moves();
  fjListeVue = false;
  render(); renderEndgame();
  if (typeof goTop === "function") goTop();
  if (typeof focusBoard === "function") focusBoard();
}
/* Appele en tete de renderEndgame (ui3.js). Vrai : la finale est d'ici, et
   tout est dessine. Faux : finale de l'entraineur, la liste reste en dessous. */
function fjRendre() {
  const bloc = $("fjBloc"), fin = $("fjFin"), chips = $("egChips"), egBloc = chips ? chips.closest(".bloc") : null;
  if (!bloc) return false;
  if (!fjD) { fjCharger().then(d => { if (d) renderEndgame(); }); }
  const ici = fjEnCours();
  const liste = !ici || fjListeVue;
  bloc.classList.toggle("hide", !liste || !fjD);
  if (egBloc) egBloc.classList.toggle("hide", !liste);
  if (fin) fin.classList.toggle("hide", !ici || fjListeVue);
  if (fjD) fjListeRendre();
  if (!ici) return false;
  const p = eg.scen.fj;
  $("egName").textContent = (eg.scen.i + 1) + ". " + (fjD ? fjD.familles[p.famille] || "" : "");
  $("egBrief").textContent = p.texte || "";
  { const a = $("egArticle"); if (a) poserHtml(a, ""); }
  const st = $("egStatus");
  if (eg.fjEtat === "reflechit") { st.className = "status"; st.textContent = fjTx("reflechit"); }
  else if (eg.done) { st.className = "status " + (eg.fjEtat === "ok" ? "win" : "lose"); st.textContent = eg.fjFin; }
  else { st.className = "status"; st.textContent = fjTx(p.but) + ". " + fjTx("jouer"); }
  if (fin) {
    const ok = eg.done && eg.fjEtat === "ok";
    const b = (id, cle, prim) => '<button class="btn' + (prim ? " primary" : "") + '" id="' + id + '">' + echapper(fjTx(cle)) + "</button>";
    poserHtml(fin, '<div class="btnrow barre-actions">' + (ok ? b("btnFjSuivante", "suivante", 1) + b("btnFjRecommencer", "recommencer", 0)
      : b("btnFjRecommencer", "recommencer", 1) + b("btnFjToutes", "toutes", 0)) + "</div>");
    const r = $("btnFjRecommencer"), s = $("btnFjSuivante"), t2 = $("btnFjToutes");
    if (r) r.onclick = () => fjOuvrir(eg.scen.i);
    if (s) s.onclick = () => fjOuvrir(fjSuivante(eg.scen.i));
    if (t2) t2.onclick = () => { fjListeVue = true; renderEndgame(); const l = $("fjBloc"); if (l) l.scrollIntoView({ block: "start" }); };
  }
  return true;
}
/* La suivante : la premiere pas encore reussie apres celle-ci, sinon la suivante tout court. */
function fjSuivante(i) {
  const n = fjD.positions.length, f = fjReussies();
  for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!f[fjD.positions[j].id]) return j; }
  return (i + 1) % n;
}

/* ---------- Les coups ---------- */
/* Appele par playEndgame (ui3.js) pour une finale d'ici : le coup du joueur. */
function fjJouer(m) {
  game.makeMove(m); lastMove = m; selected = -1; marks = {};
  eg.moves++;
  legalCache = game.moves();
  render();
  if (fjVerdict()) return;
  const partie = eg;
  busy = true; partie.fjEtat = "reflechit"; renderEndgame();
  setTimeout(() => {
    if (eg !== partie || game !== partie.g) { busy = false; return; }
    const rep = coupOrdinateur(game, FJ_FORCE) || game.moves()[0];
    game.makeMove(rep); lastMove = rep; busy = false;
    legalCache = game.moves();
    partie.fjEtat = "jouer";
    render();
    if (!fjVerdict()) renderEndgame();
  }, 60);
}
/* Valeur des pieces d'un camp (sans le roi), et ses pions. */
function fjMateriel(coul) {
  const V = { [N]: 3, [BI]: 3, [R]: 5, [Q]: 9 };
  let v = 0, pions = 0, pieces = 0;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = game.board[sq]; if (!p || pC(p) !== coul) continue;
    const t = pT(p);
    if (t === P) pions++; else if (t !== K) { v += V[t] || 0; pieces++; }
  }
  return { v, pions, pieces };
}
/* La partie est-elle finie pour le but de cette finale ? Pose la fin et rend vrai. */
function fjVerdict() {
  const p = eg.scen.fj, gagner = p.but === "gagner";
  let cle = null, ok = false;
  if (!legalCache.length) {
    if (game.inCheck()) { if (game.turn === B) { cle = "mat"; ok = true; } else { cle = "perdu"; ok = false; } }
    else { cle = "pat"; ok = !gagner; }
  } else if (game.isInsufficient()) { cle = "materiel"; ok = !gagner; }
  else if (game.isRepetition()) { cle = "repetition"; ok = !gagner; }
  else if (game.half >= 100) { cle = "cinquante"; ok = !gagner; }
  else if (gagner) {
    const moi = fjMateriel(W);
    if (!moi.pions && (moi.pieces === 0 || (moi.pieces === 1 && moi.v === 3))) { cle = "fini"; ok = false; }
  } else {
    const lui = fjMateriel(B), moi = fjMateriel(W);
    if (!lui.pions && lui.v <= moi.v && fjSansDanger()) { cle = "sauve"; ok = true; }
  }
  if (!cle) return false;
  eg.done = true; eg.fjEtat = ok ? "ok" : "rate";
  eg.fjFin = fjTx(cle) + " " + (ok ? fjTx("ok") : gagner && cle !== "perdu" && cle !== "fini" ? fjTx("rate") : fjTx("encore"));
  if (ok) {
    if (typeof SON === "object" && SON.reussite) SON.reussite();
    prog.fjReussies = Object.assign({}, prog.fjReussies || {}, { [p.id]: Date.now() });
    saveProg();
    /* Fin de la finale : c'est ici, et seulement ici, que la medaille s'annonce. */
    if (typeof checkBadges === "function") checkBadges();
  } else if (typeof SON === "object" && SON.erreur) SON.erreur();
  renderEndgame();
  return true;
}
/* L'ordinateur, sans pion, ne gagne rien tout de suite : une recherche courte
   (3 demi-coups) depuis la position ne lui donne ni prise ni mat. */
function fjSansDanger() {
  try {
    const r = search(game, 3, 250), s = r && typeof r.score === "number" ? r.score : 0;
    const pourLui = game.turn === B ? s : -s;
    return pourLui < 200;
  } catch (e) { return false; }
}
