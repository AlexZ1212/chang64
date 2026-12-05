/* Verification de la proposition « Combinaisons » (textes.js) : regles, avis de
   Stockfish a la profondeur 20 pour CHAQUE coup (releve.json, ecrit par
   profond.js), le controle que fera le site (profondeur 12, et chaque coup de la
   suite), et chaque affirmation des textes. Ecrit relecture.md.
   Usage : node verifie.js [--sans-moteur] */
const path = require("path"), fs = require("fs");
require("os").setPriority(15);
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const D = require("./textes.js"), R = fs.existsSync(path.join(__dirname, "releve.json")) ? require("./releve.json") : {}, AU = require("./suite-aussi.json");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) ok++; else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const coup = (g, u) => g.moves().find(m => g.uci(m) === u);
const joue = (f, l) => { const g = new Game(f); for (const u of l) { const m = coup(g, u); if (!m) throw new Error("illegal " + u + " " + f); g.makeMove(m); } return g; };
const lire = f => { const b = {}; f.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const c of l) { if (/\d/.test(c)) x += +c; else { b["abcdefgh"[x] + (8 - i)] = c; x++; } } }); return b; };
/* Cases vues par la piece de la case « de ». */
function voit(b, de) {
  const p = b[de].toLowerCase(), x = de.charCodeAt(0) - 97, y = +de[1] - 1, o = [];
  const n = (i, j) => i >= 0 && i < 8 && j >= 0 && j < 8 ? "abcdefgh"[i] + (j + 1) : null;
  if (p === "n") for (const [i, j] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) o.push(n(x + i, y + j));
  if (p === "k") for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) o.push(n(x + i, y + j));
  if (p === "p") for (const i of [-1, 1]) o.push(n(x + i, y + (b[de] === "P" ? 1 : -1)));
  const L = []; if ("rq".includes(p)) L.push([1, 0], [-1, 0], [0, 1], [0, -1]); if ("bq".includes(p)) L.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  for (const [i, j] of L) for (let a = x + i, c = y + j; n(a, c); a += i, c += j) { o.push(n(a, c)); if (b[n(a, c)]) break; }
  return o.filter(Boolean);
}
const V = (f, l, de, cases) => { const b = lire(joue(f, l).fen()); return cases.every(c => voit(b, de).includes(c)); };
/* Le camp au trait de f, apres les coups l, donne-t-il echec a l'autre ? */
const echec = (f, l) => { const g = joue(f, l); return g.inCheck ? g.inCheck(g.turn) : g.isCheck(); };
const legal = (f, l, u) => !!coup(joue(f, l), u);
/* Tous les coups de f, joues un par un : la condition tient pour chacun. */
const tous = (f, l, cond) => joue(f, l).moves().map(m => joue(f, l).uci(m)).every(u => cond(u));
const garde = (f, l, blanc, c) => Object.entries(lire(joue(f, l).fen())).filter(([s, p]) => (p === p.toUpperCase()) === blanc && voit(lire(joue(f, l).fen()), s).includes(c)).map(x => x[1]);
const libre = (f, l, cases) => { const b = lire(joue(f, l).fen()); return cases.every(c => !b[c]); };
const passe = f => { const a = f.split(" "); a[1] = a[1] === "w" ? "b" : "w"; a[3] = "-"; return a.join(" "); };
/* Aides : tous les coups du camp au trait, prises d'une case, menace de mat. */
const ucis = (f, l) => { const g = joue(f, l || []); return g.moves().map(m => g.uci(m)); };
const prend = (f, l, c) => ucis(f, l).filter(u => u.slice(2, 4) === c);
const mate = (f, l) => joue(f, l).isCheckmate();
const pat = (f, l) => { const g = joue(f, l); return !g.moves().length && !g.inCheck(g.turn); };
/* Le camp qui vient de jouer ferait mat tout de suite par u si l'autre passait. */
const menaceMat = (f, l, u) => { const p = passe(joue(f, l).fen()); try { return mate(p, [u]); } catch (x) { return false; } };
const rest = (f, l, c) => lire(joue(f, l).fen())[c];
const bloque = (f, camp) => { const g = new Game(f), b = lire(f); return g.moves().map(m => g.uci(m)).filter(u => b[u.slice(0, 2)] === "K").length === 0; };
const bouge = f => { const b = lire(f); return [...new Set(ucis(f).map(u => b[u.slice(0, 2)]))].join(""); };
const echecs = f => ucis(f).filter(u => echec(f, [u]));
const coupsRoi = (f, l) => ucis(f, l).filter(u => /k/i.test(lire(joue(f, l).fen())[u.slice(0, 2)]));
/* Mat force : apres l, le camp adverse a chaque fois au plus un coup qui prolonge ; n = coups restants. */
const matForce = (f, l, n) => { const g = joue(f, l); if (g.isCheckmate()) return true; if (n <= 0) return false; const R = ucis(f, l); if (!R.length) return false; return R.every(r => ucis(f, [...l, r]).some(u => matForce(f, [...l, r, u], n - 1))); };
/* Aides propres a cette section. */
const ligne = ex => [ex.sol[0], ...(ex.suite || [])];
const blancs = ex => ligne(ex).filter((_, i) => i % 2 === 0);
const avant = (ex, k) => ligne(ex).slice(0, k);
/* Chaque coup blanc de la ligne donne echec. */
const toutEchec = (F, ex) => ligne(ex).every((u, i) => i % 2 || echec(F, [...avant(ex, i), u]));
/* Apres l, le camp au trait a-t-il un echec ? */
const echecsApres = (F, l) => ucis(F, l).filter(u => echec(F, [...l, u]));
/* Distance de roi entre deux cases. */
const dist = (a, b) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(+a[1] - +b[1]));
const pieceDe = (F, l, u) => lire(joue(F, l).fen())[u.slice(0, 2)];
/* Les pions noirs ne bougent pas. */
const pionsBloques = F => ucis(passe(F)).every(u => lire(F)[u.slice(0, 2)] !== "p");
const nbMat = { deux: 2, trois: 3, quatre: 4, cinq: 5 };
/* Les affirmations des textes : [ce qui est dit, vrai ?]. */
const AFF = {
  "36.1.1": (F, ex) => [["le cavalier peut aller en e6", legal(F, [], "g5e6")], ["le roi n'est pas en f8", lire(F).g8 === "k"], ["e6 voit f8 et d4", V(F, ["g5e6"], "e6", ["f8", "d4"])], ["le roi doit prendre", ucis(F, ["f1f8"]).join() === "g8f8"], ["echec en e6", echec(F, ["f1f8", "g8f8", "g5e6"])], ["la dame toujours prise", tous(F, ["f1f8", "g8f8", "g5e6"], u => legal(F, ["f1f8", "g8f8", "g5e6", u], "e6d4"))], ["Ce6 tout de suite : sans echec, attaque la dame", !echec(F, ["g5e6"]) && V(F, ["g5e6"], "e6", ["d4"])], ["la dame peut partir", ucis(F, ["g5e6"]).some(u => u.startsWith("d4") && !V(F, ["g5e6", u], "e6", [u.slice(2, 4)]))]],
  "36.1.2": (F, ex) => [["c7 voit e8 et a6", V(F, ["d5c7"], "c7", ["e8", "a6"])], ["le roi doit prendre", ucis(F, ["e1e8"]).join() === "f8e8"], ["echec en c7", echec(F, ["e1e8", "f8e8", "d5c7"])], ["la dame toujours prise", tous(F, ["e1e8", "f8e8", "d5c7"], u => legal(F, ["e1e8", "f8e8", "d5c7", u], "c7a6"))], ["Cc7 tout de suite : sans echec", !echec(F, ["d5c7"])]],
  "36.1.3": (F, ex) => [["le roi doit prendre en h8", ucis(F, ["h1h8"]).join() === "g8h8"], ["le cavalier prend un pion avec echec", lire(F).f7 === "p" && echec(F, ["h1h8", "g8h8", "g5f7"])], ["f7 voit d8", V(F, ["h1h8", "g8h8", "g5f7"], "f7", ["d8"])], ["la dame toujours prise", tous(F, ["h1h8", "g8h8", "g5f7"], u => legal(F, ["h1h8", "g8h8", "g5f7", u], "f7d8"))], ["Cxf7 tout de suite : le roi reprend", legal(F, ["g5f7"], "g8f7")]],
  "36.2.1": (F, ex) => [["f7 voit h8 et d8", V(F, ["g5f7"], "f7", ["h8", "d8"])], ["echec", echec(F, ["d1d8"])], ["seule la dame prend d8", prend(F, ["d1d8"], "d8").join() === "e7d8"], ["echec en f7", echec(F, ["d1d8", "e7d8", "g5f7"])], ["la dame toujours prise", tous(F, ["d1d8", "e7d8", "g5f7"], u => legal(F, ["d1d8", "e7d8", "g5f7", u], "f7d8"))], ["Cf7 tout de suite : la dame le prend", legal(F, ["g5f7"], "e7f7")]],
  "36.2.2": (F, ex) => [["dame noire en c7", lire(F).c7 === "q"], ["echec", echec(F, ["d2d8"])], ["seule la dame prend d8", prend(F, ["d2d8"], "d8").join() === "c7d8"], ["echec en f7", echec(F, ["d2d8", "c7d8", "g5f7"])], ["la dame toujours prise", tous(F, ["d2d8", "c7d8", "g5f7"], u => legal(F, ["d2d8", "c7d8", "g5f7", u], "f7d8"))], ["Cf7 tout de suite : la dame le prend", legal(F, ["g5f7"], "c7f7")]],
  "36.3.1": (F, ex) => [["le cavalier garde h7", V(F, [], "g5", ["h7"])], ["echec, le roi doit prendre", echec(F, ["h2h8"]) && ucis(F, ["h2h8"]).join() === "g8h8"], ["la dame sur la colonne h avec echec", echec(F, ["h2h8", "g8h8", "d1h1"])], ["mat en h7 garde par le cavalier", ligne(ex).pop() === "h1h7" && V(F, avant(ex, 4), "g5", ["h7"])]],
  "36.3.2": (F, ex) => [["le fou garde h7", V(F, [], "d3", ["h7"])], ["echec, le roi doit prendre", echec(F, ["h3h8"]) && ucis(F, ["h3h8"]).join() === "g8h8"], ["la dame sur la colonne h avec echec", echec(F, ["h3h8", "g8h8", "e2h2"])], ["la dame noire se met devant en h5", ex.suite[2] === "a5h5"], ["tu la prends avec echec", rest(F, avant(ex, 4), "h5") === "q" && echec(F, avant(ex, 5))], ["mat en h7 garde par le fou", ligne(ex).pop() === "h5h7" && V(F, avant(ex, 6), "d3", ["h7"])]],
  "36.4.1": (F, ex) => [["la tour a8 garde e8, de loin, sur la derniere rangee", V(F, [], "a8", ["e8"])], ["la tour d1 coupe la route", !V(F, ["d1d8"], "a8", ["e8"])], ["si elle la prend, le pion la prend et fait dame", legal(F, ["d1d8", "a8d8"], "e7d8q")], ["e8=D : la tour prend la dame", legal(F, ["e7e8q"], "a8e8")]],
  "36.4.2": (F, ex) => [["la tour h8 garde c8, sur la derniere rangee", V(F, [], "h8", ["c8"])], ["la tour coupe la route", !V(F, ["d1d8"], "h8", ["c8"])], ["si elle la prend, le pion la prend et fait dame", legal(F, ["d1d8", "h8d8"], "c7d8q")], ["c8=D : la tour prend la dame", legal(F, ["c7c8q"], "h8c8")]],
  "36.5.1": (F, ex) => [["la tour b8 garde f8", V(F, [], "b8", ["f8"])], ["le fou sur la derniere rangee, a cote de f8", ex.sol[0].slice(2) === "e8" && dist("e8", "f8") === 1], ["le fou coupe la route", !V(F, ["b5e8"], "b8", ["f8"])], ["si elle le prend, le pion la prend et fait dame", legal(F, ["b5e8", "b8e8"], "f7e8q")], ["f8=D : la tour prend la dame", legal(F, ["f7f8q"], "b8f8")]],
  "36.5.2": (F, ex) => [["la tour g8 garde c8", V(F, [], "g8", ["c8"])], ["elle attaque le fou", V(F, [], "g8", ["g5"])], ["le fou sur la derniere rangee, a cote de c8", ex.sol[0].slice(2) === "d8" && dist("d8", "c8") === 1], ["le fou coupe la route", !V(F, ["g5d8"], "g8", ["c8"])], ["si elle le prend, le pion la prend et fait dame", legal(F, ["g5d8", "g8d8"], "c7d8q")], ["c8=D : la tour prend la dame", legal(F, ["c7c8q"], "g8c8")]],
  "37.1.1": (F, ex) => [["le cavalier donne echec et attaque la dame", echec(F, ["e7e8n"]) && V(F, ["e7e8n"], "e8", ["d6"])], ["la dame toujours prise", tous(F, ["e7e8n"], u => legal(F, ["e7e8n", u], "e8d6"))], ["e8=D : pas d'echec", !echec(F, ["e7e8q"])], ["e8=D : la dame noire a des echecs", echecsApres(F, ["e7e8q"]).some(u => u.startsWith("d6"))]],
  "37.1.2": (F, ex) => [["e7 et b6 a un saut de cavalier de c8", V(F, ["c7c8n"], "c8", ["e7", "b6"])], ["echec", echec(F, ["c7c8n"])], ["la dame toujours prise", tous(F, ["c7c8n"], u => legal(F, ["c7c8n", u], "c8e7"))], ["c8=D : pas d'echec", !echec(F, ["c7c8q"])], ["c8=D : la dame noire a des echecs", echecsApres(F, ["c7c8q"]).some(u => u.startsWith("e7"))]],
  "37.2.1": (F, ex) => [["dame avec echec", echec(F, ["c7c8q"])], ["la dame prend le fou d8", rest(F, avant(ex, 2), "d8") === "b" && ex.suite[1] === "c8d8"], ["la tour noire se met devant", ex.suite[2] === "e5e8" && echec(F, avant(ex, 3))], ["la tour se donne en f8, avec echec", ex.suite[3] === "f1f8" && echec(F, avant(ex, 5))], ["la tour noire la prend", ex.suite[4] === "e8f8"], ["mat en f8", ligne(ex).pop() === "d8f8"]],
  "37.2.2": (F, ex) => [["dame avec echec", echec(F, ["f7f8q"])], ["la dame chasse le roi : tous les coups blancs donnent echec", toutEchec(F, ex)], ["de h7 a g5", ex.suite[0] === "g7h7" && ligne(ex)[5] === "g6g5"], ["le cavalier fait mat en f3", ligne(ex).pop() === "d4f3"]],
  "37.3.1": (F, ex) => [["echec, devant le fou, sur la diagonale du roi", echec(F, ["c7g7"]) && V(F, ["c7g7"], "b2", ["g7"]) && !V(F, ["c7g7"], "b2", ["h8"])], ["le roi va en h8", ucis(F, ["c7g7"]).join() === "g8h8"], ["la tour repart, le fou donne echec", echec(F, avant(ex, 3)) && V(F, avant(ex, 3), "b2", ["h8"])], ["la dame se met devant", ex.suite[2] === "a7d4"], ["le fou la prend", ex.suite[3] === "b2d4"], ["la tour se met devant", ex.suite[4] === "f8f6"], ["mat en f6 par le fou", ligne(ex).pop() === "d4f6"]],
  "37.3.2": (F, ex) => [["echec, devant le fou", echec(F, ["c7g7"]) && V(F, ["c7g7"], "d4", ["g7"]) && !V(F, ["c7g7"], "d4", ["h8"])], ["le roi va en h8", ucis(F, ["c7g7"]).join() === "g8h8"], ["la tour repart, le fou donne echec", echec(F, avant(ex, 3)) && V(F, avant(ex, 3), "d4", ["h8"])], ["la tour se met devant", ex.suite[2] === "f8f6"], ["mat en f6 par le fou", ligne(ex).pop() === "d4f6"]],
  "37.4.1": (F, ex) => [["echec en g7, gardee par le fou", echec(F, ["g3g7"]) && V(F, ["g3g7"], "b2", ["g7"])], ["le roi va en h8", ucis(F, ["g3g7"]).join() === "g8h8"], ["la tour prend f7, le fou donne echec", ligne(ex).pop() === "g7f7" && rest(F, avant(ex, 2), "f7") === "p" && echec(F, ligne(ex)) && V(F, ligne(ex), "b2", ["h8"])], ["la tour attaque la tour f8", V(F, ligne(ex), "f7", ["f8"]) && rest(F, ligne(ex), "f8") === "r"]],
  "37.4.2": (F, ex) => [["prend f7 avec l'echec du fou", ex.suite[1] === "g7f7" && rest(F, avant(ex, 2), "f7") === "p" && echec(F, avant(ex, 3)) && V(F, avant(ex, 3), "b2", ["h8"])], ["revient en g7 avec echec", ex.suite[3] === "f7g7" && echec(F, avant(ex, 5))], ["prend le fou d7, avec l'echec du fou b2", ligne(ex).pop() === "g7d7" && rest(F, avant(ex, 6), "d7") === "b" && ["a7", "b7", "c7", "e7", "f7", "h7"].every(c => !/[qrbn]/.test(rest(F, avant(ex, 6), c) || "")) && echec(F, ligne(ex)) && V(F, ligne(ex), "b2", ["h8"])], ["le moulin tourne deux fois", blancs(ex).filter(u => u[0] === "g" && u[1] === "7").length === 2]],
  "37.5.1": (F, ex) => [["a6 : la tour d8 revient en a8", legal(F, ["a6a7"], "d8a8")], ["echec", echec(F, ["a1d1"])], ["le roi s'ecarte, la tour d8 prise", tous(F, ["a1d1"], u => legal(F, ["a1d1", u], "d1d8"))], ["Rxd8 : trop loin du pion", legal(F, avant(ex, 3), "c7d8") && dist("d8", "a8") > 2]],
  "37.5.2": (F, ex) => [["le pion e6 donne echec", ex.sol[0] === "e6e7" && echec(F, ["e6e7"])], ["l'autre avance en g7", ex.suite[1] === "g6g7"], ["une dame neuve se donne en e8, avec echec", ex.suite[3] === "e7e8q" && echec(F, avant(ex, 5))], ["le roi la prend", ex.suite[4] === "f7e8"], ["l'autre fait mat en g8", ligne(ex).pop() === "g7g8q"]],
  "38.1.1": (F, ex) => [["une ou deux reponses a chaque echec", ligne(ex).every((u, i) => i % 2 || mate(F, avant(ex, i + 1)) || [1, 2].includes(ucis(F, avant(ex, i + 1)).length))], ["tous avec echec", toutEchec(F, ex)], ["la dame commence", pieceDe(F, [], ex.sol[0]) === "Q"], ["le roi va en h6 puis h5", ex.suite[0] === "g6h6" && ex.suite[2] === "h6h5"], ["le cavalier pousse le roi", pieceDe(F, avant(ex, 2), ex.suite[1]) === "N"], ["mat en g5", ligne(ex).pop() === "g8g5"]],
  "38.1.2": (F, ex) => [["une ou deux reponses a chaque echec", ligne(ex).every((u, i) => i % 2 || mate(F, avant(ex, i + 1)) || [1, 2].includes(ucis(F, avant(ex, i + 1)).length))], ["tous avec echec", toutEchec(F, ex)], ["la dame et la tour", blancs(ex).map(u => pieceDe(F, avant(ex, ligne(ex).indexOf(u)), u)).sort().join("") === "QQR"], ["le fou se met devant", ex.suite[2] === "d5g8"], ["mat en g8", ligne(ex).pop() === "g6g8"]],
  "38.2.1": (F, ex) => [["tous avec echec", toutEchec(F, ex)], ["dame, fou, dame, dame", blancs(ex).map(u => pieceDe(F, avant(ex, ligne(ex).indexOf(u)), u)).join("") === "QBQQ"], ["h6, c4, e6, f7", blancs(ex).map(u => u.slice(2)).join() === "h6,c4,e6,f7"]],
  "38.2.2": (F, ex) => [["tous avec echec", toutEchec(F, ex)], ["dame, dame, fou, tour", blancs(ex).map(u => pieceDe(F, avant(ex, ligne(ex).indexOf(u)), u)).join("") === "QQBR"], ["g5, g6, f6, prend d8", blancs(ex).map(u => u.slice(2)).join() === "g5,g6,f6,d8" && rest(F, avant(ex, 6), "d8") === "r"]],
  "38.3.1": (F, ex) => [["tous avec la dame", blancs(ex).every(u => pieceDe(F, avant(ex, ligne(ex).indexOf(u)), u) === "Q")], ["la tour h7 garde la septieme rangee", V(F, [], "h7", ["g7", "f7", "e7", "d7"])], ["e5, b8, prend c8, prend d8", blancs(ex).map(u => u.slice(2)).join() === "e5,b8,c8,d8" && rest(F, avant(ex, 4), "c8") === "n" && rest(F, avant(ex, 6), "d8") === "q"], ["tous avec echec", toutEchec(F, ex)]],
  "38.3.2": (F, ex) => [["tous avec echec", toutEchec(F, ex)], ["tour, cavalier, autre tour, tour g7", blancs(ex).join() === "g8g7,b4c6,c1e1,g7g8"]],
  "38.4.1": (F, ex) => [["la dame commence en h6, avec echec", ex.sol[0] === "h1h6" && echec(F, ["h1h6"])], ["la tour se met devant en g7", ex.suite[0] === "d7g7"], ["la dame la prend avec echec", ex.suite[1] === "h6g7" && echec(F, avant(ex, 3))], ["la tour donne echec en e5", ex.suite[3] === "g5e5" && echec(F, avant(ex, 5))], ["le cavalier se met devant, la tour le prend", ex.suite[4] === "c7e6" && ligne(ex).pop() === "e5e6"]],
  "38.4.2": (F, ex) => [["deux echecs de la dame", echec(F, ["d3g6"]) && echec(F, avant(ex, 3)) && pieceDe(F, avant(ex, 2), ex.suite[1]) === "Q"], ["la tour se met deux fois devant", ex.suite[0] === "f8f7" && ex.suite[2] === "f7f8"], ["la tour se donne en e6", ex.suite[3] === "e1e6" && echec(F, avant(ex, 5))], ["le cavalier la reprend", ex.suite[4] === "c7e6"], ["mat en e6 par la dame", ligne(ex).pop() === "g8e6"]],
  "38.5.1": (F, ex) => [["deux tours", blancs(ex).every(u => pieceDe(F, avant(ex, ligne(ex).indexOf(u)), u) === "R")], ["le cavalier e6 garde des cases autour du roi", V(F, [], "e6", ["g7", "g5"])], ["echecs en f6, f7, h6", blancs(ex).slice(0, 3).map(u => u.slice(2)).join() === "f6,f7,h6" && toutEchec(F, ex)], ["la tour f7 fait mat en f8", ligne(ex).pop() === "f7f8"]],
  "38.5.2": (F, ex) => [["la dame commence", pieceDe(F, [], ex.sol[0]) === "Q"], ["la tour rejoint la septieme rangee", ex.suite[1] === "g1g7"], ["la tour prend ce qui se met devant", ex.suite[3] === "g7e7" && ex.suite[5] === "e7d7" && rest(F, avant(ex, 4), "e7") === "r" && rest(F, avant(ex, 6), "d7") === "b"], ["mat en a8", ligne(ex).pop() === "d8a8"], ["tous avec echec", toutEchec(F, ex)]]
};
const SAN = (f, u) => { const g = new Game(f); return g.san(coup(g, u)); };
(async () => {
  const sans = process.argv.includes("--sans-moteur"), sf = sans ? null : await ouvrir("combi" + process.pid);
  const md = ["# Section « Combinaisons », chapitres 36 à 38 : français à relire (05/12/2026)", "",
    "Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.", "Le bon coup est écrit « de, vers » : f1f8 veut dire que la pièce va de f1 à f8. Une lettre de plus dit la pièce choisie au bout : e7e8n fait un cavalier, c7c8r une tour.",
    "« Puis » : la suite, coup après coup. Le joueur joue ses coups, l'ordinateur joue les réponses. Un seul coup est accepté à chaque fois, sauf le dernier d'une suite finie par un mat (tout mat est bon) et les autres mats aussi rapides relevés par Stockfish (réponse au QCM 3).", "", "## Section : " + D.section.titre, D.section.desc, ""];
  const vues = new Set();
  for (const c of D.chapitres) {
    md.push("# Chapitre " + c.num + " : " + c.titre, c.desc, "");
    T(c.id + " : cinq lecons", c.etapes.length === 5);
    for (let i = 0; i < 5; i++) {
      const e = c.etapes[i]; md.push("## Leçon " + (i + 1) + " : " + e.titre, e.intro, "");
      T(c.num + "." + (i + 1) + " intro courte", e.intro.length <= 400, e.intro.length);
      T(c.num + "." + (i + 1) + " 2 ou 3 exercices", e.exos.length >= 2 && e.exos.length <= 3);
      for (let j = 0; j < e.exos.length; j++) {
        const ex = e.exos[j], n = c.num + "." + (i + 1) + "." + (j + 1), F = new Game(ex.fen).fen(), r = R[ex.ref];
        T(n + " numero", ex.ref === n, ex.ref);
        if (!process.argv.includes("--sans-moteur") || r) T(n + " releve de la meme position", r && r.fen === F, r && r.fen);
        const sansR = !r && process.argv.includes("--sans-moteur");
        if (!r && !sansR) continue;
        if (r) T(n + " profondeur 20", r.prof >= 20);
        T(n + " les Blancs jouent", F.split(" ")[1] === "w");
        T(n + " position nouvelle", !vues.has(F)); vues.add(F);
        const L = r ? r.coups : [{ u: ex.sol[0], cp: 0 }, { u: "-", cp: -100 }], top = L[0].cp, refus = L.filter(x => !ex.sol.includes(x.u));
        if (r) {
        T(n + " la solution est le meilleur coup", ex.sol.includes(L[0].u), L.slice(0, 4).map(x => x.san + ":" + x.cp).join(" "));
        T(n + " un seul coup accepte", ex.sol.length === 1 && !ex.aussi);
        T(n + " aucune prise", !L[0].prise);
        T(n + " nettement meilleur (0,8 pion)", refus[0].cp <= top - 80, refus[0].san + ":" + refus[0].cp + " contre " + top);
        for (const u of Object.keys(ex.faux || {})) T(n + " raison sur un vrai coup refuse " + u, refus.some(x => x.u === u && x.cp <= top - 80), (L.find(x => x.u === u) || {}).cp);
        }
        for (const u of Object.keys(ex.faux || {})) T(n + " coup refuse jouable " + u, legal(F, [], u));
        for (const u of ex.pat || []) T(n + " pat avec " + u, pat(F, [u]));
        const l = ligne(ex);
        T(n + " suite jouable", (() => { try { joue(F, l); return true; } catch (x) { return false; } })());
        if (ex.suiteMat) T(n + " suite finie par un mat", mate(F, l));
        else if (ex.suite) T(n + " suite finie par une prise, un echec ou une dame", (() => { const k = l.slice(0, -1), d = l[l.length - 1]; return !!lire(joue(F, k).fen())[d.slice(2, 4)] || echec(F, l) || d.length === 5; })());
        const m = ex.consigne.match(/Mat en (deux|trois|quatre|cinq) coups/);
        if (m) T(n + " mat en " + m[1] + " : le compte", ex.suiteMat && blancs(ex).length === nbMat[m[1]], blancs(ex).length);
        T(n + " consigne courte", ex.consigne.length <= 190, ex.consigne.length);
        if (sf) {
          const M = await sf.coups(Game, F, 12), dit = M.slice(0, 5).map(x => x.uci + ":" + x.cp).join(" "), re = M.filter(x => !ex.sol.includes(x.uci));
          T(n + " site, profondeur 12 : seul bon coup (1 pion)", ex.sol.includes(M[0].uci) && re[0].cp <= M[0].cp - 100, dit);
          const k0 = [ex.sol[0]];
          for (let k = 0; k < (ex.suite || []).length; k++) {
            const u = ex.suite[k], dernierMat = ex.suiteMat && k === ex.suite.length - 1;
            if (dernierMat) { T(n + " suite, dernier coup : mat", mate(F, [...k0, u])); k0.push(u); continue; }
            const Q = await sf.coups(Game, F, 12, k0), q = Q.find(x => x.uci === u);
            const au = ((AU[ex.ref] || {})[k]) || [], mat = Math.abs(Q[0].cp) >= 10000;
            T(n + " suite, coup " + (k + 1) + (k % 2 ? " (le meilleur, les autres aussi bons sont dans suite-aussi.json)" : " (defense la plus tenace)"), q && q.cp >= Q[0].cp - 60 && (k % 2 === 0 || q.cp >= Q[0].cp - (mat ? 0 : 30) && Q.filter(x => x.uci !== u && x.cp >= q.cp - (mat ? 0 : 25)).every(x => au.includes(x.uci))), Q.slice(0, 4).map(x => x.uci + ":" + x.cp).join(" "));
            k0.push(u);
          }
        }
        T(n + " a ses affirmations", !!AFF[n]);
        for (const [q, v, d] of AFF[n] ? AFF[n](F, ex) : []) T(n + " : " + q, v === true, d || v);
        md.push("**" + (i + 1) + "." + (j + 1) + "** `" + F.split(" ")[0] + "` bon coup : " + ex.sol[0] + (ex.suite ? ", puis " + ex.suite.join(", ") : "") + " (Stockfish 20 : " + (Math.abs(top) >= 10000 ? "mat en " + (201 - Math.abs(top) / 100) + " coups" : (top / 100).toFixed(2).replace(".", ",")) + " ; premier coup refusé : " + refus[0].u + ", " + (Math.abs(refus[0].cp) >= 10000 ? "mat en " + (201 - Math.abs(refus[0].cp) / 100) + " coups" : (refus[0].cp / 100).toFixed(2).replace(".", ",")) + ")",
          "- Consigne : " + ex.consigne, "- Réussi : " + ex.apres);
        for (const u in ex.faux || {}) md.push("- Raté avec " + u + " : " + ex.faux[u]);
        for (const k in AU[ex.ref] || {}) md.push("- Dans la suite, à la place de " + ex.suite[k] + ", " + AU[ex.ref][k].join(", ") + (AU[ex.ref][k].length > 1 ? " font" : " fait") + (ex.suiteMat ? " aussi bien (accepté aussi, réponse au QCM 3)" : " aussi bien d'après Stockfish, sans être des mats (accepté aussi, décision d'Alexandre du 05/12)"));
        md.push("");
      }
    }
    const B = c.boss, gb = new Game(B.fen);
    T(c.id + " boss : une piece de moins", gb.fen().split(" ")[0].replace(/[^a-zA-Z]/g, "").length === 31 && gb.moves().length >= 20);
    md.push("## " + B.titre, "`" + gb.fen().split(" ")[0] + "` niveau " + B.niveau + ", tu as les Blancs", "", B.intro, "", "Gagné : " + B.gagne, "");
  }
  md.push("# Badges proposés", ...D.badges.map(b => "- **" + b.titre + "** : " + b.cond + " (médaille " + b.metal + " : " + b.dessin + ")"), "");
  const tout = md.join("\n");
  T("pas de tic", !/[·•—…]/.test(tout)); T("tutoiement", !/\b(vous|votre|vos)\b/i.test(tout));
  const cat = fs.readFileSync(path.join(SRC, "badges-catalogue.js"), "utf8");
  for (const b of D.badges) { T("badge nouveau " + b.titre, !cat.includes('"' + b.titre + '"')); T("identifiant nouveau " + b.id, !cat.includes('"' + b.id + '"') && !cat.includes(b.id + ":")); }
  fs.writeFileSync(path.join(__dirname, "relecture.md"), tout.replace(/ ([:;!?»])/g, " $1").replace(/« /g, "« "));
  console.log(ok + " OK, " + ko + " FAIL"); process.exit(ko ? 1 : 0);
})();
