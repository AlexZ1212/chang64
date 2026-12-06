/* Chaque coup du joueur -> le code de son idee (textes dans langues/<code>.js). */
module.exports = {
  italienne: {
    "": "pion_e4", "e4 e5": "cav_f3", "e4 e5 Nf3 Nc6": "fou_c4",
    "e4 e5 Nf3 Nc6 Bc4 Bc5": "c3_d4", "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6": "d4_double",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4": "cxd4", "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4": "bd2",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6": "d4_double", "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6 d4 exd4": "cxd4",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6 d4 exd4 cxd4 Bb6": "nc3_e4",
    "e4 e5 Nf3 Nc6 Bc4 Nf6": "d3_e4", "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7": "roque_b",
    "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O": "re1", "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6": "c3_d4_tard"
  },
  ecossaise: {
    "": "pion_e4", "e4 e5": "cav_f3", "e4 e5 Nf3 Nc6": "d4_ecossaise", "e4 e5 Nf3 Nc6 d4 exd4": "nxd4",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6": "nxc6", "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6": "e5_chasse",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7": "qe2",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5": "be3", "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6": "c3_cav",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7": "bc4_f7",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nxd4": "qxd4", "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nxd4 Qxd4 d6": "nc3_e4",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nxd4 Qxd4 d6 Nc3 Nf6": "be2_roque"
  },
  londres: {
    "": "pion_d4", "d4 d5": "bf4", "d4 d5 Bf4 Nf6": "e3", "d4 d5 Bf4 Nf6 e3 e6": "cav_f3_e5",
    "d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6": "bg3", "d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O": "bd3",
    "d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5": "c3_soutien",
    "d4 d5 Bf4 Nf6 e3 c5": "c3_soutien", "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6": "nd2",
    "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6": "ngf3", "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6": "bg3",
    "d4 Nf6": "bf4_vite", "d4 Nf6 Bf4 g6": "e3", "d4 Nf6 Bf4 g6 e3 Bg7": "cav_f3_e5",
    "d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O": "be2_calme", "d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6": "h3"
  },
  e5: {
    "e4": "n_e5", "e4 e5 Nf3": "n_nc6", "e4 e5 Nf3 Nc6 Bc4": "n_bc5", "e4 e5 Nf3 Nc6 Bc4 Bc5 c3": "n_nf6",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4": "n_exd4_fou", "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4": "n_bb4",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4 Bd2": "n_bxd2",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4 Bd2 Bxd2 Nbxd2": "n_d5_casse",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 d3": "n_nf6", "e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 O-O": "n_d6",
    "e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 O-O d6 c3": "n_roque",
    "e4 e5 Nf3 Nc6 Bb5": "n_a6", "e4 e5 Nf3 Nc6 Bb5 a6 Ba4": "n_nf6",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O": "n_be7", "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1": "n_b5",
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3": "n_d6",
    "e4 e5 Nf3 Nc6 d4": "n_exd4", "e4 e5 Nf3 Nc6 d4 exd4 Nxd4": "n_nf6",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6": "n_bxc6", "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5": "n_qe7",
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2": "n_nd5"
  },
  scandinave: {
    "e4": "s_d5", "e4 d5 exd5": "s_qxd5", "e4 d5 exd5 Qxd5 Nc3": "s_qa5", "e4 d5 exd5 Qxd5 Nc3 Qa5 d4": "s_nf6",
    "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3": "s_c6", "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4": "s_bf5",
    "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2": "s_e6",
    "e4 d5 exd5 Qxd5 Nf3": "s_bg4", "e4 d5 exd5 Qxd5 Nf3 Bg4 Be2": "s_nc6",
    "e4 d5 exd5 Qxd5 Nf3 Bg4 Be2 Nc6 d4": "s_ooo"
  },
  d5: {
    "d4": "n_d5", "d4 d5 c4": "d_e6", "d4 d5 c4 e6 Nc3": "d_nf6", "d4 d5 c4 e6 Nc3 Nf6 Bg5": "d_be7",
    "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3": "n_roque", "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3": "d_nbd7",
    "d4 d5 c4 e6 Nc3 Nf6 cxd5": "d_exd5", "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5": "d_be7",
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3": "d_c6",
    "d4 d5 Nf3": "s_nf6", "d4 d5 Nf3 Nf6 Bf4": "d_e6_fou", "d4 d5 Nf3 Nf6 Bf4 e6 e3": "d_c5",
    "d4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3": "d_nc6", "d4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nbd2": "d_bd6",
    "d4 d5 Bf4": "s_nf6", "d4 d5 Bf4 Nf6 e3": "d_c5", "d4 d5 Bf4 Nf6 e3 c5 c3": "d_nc6",
    "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2": "d_e6_fou", "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3": "d_bd6"
  }
};
