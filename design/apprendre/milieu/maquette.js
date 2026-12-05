/* Maquette de la section « Milieu de partie » (2026-12-05), lancee par captures.js dans
   la page francaise du site construit. Rien n'est ecrit dans le site : les
   chapitres 28 a 31 (textes.js, pose dans window.__DEF) sont ajoutes en memoire,
   apres des remplacants des chapitres 25 a 27, prepares a part. Aucun element nouveau. */
(function () {
  const D = window.__DEF, O = D.avant, dodo = ms => new Promise(r => setTimeout(r, ms));
  let pose = false;
  const av = debutCharger;
  debutCharger = function () {
    const r = av.apply(this, arguments), et = leconEtapes()[lecon.e], ex = et && et.exos[lecon.x];
    if ((ex && ex.noir) || (et && et.noir)) { flipped = true; render(); }
    return r;
  };
  function poser() {
    if (pose) return; pose = true;
    for (const c of O.chapitres.concat(D.chapitres)) {
      CHEMIN_PLAN.push({ id: c.id, n: 5, boss: 1, s: 4, h: 1 });
      const B = c.boss;
      cheminD.chapitres.push({ id: c.id, titre: c.titre, desc: c.desc, etapes: c.etapes.concat([{ titre: B.titre, intro: B.intro, fen: B.fen, noir: B.noir, boss: { fen: B.fen, niveau: B.niveau, gagne: B.gagne }, exos: [] }]) });
    }
    cheminD.sections.push({ de: O.section.de, titre: O.section.titre, desc: O.section.desc }, { de: D.section.de, titre: D.section.titre, desc: D.section.desc });
    cheminD.aVenir = "À venir : finales avancées.";
  }
  const jouer = async u => { const ex = leconEtapes()[lecon.e].exos[lecon.x]; debutEssai(legalCache.find(q => game.uci(q) === u), ex); await dodo(ex.suite && ex.sol[0] === u ? 1800 : 1500); };
  window.DEF = async (nom, ch, e, x, coups) => {
    await cheminPret(true); poser();
    window.checkBadges = () => {}; window.objAnnoncer = () => {}; window.bxVerifier = () => {};
    const s = document.createElement("style"); s.textContent = "#bravo{display:none!important}"; document.head.appendChild(s);
    if (nom === "chemin") {
      setMode("apprendre"); await dodo(500); apRendre(); await dodo(300);
      const S = [...document.querySelectorAll(".ap-section")]; S[S.length - 1].scrollIntoView({ block: "start" }); window.scrollBy(0, -90);
      return S.length;
    }
    for (const c of O.chapitres.concat(D.chapitres)) if (!chemin.o.includes(c.id)) chemin.o.push(c.id);
    await cheminOuvrirChapitre(cheminIndex(ch), "apprendre"); await dodo(500);
    const L = leconsEtat[ch]; L.e = e; L.x = x; L.faites = Array.from({ length: e }, (_, k) => k);
    debutCharger(); await dodo(1300);
    if (coups) for (const u of coups.split(" ")) await jouer(u);
    if (nom === "boss") await dodo(1500);
    window.scrollTo(0, 0);
    return flipped;
  };
})();
