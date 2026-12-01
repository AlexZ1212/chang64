/* Maquette de la section « Tactique » de l'onglet Apprendre (2026-12-01).
   A coller dans la page francaise du site construit (src/site, servi par
   serveur_local.js), ou a lancer par captures.js. Rien n'est ecrit dans le
   code du site : les chapitres 10 a 13 sont ajoutes en memoire, avec une
   seule lecon remplie (chapitre 10, lecon 1) et l'ecran du boss.
   Usage : await TQ("chemin") ; cas : chemin, replie, lecon, reussi, boss. */
(function () {
  const sections = [
    { avant: "debut", nom: "Les bases", desc: "Les règles, les premiers mats, les premières tactiques. 9 chapitres." },
    { avant: "decouverte", nom: "Tactique", desc: "Les coups qui gagnent : découvrir, détourner, combiner, mater en trois. 4 chapitres." }
  ];
  const chapitres = [
    { id: "decouverte", titre: "La découverte et l'échec double", desc: "Une pièce s'écarte et en démasque une autre : l'échec à la découverte, l'échec double, la batterie." },
    { id: "detourner", titre: "Détourner et surcharger", desc: "Une pièce qui défend trop de choses, ou qu'on attire ailleurs, laisse tomber ce qu'elle gardait." },
    { id: "combinaisons", titre: "Les combinaisons en deux coups", desc: "Un premier coup qui force, puis celui qui gagne. Et le coup tranquille, qui ne donne ni échec ni prise." },
    { id: "mat3", titre: "Le mat en trois", desc: "Trois coups qui forcent le mat, et les mats célèbres : arabe, Anastasie, Boden, le legs de Philidor." }
  ];
  /* Position verifiee par Stockfish (profondeur 14) : Cc5+ et Cc3+ gagnent
     la dame, tout autre coup perd la partie (-540 et moins). */
  const lecon1 = {
    titre: "L'échec à la découverte",
    intro: "Quand ta pièce s'écarte et démasque un échec, l'adversaire doit d'abord sauver son roi. Pendant ce temps, la pièce qui s'est écartée peut attaquer ce qu'elle veut.",
    exos: [{
      fen: "r3k3/pp3ppp/8/8/q3N3/8/5PPP/4R1K1 w - - 0 1",
      sol: ["e4c5", "e4c3"],
      consigne: "Ta tour vise le roi noir, mais ton cavalier est devant. Écarte-le avec échec, et attaque la dame en même temps.",
      suite: ["e8d8", "c5a4"],
      apres: "Les Noirs doivent d'abord parer l'échec. Ta pièce qui s'est écartée prend la dame au coup suivant."
    }]
  };
  const autres = ["L'échec double", "Le mat par échec double", "La batterie", "Les rayons X"].map(t => ({ titre: t, intro: "…", exos: [lecon1.exos[0]] }));
  const boss = {
    titre: "Le boss : l'ordinateur plus fort, sans un fou",
    intro: "Bats l'ordinateur au niveau 2 : il commence avec un fou de moins. Cherche les pièces que tu peux écarter avec échec. Pas de pendule, et tu peux reprendre un coup.",
    fen: "rn1qkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    boss: { fen: "rn1qkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", niveau: 2, gagne: "Boss battu. Tu sais démasquer une attaque." },
    exos: []
  };
  let pose = false;
  function poser() {
    if (pose) return; pose = true;
    for (const c of chapitres) {
      CHEMIN_PLAN.push({ id: c.id, n: 5, boss: 1 });
      cheminD.chapitres.push({ id: c.id, titre: c.titre, desc: c.desc, theme: "Double attack", etapes: [lecon1].concat(autres, [boss]) });
    }
    cheminD.aVenir = "À venir : la stratégie, les finales, les ouvertures.";
  }
  /* Les titres de section, glisses dans la liste comme le ferait le code. */
  const style = document.createElement("style");
  style.textContent = ".ap-section{list-style:none;margin:14px 0 0}.ap-section:first-child{margin-top:0}" +
    ".ap-section h3{font-family:'Source Serif 4',Georgia,serif;font-size:21px;font-weight:600;color:var(--chalk);margin:0 0 2px;letter-spacing:-.01em}" +
    ".ap-section p{font-size:13px;color:var(--sage);margin:0;line-height:1.4}" +
    ".ap-section .ap-sec-num{display:block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--brass);margin-bottom:2px}" +
    ".ap-repli{display:flex;gap:12px;align-items:center;width:100%;text-align:left;background-color:var(--ink);border:1px solid var(--rule);border-radius:12px;padding:12px;color:var(--chalk);font:inherit;cursor:pointer}" +
    ".ap-repli b{display:block;font-family:'Source Serif 4',Georgia,serif;font-size:17px;font-weight:600}.ap-repli span.s{display:block;font-size:13px;color:var(--sage)}";
  document.head.appendChild(style);
  function sections_(replie) {
    const liste = document.getElementById("apChemin");
    sections.forEach((s, k) => {
      const b = liste.querySelector('.ap-chap[data-ch="' + s.avant + '"]'); if (!b) return;
      const li = document.createElement("li"); li.className = "ap-section";
      li.innerHTML = '<span class="ap-sec-num">Section ' + (k + 1) + "</span><h3>" + s.nom + "</h3><p>" + s.desc + "</p>";
      liste.insertBefore(li, b.parentNode);
    });
    if (replie) {
      /* Les bases finies : les neuf chapitres tiennent dans une seule carte. */
      const lis = [...liste.children], i0 = lis.findIndex(x => x.querySelector('[data-ch="debut"]')), i1 = lis.findIndex(x => x.querySelector('[data-ch="mat2"]'));
      for (let i = i0; i <= i1; i++) lis[i].style.display = "none";
      const li = document.createElement("li");
      li.innerHTML = '<button type="button" class="ap-chap fait" style="align-items:center"><span class="ap-num" aria-hidden="true">9</span><span class="ap-txt"><b>Les 9 chapitres sont finis</b><span class="ap-sub">Leçons finies, boss battus | Revoir →</span></span></button>';
      liste.insertBefore(li, lis[i0 + 1] ? lis[i0 + 1] : null);
    }
  }
  const dodo = ms => new Promise(r => setTimeout(r, ms));
  window.TQ = async nom => {
    await cheminPret(true); poser();
    window.checkBadges = () => {}; window.bxVerifier = () => {};
    if (nom === "chemin" || nom === "replie") {
      setMode("apprendre"); await dodo(500); apRendre(); sections_(nom === "replie");
      const cible = document.querySelector(nom === "replie" ? "#apChemin" : '.ap-chap[data-ch="mat2"]');
      if (cible) cible.scrollIntoView({ block: "start" }); window.scrollBy(0, -12);
      return;
    }
    const i = cheminIndex("decouverte");
    await cheminOuvrirChapitre(i, "apprendre"); await dodo(400);
    if (nom === "boss") { lecon.e = 5; lecon.x = 0; debutCharger(); await dodo(300); window.scrollTo(0, 0); return; }
    lecon.e = 0; lecon.x = 0; debutCharger(); await dodo(300);
    if (nom === "reussi") {
      const ex = leconEtapes()[0].exos[0], m = legalCache.find(q => game.uci(q) === ex.sol[0]);
      debutEssai(m, ex); await dodo(2600);
    }
    window.scrollTo(0, 0);
  };
})();
