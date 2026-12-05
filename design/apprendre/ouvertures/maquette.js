/* Maquette de la section « Ouvertures » (2026-12-03), lancee par captures.js dans
   la page francaise du site construit. Rien n'est ecrit dans le site : les
   chapitres 20 et 21 (textes.js, pose dans window.__OUV) sont ajoutes en
   memoire. Aucun element nouveau : seul l'echiquier est retourne au chapitre 21. */
(function () {
  const D = window.__OUV, dodo = ms => new Promise(r => setTimeout(r, ms));
  let pose = false;
  const av = debutCharger;
  debutCharger = function () {
    const r = av.apply(this, arguments), et = leconEtapes()[lecon.e], ex = et && et.exos[lecon.x];
    if ((ex && ex.noir) || (et && et.noir)) { flipped = true; render(); }
    return r;
  };
  function poser() {
    if (pose) return; pose = true;
    for (const c of D.chapitres) {
      CHEMIN_PLAN.push({ id: c.id, n: 5, boss: 1, s: 4, h: 1 });
      const B = c.boss;
      cheminD.chapitres.push({ id: c.id, titre: c.titre, desc: c.desc, etapes: c.etapes.concat([{ titre: B.titre, intro: B.intro, fen: B.fen, noir: B.noir, boss: { fen: B.fen, niveau: B.niveau, gagne: B.gagne }, exos: [] }]) });
    }
    cheminD.sections.push({ de: D.section.de, titre: D.section.titre, desc: D.section.desc });
    cheminD.aVenir = "À venir : défendre et sauver.";
  }
  const jouer = async u => { const ex = leconEtapes()[lecon.e].exos[lecon.x]; debutEssai(legalCache.find(q => game.uci(q) === u), ex); await dodo(ex.suite && ex.sol[0] === u ? 1800 : 1500); };
  window.OUV = async (nom, ch, e, x, coups) => {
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
    if (coups) for (const u of coups.split(" ")) await jouer(u);
    if (nom.startsWith("boss")) {
      await dodo(1200);
      await dodo(300);
      const c = D.chapitres.find(y => y.id === ch), p = document.getElementById("leconPlus");
      p.hidden = false; p.innerHTML = '<p class="tiroir-section lecons-titre">Pour aller plus loin</p>' + c.liens.map(l => '<p class="lecons-lien"><a href="/fr/ouvertures/' + l + '">' + D.noms[l] + " →</a></p>").join("");
    }
    window.scrollTo(0, nom === "boss-bas" ? 9999 : 0);
    return flipped;
  };
})();
