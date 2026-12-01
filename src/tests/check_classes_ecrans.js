/* Verification automatique de chang64.
   Lancement : node tests/check_classes_ecrans.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Les ecrans des classes et des clubs (phase 4, 2026-11-30 ; maquette
   acceptee par Alexandre, design/phase4-ecrans/, QCM : A partout). Deux pages
   francaises (un enseignant, un eleve) parlent au VRAI serveur du compte et
   des classes (functions/api/compte, functions/api/groupe), execute contre
   une base SQLite en memoire qui imite D1, comme check_groupes_serveur.js.

   Ce que ce test garde :
   - l'enseignant cree une classe par Menu, Mes classes ; son nom ne part
     jamais au serveur ; le code s'affiche « ABC-DEF » ;
   - l'eleve rejoint par Mon compte, Rejoindre une classe : il voit QUI il
     rejoint et CE QUE l'enseignant verra avant de valider ; un faux code a
     sa phrase ;
   - eleve de Classe : fiche privee allumee et verrouillee dans Mon compte,
     carte « Contre un joueur en ligne » grisee avec sa phrase, « Mes
     classes » cache tant qu'il n'en a cree aucune ;
   - l'epreuve : tiree sur le palier choisi, jouee comme un duel (pas de score
     a battre dans le bandeau), resultat envoye au serveur, classement montre
     dans la fenetre des duels a la fin seulement ;
   - apres un retrait, l'ecran propose de changer le code ;
   - quitter la classe : le verrou tombe, la carte se rallume ;
   - les dix langues : chaque phrase des ecrans est traduite (aucun t() sans
     traduction), les pages Confidentialite et enseignants parlent des
     classes, l'entree des Nouveautes est en tete ;
   - l'aiguillage : le lot s'abonne a ses points, a son rang. */
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});
const { fausseD1 } = require("../serveur_local.js");
const { ouvrir, SITE } = require("./outils/page_langue.js");
const { CODES } = require("../langues/registre.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");
const SRC = path.join(__dirname, "..");
const lire = f => fs.readFileSync(path.join(SRC, f), "utf8");

(async () => {
  const dossier = path.join(SRC, "functions", "api");
  const compte = await import(pathToFileURL(path.join(dossier, "compte", "[[route]].js")).href);
  const groupe = await import(pathToFileURL(path.join(dossier, "groupe", "[[route]].js")).href);
  const env = { DB: fausseD1() };
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);
  const un = (sql, ...a) => lignes(sql, ...a)[0];
  const appels = [];
  async function serveur(url, o, cookie) {
    const u = new URL(url, "https://chang64.com/");
    const m = /^\/api\/(compte|groupe)\/(.*)$/.exec(u.pathname);
    const methode = (o && o.method) || "GET";
    const h = { Origin: "https://chang64.com" };
    if (o && o.body) h["Content-Type"] = "application/json";
    if (cookie) h.Cookie = cookie;
    const req = new Request(u.href, { method: methode, headers: h, body: o && o.body ? o.body : undefined });
    const mod = m[1] === "compte" ? compte : groupe;
    appels.push(methode + " " + m[1] + "/" + m[2]);
    return mod.onRequest({ request: req, env, params: { route: m[2].split("/") } });
  }
  /* Une page connectee : la session (cookie) et le compte deja poses sur
     l'appareil ; /api/compte et /api/groupe vont au vrai serveur, le reste
     est lu dans site/. */
  const creer = async p => {
    const r = await serveur("/api/compte/creer", { method: "POST", body: JSON.stringify({ pseudo: p, code: code(1), donnees: { progress: { solved: 12, rating: 900, days: 2 } } }) });
    return (r.headers.get("Set-Cookie") || "").split(";")[0];
  };
  async function page(pseudo, cookie, lang) {
    return ouvrir(lang || "fr", {
      attente: 2500,
      avant(w) {
        w.localStorage.setItem("chang64:compte", JSON.stringify({ pseudo: pseudo, cle: pseudo.toLowerCase(), version: 1, dev: "test01", n: 0, sync: 0 }));
        w.fetch = async (u, o) => {
          const s = String(u);
          if (/\/api\/(compte|groupe)\//.test(s)) {
            const rep = await serveur(s, o, cookie);
            const texte = await rep.text();
            return { ok: rep.status < 300, status: rep.status, headers: rep.headers, json: async () => JSON.parse(texte), text: async () => texte };
          }
          const p = path.join(SITE, s.replace(/^https?:\/\/[^/]+/, "").split("?")[0]);
          if (fs.existsSync(p) && fs.statSync(p).isFile()) { const texte = fs.readFileSync(p, "utf8"); return { ok: true, status: 200, json: async () => JSON.parse(texte), text: async () => texte }; }
          return { ok: false, status: 404, json: async () => ({}), text: async () => "" };
        };
      }
    });
  }
  const vue = w => w.document.getElementById("menuClassesVue");
  const texte = w => vue(w).textContent.replace(/\s+/g, " ");
  const clic = (w, sel) => { const e = w.document.querySelector(sel); if (!e) throw new Error("introuvable : " + sel); e.click(); };

  /* ---------- L'aiguillage et le lot ---------- */
  console.log("--- Le lot et l'aiguillage ---");
  const ORDRE = require("vm").runInNewContext(lire("aiguillage.js") + "\nAIG_ORDRE;");
  for (const p of ["menu:vue", "menu:ouvrir", "menu:fermer", "menu:point", "compte:vue", "duel:reponse"])
    T("« classes » a son rang pour " + p, (ORDRE[p] || []).includes("classes"));
  T("« classes » passe avant compte_lot dans menu:vue, avant compte_duels dans duel:reponse",
    ORDRE["menu:vue"].indexOf("classes") < ORDRE["menu:vue"].indexOf("compte_lot") && ORDRE["duel:reponse"][0] === "classes");
  const LOTS = require("../lots_build.js").LOTS;
  T("classes_ecrans.js voyage dans le lot « compte », apres compte_ecrans.js", JSON.stringify(LOTS.find(l => l[0] === "compte")[1]) === JSON.stringify(["compte_ecrans.js", "classes_ecrans.js"]));
  const SRC_CL = lire("classes_ecrans.js");
  T("le fichier ne remplace aucune fonction (pas d'enveloppe)", !/\b[A-Za-z_$][\w$]*\s*=\s*function\s*\(/.test(SRC_CL.replace(/\/\*[\s\S]*?\*\//g, "")));
  T("aucun texte libre envoye : le nom de la classe reste dans prog.classesNoms", !/"creer",\s*\{[^}]*nom/.test(SRC_CL));
  const PAGES = require("vm").runInNewContext(SRC_CL.match(/const CL_PAGES_ENSEIGNANTS = (\{[\s\S]*?\});/)[1].replace(/^/, "(") + ")");
  T("la page « Pour les enseignants et les clubs » existe dans les dix langues", CODES.every(l => PAGES[l] && fs.existsSync(path.join(SITE, PAGES[l] + ".html"))), JSON.stringify(PAGES));

  /* ---------- L'enseignant cree une classe ---------- */
  console.log("--- L'enseignant cree une classe ---");
  const cProf = await creer("M_Lefort"), cEleve = await creer("Tigre_vert"), cAutre = await creer("Lune88");
  const P = await page("M_Lefort", cProf);
  P.menuOuvrir(); await pause(600);
  T("le menu montre « Mes classes » a un membre", !P.document.getElementById("menuClassesLigne").hidden);
  T("« Ma classe » reste cache a qui n'est dans aucune classe", P.document.getElementById("menuMaClasseLigne").hidden);
  clic(P, "#menuClassesLigne"); await pause(400);
  T("Mes classes, vide : la phrase d'accueil et « Créer une classe ou un club »", /Crée une classe pour tes élèves/.test(texte(P)) && /Créer une classe ou un club/.test(texte(P)), texte(P));
  clic(P, '#menuClassesVue [data-cl="creer"]'); await pause(200);
  T("Créer : deux cartes au picto de 56 px (Classe, Club), la Classe choisie", vue(P).querySelectorAll(".cl-carte .picto").length === 2 && vue(P).querySelector(".cl-choisi b").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ") === "Une classe", vue(P).querySelectorAll(".cl-carte .picto").length + " " + (vue(P).querySelector(".cl-choisi b") || {}).textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " "));
  P.document.getElementById("clNom").value = "CM2 B";
  clic(P, "#clCreer"); await pause(600);
  const g1 = un("SELECT * FROM groupes");
  T("la classe existe sur le serveur, sorte 1", g1 && g1.sorte === 1);
  T("son nom n'est nulle part sur le serveur", !JSON.stringify(lignes("SELECT * FROM groupes")).includes("CM2 B") && !appels.some(a => /CM2/.test(a)));
  T("il est dans la progression privee de l'enseignant", P.eval("prog").classesNoms[g1.id] === "CM2 B");
  T("le tableau s'ouvre, titre « CM2 B », code « ABC-DEF »", P.document.getElementById("menuTitre").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ") === "CM2 B" && texte(P).includes(g1.code.slice(0, 3) + "-" + g1.code.slice(3)), texte(P));
  T("aucun élève : la phrase qui dit où taper le code", /Aucun élève pour l.instant/.test(texte(P)));

  /* Une demande d'ami de Lune88 a Tigre_vert, avant la classe. */
  await serveur("/api/compte/ami-ajouter", { method: "POST", body: JSON.stringify({ pseudo: "Tigre_vert" }) }, cAutre);

  /* ---------- L'eleve rejoint ---------- */
  console.log("--- L'eleve rejoint ---");
  const E = await page("Tigre_vert", cEleve);
  E.menuOuvrir(); E.menuVue("compte"); await pause(800);
  T("Mon compte : rubrique « Classes et clubs », ligne « Rejoindre une classe »", /Rejoindre une classe/.test((E.document.getElementById("clCompteBloc") || {}).textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ")), E.eval("cpEtatSync") + " | " + E.document.getElementById("menuCompteVue").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ").slice(0, 200));
  clic(E, "[data-cl-rejoindre]"); await pause(200);
  const champ = E.document.getElementById("clCodeSaisi");
  champ.value = "zzzzzz"; champ.dispatchEvent(new E.Event("input", { bubbles: true }));
  T("le code tape s'ecrit en majuscules avec son tiret", champ.value === "ZZZ-ZZZ", champ.value);
  clic(E, "#clApercu"); await pause(400);
  T("un faux code : « Aucune classe n'a ce code »", /Aucune classe n.a ce code/.test(E.document.getElementById("clMsg").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ")), E.document.getElementById("clMsg").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " "));
  champ.value = g1.code.toLowerCase(); champ.dispatchEvent(new E.Event("input", { bubbles: true }));
  clic(E, "#clApercu"); await pause(400);
  const ap = texte(E);
  T("avant de valider : qui il rejoint", /La classe de M_Lefort/.test(ap), ap);
  T("et ce que l'enseignant verra (cinq lignes)", vue(E).querySelectorAll(".app-avantages li").length === 5 && /Jamais ton code, tes coups ni tes adversaires/.test(ap));
  T("la fiche deviendra privee (avec son infobulle)", /Ta fiche devient privée tant que tu es dans la classe/.test(ap) && vue(E).querySelector(".info-tip"));
  T("« Ne rejoins une classe que si ton professeur t'a donné ce code »", /Ne rejoins une classe que si ton professeur/.test(ap));
  T("rien n'est encore ecrit sur le serveur", lignes("SELECT * FROM groupes_membres").length === 0);
  clic(E, "#clRejoindre"); await pause(800);
  T("rejoint : l'eleve est dans la classe", lignes("SELECT * FROM groupes_membres").length === 1);
  T("« Ma classe » s'ouvre, avec le classement de la semaine", E.document.getElementById("menuTitre").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ") === "Ma classe" && vue(E).querySelector(".cpj-liste .cpj-moi"), E.document.getElementById("menuTitre").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " "));
  T("cp.classe = 1, fiche privee sur le serveur", E.eval("cp").classe === 1 && un("SELECT prive FROM comptes WHERE pseudo = 'Tigre_vert'").prive === 1);
  T("« Ma classe » apparait dans le menu ; « Mes classes » est cache a un eleve qui n'en a cree aucune",
    !E.document.getElementById("menuMaClasseLigne").hidden && E.document.getElementById("menuClassesLigne").hidden);
  E.menuVue("compte"); await pause(600);
  const prive = E.document.getElementById("cpPrive");
  T("Mon compte : la fiche privee est allumee et verrouillee", prive.disabled && prive.getAttribute("aria-checked") === "true" && /Privée tant que tu es dans une classe/.test(E.document.getElementById("cpPriveAide").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ")), prive.disabled + " " + prive.getAttribute("aria-checked") + " " + E.document.getElementById("cpPriveAide").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " "));
  E.menuFermer(); E.setMode("jouer"); await pause(200);
  T("Jouer : « Contre un joueur en ligne » grisee, « Fermé tant que tu es dans une classe »",
    E.document.getElementById("jouerEnLigne").classList.contains("verrou") && E.document.getElementById("jouerEnLigneGo").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ") === "Fermé tant que tu es dans une classe", E.document.getElementById("jouerEnLigneGo").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " "));
  const avant = E.eval("mode"); E.document.getElementById("jouerEnLigne").click();
  T("la carte grisee ne mene nulle part", E.eval("mode") === avant);

  console.log("--- Eleve de Classe : sa liste d'amis ne grandit pas ---");
  E.eval("cpjPar = 'amis'"); E.menuOuvrir(); E.menuVue("joueurs"); await pause(800);
  const jv = E.document.getElementById("menuJoueursVue");
  T("la demande recue avant la classe : « Refuser » reste, « Accepter » disparait, avec sa phrase",
    jv.querySelector('[data-cpa-rep="refuser"]') && !jv.querySelector('[data-cpa-rep="accepter"]') && /ta liste d.amis ne change pas/.test(jv.textContent.replace(/[  ]/g, " ")), jv.textContent.slice(0, 200));
  await E.cppOuvrir("Lune88"); await pause(600);
  const fiche = E.document.getElementById("cpProfil");
  T("la fiche d'un membre : pas de bouton « Ajouter à mes amis », la phrase a la place",
    !fiche.querySelector('[data-cpa="ajouter"]') && /tu ne peux inviter que tes amis, tes camarades et ton professeur/.test(fiche.textContent.replace(/[  ]/g, " ")), fiche.textContent.slice(0, 300));
  E.cppFermer(); E.menuFermer();

  /* ---------- L'epreuve ---------- */
  console.log("--- L'epreuve ---");
  P.menuVue("classes"); await pause(400);
  clic(P, '#menuClassesVue .cl-carte[data-cl="tableau"]'); await pause(500);
  T("le tableau montre l'eleve, avec son chapitre et ses parties", vue(P).querySelector('.cl-tab [data-cl-eleve="Tigre_vert"]') && vue(P).querySelectorAll(".cl-tab td").length === 5);
  clic(P, '#menuClassesVue [data-cl="epreuveNouvelle"]'); await pause(200);
  T("nouvelle epreuve : les huit paliers, la fin sur une ligne, l'infobulle", P.document.querySelectorAll("#clPalier option").length === 8 && P.document.querySelectorAll("#clFin [data-fin]").length === 3 && vue(P).querySelector(".info-tip"));
  P.document.getElementById("clPalier").value = "3";
  clic(P, '#clFin [data-fin="7"]');
  clic(P, "#clLancer"); await pause(2500);
  const ep = un("SELECT * FROM epreuves");
  T("l'epreuve existe sur le serveur", !!ep, texte(P));
  const ids = ep ? P.duelDec(ep.exos) : null;
  T("cinq exercices tires sur le palier 3", ids && ids.length === 5 && P.eval("LEVEL_CACHE")[3] && ids.every(id => P.eval("LEVEL_CACHE")[3].some(p => p.id === id)), JSON.stringify(ids));
  T("fin dans 7 jours", ep && Math.abs(ep.fin - Date.now() - 7 * 864e5) < 60000);
  T("« Épreuve lancée » et la carte de l'epreuve en cours", /Épreuve lancée/.test(texte(P)) && /En cours/.test(texte(P)));
  T("personne n'a joue : « Personne n'a encore joué »", /Personne n.a encore joué/.test(texte(P)));

  E.clOublier(); E.menuOuvrir(); await pause(800);
  T("chez l'eleve : le point de « Ma classe » s'allume", !E.document.getElementById("menuMaClassePoint").hidden && E.eval("cp").aJouer === 1);
  E.menuVue("maClasse"); await pause(600);
  T("Ma classe : « Jouer l'épreuve », aucun classement avant d'avoir joue", vue(E).querySelector("[data-cl-jouer]") && /Jouer l.épreuve/.test(texte(E)) && !vue(E).querySelector(".duel-tableau"));
  clic(E, "[data-cl-jouer]"); await pause(1500);
  T("l'epreuve se joue comme un duel, sans score a battre", E.eval("duel") && E.eval("duel").adv && E.eval("duel").adv.epreuve === ep.id && E.document.getElementById("duelBandeauAdv").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ") === "Épreuve de la classe", JSON.stringify(E.eval("duel") && E.eval("duel").adv) + " ep " + (ep && ep.id));
  T("les memes cinq exercices", E.eval("duel") && JSON.stringify(E.eval("duel").ids) === JSON.stringify(ids));
  const d = E.eval("duel"); E.duelAbandonner();
  E.duelVueReponse(d.ids, d.adv, { r: "22110", t: 130, n: "Tigre_vert" }); await pause(800);
  const res = un("SELECT * FROM epreuves_resultats");
  T("le resultat part au serveur", res && res.r === "22110" && res.t === 130);
  const fin = E.document.getElementById("duelContenu").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ").replace(/\s+/g, " ");
  T("la fin : la fenetre des duels, « Épreuve de la classe », « 1er sur 1 »", !E.document.getElementById("duel").hidden && /Épreuve de la classe/.test(fin) && /1er sur 1/.test(fin), fin);
  T("avec le classement (une ligne a son nom) et « Ma classe »", E.document.querySelectorAll("#duelContenu .duel-ligne.gagne").length === 1 && E.document.querySelector("#duelContenu [data-cl-ma-classe]"));

  /* ---------- Retirer, changer le code ---------- */
  console.log("--- L'enseignant retire un eleve ---");
  P.menuVue("classes"); await pause(400);
  clic(P, '#menuClassesVue .cl-carte[data-cl="tableau"]'); await pause(500);
  clic(P, '[data-cl-eleve="Tigre_vert"]'); await pause(200);
  T("la fiche de l'eleve : ses chiffres, « Voir la fiche », « Retirer de la classe »", /Retirer de la classe/.test(texte(P)) && vue(P).querySelector("[data-cpp]"));
  clic(P, '#menuClassesVue [data-cl="retirer"]'); await pause(200);
  T("une confirmation avant de retirer", /Retirer Tigre_vert/.test(P.document.getElementById("menuTitre").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ")) && lignes("SELECT * FROM groupes_membres").length === 1);
  clic(P, "#clConfirmer"); await pause(800);
  T("retire, et l'ecran propose aussitot un nouveau code", lignes("SELECT * FROM groupes_membres").length === 0 && /Tigre_vert a quitté la classe/.test(texte(P)) && /Nouveau code/.test(texte(P)));
  const ancien = un("SELECT code FROM groupes").code;
  clic(P, "#menuClassesVue .cpd-carte [data-cl-code]"); await pause(600);
  T("« Nouveau code » : le code change", un("SELECT code FROM groupes").code !== ancien && /Nouveau code\. L.ancien ne marche plus/.test(texte(P)));

  /* ---------- Quitter ---------- */
  console.log("--- Un eleve quitte la classe ---");
  const cMax = await creer("Max_12");
  await serveur("/api/groupe/rejoindre", { method: "POST", body: JSON.stringify({ code: un("SELECT code FROM groupes").code }) }, cMax);
  const M = await page("Max_12", cMax);
  M.menuOuvrir(); await pause(800);
  M.menuVue("maClasse"); await pause(600);
  clic(M, '#menuClassesVue [data-cl="quitter"]'); await pause(200);
  clic(M, "#clConfirmer"); await pause(1000);
  T("parti : plus dans la classe, de retour dans Mon compte", lignes("SELECT * FROM groupes_membres").length === 0 && M.document.getElementById("menuTitre").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ") === "Mon compte", lignes("SELECT * FROM groupes_membres").length + " " + M.document.getElementById("menuTitre").textContent.replace(/[\u00a0\u202f]/g, " ").replace(/[  ]/g, " ") + " " + texte(M).slice(0, 150));
  T("le verrou tombe (la fiche reste privee, elle se rouvre avec le code)", M.eval("cp").classe === 0 && !M.document.getElementById("cpPrive").disabled);
  M.menuFermer(); M.setMode("jouer"); await pause(200);
  T("la carte « Contre un joueur en ligne » se rallume", !M.document.getElementById("jouerEnLigne").classList.contains("verrou"));

  /* ---------- Petits outils ---------- */
  console.log("--- Themes et chapitres ---");
  T("les themes du serveur sont relus en noms du site", P.clTheme("mate-in-one") === "Mate in one" && P.clTheme("knight-fork") === "Knight fork" && P.clTheme("pin") === "Pin");
  T("un theme inconnu n'est pas affiche", P.clTheme("bonjour") === null);
  T("Apprendre : le chapitre le plus loin sur le plan du chemin", P.clChapitre([["debut", 5, 0], [P.eval("CHEMIN_PLAN")[3].id, 1, 0]], []) === "ch. 4/" + P.eval("CHEMIN_PLAN").length && P.clChapitre([["inconnu", 1, 0]], []) === "—");
  T("30 parties ou plus : « 30 ou plus »", P.clParties([34, 20, 4, 10], 30) === "30 ou plus (20-4-10)");

  /* ---------- Les dix langues ---------- */
  console.log("--- Les dix langues ---");
  const J = 864e5, now = Date.now();
  const FAUX = {
    "GET liste": { crees: [{ id: 1, sorte: 1, code: "K7QM3P", ouvert: 1, n: 24, cree: now, epreuves: [{ id: 5, fin: now + 2 * J, faits: 17 }] }, { id: 2, sorte: 2, code: "ZZ4WQ2", ouvert: 0, n: 1, cree: now, epreuves: [] }],
      rejoints: [{ id: 1, sorte: 1, prof: "M_Lefort", n: 24, depuis: now, epreuves: [{ id: 5, fin: now + 2 * J, fait: 1 }] }, { id: 3, sorte: 2, prof: "Club_1909", n: 1, depuis: now, epreuves: [] }], max: { crees: 10, rejoints: 3, epreuves: 3 } },
    "GET tableau": { role: "prof", id: 1, sorte: 1, code: "K7QM3P", ouvert: 0, cree: now, parties_max: 30,
      membres: [{ p: "Tigre_vert", s: 42, n: 910, j: 6, venu: 1, jours: 0, a: [["debut", 5, 0]], o: [], pa: [5, 3, 1, 1] }, { p: "Lune88", s: 0, n: 800, j: 1, venu: 0, jours: 1, a: null, o: null, pa: null }],
      themes: ["pin", "knight-fork", "mate-in-one"], epreuves: [{ id: 5, cree: now - J, fin: now + 2 * J, finie: 0, faits: 1 }, { id: 4, cree: now - 9 * J, fin: now - J, finie: 1, faits: 0 }] },
    "GET epreuve": { id: 5, g: 1, role: "prof", exos: "000100020003000400zz", cree: now - J, fin: now + 2 * J, finie: 0, n: 24, faits: 2, moi: { r: "22110", t: 130 },
      classement: [{ rang: 1, p: "Lune88", r: "22222", t: 108 }, { rang: 2, p: "Tigre_vert", r: "22110", t: 130, moi: 1 }] },
    "POST apercu": { prof: "M_Lefort", sorte: 1, n: 1, max: 40, ouvert: 1, deja: 0, plein: 0, trop: 0 }
  };
  const ECRANS = [["classes"], ["creer", 1], ["creer", 2], ["tableau", 1], ["tableauMsg", { g: 1, retire: "Lune88" }], ["tableauMsg", { g: 1, texte: "x" }], ["epreuveNouvelle", 1], ["epreuve", 5],
    ["rejoindre"], ["apercu", { code: "K7QM3P", a: FAUX["POST apercu"] }], ["apercu", { code: "K7QM3P", a: Object.assign({}, FAUX["POST apercu"], { sorte: 2, deja: 1 }) }],
    ["maClasse", 1], ["maClasse", 3], ["retirer", { g: 1, p: "Lune88" }], ["supprimer", 1], ["quitter", 1], ["renommer", 1]];
  const DICTS = {};
  for (const l of CODES) if (l !== "en") DICTS[l] = require("../langues/" + l + "/app.js");
  const manquants = {};
  for (const l of CODES) {
    const w = await page("M_Lefort", cProf, l);
    const vus = new Set();
    const t0 = w.t;
    w.eval("void 0");
    w.t = function (s, v) { vus.add(s); return t0(s, v); };
    w.clApi = async (m, route) => { const k = m + " " + route.split("?")[0]; return FAUX[k] ? { s: 200, j: JSON.parse(JSON.stringify(FAUX[k])) } : { s: 200, j: { ok: true } }; };
    w.menuOuvrir(); w.menuVue("classes"); await pause(100);
    for (const [e, d] of ECRANS) await w.clVue(e, d);
    await w.clVue("tableau", 1); await w.clVue("eleve", { g: 1, j: w.eval("clDonnees").j, p: "Tigre_vert" });
    w.clFin(FAUX["GET epreuve"]);
    w.clGrand("x", w.clTableHtml(FAUX["GET tableau"]));
    w.eval("cp.classe = 1; cp.groupes = 1"); w.menuVue("compte"); await pause(300);
    if (l !== "en") {
      const manque = [...vus].filter(s => typeof s === "string" && !(s in DICTS[l]) && /[A-Za-z]/.test(s) && !/^\{n\}$/.test(s));
      if (manque.length) manquants[l] = manque;
    }
    if (l === "fr") T("le releve des phrases voit bien les ecrans (plus de 100 phrases passees a t())", vus.size > 100, vus.size);
    if (l === "fr") {
      /* Ponctuation : jamais « : ; ! ? » seul en debut de ligne (insecables). */
      await w.clVue("tableau", 1);
      const brut = w.document.getElementById("menuClassesVue").textContent + w.document.getElementById("duelContenu").textContent;
      T("francais : aucune ponctuation haute apres une espace ordinaire", !/ [:;!?»]/.test(brut), (brut.match(/.{0,20} [:;!?»].{0,10}/) || [""])[0]);
    }
    w.close();
  }
  T("chaque phrase des ecrans est traduite dans les neuf langues", !Object.keys(manquants).length, JSON.stringify(manquants).slice(0, 600));

  console.log("--- Pages et Nouveautes ---");
  /* En tete des entrees publiees du jour (les tournois du 30/11, encore fermes par leur interrupteur, attendent : champ « attend »). */
  const NV = require("../nouveautes.json"), n0 = NV.find(e => e.en[0] === "Classes and clubs") || { en: [] };
  T("Nouveautes : l'entree des classes existe, dans les dix langues", n0.en[0] === "Classes and clubs" && NV.slice(0, NV.indexOf(n0)).every(e => e.d >= n0.d) && CODES.every(l => Array.isArray(n0[l]) && n0[l].length === 2 && n0[l][1].length > 80));
  const priv = { en: require("../legal_en.json").privacy };
  for (const l in DICTS) priv[l] = DICTS[l]["@privacy"];
  const MOTS = { en: "join a class", fr: "rejoins une classe", es: "te unes a una clase", pt: "entrar em uma turma", de: "einer Klasse oder einem Verein beitrittst", ru: "вступаешь в класс", it: "entri in una classe", tr: "bir sınıfa ya da kulübe katılırsan", pl: "dołączysz do klasy", id: "bergabung ke kelas" };
  T("Confidentialite : le paragraphe des classes dans les dix langues", CODES.every(l => priv[l].includes(MOTS[l]) && (priv[l].match(/<h4>/g) || []).length === 13), CODES.filter(l => !priv[l].includes(MOTS[l])).join());
  T("Confidentialite : la phrase pour les parents dans les dix langues", CODES.every(l => (priv[l].split("<h4>")[6] || "").split("<p>").length >= 3));
  const ens = l => fs.readFileSync(path.join(SITE, PAGES[l] + ".html"), "utf8");
  T("la page enseignants ne dit plus qu'il n'y a pas de compte de classe", !ens("en").includes("There are no class accounts") && !ens("fr").includes("Il n'y a pas de compte de classe"));
  T("la page enseignants presente les classes dans les dix langues", CODES.every(l => /<strong>/.test(ens(l)) && !ens(l).includes("A teacher or a club leader can create") || l === "en"), CODES.filter(l => l !== "en" && ens(l).includes("A teacher or a club leader can create")).join());

  console.log(`\n=== ${ok} OK, ${ko} FAIL ===`);
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log(`\n=== ${ok} OK, ${ko + 1} FAIL ===`); process.exit(1); });
