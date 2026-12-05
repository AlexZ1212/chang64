/* Verification du contenu du chemin d'apprentissage (2026-11-22).
   Lancement : node tests/check_chemin_positions.js (apres node build_site.js)

   Tout fait d'echecs ecrit dans une lecon doit etre exact. Ce test relit
   chaque position de chemin/*.json (chapitres et test de placement) :
   - par le moteur de regles : coups legaux, mats et pats annonces, roque
     interdit, suite jouable, pieces dites defendues ou non, comptes
     d'attaquants et de defenseurs ;
   - par Stockfish, selon le champ "controle" de l'exercice :
       "meilleur" : les solutions sont les meilleurs coups, et tout autre coup
                    est nettement moins bon (au moins un pion d'ecart) ;
       "premier"  : la solution est le premier choix de Stockfish ;
       "bon"      : la solution n'est pas une faute (a moins de 0,8 pion du
                    meilleur coup) ; pour un geste qu'on apprend (roquer) ;
     et tout coup range dans "faux" avec sa raison propre perd vraiment au
     moins un pion et demi par rapport a la solution, sauf promotion mineure ;
   - puis les textes : les 10 langues partout, aucun tic d'ecriture, la
     ponctuation francaise du fichier construit. */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..");
const { Game } = require(path.join(SRC, "engine.js"));
const CHEMIN = require(path.join(SRC, "chemin_build.js"));
const { CODES } = require(path.join(SRC, "langues", "registre.js"));
const { ouvrir } = require("./outils/stockfish_node.js");
const TABLE = require("./outils/finales_controle.js");
const FOUS = require("./outils/finales_fous.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const PROF = 12;
const coup = (g, u) => g.moves().find(m => g.uci(m) === u);
function partie(ex) {
  const g = new Game(ex.fen);
  if (ex.avant) g.makeMove(coup(g, ex.avant));
  return g;
}
/* Apres une prise blanche sur la case, les Noirs peuvent-ils reprendre ? */
function reprises(ex, caseNom) {
  const g = partie(ex), out = [];
  for (const m of g.moves()) {
    if (g.uci(m).slice(2, 4) !== caseNom) continue;
    g.makeMove(m);
    out.push({ par: g.history[g.history.length - 1] ? caseDe(m) : "", n: new Set(g.moves().filter(x => g.uci(x).slice(2, 4) === caseNom).map(x => g.uci(x).slice(0, 2))).size });
    g.undoMove();
  }
  return out;
  function caseDe(m) { return g.uci(m).slice(0, 2); }
}

/* noir : le joueur a les Noirs (chapitre 21, 2026-12-03). */
async function controlerExo(sf, ex, nom, noir) {
  const g = partie(ex);
  T(nom + " : " + (noir ? "les Noirs" : "les Blancs") + " jouent", g.turn === (noir ? 1 : 0));
  const legaux = g.moves().map(m => g.uci(m));
  T(nom + " : solutions legales", ex.sol.every(u => legaux.includes(u)), ex.sol.join(" "));
  if (ex.cible) T(nom + " : la case marquee est l'arrivee de la solution", ex.sol[0].slice(2, 4) === ex.cible);
  const mats = [], pats = [];
  for (const m of g.moves()) { g.makeMove(m); if (g.isCheckmate()) mats.push(g.uci(m)); else if (g.isStalemate()) pats.push(g.uci(m)); g.undoMove(); }
  const tri = a => a.slice().sort().join(" ");
  if (ex.mat) T(nom + " : les solutions sont exactement les mats en un coup", tri(mats) === tri(ex.sol), tri(mats));
  if (ex.pat) T(nom + " : les coups annonces font bien pat, et eux seuls", tri(pats) === tri(ex.pat), tri(pats));
  for (const u of ex.interdit || []) T(nom + " : le coup " + u + " est bien interdit", !legaux.includes(u));
  /* « Joue un coup qui ne fait pas pat, n'importe lequel » (2026-11-22). */
  if (ex.sansPat) {
    T(nom + " : les solutions sont exactement les coups qui ne font pas pat", tri(legaux.filter(u => !pats.includes(u))) === tri(ex.sol) && pats.length > 0, tri(pats));
    const donnes = ex.sol.filter(u => { const h = partie(ex); h.makeMove(coup(h, u)); return h.moves().some(x => x.captured); });
    T(nom + " : aucun coup accepte ne donne une piece", donnes.length === 0, donnes.join(" "));
    T(nom + " : chaque coup qui fait pat a sa raison", pats.every(u => ex.faux && ex.faux[u] && /stalemate/i.test(ex.faux[u].en)), tri(pats));
    T(nom + " : la consigne ne demande pas un mat", !/mate/i.test(ex.consigne.en.replace(/stalemate/gi, "")), ex.consigne.en);
  }
  if (ex.suite) {
    const h = partie(ex); h.makeMove(coup(h, ex.sol[0]));
    let jouable = true;
    /* suiteAussi (Combinaisons, 05/12) : les autres coups acceptes sont des coups du joueur, legaux a leur place. */
    const aussiKo = [];
    for (const k in ex.suiteAussi || {}) if (!(k % 2) || k >= ex.suite.length) aussiKo.push("indice " + k);
    ex.suite.forEach((u, k) => { if (!jouable) return; for (const v of (ex.suiteAussi || {})[k] || []) if (v === u || !coup(h, v)) aussiKo.push(k + ":" + v); const m = coup(h, u); if (!m) { jouable = false; return; } h.makeMove(m); });
    T(nom + " : la suite est jouable", jouable, ex.suite.join(" "));
    if (ex.suiteAussi) T(nom + " : les autres coups acceptes de la suite sont des coups du joueur, legaux", !aussiKo.length, aussiKo.join(" "));
    if (jouable && ex.suiteMat) T(nom + " : la suite finit par un mat", h.isCheckmate());
    if (jouable && ex.suitePat) T(nom + " : la suite finit par un pat", h.isStalemate());
    if (jouable && ex.suiteCalme) T(nom + " : la suite finit par un coup calme (suiteCalme)", !h.history[h.history.length - 1].m.captured);
    else if (jouable && !ex.suiteMat) T(nom + " : la suite finit par une prise", h.history[h.history.length - 1].m.captured > 0);
  }
  for (const c of ex.nonDefendues || []) { const r = reprises(ex, c); T(nom + " : " + c + " n'est pas defendue", r.length > 0 && r.every(x => x.n === 0), JSON.stringify(r)); }
  for (const c of ex.defendues || []) { const r = reprises(ex, c); T(nom + " : " + c + " est defendue", r.length > 0 && r.every(x => x.n > 0), JSON.stringify(r)); }
  if (ex.compte) {
    const att = new Set(g.moves().filter(m => g.uci(m).slice(2, 4) === ex.compte.case).map(m => g.uci(m).slice(0, 2))).size;
    const r = reprises(ex, ex.compte.case), def = r.length ? Math.max(...r.map(x => x.n)) : 0;
    T(nom + " : " + ex.compte.attaquants + " attaquants et " + ex.compte.defenseurs + " defenseurs sur " + ex.compte.case, att === ex.compte.attaquants && def === ex.compte.defenseurs, att + " / " + def);
  }
  /* table (section Finales, 2026-12-02) : le resultat exact de chaque coup, sans
     moteur. Roi et tour contre roi : l'idee est le mat le plus court, et elle
     seule ; aussi : un coup de plus au maximum ; fautes : les coups qui ne
     gagnent plus, tous et eux seuls. Ailleurs : un seul coup garde le resultat. */
  if (ex.table) {
    const L = TABLE.coups(ex.fen), n = u => L.find(x => x.uci === u).n, dit = L.map(x => x.uci + ":" + x.n).join(" ");
    T(nom + " : table, tous les coups legaux y sont", tri(L.map(x => x.uci)) === tri(legaux), dit);
    if (TABLE.genre(ex.fen) === "KRk") {
      const best = Math.min(...L.filter(x => x.n >= 0).map(x => x.n));
      T(nom + " : table, les solutions sont le mat le plus court, et lui seul", tri(L.filter(x => x.n === best).map(x => x.uci)) === tri(ex.sol), dit);
      if (ex.aussi) {
        T(nom + " : table, les autres coups acceptes matent un coup plus tard au plus", ex.aussi.every(u => n(u) >= 0 && n(u) <= best + 2), dit);
        T(nom + " : table, les fautes sont les coups qui ne gagnent plus, et eux seuls", tri(L.filter(x => x.n < 0).map(x => x.uci)) === tri(ex.fautes || []), dit);
        const pire = Math.max(best, ...ex.aussi.map(n));
        T(nom + " : table, tout coup refuse est plus lent", L.every(x => x.n < 0 || ex.sol.includes(x.uci) || ex.aussi.includes(x.uci) || x.n > pire), dit);
      }
      if (ex.suite) {
        const h = partie(ex); h.makeMove(coup(h, ex.sol[0])); let seul = true;
        for (let k = 0; k < ex.suite.length; k++) {
          if (k % 2) { const K = TABLE.coups(h.fen()), m = Math.min(...K.filter(x => x.n >= 0).map(x => x.n)); if (K.filter(x => x.n === m).map(x => x.uci).join() !== ex.suite[k]) seul = false; }
          h.makeMove(coup(h, ex.suite[k]));
        }
        T(nom + " : table, chaque coup de la suite est le seul plus court", seul);
      }
      return;
    }
    const top = Math.max(...L.map(x => x.n));
    T(nom + " : table, un seul coup garde le resultat, c'est la solution", tri(L.filter(x => x.n === top).map(x => x.uci)) === tri(ex.sol) && ex.sol.length === 1, dit);
  }
  if (!ex.controle && !ex.aussi && !Object.keys(ex.faux || {}).some(u => u !== "*")) return;
  if (ex.mat && !ex.controle) return;
  if (ex.sansPat && !ex.controle) return;
  /* Stockfish : chaque coup legal, du meilleur au pire. */
  const L = await sf.coups(Game, ex.fen, PROF, ex.avant ? [ex.avant] : []);
  const cp = u => L.find(x => x.uci === u).cp;
  const sols = ex.sol.map(cp), minSol = Math.min(...sols), maxSol = Math.max(...sols);
  const autres = L.filter(x => !ex.sol.includes(x.uci));
  const resume = L.slice(0, 5).map(x => x.uci + ":" + x.cp).join(" ");
  if (ex.controle === "meilleur") {
    T(nom + " : Stockfish, la solution est le meilleur coup", ex.sol.includes(L[0].uci), resume);
    T(nom + " : Stockfish, les solutions se valent", maxSol - minSol <= 150, sols.join(" "));
    /* Un echec perpetuel peut laisser un faux 0 dans la memoire du moteur a
       faible profondeur (sauver 2.1, 2026-12-03) : tout doute est recherche a
       la profondeur 17 avant de refuser. */
    /* La solution est rejugee a la meme profondeur que le doute (finale de tours 32.1.2,
       2026-12-05 : 0,65 a la profondeur 12, 1,5 a la 20) ; on garde la meilleure des deux mesures. */
    const proches = autres.filter(x => x.cp > minSol - 100), vrais = [];
    const sol17 = proches.length ? Math.max(minSol, -(await sf.evaluer(ex.fen, 17, [...(ex.avant ? [ex.avant] : []), ex.sol[0]])).cp) : minSol;
    for (const x of proches) { const d = -(await sf.evaluer(ex.fen, 17, [...(ex.avant ? [ex.avant] : []), x.uci])).cp; if (d > sol17 - 100) vrais.push(x.uci + ":" + d + " contre " + sol17); }
    T(nom + " : Stockfish, tout autre coup est nettement moins bon", vrais.length === 0, vrais.join(" ") + " | " + resume);
  } else if (ex.controle === "premier") {
    /* Pendule 3.1 (2026-12-05) : la prise en b2 mate en 5, ce que la faible
       profondeur ne voit pas (elle prefere Df6, notee plus haut sans mat) :
       un doute est recherche a la profondeur 18 avant de refuser. */
    let premier = ex.sol.includes(L[0].uci), revu = "";
    if (!premier) {
      const note = async u => -(await sf.evaluer(ex.fen, 18, [...(ex.avant ? [ex.avant] : []), u])).cp, v = {};
      for (const x of L.slice(0, 5).map(x => x.uci).concat(ex.sol)) if (!(x in v)) v[x] = await note(x);
      const s = Math.max(...ex.sol.map(u => v[u])), a = Object.keys(v).filter(u => !ex.sol.includes(u));
      premier = a.every(u => v[u] <= s); revu = " | profondeur 18 : " + Object.keys(v).map(u => u + ":" + v[u]).join(" ");
    }
    T(nom + " : Stockfish, la solution est son premier choix", premier, resume + revu);
  } else if (ex.controle === "bon") {
    T(nom + " : Stockfish, la solution n'est pas une faute", minSol >= L[0].cp - 80, resume);
  }
  /* Section Strategie (2026-12-02) : le releve des coups presque aussi bons
     (aussi, a 0,3 pion du meilleur) et des vraies fautes (fautes, 1,5 pion
     perdu) vient de Stockfish a la profondeur 18 ; ici, profondeur 14, avec
     une marge pour le bruit. Aucune prise acceptee, quatre bons coups au plus. */
  /* Plusieurs solutions dans les chapitres 39 et 41 (2026-12-05), hors strategie :
     tout autre coup se joue, sauf les fautes, qui laissent filer l'avantage
     (releve.js de design/apprendre/nos-chapitres, profondeur 16). */
  if (ex.aussi && !ex.aussi.length && /^(pendule|histoire) /.test(nom)) {
    const F = ex.fautes || [], reste = L.filter(x => !ex.sol.includes(x.uci)), top = Math.min(L[0].cp, 1000);
    T(nom + " : plusieurs solutions, chaque faute laisse filer l'avantage", F.every(u => cp(u) <= Math.max(150, top - 100)), F.map(u => u + ":" + cp(u)).join(" "));
    T(nom + " : plusieurs solutions, aucune faute n'est oubliee", reste.every(x => F.includes(x.uci) || x.cp > Math.min(top - 250, -100)), reste.filter(x => !F.includes(x.uci) && x.cp <= Math.min(top - 250, -100)).map(x => x.uci + ":" + x.cp).join(" "));
  } else if (ex.aussi && (ex.gagneTout || ex.mur)) {
  /* Finales avancees (chapitres 32 a 35, 2026-12-05) : quand presque tout
     gagne (gagneTout, dame contre pion, deux fous), on ne note pas au dixieme
     de pion. Un coup accepte garde le gain, une faute ne gagne plus, tout autre
     coup gagne encore (« il y a mieux »). Un doute a la profondeur 12 est
     rejuge a la 17. Deux fous (mur) : la solution est le mur le plus serre,
     les fautes perdent un fou ou font pat, calcul exact (finales_fous.js). */
    /* Gain : 1,5 pion. Stockfish a faible profondeur sous-estime la dame contre un pion (34.1.3 : 2,9 a la profondeur 12, mat en 30 a la 20). */
    const bons = ex.sol.concat(ex.aussi), F = ex.fautes || [], GAIN = 150;
    const vaut = async x => x.cp >= 50 && x.cp < 700 ? -(await sf.evaluer(ex.fen, 17, [...(ex.avant ? [ex.avant] : []), x.uci])).cp : x.cp;
    const gagnants = [], perdants = [];
    for (const x of L) ((await vaut(x)) >= GAIN ? gagnants : perdants).push(x.uci);
    T(nom + " : finale, les coups acceptes gardent le gain", bons.every(u => gagnants.includes(u)), resume);
    T(nom + " : finale, les fautes sont les coups qui ne gagnent plus, et eux seuls", tri(perdants) === tri(F), tri(perdants) + " | " + tri(F));
    const prises = g.moves().filter(m => bons.includes(g.uci(m)) && m.captured).map(m => g.uci(m));
    T(nom + " : finale, quatre bons coups au plus, aucun n'est une prise", bons.length <= 4 && !prises.length, bons.join(" "));
    const mat = u => (L.find(x => x.uci === u) || {}).mate;
    if (L[0].mate > 0 && bons.every(u => mat(u) > 0)) T(nom + " : finale, les coups acceptes matent au plus trois coups apres le plus court", bons.every(u => mat(u) <= L[0].mate + 3), bons.map(u => u + ":#" + mat(u)).join(" ") + " | " + resume);
    if (ex.mur) {
      const J = FOUS.juge(partie(ex).fen()), sur = J.filter(x => !x.perdu && !x.pat);
      T(nom + " : deux fous, la solution est le mur le plus serre, et lui seul", sur[0].u === ex.sol[0] && (!sur[1] || sur[1].cage > sur[0].cage), sur.slice(0, 3).map(x => x.u + ":" + x.cage).join(" "));
      T(nom + " : deux fous, les fautes perdent un fou ou font pat, toutes", tri(J.filter(x => x.perdu || x.pat).map(x => x.u)) === tri(F), J.filter(x => x.perdu || x.pat).map(x => x.u).join(" "));
    }
  } else if (ex.aussi) {
    const bons = ex.sol.concat(ex.aussi), reste = L.filter(x => !bons.includes(x.uci)), top = L[0].cp;
    const prises = g.moves().filter(m => bons.includes(g.uci(m)) && m.captured).map(m => g.uci(m));
    T(nom + " : strategie, quatre bons coups au plus, aucun n'est une prise", bons.length <= 4 && !prises.length, bons.join(" "));
    T(nom + " : strategie, l'idee de la lecon est le meilleur coup, a 0,3 pion pres", ex.sol.some(u => cp(u) >= top - 30), resume);
    /* Un doute a cette profondeur est rejuge a la 18 ; s'il reste, a la 20, celle
       du releve des chapitres 28 a 31 (2026-12-05) : la position bouge encore
       entre ces profondeurs, le releve a le dernier mot. */
    const juge = async (u, doute) => { let d = -(await sf.evaluer(ex.fen, 17, [u])).cp, h = -(await sf.evaluer(ex.fen, 17, [ex.sol[0]])).cp;
      if (doute(d, h)) { d = -(await sf.evaluer(ex.fen, 19, [u])).cp; h = -(await sf.evaluer(ex.fen, 19, [ex.sol[0]])).cp; } return [d, h]; };
    const loin = [];
    for (const u of bons.filter(u => cp(u) < top - 70)) { const [d, h] = await juge(u, (d, h) => d < h - 70); if (d < h - 70) loin.push(u + ":" + d + " contre " + h); }
    T(nom + " : strategie, les coups acceptes sont tous presque aussi bons", !loin.length, bons.map(u => u + ":" + cp(u)).join(" ") + " | " + loin.join(" "));
    const proches = [];
    for (const x of reste.filter(x => x.cp > top - 25)) { const [d, h] = await juge(x.uci, (d, h) => d > h - 25); if (d > h - 25) proches.push(x.uci + ":" + d + " contre " + h); }
    T(nom + " : strategie, aucun coup refuse n'est aussi bon", !proches.length, resume + " | " + proches.join(" "));
    const F = ex.fautes || [];
    /* Une faute douteuse a la profondeur 14 est rejugee de meme. */
    const douteuses = [];
    for (const u of F.filter(u => cp(u) > top - 110)) { const [d, h] = await juge(u, (d, h) => d > h - 110); if (d > h - 110) douteuses.push(u + ":" + d + " contre " + h); }
    T(nom + " : strategie, les fautes coutent vraiment cher", !douteuses.length, douteuses.join(" "));
    T(nom + " : strategie, aucune faute n'est oubliee", reste.every(x => x.cp > Math.min(top - 220, -170) || F.includes(x.uci)), reste.filter(x => x.cp <= Math.min(top - 220, -170) && !F.includes(x.uci)).map(x => x.uci + ":" + x.cp).join(" "));
  }
  /* controleSuite (section Tactique, 2026-12-01) : chaque coup de la suite
     est l'un des meilleurs, le tien comme la defense de l'ordinateur. Le
     joueur rejoue lui-meme ses coups de la suite : ils doivent etre justes,
     et la defense montree doit etre la plus tenace. */
  if (ex.controleSuite && ex.suite) {
    const joues = (ex.avant ? [ex.avant] : []).concat([ex.sol[0]]);
    for (let k = 0; k < ex.suite.length; k++) {
      const Lk = await sf.coups(Game, ex.fen, PROF, joues), ici = Lk.find(x => x.uci === ex.suite[k]);
      T(nom + " : Stockfish, coup " + (k + 1) + " de la suite (" + ex.suite[k] + ", " + (k % 2 ? "le tien" : "la defense") + ") parmi les meilleurs",
        !!ici && ici.cp >= Lk[0].cp - 60, Lk.slice(0, 4).map(x => x.uci + ":" + x.cp).join(" "));
      /* Strategie : ton coup de la suite est seul aussi bon, le refus des autres est juste. */
      if (ex.aussi && k % 2) T(nom + " : strategie, coup " + (k + 1) + " de la suite, aucun autre n'est aussi bon", Lk[0].uci === ex.suite[k] && (!Lk[1] || Lk[1].cp <= Lk[0].cp - 25), Lk.slice(0, 3).map(x => x.uci + ":" + x.cp).join(" "));
      joues.push(ex.suite[k]);
    }
  }
  for (const u of Object.keys(ex.faux || {})) {
    if (u === "*" || (ex.pat || []).includes(u)) continue;
    T(nom + " : Stockfish, le coup " + u + " est bien moins bon que la solution", cp(u) <= minSol - 150, u + ":" + cp(u) + " contre " + minSol);
  }
}

/* Les boss des sections Tactique et Strategie : pieces noires en moins (lettres triees)
   et niveau de l'ordinateur. */
const BOSS_TACTIQUE = { decouverte: { manque: "b", niveau: 2 }, detourner: { manque: "pp", niveau: 2 }, surcharge: { manque: "", niveau: 2 }, motifs: { manque: "n", niveau: 3 },
  /* Section Strategie (QCM du 02/12). */
  actives: { manque: "pp", niveau: 3 }, echanges: { manque: "p", niveau: 3 }, planifier: { manque: "", niveau: 3 },
  /* Section Ouvertures (QCM du 03/12) : a egalite, depuis l'italienne puis depuis le depart, avec les Noirs. */
  blancs: { manque: "", niveau: 3, coups: 33 }, noirs: { manque: "", niveau: 3 },
  /* Section Defendre et sauver (QCM du 03/12). */
  parer: { manque: "n", niveau: 3 }, intermediaire: { manque: "pp", niveau: 4 },
  /* Section Penser avant de jouer (QCM du 05/12). */
  revue: { manque: "b", niveau: 3 }, calculer: { manque: "n", niveau: 4 }, conclure: { manque: "r", niveau: 3 },
  /* Section Milieu de partie (QCM du 05/12). */
  attaque: { manque: "n", niveau: 4 },
  /* Section Combinaisons (QCM du 05/12). */
  attirer: { manque: "n", niveau: 4 }, tourner: { manque: "b", niveau: 4 }, bout: { manque: "p", niveau: 3 },
  /* Chapitre 39 (QCM du 05/12) : depuis le depart, a la pendule, Blitz 5+3. */
  pendule: { manque: "", niveau: 2 } };
/* Chapitres 29 a 31 (QCM du 05/12) : une partie deja commencee, tiree d'une partie
   de Stockfish, les Blancs un peu mieux ; niveau regle par boss-joues.js. */
const BOSS_MILIEU = { bonnespieces: { niveau: 2 }, faiblesses: { niveau: 3 }, prophylaxie: { niveau: 3 } };
/* Chapitre 41 (QCM du 05/12) : la partie de l'Opera apres 9...b5, a la place de Morphy. */
const BOSS_HISTOIRE = { histoire: { fen: "rn2kb1r/p3qppp/2p2n2/1p2p1B1/2B1P3/1QN5/PPP2PPP/R3K2R w KQkq b6 0 10", niveau: 2 } };
/* Chapitre 23 (QCM du 03/12) : c'est au joueur qu'il manque deux pions, et une nulle bat ce boss. */
const BOSS_SAUVER = { sauver: { manque: "PP", niveau: 2 } };
/* Les boss qui sont des finales (QCM du 02/12 pour 17 a 19) : pieces et niveau. */
const BOSS_FINALE = { finales: { pieces: "KQk" }, mattour: { pieces: "KRkp", niveau: 4 }, roipions: { pieces: "KPPPPkppp", niveau: 4 }, contrepion: { pieces: "KRkpp", niveau: 4 },
  /* Finales avancees (QCM du 05/12 : niveau 3). */
  tours: { pieces: "KPPRkr", niveau: 3 }, pionpasse: { pieces: "KPPPPPkpppp", niveau: 3 }, damepion: { pieces: "KQkp", niveau: 3 }, matsrares: { pieces: "BBKk", niveau: 3 } };
(async () => {
  const D = CHEMIN.charger();
  T("le chemin se charge et passe le controle du moteur de regles", (() => { try { CHEMIN.controler(D); return true; } catch (e) { return e.message; } })() === true);
  /* Les chapitres publies gardent leur place ; les suivants s'ajoutent derriere. */
  T("le chemin commence par Je debute, Toutes les regles, Ne rien donner", D.chapitres.map(c => c.id).slice(0, 3).join() === "debut,regles,securite", D.chapitres.map(c => c.id).join());
  T("le chapitre 1 est celui de l'application (integre)", D.chapitres[0].integre === true && !D.chapitres[0].etapes);

  /* CHEMIN_SEUL=tours,damepion : seulement ces chapitres (pour travailler un chapitre ; la suite les controle tous). */
  const SEUL = (process.env.CHEMIN_SEUL || "").split(",").filter(Boolean);
  const sf = await ouvrir("check-chemin");
  for (const c of D.chapitres) {
    if (c.integre || (SEUL.length && !SEUL.includes(c.id))) continue;
    console.log("\n--- Chapitre " + c.id + " ---");
    T(c.id + " : entre 3 et 6 lecons", c.etapes.length >= 3 && c.etapes.length <= 6, String(c.etapes.length));
    /* Chapitre 40, le makruk (2026-12-05) : Stockfish ne le joue pas ; les
       regles de makruk.js sont passees par CHEMIN.controler (coups legaux,
       mats exacts). Le boss : une partie contre l'ordinateur du makruk, Facile. */
    if (c.makruk) {
      for (let i = 0; i < c.etapes.length; i++) T(c.id + " lecon " + (i + 1) + " : 2 a 4 exercices", c.etapes[i].exos.length >= 2 && c.etapes[i].exos.length <= 4, String(c.etapes[i].exos.length));
      T(c.id + " boss : une partie de makruk au niveau 1 (Facile), sans position", !!c.boss.makruk && c.boss.niveau === 1 && !c.boss.fen && !c.boss.pendule);
      T(c.id + " : le chapitre du makruk est le chapitre makruk", c.id === "makruk");
      continue;
    }
    T(c.id + " : un boss de makruk seulement au chapitre du makruk", !c.boss.makruk);
    T(c.id + " boss : une pendule seulement au chapitre 39, en Blitz 5+3", (c.boss.pendule || "") === (c.id === "pendule" ? "5+3" : ""));
    for (let i = 0; i < c.etapes.length; i++) {
      T(c.id + " lecon " + (i + 1) + " : 2 a 4 exercices", c.etapes[i].exos.length >= 2 && c.etapes[i].exos.length <= 4, String(c.etapes[i].exos.length));
      /* Table de Stockfish videe avant chaque exercice (2026-12-05) : sinon, a
         faible profondeur, le jugement d'un coup depend des exercices d'avant, et
         le verdict change selon les chapitres controles avant lui (reunion des
         sections 25 a 35). Chaque exercice se juge ainsi toujours de la meme facon,
         seul ou dans le controle complet. */
      for (let j = 0; j < c.etapes[i].exos.length; j++) { await sf.neuf(); await controlerExo(sf, c.etapes[i].exos[j], c.id + " " + (i + 1) + "." + (j + 1), c.noir); }
    }
    await sf.neuf();
    /* Le boss : une position de depart ou il manque une piece aux Noirs. */
    const g = new Game(c.boss.fen), depart = new Game();
    /* Boss en finale (chapitre 8, puis 17 a 19) : les pieces dites, l'ordinateur
       a son meilleur niveau, la partie part de zero pour la regle des 50 coups. */
    if (c.boss.finale) {
      const pl = c.boss.fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").split("").sort().join("");
      const F = BOSS_FINALE[c.id];
      T(c.id + " boss : les pieces de la finale, les Blancs commencent", !!F && pl === F.pieces && g.turn === 0, pl);
      if (F && F.niveau) T(c.id + " boss : niveau " + F.niveau, c.boss.niveau === F.niveau);
      /* Pas au chapitre 8 : un calcul de plus y change la memoire du moteur, et le verdict des chapitres suivants. */
      /* Deux fous contre roi seul (chapitre 35) : Stockfish sans table de finales l'estime mal
         (2,5 pions ou 4 selon sa memoire) ; regle exacte : fous de couleurs differentes, aucun en prise, pas de pat. */
      if (pl === "BBKk") {
        const fous = [], rn = [];
        c.boss.fen.split(" ")[0].split("/").forEach((r, y) => { let x = 0; for (const ch of r) { if (/\d/.test(ch)) x += +ch; else { if (ch === "B") fous.push([x, y]); if (ch === "k") rn.push([x, y]); x++; } } });
        const prise = fous.some(([x, y]) => Math.abs(x - rn[0][0]) <= 1 && Math.abs(y - rn[0][1]) <= 1);
        T(c.id + " boss : deux fous de couleurs differentes, aucun en prise, les Blancs gagnent", fous.length === 2 && (fous[0][0] + fous[0][1]) % 2 !== (fous[1][0] + fous[1][1]) % 2 && !prise && g.moves().length > 0, JSON.stringify(fous));
      } else {
        const e = F && F.niveau ? await sf.evaluer(c.boss.fen, 18) : { cp: 999 };
        T(c.id + " boss : Stockfish, les Blancs gagnent", e.cp >= 350, e.cp);
      }
      if (pl === "KRkp") T(c.id + " boss : table, les Blancs gagnent", TABLE.coups(c.boss.fen).some(x => x.n === 1));
      T(c.id + " boss : la partie n'est ni finie ni nulle au depart", g.moves().length > 0 && !g.isDraw() && c.boss.fen.split(" ")[4] === "0");
      T(c.id + " boss : niveau 1 a 4", [1, 2, 3, 4].includes(c.boss.niveau));
      continue;
    }
    if (BOSS_HISTOIRE[c.id]) {
      const H = BOSS_HISTOIRE[c.id];
      T(c.id + " boss : la position de la partie, les Blancs commencent, niveau " + H.niveau, c.boss.fen === H.fen && g.turn === 0 && c.boss.niveau === H.niveau && g.moves().length > 0, c.boss.fen);
      continue;
    }
    const compte = (x, coul) => x.fen().split(" ")[0].replace(/[^a-zA-Z]/g, "").split("").filter(p => (p === p.toUpperCase()) === (coul === "w")).sort().join("");
    T(c.id + " boss : une nulle le bat seulement au chapitre 23", !!c.boss.nulle === !!BOSS_SAUVER[c.id]);
    if (BOSS_SAUVER[c.id]) {
      const V = BOSS_SAUVER[c.id], man = compte(depart, "w").split(""); for (const x of compte(g, "w")) { const k = man.indexOf(x); if (k >= 0) man.splice(k, 1); }
      T(c.id + " boss : il manque au joueur « " + V.manque + " », les Noirs sont au complet, niveau " + V.niveau, g.turn === 0 && man.join("") === V.manque && compte(g, "b") === compte(depart, "b") && c.boss.niveau === V.niveau, man.join(""));
      continue;
    }
    if (BOSS_MILIEU[c.id]) {
      const V = BOSS_MILIEU[c.id], e = await sf.evaluer(c.boss.fen, 16);
      T(c.id + " boss : une partie deja commencee, les Blancs jouent, niveau " + V.niveau, g.turn === 0 && g.moves().length > 0 && !g.isDraw() && !g.inCheck(g.turn) && c.boss.niveau === V.niveau, c.boss.niveau);
      T(c.id + " boss : Stockfish, les Blancs un peu mieux (entre 0,8 et 3 pions)", !e.mate && e.cp >= 80 && e.cp <= 300, e.cp);
      continue;
    }
    T(c.id + " boss : les Blancs ont toutes leurs pieces et commencent", g.turn === 0 && compte(g, "w") === compte(depart, "w"));
    /* Handicap : une piece (chapitres 2 a 5) ou deux pions (chapitre 6). */
    const manque = compte(depart, "b").split(""), reste = compte(g, "b").split("");
    for (const x of reste) { const k = manque.indexOf(x); if (k >= 0) manque.splice(k, 1); }
    const E = BOSS_TACTIQUE[c.id];
    if (E) {
      /* Section Tactique (decision d'Alexandre du 01/12) : une echelle fixe. */
      T(c.id + " boss : il manque aux Noirs « " + E.manque + " », niveau " + E.niveau, manque.join("") === E.manque && c.boss.niveau === E.niveau, manque.join("") + " niveau " + c.boss.niveau);
    } else {
      const n = manque.length, pions = manque.filter(x => x === "p").length;
      T(c.id + " boss : il manque aux Noirs une piece ou deux pions, ou rien (chapitre 7, a egalite)", n === 1 || (n === 2 && pions === 2) || (n === 0 && c.id === "ouverture"), compte(g, "b"));
      /* Le dernier boss des bases (chapitre 9) joue un cran plus fort. */
      T(c.id + " boss : niveau le plus facile (niveau 2 pour le chapitre 9)", c.boss.niveau === 1 || (c.boss.niveau === 2 && c.id === "mat2"));
    }
    T(c.id + " boss : la partie est jouable (" + ((E && E.coups) || 20) + " coups au depart)", g.moves().length === ((E && E.coups) || 20), g.moves().length);
    if (c.noir) T(c.id + " boss : la position de depart, le joueur a les Noirs", c.boss.fen === depart.fen());
  }

  console.log("\n--- Test de placement ---");
  const P = D.placement.positions;
  T("au moins dix positions", P.length >= 10, String(P.length));
  const rang = p => p.chapitre ? D.chapitres.findIndex(c => c.id === p.chapitre) : D.chapitres.length;
  T("les positions suivent l'ordre des chapitres", P.every((p, i) => i === 0 || rang(p) >= rang(P[i - 1])), P.map(rang).join(""));
  /* Le test couvre les bases (decision d'Alexandre du 01/12 : test inchange
     quand sort la section Tactique) ; les chapitres d'apres n'ont pas de
     position, et qui trouve tout entre au premier d'entre eux. */
  const finBases = D.plan.sections.length > 1 ? D.chapitres.findIndex(c => c.id === D.plan.sections[1].de) : D.chapitres.length;
  T("chaque chapitre des bases a au moins deux positions", D.chapitres.slice(0, finBases).every(c => P.filter(p => p.chapitre === c.id).length >= 2));
  T("aucune position pour les chapitres apres les bases", P.every(p => !p.chapitre || D.chapitres.findIndex(c => c.id === p.chapitre) < finBases));
  T("chaque position est controlee par Stockfish ou par un mat", P.every(p => p.mat || p.controle === "meilleur"));
  for (let i = 0; i < P.length; i++) await controlerExo(sf, P[i], "placement " + (i + 1));
  sf.fermer();

  console.log("\n--- Textes ---");
  const textes = [];
  const voir = (o, ou) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) { o.forEach((x, i) => voir(x, ou + "[" + i + "]")); return; }
    if (typeof o.en === "string") { textes.push([ou, o]); return; }
    for (const k in o) voir(o[k], ou + "." + k);
  };
  voir(D.plan, "plan"); D.chapitres.forEach(c => voir(c, c.id)); voir(D.placement, "placement");
  T("chaque position du test a son explication", D.placement.positions.every(p => p.explication && typeof p.explication.en === "string"));
  T("des textes a controler", textes.length > 100, String(textes.length));
  const incomplets = textes.filter(([, o]) => CODES.some(c => typeof o[c] !== "string" || !o[c].trim()));
  T("chaque texte existe dans les 10 langues", incomplets.length === 0, incomplets.slice(0, 3).map(x => x[0]).join(" ; "));
  const copies = textes.filter(([, o]) => o.en.length > 25 && CODES.some(c => c !== "en" && o[c] === o.en));
  T("aucune langue n'a garde la phrase anglaise", copies.length === 0, copies.slice(0, 3).map(x => x[0]).join(" ; "));
  const tics = textes.filter(([, o]) => CODES.some(c => /[·•●○]|\p{Extended_Pictographic}/u.test(o[c]) || (c !== "ru" && /—/.test(o[c]))));
  T("ni point median, ni emoji, ni tiret cadratin", tics.length === 0, tics.slice(0, 3).map(x => x[0]).join(" ; "));
  const vous = textes.filter(([, o]) => /\b(vous|votre|vos)\b/i.test(o.fr));
  T("le francais tutoie", vous.length === 0, vous.slice(0, 3).map(x => x[0]).join(" ; "));
  const longs = [];
  D.chapitres.forEach(c => (c.etapes || []).forEach((et, i) => { for (const l of CODES) { if ((et.intro[l] || "").length > 420) longs.push(c.id + " " + (i + 1) + " " + l + " intro"); et.exos.forEach((ex, j) => { if ((ex.consigne[l] || "").length > 190) longs.push(c.id + " " + (i + 1) + "." + (j + 1) + " " + l); }); } }));
  T("textes courts : une lecon tient sur un ecran de telephone", longs.length === 0, longs.slice(0, 5).join(" ; "));

  /* Le fichier construit : ponctuation francaise, et rien d'anglais ailleurs. */
  const site = path.join(SRC, "site", "data");
  if (fs.existsSync(path.join(site, "chemin-fr.json"))) {
    const brut = fs.readFileSync(path.join(site, "chemin-fr.json"), "utf8");
    T("site : pas de « : ; ! ? » precede d'une espace ordinaire en francais", !/[a-zà-ÿ0-9)] [:;!?]/i.test(brut), (brut.match(/.{12}[a-zà-ÿ0-9)] [:;!?].{6}/i) || [""])[0]);
    for (const l of CODES) {
      const j = JSON.parse(fs.readFileSync(path.join(site, "chemin-" + l + ".json"), "utf8"));
      T("site " + l + " : chaque position du test porte son explication", j.placement.every(p => typeof p.ex === "string" && p.ex.length > 20 && p.ex.length < 200));
      T("site " + l + " : tous les chapitres et toutes les positions, boss en derniere etape", j.chapitres.length === D.chapitres.length && j.placement.length === P.length &&
        j.chapitres.slice(1).every(c => c.etapes[c.etapes.length - 1].boss && c.etapes[c.etapes.length - 1].exos.length === 0));
    }
    const plan = /const CHEMIN_PLAN=(\[[^\]]*\])/.exec(require("./outils/page_langue.js").lire(path.join(SRC, "site", "index.html")));
    /* Le motif propose apres le boss doit exister dans Resoudre. */
    const motifs = JSON.parse(fs.readFileSync(path.join(site, "theme-levels.json"), "utf8"));
    for (const c of D.chapitres) if (c.theme) T("site : le motif du chapitre " + c.id + " existe dans Resoudre (" + c.theme + ")", Object.prototype.hasOwnProperty.call(motifs, c.theme));
    /* Le script est compacte : les cles n'y ont plus de guillemets. */
    let pose = null;
    try { pose = plan ? JSON.stringify(new Function("return " + plan[1])()) : null; } catch (e) {}
    T("site : le plan pose dans le script est celui des fichiers", pose === CHEMIN.plan(), plan ? plan[1] : "absent");
  } else T("site construit (node build_site.js)", false);

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
