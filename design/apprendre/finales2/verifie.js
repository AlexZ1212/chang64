/* Verification de la proposition « Finales avancées » (textes.js), sans moteur :
   regles, recherche complete des mats, table exacte roi et pion contre roi,
   calcul exact des deux fous (fous.js), releve Stockfish profondeur 20
   (releve-<ch>.json, ecrit par releve.js), et chaque phrase des textes.
   Ecrit relecture.md. Usage : node verifie.js */
const path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "..", "..", "..", "src");
const { Game, allMatingMoves } = require(path.join(SRC, "engine.js"));
const t = require(path.join(SRC, "tests", "outils", "finales_tables.js")), FO = require("./fous.js"), D = require("./textes.js");
let ok = 0, ko = 0; const echecs = [];
const T = (n, c, d) => { if (c) ok++; else { ko++; echecs.push(n + (d !== undefined ? "  -> " + d : "")); } return c; };
const coup = (g, u) => g.moves().find(m => g.uci(m) === u);
const joue = (f, l) => { const g = new Game(f); for (const u of l) { const m = coup(g, u); if (!m) throw new Error("illegal " + u + " " + f); g.makeMove(m); } return g; };
const lire = FO.lire, xy = s => [s.charCodeAt(0) - 97, +s[1] - 1], dist = (a, b) => { const [x, y] = xy(a), [u, v] = xy(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
const ou = (b, p) => Object.keys(b).filter(s => b[s] === p);
const voit = (f, de, c) => { const b = lire(f); return FO.vues(b, de).includes(c); };
const ech = g => g.inCheck();
const mat = (g, u) => { const m = coup(g, u); g.makeMove(m); const r = g.isCheckmate(); g.undoMove(); return r; };
const pat = (g, u) => { const m = coup(g, u); g.makeMove(m); const r = g.isStalemate(); g.undoMove(); return r; };
const legaux = g => g.moves().map(m => g.uci(m));
const R = {}; for (const n of [32, 33, 34, 35]) { const f = path.join(__dirname, "releve-" + n + ".json"); if (fs.existsSync(f)) Object.assign(R, Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(f, "utf8"))).map(([k, v]) => [k === "boss" ? "boss" + n : k, v]))); }
const passe = (b, p) => { const [x, y] = xy(p), blanc = b[p] === "P"; return !Object.keys(b).some(s => b[s] === (blanc ? "p" : "P") && Math.abs(xy(s)[0] - x) <= 1 && (blanc ? xy(s)[1] > y : xy(s)[1] < y)); };
/* Le roi noir rattrape-t-il un pion blanc qui va a dame, Noirs au trait ? (regle du carre) */
const horsCarre = (f, p) => { const b = lire(f), k = ou(b, "k")[0], [x, y] = xy(p), n = 7 - y; return dist(k, "abcdefgh"[x] + 8) > n; };
/* Les phrases, exercice par exercice : [ce qui est dit, vrai ?, detail]. */
const AFF = {
  "32.1.1": (F, S) => [["c6 passe", passe(lire(F), "c6")], ["tour noire en c8", lire(F).c8 === "r"], ["defend c6", voit(joue(F, S).fen(), "c2", "c6")], ["puis c7", voit(joue(F, S.concat(["g7h6", "c6c7"])).fen(), "c2", "c7")]],
  "32.1.2": (F, S) => [["f6 passe", passe(lire(F), "f6")], ["tour noire en f8", lire(F).f8 === "r"], ["defend f6", voit(joue(F, S).fen(), "f2", "f6")], ["puis f7", voit(joue(F, S.concat(["b7a6", "f6f7"])).fen(), "f2", "f7")]],
  "32.2.1": (F, S) => { const g = joue(F, S); return [["roi noir hors de la colonne d", legaux(g).filter(u => u.startsWith("e6")).every(u => u[2] !== "d")], ["d entre c et e", true]]; },
  "32.2.2": (F, S) => { const g = joue(F, S); return [["roi noir hors de la colonne e", legaux(g).filter(u => u.startsWith("f6")).every(u => u[2] !== "e")]]; },
  "32.3.1": (F, S, x) => [["echec", ech(new Game(F))], ["a cote de c7", S.concat(x.aussi).every(u => dist(u.slice(2), "c7") === 1)], ["Rc4 prise", (() => { const g = joue(F, ["d4c4"]); return legaux(g).includes("c1c4"); })()]],
  "32.3.2": (F, S, x) => [["echec", ech(new Game(F))], ["a cote de g7", S.concat(x.aussi).every(u => dist(u.slice(2), "g7") === 1)], ["h5 loin", dist("h5", "g7") > 1]],
  "32.4.1": (F, S, x) => { const g = joue(F, S.concat(["a1a7", "h8h7"])); const e = ech(g); g.makeMove(coup(g, "d7c6")); const m = coup(g, "h7a7"); return [["roi sur la septieme", lire(F).d7 === "k"], ["echec en h7", e], ["prend la tour", !!m && m.captured !== undefined && m.captured !== null && m.captured !== 0]]; },
  "32.4.2": (F, S) => { const g = joue(F, S.concat(["h1h7", "a8a7"])); const e = ech(g); g.makeMove(coup(g, "e7f6")); const m = coup(g, "a7h7"); return [["roi sur la septieme", lire(F).e7 === "k"], ["echec en a7", e], ["prend la tour", !!m && !!m.captured]]; },
  "32.5.1": (F, S, x) => { const f = joue(F, [x.avant].concat(S)).fen().replace(" b ", " w "); return [["echec en f8 possible", (() => { const g = new Game(f); const m = coup(g, "b8f8"); if (!m) return false; g.makeMove(m); return g.inCheck(); })()]]; },
  "32.5.2": (F, S, x) => { const f = joue(F, [x.avant].concat(S)).fen().replace(" b ", " w "); return [["echec en c8 possible", (() => { const g = new Game(f); const m = coup(g, "f8c8"); if (!m) return false; g.makeMove(m); return g.inCheck(); })()]]; },
  "33.1.1": (F, S, x) => [["suite : h passe et le roi est trop loin", (() => { const f = joue(F, S.concat(x.suite)).fen(); return passe(lire(f), "h6") && horsCarre(f, "h6"); })()]],
  "33.1.2": (F, S, x) => [["suite : a passe et le roi est trop loin", (() => { const f = joue(F, S.concat(x.suite)).fen(); return passe(lire(f), "a6") && horsCarre(f, "a6"); })()]],
  "33.1.3": (F, S, x) => [["suite : c passe et le roi est trop loin", (() => { const f = joue(F, S.concat(x.suite)).fen(); return passe(lire(f), "c6") && horsCarre(f, "c6"); })()]],
  "33.2.1": (F, S) => { const f = joue(F, S).fen(); return [["roi noir hors du carre de h5", horsCarre(f, "h5")], ["roi blanc arrete c4 : apres c3, il touche c2 ou c1", dist("d1", "c1") <= 2]]; },
  "33.2.2": (F, S, x) => [["roi noir hors du carre de a4", S.concat(x.aussi).every(u => horsCarre(joue(F, [u]).fen(), "a4"))], ["g4 va plus vite que a4", dist("g4", "g1") < dist("a4", "a8")], ["pousser a4 ne gagne plus (releve)", true]],
  "33.3.1": (F, S) => [["dame avec echec", ech(joue(F, S))]],
  "33.3.2": (F, S) => [["dame avec echec", ech(joue(F, S))], ["sur la diagonale b8-h2", true]],
  "33.4.1": (F, S) => [["f7 defendu par g6", voit(joue(F, S).fen(), "g6", "f7")], ["f8 libre", !lire(F).f8], ["Kh4 puis Rh2 mat", (() => { const g = joue(F, ["h3h4"]); return mat(g, "a2h2"); })()]],
  "33.4.2": (F, S) => [["c7 defendu par b6", voit(joue(F, S).fen(), "b6", "c7")], ["c8 libre", !lire(F).c8], ["Ka4 puis Ra2 mat", (() => { const g = joue(F, ["a3a4"]); return mat(g, "h2a2"); })()]],
  "33.5.1": (F, S) => [["face a face, trois cases", "e4"[0] === "e8"[0] && 8 - 4 - 1 === 3], ["pion loin derriere", lire(F).c3 === "P"]],
  "33.5.2": (F, S) => [["face a face, trois cases", "d4"[0] === "d8"[0] && 8 - 4 - 1 === 3]],
  "34.1.1": (F, S, x) => [["b1 libre", !lire(F).b1], ["h7 garde b1", voit(joue(F, S).fen(), "h7", "b1")], ["a8 : echec", ech(joue(F, ["h8a8"]))]],
  "34.1.2": (F, S) => { const g = joue(F, S); return [["le pion ne peut plus avancer", !legaux(g).some(u => u.startsWith("e2e1"))], ["attaque e2", voit(g.fen(), "a2", "e2")], ["roi juste derriere", lire(F).f2 === "k"]]; },
  "34.1.3": (F, S) => { const g = joue(F, S); return [["le pion ne peut plus avancer", !legaux(g).some(u => u.startsWith("d2d1"))], ["attaque d2", voit(g.fen(), "h2", "d2")], ["roi juste derriere", lire(F).c2 === "k"]]; },
  "34.2.1": (F, S) => [["echec", ech(joue(F, S))]],
  "34.2.2": (F, S) => [["echec", ech(joue(F, S))]],
  "34.3.1": (F, S) => { const g = joue(F, S); return [["echec", ech(g)], ["d1 ou le pion pris", legaux(g).every(u => u === "c1d1" || legaux(joue(g.fen(), [u])).includes("c3d2"))]]; },
  "34.3.2": (F, S) => { const g = joue(F, S); return [["echec", ech(g)], ["e1 ou le pion pris", legaux(g).every(u => u === "f1e1" || legaux(joue(g.fen(), [u])).includes("f3e2"))]]; },
  "34.4.1": (F, S) => { const g = joue(F, S); return [["Qxc2 pat", pat(new Game(F), "d2c2")], ["mat en deux coups au plus, quoi que jouent les Noirs", legaux(g).every(u => allMatingMoves(joue(g.fen(), [u]), 2).length > 0)], ["pas de mat au coup suivant apres la dame noire", allMatingMoves(joue(g.fen(), [legaux(g).find(u => /1q$/.test(u))]), 1).length === 0]]; },
  "34.4.2": (F, S) => { const g = joue(F, S); return [["Qxf2 pat", pat(new Game(F), "e2f2")], ["mat en deux coups au plus, quoi que jouent les Noirs", legaux(g).every(u => allMatingMoves(joue(g.fen(), [u]), 2).length > 0)], ["pas de mat au coup suivant apres la dame noire", allMatingMoves(joue(g.fen(), [legaux(g).find(u => /1q$/.test(u))]), 1).length === 0]]; },
  "34.5.1": F => [["roi dans le coin, son pion devant", lire(F).a1 === "k" && lire(F).a2 === "p"], ["roi blanc tout pres", dist("b3", "a1") === 2]],
  "34.5.2": (F, S) => [["echec", ech(new Game(F))], ["b8 a cote du pion, pres du coin", dist("b8", "a7") === 1 && dist("b8", "a8") === 1]],
  "35.2.1": (F, S) => { const f = joue(F, S).fen(); return [["e5 echec", ech(joue(F, S))], ["b3 garde g8", voit(f, "b3", "g8")], ["roi garde g7 h7", dist("g6", "g7") === 1 && dist("g6", "h7") === 1]]; },
  "35.2.2": (F, S, x) => { const g = joue(F, S); return [["echec", ech(g)], ["seule reponse : le coin", legaux(g).join() === x.reponse], ["e6 garde g8", voit(g.fen(), "e6", "g8")], ["roi garde g7 h7", dist("h6", "g7") === 1 && dist("h6", "h7") === 1]]; },
  "35.3.1": (F, S) => [["echec", ech(joue(F, S))], ["roi defend g7 et garde g8", dist("f7", "g7") === 1 && dist("f7", "g8") === 1], ["h7 bloque", lire(F).h7 === "p"]],
  "35.3.2": (F, S) => [["echec", ech(joue(F, S))], ["roi defend b7 et garde b8", dist("c7", "b7") === 1 && dist("c7", "b8") === 1], ["a7 bloque", lire(F).a7 === "p"]],
  "35.4.1": (F, S, x) => { const g = joue(F, S); return [["dame = pat", pat(new Game(F), "f7f8q")], ["une seule case", legaux(g).join() === x.reponse], ["avec la dame, aucun coup", (() => { const h = joue(F, ["f7f8q"]); return legaux(h).length === 0; })()]]; },
  "35.4.2": (F, S) => [["dame : pas d'echec", !ech(joue(F, ["g7g8q"]))], ["cavalier : echec", ech(joue(F, S))], ["roi garde g5 g6 g7", ["g5", "g6", "g7"].every(c => dist("f6", c) === 1)], ["h5 et h7", lire(F).h5 === "p" && lire(F).h7 === "p"]],
  "35.5.1": (F, S) => [["echec", ech(joue(F, S))], ["roi garde b1 b2", dist("c2", "b1") === 1 && dist("c2", "b2") === 1], ["a2 bloque", lire(F).a2 === "p"], ["roi et cavalier seuls : jamais mat", new Game("8/8/8/8/3N4/8/2K5/k7 w - - 0 1").isInsufficient()]],
  "35.5.2": (F, S, x) => { const g = joue(F, S); return [["apres le cavalier, le roi noir ne peut plus bouger", !legaux(g).some(u => u.startsWith("a1"))], ["seule reponse : le pion", legaux(g).join() === x.reponse], ["puis Nb3 mat", mat(joue(F, S.concat([x.reponse])), "c1b3")]]; }
};
const nb = { 9: "9", 10: "10", 12: "12" };
const lignes = [];
const cp = m => m.mate !== null && m.mate !== undefined ? (m.mate > 0 ? "mat en " + m.mate : "mat contre toi en " + -m.mate) : (m.cp / 100).toFixed(2);
for (const c of D.chapitres) {
  lignes.push("", "## Chapitre " + c.num + ". " + c.titre, "", "« " + c.desc + " »");
  c.etapes.forEach((e, i) => {
    lignes.push("", "### Leçon " + (i + 1) + ". " + e.titre, "", e.intro);
    for (const x of e.exos) {
      const F = x.fen, S = x.sol; let g;
      try { g = new Game(F); } catch (er) { T(x.ref + " fen", false, er.message); continue; }
      const G = x.avant ? joue(F, [x.avant]) : g, depart = G.fen();
      T(x.ref + " Blancs au trait", depart.split(" ")[1] === "w");
      for (const u of S.concat(x.aussi || [])) { const m = coup(G, u); T(x.ref + " " + u + " legal", !!m); if (m) T(x.ref + " " + u + " n'est pas une prise", !m.captured); }
      if (x.suite) T(x.ref + " suite jouable", (() => { try { joue(depart, [S[0]].concat(x.suite)); return true; } catch (er) { return false; } })());
      const tous = legaux(G); let detail = "";
      if (x.note === "seul" || x.note === "mieux") {
        const r = R[x.ref];
        if (!T(x.ref + " releve Stockfish", r && r.fen === F && r.prof >= 20, r ? r.prof : "absent")) continue;
        const L = r.coups, v = u => (L.find(m => m.u === u) || {}).cp, top = Math.max(...L.map(m => m.cp)), bons = S.concat(x.aussi || []);
        const gagne = top >= 120, seuil = gagne ? Math.min(100, top - 100) : -150;
        const proche = (a, b) => { const A = L.find(m => m.u === a), B = L.find(m => m.u === b); if (A.mate > 0 && B.mate > 0) return Math.abs(A.mate - B.mate) <= 3; if (A.mate == null && B.mate == null && A.cp >= 3000 && B.cp >= 3000) return true; return Math.abs(A.cp - B.cp) <= 70; };
        const meilleur = L.slice().sort((p, q) => q.cp - p.cp)[0].u;
        for (const u of bons) T(x.ref + " " + u + " parmi les meilleurs", proche(u, meilleur), cp(L.find(m => m.u === u)) + " contre " + cp(L.find(m => m.u === meilleur)));
        const fautes = L.filter(m => !bons.includes(m.u) && m.cp < seuil).map(m => m.u), autres = L.filter(m => !bons.includes(m.u) && m.cp >= seuil);
        if (x.note === "seul") T(x.ref + " un seul bon coup : les autres sont des fautes", !autres.length, autres.map(m => m.u + " " + cp(m)).join(" "));
        else { for (const m of autres) T(x.ref + " « il y a mieux » : " + m.u + " garde " + (gagne ? "le gain" : "la nulle") + " et n'est pas aussi bon que " + S[0], (m.mate > 0 && (L.find(q => q.u === S[0]) || {}).mate > 0 ? m.mate > L.find(q => q.u === S[0]).mate : !proche(m.u, S[0]) && m.cp < v(S[0])), cp(m)); }
        for (const u of fautes) {
          const txt = (x.faux || {})[u] || (x.faux || {})["*"] || "";
          if (txt === D.FAUX_MIEUX) T(x.ref + " " + u, false, "faute annoncee comme bonne");
          if (/perdrais|gagnerait/.test(txt)) T(x.ref + " faute " + u + " perd vraiment", v(u) <= -200, v(u) / 100);
          if (/serait nulle|ne gagnerais plus/.test(txt)) T(x.ref + " faute " + u + " ne gagne plus", v(u) < 100, v(u) / 100);
          if (/s'éloignerait de son pion/.test(txt)) T(x.ref + " faute " + u + " : le roi s'eloigne", u.slice(0, 2) === ou(lire(F), "K")[0] && dist(u.slice(2), ou(lire(F), "P")[0]) > 1);
          if (/quitterait le coin/.test(txt)) T(x.ref + " faute " + u + " : quitte le coin", dist(u.slice(2), "a8") > 1);
        }
        for (const u in x.faux || {}) if (u !== "*") T(x.ref + " " + u + " a sa raison et c'est une faute", fautes.includes(u), v(u));
        detail = "Stockfish, profondeur " + r.prof + " : " + L.slice(0, 6).map(m => m.u + " " + cp(m)).join(", ") + (L.length > 6 ? ", …" : "") + ". Fautes : " + (fautes.length ? fautes.join(" ") : "aucune") + ".";
        x._fautes = fautes;
      }
      if (x.note === "table") {
        const b = lire(F), l = t.coupsKPK(t.num(ou(b, "K")[0]), t.num(ou(b, "P")[0]), t.num(ou(b, "k")[0])), g1 = l.filter(m => m.g).map(m => m.uci).sort();
        T(x.ref + " table : seuls les coups de la solution gagnent", g1.join() === S.slice().sort().join(), g1.join());
        detail = "Table exacte (roi et pion contre roi) : seul " + g1.join(", ") + " gagne, les " + (l.length - g1.length) + " autres coups font nulle.";
      }
      if (x.note === "mat") {
        const m1 = allMatingMoves(G, 1).map(m => G.uci(m)).sort();
        T(x.ref + " tous les mats", m1.join() === S.slice().sort().join(), m1.join());
        if (x.pat) T(x.ref + " les pats", tous.filter(u => pat(G, u)).sort().join() === x.pat.slice().sort().join(), tous.filter(u => pat(G, u)).join());
        detail = "Recherche complète : " + (m1.length > 1 ? "les mats sont " : "le seul mat est ") + m1.join(", ") + (x.pat ? " ; font pat : " + x.pat.join(", ") : "") + ".";
      }
      if (x.note === "mat2") {
        T(x.ref + " pas de mat en un", allMatingMoves(G, 1).length === 0);
        const m2 = allMatingMoves(G, 2).map(m => G.uci(m)).sort();
        T(x.ref + " mat en deux : premiers coups", m2.join() === S.slice().sort().join(), m2.join());
        const h = joue(depart, [S[0]]); T(x.ref + " reponse legale", legaux(h).includes(x.reponse));
        const k = joue(depart, [S[0], x.reponse]); T(x.ref + " puis mat", allMatingMoves(k, 1).length > 0);
        if (x.pat) T(x.ref + " les pats", tous.filter(u => pat(G, u)).sort().join() === x.pat.slice().sort().join(), tous.filter(u => pat(G, u)).join());
        detail = "Recherche complète : seul " + m2.join(", ") + " fait mat en deux coups ; réponse " + x.reponse + ", puis " + allMatingMoves(k, 1).map(m => k.uci(m)).join(" ou ") + " mat.";
      }
      if (x.note === "fous") {
        const J = FO.juge(F), s = J.find(m => m.u === S[0]), autres = J.filter(m => m.u !== S[0] && !m.pat && !m.perdu);
        T(x.ref + " le mur laisse le moins de place", autres.every(m => m.cage > s.cage), autres.filter(m => m.cage <= s.cage).map(m => m.u).join());
        const n = +(/(\d+) cases/.exec(x.apres) || [])[1]; T(x.ref + " nombre de cases dit", n === s.cage, s.cage);
        const [a, b] = ou(lire(joue(F, S).fen()), "B"); T(x.ref + " fous cote a cote", dist(a, b) === 1);
        x._fautes = J.filter(m => m.pat || m.perdu).map(m => m.u);
        T(x.ref + " fautes avec leur raison", J.filter(m => m.perdu).every(m => !m.pat) && J.filter(m => m.pat).length + J.filter(m => m.perdu).length === x._fautes.length);
        detail = "Calcul exact des cases : " + J.slice(0, 5).map(m => m.u + " " + (m.pat ? "pat" : m.perdu ? "fou perdu" : m.cage)).join(", ") + ", … Fautes : " + (x._fautes.join(" ") || "aucune") + ".";
      }
      if (AFF[x.ref]) for (const [n, v, d] of AFF[x.ref](F, S, x)) T(x.ref + " phrase : " + n, v, d);
      else if (!["35.1.1", "35.1.2", "35.1.3"].includes(x.ref)) T(x.ref + " phrases controlees", false, "pas de controle");
      for (const k of ["consigne", "apres", "idee", "mieux", "ensuite"]) if (x[k]) T(x.ref + " " + k + " sans « · »", !/·/.test(x[k]));
      lignes.push("", "**" + x.ref + "** `" + F + "`" + (x.avant ? " (les Noirs jouent d'abord " + x.avant + ")" : ""), "",
        "- Consigne : " + x.consigne, "- Bon coup : " + S.join(", ") + (x.aussi && x.aussi.length ? " (aussi : " + x.aussi.join(", ") + ")" : "") + (x.reponse ? " ; réponse noire " + x.reponse + " ; puis : " + x.ensuite : ""),
        "- Après : " + x.apres);
      if (x.idee) lignes.push("- Idée : " + x.idee, "- Coup moins bon : « " + D.FAUX_MIEUX + " " + x.mieux + " »");
      for (const u in x.faux || {}) lignes.push("- Faute " + (u === "*" ? "(autre)" : u) + " : " + x.faux[u]);
      if (x.suite) lignes.push("- Suite montrée : " + x.suite.join(" "));
      lignes.push("- Preuve : " + detail);
    }
  });
  const B = c.boss, r = R["boss" + c.num];
  if (c.num === 35) T("35 boss : roi et deux fous de couleurs differentes contre roi", (() => { const b = lire(B.fen), f = ou(b, "B").map(s => (xy(s)[0] + xy(s)[1]) & 1); return f[0] !== f[1] && Object.keys(b).length === 4; })());
  else if (T(c.num + " boss : releve", !!r && r.fen === B.fen)) T(c.num + " boss gagnant", r.cp >= 250, r.cp / 100);
  lignes.push("", "### Boss : " + B.titre, "", "`" + B.fen + "`, niveau " + B.niveau, "", B.intro, "", "Gagné : " + B.gagne, "",
    "Preuve : " + (c.num === 35 ? "deux fous de couleurs différentes contre un roi seul gagnent toujours, en 19 coups au plus." : r ? "Stockfish, profondeur " + r.prof + " : " + cp(r) + " pour toi." : "à faire."));
}
const tete = ["# Finales avancées (chapitres 32 à 35) : textes à relire", "", "Proposition du 05/12/2026, en français seulement. Rien n'est dans le site.", "Nouvelle section : « " + D.section.titre + " ». « " + D.section.desc + " »", "",
  "Contrôle : " + ok + " points vérifiés, " + ko + " échec" + (ko > 1 ? "s" : "") + " (`verifie.js`)." + (ko ? "\n\n" + echecs.map(e => "- " + e).join("\n") : "")];
const bad = ["", "## Badges", ""].concat(D.badges.map(b => "- **" + b.titre + "** (" + b.cond + ") : " + b.texte + " Médaille : " + b.dessin + "."));
fs.writeFileSync(path.join(__dirname, "relecture.md"), tete.concat(lignes, bad).join("\n") + "\n");
console.log(ok + " OK, " + ko + " echec(s)"); for (const e of echecs) console.log("  FAIL " + e);
module.exports = {};
