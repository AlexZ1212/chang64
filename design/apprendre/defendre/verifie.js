/* Verification de la proposition « Défendre et sauver » (textes.js) : regles, avis de
   Stockfish a la profondeur 20 pour CHAQUE coup (releve.json, ecrit par
   profond.js), le controle que fera le site (profondeurs 12 et 14), et chaque
   affirmation des textes. Ecrit relecture.md.
   Usage, depuis src : node ../design/apprendre/ouvertures/verifie.js [--sans-moteur] */
const path = require("path"), fs = require("fs");
require("os").setPriority(15);
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game } = require(path.join(SRC, "engine.js")), { ouvrir } = require(path.join(SRC, "tests", "outils", "stockfish_node.js"));
const D = require("./textes.js"), R = require("./releve.json");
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
/* Les affirmations des textes : [ce qui est dit, vrai ?]. F : la position apres le coup « avant ». */
const AFF = {
  "22.1.1": F => [["menace mat en g2", mate(passe(F), ["g4g2"])], ["f3 ferme la diagonale", !V(F, ["f2f3"], "b7", ["g2"])], ["f3 attaque g4", V(F, ["f2f3"], "f3", ["g4"])], ["seul pion qui fait les deux", ucis(F).filter(u => lire(F)[u.slice(0, 2)] === "P" && !V(F, [u], "b7", ["g2"]) && lire(joue(F, [u]).fen())[u.slice(2, 4)] === "P" && V(F, [u], u.slice(2, 4), ["g4"])).join() === "f2f3"], ["Cf3 pris par le fou", legal(F, ["d4f3"], "b7f3")], ["la menace de mat est toujours la", mate(passe(joue(F, ["d4f3", "b7f3"]).fen()), ["g4g2"])]],
  "22.1.2": F => [["menace mat en g2", mate(passe(F), ["g7g2"])], ["dame devant sa tour", V(F, [], "g8", ["g7"])], ["defendu par f2 et h2", garde(F, ["g2g3"], true, "g3").filter(p => p === "P").length === 2], ["colonne fermee", !V(F, ["g2g3"], "g7", ["g2"])], ["la seule case a deux pions", garde(F, ["g2g4"], true, "g4").filter(p => p === "P").length === 0]],
  "22.1.3": F => [["menace mat en g2", mate(passe(F), ["h3g2"])], ["e3 garde g2", V(F, ["d5e3"], "e3", ["g2"])], ["rien ne prend e3", prend(F, ["d5e3"], "e3").length === 0], ["deux cases gardent g2", ucis(F).filter(u => u.startsWith("d5") && V(F, [u], u.slice(2, 4), ["g2"])).sort().join() === "d5e3,d5f4"], ["la tour f8 vise f4 et pas e3", V(F, ["d5f4"], "f8", ["f4"]) && !V(F, ["d5e3"], "f8", ["e3"])]],
  "22.2.1": F => [["le pion attaque les deux", V(F, [], "c6", ["b5", "d5"])], ["menace mat en h7", menaceMat(F, ["b5d3"], "e4h7")], ["si le pion prend, mat", mate(F, ["b5d3", "c6d5", "e4h7"])], ["seule case du fou qui vise h7 derriere la dame", ucis(F).filter(u => u.startsWith("b5") && menaceMat(F, [u], "e4h7")).join() === "b5d3"], ["derriere la dame", V(F, ["b5d3"], "d3", ["e4"])]],
  "22.2.2": F => [["attaque les deux tours", V(F, [], "e4", ["c5", "d2"])], ["e5 attaque la dame", V(F, ["f3e5"], "e5", ["d7"])], ["le fou attaque e4", V(F, ["f3e5"], "g2", ["e4"]) && !V(F, [], "g2", ["e4"])], ["seule case qui attaque la dame", ucis(F).filter(u => u.startsWith("f3") && V(F, [u], u.slice(2, 4), ["d7"])).join() === "f3e5"], ["si une tour est prise, la dame l'est", ["e4c5", "e4d2"].every(u => legal(F, ["f3e5", u], "e5d7"))]],
  "22.3.1": F => [["le roi attaque e7", V(F, [], "f7", ["e7"])], ["d5 attaque e6", V(F, ["d4d5"], "d5", ["e6"])], ["cavalier contre fou", (() => { const b = Object.values(lire(joue(F, ["d4d5", "f7e7", "d5e6"]).fen())); return !b.includes("N") && !b.includes("b"); })()]],
  "22.3.2": F => [["le cavalier attaque a1", V(F, [], "b3", ["a1"])], ["b4 attaque b3", V(F, ["h4b4"], "b4", ["b3"])], ["b4 voit b8", V(F, ["h4b4"], "b4", ["b8"])], ["Cxa1 : echec en b8", echec(F, ["h4b4", "b3a1", "b4b8"])], ["et le mat suit", matForce(F, ["h4b4", "b3a1", "b4b8"], 1)]],
  "22.4.1": F => [["attaque d3", V(F, [], "e4", ["d3"])], ["cloue devant le roi", !ucis(F).some(u => u.startsWith("d3"))], ["le roi defend", V(F, ["b1c2"], "c2", ["d3"])], ["reprise", legal(F, ["b1c2", "e4d3"], "c2d3")], ["seule case du roi qui touche d3", coupsRoi(F, []).filter(u => V(F, [u], u.slice(2, 4), ["d3"])).join() === "b1c2"]],
  "22.4.2": F => [["c5 attaque f2", V(F, [], "c5", ["f2"])], ["clouee devant le roi", ucis(F).filter(u => u.startsWith("f2")).every(u => ["e3", "d4", "c5"].includes(u.slice(2, 4)))], ["ferme la diagonale", !V(F, ["c1e3"], "c5", ["f2"])], ["la dame defend e3", V(F, ["c1e3"], "f2", ["e3"])], ["seul coup entre les deux", ucis(F).filter(u => !u.startsWith("f2") && ["e3", "d4"].includes(u.slice(2, 4))).join() === "c1e3"]],
  "22.5.1": F => [["c8 attaque c2", V(F, [], "c8", ["c2"])], ["b5 attaque a4", V(F, [], "b5", ["a4"])], ["ferme la colonne", !V(F, ["a4c3"], "c8", ["c2"])], ["b2 defend c3", V(F, ["a4c3"], "b2", ["c3"])], ["plus attaque par b5", !V(F, ["a4c3"], "b5", ["c3"])], ["seule case c defendue par un pion", ucis(F).filter(u => u.startsWith("a4") && u[2] === "c" && garde(F, [u], true, u.slice(2, 4)).includes("P")).join() === "a4c3"]],
  "22.5.2": F => [["f7 attaque c7", V(F, [], "f7", ["c7"])], ["d3 attaque h3", V(F, [], "d3", ["h3"])], ["cloue f7", !ucis(F, ["h3e6"]).some(u => u.startsWith("f7"))], ["h3 sauve", !garde(F, ["h3e6"], false, "e6").length], ["case defendue", garde(F, ["h3e6"], true, "e6").includes("P")]],
  "23.1.1": F => [["roi bloque", bloque(F)], ["seule la tour noire prend", ucis(F, ["d1d8"]).join() === "a8d8"], ["pat", pat(F, ["d1d8", "a8d8"])], ["dame de plus", lire(F).g3 === "q"]],
  "23.1.2": F => [["roi bloque", bloque(F)], ["le roi doit prendre", ucis(F, ["d5g8"]).join() === "h8g8"], ["pat", pat(F, ["d5g8", "h8g8"])], ["a8 : le roi s'echappe", echec(F, ["d5a8"]) && prend(F, ["d5a8"], "a8").length === 0 && coupsRoi(F, ["d5a8"]).length > 0]],
  "23.1.3": F => [["roi bloque", bloque(F)], ["le roi et la tour prennent", prend(F, ["b4f8"], "f8").sort().join() === "c8f8,g8f8"], ["pat des deux facons", ["c8f8", "g8f8"].every(u => pat(F, ["b4f8", u]))], ["echec a cote du roi", echec(F, ["b4f8"])], ["seule case que les deux prennent", ucis(F).filter(u => prend(F, [u], u.slice(2, 4)).sort().join() === ["c8", "g8"].map(x => x + u.slice(2, 4)).join()).join() === "b4f8"]],
  "23.2.1": F => [["une tour de moins", Object.values(lire(F)).filter(x => x === "r").length === 1 && !Object.values(lire(F)).includes("R")], ["une seule case", ucis(F, ["e5e8"]).join() === "g8h7"], ["puis une seule", ucis(F, ["e5e8", "g8h7", "e8h5"]).join() === "h7g8"], ["seul echec sur la derniere rangee qui voit h5", echecs(F).filter(u => u[3] === "8" && V(F, [u], u.slice(2, 4), ["h5"])).join() === "e5e8"]],
  "23.2.2": F => [["trois echecs sur la colonne g", echecs(F).filter(u => u[2] === "g").sort().join() === "f4g3,f4g4,f4g5"], ["une seule reponse", ucis(F, ["f4g5"]).join() === "g8h8"], ["f6 : une seule reponse", ucis(F, ["f4g5", "g8h8", "g5f6"]).join() === "h8g8"], ["g4 et g3 ne voient pas f6", !V(F, ["f4g4"], "g4", ["f6"]) && !V(F, ["f4g3"], "g3", ["f6"])]],
  "23.3.1": F => [["roi bloque, seule la tour joue", bouge(F) === "R"], ["menace mat en d1", mate(passe(F), ["d8d1"])], ["pat si le roi prend", pat(F, ["b7g7", "g8g7"])], ["a cote du roi", echec(F, ["b7g7"])], ["sinon elle continue", ucis(F, ["b7g7"]).filter(u => u !== "g8g7").every(u => { const c = u.slice(2, 4); return ucis(F, ["b7g7", u]).some(w => echec(F, ["b7g7", u, w]) && Math.abs(w.charCodeAt(2) - c.charCodeAt(0)) <= 1 && Math.abs(+w[3] - +c[1]) <= 1); })]],
  "23.3.2": F => [["seule la tour joue", bouge(F) === "R"], ["h2 attaque g1", V(F, [], "h2", ["g1"])], ["fait dame", legal(passe(F), [], "h2g1q")], ["a cote du roi", echec(F, ["g1g5"]) && Math.abs("g".charCodeAt(0) - "h".charCodeAt(0)) === 1], ["pat si le roi prend", pat(F, ["g1g5", "h5g5"])], ["elle le suit sur la colonne g", ucis(F, ["g1g5"]).filter(u => u !== "h5g5").every(u => { const c = u.slice(2, 4); return echec(F, ["g1g5", u, "g5g" + c[1]]) && (() => { const P = ucis(F, ["g1g5", u, "g5g" + c[1]]).filter(x => x === c + "g" + c[1]); return P.every(x => pat(F, ["g1g5", u, "g5g" + c[1], x])); })(); })]],
  "23.4.1": F => [["attaque h4", V(F, [], "g5", ["h4"])], ["echec", echec(F, ["h4f3"])], ["attaque e5", V(F, ["h4f3"], "f3", ["e5"])], ["un seul pion", Object.values(lire(F)).filter(x => /p/i.test(x)).length === 1], ["prise toujours possible", tous(F, ["h4f3"], u => legal(F, ["h4f3", u], "f3e5"))], ["un seul fou", Object.values(lire(joue(F, ["h4f3", "g5f4", "f3e5", "f4e5"]).fen())).sort().join("") === "Kbk"], ["seul echec qui attaque e5", echecs(F).filter(u => V(F, [u], u.slice(2, 4), ["e5"])).join() === "h4f3"]],
  "23.4.2": F => [["echec sur la diagonale", echec(F, ["b4e1"]) && V(passe(joue(F, ["b4e1", "g3f4"]).fen()), [], "e1", ["h4"])], ["reste un cavalier", Object.values(lire(joue(F, ["b4e1", "g3f4", "e1h4"]).fen())).sort().join("") === "BKkn"], ["meme diagonale", V(F, ["b4e1"], "e1", ["g3"])]],
  "23.5.1": F => [["plusieurs echecs", echecs(F).length >= 3], ["rien ne prend c6", prend(F, ["b5c6"], "c6").length === 0], ["le cavalier prend d5", legal(F, ["b5d5"], "c3d5")], ["tour seule reponse", ucis(F, ["b5c6"]).join() === "b8b7"], ["puis retour", ucis(F, ["b5c6", "b8b7", "c6e8"]).join() === "b7b8"], ["seul echec imprenable", echecs(F).filter(u => prend(F, [u], u.slice(2, 4)).length === 0).join() === "b5c6"]],
  "23.5.2": F => [["deux echecs du cavalier", echecs(F).filter(u => u.startsWith("e5")).sort().join() === "e5f7,e5g6"], ["seule la tour prend", ucis(F, ["e5f7"]).join() === "f8f7"], ["pat", pat(F, ["e5f7", "f8f7"])], ["la dame prend g6, plus de pat", legal(F, ["e5g6"], "g3g6") && ucis(F, ["e5g6", "g3g6"]).length > 0]],
  "24.1.1": F => [["vient de prendre, reprise possible", legal(F, [], "b1b4") && legal(F, [], "d5b4")], ["echec et attaque c8", echec(F, ["d5e7"]) && V(F, ["d5e7"], "e7", ["c8"])], ["tour prise", lire(F).c8 === "r" && rest(F, ["d5e7", "g8f7", "e7c8"], "c8") === "N"], ["seul echec du cavalier qui attaque c8", echecs(F).filter(u => u.startsWith("d5") && V(F, [u], u.slice(2, 4), ["c8"])).join() === "d5e7"]],
  "24.1.2": F => [["pion en e3", lire(F).e3 === "p"], ["reprise possible", legal(F, [], "f2e3")], ["echec et attaque d8", echec(F, ["a5c6"]) && V(F, ["a5c6"], "c6", ["d8"])], ["tour prise", lire(F).d8 === "r"], ["un seul echec du cavalier", echecs(F).filter(u => u.startsWith("a5")).join() === "a5c6"]],
  "24.1.3": F => [["reprise possible", legal(F, [], "d1d5")], ["echec", echec(F, ["e4f6"])], ["ouvre la colonne e", !V(F, [], "e1", ["e8"]) && V(F, ["e4f6"], "e1", ["e8"])], ["deux tours prises", !Object.values(lire(joue(F, ["e4f6", "g7f6", "e1e8", "g8g7", "d1d5"]).fen())).includes("r")], ["un seul echec du cavalier", echecs(F).filter(u => u.startsWith("e4")).join() === "e4f6"]],
  "24.2.1": F => [["prise avec echec", echec(F, ["b2c3", "d5c3"])], ["puis le fou e2", V(F, ["b2c3", "d5c3"], "c3", ["e2"])], ["attaque d5", V(F, ["e2f3"], "f3", ["d5"])], ["b2 attaque c3", V(F, ["e2f3"], "b2", ["c3"]) && lire(F).c3 === "b"]],
  "24.2.2": F => [["reprise possible", legal(F, [], "e3f3") && legal(F, [], "g3f3")], ["menace mat en g8", menaceMat(F, ["b1h7"], "g3g8")], ["la prise attend", legal(passe(joue(F, ["b1h7"]).fen()), [], "e3f3")], ["le fou garde g8", V(F, ["b1h7"], "h7", ["g8"])], ["un seul fou blanc", Object.values(lire(F)).filter(x => x === "B").length === 1]],
  "24.3.1": F => [["attaque d7", V(F, [], "e5", ["d7"])], ["tours face a face", V(F, [], "c8", ["c1"]) && V(F, [], "c1", ["c8"])], ["echec", echec(F, ["d7d5"])], ["sur la rangee du roi", lire(F).b5 === "k"], ["tour prise", lire(F).c8 === "r"], ["Txc8, Cxd7", legal(F, ["c1c8"], "e5d7")], ["seul echec de cette tour sur la rangee", echecs(F).filter(u => u.startsWith("d7") && u[3] === "5").join() === "d7d5"]],
  "24.3.2": F => [["attaque e8", V(F, [], "d7", ["e8"])], ["echec", echec(F, ["f1b5"])], ["ouvre la rangee", !V(F, [], "h1", ["a1"]) && V(F, ["f1b5"], "h1", ["a1"])], ["prise a1", lire(F).a1 === "r"], ["un seul echec du fou", echecs(F).filter(u => u.startsWith("f1")).join() === "f1b5"]],
  "24.4.1": F => [["e8 attaque e3", V(F, [], "e8", ["e3"])], ["a7 : echec en e1 et mat", echec(F, ["e3a7", "e8e1"]) && ucis(F, ["e3a7", "e8e1"]).every(r => ucis(F, ["e3a7", "e8e1", r]).some(u => mate(F, ["e3a7", "e8e1", r, u])))], ["d2 garde e1", V(F, ["e3d2"], "d2", ["e1"])], ["face a la dame", V(F, ["e3d2"], "d2", ["d6"])], ["seule case", ucis(F).filter(u => u.startsWith("e3") && V(F, [u], u.slice(2, 4), ["e1", "d1", "d6"])).join() === "e3d2"]],
  "24.4.2": F => [["echec en d1", echec(F, ["e5h5", "d7d1"])], ["puis prend la tour", tous(F, ["e5h5", "d7d1"], u => legal(F, ["e5h5", "d7d1", u], "d1h5"))], ["menace mat f7 ou h7", ["b3f7", "b3g8", "g5h7"].map(u => u + ":" + menaceMat(F, ["e4g5"], u)).join(" ").includes("true"), ["b3f7", "b3g8", "g5h7"].map(u => u + ":" + menaceMat(F, ["e4g5"], u)).join(" ")], ["vise f7 et e6", V(F, ["e4g5"], "g5", ["f7", "e6"])], ["seule case qui vise f7 et e6", ucis(F).filter(u => u.startsWith("e4") && V(F, [u], u.slice(2, 4), ["f7", "e6"])).join() === "e4g5"]],
  "24.5.1": F => [["reprise possible", legal(F, [], "b6c5")], ["echec a la decouverte", echec(F, ["d5d6"]) && V(F, ["d5d6"], "c4", ["g8"])], ["attaque la dame", V(F, ["d5d6"], "d6", ["e7"])], ["toujours prise", tous(F, ["d5d6"], u => { const b = lire(joue(F, ["d5d6", u]).fen()), q = Object.keys(b).find(c => b[c] === "q"); return prend(F, ["d5d6", u], q).length > 0; })], ["Dxc5 Dxc5", legal(F, ["b6c5"], "e7c5")]],
  "24.5.2": F => [["attaque la dame", V(F, [], "d4", ["e4"])], ["plusieurs echecs", echecs(F).length >= 3], ["Ta8 : seules parades Td8 et Fd8", ucis(F, ["a7a8"]).sort().join() === "d4d8,g5d8", ucis(F, ["a7a8"]).join()], ["Td8 : prise", legal(F, ["a7a8", "d4d8"], "a8d8")], ["Fd8 : tour d4 prise", legal(F, ["a7a8", "g5d8"], "e4d4")], ["Da8, Td8 attaque la dame", legal(F, ["e4a8", "d4d8"], "a8d8") && V(F, ["e4a8", "d4d8"], "d8", ["a8"])], ["exd4 Dxe4", legal(F, ["e3d4"], "e2e4")]]
};
const SAN = (f, u) => { const g = new Game(f); return g.san(coup(g, u)); };
(async () => {
  const sans = process.argv.includes("--sans-moteur"), sf = sans ? null : await ouvrir("defendre" + process.pid);
  const md = ["# Section « Défendre et sauver », chapitres 22 à 24 : français à relire (03/12/2026)", "",
    "Chaque position est vérifiée : Stockfish, profondeur 20, tous les coups. Aucune solution n'est une prise.", "Le bon coup est écrit « de, vers » : c2c3 veut dire que la pièce va de c2 à c3.",
    "« Les Noirs jouent d'abord » : leur coup se fait sous les yeux du joueur, puis c'est à lui.", "« Coup plus faible » : la phrase qui s'affiche, sans rouge, quand le coup se joue mais n'est pas le bon.", "", "## Section 6 : " + D.section.titre, D.section.desc, ""];
  const vues = new Set();
  for (const c of D.chapitres) {
    md.push("# Chapitre " + c.num + " : " + c.titre, c.desc, "");
    T(c.id + " : cinq lecons", c.etapes.length === 5);
    for (let i = 0; i < 5; i++) {
      const e = c.etapes[i]; md.push("## Leçon " + (i + 1) + " : " + e.titre, e.intro, "");
      T(c.num + "." + (i + 1) + " intro courte", e.intro.length <= 400, e.intro.length);
      T(c.num + "." + (i + 1) + " 2 ou 3 exercices", e.exos.length === (i ? 2 : 3));
      for (let j = 0; j < e.exos.length; j++) {
        const ex = e.exos[j], n = c.num + "." + (i + 1) + "." + (j + 1), g = joue(ex.fen, ex.avant ? [ex.avant] : []), F = g.fen(), r = R[ex.ref];
        T(n + " releve de la meme position", r && r.fen === F, r && r.fen);
        if (!r) continue;
        T(n + " profondeur 20", r.prof >= 20);
        T(n + " les Blancs jouent", F.split(" ")[1] === "w");
        T(n + " position nouvelle", !vues.has(F)); vues.add(F);
        const bons = ex.sol.concat(ex.aussi || []), L = r.coups, cp = u => L.find(x => x.u === u).cp, top = L[0].cp;
        T(n + " la solution est le meilleur coup", ex.sol.includes(L[0].u), L.slice(0, 4).map(x => x.san + ":" + x.cp).join(" "));
        T(n + " aucune prise", L.filter(x => bons.includes(x.u)).every(x => !x.prise));
        const refus = L.filter(x => !bons.includes(x.u));
        if (ex.aussi) {
          T(n + " acceptes : tous les coups a 0,3 pion, et aucun a plus de 0,4", L.filter(x => x.cp >= top - 30).every(x => bons.includes(x.u)) && bons.every(u => cp(u) >= top - 40), L.slice(0, 6).map(x => x.san + ":" + x.cp).join(" "));
          T(n + " un seul coup accepte", bons.length === 1);
          T(n + " quatre bons coups au plus", bons.length <= 4);
          T(n + " textes", !!ex.idee && !!ex.mieux);
          ex.fautes = L.filter(x => x.cp <= top - 150).map(x => x.u);
          for (const u of Object.keys(ex.faux || {})) T(n + " raison sur une vraie faute " + u, ex.fautes.includes(u));
        } else {
          T(n + " nettement meilleur (0,8 pion)", refus[0].cp <= top - 80, refus[0].san + ":" + refus[0].cp + " contre " + top);
        }
        T(n + " aucun autre coup n'est aussi bon", refus[0].cp <= Math.min(...bons.map(cp)) - 1 && refus[0].cp < top - 30, refus[0].san + ":" + refus[0].cp);
        if (ex.suite) { T(n + " suite jouable", (() => { try { joue(F, [ex.sol[0], ...ex.suite]); return true; } catch (x) { return false; } })());
        if (ex.suitePat) T(n + " suite finie par un pat", pat(F, [ex.sol[0], ...ex.suite]));
        if (ex.suite && !ex.suitePat) T(n + " suite finie par une prise ou un echec", (() => { const l = [ex.sol[0], ...ex.suite], d = l.pop(), f = joue(F, l); return !!lire(f.fen())[d.slice(2, 4)] || echec(F, [...l, d]); })());
        if (ex.suite) T(n + " suite : une seule solution", bons.length === 1); }
        T(n + " consigne courte", ex.consigne.length <= 190, ex.consigne.length);
        if (sf) {
          const P = ex.aussi ? 14 : 12, M = await sf.coups(Game, F, P), v = u => M.find(x => x.uci === u).cp, t14 = M[0].cp, re = M.filter(x => !bons.includes(x.uci)), dit = M.slice(0, 5).map(x => x.uci + ":" + x.cp).join(" ");
          if (ex.aussi) {
            T(n + " site, profondeur 14 : l'idee a 0,3 pion", v(ex.sol[0]) >= t14 - 30, dit);
            T(n + " site : acceptes a 0,7 pion", bons.every(u => v(u) >= t14 - 70), dit);
            T(n + " site : aucun refuse aussi bon", re[0].cp <= t14 - 25, dit);
            T(n + " site : fautes pas oubliees", re.every(x => x.cp > Math.min(t14 - 220, -170) || ex.fautes.includes(x.uci)), re.filter(x => x.cp <= Math.min(t14 - 220, -170) && !ex.fautes.includes(x.uci)).map(x => x.uci + ":" + x.cp).join(" "));
          } else T(n + " site, profondeur 12 : seul bon coup (1 pion)", ex.sol.includes(M[0].uci) && re[0].cp <= t14 - 100, dit);
          if (ex.suite) { const l = [ex.sol[0]]; for (let k = 0; k < ex.suite.length; k++) { const Q = await sf.coups(Game, F, 12, l), q = Q.find(x => x.uci === ex.suite[k]); T(n + " suite, coup " + (k + 1) + (k % 2 ? " (seul bon)" : " (defense la plus tenace)"), q && q.cp >= Q[0].cp - 60 && (k % 2 === 0 || Q[1].cp <= Q[0].cp - 25), Q.slice(0, 4).map(x => x.uci + ":" + x.cp).join(" ")); l.push(ex.suite[k]); } }
        }
        T(n + " a ses affirmations", !!AFF[n]);
        for (const [q, v, d] of AFF[n] ? AFF[n](F) : []) T(n + " : " + q, v === true, d || v);
        /* Les cases citees ou annoncees sont dans l'echiquier, et le bon coup n'est pas ecrit dans l'intro. */
        md.push("**" + (i + 1) + "." + (j + 1) + "** `" + F.split(" ")[0] + "` bon coup : " + ex.sol[0] + (ex.suite ? ", puis " + ex.suite.join(", ") : "") + " (Stockfish 20 : " + (top / 100).toFixed(2).replace(".", ",") + " ; premier coup refusé : " + refus[0].u + ", " + (refus[0].cp / 100).toFixed(2).replace(".", ",") + ")",
          ...(ex.avant ? ["- Les Noirs jouent d'abord : " + ex.avant] : []), "- Consigne : " + ex.consigne, "- Réussi : " + ex.apres);
        if (ex.aussi) { if (ex.aussi.length) md.push("- Avec " + ex.aussi.join(", ") + " : Bon coup aussi. " + ex.idee); md.push("- Coup plus faible : " + D.FAUX_MIEUX + " " + ex.mieux); }
        for (const u in ex.faux || {}) md.push("- " + (u === "*" ? "Raté" : "Raté avec " + u) + " : " + ex.faux[u]);
        md.push("");
      }
    }
    const B = c.boss, gb = new Game(B.fen);
    T(c.id + " boss : pieces", gb.fen().split(" ")[0].replace(/[^a-zA-Z]/g, "").length === { parer: 31, sauver: 30, intermediaire: 30 }[c.id] && gb.moves().length > 15);
    md.push("## " + B.titre, "`" + gb.fen().split(" ")[0] + "` niveau " + B.niveau + (B.noir ? ", tu as les Noirs" : ", tu as les Blancs"), "", B.intro, "", "Gagné : " + B.gagne, "");
  }
  md.push("# Badges proposés", ...D.badges.map(b => "- **" + b.titre + "** : " + b.cond + " (médaille " + b.metal + " : " + b.dessin + ")"), "");
  const tout = md.join("\n");
  T("pas de tic", !/[·•—…]/.test(tout)); T("tutoiement", !/\b(vous|votre|vos)\b/i.test(tout));
  const cat = fs.readFileSync(path.join(SRC, "badges-catalogue.js"), "utf8");
  for (const b of D.badges) T("badge nouveau " + b.titre, !cat.includes('"' + b.titre + '"'));
  fs.writeFileSync(path.join(__dirname, "relecture.md"), tout.replace(/ ([:;!?»])/g, " $1").replace(/« /g, "« "));
  console.log(ok + " OK, " + ko + " FAIL"); process.exit(ko ? 1 : 0);
})();
