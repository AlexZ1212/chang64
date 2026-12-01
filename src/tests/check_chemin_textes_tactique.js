/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_textes_tactique.js
   (aucun site a construire : le test lit chemin/*.json)

   Concordance des textes et des positions, section Tactique (chapitres 10 a
   13, 2026-12-01, demande d'Alexandre : « si les explications correspondent
   aux exercices, ca me semble bon » ; il faut le prouver) :
   1. chaque piece nommee avec sa case dans le francais (consigne, mauvais
      coup, apres) existe, de la bonne couleur, dans la position ou apres un
      coup de la ligne : « ton pion e5 » est blanc, « le cavalier f6 » ou « la
      tour noire f7 » est noir ;
   2. chaque affirmation verifiable est vraie, par un releve fait a la main
      phrase par phrase (AFFIRME, plus bas) : une piece defend ou garde une
      case, seule une piece peut parer un echec, un echec est double ou a la
      decouverte, il y a exactement deux mats, une ligne hypothetique finit
      par un mat, une piece se ferait clouer ;
   3. le texte de chaque boss dit son niveau et la piece en moins ;
   4. chaque affirmation relevee est accrochee a la phrase qu'elle verifie :
      si la phrase change, le test le voit.
   Les cases nommees seules (« la case g7 ») sont couvertes par le releve. */
const path = require("path");
const { Game } = require("../engine.js");
const CH = ["decouverte", "detourner", "surcharge", "motifs"].map(id => require("../chemin/" + id + ".json"));
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };

/* ---------- L'echiquier lu dans la FEN ---------- */
const NOM = { p: "pion", n: "cavalier", b: "fou", r: "tour", q: "dame", k: "roi" };
const TYPE = Object.fromEntries(Object.entries(NOM).map(([k, v]) => [v, k]));
const xy = s => [s.charCodeAt(0) - 97, +s[1] - 1];
const nomCase = (x, y) => "abcdefgh"[x] + (y + 1);
function plateau(fen) {
  const b = {}, r = fen.split(" ")[0].split("/");
  r.forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b[nomCase(x, 7 - i)] = c; x++; } } });
  return b;
}
const couleur = p => (p === p.toUpperCase() ? "w" : "b");
/* La piece de « de » attaque-t-elle « vers » ? (les pieces entre les deux bloquent) */
function attaque(b, de, vers) {
  const p = b[de]; if (!p || de === vers) return false;
  const t = p.toLowerCase(), [x0, y0] = xy(de), [x1, y1] = xy(vers), dx = x1 - x0, dy = y1 - y0;
  if (t === "p") return Math.abs(dx) === 1 && dy === (couleur(p) === "w" ? 1 : -1);
  if (t === "n") return (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
  if (t === "k") return Math.max(Math.abs(dx), Math.abs(dy)) === 1;
  const droit = dx === 0 || dy === 0, diag = Math.abs(dx) === Math.abs(dy);
  if (!((t === "r" && droit) || (t === "b" && diag) || (t === "q" && (droit || diag)))) return false;
  return entre(de, vers).every(s => !b[s]);
}
/* Les cases strictement entre deux cases alignees. */
function entre(a, c) {
  const [x0, y0] = xy(a), [x1, y1] = xy(c), sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0), out = [];
  for (let x = x0 + sx, y = y0 + sy; x !== x1 || y !== y1; x += sx, y += sy) out.push(nomCase(x, y));
  return out;
}
const attaquants = (b, vers, coul) => Object.keys(b).filter(s => couleur(b[s]) === coul && attaque(b, s, vers));
const roi = (b, coul) => Object.keys(b).find(s => b[s] === (coul === "w" ? "K" : "k"));
const trait = fen => fen.split(" ")[1];

/* ---------- La ligne d'un exercice : positions apres 0, 1, 2... coups ---------- */
function ligne(fen, coups) {
  const g = new Game(fen), fens = [g.fen()];
  for (const u of coups) { const m = g.moves().find(x => g.uci(x) === u); if (!m) return null; g.makeMove(m); fens.push(g.fen()); }
  return { fens, g };
}
const apres = (ex, coups) => { const l = ligne(ex.fen, coups); return l && l.fens[l.fens.length - 1]; };
const legaux = fen => { const g = new Game(fen); return g.moves().map(m => g.uci(m)); };
const mats = fen => { const g = new Game(fen); return g.moves().filter(m => { g.makeMove(m); const k = g.isCheckmate(); g.undoMove(); return k; }).map(m => g.uci(m)); };
const pieceSurCase = (fen, s, t, coul) => { const p = plateau(fen)[s]; return !!p && p.toLowerCase() === t && couleur(p) === coul; };

/* ---------- 1. Les pieces nommees avec leur case ---------- */
const RE_PIECE = /(?:\b(ton|ta|tes|tien|tienne)\s+|\b(?:le|la|les|du|au|un|une|ce|cette|son|sa)\s+)?\b(roi|dame|tour|fou|cavalier|pion)\s+(noire?\s+)?(?:en\s+)?([a-h][1-8])\b/gi;
function piecesNommees(texte) {
  const out = []; let m;
  RE_PIECE.lastIndex = 0;
  while ((m = RE_PIECE.exec(texte))) out.push({ coul: m[1] ? "w" : "b", type: TYPE[m[2].toLowerCase()], case: m[4], brut: m[0] });
  return out;
}

/* ---------- 2. Les affirmations, relevees phrase par phrase ----------
   Cle : chapitre.lecon.exercice. Chaque affirmation commence par le morceau
   de phrase qu'elle verifie, tel qu'il est ecrit (le test exige qu'il soit
   dans les textes de l'exercice : changer la phrase casse le test). Elle porte sur la position apres
   « ply » coups de la ligne (0 = la position de depart, 1 = apres ta solution,
   2 = apres la reponse noire...), ou sur un coup nomme. Types :
   att [de, vers, ply]        la piece de « de » attaque « vers » (defend, garde, protege, vise) ;
   natt [de, vers, ply]       elle ne l'attaque pas ;
   vise [de, vers, ecran]     elle vise « vers » et seule la piece « ecran » est entre les deux ;
   echecs [coup, n]           apres ce coup, n pieces donnent echec ;
   decouv [coup]              ce coup donne echec, et pas par la piece jouee ;
   seule [ply, de]            l'adversaire est en echec, et tous ses coups legaux sont joues par « de » ;
   legaux [ply, [coups]]      ses coups legaux sont exactement ceux-la ;
   bloque [coup, reponse]     apres ce coup (echec), la reponse est legale et pare ;
   nmats [n]                  exactement n coups font mat ;
   ligneMat [coups]           cette ligne est legale et finit par un mat ;
   seuls [vers, [de], ply]    les pieces noires qui attaquent « vers » sont exactement celles-la ;
   echecApres [ply]           apres « ply » coups, le camp au trait est en echec ;
   abri [coups, ecran]        apres chacun de ces coups, si la piece « ecran » disparait, ton roi n'est plus attaque ;
   pasAbri [ecran]            apres tout autre coup que la solution et les mauvais coups nommes, il le serait encore ;
   cloue [coups, ecran]       apres chacun de ces coups, si « ecran » disparait, la piece arrivee est attaquee et ton roi est derriere. */
const AFFIRME = {
  "10.1.1": [["Ta tour vise le roi noir, mais ton cavalier est devant", "vise", "e1", "e8", "e4"], ["Écarte-le avec échec", "decouv", "e4c5"], ["et attaque la dame en même temps", "att", "c5", "a4", 1]],
  "10.1.2": [["ton fou qui bouche la colonne de ta tour", "vise", "e1", "e8", "e4"], ["Déplace-le avec échec", "decouv", "e4f3"], ["il attaque la dame noire", "att", "f3", "h5", 1]],
  "10.1.3": [["Ton fou vise le roi noir, mais ta tour est devant", "vise", "b5", "e8", "d7"], ["Déplace ta tour avec échec", "decouv", "d7d4"], ["elle attaque la dame", "att", "d4", "h4", 1]],
  "10.2.1": [["Ton fou vise le roi noir, mais ton pion e5 est devant", "vise", "b2", "h8", "e5"], ["échec à la découverte", "decouv", "e5e6"],
    ["le pion attaque deux pièces", "att", "e6", "d7", 1], ["le pion attaque deux pièces", "att", "e6", "f7", 1]],
  "10.2.2": [["Ta tour vise le roi noir sur la cinquième rangée, mais ton pion d5 est devant", "vise", "a5", "h5", "d5"], ["Avance-le avec échec", "decouv", "d5d6"],
    ["il attaque aussi la dame", "att", "d6", "e7", 1], ["La dame noire s'est mise devant ta tour pour parer l'échec", "bloque", "d5d6", "e7g5"]],
  "10.3.1": [["il donne échec double", "echecs", "e4d6", 2], ["et attaque aussi la dame", "att", "d6", "c8", 1], ["C'est bien un échec double", "echecs", "e4f6", 2],
    ["de f6 ton cavalier n'attaque pas la dame", "natt", "f6", "c8", "e4f6"], ["Le pion c7 aurait pu prendre ton cavalier", "att", "c7", "d6", 1]],
  "10.3.2": [["Ton fou vise le roi noir à travers ton cavalier", "vise", "b3", "g8", "d5"], ["pour donner un échec double", "echecs", "d5f6", 2], ["et attaque la dame en même temps", "att", "f6", "h5", 1],
    ["C'est un échec simple", "echecs", "d5f4", 1], ["la dame noire peut se mettre devant, en f7", "bloque", "d5f4", "h5f7"], ["Le pion g7 attaquait f6", "att", "g7", "f6", 1]],
  "10.4.1": [["Ton fou est caché derrière ta tour", "vise", "b2", "h8", "e5"], ["Échec de la tour et du fou en même temps", "echecs", "e5e8", 2], ["Fais échec et mat en un coup", "nmats", 1],
    ["La tour noire pouvait prendre en e8", "att", "c8", "e8", 0]],
  "10.4.2": [["Ta tour vise le roi noir derrière ton cavalier", "vise", "e1", "e8", "e4"], ["il y a deux bonnes cases", "nmats", 2], ["l'échec double interdit", "echecs", "e4d6", 2], ["l'échec double interdit", "echecs", "e4f6", 2]],
  "10.5.1": [["Le fou noir vise ton roi à travers le cavalier d4", "vise", "a7", "g1", "d4"], ["Mets ton roi à l'abri avant", "abri", ["g1h1", "g1f1"], "d4"],
    ["Ton roi reste sur la diagonale du fou noir", "pasAbri", "d4"], ["elle est clouée par le fou noir", "cloue", ["d2e3", "d2f2", "e1e3"], "d4"]],
  "10.5.2": [["le fou noir vise ton roi à travers le cavalier e4", "vise", "h7", "b1", "e4"], ["Mets ton roi à l'abri avant", "abri", ["b1a1", "b1c1"], "e4"],
    ["Ton roi reste sur la diagonale du fou noir", "pasAbri", "e4"], ["elle est clouée par le fou noir", "cloue", ["e2d3", "e2c2", "d1d3"], "e4"]],
  "11.1.1": [["La tour noire f7 protège g7", "att", "f7", "g7", 0], ["que seule la tour f7 peut parer", "seule", 1, "f7"]],
  "11.1.2": [["la tour c7 protège b7", "att", "c7", "b7", 0], ["que seule la tour c7 peut parer", "seule", 1, "c7"]],
  "11.2.1": [["Le cavalier f6 défend h7", "att", "f6", "h7", 0], ["il devra la prendre", "seule", 1, "f6"]],
  "11.2.2": [["le cavalier c6 défend a7", "att", "c6", "a7", 0], ["il devra la prendre", "seule", 1, "c6"]],
  "11.3.1": [["La dame noire garde g7", "att", "a7", "g7", 0], ["Donne un échec que seule elle peut parer", "seule", 1, "a7"], ["protégée par ton cavalier", "att", "f5", "g7", 0]],
  "11.3.2": [["la dame noire garde b7", "att", "h7", "b7", 0], ["que seule la dame noire peut parer", "seule", 1, "h7"], ["protégée par ton cavalier", "att", "c5", "b7", 0]],
  "11.4.1": [["que seul le pion h7 peut prendre", "seule", 1, "h7"]],
  "11.4.2": [["que seul le pion a7 peut prendre", "seule", 1, "a7"]],
  "11.5.1": [["Ta dame est attaquée", "att", "d8", "d7", 0], ["ton pion e6 peut attaquer les deux tours noires", "att", "e7", "d8", 1], ["ton pion e6 peut attaquer les deux tours noires", "att", "e7", "f8", 1],
    ["Si la tour d8 avait pris ta dame, ce pion faisait dame et mat", "ligneMat", ["e6e7", "d8d7", "e7f8q"]]],
  "11.5.2": [["que seule la tour b8 peut parer", "seule", 1, "b8"]],
  "12.1.1": [["Le fou e7 défend le cavalier c5", "att", "e7", "c5", 0], ["il garde aussi d8 et f8", "att", "e7", "d8", 0], ["il garde aussi d8 et f8", "att", "e7", "f8", 0],
    ["ta tour fait échec en d8, et c'est mat au coup suivant", "ligneMat", ["a3c5", "e7c5", "d1d8", "c5f8", "d8f8"]]],
  "12.1.2": [["Le fou f7 défend le cavalier d5", "att", "f7", "d5", 0], ["il garde aussi e8 et g8", "att", "f7", "e8", 0], ["il garde aussi e8 et g8", "att", "f7", "g8", 0],
    ["que seul le fou f7 peut parer", "seule", 1, "f7"], ["fait mat en g8, protégée par ta tour", "att", "c8", "g8", 3]],
  "12.2.1": [["La tour b7 défend le fou b8 et la case g7", "att", "b7", "b8", 0], ["La tour b7 défend le fou b8 et la case g7", "att", "b7", "g7", 0], ["La tour a dû reprendre en b8", "seule", 1, "b7"]],
  "12.2.2": [["la tour g7 défend le fou g8 et la case b7", "att", "g7", "g8", 0], ["la tour g7 défend le fou g8 et la case b7", "att", "g7", "b7", 0], ["La tour a dû reprendre en g8", "seule", 1, "g7"]],
  "12.3.1": [["La dame noire défend la tour b8 et la case g7", "att", "a7", "b8", 0], ["La dame noire défend la tour b8 et la case g7", "att", "a7", "g7", 0],
    ["La dame a dû reprendre en b8", "seule", 1, "a7"], ["protégée par ton cavalier", "att", "f5", "g7", 0]],
  "12.3.2": [["la dame noire défend la tour g8 et la case b7", "att", "h7", "g8", 0], ["la dame noire défend la tour g8 et la case b7", "att", "h7", "b7", 0],
    ["La dame a dû reprendre en g8", "seule", 1, "h7"], ["protégée par ton cavalier", "att", "c5", "b7", 0]],
  "12.4.1": [["Le roi noir est seul à défendre le fou e6 et le cavalier g6", "seuls", "e6", ["f7"], 0], ["Le roi noir est seul à défendre le fou e6 et le cavalier g6", "seuls", "g6", ["f7"], 0],
    ["Prends le fou avec échec", "echecs", "c4e6", 1], ["ne défendait plus le cavalier", "natt", "e6", "g6", 2], ["ta tour l'a pris, avec échec", "echecApres", 3]],
  "12.4.2": [["le roi noir est seul à défendre le fou d6 et le cavalier b6", "seuls", "d6", ["c7"], 0], ["le roi noir est seul à défendre le fou d6 et le cavalier b6", "seuls", "b6", ["c7"], 0],
    ["Prends le fou avec échec", "echecs", "f4d6", 1], ["ne défendait plus le cavalier", "natt", "d6", "b6", 2], ["ta tour l'a pris, avec échec", "echecApres", 3]],
  "12.5.1": [["Le cavalier f6 est seul à défendre la tour d5", "seuls", "d5", ["f6"], 0], ["et le roi le protège", "att", "g7", "f6", 0],
    ["Ton fou a pris le cavalier avec échec", "echecs", "g5f6", 1], ["la tour d5 n'était plus défendue", "seuls", "d5", [], 2]],
  "12.5.2": [["est seul à défendre la tour e5", "seuls", "e5", ["c6"], 0], ["protégé par le roi", "att", "b7", "c6", 0],
    ["Ton fou a pris le cavalier avec échec", "echecs", "b5c6", 1], ["la tour e5 n'était plus défendue", "seuls", "e5", [], 2]],
  "13.1.1": [["Fais mat en un coup avec ta tour", "nmats", 1], ["protégée par ton cavalier", "att", "f6", "h7", 0], ["le cavalier la protège et garde g8", "att", "f6", "g8", 0]],
  "13.1.2": [["avec un échec de cavalier", "echecs", "e4f6", 1], ["Le cavalier a chassé le roi en h8", "legaux", 1, ["g8h8"]], ["et garde g8", "att", "f6", "g8", 2]],
  "13.2.1": [["Fais mat avec ta tour", "nmats", 1], ["Ton cavalier garde g8 et g6", "att", "e7", "g8", 0], ["Ton cavalier garde g8 et g6", "att", "e7", "g6", 0]],
  "13.2.2": [["Donne d'abord un échec de cavalier qui enferme le roi noir", "echecs", "d5e7", 1], ["Ton cavalier en e7 garde g8 et g6", "att", "e7", "g8", 2], ["Ton cavalier en e7 garde g8 et g6", "att", "e7", "g6", 2]],
  "13.3.1": [["Fais mat avec ton autre fou", "nmats", 1], ["Ton fou f4 garde b8 et c7", "att", "f4", "b8", 0], ["Ton fou f4 garde b8 et c7", "att", "f4", "c7", 0], ["Ton fou a6 fait échec par b7", "echecs", "e2a6", 1]],
  "13.3.2": [["Offre ta dame avec échec au pion b7", "echecs", "f3c6", 1], ["il devra la prendre", "legaux", 1, ["b7c6"]]],
  "13.4.1": [["Fais mat avec ta dame", "nmats", 1], ["garde d7, e7 et f7", "att", "e6", "d7", 1], ["garde d7, e7 et f7", "att", "e6", "e7", 1], ["garde d7, e7 et f7", "att", "e6", "f7", 1]],
  "13.4.2": [["trouve le mat", "nmats", 1], ["Ta dame garde c7, d7 et e7", "att", "d6", "c7", 1], ["Ta dame garde c7, d7 et e7", "att", "d6", "d7", 1], ["Ta dame garde c7, d7 et e7", "att", "d6", "e7", 1]],
  "13.5.1": [["Fais mat avec ton fou", "nmats", 1], ["la tour garde g8 et g7", "att", "g1", "g8", 0], ["la tour garde g8 et g7", "att", "g1", "g7", 0]],
  "13.5.2": [["La tour a poussé le roi dans le coin", "legaux", 1, ["g8h8"]], ["amène ton fou sur la grande diagonale", "echecApres", 3], ["le pion f6 n'a fait que retarder le mat", "legaux", 3, ["f7f6"]]]
};

function verifier(cle, ex, a) {
  const L = ligne(ex.fen, [ex.sol[0]].concat(ex.suite || [])), F = L ? L.fens : [ex.fen];
  const pos = p => (typeof p === "number" ? F[p] : apres(ex, [p]));
  const [, t, x, y, z] = a, nom = cle + " : « " + a[0] + " » " + JSON.stringify(a.slice(1));
  if (t === "att") return T(nom + " (attaque)", !!pos(z) && attaque(plateau(pos(z)), x, y));
  if (t === "natt") return T(nom + " (n'attaque pas)", !!pos(z) && !attaque(plateau(pos(z)), x, y));
  if (t === "vise") {
    const b = plateau(ex.fen), sans = Object.assign({}, b); delete sans[z];
    return T(nom + " (vise a travers une seule piece)", entre(x, y).filter(s => b[s]).join() === z && attaque(sans, x, y));
  }
  if (t === "echecs") { const f = apres(ex, [x]); const b = f && plateau(f); return T(nom + " (pieces qui donnent echec)", !!b && attaquants(b, roi(b, trait(f)), trait(f) === "w" ? "b" : "w").length === y, b && attaquants(b, roi(b, trait(f)), trait(f) === "w" ? "b" : "w").join()); }
  if (t === "decouv") { const f = apres(ex, [x]); const b = f && plateau(f), ch = b ? attaquants(b, roi(b, trait(f)), trait(f) === "w" ? "b" : "w") : []; return T(nom + " (echec a la decouverte)", ch.length > 0 && ch.some(s => s !== x.slice(2, 4)), ch.join()); }
  if (t === "seule") { const f = F[x], g = new Game(f), l = g.moves().map(m => g.uci(m)); return T(nom + " (seule cette piece peut parer)", g.inCheck() && l.length > 0 && l.every(u => u.slice(0, 2) === y), l.join(" ")); }
  if (t === "legaux") { const l = legaux(F[x]).sort().join(); return T(nom + " (coups legaux)", l === y.slice().sort().join(), l); }
  if (t === "bloque") {
    const g = ligne(ex.fen, [x, y]), b = g && plateau(g.fens[2]);
    return T(nom + " (la parade existe)", !!g && new Game(g.fens[1]).inCheck() && attaquants(b, roi(b, "b"), "w").length === 0);
  }
  if (t === "nmats") { const m = mats(ex.fen); return T(nom + " (nombre de mats)", m.length === x && m.slice().sort().join() === ex.sol.slice().sort().join(), m.join()); }
  if (t === "ligneMat") { const l = ligne(ex.fen, x); return T(nom + " (la ligne finit par un mat)", !!l && l.g.isCheckmate()); }
  if (t === "seuls") { const b = plateau(F[z]); return T(nom + " (defenseurs noirs)", attaquants(b, x, "b").sort().join() === y.slice().sort().join(), attaquants(b, x, "b").join()); }
  if (t === "echecApres") return T(nom + " (echec)", new Game(F[x]).inCheck());
  if (t === "abri" || t === "cloue" || t === "pasAbri") {
    const coups = t === "pasAbri" ? legaux(ex.fen).filter(u => !ex.sol.includes(u) && !(ex.faux || {})[u]) : x, ecran = t === "pasAbri" ? x : y;
    const rate = coups.filter(u => {
      const f = apres(ex, [u]), b = plateau(f); delete b[ecran];
      const k = roi(b, "w"), menace = attaquants(b, k, "b").length > 0;
      if (t === "abri") return menace;
      if (t === "pasAbri") return !menace;
      const arrivee = u.slice(2, 4), attaquee = attaquants(b, arrivee, "b").length > 0;
      const derriere = attaquants(b, arrivee, "b").some(s => { const sans = Object.assign({}, b); delete sans[arrivee]; return attaque(sans, s, k); });
      return !(attaquee && derriere);
    });
    return T(nom + " (" + t + ")", coups.length > 0 && rate.length === 0, rate.join(" "));
  }
  T(nom + " : type inconnu", false);
}

/* ---------- Les textes d'un exercice, en francais ---------- */
function textes(ex) {
  const out = [["consigne", ex.consigne.fr, null], ["apres", ex.apres.fr, null]];
  for (const k in ex.faux || {}) out.push(["mauvais coup " + k, ex.faux[k].fr, k === "*" ? null : k]);
  return out;
}

CH.forEach((c, ci) => {
  const num = 10 + ci;
  console.log("\n--- Chapitre " + num + " : " + c.titre.fr + " ---");
  c.etapes.forEach((et, li) => et.exos.forEach((ex, xi) => {
    const cle = num + "." + (li + 1) + "." + (xi + 1);
    const L = ligne(ex.fen, [ex.sol[0]].concat(ex.suite || []));
    T(cle + " : la ligne de l'exercice est jouable", !!L);
    const F = L ? L.fens : [ex.fen];
    /* 1. Les pieces nommees. */
    for (const [ou, txt, coup] of textes(ex)) {
      const positions = coup ? [ex.fen, apres(ex, [coup])] : F;
      for (const p of piecesNommees(txt)) {
        T(cle + " " + ou + " : « " + p.brut.trim() + " » est bien " + (p.coul === "w" ? "a toi" : "noir") + " en " + p.case,
          positions.some(f => f && pieceSurCase(f, p.case, p.type, p.coul)));
      }
    }
    /* 2. Les affirmations. */
    const A = AFFIRME[cle] || [];
    T(cle + " : des affirmations relevees", A.length > 0);
    /* 4. Chaque affirmation est accrochee a une phrase ecrite dans l'exercice. */
    const ecrit = textes(ex).map(x => x[1]).join(" ");
    for (const a of A) { T(cle + " : la phrase « " + a[0] + " » est bien dans l'exercice", ecrit.includes(a[0])); verifier(cle, ex, a); }
  }));
  /* 3. Le boss : niveau et piece en moins. */
  const b = c.boss, depart = plateau("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"), ici = plateau(b.fen);
  const manque = Object.keys(depart).filter(s => !ici[s]).map(s => depart[s]).sort().join("");
  const dit = (b.titre.fr + " " + b.intro.fr).toLowerCase();
  const attendu = manque === "b" ? /fou de moins|sans un fou/ : manque === "pp" ? /deux pions de moins/ : manque === "n" ? /cavalier de moins|sans un cavalier/ : manque === "" ? /égalité/ : /jamais/;
  T(num + " boss : le texte dit le niveau " + b.niveau, new RegExp("niveau " + b.niveau + "\\b").test(dit), dit.slice(0, 120));
  T(num + " boss : le texte dit ce qui manque aux Noirs (« " + (manque || "rien") + " »)", attendu.test(dit), dit.slice(0, 160));
});

console.log("\n" + ok + " OK, " + ko + " FAIL");
process.exit(ko ? 1 : 0);
