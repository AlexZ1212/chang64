/* Maquette de la section « Strategie » de l'onglet Apprendre (2026-12-02).
   Lancee par captures.js dans la page francaise du site construit. Rien n'est
   ecrit dans le code du site : les chapitres 14 a 16 sont ajoutes en memoire,
   avec une lecon remplie (chapitre 14, lecon 4) et l'ecran d'un boss.
   Cas : chemin, lecon, reussi, aussi, mieux, boss. */
(function () {
  const chapitres = [
    { id: "actives", titre: "Des pièces qui travaillent", desc: "Réveiller la pièce qui ne fait rien, et donner à chacune sa meilleure place." },
    { id: "echanges", titre: "Échanger au bon moment", desc: "À points égaux, un échange peut t'aider ou te nuire. Choisis lequel proposer, et lequel éviter." },
    { id: "planifier", titre: "Avoir un plan", desc: "Mettre ton roi à l'abri, gagner de la place, ouvrir une ligne, puis jouer plusieurs coups dans la même idée." }
  ];
  /* Positions verifiees par Stockfish, profondeur 18.
     1 : Td1 +2,14, puis Cc4 +1,03, Cg4 +0,97 ; 2 : Td1 +0,92, f4 +0,69, a4 +0,66, puis +0,47. */
  const lecon = {
    titre: "La tour sur la colonne ouverte",
    intro: "Une colonne est ouverte quand elle n'a plus aucun pion. Ta tour y voit loin : mets-la dessus avant que l'adversaire y mette la sienne.",
    exos: [
      { fen: "r5k1/pp2np1p/2p3p1/4p3/4P3/2P1N3/PP3PPP/5RK1 w - - 0 1", sol: ["f1d1"],
        consigne: "Une seule colonne n'a plus de pion. Mets-y ta tour.",
        faux: { "*": "Ce coup se joue, mais il y a mieux. Ta tour attend une ligne sans pion. Essaie encore." },
        apres: "La colonne d est à toi. Au prochain coup, ta tour peut aller en d7 et attaquer le cavalier et le pion b7." },
      { fen: "r1b3k1/pp2np1p/2p3p1/4p3/4P3/1BP4P/PP2NPP1/R5K1 w - - 0 1", sol: ["a1d1", "f2f4", "a2a4"],
        consigne: "Il y a encore une seule colonne sans pion. Place ta tour.",
        apres: "Bon coup aussi, presque aussi fort. L'idée de la leçon était la tour en d1, sur la colonne sans pion." }
    ]
  };
  const noms = ["La pièce endormie", "Le cavalier en deux bonds", "Une longue diagonale pour le fou", null, "Deux tours sur la même colonne"];
  const etapes = noms.map(t => t ? { titre: t, intro: "…", exos: [lecon.exos[0]] } : lecon);
  const fen = "rnbqkbnr/pp1ppp1p/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const boss = { titre: "Le boss : niveau 3, deux pions de moins",
    intro: "L'ordinateur joue au niveau 3, mais commence avec deux pions de moins. Avant chaque coup, cherche ta pièce la moins utile et donne-lui du travail. Pas de pendule, et tu peux reprendre un coup.",
    fen: fen, boss: { fen: fen, niveau: 3, gagne: "Boss battu. Toutes tes pièces travaillent." }, exos: [] };
  let pose = false;
  function poser() {
    if (pose) return; pose = true;
    for (const c of chapitres) {
      CHEMIN_PLAN.push({ id: c.id, n: 5, boss: 1, s: 2, h: 1 });
      cheminD.chapitres.push({ id: c.id, titre: c.titre, desc: c.desc, theme: "Quiet move", etapes: etapes.concat([boss]) });
    }
    cheminD.sections.push({ de: "actives", titre: "Stratégie", desc: "Quand rien n'est à prendre : bien placer, bien échanger, avoir un plan." });
    cheminD.aVenir = "À venir : les finales, les ouvertures.";
  }
  const dodo = ms => new Promise(r => setTimeout(r, ms));
  const jouer = async u => { debutEssai(legalCache.find(q => game.uci(q) === u), leconEtapes()[lecon_().e].exos[lecon_().x]); await dodo(1500); };
  const lecon_ = () => leconsEtat.actives;
  window.TQ = async nom => {
    await cheminPret(true); poser();
    window.checkBadges = () => {}; window.bxVerifier = () => {};
    if (nom === "chemin") {
      setMode("apprendre"); await dodo(500); apRendre(); await dodo(200);
      const S = [...document.querySelectorAll(".ap-section")]; (S[2] || document.body).scrollIntoView({ block: "start" }); window.scrollBy(0, -90);
      return S.length;
    }
    await cheminOuvrirChapitre(cheminIndex("actives"), "apprendre"); await dodo(400);
    const L = lecon_(); L.e = nom === "boss" ? 5 : 3; L.x = nom === "aussi" ? 1 : 0; L.faites = nom === "boss" ? [0, 1, 2, 3, 4] : [0, 1, 2];
    debutCharger(); await dodo(300);
    if (nom === "reussi") await jouer("f1d1");
    if (nom === "aussi") await jouer("f2f4");
    if (nom === "mieux") { await jouer("e3c4"); const s = document.getElementById("debutStatus"); s.className = "status"; }
    window.scrollTo(0, 0);
  };
})();
