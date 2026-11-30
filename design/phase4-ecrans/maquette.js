/* Maquette des ecrans des classes et des clubs (phase 4, 30/11/2026).
   A coller dans la console du VRAI site construit (src/site, servi par
   serveur_local.js), connecte a un compte : elle dessine les ecrans dans le
   tiroir du menu avec les vraies classes CSS du site, sur des donnees
   inventees. Rien n'est envoye au serveur.
   Usage : MQ.voir("rejoindre") ; ecrans : rejoindre, apercu, apercuClub,
   accueilCompte, menu, eleve, eleveFait, profs, creer, tableau, tableauGrand,
   retire, epreuve, finEpreuve. */
(function () {
  const PH = {
    classe: "M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H53.39a8,8,0,0,0,7.23-4.57,48,48,0,0,1,86.76,0,8,8,0,0,0,7.23,4.57H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM104,168a32,32,0,1,1,32-32A32,32,0,0,1,104,168Zm112,32H159.43a63.93,63.93,0,0,0-13.12-16H192a8,8,0,0,0,8-8V80a8,8,0,0,0-8-8H64a8,8,0,0,0-8,8v96a8,8,0,0,0,6,7.73A64.14,64.14,0,0,0,48.57,200H40V56H216Z",
    club: "M64.12,147.8a4,4,0,0,1-4,4.2H16a8,8,0,0,1-7.8-6.17,8.35,8.35,0,0,1,1.62-6.93A67.79,67.79,0,0,1,37,117.51a40,40,0,1,1,66.46-35.8,3.94,3.94,0,0,1-2.27,4.18A64.08,64.08,0,0,0,64,144C64,145.28,64,146.54,64.12,147.8Zm182-8.91A67.76,67.76,0,0,0,219,117.51a40,40,0,1,0-66.46-35.8,3.94,3.94,0,0,0,2.27,4.18A64.08,64.08,0,0,1,192,144c0,1.28,0,2.54-.12,3.8a4,4,0,0,0,4,4.2H240a8,8,0,0,0,7.8-6.17A8.33,8.33,0,0,0,246.17,138.89Zm-89,43.18a48,48,0,1,0-58.37,0A72.13,72.13,0,0,0,65.07,212,8,8,0,0,0,72,224H184a8,8,0,0,0,6.93-12A72.15,72.15,0,0,0,157.19,182.07Z"
  };
  /* Picto en aplat dans le carre arrondi des cartes de Jouer (56 px sur
     telephone, 84 px sur ordinateur), meme boite que pictos_build.js. */
  const picto = (k, taille) => '<span class="picto' + (taille ? " " + taille : "") + '" aria-hidden="true"><svg viewBox="-24 -24 48 48" focusable="false"><g transform="scale(.1875) translate(-128 -128)"><path fill="currentColor" d="' + PH[k] + '"/></g></svg></span>';
  const ICO = {
    classe: "M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H53.39a8,8,0,0,0,7.23-4.57,48,48,0,0,1,86.76,0,8,8,0,0,0,7.23,4.57H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM80,144a24,24,0,1,1,24,24A24,24,0,0,1,80,144Zm136,56H159.43a64.39,64.39,0,0,0-28.83-26.16,40,40,0,1,0-53.2,0A64.39,64.39,0,0,0,48.57,200H40V56H216ZM56,96V80a8,8,0,0,1,8-8H192a8,8,0,0,1,8,8v96a8,8,0,0,1-8,8H176a8,8,0,0,1,0-16h8V88H72v8a8,8,0,0,1-16,0Z",
    entrer: "M141.66,133.66l-40,40a8,8,0,0,1-11.32-11.32L116.69,136H24a8,8,0,0,1,0-16h92.69L90.34,93.66a8,8,0,0,1,11.32-11.32l40,40A8,8,0,0,1,141.66,133.66ZM200,32H136a8,8,0,0,0,0,16h56V208H136a8,8,0,0,0,0,16h64a8,8,0,0,0,8-8V40A8,8,0,0,0,200,32Z",
    sortir: "M120,216a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V40a8,8,0,0,1,8-8h64a8,8,0,0,1,0,16H56V208h56A8,8,0,0,1,120,216Zm109.66-93.66-40-40a8,8,0,0,0-11.32,11.32L204.69,120H112a8,8,0,0,0,0,16h92.69l-26.35,26.34a8,8,0,0,0,11.32,11.32l40-40A8,8,0,0,0,229.66,122.34Z",
    code: "M240,88.23a54.43,54.43,0,0,1-16,37L189.25,160a54.27,54.27,0,0,1-38.63,16h-.05A54.63,54.63,0,0,1,96,119.84a8,8,0,0,1,16,.45A38.62,38.62,0,0,0,150.58,160h0a38.39,38.39,0,0,0,27.31-11.31l34.75-34.75a38.63,38.63,0,0,0-54.63-54.63l-11,11A8,8,0,0,1,135.7,59l11-11A54.65,54.65,0,0,1,224,48,54.86,54.86,0,0,1,240,88.23ZM109,185.66l-11,11A38.41,38.41,0,0,1,70.6,208h0a38.63,38.63,0,0,1-27.29-65.94L78,107.31A38.63,38.63,0,0,1,144,135.71a8,8,0,0,0,16,.45A54.86,54.86,0,0,0,144,96a54.65,54.65,0,0,0-77.27,0L32,130.75A54.62,54.62,0,0,0,70.56,224h0a54.28,54.28,0,0,0,38.64-16l11-11A8,8,0,0,0,109,185.66Z",
    cadenas: "M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80ZM96,56a32,32,0,0,1,64,0V80H96ZM208,208H48V96H208V208Z",
    supprimer: "M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z",
    nom: "M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z",
    tableau: "M224,200h-8V40a8,8,0,0,0-8-8H152a8,8,0,0,0-8,8V80H96a8,8,0,0,0-8,8v40H48a8,8,0,0,0-8,8v64H32a8,8,0,0,0,0,16H224a8,8,0,0,0,0-16ZM160,48h40V200H160ZM104,96h40V200H104ZM56,144H88v56H56Z"
  };
  const ico = k => '<svg class="tiroir-ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + ICO[k] + '"/></svg>';
  const E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const tip = (id, texte) => '<button type="button" class="info-tip" aria-expanded="false" aria-controls="' + id + '" aria-label="Plus d\'infos">i</button>' +
    '</p><p class="info-tip-pop hide" id="' + id + '">' + E(texte) + "</p><p hidden>";
  const lien = (k, texte, detail) => '<button type="button" class="tiroir-lien">' + ico(k) + "<span>" + E(texte) + "</span>" + (detail ? '<span class="tiroir-detail">' + E(detail) + "</span>" : "") + "</button>";
  const sect = s => '<p class="tiroir-section">' + E(s) + "</p>";
  const note = s => '<p class="cp-note">' + s + "</p>";

  /* Feuille de style en plus : seulement ce qui n'existe pas encore. */
  const css = `
.cl-carte{display:flex;align-items:flex-start;gap:12px;width:calc(100% - 16px);margin:0 8px 10px;padding:12px;border-radius:var(--r);background-color:var(--ink);border:1px solid var(--rule);color:var(--chalk);font:inherit;text-align:left;cursor:pointer}
.cl-carte:hover{border-color:var(--brass)}
.cl-carte .picto{flex:none;width:56px;height:56px;border-radius:var(--r)}
.cl-carte .picto svg{width:40px;height:40px}
.cl-carte b{display:block;font-family:'Source Serif 4',Georgia,serif;font-size:19px;font-weight:600;line-height:1.2;overflow-wrap:anywhere}
.cl-carte small{display:block;margin-top:4px;font-size:13px;color:var(--sage)}
.cl-carte .cl-etat{display:block;margin-top:6px;font-size:13px;color:var(--brass)}
.cl-ligne{display:block;white-space:nowrap;overflow-x:auto;scrollbar-width:none}
.cl-ligne::-webkit-scrollbar{display:none}
.cl-code{display:flex;align-items:center;justify-content:center;gap:8px}
.cl-boutons{display:flex;gap:8px;margin:0 8px 10px;overflow-x:auto;scrollbar-width:none}
.cl-boutons .btn{flex:1 0 auto}
.cl-tab{margin:0 8px 14px;overflow-x:auto;scrollbar-width:none;border-radius:var(--r);border:1px solid var(--rule);background-color:var(--ink)}
.cl-tab::-webkit-scrollbar{display:none}
.cl-tab table{border-collapse:collapse;font-size:13.5px;min-width:100%}
.cl-tab th,.cl-tab td{padding:8px 8px;border-bottom:1px solid var(--rule);text-align:right;white-space:nowrap;font-family:'JetBrains Mono',monospace}
.cl-tab thead th{font-family:inherit;font-size:12px;font-weight:600;color:var(--sage)}
.cl-tab th[scope=row],.cl-tab thead th:first-child{position:sticky;left:0;z-index:1;text-align:left;background-color:var(--ink);font-family:inherit;font-weight:500;color:var(--chalk)}
.cl-tab th[scope=row] i{display:inline-block;width:8px;height:8px;margin-right:7px;border-radius:50%;border:1.5px solid var(--sage);vertical-align:1px}
.cl-tab th[scope=row] i.venu{background-color:var(--brass);border-color:var(--brass)}
.cl-tab td.cl-absent{color:var(--sage);font-family:inherit;font-size:12.5px}
.cl-tab tr:last-child>*{border-bottom:0}
.cl-themes{display:flex;gap:6px;margin:0 8px 14px;overflow-x:auto;scrollbar-width:none}
.cl-themes span{flex:none;padding:6px 12px;border-radius:999px;border:1px solid var(--rule);font-size:13px;color:var(--chalk);background-color:var(--ink)}
.cl-choix{display:grid;gap:10px;margin:0 0 6px}
.cl-moi{color:var(--brass)}
.cl-ep .duel-points{margin:0 0 8px}
@media(min-width:761px){.cpj-grand .cl-tab{max-width:980px;margin:14px auto;border:0;background:none}.cpj-grand .cl-tab table{width:100%;font-size:14.5px}.cpj-grand .cl-tab th[scope=row],.cpj-grand .cl-tab thead th:first-child{background-color:var(--ink)}}
`;
  let st = document.getElementById("mqStyle");
  if (!st) { st = document.createElement("style"); st.id = "mqStyle"; document.head.appendChild(st); }
  st.textContent = css;

  let vue = document.getElementById("menuClassesVue");
  if (!vue) {
    vue = document.createElement("div");
    vue.className = "tiroir-vue"; vue.id = "menuClassesVue"; vue.hidden = true;
    const ref = document.getElementById("menuDefisMembresVue");
    ref.parentNode.insertBefore(vue, ref.nextSibling);
  }
  function montrer(titre, html) {
    if (typeof menuFermer === "function" && document.getElementById("duel") && !document.getElementById("duel").hidden) duelFermer();
    const tiroir = document.getElementById("menuTiroir");
    if (tiroir.hidden) menuOuvrir();
    for (const e of document.querySelectorAll("#menuTiroir .tiroir-vue")) e.hidden = e !== vue;
    document.getElementById("menuRetour").hidden = false;
    document.getElementById("menuTitre").textContent = titre;
    vue.innerHTML = html; vue.scrollTop = 0;
  }

  /* ----- Donnees inventees ----- */
  const ELEVES = [
    ["Tigre_vert", 42, 910, 6, "7/21", [5, 3, 1, 1], 1, 0], ["Lune88", 31, 845, 3, "5/21", [2, 2, 0, 0], 1, 0],
    ["FouRapide", 12, 780, 1, "3/21", [0, 0, 0, 0], 1, 0], ["Cavalier_noir", 9, 802, 2, "4/21", [3, 1, 0, 2], 1, 0],
    ["Plume_12", 4, 760, 1, "2/21", [1, 0, 0, 1], 1, 0], ["Pingouin_7", 0, 800, 0, "1/21", [0, 0, 0, 0], 0, 9],
    ["Etoile_bleue", 0, 790, 0, "1/21", [0, 0, 0, 0], 0, 3]
  ];
  const parties = p => p[0] ? p[0] + " (" + p[1] + "-" + p[2] + "-" + p[3] + ")" : "0";

  const ecrans = {
    /* Mon compte : la nouvelle rubrique, sous « Ma fiche ». */
    accueilCompte() {
      montrer("Mon compte", '<div class="cp-carte"><b>Tigre_vert</b><span>Dernière synchronisation : 17:42</span></div>' +
        sect("Ma fiche") + '<button type="button" class="tiroir-lien"><span>…</span></button>' +
        sect("Classes et clubs") + lien("entrer", "Rejoindre une classe") +
        note("Ton professeur ou ton club te donne un code de 6 signes.") + sect("Mes appareils") + '<button type="button" class="tiroir-lien"><span>…</span></button>');
    },
    rejoindre() {
      montrer("Rejoindre", 
        note("Tape le code que t'a donné ton professeur ou ton club.") +
        '<label class="cp-champ" for="mqCode"><span>Code de la classe</span><input id="mqCode" type="text" value="K7Q-M3P" maxlength="7" autocapitalize="characters" autocomplete="off" spellcheck="false" style="font-family:\'JetBrains Mono\',monospace;font-size:20px;letter-spacing:.12em;text-align:center"></label>' +
        '<p class="cp-msg" role="status"></p><button type="button" class="btn primary cp-large">Continuer</button>' +
        '<button type="button" class="linkbtn cp-lien">Retour</button>');
    },
    apercu(club) {
      const qui = club ? "le responsable du club" : "ton professeur";
      montrer("Rejoindre", '<div class="cl-carte" style="cursor:default">' + picto(club ? "club" : "classe") +
        "<span><b>" + (club ? "Le club de M_Lefort" : "La classe de M_Lefort") + "</b><small>" + (club ? "Club · 11 membres" : "Classe · 24 élèves") + "</small></span></div>" +
        sect((club ? "Le responsable du club" : "Ton professeur") + " verra") +
        '<ul class="app-avantages"><li>tes exercices réussis de la semaine</li><li>ton niveau exercices et ta série</li><li>où tu en es dans Apprendre</li><li>combien de parties tu joues et gagnes</li><li>tes résultats aux épreuves</li></ul>' +
        note("Jamais ton code, tes coups ni tes adversaires. Tu peux partir quand tu veux.") +
        (club ? "" : "<p class=\"cp-note\">Ta fiche devient privée tant que tu es dans la classe. " + tip("mqTipPrive", "Seuls tes amis, tes camarades et ton professeur peuvent voir ta fiche et t'inviter. Pas d'adversaire au hasard.") + "</p>") +
        '<p class="cp-note cp-alerte">Ne rejoins une classe que si ' + qui + " t'a donné ce code.</p>" +
        '<button type="button" class="btn primary cp-large">Rejoindre</button><button type="button" class="btn cp-large">Annuler</button>');
    },
    apercuClub() { ecrans.apercu(true); },
    /* Le menu, rubrique Membres. */
    menu() {
      menuOuvrir(); menuVue("accueil"); vue.hidden = true;
      const acc = document.getElementById("menuAccueil");
      acc.querySelectorAll(".mq-ajout").forEach(e => e.remove());
      const ref = acc.querySelector("[data-vue-defis-membres]");
      const l1 = document.createElement("button"); l1.type = "button"; l1.className = "tiroir-lien mq-ajout";
      l1.innerHTML = ico("classe") + "<span>Ma classe</span>" + '<span class="burger-point" style="position:static;margin-left:auto"></span>';
      const l2 = document.createElement("button"); l2.type = "button"; l2.className = "tiroir-lien mq-ajout";
      l2.innerHTML = ico("tableau") + "<span>Mes classes</span>" + '<span class="tiroir-detail">2</span>';
      ref.after(l1, l2);
    },
    /* Ma classe, cote eleve : l'epreuve a jouer. */
    eleve(fait) {
      const liste = ELEVES.slice().sort((a, b) => b[1] - a[1]).map((e, i) => "<li" + (e[0] === "Tigre_vert" ? ' class="cpj-moi"' : "") + '><span class="cpj-rang">' + (i + 1) + '</span><span class="cpj-nom"><button type="button" class="cpj-joueur">' + E(e[0]) + "</button>" + (e[0] === "Tigre_vert" ? " <em>(Toi)</em>" : "") + "</span><b>" + e[1] + "</b></li>").join("");
      montrer("Ma classe", '<div class="cl-carte" style="cursor:default">' + picto("classe") + "<span><b>La classe de M_Lefort</b><small>Classe · 24 élèves</small></span></div>" +
        sect("Épreuve de la classe") +
        (fait ? '<div class="cpd-carte cl-ep"><p class="cpd-titre">Tu l\'as jouée</p>' + duelPoints("22210") + note("17 sur 24 ont joué. Le classement s'affiche quand tu ouvres l'épreuve.") +
          '<div class="cpd-boutons"><button type="button" class="btn primary">Voir le classement</button></div></div>'
          : '<div class="cpd-carte"><p class="cpd-titre">5 exercices, les mêmes pour toute la classe</p>' + note("Reste 2 jours · 17 sur 24 ont joué") +
          '<div class="cpd-boutons"><button type="button" class="btn primary">Jouer l\'épreuve</button></div></div>') +
        sect("Cette semaine") + '<p class="cp-note">Exercices résolus depuis lundi.</p><ol class="cpj-liste">' + liste + "</ol>" +
        sect("Ta fiche") + "<p class=\"cp-note\">Privée tant que tu es dans la classe.</p>" +
        lien("sortir", "Quitter la classe"));
    },
    eleveFait() { ecrans.eleve(true); },
    /* Mes classes, cote enseignant. */
    profs() {
      montrer("Mes classes",
        '<button type="button" class="cl-carte">' + picto("classe") + '<span style="min-width:0;flex:1"><b>CM2 B</b><small class="cl-ligne">24 élèves · K7Q-M3P</small><span class="cl-etat">Épreuve : 17 sur 24 ont joué</span></span></button>' +
        '<button type="button" class="cl-carte">' + picto("club") + '<span style="min-width:0;flex:1"><b>Club du mercredi</b><small class="cl-ligne">11 membres · fermé</small></span></button>' +
        '<button type="button" class="btn primary cp-large">Créer une classe ou un club</button>' +
        '<p class="cp-centre"><a class="cp-lien" href="#">Pour les enseignants et les clubs</a></p>');
    },
    creer() {
      montrer("Créer", '<div class="cl-choix">' +
        '<button type="button" class="cl-carte" aria-pressed="true" style="border-color:var(--brass)">' + picto("classe") + "<span><b>Une classe</b><small>Pour des enfants. Leur fiche devient privée : seuls leurs camarades et toi peuvent les inviter.</small></span></button>" +
        '<button type="button" class="cl-carte">' + picto("club") + "<span><b>Un club</b><small>Tous âges. Rien ne change pour les fiches des membres.</small></span></button></div>" +
        '<label class="cp-champ" for="mqNom"><span>Son nom, pour toi seul</span><input id="mqNom" type="text" value="CM2 B" maxlength="30"><small>Les élèves ne le voient pas : ils voient « la classe de M_Lefort ».</small></label>' +
        '<button type="button" class="btn primary cp-large">Créer la classe</button><button type="button" class="linkbtn cp-lien">Retour</button>');
    },
    /* Le tableau d'une classe. */
    tableau(msg) {
      const lignes = ELEVES.map(e => '<tr><th scope="row"><i class="' + (e[6] ? "venu" : "") + '" title="' + (e[6] ? "Venu cette semaine" : "Pas venu depuis " + e[7] + " jours") + '"></i>' + E(e[0]) + "</th>" +
        "<td>" + e[1] + "</td><td>" + e[2] + "</td><td>" + (e[3] ? e[3] + " j" : "—") + "</td><td>ch. " + e[4] + "</td><td>" + parties(e[5]) + "</td>" +
        (e[6] ? "<td></td>" : '<td class="cl-absent">pas venu depuis ' + e[7] + " j</td>") + "</tr>").join("");
      montrer("CM2 B", (msg || "") +
        '<p class="cp-secours" style="font-size:24px">K7Q-M3P</p>' +
        '<div class="cl-boutons"><button type="button" class="btn">Montrer en grand</button><button type="button" class="btn">Changer le code</button></div>' +
        sect("Cette semaine · 24 élèves") +
        '<div class="cl-tab"><table><thead><tr><th>Élève</th><th>Exos</th><th>Niveau</th><th>Série</th><th>Apprendre</th><th>Parties (G-N-P)</th><th></th></tr></thead><tbody>' + lignes + "</tbody></table></div>" +
        '<button type="button" class="btn cp-large">Tableau en grand</button>' +
        sect("À retravailler dans la classe") + '<div class="cl-themes"><span>Fourchette</span><span>Clouage</span><span>Mat en 1</span></div>' +
        sect("Épreuves") +
        '<div class="cpd-carte"><p class="cpd-titre">En cours · reste 2 jours</p>' + note("17 sur 24 ont joué") + '<div class="cpd-boutons"><button type="button" class="btn">Voir le classement</button></div></div>' +
        '<button type="button" class="btn primary cp-large">Nouvelle épreuve</button>' +
        sect("Réglages") + '<button type="button" class="adapte cp-prive" role="switch" aria-checked="true"><span class="adapte-pastille" aria-hidden="true"></span><span class="adapte-texte">Inscriptions ouvertes</span></button>' + note("Éteintes, le code ne fait plus entrer personne. Les élèves déjà là restent.") + lien("nom", "Changer le nom") + lien("supprimer", "Supprimer la classe"));
    },
    retire() {
      ecrans.tableau('<div class="cpd-carte"><p class="cpd-titre">Pingouin_7 a quitté la classe</p>' + note("Avec le code, il peut revenir. Change le code pour l'en empêcher.") +
        '<div class="cpd-boutons"><button type="button" class="btn primary">Nouveau code</button><button type="button" class="btn">Garder</button></div></div>');
    },
    tableauGrand() {
      ecrans.tableau();
      const g = document.getElementById("cpjGrand");
      const tab = vue.querySelector(".cl-tab").outerHTML;
      g.innerHTML = '<div class="cpj-grand-tete"><h2>CM2 B · cette semaine</h2><button type="button" class="tiroir-bouton" aria-label="Fermer">&times;</button></div><div class="cpj-grand-corps">' + tab +
        '<p class="cp-note cp-centre">Le point plein : venu cette semaine. Parties : jouées, puis gagnées, nulles et perdues.</p></div>';
      g.classList.add("ouvert");
    },
    epreuve() {
      montrer("Nouvelle épreuve",
        '<label class="cp-champ" for="mqTheme"><span>Thème</span><select id="mqTheme"><option>Au hasard</option><option>Fourchette</option><option>Clouage</option><option>Mat en 1</option></select></label>' +
        '<label class="cp-champ" for="mqPalier"><span>Palier</span><select id="mqPalier"><option>Palier 2 (débutant)</option></select></label>' +
        '<p class="tiroir-section">Fin</p><div class="defile" style="margin:0 8px 12px"><div class="tc-cats"><button aria-pressed="false">Ce soir</button><button aria-pressed="true">Dans 3 jours</button><button aria-pressed="false">Dans 7 jours</button></div></div>' +
        '<p class="cp-note">5 exercices, les mêmes pour toute la classe. ' + tip("mqTipEp", "Comme un duel d'exercices : ni le niveau exercices ni le palier des élèves ne bougent. Chacun voit le classement après avoir joué ; toi, tout de suite.") + "</p>" +
        '<button type="button" class="btn primary cp-large">Lancer l\'épreuve</button><button type="button" class="linkbtn cp-lien">Retour</button>');
    },
    /* Fin de l'epreuve : la fenetre des duels, a N joueurs. */
    finEpreuve() {
      menuFermer();
      const rangs = [[1, "Lune88", "22222", 108], [2, "Cavalier_noir", "22221", 151], [3, "Tigre_vert", "22210", 130, 1], [4, "FouRapide", "21110", 162]];
      duelOuvrir(duelMedaille("duel_gagne") + '<p class="bilan-entete">Épreuve de la classe</p><h2 id="duelTitre">3e sur 17</h2><p class="bilan-sous">4 trouvés sur 5, dont 3 du premier coup.</p>' +
        '<div class="bilan-tuiles"><div class="bilan-tuile" style="--i:0"><b>3/5</b><span>Du premier coup</span></div><div class="bilan-tuile" style="--i:1"><b>2:10</b><span>Temps</span></div></div>' +
        '<ul class="duel-tableau">' + rangs.map(r => '<li class="duel-ligne' + (r[4] ? " gagne" : "") + '"><span class="duel-qui">' + r[0] + ". " + E(r[4] ? "Toi" : r[1]) + "</span>" + duelPoints(r[2]) + "<b>" + (r[2].match(/2/g) || []).length + "/5</b>" + '<span class="duel-temps">' + duelTemps(r[3]) + "</span></li>").join("") + "</ul>" +
        '<p class="cp-note cp-centre">17 sur 24 ont joué. Le classement bouge jusqu\'à la fin, dans 2 jours.</p>' +
        '<div class="duel-boutons"><button type="button" class="btn" data-duel-premier>Ma classe</button><button type="button" class="btn" data-duel-fermer>Fermer</button></div>');
    }
  };
  window.MQ = { voir(n) { const g = document.getElementById("cpjGrand"); if (g) g.classList.remove("ouvert"); ecrans[n](); }, ecrans: Object.keys(ecrans) };
})();
