/* Section « Autour de l'échiquier » d'Apprendre, chapitres 39 à 41 (2026-12-05) :
   proposition a relire par Alexandre, en francais seulement. Rien ici n'est dans
   le site. Meme forme que les chapitres publies (src/chemin/LISEZ-MOI.md), avec
   deux ajouts a coder apres son accord :
   - chapitre 40 : `makruk: true` (les positions sont des positions de makruk,
     jouees sur le plateau de makruk.js, lettres k m s n r p f, sans roque) ;
   - chapitre 41 : `partie` + `coup` : la position est prise dans la vraie partie
     (parties.js), juste avant le coup noir montre (`avant`). Calcule par fen41().
   Toutes les positions des chapitres 39 et 40 sont composees a la main. */
const path = require("path");
const { Game } = require(path.join(__dirname, "..", "..", "..", "src", "engine.js"));
const PARTIES = require("./parties.js");
const net = s => s.replace(/[+#!?]/g, "");
/* Position avant le coup noir qui precede le `coup`-ieme coup blanc, et ce coup noir. */
function fen41(partie, coup) {
  const c = PARTIES[partie].split(" "), g = new Game();
  const avantIdx = 2 * (coup - 1) - 1;
  let fen = null, avant = null;
  for (let i = 0; i < c.length; i++) {
    const m = g.moves().find(x => net(g.san(x)) === net(c[i]));
    if (i === avantIdx) { fen = g.fen(); avant = g.uci(m); }
    if (i === avantIdx + 1) return { fen, avant, joue: g.uci(m) };
    g.makeMove(m);
  }
  throw new Error(partie + " " + coup);
}

const section = { id: "autour", de: "pendule", titre: "Autour de l'échiquier",
  desc: "La pendule et les tournois, les échecs thaïs, et les grandes parties de l'histoire." };

const chapitres = [
  {
    id: "pendule", num: 39, titre: "La pendule et ton premier tournoi",
    desc: "Jouer avec une pendule, ne pas perdre de temps sur les coups faciles, et savoir comment se passe un tournoi du week-end.",
    etapes: [
      { titre: "Le premier coup",
        intro: "Dans un tournoi du site, chacun a 30 secondes pour jouer son premier coup. Sinon, la partie est perdue. Aie ton premier coup prêt avant de commencer : un pion au centre, ou un cavalier.",
        exos: [
          { ref: "39.1.1", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", sol: ["e2e4", "d2d4", "g1f3", "c2c4"], aussi: [], controle: "bon",
            mieux: "Ce coup se joue, mais un pion au centre ou un cavalier se prépare plus facilement.",
            consigne: "La partie commence et tu as les Blancs. Joue ton premier coup sans attendre : un pion au centre, ou un cavalier.",
            apres: "Bon début, joué en quelques secondes. Ta pendule n'a presque pas bougé.",
            faux: { "*": "Ce coup se joue, mais il ne prend pas le centre. Avance le pion e ou le pion d, ou sors le cavalier g." } },
          { ref: "39.1.2", fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1", avant: "e7e5", sol: ["g1f3", "b1c3", "f1c4", "d2d4"], aussi: [], controle: "bon",
            mieux: "Ce coup se joue, mais sortir une pièce ou attaquer le centre est plus simple.",
            consigne: "Les Noirs répondent e5. Ton deuxième coup vient aussi vite : sors une pièce, ou attaque le centre.",
            apres: "Deux coups, et tu as encore presque tout ton temps. Tu le gardes pour le milieu de la partie, quand il faudra chercher.",
            faux: { "*": "Ce coup ne sort aucune pièce. Pense au cavalier g, au fou f ou au pion d." } }
        ] },
      { titre: "Reprendre sans attendre",
        intro: "Quand l'adversaire prend une pièce et qu'une seule des tiennes peut la reprendre, ne réfléchis pas longtemps : reprends. Ton temps sert aux positions où il faut vraiment chercher.",
        exos: [
          { ref: "39.2.1", fen: "r1bq1rk1/ppp2ppp/1b1p1n2/8/3NP3/2N5/PPP2PPP/R1BQ1RK1 b - - 0 1", avant: "b6d4", sol: ["d1d4"], controle: "meilleur",
            consigne: "Le fou noir prend ton cavalier en d4. Une seule pièce peut le reprendre : reprends tout de suite.",
            apres: "Ta dame reprend le fou. Le matériel est égal, et tu n'as presque pas touché à ta pendule.",
            faux: { "*": "Le fou noir reste en d4, et tu as une pièce de moins. Reprends-le avec ta dame." } },
          { ref: "39.2.2", fen: "r1bqk2r/pppp1ppp/2n2n2/4p3/1b2P3/2NP1N2/PPP2PPP/R1BQKB1R b KQkq - 0 1", avant: "b4c3", sol: ["b2c3"], controle: "meilleur",
            consigne: "Le fou noir prend ton cavalier en c3, avec échec. Reprends-le du seul pion qui le peut.",
            apres: "Ton pion reprend le fou. L'échec est paré et le matériel est égal.",
            faux: { "*": "Le fou noir reste en c3. Reprends-le avec le pion b." } }
        ] },
      { titre: "Un roi seul ne gagne pas",
        intro: "Si ta pendule tombe à zéro, tu perds la partie. Sauf si l'adversaire n'a plus que son roi : un roi seul ne peut pas faire mat, alors c'est nulle. Quand le temps presse, prends son dernier pion : tu ne pourras plus perdre.",
        exos: [
          { ref: "39.3.1", fen: "7Q/8/8/7P/K7/8/1p6/6k1 w - - 0 1", sol: ["h8b2"], aussi: [], controle: "premier", nonDefendues: ["b2"],
            mieux: "Ce coup se joue, mais le plus sûr est de prendre le pion : les Noirs n'auraient plus que leur roi.",
            consigne: "Il te reste quelques secondes, et le pion noir va devenir une dame. Prends-le.",
            apres: "Les Noirs n'ont plus que leur roi. Tu peux gagner, et même si ta pendule tombe, tu ne perds pas : c'est nulle.",
            faux: { "*": "Ta dame peut prendre le pion en b2, sur la grande diagonale." } },
          { ref: "39.3.2", fen: "8/8/8/8/8/k7/2p4R/6K1 w - - 0 1", sol: ["h2c2"], controle: "meilleur", nonDefendues: ["c2"],
            consigne: "Le pion noir va devenir une dame en c1, et ton roi bouche la première rangée. Prends le pion.",
            apres: "Il ne reste que ton roi et ta tour contre un roi seul. Tu peux faire mat, et ta pendule ne peut plus te faire perdre.",
            faux: { "*": "Le pion devient une dame. Ta tour le prend en c2, en longeant la deuxième rangée." } }
        ] }
    ],
    boss: { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 2, pendule: "5+3",
      titre: "Le boss : une partie à la pendule",
      intro: "Une partie de Blitz 5+3, comme au tournoi : 5 minutes chacun, et 3 secondes ajoutées après chaque coup. Joue vite les coups faciles, et garde du temps pour les autres.",
      gagne: "Gagné, avec la pendule en marche ! Le samedi et le dimanche à 17 h, heure de Paris, le site ouvre un tournoi Blitz 5+3 de 30 minutes. Tu enchaînes les parties : une victoire vaut 2 points, une nulle 1. Il te faut un compte gratuit, et la fiche publique." }
  },
  {
    id: "makruk", num: 40, titre: "Le makruk, les échecs thaïs", makruk: true,
    desc: "Le jeu d'échecs de la Thaïlande, cousin du nôtre : d'où vient l'éléphant de chang64, ses pièces, et son compte à rebours.",
    etapes: [
      { titre: "Le met, une case en diagonale",
        intro: "En thaï, chang veut dire éléphant : c'est le nom du site. Le makruk est le jeu d'échecs de la Thaïlande. Comme nos échecs, il descend d'un jeu indien très ancien, le chaturanga. Le khun joue comme notre roi. À la place de la dame, le met ne fait qu'un pas, en diagonale.",
        exos: [
          { ref: "40.1.1", fen: "6fk/8/5M1K/8/8/8/8/8 w", sol: ["f6g7"], mat: true,
            consigne: "Fais mat avec ton met. Il avance d'une case en diagonale, et ton khun le protège.",
            apres: "Mat. Le met fait échec en diagonale, et ton khun garde h7 et le met.",
            faux: { "*": "Le met ne va qu'à une case, en diagonale. Cherche la case d'où il touche le khun noir, près de ton khun." } },
          { ref: "40.1.2", fen: "7k/8/4r3/3n4/4M3/8/8/K7 w", sol: ["e4d5"], controle: "meilleur",
            consigne: "Le rua noir attaque ton met. Sauve-le en prenant une pièce : il ne prend qu'en diagonale.",
            apres: "Ton met prend le ma, et il n'est plus sur la colonne du rua.",
            faux: { "*": "Ton met peut prendre le ma en d5, d'un pas en diagonale." } }
        ] },
      { titre: "Le khon, à la place du fou",
        intro: "Le khon se tient où nous mettons le fou. Il fait un pas en diagonale, dans les quatre sens, ou un pas droit devant lui. Jamais droit sur le côté ni droit en arrière.",
        exos: [
          { ref: "40.2.1", fen: "7k/8/8/3r4/2nS4/8/8/K7 w", sol: ["d4d5"], controle: "meilleur",
            consigne: "Le rua noir attaque ton khon. Ton khon peut prendre une des deux pièces noires. Laquelle ?",
            apres: "Le khon prend le rua droit devant lui. Il ne pouvait pas prendre le ma sur le côté.",
            faux: { "*": "Le khon avance aussi d'un pas droit devant. Le rua est juste devant lui." } },
          { ref: "40.2.2", fen: "k7/8/8/8/4S3/3rn3/8/K7 w", sol: ["e4d3"], controle: "meilleur",
            consigne: "Prends une pièce avec ton khon. Il recule en diagonale, mais jamais tout droit.",
            apres: "Le khon prend le rua en diagonale, vers l'arrière. Le ma, juste derrière lui, était hors de portée.",
            faux: { "*": "Le khon peut reculer d'un pas en diagonale : le rua est en d3." } }
        ] },
      { titre: "Le bia, et le bia ngai",
        intro: "Le bia est le pion. Il part de la troisième rangée, avance d'une case, jamais de deux, et prend en diagonale vers l'avant. Sur la sixième rangée, il se retourne : il devient un bia ngai, qui joue comme le met.",
        exos: [
          { ref: "40.3.1", fen: "k7/8/8/3np3/4P3/8/8/7K w", sol: ["e4d5"], controle: "meilleur",
            consigne: "Ton bia ne peut pas avancer : le bia noir le bloque. Prends plutôt quelque chose.",
            apres: "Le bia prend le ma en diagonale. Droit devant, il ne prend jamais.",
            faux: { "*": "Ton bia prend en diagonale vers l'avant : le ma est en d5." } },
          { ref: "40.3.2", fen: "k7/3r1n2/8/4P3/8/8/8/7K w", sol: ["e5e6"], controle: "meilleur",
            consigne: "Avance ton bia sur la sixième rangée.",
            apres: "Il se retourne et devient un bia ngai. Comme le met, il attaque d7 et f7 en diagonale : le rua et le ma.",
            faux: { "*": "Avance le bia en e6 : sur la sixième rangée, il change de pièce." } }
        ] },
      { titre: "Mater au makruk",
        intro: "Le ma joue comme notre cavalier et le rua comme notre tour. Comme aux échecs, le mat gagne la partie. Il n'y a pas de roque, et le pat est nul.",
        exos: [
          { ref: "40.4.1", fen: "6rk/6sf/8/6N1/8/8/8/K7 w", sol: ["g5f7"], mat: true,
            consigne: "Le khun noir est enfermé par ses propres pièces. Fais mat avec ton ma.",
            apres: "Mat. Aucune pièce noire ne peut prendre le ma en f7, et le khun n'a pas de case libre.",
            faux: { "*": "Ton ma peut faire échec en f7. Aucune pièce noire ne peut l'y prendre." } },
          { ref: "40.4.2", fen: "7k/8/6SK/8/8/8/8/8 w", sol: ["g6g7", "g6h7"], mat: true,
            consigne: "Fais mat avec ton khon, protégé par ton khun.",
            apres: "Mat. Le khon fait échec et garde aussi la case à côté du khun noir.",
            faux: { "*": "Avance ton khon droit devant, ou en diagonale, à côté du khun noir." } }
        ] },
      { titre: "Le compte à rebours",
        intro: "Au makruk, celui qui gagne doit se dépêcher. Quand un camp n'a plus que son khun, l'autre n'a qu'un nombre de coups pour faire mat : 16 avec un rua, 8 avec deux, moins le nombre de pièces sur l'échiquier. Sinon, c'est nulle. Ce compte s'appelle le comptage.",
        exos: [
          { ref: "40.5.1", fen: "k7/8/K7/8/8/8/8/7R w", sol: ["h1h8"], mat: true,
            consigne: "Khun et rua contre khun seul : il y a 3 pièces, donc 16 moins 3, 13 coups pour mater. Ne les gaspille pas : mate tout de suite.",
            apres: "Mat, au premier coup du comptage.",
            faux: { "*": "Ton rua peut faire mat sur la dernière rangée. Ton khun garde déjà a7 et b7." } },
          { ref: "40.5.2", fen: "4k3/R7/8/8/8/8/8/4K2R w", sol: ["h1h8"], mat: true,
            consigne: "Avec deux rua, tu n'as que 8 coups moins 4 pièces : 4 coups. Mate en un.",
            apres: "Mat. Le rua a7 ferme la septième rangée, le rua h8 donne l'échec.",
            faux: { "*": "Le rua a7 tient déjà la septième rangée. L'autre rua mate sur la huitième." } }
        ] }
    ],
    boss: { makruk: true, niveau: 1,
      titre: "Le boss : une vraie partie de makruk",
      intro: "Une partie complète, depuis le début, contre l'ordinateur du makruk au niveau Facile. Tu as les Blancs. Le bia ne fait jamais deux pas, et il devient bia ngai sur la sixième rangée.",
      gagne: "Ton premier makruk gagné ! L'ordinateur a aussi un niveau Moyen et un niveau Difficile, et tu peux jouer à deux sur le même appareil." }
  },
  {
    id: "histoire", num: 41, titre: "Les grandes parties de l'histoire",
    desc: "Cinq parties célèbres, de 1851 à 1912. À toi de trouver les coups qui les ont rendues célèbres.",
    etapes: [
      { titre: "Réti contre Tartakower, 1910",
        intro: "Une partie de onze coups, jouée à Vienne en 1910 entre Richard Réti et Savielly Tartakower, deux grands joueurs de l'époque. Le roi noir est resté au centre, et la colonne d est ouverte devant ta tour.",
        exos: [
          { ref: "41.1.1", partie: "reti", coup: 10, sol: ["d2g5"], reponse: "d8c7",
            consigne: "Le roi noir vient de prendre ta dame en d8. Mate en deux coups, en commençant par un échec double.",
            ensuite: "Le roi va en c7. Fais mat.",
            apres: "Mat. Dans la partie publiée en 1910, Tartakower abandonne après le fou en g5. Si le roi va en e8, la tour mate en d8." },
          { ref: "41.1.2", partie: "reti", coup: 9, sol: ["d3d8"], controle: "meilleur", suite: ["e8d8", "d2g5", "d8c7", "g5d8"], suiteMat: true,
            consigne: "Le cavalier noir prend en e4. Réti trouve un coup incroyable : sa dame se donne, avec échec.",
            apres: "Le roi doit prendre la dame. Puis le fou fait échec double avec la tour, et le mat suit.",
            faux: { "*": "Regarde la case d8, devant le roi noir. Ta dame y va avec échec ; le roi la prend, puis ton fou d2 ouvre la colonne à ta tour." } }
        ] },
      { titre: "La partie de l'Opéra, 1858",
        intro: "À Paris, en 1858, pendant une soirée à l'opéra, l'Américain Paul Morphy, 21 ans, joue contre deux amateurs qui choisissent les coups noirs ensemble : le duc de Brunswick et le comte Isouard. Morphy sort ses pièces vite, et les Noirs restent en retard.",
        exos: [
          { ref: "41.2.1", partie: "opera", coup: 10, sol: ["c3b5"], controle: "meilleur",
            consigne: "Le pion noir avance en b5 et attaque ton fou. Morphy ne recule pas : il donne son cavalier pour ouvrir le chemin vers le roi noir.",
            apres: "Si les Noirs reprennent, ton fou prend en b5 avec échec, et le roi noir reste au milieu, sans avoir roqué.",
            faux: { "*": "Ne recule pas ton fou. Ton cavalier peut prendre le pion b5." } },
          { ref: "41.2.2", partie: "opera", coup: 13, sol: ["d1d7"], aussi: [], controle: "premier",
            mieux: "Ce coup se joue, mais Morphy a trouvé plus fort : prendre le cavalier cloué.",
            consigne: "La tour noire vient en d8. Le cavalier d7 est cloué devant son roi. Prends-le avec ta tour.",
            apres: "La tour noire reprend, puis ta deuxième tour vient en d1. Les Noirs ont plus de pièces, mais elles ne bougent pas.",
            faux: { "*": "Le cavalier d7 ne peut pas bouger : il protège son roi du fou b5. Ta tour d1 le prend." } },
          { ref: "41.2.3", partie: "opera", coup: 16, sol: ["b3b8"], reponse: "d7b8",
            consigne: "Morphy finit en deux coups. Donne ta dame avec échec, puis fais mat.",
            ensuite: "Le cavalier prend ta dame. Fais mat.",
            apres: "Mat, avec la tour, protégée par le fou g5. Morphy a donné presque toutes ses pièces, et il a gagné." }
        ] },
      { titre: "L'Immortelle, 1851",
        intro: "À Londres, en 1851, pendant une pause du premier grand tournoi international, Adolf Anderssen joue une partie amicale contre Lionel Kieseritzky. Il donne un fou, ses deux tours et sa dame. En 1855, Ernst Falkbeer l'appelle « l'Immortelle ».",
        exos: [
          { ref: "41.3.1", partie: "immortelle", coup: 21, sol: ["f5g7"], controle: "meilleur",
            consigne: "Les Noirs ont pris tes deux tours. Il te reste ta dame, un fou et deux cavaliers. Commence par un échec avec un cavalier.",
            apres: "Le roi noir doit fuir en d8. Ta dame, ton fou et tes cavaliers l'entourent déjà.",
            faux: { "*": "Ton cavalier f5 peut prendre en g7 avec échec." } },
          { ref: "41.3.2", partie: "immortelle", coup: 22, sol: ["f3f6"], reponse: "g8f6",
            consigne: "Mate en deux coups. Le premier donne ta dame, avec échec.",
            ensuite: "Le cavalier prend ta dame. Fais mat avec une petite pièce.",
            apres: "Mat, avec le fou. Les deux cavaliers gardent les dernières cases du roi noir." }
        ] },
      { titre: "La partie toujours verte, 1852",
        intro: "Anderssen encore, contre son élève Jean Dufresne, en 1852, sans doute à Berlin. En 1879, Wilhelm Steinitz la compare à une branche toujours verte dans la couronne d'Anderssen. En anglais, on l'appelle depuis l'Evergreen.",
        exos: [
          { ref: "41.4.1", partie: "eternelle", coup: 20, sol: ["e1e7"], controle: "meilleur",
            consigne: "La dame noire prend ton cavalier et menace ton roi. Ne la reprends pas : prends le cavalier e7 avec échec.",
            apres: "Le cavalier c6 doit reprendre ta tour. Ta dame a maintenant un échec en d7.",
            faux: { "*": "Ta tour e1 prend en e7 avec échec. Les Noirs n'ont pas le temps de prendre en g2." } },
          { ref: "41.4.2", partie: "eternelle", coup: 21, sol: ["a4d7"], controle: "meilleur", suite: ["e8d7", "d3f5", "d7e8", "f5d7", "e8f8", "a3e7"], suiteMat: true,
            consigne: "Ta dame se donne en d7, avec échec. Le roi devra la prendre, et tes deux fous feront le reste.",
            apres: "Le roi prend la dame, puis tes fous font échec à tour de rôle, avec l'aide de la tour d1. Mat en e7.",
            faux: { "*": "Ta dame peut prendre en d7 avec échec. Le roi la prend, puis tes fous font le reste." } }
        ] },
      { titre: "La chasse au roi, 1912",
        intro: "À Londres, le 29 octobre 1912, Edward Lasker joue une partie amicale contre George Thomas. Il donne sa dame, et le roi noir traverse tout l'échiquier, de g8 jusqu'à g1, où il reçoit le mat. Edward Lasker n'est pas Emanuel Lasker, le champion du monde.",
        exos: [
          { ref: "41.5.1", partie: "lasker", coup: 11, sol: ["h5h7"], controle: "meilleur",
            consigne: "Ta dame se donne en h7, avec échec. Le roi noir doit la prendre, et tes cavaliers vont le chasser.",
            apres: "Le roi prend la dame. Il ne s'arrêtera plus avant la première rangée.",
            faux: { "*": "Ta dame peut prendre le pion h7 avec échec. Le roi doit la prendre." } },
          { ref: "41.5.2", partie: "lasker", coup: 13, sol: ["e5g4"], controle: "meilleur",
            consigne: "Le roi noir est en h6. Un de tes cavaliers fait échec en g4 : lequel ?",
            apres: "Le cavalier e5 fait échec, et celui de f6 garde les cases de retour. Le roi doit avancer en g5.",
            faux: { "f6g4": "Le cavalier f6 fait échec aussi, mais le roi noir trouve la case h5, et il n'y a plus de mat.", "*": "Fais échec en g4 avec le cavalier e5." } },
          { ref: "41.5.3", partie: "lasker", coup: 18, sol: ["e1d2", "e1c1"], mat: true,
            consigne: "Le roi noir est arrivé en g1. Fais mat. Lasker l'a fait avec son roi.",
            apres: "Mat. Le roi blanc s'écarte et la tour a1 fait échec. Le grand roque faisait mat aussi.",
            faux: { "*": "Ton roi peut s'écarter de la première rangée : la tour a1 voit alors jusqu'en g1." } }
        ] }
    ],
    boss: { partie: "opera", coup: 10, niveau: 3,
      titre: "Le boss : à la place de Morphy",
      intro: "La partie de l'Opéra, au moment où le pion noir vient en b5. Tu as les Blancs, Morphy était là. L'ordinateur joue les Noirs au niveau 3 : à toi de gagner.",
      gagne: "Gagné, comme Morphy en 1858 !" }
  }
];
for (const c of chapitres) {
  for (const e of c.etapes) for (const x of e.exos) if (x.partie) { const p = fen41(x.partie, x.coup); x.fen = p.fen; x.avant = p.avant; x.joue = p.joue; }
  if (c.boss.partie) { const p = fen41(c.boss.partie, c.boss.coup); const g = new Game(p.fen); g.makeMove(g.moves().find(m => g.uci(m) === p.avant)); c.boss.fen = g.fen(); }
}
module.exports = { section, chapitres, fen41 };
