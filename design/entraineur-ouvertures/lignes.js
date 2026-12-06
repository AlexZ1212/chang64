/* Entraineur d'ouvertures (2026-12-06) : les lignes, coups seuls (SAN anglais).
   Choix d'Alexandre (QCM du 06/12) : six ouvertures, trois par couleur.
   Dans une meme ouverture, une position ou le joueur a le trait n'a qu'un coup :
   les lignes ne se separent que sur un coup de l'ordinateur. */
module.exports = [
  { id: "italienne", c: "w", famille: "Italian Game", lignes: [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6 d4 exd4 cxd4 Bb6 Nc3",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3"
  ] },
  { id: "ecossaise", c: "w", famille: "Scotch Game", lignes: [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nxd4 Qxd4 d6 Nc3 Nf6 Be2"
  ] },
  { id: "londres", c: "w", famille: "London System", lignes: [
    "d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5 c3",
    "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3",
    "d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3"
  ] },
  { id: "e5", c: "b", famille: "Italian Game", lignes: [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 O-O d6 c3 O-O",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5"
  ] },
  { id: "scandinave", c: "b", famille: "Scandinavian Defense", lignes: [
    "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6",
    "e4 d5 exd5 Qxd5 Nf3 Bg4 Be2 Nc6 d4 O-O-O"
  ] },
  { id: "d5", c: "b", famille: "Queen's Gambit Declined", lignes: [
    "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7",
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6",
    "d4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nbd2 Bd6",
    "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6"
  ] }
];
