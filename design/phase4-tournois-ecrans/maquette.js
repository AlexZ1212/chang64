/* Maquette des ecrans des tournois du week-end (phase 4, 30/11/2026).
   A coller dans la console du VRAI site construit (src/site, servi par
   serveur_local.js), connecte a un compte : elle dessine les ecrans avec les
   vraies classes CSS du site (cartes de Jouer, bloc .panel, compte a rebours
   de Ma ligue, liste des Meilleurs joueurs, bandeau du Sprint au-dessus de
   l'echiquier, fenetre de fin des duels), sur des donnees inventees.
   Rien n'est envoye au serveur.
   Usage : MQT.voir("carte") ; MQT.ecrans donne la liste. */
(function () {
  const E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  /* Picto du tournoi, dans la grammaire des pictos de Jouer : le pion de
     « Contre un joueur en ligne », et en accent la coupe Phosphor (celle de
     la ligne « Meilleurs joueurs » du menu) a la place du globe. */
  const COUPE = "M232,64H208V48a8,8,0,0,0-8-8H56a8,8,0,0,0-8,8V64H24A16,16,0,0,0,8,80V96a40,40,0,0,0,40,40h3.65A80.13,80.13,0,0,0,120,191.61V216H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16H136V191.58c31.94-3.23,58.44-25.64,68.08-55.58H208a40,40,0,0,0,40-40V80A16,16,0,0,0,232,64ZM48,120A24,24,0,0,1,24,96V80H48v32q0,4,.39,8ZM232,96a24,24,0,0,1-24,24h-.5a81.81,81.81,0,0,0,.5-8.9V80h24Z";
  const coupe = '<g transform="translate(12 -12) scale(.48)"><g transform="scale(.1875) translate(-128 -128)"><path fill="currentColor" d="' + COUPE + '"/></g></g>';
  const dessin = () => {
    const s = PICTOS.enligne, i = s.lastIndexOf('<g transform="translate(12 -12)');
    return i < 0 ? s : s.slice(0, i) + coupe + "</g>";
  };
  const picto = taille => '<span class="picto' + (taille ? " " + taille : "") + '" aria-hidden="true"><svg viewBox="-24 -24 48 48" focusable="false">' + dessin() + "</svg></span>";
  const tip = (id, texte) => '<button type="button" class="info-tip" aria-expanded="false" aria-controls="' + id + '" aria-label="Plus d\'infos">i</button>' +
    '</p><p class="info-tip-pop hide" id="' + id + '">' + E(texte) + "</p><p hidden>";

  const css = `
.tn-carte{grid-column:1/-1}
.jouer-carte .tn-meta{display:block;margin-top:6px;font-family:'JetBrains Mono',monospace;font-size:13px;color:var(--sage);white-space:nowrap;overflow-x:auto;scrollbar-width:none}
.jouer-carte .tn-meta::-webkit-scrollbar{display:none}
.jouer-carte .tn-quand{display:block;margin-top:8px;font-size:15px;font-weight:600;color:var(--chalk)}
.jouer-carte .tn-quand b{display:inline;letter-spacing:0;font-family:inherit;font-size:15px;color:var(--brass)}
.jouer-carte.verrou .tn-ferme{display:block;margin-top:8px;font-size:13.5px;line-height:1.5;color:var(--chalk)}
@media(min-width:761px){.tn-carte{flex-direction:row;align-items:center;gap:20px}.tn-carte .jouer-texte{flex:1}}
.tn-arene{max-width:560px;margin:0 auto}
.tn-tete{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.tn-tete .picto{flex:none;width:56px;height:56px;border-radius:var(--r)}
.tn-tete .picto svg{width:40px;height:40px}
.tn-tete h2{margin:0;font-family:'Source Serif 4',Georgia,serif;font-size:21px;font-weight:600;line-height:1.2}
.tn-tete small{display:block;margin-top:3px;font-family:'JetBrains Mono',monospace;font-size:12.5px;color:var(--sage);white-space:nowrap;overflow-x:auto;scrollbar-width:none}
.tn-tete small::-webkit-scrollbar{display:none}
.tn-arene .cpl-attente{margin:0 0 12px}
.tn-arene .rushbar{margin-bottom:12px}
.tn-arene .cpj-liste{margin:0 0 12px}
.tn-arene .btnrow{display:flex;gap:8px;justify-content:center;margin:0 0 14px}
.tn-arene .status{margin-bottom:12px}
.tn-arene .cp-note{text-align:center}
.tn-ligne{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;margin:0 0 12px;font-size:13px;color:var(--sage)}
.cpj-liste li .tn-pts{flex:none;font-family:'JetBrains Mono',monospace;font-size:14px;color:var(--chalk)}
.cpj-liste li .tn-nb{flex:none;width:44px;font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--sage);text-align:right}
.cpj-liste li .tn-joue{flex:none;width:8px;height:8px;border-radius:50%;background-color:var(--brass)}
.cpj-liste li .tn-libre{flex:none;width:8px;height:8px}
.cpj-liste li.tn-sep{min-height:0;padding:2px 10px;border-bottom:0;justify-content:center;color:var(--sage)}
#tnBandeau{margin-bottom:8px}
.tn-podium{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:end;gap:6px;margin:6px 0 14px}
.tn-marche{display:flex;flex-direction:column;align-items:center;min-width:0}
.tn-marche .popin-medaille{width:56px;height:56px;margin:0 0 6px}
.tn-marche.m1 .popin-medaille{width:72px;height:72px}
.tn-marche span{max-width:100%;font-size:13px;font-weight:600;color:var(--chalk);white-space:nowrap;overflow-x:auto;scrollbar-width:none}
.tn-marche span::-webkit-scrollbar{display:none}
.tn-marche i{display:flex;align-items:flex-start;justify-content:center;width:100%;margin-top:6px;padding-top:6px;border-radius:var(--r) var(--r) 0 0;background-color:var(--raise);border:1px solid var(--rule);border-bottom:0;font-style:normal;font-family:'JetBrains Mono',monospace;font-size:15px;font-weight:700;color:var(--brass)}
.tn-marche.m1 i{height:58px}.tn-marche.m2 i{height:40px}.tn-marche.m3 i{height:28px}
.tn-badge{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:10px 12px;border:1px solid var(--rule);border-radius:var(--r);background-color:var(--ink);font-size:13.5px;color:var(--chalk)}
.tn-badge .popin-medaille{flex:none;width:40px;height:40px;margin:0}
`;
  let st = document.getElementById("mqtStyle");
  if (!st) { st = document.createElement("style"); st.id = "mqtStyle"; document.head.appendChild(st); }
  st.textContent = css;

  /* ----- Donnees inventees ----- */
  const TOP = [["Lune88", 6, 3, 1], ["Cavalier_noir", 5, 3, 0], ["Tigre_vert", 4, 2, 0], ["FouRapide", 4, 3, 1], ["Plume_12", 4, 3, 0],
    ["Etoile_bleue", 3, 2, 1], ["Pingouin_7", 2, 2, 0], ["Roi_des_pions", 2, 3, 1], ["Marmotte", 1, 2, 1], ["Zebre_44", 0, 1, 1]];
  const liste = (n, moi) => '<ol class="cpj-liste">' + TOP.slice(0, n).map((x, i) => "<li" + (x[0] === moi ? ' class="cpj-moi"' : "") + '><span class="cpj-rang">' + (i + 1) + "</span>" +
    '<span class="cpj-nom">' + E(x[0]) + (x[0] === moi ? " <em>(Toi)</em>" : "") + "</span>" +
    '<span class="' + (x[3] ? "tn-joue" : "tn-libre") + '"' + (x[3] ? ' title="En partie"' : "") + "></span>" +
    '<span class="tn-nb">' + x[2] + " p.</span>" + '<b class="tn-pts">' + x[1] + " pts</b></li>").join("") + "</ol>";

  function jouer(carteHtml) {
    if (typeof duelFermer === "function") duelFermer();
    if (typeof menuFermer === "function") menuFermer();
    setMode("jouer");
    document.querySelectorAll(".mqt").forEach(e => e.remove());
    const g = document.querySelector("#pane-jouer .jouer-cartes");
    g.hidden = false;
    if (carteHtml) g.insertAdjacentHTML("afterbegin", carteHtml);
    window.scrollTo(0, 0);
  }
  function arene(html) {
    jouer();
    document.querySelector("#pane-jouer .jouer-cartes").hidden = true;
    document.getElementById("pane-jouer").insertAdjacentHTML("afterbegin", '<div class="panel tn-arene mqt">' + html + "</div>");
    window.scrollTo(0, 0);
  }
  const carte = (classe, meta, quand, go) => '<button type="button" class="jouer-carte tn-carte mqt' + (classe ? " " + classe : "") + '">' + picto("grand") +
    '<span class="jouer-texte"><b>Tournoi du samedi</b><span class="tn-meta">17:00 · 30 min · Blitz 5+3</span>' + quand + (go ? '<span class="jouer-go">' + go + "</span>" : "") + "</span></button>";
  const tete = (reste, sous) => '<div class="tn-tete">' + picto() + '<div style="min-width:0;flex:1"><h2>Tournoi du samedi</h2><small>' + sous + "</small></div></div>" +
    (reste ? '<div class="rushbar"><span class="rushitem"><b>' + reste[0] + "</b><span>Reste</span></span><span class=\"rushitem\"><b>" + reste[1] + "</b><span>Rang</span></span><span class=\"rushitem\"><b>" + reste[2] + "</b><span>Points</span></span></div>" : "");

  const ecrans = {
    /* A. La carte dans Jouer, des heures avant. */
    carte() {
      jouer(carte("", "", '<span class="tn-quand">Commence dans <b>2 h 14</b></span><span class="jouer-desc">Une arène de 30 minutes : tu enchaînes les parties, chaque victoire rapporte 2 points. Inscription 10 minutes avant.</span>', "Les règles →"));
    },
    /* A bis. Les inscriptions sont ouvertes (10 minutes avant). */
    carteOuverte() {
      jouer(carte("", "", '<span class="tn-quand">Commence dans <b>7:42</b> · 12 inscrits</span>', "J'entre →"));
    },
    /* A ter. En cours : on peut encore entrer. */
    carteEnCours() {
      jouer(carte("", "", '<span class="tn-quand">En cours · reste <b>18 min</b> · 23 joueurs</span>', "J'entre →"));
    },
    /* G. Ferme : fiche privee, puis eleve d'une classe. */
    fermePrive() {
      jouer(carte("verrou", "", '<span class="tn-quand">Commence dans <b>2 h 14</b></span><span class="tn-ferme">Les tournois sont ouverts à tous les membres. Ta fiche privée les ferme.</span>', ""));
    },
    fermeClasse() {
      jouer(carte("verrou", "", '<span class="tn-quand">Commence dans <b>2 h 14</b></span><span class="tn-ferme">Fermé tant que tu es dans une classe.</span>', ""));
    },
    /* B. Inscrit, avant 17 h. */
    inscrit() {
      arene(tete(null, "17:00 · 30 min · Blitz 5+3") +
        '<div class="cpl-attente"><b>6:12</b><span>avant la première partie</span></div>' +
        '<div class="tn-ligne"><span>12 inscrits</span></div>' +
        '<p class="cp-note">Garde cette page ouverte : tu n\'es apparié que si elle l\'est. ' + tip("mqtTip1", "Chaque partie : victoire 2 points, nulle 1, défaite 0. Une nouvelle partie part toute seule après la précédente. 30 secondes pour jouer ton premier coup. La pendule ne s'arrête jamais.") + "</p>" +
        '<div class="btnrow"><button type="button" class="btn">Sortir du tournoi</button></div>');
    },
    /* C. Entre deux parties : le prochain adversaire arrive. */
    attente() {
      arene(tete(["18:42", "3e", "4"], "Blitz 5+3 · 23 joueurs · 9 parties en cours") +
        '<div class="cpl-attente"><b>0:05</b><span>avant ta prochaine partie</span></div>' +
        '<div class="btnrow"><button type="button" class="btn">Faire une pause</button></div>' +
        '<p class="eyebrow">Classement</p>' + liste(6, "Tigre_vert") + '<p class="cp-note">23 joueurs · le point : en partie</p>');
    },
    /* C bis. Personne de libre : on attend. */
    attenteSeul() {
      arene(tete(["18:42", "3e", "4"], "Blitz 5+3 · 23 joueurs · 11 parties en cours") +
        '<div class="status">On cherche ton adversaire… Les parties en cours vont bientôt finir.</div>' +
        '<div class="btnrow"><button type="button" class="btn">Faire une pause</button></div>' +
        '<p class="eyebrow">Classement</p>' + liste(6, "Tigre_vert"));
    },
    /* C ter. En pause (d'office : deux premiers coups non joues). */
    pause() {
      arene(tete(["18:42", "3e", "4"], "Blitz 5+3 · 23 joueurs · 9 parties en cours") +
        '<div class="status">Tu es en pause : tu n\'as pas joué ton premier coup deux fois de suite. Reprends quand tu es prêt.</div>' +
        '<div class="btnrow"><button type="button" class="btn primary">Reprendre</button></div>' +
        '<p class="eyebrow">Classement</p>' + liste(6, "Tigre_vert"));
    },
    /* D. La partie, avec le bandeau du tournoi au-dessus de l'echiquier. */
    partie() {
      if (typeof duelFermer === "function") duelFermer();
      document.querySelectorAll(".mqt").forEach(e => e.remove());
      setMode("friend"); directId = "abcdefghjkmn";
      directRecu({ id: "abcdefghjkmn", n: 1, phase: "jeu", moi: "b", b: "Tigre_vert", nr: "Lune88", coups: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"], cad: [300, 3], tb: 251000, tn: 268000, la: { b: 1, n: 1 }, nulle: "", rev: {}, fin: null, ar: "2026-12-05-17" });
      const c = document.getElementById("clockTop");
      c.insertAdjacentHTML("beforebegin", '<div class="rushbar mqt" id="tnBandeau"><span class="rushitem"><b>18:42</b><span>Tournoi</span></span><span class="rushitem"><b>3e</b><span>Rang</span></span><span class="rushitem"><b>4</b><span>Points</span></span></div>');
      window.scrollTo(0, 0);
    },
    /* E. Le classement en direct, plus bas dans l'arene. */
    classement() {
      arene(tete(["12:05", "3e", "4"], "Blitz 5+3 · 23 joueurs · 9 parties en cours") +
        '<div class="cpl-attente"><b>0:03</b><span>avant ta prochaine partie</span></div>' +
        '<p class="eyebrow">Classement</p>' + liste(10, "Tigre_vert") + '<p class="cp-note">20 premiers, puis toi · le point : en partie</p>');
      const t = document.querySelector(".tn-arene .eyebrow"); if (t) t.scrollIntoView();
    },
    /* E bis. Apres la 30e minute, des parties finissent encore. */
    prolongation() {
      arene(tete(["0:00", "3e", "6"], "Blitz 5+3 · 23 joueurs · 3 parties en cours") +
        '<div class="status">Plus de nouvelle partie. Classement provisoire : encore 3 parties en cours.</div>' +
        '<p class="eyebrow">Classement</p>' + liste(6, "Tigre_vert"));
    },
    /* F. La fin : la fenetre des duels, avec le podium. */
    fin(badge) {
      jouer();
      const marche = (m, nom, med) => '<div class="tn-marche m' + m + '"><span class="popin-medaille" data-medaille="' + med + '" aria-hidden="true"></span><span>' + E(nom) + "</span><i>" + m + "</i></div>";
      duelOuvrir('<p class="bilan-entete">Tournoi du samedi terminé</p><h2 id="duelTitre">5e sur 23</h2><p class="bilan-sous">3 victoires, 1 nulle, 1 défaite · 7 points</p>' +
        '<div class="tn-podium">' + marche(2, "Cavalier_noir", "mp_victoire") + marche(1, "Lune88", "mp_victoire") + marche(3, "Plume_12", "mp_victoire") + "</div>" +
        '<div class="bilan-tuiles"><div class="bilan-tuile" style="--i:0"><b>812 → 838</b><span>Elo Blitz</span></div><div class="bilan-tuile" style="--i:1"><b>5</b><span>Parties</span></div></div>' +
        (badge ? '<div class="tn-badge"><span class="popin-medaille" data-medaille="mp_1" aria-hidden="true"></span><span>Badge gagné : Premier tournoi</span></div>' : "") +
        '<div class="duel-boutons"><button type="button" class="btn" data-duel-premier>Revoir mes parties</button><button type="button" class="btn" data-duel-fermer>Fermer</button></div>');
      /* Les trois metaux du site sur les marches. */
      setTimeout(() => {
        for (const [m, metal] of [[1, "or"], [2, "argent"], [3, "bronze"]]) {
          const e = document.querySelector(".tn-marche.m" + m + " .popin-medaille"), md = bxMedailles.mp_victoire, avant = md[0];
          md[0] = metal; try { e.innerHTML = bxMedaille("mp_victoire", true); } finally { md[0] = avant; }
        }
      }, 300);
    },
    finBadge() { ecrans.fin(true); }
  };
  window.MQT = { voir(n) { ecrans[n](); }, ecrans: Object.keys(ecrans) };
})();
