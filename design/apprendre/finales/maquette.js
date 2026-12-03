/* Maquette de la section « Finales » (2026-12-02), lancee par captures.js dans
   la page francaise du site construit. Rien n'est ecrit dans le site : les
   chapitres 17 a 19 (textes.js, pose dans window.__FIN) sont ajoutes en
   memoire. Aucun element nouveau : tout ce qu'on voit existe deja. */
(function () {
  const D = window.__FIN, dodo = ms => new Promise(r => setTimeout(r, ms));
  let pose = false;
  function poser() {
    if (pose) return; pose = true;
    for (const c of D.chapitres) {
      CHEMIN_PLAN.push({ id: c.id, n: 5, boss: 1, s: 3, h: 1 });
      const B = c.boss;
      cheminD.chapitres.push({ id: c.id, titre: c.titre, desc: c.desc, etapes: c.etapes.concat([{ titre: B.titre, intro: B.intro, fen: B.fen, boss: { fen: B.fen, niveau: B.niveau, gagne: B.gagne, finale: true }, exos: [] }]) });
    }
    cheminD.sections.push({ de: D.section.de, titre: D.section.titre, desc: D.section.desc });
    cheminD.aVenir = "À venir : les ouvertures.";
  }
  const jouer = async u => { const ex = leconEtapes()[lecon.e].exos[lecon.x]; debutEssai(legalCache.find(q => game.uci(q) === u), ex); await dodo(1500); };
  window.FIN = async (nom, ch, e, x, coup) => {
    await cheminPret(true); poser();
    window.checkBadges = () => {}; window.bxVerifier = () => {};
    const s = document.createElement("style"); s.textContent = "#bravo{display:none!important}"; document.head.appendChild(s);
    if (nom === "chemin") {
      setMode("apprendre"); await dodo(500); apRendre(); await dodo(300);
      const S = [...document.querySelectorAll(".ap-section")]; S[S.length - 1].scrollIntoView({ block: "start" }); window.scrollBy(0, -90);
      return S.length;
    }
    for (const c of D.chapitres) if (!chemin.o.includes(c.id)) chemin.o.push(c.id);
    await cheminOuvrirChapitre(cheminIndex(ch), "apprendre"); await dodo(500);
    const L = leconsEtat[ch]; L.e = e; L.x = x; L.faites = Array.from({ length: e }, (_, k) => k);
    debutCharger(); await dodo(400);
    if (coup) await jouer(coup);
    if (nom === "boss" || nom === "boss-nulle") {
      const p = document.getElementById("leconTheme"), b = document.getElementById("btnLeconTheme"), c = D.chapitres.find(y => y.id === ch);
      p.classList.toggle("hide", !c.finale);
      b.textContent = "S'entraîner : " + t(c.finale === "kr" ? "Rook vs King" : "King and pawn") + " →";
      if (nom === "boss-nulle") { const n = document.getElementById("leconBossNote"); n.classList.remove("hide"); n.textContent = "Défaites et nulles contre ce boss : 1 sur 3. À trois, le chapitre suivant s'ouvre quand même."; }
    }
    window.scrollTo(0, 0);
  };
})();
