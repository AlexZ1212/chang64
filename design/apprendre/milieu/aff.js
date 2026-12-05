/* Les affirmations des textes de la section « Milieu de partie » : [ce qui est dit, vrai ?].
   F : la position de l'exercice (les Blancs jouent). Lu par verifie.js. */
module.exports = H => {
  const { V, lire, joue, ucis, prend, mate, passe, menaceMat, legal, garde, echec, coupsRoi } = H;
  const cheb = (a, c) => Math.max(Math.abs(a.charCodeAt(0) - c.charCodeAt(0)), Math.abs(+a[1] - +c[1]));
  const pionsNoirs = (F, cols) => Object.entries(lire(F)).filter(([c, p]) => p === "p" && (!cols || cols.includes(c[0]))).map(x => x[0]);
  /* Aucun pion noir ne peut attaquer la case c, maintenant ni plus tard (pas de pion noir sur les colonnes voisines, plus haut). */
  const horsPions = (F, c) => !pionsNoirs(F).some(p => Math.abs(p.charCodeAt(0) - c.charCodeAt(0)) === 1 && +p[1] > +c[1]);
  const rois = F => { const b = lire(F); return [Object.keys(b).find(c => b[c] === "K"), Object.keys(b).find(c => b[c] === "k")]; };
  const sures = (F, de) => ucis(F).filter(u => u.startsWith(de) && !lire(F)[u.slice(2, 4)] && prend(F, [u], u.slice(2, 4)).length === 0);
  return {
    "28.1.1": F => [["pion noir en g6, g7 vide", lire(F).g6 === "p" && !lire(F).g7], ["pas de fou noir sur les cases noires", !Object.entries(lire(F)).some(([c, p]) => p === "b" && (c.charCodeAt(0) - 97 + +c[1] - 1) % 2 === 0)],
      ["d4 vise g7", V(F, ["e3d4"], "d4", ["g7"])], ["le fou ne peut pas etre pris en d4", prend(F, ["e3d4"], "d4").length === 0],
      ["seule case de la grande diagonale a1-h8 d'ou le fou vise g7", ucis(F).filter(u => u.startsWith("e3") && u[2].charCodeAt(0) - 96 === +u[3] && V(F, [u], u.slice(2, 4), ["g7"])).join() === "e3d4"],
      ["si les Noirs ne font rien : Dh6 puis mat en g7", legal(passe(joue(F, ["e3d4"]).fen()), [], "d2h6") && mate(passe(joue(passe(joue(F, ["e3d4"]).fen()), ["d2h6"]).fen()), ["h6g7"])]],
    "28.1.2": F => [["e4 attaque la dame", V(F, [], "e4", ["f3"])], ["h5 imprenable", prend(F, ["f3h5"], "h5").length === 0], ["attaque h7", V(F, ["f3h5"], "h5", ["h7"])],
      ["la case sure la plus proche du roi", (() => { const S = sures(F, "f3").map(u => [u, cheb(u.slice(2, 4), "g8")]).sort((a, b) => a[1] - b[1]); return S[0][0] === "f3h5" && S[1][1] > S[0][1]; })(), sures(F, "f3").join()]],
    "28.1.3": F => [["plus de pion g noir", pionsNoirs(F, "g").length === 0], ["d4 defend e5", V(F, ["f4e5"], "d4", ["e5"])], ["vise g7 et f6", V(F, ["f4e5"], "e5", ["g7", "f6"])],
      ["seule case de la grande diagonale defendue par d4", ucis(F).filter(u => u.startsWith("f4") && u[2].charCodeAt(0) - 96 === +u[3] && V(F, [u], "d4", [u.slice(2, 4)])).join() === "f4e5"]],
    "28.2.1": F => [["tour en e1, sur la premiere rangee", lire(F).e1 === "R"], ["e4 attaque la dame h4", lire(F).h4 === "q" && V(F, ["e1e4"], "e4", ["h4"])], ["4e rangee", true],
      ["ensuite g4 donne echec", legal(passe(joue(F, ["e1e4"]).fen()), [], "e4g4") && echec(passe(joue(F, ["e1e4"]).fen()), ["e4g4"])],
      ["seule case de la colonne e qui attaque h4", ucis(F).filter(u => u.startsWith("e1") && u[2] === "e" && V(F, [u], u.slice(2, 4), ["h4"])).join() === "e1e4"]],
    "28.2.2": F => [["rangee libre jusqu'au bord", ["e4", "f4", "g4", "h4"].every(c => !lire(F)[c])], ["h4 attaque la dame", lire(F).h3 === "q" && V(F, ["d4h4"], "h4", ["h3"])], ["vise h7", V(F, ["d4h4"], "h4", ["h7"])]],
    "28.3.1": F => [["roi blanc c1, roi noir g8", rois(F).join() === "c1,g8"], ["h5 attaque g6", lire(F).g6 === "p" && V(F, ["h4h5"], "h5", ["g6"])], ["tour h1 derriere le pion", lire(F).h1 === "R" && V(F, ["h4h5"], "h1", ["h4"])],
      ["seul pion qui attaque g6", ucis(F).filter(u => lire(F)[u.slice(0, 2)] === "P" && V(F, [u], u.slice(2, 4), ["g6"])).join() === "h4h5"]],
    "28.3.2": F => [["roques opposes", rois(F).join() === "b1,g8"], ["tours en g1 et h1", lire(F).g1 === "R" && lire(F).h1 === "R"], ["h5 attaque g6", lire(F).g6 === "p" && V(F, ["h4h5"], "h5", ["g6"])],
      ["seul pion qui attaque g6", ucis(F).filter(u => lire(F)[u.slice(0, 2)] === "P" && V(F, [u], u.slice(2, 4), ["g6"])).join() === "h4h5"]],
    "28.4.1": F => [["le cavalier f6 garde h7", lire(F).f6 === "n" && V(F, [], "f6", ["h7"])], ["e5 attaque f6", V(F, ["e4e5"], "e5", ["f6"])], ["d4 defend e5", V(F, ["e4e5"], "d4", ["e5"])],
      ["le cavalier est attaque par un pion", lire(joue(F, ["e4e5"]).fen()).e5 === "P"],
      ["seul pion qui attaque f6 sur une case defendue par un pion", ucis(F).filter(u => lire(F)[u.slice(0, 2)] === "P" && V(F, [u], u.slice(2, 4), ["f6"]) && garde(F, [u], true, u.slice(2, 4)).includes("P")).join() === "e4e5"]],
    "28.4.2": F => [["roques opposes", rois(F).join() === "c1,g8"], ["le cavalier f6 garde le roi", lire(F).f6 === "n" && V(F, [], "f6", ["h7"])], ["g5 attaque f6 et h6", V(F, ["g4g5"], "g5", ["f6", "h6"]) && lire(F).h6 === "p"],
      ["si h6 le prend : colonne h ouverte pour la tour", legal(F, ["g4g5"], "h6g5") && legal(F, ["g4g5", "h6g5"], "h4g5") && !Object.entries(lire(joue(F, ["g4g5", "h6g5", "h4g5"]).fen())).some(([c, p]) => c[0] === "h" && /p/i.test(p)) && lire(F).h1 === "R"],
      ["seul pion qui attaque f6", ucis(F).filter(u => lire(F)[u.slice(0, 2)] === "P" && V(F, [u], u.slice(2, 4), ["f6"])).join() === "g4g5"]],
    "28.5.1": F => [["plus de pion g noir", pionsNoirs(F, "g").length === 0], ["h6 hors des pions noirs", horsPions(F, "h6") && prend(F, ["h3h6"], "h6").length === 0], ["tout pres du roi", cheb("h6", "g8") <= 2],
      ["le fou g5 peut venir en f6", legal(passe(joue(F, ["h3h6"]).fen()), [], "g5f6")]],
    "28.5.2": F => [["pions f6 et h6", lire(F).f6 === "p" && lire(F).h6 === "p" && !lire(F).f7 && !lire(F).h7], ["aucun pion noir ne garde g6", horsPions(F, "g6") && prend(F, ["g4g6"], "g6").length === 0],
      ["tout pres du roi", cheb("g6", "g8") <= 2], ["la dame et le cavalier visent g7", V(F, ["g4g6"], "g6", ["g7"]) && V(F, ["g4g6"], "e6", ["g7"])]],
    "29.1.1": F => [["plus de pion c noir, pion e en e5", pionsNoirs(F, "c").length === 0 && pionsNoirs(F, "e").join() === "e5"], ["d5 hors des pions noirs", horsPions(F, "d5") && prend(F, ["c3d5"], "d5").length === 0],
      ["seule case du cavalier c3, plus haut que la 3e rangee, hors des pions noirs", ucis(F).filter(u => u.startsWith("c3") && +u[3] >= 4 && !lire(F)[u.slice(2, 4)] && horsPions(F, u.slice(2, 4))).join() === "c3d5"],
      ["attaque la dame f6", lire(F).f6 === "q" && V(F, ["c3d5"], "d5", ["f6"])], ["d5 juste devant d6", lire(F).d6 === "p"]],
    "29.1.2": F => [["plus de pion b noir, pion d en d5", pionsNoirs(F, "b").length === 0 && pionsNoirs(F, "d").join() === "d5"], ["d4 defend c5", V(F, ["b3c5"], "d4", ["c5"])],
      ["c5 hors des pions noirs", horsPions(F, "c5") && prend(F, ["b3c5"], "c5").every(c => !/p/.test(lire(F)[c]))], ["attaque la dame a6", lire(F).a6 === "q" && V(F, ["b3c5"], "c5", ["a6"])],
      ["seule case du cavalier b3 defendue par d4", ucis(F).filter(u => u.startsWith("b3") && V(F, [u], "d4", [u.slice(2, 4)])).join() === "b3c5"]],
    "29.4.1": F => { const H = joue(F, ["g2g3"]).fen(), G = H, sorties = ucis(G).filter(u => u.startsWith("h2")); return [["fou noir en h2, pres du roi", lire(F).h2 === "b" && cheb("h2", "f1") <= 2],
      ["apres g3, le fou n'a que g1 et g3", sorties.sort().join() === "h2g1,h2g3", sorties.join()], ["le roi garde g1", V(F, ["g2g3"], "f1", ["g1"])], ["f2 defend g3", V(F, ["g2g3"], "f2", ["g3"])],
      ["le roi peut venir prendre : g2 puis h2", legal(passe(H), [], "f1g2") && V(passe(H), ["f1g2"], "g2", ["h2"])]]; },
    "31.1.1": F => { const N = passe(F); return [["le cavalier f6 peut sauter en g4", legal(N, [], "f6g4")], ["puis la dame fait mat en h2", mate(passe(joue(N, ["f6g4"]).fen()), ["e5h2"])],
      ["f3 garde g4", V(F, ["d1f3"], "f3", ["g4"])], ["attaque le cavalier f6 et le pion d5", V(F, ["d1f3"], "f3", ["f6", "d5"]) && lire(F).f6 === "n" && lire(F).d5 === "p"],
      ["seule case de la dame qui garde g4 et attaque f6", ucis(F).filter(u => u.startsWith("d1") && V(F, [u], u.slice(2, 4), ["g4", "f6"])).join() === "d1f3"]]; },
    "31.1.2": F => [["le cavalier f7 peut venir en d6", legal(passe(F), [], "f7d6")], ["d6 juste devant d5", lire(F).d5 === "P"], ["e6 garde d6", V(F, ["e1e6"], "e6", ["d6"])],
      ["attaque b6 et g6", V(F, ["e1e6"], "e6", ["b6", "g6"]) && lire(F).b6 === "p" && lire(F).g6 === "p"],
      ["seule case de la colonne e qui garde d6", ucis(F).filter(u => /^[ef]1/.test(u) && u[2] === "e" && V(F, [u], u.slice(2, 4), ["d6"])).join() === "e1e6"]],
    "31.2.1": F => [["h5 pourrait avancer en h4 et attaquer g3", legal(passe(F), [], "h5h4") && V(passe(F), ["h5h4"], "h4", ["g3"]) && lire(F).g3 === "N"], ["h4 bloque h5", legal(passe(joue(F, ["h2h4"]).fen()), [], "h5h4") === false],
      ["h4 attaque g5", V(F, ["h2h4"], "h4", ["g5"]) && lire(F).g5 === "p"], ["seul pion qui va devant h5", ucis(F).filter(u => lire(F)[u.slice(0, 2)] === "P" && u.slice(2, 4) === "h4").join() === "h2h4"]]
  };
};
