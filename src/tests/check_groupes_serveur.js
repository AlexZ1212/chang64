/* Verification automatique de chang64.
   Lancement : node tests/check_groupes_serveur.js

   Classes et clubs (2026-11-30, phase 4 ; decisions d'Alexandre par QCM le
   28/11 et le 30/11). Le serveur des classes (functions/api/groupe/) et ce
   qu'il change dans celui du compte (functions/api/compte/), executes tels
   quels contre une vraie base SQLite en memoire qui imite D1.

   Ce que ce test garde, et qui protege des enfants :
   - un eleve protege (membre d'une Classe) ne peut JAMAIS etre joint par un
     inconnu : ni duel, ni demande d'ami, ni fiche, ni recherche, ni tableaux ;
     seuls ses camarades et son enseignant comptent comme des amis ;
   - sa fiche privee s'allume en entrant et reste verrouillee, meme avec le
     code du compte, tant qu'il est dans la classe ;
   - un enseignant ne voit JAMAIS la fiche ni le tableau d'un eleve qui n'est
     pas (ou plus) dans sa classe, et son tableau ne porte que des chiffres ;
   - de lui-meme, il n'envoie duel et demande d'ami qu'a ses amis deja faits,
     ses camarades et son enseignant, et ne se fait pas de nouvel ami tant
     qu'il est dans la classe (choix d'Alexandre du 30/11) ;
   - dans un Club, rien d'automatique ;
   - le code d'une classe ne se devine pas (essais comptes), les plafonds
     tiennent meme sous des envois simultanes ;
   - l'epreuve : memes regles que les duels, classement seulement apres avoir
     joue, une seule reponse ;
   - quitter, etre retire, supprimer la classe ou son compte : tout part ;
   - une base sans les tables des classes : le reste du site marche. */
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});
const { fausseD1 } = require("../serveur_local.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");

/* Horloge du test : midi en temps universel, un mercredi (comme
   check_compte_serveur.js), pour ne franchir ni minuit ni lundi par hasard. */
const VRAI_NOW = Date.now, DEPART = Date.UTC(2026, 10, 25, 12, 0, 0), LANCEMENT = VRAI_NOW();
let decalage = 0;
Date.now = () => DEPART + (VRAI_NOW() - LANCEMENT) + decalage;
const avancer = ms => { decalage += ms; };
const JOUR = 864e5, MIN = 60e3;

(async () => {
  const dossier = path.join(__dirname, "..", "functions", "api");
  const compte = await import(pathToFileURL(path.join(dossier, "compte", "[[route]].js")).href);
  const groupe = await import(pathToFileURL(path.join(dossier, "groupe", "[[route]].js")).href);
  const regles = await import(pathToFileURL(path.join(dossier, "groupe", "regles.js")).href);
  const cl = await import(pathToFileURL(path.join(dossier, "classement.js")).href);
  const G = groupe._essai, E = compte._essai;
  let env = { DB: fausseD1() };
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);
  const un = (sql, ...a) => lignes(sql, ...a)[0];
  const idDe = p => un("SELECT id FROM comptes WHERE pseudo = ?", p).id;

  async function appelA(mod, base, methode, route, corps, cookie, o) {
    o = o || {};
    const h = { Origin: o.origine || "https://chang64.com" };
    if (corps !== undefined) h["Content-Type"] = "application/json";
    if (cookie) h.Cookie = cookie;
    if (o.ip) h["CF-Connecting-IP"] = o.ip;
    const req = new Request("https://chang64.com/api/" + base + "/" + route, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const rep = await mod.onRequest({ request: req, env, params: { route: route.split("?")[0].split("/") } });
    const texte = await rep.text();
    let j = null; try { j = JSON.parse(texte); } catch (e) {}
    return { s: rep.status, j, texte, cookie: (rep.headers.get("Set-Cookie") || "").split(";")[0], cache: rep.headers.get("Cache-Control") };
  }
  const C = (methode, route, corps, cookie, o) => appelA(compte, "compte", methode, route, corps, cookie, o);
  const Gr = (methode, route, corps, cookie, o) => appelA(groupe, "groupe", methode, route, corps, cookie, o);
  const creer = async (p, donnees) => {
    const r = await C("POST", "creer", { pseudo: p, code: code(1), donnees: donnees || { progress: { solved: 20, rating: 900, days: 2 } } });
    if (r.s !== 201) throw new Error("compte " + p + " : " + r.texte);
    return r.cookie;
  };
  const tableauPublic = async par => (await (await cl.onRequestGet({ request: new Request("https://chang64.com/api/classement?par=" + par), env })).json()).joueurs.map(x => x.p);
  const viderCompteurs = () => env.DB.brut.exec("DELETE FROM essais");
  const EXOS = "000100020003000400zz", EXOS2 = "00a100a200a300a400a5";

  /* ------------------------------------------------------------------ */
  console.log("\n--- Creer une classe, un club ---");
  const kProf = await creer("M_Lefort"), kAutreProf = await creer("Mme_Bernard");
  const kTigre = await creer("Tigre_vert", { progress: { solved: 50, rating: 910, days: 6 } });
  const kLune = await creer("Lune88"), kFou = await creer("FouRapide"), kZoe = await creer("Zoe_inconnue");
  let r = await Gr("POST", "creer", { sorte: 1 });
  T("sans session : 401", r.s === 401 && r.j.erreur === "session");
  r = await Gr("POST", "creer", { sorte: 1 }, kProf, { origine: "https://mechant.example" });
  T("autre origine : 403", r.s === 403);
  for (const sorte of [0, 3, "1", null]) T("sorte " + JSON.stringify(sorte) + " refusee", (await Gr("POST", "creer", { sorte }, kProf)).s === 400);
  r = await Gr("POST", "creer", { sorte: 1, nom: "CM2 B de l'ecole Jules Ferry" }, kProf);
  T("classe creee : 201, un code de 6 signes", r.s === 201 && r.j.sorte === 1 && G.CODE.test(r.j.code), r.texte);
  const classe = r.j.id; let codeClasse = r.j.code;
  T("le nom envoye par le navigateur n'est garde nulle part (aucun texte libre)", !JSON.stringify(lignes("SELECT * FROM groupes")).includes("Jules"));
  T("colonnes de groupes : rien d'autre que prevu", Object.keys(un("SELECT * FROM groupes")).sort().join() === "code,cree,id,ouvert,prof,sorte,vu");
  r = await Gr("POST", "creer", { sorte: 2 }, kProf);
  T("club cree", r.s === 201 && r.j.sorte === 2 && r.j.code !== codeClasse);
  const club = r.j.id, codeClub = r.j.code;
  T("un code tire ne contient ni I, L, O, 0, 1", [...Array(200)].every(() => /^[A-HJKMNP-Z2-9]{6}$/.test(G.codeTirer())));
  T("la saisie « k7q-m3p » ou « K7Q M3P » est ramenee a K7QM3P", G.codePropre("k7q-m3p") === "K7QM3P" && G.codePropre(" K7Q M3P ") === "K7QM3P" && G.codePropre(123) === "");

  console.log("\n--- Plafond : 10 groupes par enseignant, 30 gestes par jour ---");
  const autres = [];
  for (let i = 0; i < 8; i++) { r = await Gr("POST", "creer", { sorte: 2 }, kProf); autres.push(r.j.id); }
  T("dix groupes : le dixieme passe", r.s === 201 && un("SELECT COUNT(*) AS n FROM groupes WHERE prof = ?", idDe("M_Lefort")).n === 10);
  r = await Gr("POST", "creer", { sorte: 2 }, kProf);
  T("le onzieme : 409 « max »", r.s === 409 && r.j.erreur === "max", r.texte);
  T("un autre enseignant n'est pas gene", (await Gr("POST", "creer", { sorte: 1 }, kAutreProf)).s === 201);
  const classeB = un("SELECT id FROM groupes WHERE prof = ?", idDe("Mme_Bernard")).id, codeB = un("SELECT code FROM groupes WHERE id = ?", classeB).code;
  r = await Gr("POST", "supprimer", { g: autres[0] }, kAutreProf);
  T("supprimer le groupe d'un autre : 404, rien ne part", r.s === 404 && un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", autres[0]).n === 1);
  for (const id of autres) await Gr("POST", "supprimer", { g: id }, kProf);
  T("l'enseignant supprime ses 8 clubs d'essai", un("SELECT COUNT(*) AS n FROM groupes WHERE prof = ?", idDe("M_Lefort")).n === 2);
  /* 11 gestes deja comptes (11 creations demandees) : encore 19, puis refus. */
  let refus = 0, passes = 0;
  for (let i = 0; i < 25; i++) { r = await Gr("POST", "code", { g: club }, kProf); if (r.s === 429 && r.j.erreur === "trop") refus++; else if (r.s === 200) passes++; }
  T("30 gestes par jour au plus (19 changements de code passent, 6 refuses)", passes === G.GESTES_PAR_JOUR - 11 && refus === 6, passes + " / " + refus);
  viderCompteurs();
  const codeClubNeuf = un("SELECT code FROM groupes WHERE id = ?", club).code;
  T("le code du club a change", codeClubNeuf !== codeClub && G.CODE.test(codeClubNeuf));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Avant de rejoindre : l'apercu, et les essais de code ---");
  r = await Gr("POST", "apercu", { code: codeClasse });
  T("apercu sans session : 401", r.s === 401);
  r = await Gr("POST", "apercu", { code: "12" }, kTigre);
  T("code mal forme : 400, aucun essai compte", r.s === 400 && lignes("SELECT * FROM essais").length === 0);
  r = await Gr("POST", "apercu", { code: codeClasse.toLowerCase().slice(0, 3) + "-" + codeClasse.toLowerCase().slice(3) }, kTigre);
  T("apercu : qui l'on rejoint, sorte, places", r.s === 200 && r.j.prof === "M_Lefort" && r.j.sorte === 1 && r.j.n === 0 && r.j.max === 40 && r.j.ouvert === 1 && r.j.deja === 0 && r.j.plein === 0 && r.j.trop === 0, r.texte);
  T("l'apercu n'ecrit rien : Tigre n'est pas dans la classe, sa fiche est publique", lignes("SELECT * FROM groupes_membres").length === 0 && un("SELECT prive FROM comptes WHERE pseudo = 'Tigre_vert'").prive === 0);
  T("un bon code ne laisse aucun essai compte", lignes("SELECT * FROM essais").length === 0);
  r = await Gr("POST", "apercu", { code: codeClasse }, kProf);
  T("l'enseignant tape son propre code : 400 « soi »", r.s === 400 && r.j.erreur === "soi");
  const faux = i => "ZZZZ" + "23456789"[i % 8] + "23456789"[(i >> 3) % 8];
  for (let i = 0; i < 4; i++) r = await Gr("POST", "apercu", { code: faux(i) }, kZoe);
  T("faux code : 404 « code »", r.s === 404 && r.j.erreur === "code");
  r = await Gr("POST", "apercu", { code: codeClasse }, kZoe);
  T("4 faux puis le bon : passe, et le compteur repart de zero", r.s === 200 && lignes("SELECT * FROM essais").length === 0);
  for (let i = 0; i < 5; i++) r = await Gr("POST", "rejoindre", { code: faux(i) }, kZoe);
  T("le 5e faux code est encore un essai (404)", r.s === 404);
  r = await Gr("POST", "rejoindre", { code: codeClasse }, kZoe);
  T("ensuite : bloque 15 minutes, meme avec le bon code", r.s === 429 && r.j.erreur === "bloque" && r.j.attendre > 14 * 60 && r.j.attendre <= 15 * 60, r.texte);
  T("...et Zoe n'est pas entree", lignes("SELECT * FROM groupes_membres").length === 0);
  T("un autre compte n'est pas bloque (l'essai est compte par compte)", (await Gr("POST", "apercu", { code: codeClasse }, kLune)).s === 200);
  /* Cent requetes en meme temps ne donnent pas cent essais. */
  const rafale = await Promise.all([...Array(30)].map((_, i) => Gr("POST", "apercu", { code: faux(i + 8) }, kFou)));
  T("30 faux codes simultanes : 5 essais, 25 refus", rafale.filter(x => x.s === 404).length === 5 && rafale.filter(x => x.s === 429).length === 25, rafale.map(x => x.s).join());
  avancer(16 * MIN);
  T("apres 15 minutes, le blocage tombe", (await Gr("POST", "apercu", { code: codeClasse }, kZoe)).s === 200);
  T("les essais ne gardent ni adresse ni numero de compte en clair", lignes("SELECT * FROM essais").every(x => /^[A-Za-z0-9_-]{22}$/.test(x.empreinte)));
  viderCompteurs();
  /* Par connexion Internet : 200 faux codes par jour, tous comptes confondus. */
  await Gr("POST", "apercu", { code: faux(1) }, kZoe, { ip: "203.0.113.7" });
  await Gr("POST", "apercu", { code: faux(2) }, kFou, { ip: "203.0.113.7" });
  const adresse = lignes("SELECT empreinte FROM essais WHERE n = 2");
  T("la connexion a son propre compteur de faux codes", adresse.length === 1 && lignes("SELECT * FROM essais").length === 3);
  env.DB.brut.prepare("UPDATE essais SET n = ? WHERE empreinte = ?").run(G.ESSAIS_CONNEXION_JOUR, adresse[0].empreinte);
  r = await Gr("POST", "apercu", { code: codeClasse }, kLune, { ip: "203.0.113.7" });
  T("200 faux codes depuis une connexion : elle est fermee jusqu'au lendemain, meme pour un bon code", r.s === 429 && r.j.erreur === "bloque" && r.j.attendre > 3600, r.texte);
  T("...une autre connexion passe", (await Gr("POST", "apercu", { code: codeClasse }, kLune, { ip: "198.51.100.9" })).s === 200);
  viderCompteurs();

  /* ------------------------------------------------------------------ */
  console.log("\n--- Rejoindre une Classe : la fiche privee s'allume ---");
  T("avant : Tigre est public, dans les tableaux et la recherche", (await C("GET", "etat", undefined, kTigre)).j.prive === 0 && (await tableauPublic("resolus")).includes("Tigre_vert") && (await C("GET", "membres?q=Tig", undefined, kZoe)).j.membres.includes("Tigre_vert"));
  r = await Gr("POST", "rejoindre", { code: codeClasse }, kTigre);
  T("Tigre rejoint : 201", r.s === 201 && r.j.ok === true && r.j.id === classe && r.j.sorte === 1 && r.j.prof === "M_Lefort" && r.j.prive === 1, r.texte);
  T("une ligne d'appartenance, fiche privee allumee", lignes("SELECT * FROM groupes_membres").length === 1 && un("SELECT prive FROM comptes WHERE pseudo = 'Tigre_vert'").prive === 1);
  r = await C("GET", "etat", undefined, kTigre);
  T("l'etat du compte le dit : prive et verrouille par la classe", r.j.prive === 1 && r.j.classe === 1, r.texte);
  T("l'etat d'un compte hors classe ne porte pas la cle", (await C("GET", "etat", undefined, kZoe)).j.classe === undefined);
  r = await Gr("POST", "rejoindre", { code: codeClasse }, kTigre);
  T("rejoindre deux fois : sans effet", r.s === 201 && lignes("SELECT * FROM groupes_membres").length === 1);
  await Gr("POST", "rejoindre", { code: codeClasse }, kLune);
  await Gr("POST", "rejoindre", { code: codeClasse }, kFou);
  T("Lune et Fou rejoignent aussi", un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", classe).n === 3);
  r = await Gr("POST", "apercu", { code: codeClasse }, kTigre);
  T("apercu d'un membre : « deja »", r.s === 200 && r.j.deja === 1 && r.j.n === 3);

  console.log("\n--- Un eleve protege ne peut pas etre joint par un inconnu ---");
  const defi = (de, a) => C("POST", "defi-envoyer", { a, exos: EXOS, r: "22110", t: 95 }, de);
  r = await defi(kZoe, "Tigre_vert");
  T("duel d'une inconnue : refuse comme un pseudo inconnu (404)", r.s === 404 && r.j.erreur === "membre" && lignes("SELECT * FROM defis").length === 0, r.texte);
  r = await C("GET", "profil?p=Tigre_vert", undefined, kZoe);
  T("fiche pour une inconnue : 403, aucun chiffre", r.s === 403 && r.j.erreur === "prive" && r.j.r === undefined);
  r = await C("GET", "profil?p=Tigre_vert");
  T("fiche sans session : 403", r.s === 403);
  r = await C("POST", "ami-ajouter", { pseudo: "Tigre_vert" }, kZoe);
  T("demande d'ami d'une inconnue : rien n'est pose, rien ne le denonce", r.s === 202 && lignes("SELECT * FROM demandes_amis").length === 0);
  T("absent de la recherche de membres", !(await C("GET", "membres?q=Tig", undefined, kZoe)).j.membres.includes("Tigre_vert"));
  T("absent des tableaux publics", !(await tableauPublic("resolus")).includes("Tigre_vert") && !(await tableauPublic("note")).includes("Tigre_vert"));
  r = await C("GET", "profil?p=Tigre_vert", undefined, kAutreProf);
  T("un enseignant d'une AUTRE classe ne voit pas sa fiche (403)", r.s === 403 && r.j.erreur === "prive");
  T("...ni ne peut lui envoyer de duel", (await defi(kAutreProf, "Tigre_vert")).s === 404);

  console.log("\n--- Camarades et enseignant comptent comme des amis ---");
  r = await C("GET", "profil?p=Tigre_vert", undefined, kLune);
  T("une camarade voit sa fiche, marquee privee, jamais en cache", r.s === 200 && r.j.p === "Tigre_vert" && r.j.prive === 1 && r.cache === "no-store", r.texte);
  r = await C("GET", "profil?p=Tigre_vert", undefined, kProf);
  T("son enseignant aussi", r.s === 200 && r.j.r === 50);
  T("une camarade lui envoie un duel", (await defi(kLune, "Tigre_vert")).s === 201);
  T("son enseignant aussi", (await defi(kProf, "Tigre_vert")).s === 201);
  await C("POST", "prive", { prive: 1 }, kProf);
  T("l'enseignant en fiche privee : son eleve peut l'inviter", (await defi(kTigre, "M_Lefort")).s === 201);
  T("...une inconnue non", (await defi(kZoe, "M_Lefort")).s === 404);
  await C("POST", "prive", { prive: 0, code: code(1) }, kProf);
  T("aucune ligne d'amis n'a ete creee : c'est la classe qui relie", lignes("SELECT * FROM amis").length === 0);
  T("lies() : camarades, eleve et enseignant, dans les deux sens ; personne d'autre", await regles.lies(env, idDe("Tigre_vert"), idDe("Lune88")) && await regles.lies(env, idDe("Lune88"), idDe("Tigre_vert"))
    && await regles.lies(env, idDe("Tigre_vert"), idDe("M_Lefort")) && await regles.lies(env, idDe("M_Lefort"), idDe("Tigre_vert"))
    && !(await regles.lies(env, idDe("Tigre_vert"), idDe("Zoe_inconnue"))) && !(await regles.lies(env, idDe("Tigre_vert"), idDe("Mme_Bernard"))) && !(await regles.lies(env, idDe("Tigre_vert"), idDe("Tigre_vert"))));
  /* Un blocage reste au-dessus de la classe. */
  env.DB.brut.prepare("INSERT INTO blocages (compte_id, bloque_id, cree) VALUES (?, ?, ?)").run(idDe("Tigre_vert"), idDe("FouRapide"), Date.now());
  T("un camarade bloque reste bloque", (await defi(kFou, "Tigre_vert")).s === 429);
  env.DB.brut.exec("DELETE FROM blocages");
  /* Deux classes du meme enseignant : leurs eleves ne sont pas camarades. */
  r = await Gr("POST", "creer", { sorte: 1 }, kProf);
  const classe2 = r.j.id, codeClasse2 = r.j.code, kNina = await creer("Nina_6e");
  await Gr("POST", "rejoindre", { code: codeClasse2 }, kNina);
  T("eleves de deux classes du meme enseignant : pas relies", (await defi(kNina, "Tigre_vert")).s === 404 && (await C("GET", "profil?p=Tigre_vert", undefined, kNina)).s === 403);

  console.log("\n--- La fiche privee est verrouillee tant qu'il est dans la classe ---");
  r = await C("POST", "prive", { prive: 0, code: code(1) }, kTigre);
  T("l'eteindre, meme avec le bon code : 409 « classe »", r.s === 409 && r.j.erreur === "classe" && un("SELECT prive FROM comptes WHERE pseudo = 'Tigre_vert'").prive === 1, r.texte);
  const essaisAvant = JSON.stringify(lignes("SELECT * FROM essais ORDER BY empreinte"));
  r = await C("POST", "prive", { prive: 0 }, kTigre);
  await C("POST", "prive", { prive: 0, code: code(9) }, kTigre);
  T("sans code ou avec un faux code : 409 aussi, et aucun essai de code n'est compte", r.s === 409 && JSON.stringify(lignes("SELECT * FROM essais ORDER BY empreinte")) === essaisAvant);
  T("la rallumer : sans effet, sans erreur", (await C("POST", "prive", { prive: 1 }, kTigre)).s === 200);
  T("protege() : les eleves d'une Classe, pas l'enseignant, pas l'inconnue", await regles.protege(env, idDe("Tigre_vert")) && !(await regles.protege(env, idDe("M_Lefort"))) && !(await regles.protege(env, idDe("Zoe_inconnue"))));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Un eleve protege n'invite, de lui-meme, que ses amis, ses camarades et son enseignant ---");
  /* Sami a un ami d'avant la classe, et une demande d'ami recue avant d'y entrer. */
  const kSami = await creer("Sami_eleve"), kVieil = await creer("Vieil_ami"), kDem = await creer("Demandeur_avant"), kCache = await creer("Cache_prive");
  await C("POST", "ami-ajouter", { pseudo: "Vieil_ami" }, kSami);
  await C("POST", "ami-accepter", { pseudo: "Sami_eleve" }, kVieil);
  await C("POST", "ami-ajouter", { pseudo: "Sami_eleve" }, kDem);
  await C("POST", "prive", { prive: 1 }, kCache);
  T("avant la classe : Sami a un ami, une demande recue, et invite qui il veut", lignes("SELECT * FROM amis").length === 2 && lignes("SELECT * FROM demandes_amis").length === 1 && (await defi(kSami, "Zoe_inconnue")).s === 201);
  await Gr("POST", "rejoindre", { code: codeClasse }, kSami);
  const nDefis = () => un("SELECT COUNT(*) AS n FROM defis").n, nDemandes = () => un("SELECT COUNT(*) AS n FROM demandes_amis").n, nAmis = () => un("SELECT COUNT(*) AS n FROM amis").n;
  let avant = [nDefis(), nDemandes(), nAmis()].join();
  r = await defi(kSami, "Zoe_inconnue");
  T("duel vers une inconnue publique : 403 « classe », rien n'est envoye", r.s === 403 && r.j.erreur === "classe" && [nDefis(), nDemandes(), nAmis()].join() === avant, r.texte);
  r = await C("POST", "ami-ajouter", { pseudo: "Zoe_inconnue" }, kSami);
  T("demande d'ami vers une inconnue publique : 403 « classe », rien n'est pose", r.s === 403 && r.j.erreur === "classe" && [nDefis(), nDemandes(), nAmis()].join() === avant, r.texte);
  T("...vers un autre enseignant aussi", (await defi(kSami, "Mme_Bernard")).s === 403 && (await C("POST", "ami-ajouter", { pseudo: "Mme_Bernard" }, kSami)).s === 403);
  T("une fiche privee inconnue reste « pseudo inconnu » (404), pas « classe »", (await defi(kSami, "Cache_prive")).s === 404);
  T("un pseudo qui n'existe pas : 404, comme avant", (await defi(kSami, "Personne_ici")).s === 404 && (await C("POST", "ami-ajouter", { pseudo: "Personne_ici" }, kSami)).s === 404);
  T("duel vers son ami d'avant la classe : passe", (await defi(kSami, "Vieil_ami")).s === 201);
  T("duel vers un camarade et vers son enseignant : passe", (await defi(kSami, "Tigre_vert")).s === 201 && (await defi(kSami, "M_Lefort")).s === 201);
  r = await C("POST", "ami-ajouter", { pseudo: "Vieil_ami" }, kSami);
  T("son ami d'avant reste son ami", r.s === 201 && r.j.etat === "amis" && nAmis() === 2);
  avant = [nDemandes(), nAmis()].join();
  T("pas de demande d'ami entre camarades ni vers l'enseignant : 403 « classe », rien n'est pose", (r = await C("POST", "ami-ajouter", { pseudo: "Tigre_vert" }, kSami)).s === 403 && r.j.erreur === "classe" && (await C("POST", "ami-ajouter", { pseudo: "M_Lefort" }, kSami)).s === 403 && [nDemandes(), nAmis()].join() === avant);
  r = await C("POST", "ami-accepter", { pseudo: "Demandeur_avant" }, kSami);
  T("la demande recue avant la classe ne s'accepte pas pendant la classe : 403 « classe », elle attend", r.s === 403 && r.j.erreur === "classe" && [nDemandes(), nAmis()].join() === avant);
  T("la liste d'amis reste lisible", (r = await C("GET", "amis", undefined, kSami)).s === 200 && r.j.amis.length === 1 && r.j.demandes.length === 1);
  T("horsDeSaClasse() : inconnue oui ; ami, camarade, enseignant non ; un membre sans classe n'est jamais concerne", await regles.horsDeSaClasse(env, idDe("Sami_eleve"), idDe("Zoe_inconnue")) && !(await regles.horsDeSaClasse(env, idDe("Sami_eleve"), idDe("Vieil_ami"))) && !(await regles.horsDeSaClasse(env, idDe("Sami_eleve"), idDe("Tigre_vert"))) && !(await regles.horsDeSaClasse(env, idDe("Sami_eleve"), idDe("M_Lefort"))) && !(await regles.horsDeSaClasse(env, idDe("Zoe_inconnue"), idDe("Mme_Bernard"))) && !(await regles.horsDeSaClasse(env, idDe("M_Lefort"), idDe("Zoe_inconnue"))));
  T("un membre sans classe invite comme avant", (await defi(kZoe, "Mme_Bernard")).s === 201 && (await C("POST", "ami-ajouter", { pseudo: "Mme_Bernard" }, kZoe)).s === 202);
  T("l'enseignant aussi", (await defi(kProf, "Zoe_inconnue")).s === 201);
  await Gr("POST", "quitter", { g: classe }, kSami);
  T("sorti de la classe, Sami invite de nouveau qui il veut et accepte la demande qui attendait", (await defi(kSami, "Mme_Bernard")).s === 201 && (r = await C("POST", "ami-accepter", { pseudo: "Demandeur_avant" }, kSami)).s === 201 && nAmis() === 4, r.texte);
  await C("POST", "prive", { prive: 0, code: code(1) }, kSami);
  env.DB.brut.exec("DELETE FROM defis; DELETE FROM demandes_amis;");
  viderCompteurs();

  /* ------------------------------------------------------------------ */
  console.log("\n--- Dans un Club, rien d'automatique ---");
  const kAna = await creer("Ana_club"), kBob = await creer("Bob_club");
  r = await Gr("POST", "rejoindre", { code: codeClubNeuf }, kAna);
  T("Ana rejoint le club : sa fiche reste publique, rien n'est verrouille", r.s === 201 && r.j.prive === 0 && un("SELECT prive FROM comptes WHERE pseudo = 'Ana_club'").prive === 0 && (await C("GET", "etat", undefined, kAna)).j.classe === undefined);
  await Gr("POST", "rejoindre", { code: codeClubNeuf }, kBob);
  await C("POST", "prive", { prive: 1 }, kAna);
  T("Ana choisit la fiche privee : fermee aux autres membres du club", (await defi(kBob, "Ana_club")).s === 404 && (await C("GET", "profil?p=Ana_club", undefined, kBob)).s === 403);
  T("...et au responsable du club", (await defi(kProf, "Ana_club")).s === 404 && (await C("GET", "profil?p=Ana_club", undefined, kProf)).s === 403);
  r = await C("POST", "prive", { prive: 0, code: code(1) }, kAna);
  T("...et elle la rouvre avec son code : un club ne verrouille rien", r.s === 200 && un("SELECT prive FROM comptes WHERE pseudo = 'Ana_club'").prive === 0);
  T("protege() : faux pour un membre de club", !(await regles.protege(env, idDe("Ana_club"))));
  T("un membre de club invite qui il veut et se fait des amis comme avant", (await defi(kAna, "Zoe_inconnue")).s === 201 && (await C("POST", "ami-ajouter", { pseudo: "Zoe_inconnue" }, kAna)).s === 202);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Inscriptions fermees, classe pleine, trois groupes, blocage ---");
  const kPing = await creer("Pingouin_7");
  T("fermer : reserve a l'enseignant", (await Gr("POST", "fermer", { g: classe }, kAutreProf)).s === 404 && (await Gr("POST", "fermer", { g: classe }, kTigre)).s === 404);
  r = await Gr("POST", "fermer", { g: classe }, kProf);
  T("l'enseignant ferme les inscriptions", r.s === 200 && r.j.ouvert === 0 && un("SELECT ouvert FROM groupes WHERE id = ?", classe).ouvert === 0);
  r = await Gr("POST", "apercu", { code: codeClasse }, kPing);
  T("apercu : inscriptions fermees", r.s === 200 && r.j.ouvert === 0);
  r = await Gr("POST", "rejoindre", { code: codeClasse }, kPing);
  T("rejoindre : 403 « ferme », fiche inchangee", r.s === 403 && r.j.erreur === "ferme" && un("SELECT prive FROM comptes WHERE pseudo = 'Pingouin_7'").prive === 0);
  T("les membres deja la restent", un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", classe).n === 3);
  await Gr("POST", "ouvrir", { g: classe }, kProf);
  /* Classe pleine : 40. On en seme 36 de plus (39 en tout), puis deux eleves arrivent en meme temps. */
  for (let i = 0; i < 36; i++) env.DB.brut.prepare("INSERT INTO groupes_membres (groupe_id, compte_id, cree) VALUES (?, ?, ?)").run(classe, 5000 + i, Date.now());
  const kDer1 = await creer("Dernier_1"), kDer2 = await creer("Dernier_2");
  const deux = await Promise.all([Gr("POST", "rejoindre", { code: codeClasse }, kDer1), Gr("POST", "rejoindre", { code: codeClasse }, kDer2)]);
  T("39 eleves, deux arrivent en meme temps : un seul entre, l'autre lit « plein »", deux.map(x => x.s).sort().join() === "201,409" && deux.find(x => x.s === 409).j.erreur === "plein" && un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", classe).n === 40, deux.map(x => x.texte).join(" | "));
  T("...et seul celui qui est entre a la fiche privee", lignes("SELECT pseudo, prive FROM comptes WHERE pseudo LIKE 'Dernier%'").filter(x => x.prive === 1).length === 1);
  r = await Gr("POST", "apercu", { code: codeClasse }, kPing);
  T("apercu d'une classe pleine", r.j.plein === 1 && r.j.n === 40);
  T("rejoindre une classe pleine : 409", (await Gr("POST", "rejoindre", { code: codeClasse }, kPing)).j.erreur === "plein");
  env.DB.brut.exec("DELETE FROM groupes_membres WHERE compte_id >= 5000");
  /* Trois groupes au plus par eleve. */
  const kMulti = await creer("Multi_classes"), codes3 = [];
  for (const k of [kAutreProf, kAna, kBob]) codes3.push((await Gr("POST", "creer", { sorte: 2 }, k)).j.code);
  for (const c of codes3) r = await Gr("POST", "rejoindre", { code: c }, kMulti);
  T("trois groupes rejoints", r.s === 201 && un("SELECT COUNT(*) AS n FROM groupes_membres WHERE compte_id = ?", idDe("Multi_classes")).n === 3);
  r = await Gr("POST", "apercu", { code: codeClasse }, kMulti);
  T("apercu d'un quatrieme : « trop »", r.j.trop === 1);
  r = await Gr("POST", "rejoindre", { code: codeClasse }, kMulti);
  T("le quatrieme : 409 « trop_groupes », fiche inchangee", r.s === 409 && r.j.erreur === "trop_groupes" && un("SELECT prive FROM comptes WHERE pseudo = 'Multi_classes'").prive === 0);
  /* L'enseignant a bloque ce membre : le code repond comme un code inconnu. */
  env.DB.brut.prepare("INSERT INTO blocages (compte_id, bloque_id, cree) VALUES (?, ?, ?)").run(idDe("M_Lefort"), idDe("Pingouin_7"), Date.now());
  viderCompteurs();
  r = await Gr("POST", "rejoindre", { code: codeClasse }, kPing);
  T("membre bloque par l'enseignant : « code » inconnu (404), essai compte, pas d'entree", r.s === 404 && r.j.erreur === "code" && lignes("SELECT * FROM essais WHERE n = 1").length === 1 && !un("SELECT 1 AS x FROM groupes_membres WHERE compte_id = ?", idDe("Pingouin_7")));
  T("...l'apercu repond pareil", (await Gr("POST", "apercu", { code: codeClasse }, kPing)).s === 404);
  env.DB.brut.exec("DELETE FROM blocages"); viderCompteurs();
  T("10 entrees par jour et par compte", await (async () => { let n = 0; for (let i = 0; i < 12; i++) { await Gr("POST", "quitter", { g: classe }, kPing); if ((await Gr("POST", "rejoindre", { code: codeClasse }, kPing)).s === 201) n++; } return n === G.ENTREES_PAR_JOUR; })());
  viderCompteurs();
  await Gr("POST", "rejoindre", { code: codeClasse }, kPing);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Changer le code ---");
  T("changer le code : reserve a l'enseignant", (await Gr("POST", "code", { g: classe }, kTigre)).s === 404 && (await Gr("POST", "code", { g: classe }, kAutreProf)).s === 404 && un("SELECT code FROM groupes WHERE id = ?", classe).code === codeClasse);
  r = await Gr("POST", "code", { g: classe }, kProf);
  T("nouveau code rendu a l'enseignant", r.s === 200 && G.CODE.test(r.j.code) && r.j.code !== codeClasse);
  const ancienCode = codeClasse; codeClasse = r.j.code;
  T("l'ancien code ne marche plus", (await Gr("POST", "apercu", { code: ancienCode }, kZoe)).s === 404);
  T("les membres restent", un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", classe).n === 5);
  viderCompteurs();

  /* ------------------------------------------------------------------ */
  console.log("\n--- Le tableau de l'enseignant : des chiffres, rien d'autre ---");
  const lundiTs = Date.parse(E.lundi(Date.now()) + "T00:00:00Z"), maintenant = Date.now();
  const erreurs = (...themes) => themes.map((th, i) => ({ id: "p" + (100 + i), theme: th, code: "", ts: maintenant - 3 * JOUR, box: 1, due: maintenant }));
  const synchro = async (k, donnees) => {
    const v = (await C("GET", "synchro", undefined, k)).j.version;
    return C("PUT", "synchro", { version: v, donnees }, k);
  };
  r = await synchro(kTigre, {
    progress: { solved: 92, rating: 910, days: 6, badges: ["a"], mistakeQueue: erreurs("Knight fork", "Knight fork", "Pin").concat([{ id: "p9", theme: "Bonjour, appelle-moi au 06 12 34 56 78", ts: maintenant }, { id: "p8", theme: "Skewer", ts: maintenant - 45 * JOUR }]) },
    chemin: { v: 2, c: { regles: { e: 3, x: 0, f: [0, 1, 2, 3] }, securite: { e: 1, x: 2, f: [0], b: 2 }, "mon nom est Paul": { e: 0, x: 0, f: [0] } }, o: ["mats", "ecole Jules Ferry"], p: { t: 1, n: 3 } },
    debut: { e: 5, x: 0, f: [0, 1, 2, 3, 4] },
    games: [
      { t: maintenant - 3600e3, k: "o", c: "w", r: "win", lvl: 2, m: "e2e4 e7e5" },
      { t: maintenant - 7200e3, k: "d", c: "b", r: "loss", adv: "Mechant_Adversaire", m: "d2d4 d7d5" },
      { t: lundiTs + 60e3, k: "c", c: "w", r: "draw", adv: "Autre_Adv", m: "c2c4" },
      { t: lundiTs + 120e3, k: "o", c: "w", r: "win", m: "g1f3" },
      { t: lundiTs - 3600e3, k: "o", c: "w", r: "win", m: "b1c3" }
    ],
    friendgames: [{ t: maintenant, k: "l", r: "win", m: "a2a3" }],
    prefs: { secret: "mot-de-passe-du-wifi" }
  });
  T("Tigre synchronise sa progression", r.s === 200, r.texte);
  let releve = JSON.parse(un("SELECT releve FROM groupes_membres WHERE compte_id = ? AND groupe_id = ?", idDe("Tigre_vert"), classe).releve);
  T("le releve : semaine, Apprendre, parties de la semaine, themes rates", releve.s === E.lundi(Date.now())
    && JSON.stringify(releve.a) === JSON.stringify([["debut", 5, 0], ["regles", 4, 0], ["securite", 1, 2]]) && JSON.stringify(releve.o) === '["mats"]'
    && JSON.stringify(releve.p) === "[4,2,1,1]" && JSON.stringify(releve.t) === '[["knight-fork",2],["pin",1]]', JSON.stringify(releve));
  const texteReleve = JSON.stringify(releve);
  T("aucun texte libre n'y passe (theme ou chapitre farfelu ecarte)", !/Bonjour|06 12|Paul|Jules/.test(texteReleve));
  T("ni coups, ni adversaires, ni preferences", !/e2e4|d2d4|Mechant|Autre_Adv|wifi|secret/.test(texteReleve));
  T("le releve reste petit", texteReleve.length < 1200);
  const avantEcritures = un("SELECT total_changes() AS n").n;
  await regles.releveNoter(env, idDe("Tigre_vert"), JSON.parse(un("SELECT donnees FROM comptes WHERE pseudo = 'Tigre_vert'").donnees), Date.now());
  T("un releve inchange n'est pas reecrit", un("SELECT total_changes() AS n").n === avantEcritures);
  await regles.releveNoter(env, idDe("Zoe_inconnue"), { progress: { mistakeQueue: erreurs("Knight fork") } }, Date.now());
  T("un membre sans classe : aucune ecriture", un("SELECT total_changes() AS n").n === avantEcritures);
  await synchro(kLune, { progress: { solved: 31, rating: 845, days: 3, mistakeQueue: erreurs("Pin", "Knight fork") }, games: [{ t: maintenant, k: "o", r: "win" }, { t: maintenant, k: "o", r: "win" }] });

  r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
  T("tableau de l'enseignant : 200, role « prof », code et reglages", r.s === 200 && r.j.role === "prof" && r.j.code === codeClasse && r.j.sorte === 1 && r.j.ouvert === 1 && r.j.max === 40 && r.j.semaine === E.lundi(Date.now()) && r.j.membres.length === 5, r.texte);
  const ligne = p => r.j.membres.find(x => x.p === p);
  let t = ligne("Tigre_vert");
  T("Tigre : exercices de la semaine, niveau, serie, venu", t && t.s === 42 && t.n === 910 && t.j === 6 && t.venu === 1 && t.jours === 0, JSON.stringify(t));
  T("Tigre : Apprendre et parties de la semaine (4 jouees, 2-1-1)", t && JSON.stringify(t.a) === JSON.stringify(releve.a) && JSON.stringify(t.o) === '["mats"]' && JSON.stringify(t.pa) === "[4,2,1,1]");
  T("les plus actifs d'abord", r.j.membres[0].p === "Tigre_vert" && r.j.membres[1].p === "Lune88");
  T("un eleve qui n'a rien fait depuis son entree : releve de depart, tout a zero", ligne("FouRapide").s === 0 && ligne("FouRapide").a.length === 0 && JSON.stringify(ligne("FouRapide").pa) === "[0,0,0,0]");
  env.DB.brut.prepare("UPDATE groupes_membres SET releve = '' WHERE compte_id = ?").run(idDe("Pingouin_7"));
  r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
  T("un releve vide ou illisible : le tableau tient, sans chiffres pour lui", r.s === 200 && ligne("Pingouin_7").a === null && ligne("Pingouin_7").pa === null && ligne("Pingouin_7").n === 900);
  env.DB.brut.prepare("UPDATE groupes_membres SET releve = '{pas du json' WHERE compte_id = ?").run(idDe("Pingouin_7"));
  T("...meme abime", (r = await Gr("GET", "tableau?g=" + classe, undefined, kProf)).s === 200 && ligne("Pingouin_7").a === null);
  T("cles d'une ligne : rien d'autre que prevu", Object.keys(t).sort().join() === "a,depuis,j,jours,n,o,p,pa,s,venu");
  T("le tableau ne porte ni progression, ni code de compte, ni coups, ni adversaires, ni amis", !/pin_hash|secours|donnees|mistakeQueue|e2e4|Mechant|wifi|amis|releve/.test(r.texte));
  T("themes de la classe : rien tant que moins de 3 eleves ont des erreurs", Array.isArray(r.j.themes) && r.j.themes.length === 0);
  await synchro(kFou, { progress: { solved: 12, rating: 780, days: 1, mistakeQueue: erreurs("Pin", "Mate in one") } });
  r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
  T("a 3 eleves avec des erreurs : les themes les plus rates, sans nom ni chiffre par eleve", JSON.stringify(r.j.themes) === '["pin","knight-fork","mate-in-one"]', JSON.stringify(r.j.themes));
  /* Les vrais themes du site (data/theme-levels.json) : des noms anglais avec
     des espaces. Chacun doit arriver jusqu'au tableau (defaut du 30/11 : seuls
     Pin, Skewer et Deflection passaient, la ligne restait presque vide). */
  {
    const fichiers = [path.join(__dirname, "..", "site", "data", "theme-levels.json"), path.join(__dirname, "..", "..", "chang64-site", "data", "theme-levels.json")];
    const fichier = fichiers.find(x => fs.existsSync(x));
    const vrais = fichier ? Object.keys(JSON.parse(fs.readFileSync(fichier, "utf8"))) : [];
    T("la liste des vrais themes du site est lue (au moins 10)", vrais.length >= 10 && vrais.includes("Mate in one") && vrais.includes("Back-rank mate"), String(fichier) + " : " + vrais.length);
    const cles = vrais.map(regles.themeCle);
    T("chaque vrai theme devient un identifiant de moins de 24 signes", cles.every(c => /^[a-z][a-z0-9-]{0,22}$/.test(c)), cles.join());
    T("deux themes ne donnent jamais le meme identifiant", new Set(cles).size === vrais.length);
    T("exemples : « Mate in one » -> mate-in-one, « Back-rank mate » -> back-rank-mate", regles.themeCle("Mate in one") === "mate-in-one" && regles.themeCle("Back-rank mate") === "back-rank-mate" && regles.themeCle("Pin") === "pin");
    const perdus = vrais.filter(th => {
      const t = JSON.parse(regles.releveCalculer({ progress: { mistakeQueue: [{ id: "p1", theme: th, ts: Date.now() }] } }, Date.now())).t;
      return !(t.length === 1 && t[0][0] === regles.themeCle(th) && t[0][1] === 1);
    });
    T("chaque vrai theme rate arrive dans le releve", perdus.length === 0, perdus.join());
    T("ce qui n'est pas un theme reste ecarte : texte long, nombre, objet, chaine vide", ["Bonjour, appelle-moi au 06 12 34 56 78", 42, { a: 1 }, "", "   ", "!!!", "x".repeat(61)].every(th => JSON.parse(regles.releveCalculer({ progress: { mistakeQueue: [{ id: "p1", theme: th, ts: Date.now() }] } }, Date.now())).t.length === 0));

    /* Listes fermees (regle d'Alexandre : jamais de texte libre entre membres).
       Le releve ne garde que les themes et les chapitres connus du serveur ;
       ces deux listes doivent suivre le site, sinon ce test echoue. */
    const manquants = vrais.filter(th => !regles.THEMES_CONNUS.includes(th)), disparus = regles.THEMES_CONNUS.filter(th => !vrais.includes(th));
    T("THEMES_CONNUS (regles.js) = les themes de data/theme-levels.json, ni plus ni moins", vrais.length > 0 && manquants.length === 0 && disparus.length === 0, "a ajouter dans regles.js : [" + manquants.join(", ") + "] ; a retirer : [" + disparus.join(", ") + "]");
    const plan = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "chemin", "plan.json"), "utf8")).chapitres;
    T("CHAPITRES_CONNUS (regles.js) = les chapitres de chemin/plan.json, dans le meme ordre", Array.isArray(plan) && plan.length > 0 && JSON.stringify(plan) === JSON.stringify(regles.CHAPITRES_CONNUS), "plan : " + JSON.stringify(plan) + " ; regles.js : " + JSON.stringify(regles.CHAPITRES_CONNUS));
    const glisse = JSON.parse(regles.releveCalculer({
      progress: { mistakeQueue: ["je-suis-paul", "appelle-0612345678", "paul", "pin-code-1234", "Pin"].map((th, i) => ({ id: "p" + i, theme: th, ts: Date.now() })) },
      chemin: { v: 2, c: { "je-suis-paul": { f: [0] }, "rdv-17h-parc": { f: [0, 1] }, paul: { f: [0] }, regles: { f: [0] } }, o: ["appelle-moi", "paul", "mats"] },
      debut: { f: [0] }
    }, Date.now()));
    T("un texte court glisse a la place d'un theme (« je-suis-paul », « appelle-0612345678 ») est ecarte ; le vrai theme reste", JSON.stringify(glisse.t) === '[["pin",1]]', JSON.stringify(glisse.t));
    T("pareil a la place d'un chapitre, commence ou ouvert d'office", JSON.stringify(glisse.a) === '[["debut",1,0],["regles",1,0]]' && JSON.stringify(glisse.o) === '["mats"]', JSON.stringify(glisse));
    T("le releve ne contient alors aucun mot de l'eleve", !/paul|appelle|rdv|parc|0612|1234/.test(JSON.stringify(glisse)));
    /* Meme une ligne gardee qui aurait ete abimee ne sort pas telle quelle. */
    const abime = JSON.stringify({ s: "bonjour madame", a: [["je-suis-paul", 1, 0], ["regles", 2, 0], "paul", ["mats", "trois", -5]], o: ["appelle-moi", "mats", 7], p: [3, "deux", 1, 1e9], t: [["je-suis-paul", 3], ["pin", 1], ["knight-fork", "beaucoup"], "paul"] });
    const relu = regles.releveLire(abime);
    T("releveLire : seuls les noms connus et des nombres bornes ressortent", JSON.stringify(relu) === JSON.stringify({ s: "", a: [["regles", 2, 0], ["mats", 0, 0]], o: ["mats"], p: [3, 0, 1, 99], t: [["pin", 1], ["knight-fork", 0]] }), JSON.stringify(relu));
    env.DB.brut.prepare("UPDATE groupes_membres SET releve = ? WHERE compte_id = ?").run(abime, idDe("Pingouin_7"));
    r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
    T("...et le tableau de l'enseignant ne montre aucun mot glisse", r.s === 200 && !/paul|appelle|bonjour|madame|trois|beaucoup/.test(r.texte) && JSON.stringify(ligne("Pingouin_7").a) === '[["regles",2,0],["mats",0,0]]' && JSON.stringify(r.j.themes) === '["pin","knight-fork","mate-in-one"]', r.texte);
    env.DB.brut.prepare("UPDATE groupes_membres SET releve = '' WHERE compte_id = ?").run(idDe("Pingouin_7"));
  }
  /* Pas venu depuis 9 jours. */
  env.DB.brut.prepare("UPDATE comptes SET vu = ? WHERE pseudo = 'Pingouin_7'").run(Date.now() - 9 * JOUR - 3600e3);
  r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
  T("« pas venu depuis 9 jours » : un nombre de jours, pas une date", ligne("Pingouin_7").venu === 0 && ligne("Pingouin_7").jours === 9 && ligne("Pingouin_7").vu === undefined);

  console.log("\n--- Qui a le droit de voir le tableau ---");
  r = await Gr("GET", "tableau?g=" + classe, undefined, kLune);
  T("un eleve : role « membre », pseudos et exercices de la semaine seulement", r.s === 200 && r.j.role === "membre" && r.j.prof === "M_Lefort" && r.j.membres.length === 5 && r.j.membres.every(x => Object.keys(x).sort().join() === "p,s") && r.j.membres[0].p === "Tigre_vert" && r.j.membres[0].s === 42, r.texte);
  T("...ni code de la classe, ni themes, ni niveau des autres", r.j.code === undefined && r.j.themes === undefined && !r.texte.includes(codeClasse) && !/910|"a":|"pa":/.test(r.texte));
  r = await Gr("GET", "tableau?g=" + classe, undefined, kAutreProf);
  T("un autre enseignant : 404, comme si la classe n'existait pas", r.s === 404 && r.j.erreur === "groupe" && !r.texte.includes("Tigre"));
  T("une inconnue : 404", (await Gr("GET", "tableau?g=" + classe, undefined, kZoe)).s === 404);
  T("sans session : 401", (await Gr("GET", "tableau?g=" + classe)).s === 401);
  T("numero farfelu : 400", (await Gr("GET", "tableau?g=1%20OR%201=1", undefined, kProf)).s === 400 && (await Gr("GET", "tableau", undefined, kProf)).s === 400);
  T("eleve de l'autre classe du meme enseignant : 404", (await Gr("GET", "tableau?g=" + classe, undefined, kNina)).s === 404);

  /* ------------------------------------------------------------------ */
  console.log("\n--- L'epreuve ---");
  const dans = ms => Date.now() + ms;
  T("lancer une epreuve : reserve a l'enseignant", (await Gr("POST", "epreuve-creer", { g: classe, exos: EXOS, fin: dans(3 * JOUR) }, kTigre)).s === 404 && (await Gr("POST", "epreuve-creer", { g: classe, exos: EXOS, fin: dans(3 * JOUR) }, kAutreProf)).s === 404);
  for (const [nom, corps] of [["exercices mal formes", { g: classe, exos: "bonjour les enfants !", fin: dans(JOUR) }], ["fin dans une minute", { g: classe, exos: EXOS, fin: dans(MIN) }], ["fin dans un mois", { g: classe, exos: EXOS, fin: dans(30 * JOUR) }], ["fin absente", { g: classe, exos: EXOS }]])
    T(nom + " : 400", (await Gr("POST", "epreuve-creer", corps, kProf)).s === 400);
  r = await Gr("POST", "epreuve-creer", { g: classe, exos: EXOS, fin: dans(3 * JOUR), titre: "Bravo les CM2" }, kProf);
  T("epreuve lancee : 201", r.s === 201 && Number.isInteger(r.j.id), r.texte);
  const ep = r.j.id;
  T("colonnes d'une epreuve : aucun texte libre", Object.keys(un("SELECT * FROM epreuves")).sort().join() === "cree,exos,fin,groupe_id,id" && !JSON.stringify(lignes("SELECT * FROM epreuves")).includes("Bravo"));
  await Gr("POST", "epreuve-creer", { g: classe, exos: EXOS2, fin: dans(JOUR) }, kProf);
  r = await Gr("POST", "epreuve-creer", { g: classe, exos: EXOS2, fin: dans(JOUR) }, kProf);
  const ep3 = r.j.id;
  r = await Gr("POST", "epreuve-creer", { g: classe, exos: EXOS2, fin: dans(JOUR) }, kProf);
  T("trois epreuves en cours au plus : la quatrieme 409 « max »", r.s === 409 && r.j.erreur === "max" && un("SELECT COUNT(*) AS n FROM epreuves WHERE groupe_id = ?", classe).n === 3);
  T("supprimer une epreuve : reserve a l'enseignant", (await Gr("POST", "epreuve-supprimer", { id: ep3 }, kTigre)).s === 404 && (await Gr("POST", "epreuve-supprimer", { id: ep3 }, kAutreProf)).s === 404);
  T("l'enseignant en supprime une, puis peut en relancer", (await Gr("POST", "epreuve-supprimer", { id: ep3 }, kProf)).s === 200 && un("SELECT COUNT(*) AS n FROM epreuves WHERE groupe_id = ?", classe).n === 2);

  r = await Gr("GET", "epreuve?id=" + ep, undefined, kTigre);
  T("un eleve avant de jouer : les 5 exercices, pas de classement", r.s === 200 && r.j.role === "membre" && r.j.exos === EXOS && r.j.moi === null && r.j.classement === null && r.j.finie === 0 && r.j.faits === 0 && r.j.n === 5, r.texte);
  T("une inconnue, un autre enseignant, l'eleve d'une autre classe : 404", (await Gr("GET", "epreuve?id=" + ep, undefined, kZoe)).s === 404 && (await Gr("GET", "epreuve?id=" + ep, undefined, kAutreProf)).s === 404 && (await Gr("GET", "epreuve?id=" + ep, undefined, kNina)).s === 404);
  T("repondre de l'exterieur : 404, rien n'est ecrit", (await Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 10 }, kZoe)).s === 404 && (await Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 10 }, kNina)).s === 404 && lignes("SELECT * FROM epreuves_resultats").length === 0);
  T("l'enseignant ne joue pas sa propre epreuve : 404", (await Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 10 }, kProf)).s === 404 && lignes("SELECT * FROM epreuves_resultats").length === 0);
  for (const [nom, corps] of [["resultat mal forme", { id: ep, r: "33333", t: 10 }], ["resultat trop long", { id: ep, r: "222222", t: 10 }], ["temps negatif", { id: ep, r: "22222", t: -1 }], ["temps en texte", { id: ep, r: "22222", t: "vite" }]])
    T(nom + " : 400", (await Gr("POST", "epreuve-repondre", corps, kTigre)).s === 400);
  r = await Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 100, mot: "coucou" }, kTigre);
  T("Tigre repond : 201, il voit son resultat et le classement", r.s === 201 && r.j.moi.r === "22222" && r.j.moi.t === 100 && r.j.classement.length === 1 && r.j.classement[0].moi === 1 && r.j.classement[0].rang === 1, r.texte);
  r = await Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 5 }, kTigre);
  T("une seule reponse : la seconde 409 « deja », la premiere reste", r.s === 409 && r.j.erreur === "deja" && un("SELECT t FROM epreuves_resultats WHERE compte_id = ?", idDe("Tigre_vert")).t === 100);
  const doubles = await Promise.all([Gr("POST", "epreuve-repondre", { id: ep, r: "22221", t: 50 }, kLune), Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 1 }, kLune)]);
  T("deux reponses en meme temps : une seule est gardee", doubles.map(x => x.s).sort().join() === "201,409" && un("SELECT COUNT(*) AS n FROM epreuves_resultats WHERE compte_id = ?", idDe("Lune88")).n === 1);
  env.DB.brut.prepare("UPDATE epreuves_resultats SET r = '22221', t = 50 WHERE compte_id = ?").run(idDe("Lune88"));
  r = await Gr("GET", "epreuve?id=" + ep, undefined, kFou);
  T("Fou n'a pas joue : toujours pas de classement, mais le nombre de joueurs", r.j.classement === null && r.j.faits === 2 && !/Tigre|Lune/.test(r.texte));
  await Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 90 }, kFou);
  await Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 90 }, kPing);
  r = await Gr("GET", "epreuve?id=" + ep, undefined, kProf);
  T("l'enseignant voit le classement, dans l'ordre des duels (premiers coups, trouves, temps)", r.s === 200 && r.j.role === "prof" && r.j.moi === null && r.j.classement.map(x => x.p).join() === "FouRapide,Pingouin_7,Tigre_vert,Lune88" && r.j.classement.map(x => x.rang).join() === "1,1,3,4", JSON.stringify(r.j.classement));
  T("cles d'une ligne du classement : rang, pseudo, resultat, temps", r.j.classement.every(x => Object.keys(x).sort().join() === "p,r,rang,t"));
  T("meme regle que duelComparer du serveur du compte", compte._commun.duelComparer({ r: "22222", t: 90 }, { r: "22222", t: 100 }) > 0 && compte._commun.duelComparer({ r: "22221", t: 5 }, { r: "22222", t: 900 }) < 0 && compte._commun.duelComparer({ r: "21110", t: 5 }, { r: "21100", t: 1 }) > 0);
  r = await Gr("GET", "liste", undefined, kProf);
  T("liste de l'enseignant : ses groupes, leur code, les epreuves en cours et combien ont joue", r.s === 200 && r.j.crees.length === 3 && r.j.rejoints.length === 0 && r.j.crees.find(x => x.id === classe).code === codeClasse && r.j.crees.find(x => x.id === classe).n === 5 && r.j.crees.find(x => x.id === classe).epreuves.find(x => x.id === ep).faits === 4, r.texte);
  r = await Gr("GET", "liste", undefined, kTigre);
  T("liste d'un eleve : sa classe, le pseudo de l'enseignant, ses epreuves ; jamais le code", r.s === 200 && r.j.crees.length === 0 && r.j.rejoints.length === 1 && r.j.rejoints[0].prof === "M_Lefort" && r.j.rejoints[0].sorte === 1 && r.j.rejoints[0].epreuves.find(x => x.id === ep).fait === 1 && r.j.rejoints[0].epreuves.some(x => x.fait === 0) && !r.texte.includes(codeClasse), r.texte);
  T("liste de quelqu'un sans classe : vide", (await Gr("GET", "liste", undefined, kZoe)).j.crees.length === 0 && (await Gr("GET", "liste", undefined, kZoe)).j.rejoints.length === 0);
  /* Apres la fin. */
  avancer(3 * JOUR + MIN);
  r = await Gr("POST", "epreuve-repondre", { id: ep, r: "22222", t: 1 }, (un("SELECT prive FROM comptes WHERE pseudo = 'Dernier_1'").prive === 1 ? kDer1 : kDer2));
  T("apres la fin : 410 « fini »", r.s === 410 && r.j.erreur === "fini", r.texte);
  r = await Gr("GET", "epreuve?id=" + ep, undefined, un("SELECT prive FROM comptes WHERE pseudo = 'Dernier_1'").prive === 1 ? kDer1 : kDer2);
  T("...et celui qui n'a pas joue voit alors le classement", r.j.finie === 1 && r.j.moi === null && r.j.classement.length === 4);
  r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
  T("le tableau liste les epreuves, finies ou non", r.j.epreuves.length === 2 && r.j.epreuves.find(x => x.id === ep).finie === 1 && r.j.epreuves.find(x => x.id === ep).faits === 4);
  avancer(7 * JOUR);
  r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
  T("la semaine suivante, sans nouvelle synchronisation : exercices et parties de la semaine a zero", ligne("Tigre_vert").s === 0 && JSON.stringify(ligne("Tigre_vert").pa) === "[0,0,0,0]" && ligne("Tigre_vert").n === 910);
  viderCompteurs();

  /* ------------------------------------------------------------------ */
  console.log("\n--- Export : tout ce que les classes gardent sur un compte ---");
  r = await C("GET", "exporter", undefined, kTigre);
  let ex = r.j && r.j.classes_et_clubs;
  T("export d'un eleve : sa classe, son enseignant, le releve que celui-ci voit, son resultat", !!ex && ex.crees.length === 0 && ex.rejoints.length === 1 && ex.rejoints[0].enseignant === "M_Lefort" && ex.rejoints[0].sorte === "classe" && ex.rejoints[0].releve_vu_par_l_enseignant.p[0] === 4 && ex.resultats_d_epreuves.length === 1 && ex.resultats_d_epreuves[0].resultat === "22222" && ex.resultats_d_epreuves[0].secondes === 100, JSON.stringify(ex));
  T("...sans le code de la classe ni rien des camarades", !r.texte.includes(codeClasse) && !/Lune88|FouRapide/.test(JSON.stringify(ex)));
  r = await C("GET", "exporter", undefined, kProf);
  ex = r.j.classes_et_clubs;
  T("export d'un enseignant : ses groupes, leur code, leurs epreuves ; pas les pseudos des eleves", ex.crees.length === 3 && ex.crees.some(x => x.code === codeClasse && x.sorte === "classe" && x.membres === 5 && x.epreuves_lancees.length === 2) && ex.rejoints.length === 0 && !/Tigre_vert|Lune88/.test(JSON.stringify(ex)), JSON.stringify(ex));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Retirer un eleve, quitter la classe ---");
  T("retirer : reserve a l'enseignant de CETTE classe", (await Gr("POST", "retirer", { g: classe, pseudo: "Lune88" }, kTigre)).s === 404 && (await Gr("POST", "retirer", { g: classe, pseudo: "Lune88" }, kAutreProf)).s === 404 && !!un("SELECT 1 AS x FROM groupes_membres WHERE compte_id = ?", idDe("Lune88")));
  r = await Gr("POST", "retirer", { g: classe, pseudo: "Lune88" }, kProf);
  T("l'enseignant retire Lune : son appartenance et son resultat d'epreuve partent", r.s === 200 && !un("SELECT 1 AS x FROM groupes_membres WHERE compte_id = ?", idDe("Lune88")) && !un("SELECT 1 AS x FROM epreuves_resultats WHERE compte_id = ?", idDe("Lune88")));
  T("le compte de Lune est intact (l'enseignant n'a aucun pouvoir dessus)", (await C("GET", "etat", undefined, kLune)).j.pseudo === "Lune88" && (await C("GET", "synchro", undefined, kLune)).j.donnees.progress.solved === 31);
  T("sa fiche reste privee, mais n'est plus verrouillee par la classe", (await C("GET", "etat", undefined, kLune)).j.prive === 1 && (await C("GET", "etat", undefined, kLune)).j.classe === undefined);
  T("l'enseignant ne voit plus sa fiche (403) ni ne peut l'inviter", (await C("GET", "profil?p=Lune88", undefined, kProf)).s === 403 && (await defi(kProf, "Lune88")).s === 404);
  T("ses anciens camarades non plus", (await C("GET", "profil?p=Lune88", undefined, kTigre)).s === 403 && (await defi(kTigre, "Lune88")).s === 404);
  r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
  T("elle n'est plus dans le tableau ni dans le classement de l'epreuve", !r.texte.includes("Lune88") && !(await Gr("GET", "epreuve?id=" + ep, undefined, kProf)).texte.includes("Lune88"));
  T("elle ne voit plus le tableau ni l'epreuve (404)", (await Gr("GET", "tableau?g=" + classe, undefined, kLune)).s === 404 && (await Gr("GET", "epreuve?id=" + ep, undefined, kLune)).s === 404);
  r = await Gr("POST", "rejoindre", { code: codeClasse }, kLune);
  T("elle peut revenir en retapant le code (choix d'Alexandre du 30/11)", r.s === 201 && !!un("SELECT 1 AS x FROM groupes_membres WHERE compte_id = ?", idDe("Lune88")));
  r = await Gr("POST", "quitter", { g: classe }, kTigre);
  T("Tigre quitte la classe en un geste", r.s === 200 && !un("SELECT 1 AS x FROM groupes_membres WHERE compte_id = ?", idDe("Tigre_vert")) && !un("SELECT 1 AS x FROM epreuves_resultats WHERE compte_id = ?", idDe("Tigre_vert")));
  T("l'enseignant ne voit plus rien de lui : ni tableau, ni fiche", !(await Gr("GET", "tableau?g=" + classe, undefined, kProf)).texte.includes("Tigre_vert") && (await C("GET", "profil?p=Tigre_vert", undefined, kProf)).s === 403);
  T("sa fiche reste privee tant qu'il ne l'eteint pas lui-meme", un("SELECT prive FROM comptes WHERE pseudo = 'Tigre_vert'").prive === 1);
  r = await C("POST", "prive", { prive: 0 }, kTigre);
  T("pour l'eteindre, il faut maintenant le code du compte (verrou ordinaire)", r.s === 400 && r.j.erreur === "code");
  r = await C("POST", "prive", { prive: 0, code: code(1) }, kTigre);
  T("...et avec le code, elle se rouvre", r.s === 200 && un("SELECT prive FROM comptes WHERE pseudo = 'Tigre_vert'").prive === 0);
  T("quitter le groupe d'un autre, ou un groupe inconnu : sans effet", (await Gr("POST", "quitter", { g: classe2 }, kFou)).s === 200 && (await Gr("POST", "quitter", { g: 999999 }, kFou)).s === 200 && !!un("SELECT 1 AS x FROM groupes_membres WHERE compte_id = ?", idDe("Nina_6e")) && !!un("SELECT 1 AS x FROM groupes_membres WHERE compte_id = ?", idDe("FouRapide")));
  /* Dans deux Classes : en quitter une ne deverrouille pas. */
  await Gr("POST", "rejoindre", { code: codeB }, kFou);
  await Gr("POST", "quitter", { g: classe }, kFou);
  T("eleve de deux Classes qui en quitte une : toujours protege", (await C("GET", "etat", undefined, kFou)).j.classe === 1 && (await C("POST", "prive", { prive: 0, code: code(1) }, kFou)).s === 409);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Supprimer un compte efface tout ---");
  await Gr("POST", "rejoindre", { code: codeClasse }, kTigre);
  r = await Gr("POST", "epreuve-creer", { g: classe, exos: EXOS, fin: dans(JOUR) }, kProf);
  const ep4 = r.j.id;
  await Gr("POST", "epreuve-repondre", { id: ep4, r: "21000", t: 300 }, kTigre);
  await Gr("POST", "epreuve-repondre", { id: ep4, r: "22000", t: 200 }, kLune);
  const idTigre = idDe("Tigre_vert");
  T("avant : Tigre a une appartenance et un resultat", un("SELECT COUNT(*) AS n FROM groupes_membres WHERE compte_id = ?", idTigre).n === 1 && un("SELECT COUNT(*) AS n FROM epreuves_resultats WHERE compte_id = ?", idTigre).n === 1);
  r = await C("POST", "supprimer", { code: code(1) }, kTigre);
  T("Tigre supprime son compte", r.s === 200 && !un("SELECT 1 AS x FROM comptes WHERE id = ?", idTigre));
  T("ses appartenances et ses resultats d'epreuves sont partis", un("SELECT COUNT(*) AS n FROM groupes_membres WHERE compte_id = ?", idTigre).n === 0 && un("SELECT COUNT(*) AS n FROM epreuves_resultats WHERE compte_id = ?", idTigre).n === 0);
  /* Aucune table de la base ne garde son numero. */
  const traces = id => {
    const out = [];
    for (const tb of lignes("SELECT name FROM sqlite_master WHERE type = 'table'").map(x => x.name)) {
      for (const col of lignes("SELECT name FROM pragma_table_info('" + tb + "')").map(x => x.name)) {
        if (!/^(compte_id|prof|de|a|ami_id|bloque_id|b|n|pour|trait)$/.test(col) || (tb === "comptes") || (tb === "essais") || (tb === "creations") || (tb === "signalements") || (tb === "balayages") || (tb === "ligues_semaines")) continue;
        if (un("SELECT COUNT(*) AS n FROM " + tb + " WHERE " + col + " = ?", id).n) out.push(tb + "." + col);
      }
    }
    return out;
  };
  T("aucune table ne garde son numero de compte", traces(idTigre).length === 0, traces(idTigre).join());
  T("la classe et les autres eleves ne sont pas touches", un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", classe).n >= 3 && un("SELECT COUNT(*) AS n FROM epreuves_resultats WHERE epreuve_id = ?", ep4).n === 1);
  r = await Gr("GET", "tableau?g=" + classe, undefined, kProf);
  T("le tableau de l'enseignant ne le montre plus", r.s === 200 && !r.texte.includes("Tigre_vert"));

  const idProf = idDe("M_Lefort"), idLune = idDe("Lune88");
  const groupesProf = lignes("SELECT id FROM groupes WHERE prof = ?", idProf).map(x => x.id);
  T("avant : l'enseignant a 3 groupes, des membres, des epreuves, des resultats", groupesProf.length === 3 && un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id IN (" + groupesProf.join() + ")").n >= 5 && un("SELECT COUNT(*) AS n FROM epreuves WHERE groupe_id IN (" + groupesProf.join() + ")").n >= 2 && un("SELECT COUNT(*) AS n FROM epreuves_resultats").n >= 1);
  r = await C("POST", "supprimer", { code: code(1) }, kProf);
  T("l'enseignant supprime son compte", r.s === 200 && !un("SELECT 1 AS x FROM comptes WHERE id = ?", idProf));
  T("ses groupes, leurs membres, leurs epreuves et tous leurs resultats sont partis", un("SELECT COUNT(*) AS n FROM groupes WHERE prof = ?", idProf).n === 0
    && un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id IN (" + groupesProf.join() + ")").n === 0
    && un("SELECT COUNT(*) AS n FROM epreuves WHERE groupe_id IN (" + groupesProf.join() + ")").n === 0
    && un("SELECT COUNT(*) AS n FROM epreuves_resultats").n === 0);
  T("aucune table ne garde son numero de compte", traces(idProf).length === 0, traces(idProf).join());
  T("les comptes des eleves restent a eux", (await C("GET", "etat", undefined, kLune)).j.pseudo === "Lune88" && (await C("GET", "synchro", undefined, kLune)).j.donnees.progress.solved === 31);
  T("leur fiche reste privee, mais plus rien ne la verrouille", (await C("GET", "etat", undefined, kLune)).j.prive === 1 && (await C("GET", "etat", undefined, kLune)).j.classe === undefined && (await C("POST", "prive", { prive: 0, code: code(1) }, kLune)).s === 200);
  T("les groupes des autres enseignants sont intacts", un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", classeB).n === 1 && !!un("SELECT 1 AS x FROM groupes_membres WHERE groupe_id = ? AND compte_id = ?", classeB, idDe("FouRapide")));
  T("la liste de Lune est vide, sans erreur", (await Gr("GET", "liste", undefined, kLune)).j.rejoints.length === 0 && idLune > 0);

  /* ------------------------------------------------------------------ */
  console.log("\n--- Supprimer une classe ; le menage ---");
  const kProf3 = await creer("Prof_trois"), kEl3 = await creer("Eleve_trois");
  r = await Gr("POST", "creer", { sorte: 1 }, kProf3);
  const g3 = r.j.id, code3 = r.j.code;
  await Gr("POST", "rejoindre", { code: code3 }, kEl3);
  r = await Gr("POST", "epreuve-creer", { g: g3, exos: EXOS, fin: dans(JOUR) }, kProf3);
  const ep5 = r.j.id;
  await Gr("POST", "epreuve-repondre", { id: ep5, r: "22222", t: 60 }, kEl3);
  T("supprimer la classe : reserve a son enseignant", (await Gr("POST", "supprimer", { g: g3 }, kEl3)).s === 404 && (await Gr("POST", "supprimer", { g: g3 }, kAutreProf)).s === 404 && un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", g3).n === 1);
  r = await Gr("POST", "supprimer", { g: g3 }, kProf3);
  T("l'enseignant supprime sa classe : membres, epreuves, resultats partent", r.s === 200 && un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", g3).n === 0 && un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", g3).n === 0 && un("SELECT COUNT(*) AS n FROM epreuves WHERE groupe_id = ?", g3).n === 0 && un("SELECT COUNT(*) AS n FROM epreuves_resultats WHERE epreuve_id = ?", ep5).n === 0);
  T("le code ne mene plus nulle part", (await Gr("POST", "apercu", { code: code3 }, kZoe)).s === 404);
  T("les autres groupes ne sont pas touches", un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", classeB).n === 1);
  viderCompteurs();
  /* Menage : epreuve finie depuis 60 jours, classe sans activite depuis un an, restes d'un compte disparu. */
  r = await Gr("POST", "creer", { sorte: 2 }, kProf3);
  const g4 = r.j.id, code4 = r.j.code;
  await Gr("POST", "rejoindre", { code: code4 }, kEl3);
  r = await Gr("POST", "epreuve-creer", { g: g4, exos: EXOS, fin: dans(JOUR) }, kProf3);
  const ep6 = r.j.id;
  await Gr("POST", "epreuve-repondre", { id: ep6, r: "22222", t: 60 }, kEl3);
  await regles.groupesNettoyer(env, Date.now() + 59 * JOUR);
  T("59 jours apres : l'epreuve et son resultat sont encore la", un("SELECT COUNT(*) AS n FROM epreuves WHERE id = ?", ep6).n === 1 && un("SELECT COUNT(*) AS n FROM epreuves_resultats WHERE epreuve_id = ?", ep6).n === 1);
  await regles.groupesNettoyer(env, Date.now() + 62 * JOUR);
  T("60 jours apres sa fin : l'epreuve et ses resultats sont effaces", un("SELECT COUNT(*) AS n FROM epreuves WHERE id = ?", ep6).n === 0 && un("SELECT COUNT(*) AS n FROM epreuves_resultats WHERE epreuve_id = ?", ep6).n === 0);
  T("...la classe et ses membres restent", un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", g4).n === 1 && un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", g4).n === 1);
  await regles.groupesNettoyer(env, Date.now() + 364 * JOUR);
  T("364 jours sans activite : la classe est encore la", un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", g4).n === 1);
  await regles.groupesNettoyer(env, Date.now() + 367 * JOUR);
  T("un an sans activite : la classe et ses membres sont effaces", un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", g4).n === 0 && un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", g4).n === 0);
  /* Le menage du compte (deux ans sans venir) emporte aussi les classes. */
  r = await Gr("POST", "creer", { sorte: 1 }, kProf3);
  const g5 = r.j.id;
  await Gr("POST", "rejoindre", { code: r.j.code }, kEl3);
  env.DB.brut.prepare("UPDATE comptes SET vu = ? WHERE pseudo = 'Prof_trois'").run(Date.now() - E.INACTIF - JOUR);
  await E.nettoyer(env, Date.now());
  T("compte d'enseignant efface apres deux ans : sa classe et ses membres partent avec", !un("SELECT 1 AS x FROM comptes WHERE pseudo = 'Prof_trois'") && un("SELECT COUNT(*) AS n FROM groupes WHERE id = ?", g5).n === 0 && un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", g5).n === 0);
  T("...le compte de l'eleve reste", !!un("SELECT 1 AS x FROM comptes WHERE pseudo = 'Eleve_trois'"));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Une base sans les tables des classes : le reste marche ---");
  env = { DB: fausseD1() };
  env.DB.brut.exec("DROP TABLE epreuves_resultats; DROP TABLE epreuves; DROP TABLE groupes_membres; DROP TABLE groupes;");
  const kA = await creer("Avant_classes", { progress: { solved: 5, rating: 800, days: 1 } }), kB = await creer("Avant_bis");
  T("etat du compte : rien de casse, pas de classe", (r = await C("GET", "etat", undefined, kA)).s === 200 && r.j.classe === undefined);
  T("synchronisation", (await C("PUT", "synchro", { version: 1, donnees: { progress: { solved: 9, rating: 820, days: 1 } } }, kA)).s === 200);
  T("fiche privee : allumer, puis eteindre avec le code", (await C("POST", "prive", { prive: 1 }, kA)).s === 200 && (await C("POST", "prive", { prive: 0, code: code(1) }, kA)).s === 200);
  await C("POST", "prive", { prive: 1 }, kA);
  T("fiche privee toujours fermee aux inconnus", (await C("GET", "profil?p=Avant_classes", undefined, kB)).s === 403 && (await C("POST", "defi-envoyer", { a: "Avant_classes", exos: EXOS, r: "22110", t: 95 }, kB)).s === 404);
  r = await C("GET", "exporter", undefined, kA);
  T("export : la rubrique des classes vaut « rien »", r.s === 200 && r.j.classes_et_clubs === null);
  for (const [m, route, corps] of [["GET", "liste"], ["POST", "creer", { sorte: 1 }], ["POST", "apercu", { code: "ABCDEF" }], ["GET", "tableau?g=1"], ["GET", "epreuve?id=1"]])
    T("classes, " + route + " : 503 « indisponible »", (r = await Gr(m, route, corps, kA)).s === 503 && r.j.erreur === "indisponible", r.texte);
  await E.nettoyer(env, Date.now());
  T("le menage passe sans erreur", true);
  T("suppression du compte", (await C("POST", "supprimer", { code: code(1) }, kA)).s === 200 && !un("SELECT 1 AS x FROM comptes WHERE pseudo = 'Avant_classes'"));

  /* ------------------------------------------------------------------ */
  console.log("\n--- Le code lui-meme ---");
  const srcRoutes = fs.readFileSync(path.join(dossier, "groupe", "[[route]].js"), "utf8"), srcRegles = fs.readFileSync(path.join(dossier, "groupe", "regles.js"), "utf8");
  const sql = s => (s.replace(/\/\*[\s\S]*?\*\//g, "").match(/\bUNION\b/g) || []).length;
  T("aucun UNION dans le serveur des classes (D1 en plafonne les termes)", sql(srcRoutes) === 0 && sql(srcRegles) === 0);
  T("regles.js ne sert aucune adresse et n'importe rien", !/export\s+(async\s+)?function\s+onRequest/.test(srcRegles) && !/^\s*import\s/m.test(srcRegles));
  T("routes inconnues : 404, sans session", (await Gr("GET", "regles")).s === 404 && (await Gr("POST", "nimporte", {})).s === 404 && (await Gr("GET", "apercu")).s === 404);
  T("plafonds du cahier des charges", regles.GROUPES_PAR_PROF === 10 && regles.MEMBRES_CLASSE === 40 && regles.MEMBRES_CLUB === 100 && regles.GROUPES_PAR_MEMBRE === 3 && regles.EPREUVES_EN_COURS === 3 && regles.EPREUVE_GARDE === 60 * JOUR && regles.GROUPE_INACTIF === 365 * JOUR);
  const srcCompte = fs.readFileSync(path.join(dossier, "compte", "[[route]].js"), "utf8");
  T("le serveur du compte passe par les regles des classes (fiche, duels, fiche privee, suppression, export, synchronisation, menage)", /procheDe\(env, cible, demandeur\)/.test(srcCompte) && /procheDe\(env, c\.id, moi\.id\)/.test(srcCompte) && /protege\(env, s\.id\)\) return erreur\("classe", 409\)/.test(srcCompte) && /horsDeSaClasse\(env, s\.id, c\.id\)\) return erreur\("classe", 403\)/.test(srcCompte) && /groupesEffacer\(env, id\)/.test(srcCompte) && /groupesExporter\(env, s\.id\)/.test(srcCompte) && /releveNoter\(env, s\.id, d\.donnees, now\)/.test(srcCompte) && /groupesNettoyer\(env, now\)/.test(srcCompte));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
