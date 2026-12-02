/* chang64 - le coach qui dit pourquoi (2026-11-28)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Demande d'Alexandre (correctifs du 27/11, point 6, elargi le 28/11) : trop
 * de fautes n'avaient que « Le coach preferait Dd4. », et un coup silencieux
 * seulement « Pourtant, c'est le meilleur coup de la position. ». Ses choix
 * (QCM du 28/11) :
 *   relecture  suite_permise, suite_manquee : la suite jouee sur l'echiquier,
 *              pieces comptees ; promo_permise ; mat3_manque, mat3_permis.
 *   exercices  coup silencieux : le clouage, avec le compte des attaques.
 * Non retenus : clouage, defenseur parti, decouverte et enfilade dans la
 * relecture ; menace de mat et menace de prise dans les exercices.
 *
 * REGLE DE VERITE, la meme que coach.js : une phrase n'est dite que si son
 * fait est controle ici, sur l'echiquier, par les regles du jeu. Le moteur
 * dit seulement quels coups regarder (sa suite) ; les pieces gagnees sont
 * comptees sur l'echiquier une fois la suite jouee. Sinon rien ne change :
 * « Le coach preferait... », « Pourtant, c'est le meilleur coup... ».
 *
 * LES CAS (J : le joueur qui a joue m ; A : son adversaire ; b : le meilleur
 * coup du moteur ; pv : la suite du moteur depuis la position, qui commence
 * par b ; pvr : sa suite apres m, qui commence par la reponse r).
 *   mat3_manque    le moteur annoncait un mat en 3 ; b force bien le mat en
 *                  trois coups (toutes les defenses essayees), et il n'y a
 *                  pas de mat plus court.
 *   mat3_permis    pareil pour r apres m ; avant m, le moteur n'annoncait
 *                  aucun mat contre J.
 *   promo_permise  r fait une dame que rien n'attaque ; apres b, aucune
 *                  promotion en dame de A n'etait a l'abri.
 *   suite_permise  aucun autre cas ne s'applique ; en jouant pvr, A a gagne
 *                  au moins deux points a un moment calme (voir suite()), trois
 *                  demi-coups au plus ; ce que m a pris est decompte ; et la
 *                  suite du moteur apres b ne coutait pas autant a J.
 *   suite_manquee  pareil pour pv, au profit de J ; et la suite apres m ne
 *                  rapportait pas autant a J.
 *   clouage        (exercices) apres le premier coup de la solution, une
 *                  piece adverse (pas un pion) est seule entre son roi et
 *                  une dame, une tour ou un fou qui tire sur cette ligne, et
 *                  elle ne l'etait pas avant. Le compte : pieces qui peuvent
 *                  legalement la prendre, pieces adverses qui visent sa case.
 *
 * FICHIER A PART, comme lecons.js : le script principal est a 2 000
 * caracteres de son garde-fou (600 000). Appele en defer par la page, donc
 * execute apres le script principal : il enveloppe COACH.expliquer,
 * coachPhrase et explainSentence. S'il ne se charge pas, le coach et les
 * exercices parlent comme avant. Dans node (tests, coach_controle.js) :
 * require("./pourquoi.js") rend COACH avec ses nouveaux cas. */
(function () {
  "use strict";
  const C = typeof COACH !== "undefined" ? COACH : (typeof require === "function" ? require("./coach.js") : null);
  if (!C || C.clouage) { if (typeof module !== "undefined" && module.exports) module.exports = C; return; }

  const VAL = C.VAL, LET = { 1: "p", 2: "n", 3: "b", 4: "r", 5: "q", 6: "k" };
  const O_B = [-17, -15, 15, 17], O_R = [-16, -1, 1, 16];
  const nom = s => "abcdefgh"[s & 7] + (8 - (s >> 4));
  const typ = p => p & 7, coul = p => p >> 3;
  const uci = m => nom(m.from) + nom(m.to) + (m.promo ? LET[m.promo] : "");
  const trouver = (g, u) => { if (!u) return null; for (const m of g.moves()) if (uci(m) === u) return m; return null; };
  /* Pieces de chaque camp, par lettre : [{p:8,n:2,...},{...}]. */
  function pieces(g) {
    const s = [{}, {}], b = g.board;
    for (let sq = 0; sq < 128; sq++) { if (sq & 0x88) { sq += 7; continue; } const p = b[sq]; if (p && typ(p) !== 6) { const l = LET[typ(p)]; s[coul(p)][l] = (s[coul(p)][l] || 0) + 1; } }
    return s;
  }
  function materiel(g) {
    const s = [0, 0], b = g.board;
    for (let sq = 0; sq < 128; sq++) { if (sq & 0x88) { sq += 7; continue; } const p = b[sq]; if (p) s[coul(p)] += VAL[typ(p)]; }
    return s;
  }
  const points = l => Object.keys(l).reduce((n, k) => n + VAL["pnbrqk".indexOf(k) + 1] * l[k], 0);
  /* Ce qu'un camp a de moins entre deux comptes. */
  function manque(av, ap) { const o = {}; for (const k of "pnbrq") { const d = (av[k] || 0) - (ap[k] || 0); if (d > 0) o[k] = d; } return o; }

  /* La suite pv, jouee depuis g pour le camp au trait. Rend le premier moment
     CALME ou ce camp a gagne au moins deux points :
     - l'adversaire vient de jouer et l'avance est toujours la, ou
     - ce camp vient de jouer, et le coup suivant de la suite n'est pas une
       prise ; si la suite s'arrete la, l'adversaire n'a aucune prise.
     Et ce gain doit TENIR (le controle du 28/11 a montre des suites ou la
     piece etait reprise un peu plus loin) :
     - si c'est a l'adversaire de jouer, aucune de ses prises ne ramene
       l'avance sous deux points ; si c'est a ce camp de jouer, aucune prise
       que l'adversaire MENACE (le trait lui etant rendu) non plus ;
     - dans tout le reste de la suite du moteur, l'avance ne redescend
       jamais sous deux points (releve aux moments ou le coup suivant n'est
       pas une prise, et au bout), et personne ne fait de dame.
     max demi-coups au plus. Une promotion arrete tout (cas a part). Rend
     { coups, gagne, perdu, net } ou null ; g est rendu tel qu'il a ete recu. */
  function suite(g, pv, max) {
    if (!pv || !pv.length) return null;
    const camp = g.turn, av = pieces(g);
    let fait = 0;
    try {
      for (let k = 0; k < pv.length && k < max; k++) {
        const m = trouver(g, pv[k]);
        if (!m || m.promo) return null;
        g.makeMove(m); fait++;
        const ap = pieces(g);
        const gagne = manque(av[camp ^ 1], ap[camp ^ 1]), perdu = manque(av[camp], ap[camp]);
        const net = points(gagne) - points(perdu);
        if (net < 2) continue;
        let calme;
        if (k % 2 === 1) calme = true;
        else {
          const rep = g.moves();
          if (!rep.length) return null;
          if (k + 1 < pv.length) { const nx = trouver(g, pv[k + 1]); calme = !!nx && !nx.captured && !nx.promo; }
          else calme = !rep.some(x => x.captured || x.promo);
        }
        if (!calme) continue;
        if (k % 2 === 0 && g.moves().some(x => x.captured && net - VAL[typ(x.captured)] < 2)) continue;
        if (k % 2 === 1) {
          /* C'est a ce camp de jouer, mais l'adversaire vient peut-etre
             d'attaquer la piece qui a pris (controle du 28/11 : Fxf6 c6, et
             la dame reprend en f6 au coup suivant). Le trait rendu a
             l'adversaire, aucune prise ne doit ramener l'avance sous deux
             points. En echec, on ne dit rien. */
          if (g.inCheck()) continue;
          const f = g.fen().split(" ");
          f[1] = f[1] === "w" ? "b" : "w"; f[3] = "-";
          let h = null;
          try { h = new g.constructor(f.join(" ")); } catch (x) { h = null; }
          if (!h || h.moves().some(x => x.captured && net - VAL[typ(x.captured)] < 2)) continue;
        }
        /* Le reste de la suite. */
        let tient = true;
        for (let j = k + 1; j < pv.length && j < 16; j++) {
          const x = trouver(g, pv[j]);
          if (!x) break;
          if (x.promo) { tient = false; break; }
          g.makeMove(x); fait++;
          const nx = j + 1 < pv.length && j + 1 < 16 ? trouver(g, pv[j + 1]) : null;
          if (nx && nx.captured) continue;
          const p2 = pieces(g);
          if (points(manque(av[camp ^ 1], p2[camp ^ 1])) - points(manque(av[camp], p2[camp])) < 2) { tient = false; break; }
        }
        return tient ? { coups: pv.slice(0, k + 1), gagne: gagne, perdu: perdu, net: net } : null;
      }
      return null;
    } finally { while (fait > 0) { g.undoMove(); fait--; } }
  }
  /* Le meilleur et le pire bilan de materiel du camp au trait le long d'une
     suite (0 au depart), releve aux moments ou le coup suivant n'est pas une
     prise, et au bout de la suite : au milieu d'un echange, le compte ne veut
     rien dire. null si la suite ne se joue pas. */
  function bornes(g, coups, max) {
    const camp = g.turn, av = materiel(g);
    let fait = 0, min = 0, mx = 0;
    try {
      for (let k = 0; k < coups.length && k < max; k++) {
        const m = trouver(g, coups[k]);
        if (!m) return k === 0 ? null : { min: min, max: mx };
        g.makeMove(m); fait++;
        const nx = k + 1 < coups.length && k + 1 < max ? trouver(g, coups[k + 1]) : null;
        if (nx && nx.captured) continue;
        const ap = materiel(g), bil = (ap[camp] - av[camp]) - (ap[camp ^ 1] - av[camp ^ 1]);
        if (bil < min) min = bil;
        if (bil > mx) mx = bil;
      }
      return { min: min, max: mx };
    } finally { while (fait > 0) { g.undoMove(); fait--; } }
  }
  /* Le camp au trait force-t-il le mat en n coups au plus ? Meme question que
     COACH.forceMat, mais comptee : chaque liste de coups legaux coute cher
     (un dixieme de milliseconde sur un PC, bien plus sur un telephone), et
     un mat en trois en demanderait des dizaines de milliers. Les echecs sont
     donc essayes d'abord, un coup qui ne fait pas echec n'est jamais
     regarde au dernier coup, et B.n borne le nombre de listes : s'il tombe
     sous zero, la reponse est « non » et le coach se tait (B.court vrai). */
  function force(g, n, B) {
    if (n <= 0) return false;
    const echecs = [], autres = [];
    for (const m of g.moves()) { g.makeMove(m); (g.inCheck() ? echecs : autres).push(m); g.undoMove(); }
    for (const m of (n === 1 ? echecs : echecs.concat(autres))) {
      if (--B.n < 0) { B.court = true; return false; }
      g.makeMove(m);
      const rep = g.moves();
      let ok;
      if (!rep.length) ok = g.inCheck();
      else if (n === 1) ok = false;
      else { ok = true; for (const r of rep) { g.makeMove(r); const s = force(g, n - 1, B); g.undoMove(); if (!s) { ok = false; break; } } }
      g.undoMove();
      if (ok) return true;
      if (B.court) return false;
    }
    return false;
  }
  const BUDGET = 2500;
  /* Le coup x (du camp au trait dans g) force-t-il le mat en trois coups, sans
     qu'aucun mat plus court existe dans la position ? */
  function mat3Par(g, x) {
    if (!x) return false;
    const B = { n: BUDGET, court: false };
    if (force(g, 2, B) || B.court) return false;
    g.makeMove(x);
    const rep = g.moves();
    let ok = rep.length > 0;
    if (ok) for (const r of rep) { g.makeMove(r); const s = force(g, 2, B); g.undoMove(); if (!s) { ok = false; break; } }
    g.undoMove();
    return ok && !B.court;
  }
  /* Une promotion en dame que rien n'attaque est-elle jouable par le camp au trait ? */
  function dameSure(g) {
    const camp = g.turn;
    for (const x of g.moves()) {
      if (x.promo !== 5) continue;
      g.makeMove(x);
      const sure = C.attaquants(g, x.to, camp ^ 1).length === 0;
      g.undoMove();
      if (sure) return true;
    }
    return false;
  }

  /* Trois demi-coups au plus (choix d'Alexandre, QCM du 28/11) : sur 336
     suites controlees, le gain des suites de 4 a 6 demi-coups ne tenait pas
     plus loin 13 fois sur 244, celui des suites courtes toujours (92 sur 92).
     HORIZON : jusqu'ou l'on regarde l'autre suite pour comparer. */
  const MAX = 3, HORIZON = 7;
  const avant = C.expliquer;
  function expliquer(G, d) {
    const e = avant(G, d);
    if (e && (e.cas === "pat" || /^mat/.test(e.cas))) return e;
    let g;
    try { g = new G(d.fen); } catch (x) { return e; }
    const J = g.turn;
    const m = trouver(g, d.coup); if (!m) return e;
    const b = d.meilleur && d.meilleur !== d.coup ? trouver(g, d.meilleur) : null;
    const mieux = b ? d.meilleur : null;
    /* Le coup mate : rien a expliquer. */
    g.makeMove(m);
    const fini = g.moves().length === 0;
    g.undoMove();
    if (fini) return e;
    /* --- mat en trois --- */
    if (d.mateAvant === 3 && b && mat3Par(g, b)) return { cas: "mat3_manque", de: "avant", coup: d.meilleur };
    if (d.mateApres === 3 && (d.mateAvant == null || d.mateAvant > 0)) {
      g.makeMove(m);
      const r = trouver(g, d.reponse), ok = mat3Par(g, r);
      g.undoMove();
      if (ok) return { cas: "mat3_permis", de: "apres", coup: d.reponse, mieux: mieux };
    }
    /* --- promotion permise --- */
    let promo = null;
    g.makeMove(m);
    const r = trouver(g, d.reponse);
    if (r && r.promo === 5 && b) {
      g.makeMove(r);
      const sure = C.attaquants(g, r.to, J).length === 0;
      g.undoMove();
      g.undoMove();
      if (sure) {
        g.makeMove(b);
        const aussi = dameSure(g);
        g.undoMove();
        if (!aussi) promo = { cas: "promo_permise", de: "apres", coup: d.reponse, mieux: mieux, poids: 8 };
      }
    } else g.undoMove();
    if (promo && (!e || promo.poids > e.poids)) return promo;
    if (e) return e;
    /* --- la suite qui coute, la suite qui rapportait --- */
    if (!b || !d.pv || !d.pvr || d.pv[0] !== d.meilleur || d.pvr[0] !== d.reponse) return null;
    /* Un mat annonce, dans un sens ou dans l'autre : le materiel n'est pas la raison. */
    if (d.mateAvant != null || d.mateApres != null) return null;
    const cands = [];
    const pris = m.captured ? VAL[typ(m.captured)] : 0;
    g.makeMove(m);
    const sp = suite(g, d.pvr, MAX);
    g.undoMove();
    if (sp) {
      const apresB = bornes(g, d.pv, HORIZON);
      const poids = sp.net - pris - (apresB ? -apresB.min : 99);
      if (poids >= 2) cands.push({ cas: "suite_permise", de: "apres", coup: sp.coups[0], ligne: sp.coups, gagne: sp.gagne, perdu: sp.perdu, mieux: mieux, poids: poids });
    }
    const sm = suite(g, d.pv, MAX);
    if (sm) {
      const apresM = bornes(g, [d.coup].concat(d.pvr), HORIZON);
      const poids = sm.net - (apresM ? apresM.max : 99);
      if (poids >= 2) cands.push({ cas: "suite_manquee", de: "avant", coup: sm.coups[0], ligne: sm.coups, gagne: sm.gagne, perdu: sm.perdu, poids: poids });
    }
    if (!cands.length) return null;
    return cands.length > 1 && cands[1].poids > cands[0].poids ? cands[1] : cands[0];
  }

  /* ---------- Le clouage d'un coup silencieux (exercices) ---------- */
  /* Pieces de « victime » seules entre leur roi et une piece adverse qui tire
     sur cette ligne : [{ x : la piece clouee, s : celle qui cloue }]. */
  function cloues(g, victime) {
    const b = g.board, out = [];
    let k = -1;
    for (let sq = 0; sq < 128; sq++) { if (sq & 0x88) { sq += 7; continue; } const p = b[sq]; if (p && typ(p) === 6 && coul(p) === victime) { k = sq; break; } }
    if (k < 0) return out;
    for (const d of O_B.concat(O_R)) {
      const diag = O_B.indexOf(d) >= 0;
      let s = k + d, x = -1;
      while (!(s & 0x88)) {
        const p = b[s];
        if (p) {
          if (x < 0) { if (coul(p) !== victime) break; x = s; }
          else {
            if (coul(p) !== victime) { const t = typ(p); if (t === 5 || (diag && t === 3) || (!diag && t === 4)) out.push({ x: x, s: s }); }
            break;
          }
        }
        s += d;
      }
    }
    return out;
  }
  /* Le coup (UCI) joue dans fen cloue-t-il une piece adverse sur son roi ?
     Rend { piece, par, n, m } ou null. n : pieces du camp qui peuvent
     legalement prendre la piece clouee ; m : pieces adverses qui visent sa
     case. n et m sont null quand le compte n'est pas sur (le coup fait echec,
     ou une piece qui vise la case ne peut pas legalement prendre). */
  function clouage(G, fen, coup) {
    let g;
    try { g = new G(fen); } catch (e) { return null; }
    const camp = g.turn, adv = camp ^ 1;
    const mv = trouver(g, coup); if (!mv) return null;
    const deja = cloues(g, adv);
    g.makeMove(mv);
    const nouveaux = cloues(g, adv).filter(c => typ(g.board[c.x]) !== 1 && !deja.some(a => a.x === c.x && a.s === c.s));
    if (!nouveaux.length) return null;
    nouveaux.sort((a, b) => VAL[typ(g.board[b.x])] - VAL[typ(g.board[a.x])]);
    const c = nouveaux[0], x = c.x;
    const res = { piece: { p: LET[typ(g.board[x])], sq: nom(x) }, par: { p: LET[typ(g.board[c.s])], sq: nom(c.s) }, n: null, m: null };
    if (!g.inCheck()) {
      const visent = C.attaquants(g, x, camp).length;
      const f = g.fen().split(" ");
      f[1] = f[1] === "w" ? "b" : "w"; f[3] = "-";
      let h = null;
      try { h = new G(f.join(" ")); } catch (e) { h = null; }
      if (h) {
        const legales = h.moves().filter(y => y.to === x && y.captured && !(y.flags & 16)).map(y => y.from).filter((v, i, a) => a.indexOf(v) === i).length;
        if (legales === visent) { res.n = visent; res.m = C.attaquants(g, x, adv).length; }
      }
    }
    return res;
  }

  C.expliquer = expliquer;
  C.suite = suite; C.bornes = bornes; C.mat3Par = mat3Par; C.clouage = clouage; C.cloues = cloues;
  /* relire() appelle COACH.expliquer par l'objet (coach.js) : il passe donc par ici. */
  if (typeof module !== "undefined" && module.exports) module.exports = C;

  /* ==========================================================
     L'ECRAN (dans la page seulement)
     ========================================================== */
  if (typeof document === "undefined" || typeof t !== "function") return;
  /* La suite ecrite : « Nxe4 Bxe4 Qxd4 », rejouee depuis la position. */
  function ecrireLigne(fen, coups, mots) {
    const out = [];
    try {
      const g = new Game(fen);
      for (const u of coups) {
        const m = g.moves().find(x => g.uci(x) === u);
        if (!m) break;
        const s = g.san(m);
        out.push(mots && typeof sanEnMots === "function" ? sanEnMots(s) : s);
        g.makeMove(m);
      }
    } catch (e) {}
    return out.join(mots ? ", " : " ");
  }
  function gainEcrit(e) {
    let s = "";
    try { s = phraseGain({ gagne: e.gagne || {}, perdu: e.perdu || {} }); } catch (x) { s = ""; }
    /* Trois sortes de pieces ou plus : « du materiel », le mot de la grammaire. */
    if (!s) { try { s = GRAMMAIRE.lot(LANG, { p: 1, n: 1, b: 1 }); } catch (x) { s = ""; } }
    return s;
  }
  /* Point « coach:phrase » (coach.js, aiguillage.js, 2026-11-29) : les
     nouveaux cas remplacent le coeur ; les autres passent. */
  if (typeof abonner === "function") abonner("coach:phrase", "pourquoi", {
    avant(ev) {
      const v = phraseCas.apply(this, ev.args);
      if (v !== undefined) ev.remplacer(v);
    }
  });
  function phraseCas(e, fen, coup, mots) {
      if (e && (e.cas === "suite_permise" || e.cas === "suite_manquee" || e.cas === "promo_permise" || e.cas === "mat3_manque" || e.cas === "mat3_permis")) {
        const depuis = e.de === "avant" ? fen : coachFenApres(fen, coup);
        const ecrire = s => mots && typeof sanEnMots === "function" ? sanEnMots(s) : s;
        const move = e.coup ? ecrire(coachSan(depuis, e.coup)) : "";
        if (e.cas === "mat3_manque") return t("There was a forced checkmate in 3 moves, starting with {move}.", { move: move });
        if (e.cas === "mat3_permis") return t("After this move, the opponent has a forced checkmate in 3 moves, starting with {move}.", { move: move });
        if (e.cas === "promo_permise") return t("After this move, the opponent's pawn becomes a queen: {move}.", { move: move });
        const line = ecrireLigne(depuis, e.ligne || [], mots), gain = gainEcrit(e);
        if (!line || !gain) return t("The coach preferred {move}.", { move: ecrire(coachSan(fen, e.mieux || e.coup)) });
        return e.cas === "suite_permise"
          ? t("After this move, the opponent wins {gain} with {line}.", { gain: gain, line: line })
          : t("There was better: {line} wins {gain}.", { gain: gain, line: line });
      }
      return undefined;
  }
  /* Exercices : un coup silencieux dit pourquoi, quand il cloue. Seule la
     phrase « Pourtant, c'est le meilleur coup de la position. » est
     remplacee ; les autres explications ne bougent pas. */
  /* Point « exercice:explication » (ui.js, aiguillage.js, 2026-11-29). */
  if (typeof abonner === "function") abonner("exercice:explication", "pourquoi", {
    apres(ev) { ev.resultat = clouageDit(ev.args[0], ev.resultat); }
  });
  function clouageDit(p, s) {
      try {
        if (!p || p.theme !== "Quiet move" || !s || !p.fen || !p.sol || !p.sol.length) return s;
        let fin = t("Yet it is the strongest move on the board.");
        /* Depuis le 01/12, un coup tranquille qui attaque la dame le dit
           (« Re1 attaque la dame en e7. », ui.js) a la place de « Pourtant… ».
           Si ce coup cloue cette dame, le clouage remplace la phrase ; s'il
           cloue une autre piece, il vient apres. */
        let garder = "";
        if (s.slice(-fin.length) !== fin) {
          if (typeof dameAttaquee !== "function") return s;
          const dq = dameAttaquee(p);
          if (!dq) return s;
          const g0 = new Game(p.fen), m0 = g0.moves().find(x => g0.uci(x) === p.sol[0]);
          if (!m0) return s;
          const phrase = t("{move} attacks {queen}.", { move: g0.san(m0), queen: dq });
          if (s.slice(-phrase.length) !== phrase) return s;
          fin = phrase; garder = phrase;
        }
        const c = clouage(Game, p.fen, p.sol[0]);
        if (!c) return s;
        /* Une autre piece clouee que la dame attaquee : on garde la phrase de la dame. */
        if (garder && !(String(c.piece.p).toLowerCase() === "q" && garder.includes(c.piece.sq))) fin = "";
        if (!fin) return s + " " + clouagePhrase(c);
        return s.slice(0, -fin.length) + clouagePhrase(c);
      } catch (e) { return s; }
  }
  function clouagePhrase(c) {
    const piece = groupe(c.piece.p, c.piece.sq);
    let dit = t("It pins {piece} to the king.", { piece: piece });
    if (c.n != null && c.n > c.m) {
      dit += " " + (c.m === 0 ? t("Nothing defends {piece}.", { piece: piece })
        : c.m === 1 ? t("{piece} is attacked {n} times and defended only once.", { piece: piece, n: c.n })
          : t("{piece} is attacked {n} times and defended {m} times.", { piece: piece, n: c.n, m: c.m }));
    }
    return dit;
  }
})();
