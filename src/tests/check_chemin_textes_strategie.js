/* Verification automatique de chang64.
   Lancement : node tests/check_chemin_textes_strategie.js
   (aucun site a construire : le test lit chemin/*.json)

   Concordance des textes et des positions, section Strategie (chapitres 14 a
   16, 2026-12-02), sur le modele de check_chemin_textes_tactique.js :
   1. chaque piece nommee avec sa case dans le francais existe, de la bonne
      couleur, dans la position ou apres un coup de la ligne ;
   2. chaque affirmation verifiable est vraie (AFFIRME, relevee phrase par
      phrase), y compris la phrase « idee », affichee apres CHAQUE « Bon coup
      aussi », et la phrase « mieux », affichee apres CHAQUE coup refuse ;
   3. le texte de chaque boss dit son niveau et ce qui manque aux Noirs ;
   4. chaque affirmation est accrochee a la phrase qu'elle verifie. */
const { Game } = require("../engine.js");
const PLAN = require("../chemin/plan.json").chapitres;
const CH = ["actives", "echanges", "planifier"].filter(id => PLAN.includes(id)).map(id => require("../chemin/" + id + ".json"));
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };

/* ---------- L'echiquier lu dans la FEN ---------- */
const TYPE = { pion: "p", cavalier: "n", fou: "b", tour: "r", dame: "q", roi: "k" };
const xy = s => [s.charCodeAt(0) - 97, +s[1] - 1];
const nomCase = (x, y) => "abcdefgh"[x] + (y + 1);
function plateau(fen) {
  const b = {};
  fen.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b[nomCase(x, 7 - i)] = c; x++; } } });
  return b;
}
const couleur = p => (p === p.toUpperCase() ? "w" : "b");
function entre(a, c) {
  const [x0, y0] = xy(a), [x1, y1] = xy(c), sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0), out = [];
  for (let x = x0 + sx, y = y0 + sy; x !== x1 || y !== y1; x += sx, y += sy) out.push(nomCase(x, y));
  return out;
}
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
const attaquants = (b, vers, coul) => Object.keys(b).filter(s => couleur(b[s]) === coul && attaque(b, s, vers));
const roi = (b, coul) => Object.keys(b).find(s => b[s] === (coul === "w" ? "K" : "k"));
function ligne(fen, coups) {
  const g = new Game(fen), fens = [g.fen()];
  for (const u of coups) { const m = g.moves().find(x => g.uci(x) === u); if (!m) return null; g.makeMove(m); fens.push(g.fen()); }
  return { fens, g };
}
const apres = (fen, coups) => { const l = ligne(fen, coups); return l && l.fens[l.fens.length - 1]; };
const legaux = fen => { const g = new Game(fen); return g.moves().map(m => g.uci(m)); };
const refuses = ex => legaux(ex.fen).filter(u => !ex.sol.includes(u) && !ex.aussi.includes(u));
const nCoups = (fen, de) => legaux(fen).filter(u => u.slice(0, 2) === de).length;
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const materiel = (fen, coul) => Object.values(plateau(fen)).filter(p => couleur(p) === coul).reduce((n, p) => n + VAL[p.toLowerCase()], 0);
const pions = (fen, col) => Object.keys(plateau(fen)).filter(s => s[0] === col && plateau(fen)[s].toLowerCase() === "p").length;
/* Le camp noir peut-il reprendre sur cette case ? (apres la prise blanche u) */
const reprises = (fen, u) => { const f = apres(fen, [u]); return legaux(f).filter(v => v.slice(2, 4) === u.slice(2, 4)); };

/* ---------- 1. Les pieces nommees avec leur case ---------- */
const RE_PIECE = /(?:\b(ton|ta|tes|tien|tienne)\s+(?:deuxième\s+)?|\b(?:le|la|les|du|au|un|une|ce|cette|son|sa)\s+)?\b(roi|dame|tour|fou|cavalier|pion)\s+(noire?\s+)?(?:en\s+)?([a-h][1-8])\b/gi;
function piecesNommees(texte) {
  const out = []; let m;
  RE_PIECE.lastIndex = 0;
  while ((m = RE_PIECE.exec(texte))) out.push({ coul: m[1] ? "w" : "b", type: TYPE[m[2].toLowerCase()], case: m[4], brut: m[0] });
  return out;
}

/* ---------- 2. Les affirmations, relevees phrase par phrase ----------
   Cle : chapitre.lecon.exercice ; chaque affirmation commence par le morceau
   de phrase verifie. « ply » : apres combien de coups de la ligne (0 = depart).
   Types :
   att [de, vers, ply] / natt    la piece de « de » attaque (ou n'attaque pas) « vers » ;
   attSol [vers, seulement?]     apres chaque idee (ou celles de la liste), la piece jouee attaque « vers » ;
   ncoups [de, n]                la piece de « de » a exactement n coups legaux ;
   moinsDe [de, [autres]]        elle en a moins que chacune des autres ;
   ncases [de, n, ply]           elle attaque n cases libres ou prenables ;
   rienAtt [de]                  elle n'attaque aucune piece noire ;
   peutAller [de, vers, ply]     le coup est legal (le trait est aux Blancs) ;
   solDe [case] / solVers [case] chaque idee part de cette case / y arrive ;
   solVersUne [cases]            chaque idee arrive sur une de ces cases ;
   ligneVers [cases]             les coups blancs de la ligne arrivent sur ces cases, dans l'ordre ;
   seul [de, predicat]           parmi les coups de « de », seules les idees respectent le predicat ;
   reste [case]                  apres CHAQUE coup refuse, ta piece de cette case n'a pas bouge ;
   pasDeuxTours [colonne]        apres chaque coup refuse, tes deux tours ne sont pas sur la colonne ;
   ouverte [colonne] / seuleOuverte   la colonne n'a aucun pion / c'est la seule ;
   prend [coups, coup]           apres ces coups, ce coup est legal et prend ;
   gardeColonne [coups, col]     apres ces coups, une tour noire qui vient sur la colonne est prise sans reprise ;
   entreLibre [de, vers, coups]  apres ces coups (trait aux Blancs apres un coup noir quelconque qui ne l'empeche pas), la piece peut y aller ;
   rangee [de, n]                la piece est sur la rangee n ;
   nPieces [type, n]             chaque camp a n pieces de ce type ;
   derriere [a, b, ply]          tes tours de a et b se protegent l'une l'autre ;
   cloue [coup, reponse, case]   apres ce coup et cette reponse, la piece de « case » est clouee sur ton roi. */
const AFFIRME = {
  "14.1.1": [["Une de tes pièces n'a qu'un seul coup possible", "ncoups", "h1", 1], ["Dans le coin, ton cavalier n'avait qu'un coup", "ncoups", "h1", 1],
    ["De g3, il surveille e4 et f5", "att", "g3", "e4", 1], ["De g3, il surveille e4 et f5", "att", "g3", "f5", 1],
    ["sortir ton cavalier h1 de son coin", "solDe", "h1"], ["Ton cavalier h1 dort toujours", "reste", "h1"], ["Une de tes pièces n'a qu'un seul coup", "moinsDe", "h1", ["c3", "d1", "h2"]]],
  "14.1.2": [["Quelle pièce a le moins de coups, ton fou, ta tour ou ton cavalier", "moinsDe", "c1", ["f3", "e1"]], ["Sur la première rangée", "rangee", "c1", 1], ["ton cavalier n'avait que deux coups", "ncoups", "c1", 2],
    ["De b3, il attaque le fou noir", "attSol", "c5", ["c1b3"]], ["de e2, il peut aller en c3", "attSol", "c3", ["c1e2"]], ["sortir ton cavalier c1", "solDe", "c1"], ["Ton cavalier c1 dort toujours", "reste", "c1"]],
  "14.1.3": [["Le cavalier noir attaque ton pion d4", "att", "c6", "d4", 0], ["une de tes pièces dort", "moinsDe", "a1", ["d3", "d1"]], ["Ton cavalier est sorti du coin", "solDe", "a1"], ["défend ton pion d4", "attSol", "d4"],
    ["sortir ton cavalier a1 du coin, par b3 ou c2", "solVersUne", ["b3", "c2"]], ["pour défendre d4", "attSol", "d4"], ["Ton cavalier a1 dort toujours", "reste", "a1"]],
  "14.2.1": [["Passe par une case d'où il surveille b5", "attSol", "b5"], ["En c4, ton cavalier attaque les pions b6 et d6", "att", "c4", "b6", 3], ["En c4, ton cavalier attaque les pions b6 et d6", "att", "c4", "d6", 3],
    ["En passant par a3, il surveillait b5", "att", "a3", "b5", 1], ["ton cavalier en a3, puis en c4", "ligneVers", ["a3", "c4"]], ["Cherche la case d'où ton cavalier surveille b5 et peut aller en c4", "seul", "b1", ["b5", "c4"]]],
  "14.2.2": [["Ton cavalier n'attaque rien", "rienAtt", "f1"], ["En f5, ton cavalier attaque trois pions : d6, g7 et h6", "att", "f5", "d6", 3], ["En f5, ton cavalier attaque trois pions : d6, g7 et h6", "att", "f5", "g7", 3],
    ["En f5, ton cavalier attaque trois pions : d6, g7 et h6", "att", "f5", "h6", 3], ["ton cavalier en e3, puis en f5", "ligneVers", ["e3", "f5"]], ["le fou noir le clouerait depuis h4", "cloue", "f1g3", "e7h4", "g3"]],
  "14.3.1": [["La tour noire veut entrer en c2", "att", "c8", "c2", 0], ["De d3, ton fou a onze cases devant lui", "ncases", "d3", 11, 1], ["il garde c2", "att", "d3", "c2", 1], ["si la tour y entre, tu la prends", "prend", ["f1d3", "c8c2"], "d3c2"],
    ["ton fou en d3", "solVers", "d3"], ["Cherche une case d'où ton fou garde c2", "seul", "f1", ["c2"]]],
  "14.3.2": [["La tour noire aimerait aller en c8", "att", "a8", "c8", 0], ["sur la colonne ouverte", "ouverte", "c"], ["De a6, ton fou garde c8", "att", "a6", "c8", 1], ["si la tour noire y va, tu la prends", "prend", ["e2a6", "a8c8"], "a6c8"],
    ["ton fou en a6", "solVers", "a6"], ["Cherche la case d'où ton fou garde c8", "seul", "e2", ["c8"]]],
  "14.4.1": [["Une seule colonne n'a plus de pion", "seuleOuverte", "d"], ["La colonne d est à toi", "gardeColonne", ["e1d1"], "d"], ["Ta tour menace d'aller en d7", "att", "d1", "d7", 1],
    ["où elle attaquerait le cavalier et le pion b7", "attDepuis", "d1", "d7", ["e7", "b7"]], ["ta tour en d1, sur la colonne sans pion", "solVers", "d1"], ["Cherche la colonne sans pion", "seuleOuverte", "d"]],
  "14.4.2": [["Les deux camps n'ont qu'une tour", "nPieces", "r", 1], ["Prends la colonne ouverte", "seuleOuverte", "d"], ["Ta tour tient la colonne d", "gardeColonne", ["f1d1"], "d"], ["Elle menace d'entrer dans le camp noir, en d7", "att", "d1", "d7", 1],
    ["ta tour en d1, sur la colonne sans pion", "solVers", "d1"], ["Cherche la colonne sans pion", "seuleOuverte", "d"]],
  "14.5.1": [["La colonne d est ouverte", "ouverte", "d"], ["une tour noire attaque la tienne", "att", "d8", "d3", 0], ["Tes deux tours se protègent", "derriere", "d1", "d3", 1], ["Si les Noirs prennent en d3, tu reprends", "prend", ["f1d1", "d8d3"], "d1d3"],
    ["la colonne reste à toi", "gardeColonne", ["f1d1", "d8d3", "d1d3"], "d"], ["ta deuxième tour en d1", "solVers", "d1"], ["il te faut tes deux tours dessus", "pasDeuxTours", "d"]],
  "14.5.2": [["Une tour noire attaque la tienne sur la colonne ouverte", "att", "d8", "d2", 0], ["sur la colonne ouverte", "ouverte", "d"], ["Ta deuxième tour défend la première", "att", "d1", "d2", 1], ["Si les Noirs prennent en d2, tu reprends", "prend", ["f1d1", "d8d2"], "d1d2"],
    ["la colonne reste à toi", "gardeColonne", ["f1d1", "d8d2", "d1d2"], "d"], ["ta deuxième tour en d1", "solVers", "d1"], ["il te faut tes deux tours dessus", "pasDeuxTours", "d"]]
};

function verifier(cle, ex, a) {
  const L = ligne(ex.fen, [ex.sol[0]].concat(ex.suite || [])), F = L ? L.fens : [ex.fen];
  const [, t, x, y, z] = a, nom = cle + " : « " + a[0] + " » " + JSON.stringify(a.slice(1));
  const R = refuses(ex);
  if (t === "att") return T(nom, !!F[z] && attaque(plateau(F[z]), x, y));
  if (t === "natt") return T(nom, !!F[z] && !attaque(plateau(F[z]), x, y));
  if (t === "attSol") { const S = y || ex.sol; return T(nom, S.every(u => ex.sol.includes(u) && attaque(plateau(apres(ex.fen, [u])), u.slice(2, 4), x))); }
  if (t === "ncoups") return T(nom, nCoups(ex.fen, x) === y, nCoups(ex.fen, x));
  if (t === "moinsDe") return T(nom, y.every(s => nCoups(ex.fen, s) > nCoups(ex.fen, x)), [x].concat(y).map(s => s + ":" + nCoups(ex.fen, s)).join(" "));
  if (t === "ncases") { const b = plateau(F[z]), c = []; for (let i = 0; i < 64; i++) { const s = nomCase(i % 8, i >> 3); if (attaque(b, x, s) && !(b[s] && couleur(b[s]) === couleur(b[x]))) c.push(s); } return T(nom, c.length === y, c.join(" ")); }
  if (t === "rienAtt") { const b = plateau(ex.fen); return T(nom, !Object.keys(b).some(s => couleur(b[s]) === "b" && attaque(b, x, s))); }
  if (t === "peutAller") return T(nom, legaux(F[z]).includes(x + y));
  if (t === "solDe") return T(nom, ex.sol.every(u => u.slice(0, 2) === x));
  if (t === "solVers") return T(nom, ex.sol.every(u => u.slice(2, 4) === x));
  if (t === "solVersUne") return T(nom, ex.sol.map(u => u.slice(2, 4)).sort().join() === x.slice().sort().join());
  if (t === "ligneVers") return T(nom, [ex.sol[0]].concat((ex.suite || []).filter((_, i) => i % 2)).map(u => u.slice(2, 4)).join() === x.join());
  if (t === "seul") { const bons = legaux(ex.fen).filter(u => u.slice(0, 2) === x && y.every(v => attaque(plateau(apres(ex.fen, [u])), u.slice(2, 4), v))); return T(nom, bons.sort().join() === ex.sol.slice().sort().join(), bons.join()); }
  if (t === "reste") { const p = plateau(ex.fen)[x]; const rate = R.filter(u => plateau(apres(ex.fen, [u]))[x] !== p); return T(nom + " (" + R.length + " coups refuses)", !!p && !rate.length, rate.join(" ")); }
  if (t === "pasDeuxTours") { const rate = R.filter(u => { const b = plateau(apres(ex.fen, [u])); return Object.keys(b).filter(s => b[s] === "R" && s[0] === x).length > 1; }); return T(nom, !rate.length, rate.join(" ")); }
  if (t === "ouverte") return T(nom, pions(ex.fen, x) === 0);
  if (t === "seuleOuverte") return T(nom, [..."abcdefgh"].filter(c => !pions(ex.fen, c)).join() === x, [..."abcdefgh"].filter(c => !pions(ex.fen, c)).join());
  if (t === "prend") { const f = apres(ex.fen, x); return T(nom, !!f && legaux(f).includes(y) && !!plateau(f)[y.slice(2, 4)]); }
  if (t === "gardeColonne") {
    const f = apres(ex.fen, x); if (!f) return T(nom, false, "ligne illegale");
    const venues = legaux(f).filter(u => u[2] === y && plateau(f)[u.slice(0, 2)] === "r");
    const rate = venues.filter(u => { const f2 = apres(f, [u]); return !legaux(f2).some(v => v.slice(2, 4) === u.slice(2, 4) && plateau(f2)[v.slice(0, 2)] === "R" && !reprises(f2, v).length); });
    return T(nom + " (" + (venues.join(" ") || "aucune tour noire n'y vient") + ")", plateau(f) && Object.keys(plateau(f)).some(s => plateau(f)[s] === "R" && s[0] === y) && !rate.length, rate.join(" "));
  }
  if (t === "attDepuis") { const b = plateau(F[1]), p = b[x]; delete b[x]; b[y] = p; return T(nom, z.every(s => attaque(b, y, s) && couleur(b[s]) === "b")); }
  if (t === "rangee") return T(nom, x[1] === String(y));
  if (t === "nPieces") { const v = Object.values(plateau(ex.fen)); return T(nom, v.filter(p => p === x).length === y && v.filter(p => p === x.toUpperCase()).length === y); }
  if (t === "derriere") { const b = plateau(F[z]); return T(nom, attaque(b, x, y) && attaque(b, y, x)); }
  if (t === "cloue") { const f = apres(ex.fen, [x, y]), b = f && plateau(f); if (b) delete b[z]; return T(nom, !!b && attaquants(b, roi(b, "w"), "b").includes(y.slice(2, 4)) && attaque(plateau(f), y.slice(2, 4), z)); }
  const plus = PLUS[t]; if (plus) return T(nom, ...[].concat(plus(ex, F, a.slice(2))));
  T(nom + " : type inconnu", false);
}
/* Les affirmations propres aux chapitres 15 et 16 (materiel, roques, espace). */
const PLUS = {
  materiel: (ex, F, [signe, ply]) => { const f = F[ply || 0], d = materiel(f, "w") - materiel(f, "b"); return [signe === ">" ? d > 0 : signe === "<" ? d < 0 : d === 0, d]; }
};

/* ---------- Les textes d'un exercice, en francais ---------- */
function textes(ex) {
  const out = [["consigne", ex.consigne.fr], ["apres", ex.apres.fr], ["idee", ex.idee.fr], ["mieux", ex.mieux.fr]];
  for (const k in ex.faux || {}) out.push(["mauvais coup " + k, ex.faux[k].fr, k]);
  return out;
}
/* Une phrase « mieux » qui ne fait que donner un conseil (Cherche, Regarde...)
   n'affirme rien ; toute autre phrase doit avoir son affirmation. */
const CONSEIL = /^(Cherche|Regarde|Trouve|Pense|Demande-toi|Compte)\b/;

CH.forEach((c, ci) => {
  const num = 14 + ci;
  console.log("\n--- Chapitre " + num + " : " + c.titre.fr + " ---");
  c.etapes.forEach((et, li) => et.exos.forEach((ex, xi) => {
    const cle = num + "." + (li + 1) + "." + (xi + 1);
    const L = ligne(ex.fen, [ex.sol[0]].concat(ex.suite || []));
    T(cle + " : la ligne de l'exercice est jouable", !!L);
    const F = (L ? L.fens : [ex.fen]).concat(ex.sol.map(u => apres(ex.fen, [u])));
    for (const [ou, txt, coup] of textes(ex)) {
      const positions = coup && coup !== "*" ? [ex.fen, apres(ex.fen, [coup])] : F;
      for (const p of piecesNommees(txt)) {
        T(cle + " " + ou + " : « " + p.brut.trim() + " » est bien " + (p.coul === "w" ? "a toi" : "noir") + " en " + p.case,
          positions.some(f => { const q = f && plateau(f)[p.case]; return !!q && q.toLowerCase() === p.type && couleur(q) === p.coul; }));
      }
    }
    const A = AFFIRME[cle] || [];
    T(cle + " : des affirmations relevees", A.length > 0);
    const ecrit = textes(ex).map(x => x[1]).join(" ");
    for (const a of A) { T(cle + " : la phrase « " + a[0] + " » est bien dans l'exercice", ecrit.includes(a[0])); verifier(cle, ex, a); }
    /* Les deux phrases que le joueur lit apres un autre coup sont relevees. */
    T(cle + " : la phrase de l'idee est verifiee", A.some(a => ex.idee.fr.includes(a[0])), ex.idee.fr);
    T(cle + " : la phrase « il y a mieux » est un conseil, ou elle est verifiee", CONSEIL.test(ex.mieux.fr) || A.some(a => ex.mieux.fr.includes(a[0])), ex.mieux.fr);
  }));
  /* 3. Le boss : niveau et pieces en moins. */
  const b = c.boss, depart = plateau("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"), ici = plateau(b.fen);
  const manque = Object.keys(depart).filter(s => !ici[s]).map(s => depart[s]).sort().join("");
  const dit = (b.titre.fr + " " + b.intro.fr).toLowerCase();
  const attendu = manque === "pp" ? /deux pions de moins/ : manque === "p" ? /un pion de moins/ : manque === "" ? /égalité/ : /jamais/;
  T(num + " boss : le texte dit le niveau " + b.niveau, new RegExp("niveau " + b.niveau + "\\b").test(dit), dit.slice(0, 120));
  T(num + " boss : le texte dit ce qui manque aux Noirs (« " + (manque || "rien") + " »)", attendu.test(dit), dit.slice(0, 160));
});

console.log("\n" + ok + " OK, " + ko + " FAIL");
process.exit(ko ? 1 : 0);
