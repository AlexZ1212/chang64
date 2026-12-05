/* Maquette de la section « Autour de l'échiquier » (2026-12-05), lancee par captures.js
   dans la page francaise du site construit. Rien n'est ecrit dans le site : les
   chapitres 39 a 41 (textes.js, pose dans window.__NOS) sont ajoutes en memoire,
   apres 14 chapitres vides qui tiennent la place des chapitres 25 a 38 (preparés
   par d'autres sessions). Chapitre 40 : le vrai plateau du makruk (makruk.js), ou
   les pieces sont deplacees a la main pour montrer une position de lecon.
   Aucun element nouveau. */
(function () {
  const D = window.__NOS, dodo = ms => new Promise(r => setTimeout(r, ms));
  let pose = false;
  function poser() {
    if (pose) return; pose = true;
    for (let k = 25; k <= 38; k++) {
      const id = "vide" + k;
      CHEMIN_PLAN.push({ id, n: 1, boss: 0, s: cheminD.sections.length - 1, h: 1 });
      cheminD.chapitres.push({ id, titre: "Chapitre en préparation", desc: "Préparé par une autre session.", etapes: [{ titre: "-", intro: "-", exos: [] }] });
    }
    for (const c of D.chapitres) {
      CHEMIN_PLAN.push({ id: c.id, n: c.etapes.length, boss: 1, s: cheminD.sections.length, h: 1 });
      const B = c.boss;
      cheminD.chapitres.push({ id: c.id, titre: c.titre, desc: c.desc, etapes: c.etapes.concat([{ titre: B.titre, intro: B.intro, fen: B.fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", boss: { fen: B.fen, niveau: B.niveau, gagne: B.gagne }, exos: [] }]) });
    }
    cheminD.sections.push({ de: D.section.de, titre: D.section.titre, desc: D.section.desc });
    cheminD.aVenir = "";
  }
  const jouer = async u => { const ex = leconEtapes()[lecon.e].exos[lecon.x]; debutEssai(legalCache.find(q => game.uci(q) === u), ex); await dodo(ex.suite && ex.sol[0] === u ? 1800 : 1500); };
  /* Plateau du makruk : on part de la position de depart et on deplace les
     pieces a la main (chaque type existe dans le depart, sauf le bia ngai). */
  async function makruk(fen, consigne, coup) {
    if (!window.ouvrirMakruk) { const p = document.getElementById("changPorte"); if (p) p.click(); for (let k = 0; k < 50 && !window.ouvrirMakruk; k++) await dodo(100); }
    window.ouvrirMakruk(document.body); await dodo(600);
    const R = document.getElementById("makruk"), cases = [...R.querySelector("#mkPlateau").children];
    const nom = el => el.getAttribute("aria-label") || "";
    const modele = {};
    for (const el of cases) { const p = el.querySelector(".piece"); if (!p) continue; const l = nom(el).split(", ")[1]; if (l && !modele[l]) modele[l] = p.outerHTML; }
    const NOMS = { k: "khun", m: "met", s: "khon", n: "ma", r: "rua", p: "bia" };
    const parCase = {};
    fen.split(" ")[0].split("/").forEach((l, i) => { let x = 0; for (const ch of l) { if (/\d/.test(ch)) { x += +ch; continue; } parCase["abcdefgh"[x] + (8 - i)] = ch; x++; } });
    for (const el of cases) {
      const q = el.querySelector(".piece"); if (q) q.remove();
      const c = nom(el).split(",")[0], ch = parCase[c]; if (!ch) continue;
      const blanc = ch === ch.toUpperCase(), k = ch.toLowerCase();
      const cle = Object.keys(modele).find(n => n.toLowerCase().includes(NOMS[k] || "zz") && n.toLowerCase().includes(blanc ? "blanc" : "noir"));
      if (cle) el.insertAdjacentHTML("afterbegin", modele[cle]);
    }
    for (const el of cases) el.classList.remove("last", "sel", "check");
    if (coup) for (const el of cases) if ([coup.slice(0, 2), coup.slice(2, 4)].includes(nom(el).split(",")[0])) el.classList.add("last");
    R.querySelectorAll(".chips, #mkAnnuler").forEach(e => { e.style.display = "none"; }); const nv = [...R.querySelectorAll("button")].find(b => /Nouvelle partie/.test(b.textContent)); if (nv && !/boss/.test(consigne)) nv.style.display = "none";
    const etat = R.querySelector("#mkEtat"); if (etat) etat.textContent = consigne;
    const cpt = R.querySelector("#mkCompte"); if (cpt) cpt.textContent = "Chapitre 40 | Leçon 2 sur 5 | Exercice 2 sur 2";
  }
  window.NOS = async (nom, ch, e, x, coups) => {
    await cheminPret(true); poser();
    window.checkBadges = () => {}; window.objAnnoncer = () => {}; window.bxVerifier = () => {};
    const s = document.createElement("style"); s.textContent = "#bravo{display:none!important}"; document.head.appendChild(s);
    if (nom === "chemin") {
      setMode("apprendre"); await dodo(500); apRendre(); await dodo(300);
      const S = [...document.querySelectorAll(".ap-section")]; S[S.length - 1].scrollIntoView({ block: "start" }); window.scrollBy(0, -90);
      return S.length;
    }
    if (nom === "makruk") { await makruk(ch, e, x); return true; }
    for (const c of D.chapitres) if (!chemin.o.includes(c.id)) chemin.o.push(c.id);
    await cheminOuvrirChapitre(cheminIndex(ch), "apprendre"); await dodo(500);
    const L = leconsEtat[ch]; L.e = e; L.x = x; L.faites = Array.from({ length: e }, (_, k) => k);
    debutCharger(); await dodo(1300);
    if (coups) for (const u of coups.split(" ")) await jouer(u);
    if (nom === "boss") await dodo(1500);
    window.scrollTo(0, 0);
    return true;
  };
})();
