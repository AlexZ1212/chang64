/* Section « Penser avant de jouer » d'Apprendre, chapitres 25 a 27 (2026-12-05) :
   proposition a relire par Alexandre, en francais seulement. Rien ici n'est dans
   le site : apres son accord, chaque chapitre devient un fichier de src/chemin/.
   Meme forme que les chapitres publies (src/chemin/LISEZ-MOI.md). Positions de
   nous : chercheur.js (Stockfish contre lui-meme), parfois retouchees a la main.
   « aussi » : note comme en Strategie (un coup moins bon : « il y a mieux », sans rouge). */
const FAUX_MIEUX = "Ce coup se joue, mais il y a mieux.";
const section = { id: "penser", de: "revue", titre: "Penser avant de jouer", desc: "Passer en revue les échecs, les prises et les menaces, calculer juste, et gagner les parties gagnées." };
const E = require("./exercices.js");
const chapitres = [
  {
    id: "revue", num: 25, titre: "Échecs, prises, menaces", pieces: 31,
    desc: "Avant chaque coup, regarde tes échecs, tes prises et tes menaces, puis ceux de l'adversaire.",
    etapes: E.revue,
    boss: { fen: "rn1qkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 3, titre: "Le boss : rien ne t'échappe",
      intro: "L'ordinateur joue au niveau 3, sans un fou. Avant chaque coup, regarde les échecs, les prises et les menaces, les tiens et les siens. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu regardes tout avant de jouer." }
  },
  {
    id: "calculer", num: 26, titre: "Calculer", pieces: 31,
    desc: "Voir la position deux ou trois coups plus loin, sans toucher les pièces. Les coups forcés d'abord.",
    etapes: E.calculer,
    boss: { fen: "r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 4, titre: "Le boss : un coup d'avance",
      intro: "L'ordinateur joue au niveau 4, sans un cavalier. Avant un échange ou une attaque, compte jusqu'au bout. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu calcules avant de jouer." }
  },
  {
    id: "conclure", num: 27, titre: "Gagner une partie gagnée", pieces: 31,
    desc: "Tu as l'avantage : ne laisse plus rien à l'adversaire, ni échecs sans fin, ni coup sur ta dernière rangée, ni pièce en prise.",
    etapes: E.conclure,
    boss: { fen: "1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1", niveau: 3, titre: "Le boss : sans trembler",
      intro: "L'ordinateur joue au niveau 3, sans une tour. Ta partie est gagnée d'avance : à toi de ne rien lui rendre. Pas de pendule, et tu peux reprendre un coup.",
      gagne: "Boss battu. Tu sais gagner une partie gagnée." }
  }
];
const badges = [
  { id: "ch_revue", titre: "Rien ne m'échappe", cond: "Finir les leçons du chapitre 25 : Échecs, prises, menaces", dessin: "un fou et une liste cochée", metal: "argent" },
  { id: "ch_calculer", titre: "Tout calculé", cond: "Finir les leçons du chapitre 26 : Calculer", dessin: "un cavalier et des branches", metal: "argent" },
  { id: "ch_conclure", titre: "Sans trembler", cond: "Finir les leçons du chapitre 27 : Gagner une partie gagnée", dessin: "une dame et une ancre", metal: "or" },
  { id: "penser_fini", titre: "Tête froide", cond: "Finir les leçons des trois chapitres de Penser avant de jouer", dessin: "une tête et des circuits", metal: "or" }
];
module.exports = { section, chapitres, badges, FAUX_MIEUX };
