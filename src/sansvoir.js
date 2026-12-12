/* chang64 - jouer sans voir l'echiquier (2026-12-06, chantier 12)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Decisions d'Alexandre (QCM du 6/12, la recommandation partout) :
 * - un reglage « Jouer sans voir l'echiquier » dans Accessibilite, qui allume
 *   aussi les annonces, et un lien cache au-dessus de l'echiquier, lu en
 *   premier par les lecteurs d'ecran, qui l'allume sans aller le chercher ;
 * - un champ « Ton coup » sous l'echiquier : on y tape le coup (e4, Cf3, O-O,
 *   e8=D, ou e2e4), ou une commande : pieces, pendule, dernier, aide (ou leur
 *   premiere lettre), ou une case suivie de « ? » ;
 * - les coups dits en toutes lettres partout (« Cavalier prend e5, echec »),
 *   et des alertes de pendule a 1 minute, 30 et 10 secondes ;
 * - toutes les parties et les exercices. Apprendre marche aussi, mais les
 *   cases montrees en couleur dans les lecons ne sont pas dites. Pas le Sprint.
 *
 * Le coup tape est joue comme au clavier sur l'echiquier : un clic sur sa
 * case de depart, un clic sur sa case d'arrivee, puis la piece de promotion.
 * Chaque ecran garde donc ses regles (exercice rate, coup refuse, partie en
 * direct envoyee au serveur) sans que rien ne soit refait ici.
 *
 * Les coups de l'autre camp sont dits par un guetteur qui regarde l'echiquier
 * apres chaque dessin : la partie contre l'ordinateur et Apprendre les
 * disaient deja (ui3.js, debutAnnoncer), pas la partie en direct, le tournoi,
 * la correspondance ni la reponse de la defense dans un exercice. */

let sansVoir = false;
let svVu = { fen: "", ucis: [] };     /* la partie telle que le guetteur l'a vue en dernier */
let svArmees = {};                   /* alertes de pendule pretes a partir : seuil -> vrai */
let svDernier = "";                   /* la derniere reponse, montree sous le champ */

/* ---------- les lettres et les mots de chaque langue ---------- */
/* Lettres des pieces en notation, dans l'ordre roi, dame, tour, fou, cavalier.
   L'anglais est toujours compris en plus : on essaie d'abord la langue de la
   page (en francais, R est le roi), puis l'anglais (R est la tour). */
const SV_LETTRES = {
  en: ["K", "Q", "R", "B", "N"], fr: ["R", "D", "T", "F", "C"], es: ["R", "D", "T", "A", "C"],
  pt: ["R", "D", "T", "B", "C"], de: ["K", "D", "T", "L", "S"], it: ["R", "D", "T", "A", "C"],
  ru: ["Кр", "Ф", "Л", "С", "К"], tr: ["Ş", "V", "K", "F", "A"], pl: ["K", "H", "W", "G", "S"],
  id: ["R", "M", "B", "G", "K"]
};
const SV_TYPES = ["k", "q", "r", "b", "n"];
/* Commandes : le mot, ses variantes sans accent, et la premiere lettre. Une
   commande n'a jamais de chiffre, un coup en a toujours un (sauf le roque) :
   les deux ne se confondent pas. « ? » vaut l'aide partout. */
const SV_COMMANDES = {
  en: { p: ["pieces", "p"], t: ["clock", "time", "t"], d: ["last", "l"], a: ["help", "h"] },
  fr: { p: ["pièces", "pieces", "p"], t: ["pendule", "temps", "t"], d: ["dernier", "d"], a: ["aide", "a"] },
  es: { p: ["piezas", "p"], t: ["reloj", "tiempo", "t"], d: ["último", "ultimo", "u"], a: ["ayuda", "a"] },
  pt: { p: ["peças", "pecas", "p"], t: ["relógio", "relogio", "tempo", "t"], d: ["último", "ultimo", "u"], a: ["ajuda", "a"] },
  de: { p: ["figuren", "f"], t: ["uhr", "zeit", "z"], d: ["letzter", "l"], a: ["hilfe", "h"] },
  it: { p: ["pezzi", "p"], t: ["orologio", "tempo", "t"], d: ["ultima", "ultimo", "u"], a: ["aiuto", "a"] },
  ru: { p: ["фигуры", "ф"], t: ["часы", "время", "ч"], d: ["последний", "п"], a: ["помощь", "справка", "с"] },
  tr: { p: ["taşlar", "taslar", "t"], t: ["saat", "s"], d: ["son", "n"], a: ["yardım", "yardim", "y"] },
  pl: { p: ["bierki", "b"], t: ["zegar", "czas", "z"], d: ["ostatni", "o"], a: ["pomoc", "p"] },
  id: { p: ["bidak", "b"], t: ["jam", "waktu", "j"], d: ["terakhir", "t"], a: ["bantuan", "bantu"] }
};
function svLangue() { return typeof LANG === "string" && SV_LETTRES[LANG] ? LANG : "en"; }
function svMot(type) {
  let w = "";
  try { w = pieceWord(type); } catch (e) {}
  return w || type;
}
/* Cle avec un contexte entre parentheses : l'anglais n'a pas de dictionnaire. */
function svT(cle, anglais) { const v = t(cle); return v === cle ? anglais : v; }
function svMaj(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

/* ---------- un coup en toutes lettres ---------- */
/* « Cavalier f3 », « Cavalier prend e5, echec », « e prend d5 », « Petit
   roque », « e8, promotion en dame », « Dame h7, echec et mat ». Sert a toutes
   les annonces de coups du site (sanEnMots, ui2.js, le renvoie ici). */
function coupEnMots(san) {
  const s = String(san || "").replace(/[!?]+$/, "");
  if (!s) return "";
  const fin = /#$/.test(s) ? svT("checkmate (in a move)", "checkmate") : /\+$/.test(s) ? svT("check (in a move)", "check") : "";
  const c = s.replace(/[+#]+$/, "");
  let dit;
  if (/^O-O-O$/.test(c)) dit = t("Long castle");
  else if (/^O-O$/.test(c)) dit = t("Short castle");
  else {
    const m = /^([KQRBN])?([a-h]?[1-8]?)(x?)([a-h][1-8])(?:=([QRBN]))?$/.exec(c);
    if (!m) return s;
    const qui = m[1] ? svMaj(svMot(m[1].toLowerCase())) + (m[2] ? " " + m[2] : "") : m[2];
    dit = m[3] ? t("{a} takes {b}", { a: qui, b: m[4] }) : (qui ? qui + " " + m[4] : m[4]);
    if (m[5]) dit += ", " + t("promotes to {piece}", { piece: svMot(m[5].toLowerCase()) });
  }
  return fin ? dit + ", " + fin : dit;
}

/* ---------- lire ce qui est tape ---------- */
/* Les ecritures acceptees pour un coup, comparees apres nettoyage : on retire
   les espaces, x, :, -, =, +, #, ! et ?, et on met tout en minuscules sauf la
   premiere lettre, qui distingue le fou anglais (B) de la colonne b. */
function svNettoyer(s) {
  s = String(s || "").trim().replace(/[\sx×:\-=+#!?]/g, "");
  return s ? s.charAt(0) + s.slice(1).toLowerCase() : "";
}
function svEcritures(g, mv, lettres) {
  const san = g.san(mv).replace(/[+#]/g, ""), uci = g.uci(mv), o = [];
  if (mv.flags & 32) return ["oo", "00", "Oo", "O0", uci];
  if (mv.flags & 64) return ["ooo", "000", "Ooo", "O00", uci];
  const typ = SYM[pT(mv.piece)], prom = mv.promo ? SYM[mv.promo] : "";
  /* Sans la piece de promotion (« e7e8 », « e8 ») : les quatre coups
     repondent, et le champ demande laquelle. */
  o.push(uci, uci.slice(0, 4));
  for (const L of lettres) {
    const lettre = t2 => L[SV_TYPES.indexOf(t2)];
    const pr = prom ? lettre(prom).toLowerCase() : "";
    if (prom) o.push(uci.slice(0, 4) + pr);
    if (typ === "p") {
      const corps = san.replace(/=[QRBN]$/, "");
      o.push(svNettoyer(corps) + pr, svNettoyer(corps));
    } else {
      const P = lettre(typ), de = sqName(mv.from), a = sqName(mv.to);
      o.push(svNettoyer(P + san.slice(1)), svNettoyer(P + de + a), svNettoyer(P + a), svNettoyer(P + de[0] + a), svNettoyer(P + de[1] + a));
    }
  }
  return o;
}
/* Rend { coups:[...] } (zero, un ou plusieurs coups possibles). */
function svTrouverCoups(g, texte) {
  const brut = svNettoyer(texte);
  if (!brut) return { coups: [] };
  const lettres = [SV_LETTRES[svLangue()]];
  if (svLangue() !== "en") lettres.push(SV_LETTRES.en);
  const legaux = g.moves();
  const essais = [brut];
  /* Majuscule mise par le telephone (« E4 ») ou oubliee (« cf3 ») : l'autre casse en second. */
  const autre = brut.charAt(0) === brut.charAt(0).toLowerCase() ? brut.charAt(0).toUpperCase() + brut.slice(1) : brut.charAt(0).toLowerCase() + brut.slice(1);
  if (autre !== brut) essais.push(autre);
  for (const L of lettres) {
    for (const e of essais) {
      const trouves = legaux.filter(mv => svEcritures(g, mv, [L]).includes(e));
      if (trouves.length) return { coups: trouves };
    }
  }
  return { coups: [] };
}
function svCommande(texte) {
  const s = String(texte || "").trim().toLowerCase();
  if (!s) return null;
  if (s === "?") return "a";
  if (/\d/.test(s)) return null;
  for (const table of [SV_COMMANDES[svLangue()], SV_COMMANDES.en])
    for (const k of ["p", "t", "d", "a"]) if (table[k].includes(s)) return k;
  return null;
}
function svCaseDemandee(texte) {
  const m = /^\s*([a-h])\s*([1-8])\s*\?\s*$/i.exec(String(texte || ""));
  return m ? m[1].toLowerCase() + m[2] : null;
}

/* ---------- la partie a l'ecran ---------- */
/* Ma couleur dans ce qui est a l'ecran, ou -1 s'il n'y a rien a jouer. */
function svMaCouleur() {
  try {
    if (document.body.classList.contains("rush-on")) return -1;
    if (mode === "play") return gameStarted && !(typeof isReviewGame !== "undefined" && isReviewGame) ? myColor : -1;
    if (mode === "friend") {
      if (typeof directActif === "function" && directActif()) return directE && (directE.phase === "debut" || directE.phase === "jeu") ? (directE.moi === "b" ? W : B) : -1;
      return amiStarted ? amiColor : -1;
    }
    if (mode === "puzzles" || mode === "debut") return svVu.camp;
  } catch (e) {}
  return -1;
}
function svEcranJouable() {
  try {
    if (document.body.classList.contains("rush-on")) return false;
    /* L'echiquier doit etre a l'ecran : pas sur le menu de Resoudre (essai dans Chrome). */
    const bw = document.querySelector(".board-wrap");
    if (!bw || bw.classList.contains("hide") || bw.closest(".hide")) return false;
    if (mode === "play") return !!gameStarted || !!isReviewGame;
    if (mode === "puzzles" || mode === "debut" || mode === "friend") return true;
  } catch (e) {}
  return false;
}
function svFini() {
  try {
    if (!legalCache.length) return true;
    if (mode === "play") return typeof gameFinished === "function" && gameFinished();
    if (mode === "puzzles") return typeof enFinales === "function" && enFinales() ? !!(eg && eg.done) : !!puzzleDone;
  } catch (e) {}
  return false;
}
function svCellule(sq) {
  const cells = boardEl.children;
  for (let i = 0; i < cells.length; i++) if (idxToSq(i) === sq) return cells[i];
  return null;
}

/* ---------- parler ---------- */
/* Les reponses du mode sont toujours dites, quel que soit le reglage des
   annonces : on vient de les demander. Elles s'affichent aussi sous le champ. */
function svDire(msg) {
  if (!msg) return;
  svDernier = msg;
  const n = $("svReponse"); if (n) n.textContent = msg;
  const el = $("srAnnounce"); if (!el) return;
  el.textContent = msg === lastAnnounce ? msg + " " : msg;
  lastAnnounce = el.textContent;
}
function sansVoirActif() { return sansVoir; }

/* ---------- jouer le coup tape ---------- */
function svAide() {
  const C = SV_COMMANDES[svLangue()], L = SV_LETTRES[svLangue()];
  /* Le mot, puis sa lettre : « pièces (p) ». */
  const c = {};
  for (const k of ["p", "t", "d", "a"]) { const l = C[k].filter(x => x.length === 1)[0] || "?"; c[k] = [C[k][0] + " (" + l + ")"]; }
  return t("Type a move, for example {ex}. Or type {p} for the pieces, {t} for the clock, {d} for the last move, {a} for this help, or a square followed by a question mark.",
    { ex: "e4, " + L[4] + "f3, O-O, e8=" + L[1], p: c.p[0], t: c.t[0], d: c.d[0], a: c.a[0] });
}
function svJouer(texte) {
  const brut = String(texte || "").trim();
  if (!brut) return;
  const cmd = svCommande(brut);
  if (cmd === "a") return svDire(svAide());
  if (cmd === "p") return svDire(svPieces());
  if (cmd === "t") return svDire(svPendule());
  if (cmd === "d") return svDire(svDernierCoup());
  const cs = svCaseDemandee(brut);
  if (cs) {
    const sq = (8 - +cs[1]) * 16 + "abcdefgh".indexOf(cs[0]), p = viewGame().board[sq];
    return svDire(p ? svMaj(sqLabel(sq, p)) + "." : t("{square} is empty.", { square: cs }));
  }
  if (!svEcranJouable()) return svDire(t("There is no game on the board right now."));
  if (svFini()) return svDire(t("This game is over."));
  if (typeof reviewGame !== "undefined" && reviewGame && typeof exitReview === "function") exitReview();
  const moi = svMaCouleur();
  if (moi < 0 || game.turn !== moi || busy || pendingPromo) return svDire(t("It is not your move."));
  const r = svTrouverCoups(game, brut);
  const aideMot = SV_COMMANDES[svLangue()].a[0];
  if (!r.coups.length) return svDire(t("{move}: this move is not possible here. Type {help} for help.", { move: brut, help: aideMot }));
  let mv = r.coups[0];
  if (r.coups.length > 1) {
    const memes = r.coups.every(x => x.from === mv.from && x.to === mv.to && x.promo);
    if (memes) {
      const L = SV_LETTRES[svLangue()], dest = sqName(mv.to);
      return svDire(t("Promotion: type {list}.", { list: [1, 2, 3, 4].map(i => dest + "=" + L[i]).join(", ") }));
    }
    return svDire(t("Several moves fit: {list}. Say which one.", { list: r.coups.map(x => coupEnMots(game.san(x))).join(" ; ") }));
  }
  svJouerCoup(mv);
}
function svJouerCoup(mv) {
  const a = svCellule(mv.from), b = svCellule(mv.to);
  if (!a || !b) return;
  selected = -1;
  a.click(); b.click();
  if (mv.promo && $("promoModal").classList.contains("on")) {
    const noms = { 5: t("Queen"), 4: t("Rook"), 3: t("Bishop"), 2: t("Knight") };
    const bt = [...$("promoBtns").children].find(x => x.getAttribute("aria-label") === noms[mv.promo]);
    if (bt) bt.click();
  }
  /* Le coup n'est pas parti (refuse par l'ecran) : la case reste choisie. */
  if (selected === mv.from) { selected = -1; try { render(); } catch (e) {} svDire(t("It is not your move.")); }
}

/* ---------- les commandes ---------- */
function svPieces() {
  const g = viewGame(), parts = [];
  for (const [coul, nom] of [[W, t("White")], [B, t("Black")]]) {
    const groupes = [];
    for (const typ of ["k", "q", "r", "b", "n", "p"]) {
      const cases = [];
      /* Colonne par colonne, de a a h : « Pion a2, b2, c2, d2, e4 ». */
      for (let f = 0; f < 8; f++) for (let r = 7; r >= 0; r--) {
        const sq = r * 16 + f, p = g.board[sq];
        if (p && pC(p) === coul && SYM[pT(p)] === typ) cases.push(sqName(sq));
      }
      if (cases.length) groupes.push(svMaj(svMot(typ)) + " " + cases.join(", "));
    }
    parts.push(t("{side}: {list}.", { side: nom, list: groupes.join(". ") }));
  }
  return parts.join(" ");
}
function svTempsMots(txt) {
  const m = /^(\d+):(\d+)(?:\.(\d))?$/.exec(String(txt || "").trim());
  if (!m) return String(txt || "");
  return svDuree(+m[1], +m[2]);
}
/* « 4 minutes 12 secondes » en toutes lettres : un lecteur d'ecran lit mal
   « 4:12 » et « min ». Le pluriel russe et polonais est dans le dictionnaire. */
function svDuree(mn, s) {
  const bout = (n, un, plus) => t(n === 1 ? un : plus, { n: n });
  const p = [];
  if (mn) p.push(bout(mn, "{n} minute", "{n} minutes"));
  if (s || !mn) p.push(bout(s, "{n} second", "{n} seconds"));
  return p.join(" ");
}
function svPendule() {
  const haut = $("clockTop"), bas = $("clockBottom");
  if (!haut || !bas || haut.classList.contains("hide") || bas.classList.contains("hide") || bas.classList.contains("untimed"))
    return t("No clock in this game.");
  /* « Chang | Serieux » : la barre se lirait « barre verticale », on dit une virgule. */
  const dire = (nomId, tpsId) => ($(nomId).textContent || "").trim().replace(/\s*\|\s*/g, ", ") + " " + svTempsMots($(tpsId).textContent);
  return dire("clockBottomName", "clockBottomTime") + ". " + dire("clockTopName", "clockTopTime") + ".";
}
function svDernierCoup() {
  const g = viewGame(), h = g.history;
  if (!h.length) return t("No move yet.");
  let san = "", camp = W;
  try {
    const m = h[h.length - 1].m;
    g.undoMove(); camp = g.turn; san = g.san(m); g.makeMove(m);
  } catch (e) { return t("No move yet."); }
  let s = t("Last move, {side}: {move}.", { side: t(camp === W ? "White" : "Black"), move: coupEnMots(san) });
  if (!svFini() && svMaCouleur() === game.turn && !busy) s += " " + t("Your move.");
  return s;
}

/* ---------- le guetteur des coups ---------- */
/* Apres chaque dessin de l'echiquier : les coups ajoutes depuis la derniere
   fois sont dits, en toutes lettres. Une autre partie (nouvel exercice, autre
   ecran) remet le guetteur a zero sans rien dire, sauf le camp qui joue. */
function svUcis(g) { return g.history.map(h => g.uci(h.m)); }
function svGuetter() {
  let g;
  try { g = game; if (!g || !g.history) return; } catch (e) { return; }
  const ucis = svUcis(g), fen = g.fen();
  if (fen === svVu.fen) return;
  const avant = svVu;
  let nouveaux = null;
  if (avant.fen && ucis.length > avant.ucis.length && avant.ucis.every((u, i) => u === ucis[i])) {
    try {
      const ombre = new Game(avant.fen), dits = [];
      for (const u of ucis.slice(avant.ucis.length)) {
        const mv = ombre.moves().find(x => ombre.uci(x) === u);
        if (!mv) { nouveaux = null; break; }
        dits.push({ camp: ombre.turn, san: ombre.san(mv) });
        ombre.makeMove(mv);
        nouveaux = dits;
      }
      if (nouveaux && ombre.fen() !== fen) nouveaux = null;
    } catch (e) { nouveaux = null; }
  }
  svVu = { fen: fen, ucis: ucis, camp: nouveaux ? avant.camp : g.turn };
  if (!nouveaux) {
    /* Nouvelle position dans un exercice ou une lecon : qui joue. */
    if (sansVoir && (mode === "puzzles" || mode === "debut") && !document.body.classList.contains("rush-on"))
      svDire(t(g.turn === W ? "White to move." : "Black to move."));
    return;
  }
  /* La partie contre l'ordinateur est deja dite par ui3.js, les coups de
     l'application dans Apprendre par debutAnnoncer (ui3.js). */
  if (mode === "play" || document.body.classList.contains("rush-on")) return;
  for (const c of nouveaux) {
    const moi = c.camp === svVu.camp && (mode === "puzzles" || mode === "debut") || (mode === "friend" && c.camp === svMaCouleur());
    if (mode === "debut" && !moi) continue;
    const mots = coupEnMots(c.san);
    if (typeof announce === "function") announce(moi ? t("You: {move}", { move: mots }) : t("Opponent: {move}", { move: mots }), "move");
  }
}

/* ---------- les alertes de pendule ---------- */
function svSecondes(txt) {
  const m = /^(\d+):(\d+)(?:\.(\d))?$/.exec(String(txt || "").trim());
  return m ? +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 10 : 0) : null;
}
function svVeiller() {
  if (!sansVoir) return;
  let enCours = false;
  try { enCours = typeof partieEnCours === "function" && partieEnCours(); } catch (e) {}
  const bas = $("clockBottom");
  if (!enCours || !bas || bas.classList.contains("hide") || bas.classList.contains("untimed") || bas.classList.contains("corr")) return;
  const s = svSecondes($("clockBottomTime").textContent);
  if (s === null) return;
  /* Une alerte ne part qu'apres avoir vu la pendule au-dessus de son seuil :
     une partie d'une minute ne commence pas par « Il te reste 1 min ». Une
     pendule qui remonte (increment, nouvelle partie) la rearme. */
  for (const seuil of [60, 30, 10]) {
    if (s > seuil + 1) svArmees[seuil] = true;
    else if (s <= seuil && svArmees[seuil]) {
      svArmees[seuil] = false;
      svDire(t("You have {time} left.", { time: seuil === 60 ? svDuree(1, 0) : svDuree(0, seuil) }));
    }
  }
}

/* ---------- le champ sous l'echiquier, le lien cache, le reglage ---------- */
function svBatir() {
  if ($("svBloc")) return;
  const bas = $("clockBottom");
  if (!bas || !bas.parentNode) return;
  const bloc = document.createElement("div");
  bloc.id = "svBloc"; bloc.className = "lichess-import sv-bloc hide";
  poserHtml(bloc, '<label class="note" for="svChamp" id="svEtiquette"></label>' +
    '<div class="lichess-row"><input class="linkbox" id="svChamp" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-describedby="svReponse">' +
    '<button class="btn" id="svJouer" type="button"></button></div>' +
    '<p class="note" id="svReponse"></p>');
  bas.parentNode.insertBefore(bloc, bas.nextSibling);
  const lien = document.createElement("button");
  lien.type = "button"; lien.id = "svLien"; lien.className = "skiplink";
  const cadre = document.querySelector(".board-frame");
  if (cadre && cadre.parentNode) cadre.parentNode.insertBefore(lien, cadre);
  const envoyer = () => { const c = $("svChamp"); const v = c.value; c.value = ""; svJouer(v); };
  $("svChamp").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); envoyer(); } });
  $("svJouer").onclick = () => { envoyer(); try { $("svChamp").focus(); } catch (e) {} };
  /* Le champ ne prend le focus qu'une fois montre : svAllumer attend le
     stockage, et un champ encore masque refuse le focus (essai dans Chrome). */
  lien.onclick = async () => { await svAllumer(true); try { $("svChamp").focus(); } catch (e) {} };
  svTextes();
}
function svTextes() {
  const set = (id, txt) => { const e = $(id); if (e) e.textContent = txt; };
  const L = SV_LETTRES[svLangue()];
  set("svEtiquette", t("Your move"));
  set("svJouer", t("Play"));
  set("svLien", t("Play without seeing the board"));
  const c = $("svChamp"); if (c) c.placeholder = "e4, " + L[4] + "f3, O-O";
  set("svReponse", svDernier || t("Type {help} for the commands.", { help: SV_COMMANDES[svLangue()].a[0] }));
  set("prefsSansVoirLabel", t("Play without seeing the board"));
  set("prefsSansVoirNote", t("A field under the board to type your moves and ask where the pieces are or how much time is left. Moves are read aloud by your screen reader."));
  /* Les commandes, dans la langue de la page (2026-12-12, demande
     d Alexandre du 6/12) : le mot, puis sa lettre, comme dans l aide. */
  const tou = $("prefsSansVoirTouches");
  if (tou) {
    const C = SV_COMMANDES[svLangue()], e = s => echapper(s);
    const mot = k => C[k][0] + " (" + (C[k].filter(x => x.length === 1)[0] || "?") + ")";
    const lignes = [["e4, " + L[4] + "f3, O-O", t("a move")], [mot("p"), t("the pieces")], [mot("t"), t("the clock")],
      [mot("d"), t("the last move")], [mot("a"), t("this help")], ["e4?", t("what is on a square")]];
    poserHtml(tou, '<p class="note">' + e(t("To type in the field under the board:")) + "</p><dl data-sans-figurines>" +
      lignes.map(l => "<dt>" + e(l[0]) + "</dt><dd>" + e(l[1]) + "</dd>").join("") + "</dl>");
  }
  const seg = $("segSansVoir");
  if (seg) {
    poserHtml(seg, "");
    for (const v of ["on", "off"]) {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("data-v", v); b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String((v === "on") === sansVoir));
      b.textContent = v === "on" ? svT("On (blind mode)", "On") : svT("Off (blind mode)", "Off");
      b.onclick = () => svAllumer(v === "on");
      seg.appendChild(b);
    }
  }
}
/* Les zones de statut de Jouer et des exercices sont lues tant que le mode est allume. */
function svStatutsLus() {
  for (const id of ["status", "exStatus"]) {
    const e = $(id); if (!e) continue;
    if (sansVoir) { e.setAttribute("role", "status"); e.setAttribute("data-sv", "1"); }
    else if (e.getAttribute("data-sv")) { e.removeAttribute("role"); e.removeAttribute("data-sv"); }
  }
}
function svMontrer() {
  svBatir();
  const bloc = $("svBloc"), lien = $("svLien");
  const voir = svEcranJouable();
  if (bloc) bloc.classList.toggle("hide", !(sansVoir && voir));
  if (lien) lien.hidden = sansVoir || !voir;
  svStatutsLus();
}
async function svAllumer(oui, silence) {
  sansVoir = !!oui;
  if (!silence) { try { await window.storage.set("chang64:sansvoir", sansVoir ? "1" : "0"); } catch (e) {} }
  svTextes(); svMontrer();
  if (!silence) svDire(sansVoir ? t("Playing without seeing the board: on. Type your moves in the field under the board.") : t("Playing without seeing the board: off."));
}
async function svCharger() {
  let oui = false;
  try { const r = await window.storage.get("chang64:sansvoir"); oui = !!(r && r.value === "1"); } catch (e) {}
  svAllumer(oui, true);
}

/* ---------- la promotion choisie sur l'echiquier ---------- */
/* La fenetre de promotion s'ouvrait sans prendre le focus : au clavier, on ne
   savait pas qu'elle etait la. Elle le prend desormais quand le coup vient du
   clavier, et le mode le dit. */
function svPromoVeiller() {
  const pm = $("promoModal");
  if (!pm || typeof MutationObserver !== "function") return;
  let ouverte = false;
  new MutationObserver(() => {
    const on = pm.classList.contains("on");
    if (on && !ouverte && document.documentElement.dataset.saisie === "clavier") {
      const b = $("promoBtns") && $("promoBtns").firstElementChild;
      if (b) try { b.focus(); } catch (e) {}
      if (sansVoir) svDire(t("Promotion: choose a piece."));
    }
    ouverte = on;
  }).observe(pm, { attributes: true, attributeFilter: ["class"] });
}

/* ---------- branchements ---------- */
if (typeof boardEl !== "undefined" && boardEl && typeof MutationObserver === "function") {
  new MutationObserver(() => { try { svGuetter(); svMontrer(); } catch (e) {} }).observe(boardEl, { childList: true, subtree: true });
}
if (typeof abonner === "function") abonner("ecran", "sansvoir", () => { try { svMontrer(); if (mode === "prefs" || $("segSansVoir")) svTextes(); } catch (e) {} });
svBatir();
svPromoVeiller();
svCharger();
setInterval(svVeiller, 500);
