/* Maquette du TOURNOI DE CLASSE (phase 4, chantier 33, 2026-12-01). Rien n'est
   code : ce fichier dessine les ecrans a venir dans le VRAI site construit
   (src/site, servi par serveur_local.js), avec ses composants (cartes et
   lignes de « Mes classes », arene, classement, podium et fenetre de fin des
   tournois du week-end), sur des donnees inventees. Rien n'est envoye au
   serveur : les reponses de /api/groupe/ sont remplacees.
   Usage, sur la page /fr/ : await MTC.voir("profTableau") ; MTC.ecrans donne
   la liste. capturer.js prend toutes les captures. */
(function () {
  const E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const MIN = 60000;
  const PSEUDOS = ["Lune88", "Tigre_vert", "Cavalier_noir", "FouRapide", "Plume_12", "Etoile_bleue", "Pingouin_7", "Roi_des_pions", "Marmotte", "Zebre_44", "Hibou_3", "Comete",
    "Renard_roux", "Loutre_9", "Petit_fou", "Tour_d_ivoire", "Girafe_22", "Pion_malin", "Koala_5", "Dragon_vert", "Souris_8", "Panda_11", "Lynx_4", "Castor_6"];
  /* Classement invente : [pseudo, points, parties, en partie]. */
  const TOP = [["Lune88", 8, 4, 1], ["Cavalier_noir", 7, 4, 0], ["Tigre_vert", 6, 4, 0], ["FouRapide", 6, 5, 1], ["Plume_12", 5, 4, 1], ["Etoile_bleue", 5, 4, 0], ["Pingouin_7", 4, 3, 1],
    ["Roi_des_pions", 4, 4, 1], ["Marmotte", 4, 4, 0], ["Zebre_44", 3, 3, 1], ["Hibou_3", 3, 4, 1], ["Comete", 3, 4, 0], ["Renard_roux", 2, 3, 1], ["Loutre_9", 2, 3, 1],
    ["Petit_fou", 2, 4, 1], ["Tour_d_ivoire", 2, 4, 0], ["Girafe_22", 1, 3, 1], ["Pion_malin", 1, 3, 1], ["Koala_5", 1, 4, 1], ["Dragon_vert", 0, 3, 1], ["Souris_8", 0, 3, 0], ["Panda_11", 0, 2, 1]];

  /* ----- Le serveur invente ----- */
  let role = "prof";
  const vraiFetch = window.__mtcFetch || (window.__mtcFetch = window.fetch.bind(window));
  const semaine = () => { const d = new Date(); d.setUTCHours(12, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  window.fetch = async (u, o) => {
    const s = String(u), rep = (j, st) => new Response(JSON.stringify(j), { status: st || 200, headers: { "Content-Type": "application/json" } });
    if (s.includes("/api/groupe/liste")) {
      return rep(role === "prof"
        ? { crees: [{ id: 7, sorte: 1, code: "K7QM3P", ouvert: 1, n: 24, max: 40, cree: Date.now() - 30 * 864e5, epreuves: [] }], rejoints: [], max: { crees: 10, rejoints: 3, epreuves: 3 } }
        : { crees: [], rejoints: [{ id: 7, sorte: 1, prof: "M_Lefort", n: 24, depuis: Date.now() - 20 * 864e5, epreuves: [] }], max: { crees: 10, rejoints: 3, epreuves: 3 } });
    }
    if (s.includes("/api/groupe/tableau")) {
      const membres = PSEUDOS.map((p, i) => ({ p, s: Math.max(0, 42 - 2 * i), n: 910 - 6 * i, j: Math.max(0, 6 - (i >> 2)), venu: i < 20 ? 1 : 0, jours: i < 20 ? 0 : 9, depuis: Date.now() - 20 * 864e5,
        a: [["regles", 6, 0], ["securite", 3, 0]], o: [], pa: [Math.max(0, 5 - (i >> 2)), 2, 1, 1] }));
      return rep(role === "prof"
        ? { role: "prof", id: 7, sorte: 1, code: "K7QM3P", ouvert: 1, cree: Date.now() - 30 * 864e5, semaine: semaine(), max: 40, parties_max: 30, membres, themes: [], epreuves: [] }
        : { role: "membre", id: 7, sorte: 1, prof: "M_Lefort", semaine: semaine(), membres: membres.map(m => ({ p: m.p, s: m.s })), epreuves: [] });
    }
    if (s.includes("/api/")) return rep({ erreur: "session" }, 401);
    return vraiFetch(u, o);
  };

  /* ----- Les styles a ajouter au site (tres peu : tout le reste existe) ----- */
  let st = document.getElementById("mtcStyle");
  if (!st) { st = document.createElement("style"); st.id = "mtcStyle"; document.head.appendChild(st); }
  st.textContent = `
#menuClassesVue .mt-meta{margin:0 0 4px;font-family:'JetBrains Mono',monospace;font-size:12.5px;color:var(--sage);white-space:nowrap;overflow-x:auto;scrollbar-width:none}
#menuClassesVue .mt-meta::-webkit-scrollbar{display:none}
#menuClassesVue .mt-prochain .cp-note{margin:8px 0 10px}
.tn-arene .cl-themes{margin:0 0 14px}
.tn-arene .tn-prof{margin:0 0 12px;font-size:13px;color:var(--sage);text-align:center}
.cl-grand .tn-liste{max-width:720px;margin:14px auto;font-size:17px}
.cl-grand .tn-liste li{min-height:46px;font-size:17px}
.cl-grand .tn-liste .cpj-rang{font-size:17px}
.cl-grand .tn-podium{max-width:520px;margin:18px auto 8px}
`;

  /* ----- Outils ----- */
  const heure = ms => new Intl.DateTimeFormat("fr", { hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
  const jour = ms => new Intl.DateTimeFormat("fr", { weekday: "long", day: "numeric", month: "long" }).format(new Date(ms));
  const sect = s => '<p class="tiroir-section">' + E(s) + "</p>";
  const note = s => '<p class="cp-note">' + s + "</p>";
  const chips = (liste, choisi) => '<div class="defile cl-fin"><div class="tc-cats">' + liste.map(x => '<button type="button" aria-pressed="' + (x === choisi) + '">' + E(x) + "</button>").join("") + "</div></div>";
  const tip = (id, texte) => '<button type="button" class="info-tip" aria-expanded="false" aria-controls="' + id + '" aria-label="Plus d\'infos">i</button></p><p class="info-tip-pop cl-bulle hide" id="' + id + '">' + E(texte) + "</p><p hidden>";
  const retour = '<button type="button" class="linkbtn cp-lien">Retour</button>';
  const classement = (n, moi) => '<ol class="cpj-liste tn-liste">' + TOP.slice(0, n).map((x, i) => tnLigne(i + 1, x[0], x[1], x[2], x[3], x[0] === moi)).join("") + "</ol>";
  const fige = n => TOP.slice(0, n).map(x => [x[0], x[1], x[2], 0]);
  function podium() {
    const marche = (x, rang) => '<div class="tn-marche m' + rang + '"><span class="popin-medaille tn-metal" data-metal="' + ["or", "argent", "bronze"][rang - 1] + '" aria-hidden="true"></span><span class="tn-nom">' + E(x[0]) + "</span><i>" + rang + "</i></div>";
    return '<div class="tn-podium">' + marche(TOP[1], 2) + marche(TOP[0], 1) + marche(TOP[2], 3) + "</div>";
  }
  async function medailles() {
    if (typeof bxCharger === "function") await bxCharger();
    for (const e of document.querySelectorAll(".tn-metal")) {
      const md = bxMedailles.mp_victoire, avant = md[0];
      md[0] = e.dataset.metal;
      try { e.innerHTML = bxMedaille("mp_victoire", true); } finally { md[0] = avant; }
    }
  }
  async function pret(membre) {
    await lotCharger("compte"); await lotCharger("tournoi");
    role = membre ? "eleve" : "prof";
    cp = membre ? { pseudo: "Tigre_vert", cle: "tigre_vert", version: 1, dev: "x", n: 0, sync: 0, classe: 1, groupes: 1, crees: 0, aJouer: 0, prive: 1 }
      : { pseudo: "M_Lefort", cle: "m_lefort", version: 1, dev: "x", n: 0, sync: 0, classe: 0, groupes: 0, crees: 1, aJouer: 0 };
    prog.classesNoms = { 7: "CM2 B" };
    window.checkBadges = () => {}; window.bxVerifier = () => {};
    const bv = document.getElementById("bravo"); if (bv) bv.hidden = true;
    if (typeof duelFermer === "function") duelFermer();
    const g = document.getElementById("cpjGrand"); if (g) g.classList.remove("ouvert");
    TN.ecart = 0; TN.refus = ""; TN.apercu = 0;
  }
  /* Un ecran du menu « Mes classes » / « Ma classe », dessine par le vrai site, puis complete. */
  async function menu(vue, donnee) {
    setMode("jouer");
    menuOuvrir();
    menuVue(vue === "maClasse" ? "maClasse" : "classes");
    await pause(500);
    if (vue !== "classes" && vue !== "maClasse") clVue(vue, donnee);
    await pause(700);
    return document.getElementById("menuClassesVue");
  }
  const titre = s => { document.getElementById("menuTitre").textContent = s; };
  const avantSection = (v, texte, html) => {
    const p = Array.from(v.querySelectorAll(".tiroir-section")).find(x => x.textContent.trim() === texte);
    if (p) p.insertAdjacentHTML("beforebegin", html); else v.insertAdjacentHTML("beforeend", html);
    return p;
  };
  const montrer = (v, sel) => { const e = v.querySelector(sel); if (e) { v.scrollTop = 0; v.scrollTop = e.getBoundingClientRect().top - v.getBoundingClientRect().top - 8; } };
  /* L'arene (onglet Jouer) : le vrai cadre du site, avec le contenu donne. */
  async function arene(html) {
    if (typeof menuFermer === "function") menuFermer();
    window.tnFilOuvrir = () => {}; window.tnFilFermer = () => {};
    window.tnAreneHtml = () => html;
    TN.vue = "c-maquette"; TN.id = "c-maquette"; TN.dessin = "";
    setMode("tournoi");
    await pause(300);
    tnRendre();
    await medailles();
    window.scrollTo(0, 0);
  }
  const tete = (nom, sous, tuiles) => '<div class="tn-tete">' + tnPicto(false) + '<div class="tn-tete-texte"><h2>' + E(nom) + "</h2><small>" + E(sous) + "</small></div></div>" +
    (tuiles ? '<div class="rushbar">' + tuiles.map(x => '<span class="rushitem">' + (typeof x[0] === "number" ? tnCompte(x[0]) : "<b>" + E(x[0]) + "</b>") + "<span>" + E(x[1]) + "</span></span>").join("") + "</div>" : "");
  const attente = (quand, legende) => '<div class="cpl-attente">' + tnCompte(quand) + "<span>" + E(legende) + "</span></div>";
  const statut = s => '<div class="status" role="status">' + E(s) + "</div>";
  const boutons = l => '<div class="btnrow">' + l.map(x => '<button type="button" class="btn' + (x[1] ? " primary" : "") + '">' + E(x[0]) + "</button>").join("") + "</div>";
  const regles = '<p class="cp-note">Garde cette page ouverte : tu n\'es apparié que si elle l\'est. <button type="button" class="info-tip" aria-label="Plus d\'infos">i</button></p>';

  const carteProf = (titreC, lignes, quand, btns) => '<div class="cpd-carte mt-prochain"><p class="cpd-titre">' + E(titreC) + "</p>" + lignes.map(x => '<p class="mt-meta">' + E(x) + "</p>").join("") + '<p class="cp-note">' + E(quand) + "</p>" +
    (btns.length ? '<div class="cpd-boutons">' + btns.map(x => '<button type="button" class="btn' + (x[1] ? " primary" : "") + '">' + E(x[0]) + "</button>").join("") + "</div>" : "") + "</div>";

  const ecrans = {
    /* ===== L'enseignant ===== */
    /* 1. Le tableau de la classe : une rubrique « Tournoi de la classe », au-dessus des epreuves. */
    async profTableau() {
      await pret(false);
      const v = await menu("tableau", 7);
      avantSection(v, "Épreuves", '<p class="tiroir-section" id="mtcT">Tournoi</p>' +
        note("Une arène entre élèves de la classe : chacun enchaîne les parties contre ses camarades, et le classement se fait en direct.") +
        '<button type="button" class="btn primary cp-large">Nouveau tournoi</button>');
      montrer(v, "#mtcT");
    },
    /* 2. Nouveau tournoi : maintenant. */
    async profNouveau(choisie) {
      await pret(false);
      const v = await menu("tableau", 7);
      titre("Nouveau tournoi");
      const dans = Date.now() + 26 * 3600e3, jours = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const d = Date.now() + k * 864e5; return k === 0 ? "Aujourd'hui" : k === 1 ? "Demain" : jour(d); });
      v.innerHTML = sect("Début") + chips(["Maintenant", "À une heure choisie"], choisie ? "À une heure choisie" : "Maintenant") +
        (choisie ? '<label class="cp-champ"><span>Jour</span><select>' + jours.map((x, i) => "<option" + (i === 1 ? " selected" : "") + ">" + E(x) + "</option>").join("") + "</select></label>" +
          '<label class="cp-champ"><span>Heure</span><select>' + Array.from({ length: 64 }, (_, i) => { const h = String(7 + (i >> 2)).padStart(2, "0") + ":" + String((i & 3) * 15).padStart(2, "0"); return "<option" + (h === "14:00" ? " selected" : "") + ">" + h + "</option>"; }).join("") + '</select><small>À ton heure. L\'entrée ouvre 10 minutes avant.</small></label>'
          : note("La première partie part 3 minutes après, le temps que chacun entre.")) +
        sect("Cadence") + chips(["Blitz 3+2", "Blitz 5+3", "Rapide 10+5"], "Blitz 5+3") +
        sect("Durée") + chips(["20 min", "30 min", "45 min", "60 min"], "30 min") +
        '<p class="cp-note">Seuls les élèves de la classe entrent. ' + tip("mtcBulle", "Chaque partie : victoire 2 points, nulle 1, défaite 0. Une nouvelle partie part toute seule après la précédente. À la fin de la durée, plus aucune partie ne commence ; celles en cours vont à leur terme.") + "</p>" +
        '<button type="button" class="btn primary cp-large">Lancer le tournoi</button>' + retour;
      v.scrollTop = 0; void dans;
    },
    async profNouveauHeure() { await ecrans.profNouveau(true); },
    /* 3. Le tournoi est annonce : la carte dans le tableau de la classe. */
    async profAnnonce() {
      await pret(false);
      const v = await menu("tableau", 7), debut = Date.now() + 134 * MIN;
      avantSection(v, "Épreuves", '<p class="tiroir-section" id="mtcT">Tournoi</p>' +
        '<p class="cp-msg cp-ok" role="status">Tournoi lancé. Tes élèves le trouvent dans Jouer, et dans Menu, Ma classe.</p>' +
        carteProf("Aujourd'hui à " + heure(debut), ["30 min | Blitz 5+3"], "Commence dans 2 h 14", [["Suivre", 1], ["Annuler"]]));
      montrer(v, "#mtcT");
    },
    /* 4. Suivre, avant le debut : qui est entre. */
    async profAvant() {
      await pret(false);
      const debut = Date.now() + 161e3;
      await arene(tete("Tournoi de CM2 B", heure(debut) + " | 30 min | Blitz 5+3") + attente(debut, "avant la première partie") +
        '<p class="tn-ligne">14 élèves sur 24 sont entrés</p>' +
        '<div class="cl-themes">' + PSEUDOS.slice(0, 14).map(p => "<span>" + E(p) + "</span>").join("") + "</div>" +
        '<p class="tn-prof">Tu suis le tournoi sans jouer.</p>' + boutons([["Jouer aussi"], ["Annuler le tournoi"]]));
    },
    /* 5. Suivre, pendant : tout le classement, en direct. */
    async profSuivre() {
      await pret(false);
      const fin = Date.now() + 18 * MIN + 42e3;
      await arene(tete("Tournoi de CM2 B", heure(fin - 30 * MIN) + " | 30 min | Blitz 5+3", [[fin, "Reste"], ["22", "Joueurs"], ["9", "En cours"]]) +
        boutons([["Afficher en grand"], ["Terminer maintenant"]]) +
        '<p class="eyebrow">Classement</p>' + classement(22, "") +
        '<p class="cp-note">22 joueurs. Le point : en partie.</p>');
    },
    /* 6. La fin, chez l'enseignant : le podium et tout le classement. */
    async profFin() {
      await pret(false);
      const avant = TOP.map(x => x.slice()); TOP.forEach(x => { x[3] = 0; });
      await arene(tete("Tournoi de CM2 B", "30 min | Blitz 5+3 | 22 joueurs") + statut("Le tournoi est terminé.") + podium() +
        boutons([["Afficher en grand", 1], ["Retour à la classe"]]) +
        '<p class="eyebrow">Classement</p>' + classement(22, ""));
      TOP.forEach((x, i) => { x[3] = avant[i][3]; });
    },
    /* 7. Afficher en grand : pour le tableau de la classe (grande fenetre du site). */
    async profGrand() {
      await ecrans.profFin();
      const avant = TOP.map(x => x.slice()); TOP.forEach(x => { x[3] = 0; });
      clGrand("CM2 B | tournoi du " + new Intl.DateTimeFormat("fr", { day: "numeric", month: "long" }).format(new Date()), podium() + classement(22, ""));
      TOP.forEach((x, i) => { x[3] = avant[i][3]; });
      await medailles();
    },

    /* ===== L'eleve ===== */
    /* 8. L'invitation dans « Ma classe ». */
    async eleveMaClasse() {
      await pret(true);
      const v = await menu("maClasse"), debut = Date.now() + 252e3;
      const c = v.querySelector(".cl-carte.cl-fixe");
      c.insertAdjacentHTML("afterend", sect("Tournoi") +
        '<div class="cpd-carte mt-prochain"><p class="cpd-titre">Aujourd\'hui à ' + E(heure(debut)) + '</p><p class="mt-meta">30 min | Blitz 5+3</p>' +
        '<p class="cp-note">Commence dans 4:12, 14 joueurs</p>' +
        '<div class="cpd-boutons"><button type="button" class="btn primary">Entrer dans le tournoi</button></div></div>');
      v.scrollTop = 0;
    },
    /* 9. La carte dans Jouer, comme celle du tournoi du week-end. */
    async eleveJouer() {
      await pret(true);
      if (typeof menuFermer === "function") menuFermer();
      setMode("jouer");
      await pause(300);
      const el = document.getElementById("tnCarte"), debut = Date.now() + 252e3;
      el.innerHTML = tnPicto(true) + '<span class="jouer-texte"><b>Tournoi de la classe de M_Lefort</b><span class="tn-meta">' + E(heure(debut)) + " | 30 min | Blitz 5+3</span>" +
        '<span class="tn-quand">Commence dans ' + tnCompte(debut) + ", 14 joueurs</span>" + '<span class="tn-liens"><span class="jouer-go">J\'entre →</span></span></span>';
      el.classList.remove("hide", "verrou");
      tnComptes(el);
      window.tnCarteDessiner = () => { tnComptes(el); };
      window.scrollTo(0, 0);
    },
    /* 10. Entre, avant le debut. */
    async eleveAvant() {
      await pret(true);
      const debut = Date.now() + 161e3;
      await arene(tete("Tournoi de la classe", heure(debut) + " | 30 min | Blitz 5+3") + attente(debut, "avant la première partie") +
        '<p class="tn-ligne">14 joueurs</p>' + regles + boutons([["Sortir du tournoi"]]));
    },
    /* 11. Entre deux parties. */
    async eleveArene() {
      await pret(true);
      const fin = Date.now() + 18 * MIN + 42e3;
      await arene(tete("Tournoi de la classe", "Blitz 5+3 | 22 joueurs | 9 parties en cours", [[fin, "Reste"], ["3", "Rang"], ["6", "Points"]]) +
        attente(Date.now() + 5400, "avant ta prochaine partie") + boutons([["Faire une pause"]]) +
        '<p class="eyebrow">Classement</p>' + classement(22, "Tigre_vert") + '<p class="cp-note">22 joueurs. Le point : en partie.</p>');
    },
    /* 12. La fin, chez l'eleve : la fenetre de fin des tournois. */
    async eleveFin() {
      await pret(true);
      if (typeof menuFermer === "function") menuFermer();
      setMode("jouer");
      await pause(200);
      duelOuvrir('<p class="bilan-entete">Tournoi de la classe terminé</p><h2 id="duelTitre">3e sur 22</h2><p class="bilan-sous">3 victoires, 0 nulle, 1 défaite, 6 points</p>' + podium() +
        '<div class="bilan-tuiles"><div class="bilan-tuile tn-elo" style="--i:0"><b>812 → 838</b><span>Elo Blitz</span></div><div class="bilan-tuile" style="--i:1"><b>4</b><span>Parties</span></div></div>' +
        '<div class="duel-boutons"><button type="button" class="btn" data-duel-premier>Revoir mes parties</button><button type="button" class="btn" data-duel-fermer>Fermer</button></div>');
      await medailles();
    },
    /* 13. Apres : dans « Ma classe », les tournois passes et leur classement. */
    async eleveApres() {
      await pret(true);
      const v = await menu("maClasse");
      titre("Tournoi de la classe");
      v.innerHTML = '<p class="mt-meta mt-centre" style="text-align:center;margin:0 0 4px;font-size:13px;color:var(--sage)">' + E(jour(Date.now())) + '</p><p class="cp-note cp-centre">22 joueurs | Blitz 5+3</p>' +
        '<ol class="cpj-liste tn-liste">' + fige(22).map((x, i) => tnLigne(i + 1, x[0], x[1], x[2], 0, x[0] === "Tigre_vert")).join("") + "</ol>" + retour;
      v.scrollTop = 0;
    }
  };
  window.MTC = { async voir(n) { await ecrans[n](); await pause(500); return n; }, ecrans: Object.keys(ecrans) };
})();
