/* chang64 - les ecrans des classes et des clubs (phase 4, 2026-11-30)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Cahier des charges : design/phase4/cahier-des-charges.md (partie 1).
 * Maquette acceptee par Alexandre le 30/11 (design/phase4-ecrans/, QCM : A
 * partout). Serveur : functions/api/groupe/[[route]].js (routes /api/groupe/).
 *
 * Ce fichier voyage dans le lot « compte » (lots_build.js), apres
 * compte_ecrans.js : il vient avec lui, a l'ouverture du menu ou quatre
 * secondes apres le demarrage pour un membre connecte. Il ne remplace aucune
 * fonction ; il s'abonne a l'aiguillage :
 *   - menu:vue    « classes » : les vues « Mes classes » (enseignant) et
 *                 « Ma classe » (eleve), dans #menuClassesVue ;
 *   - menu:ouvrir « classes » : relit la liste des classes (une minute de cache) ;
 *   - menu:point  « classes » : le point du menu pour une epreuve a jouer ;
 *   - compte:vue  « classes » : dans Mon compte, la rubrique « Classes et
 *                 clubs » et le verrou de la fiche privee d'un eleve de Classe ;
 *   - duel:reponse « classes » : la fin d'une epreuve (jouee comme un duel
 *                 d'exercices) part au serveur et ouvre son classement.
 *
 * Regles (decisions d'Alexandre) : aucun texte libre ne circule entre membres
 * (le nom d'une classe ne vit que dans la progression de l'enseignant,
 * prog.classesNoms, par numero) ; l'enseignant ne voit que des chiffres ; le
 * classement d'une epreuve ne se montre a l'eleve qu'apres l'avoir jouee ;
 * l'enseignant ne joue pas l'epreuve.
 *
 * Tournoi de classe (2026-12, QCM d'Alexandre du 01/12) : la rubrique
 * « Tournoi » du tableau de la classe (lancer, suivre, annuler ou terminer)
 * et de « Ma classe » (entrer), et le classement d'un tournoi passe. Le
 * tournoi lui-meme se joue dans l'arene (tournoi_ecrans.js, lot « tournoi »),
 * ouverte par tnClasseOuvrir ; il se lance aupres du serveur des parties
 * (/api/partie/tournoi-classe). Cherchez « clTn ».
 *
 * Ce que le reste du site lit de ce fichier : cp.classe (1 = eleve d'une
 * Classe, fiche privee verrouillee), cp.groupes (classes rejointes), cp.crees
 * (classes creees), cp.aJouer (epreuves a jouer), cp.tnClasse (un tournoi de
 * classe est annonce ou en cours), gardes avec le compte ; clTournois() et
 * clEcart() pour la carte du tournoi dans Jouer. */
const CL_SVG = {
  /* Phosphor (licence MIT), graisse normale, pour les lignes du menu. */
  classe: "M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H53.39a8,8,0,0,0,7.23-4.57,48,48,0,0,1,86.76,0,8,8,0,0,0,7.23,4.57H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM80,144a24,24,0,1,1,24,24A24,24,0,0,1,80,144Zm136,56H159.43a64.39,64.39,0,0,0-28.83-26.16,40,40,0,1,0-53.2,0A64.39,64.39,0,0,0,48.57,200H40V56H216ZM56,96V80a8,8,0,0,1,8-8H192a8,8,0,0,1,8,8v96a8,8,0,0,1-8,8H176a8,8,0,0,1,0-16h8V88H72v8a8,8,0,0,1-16,0Z",
  entrer: "M141.66,133.66l-40,40a8,8,0,0,1-11.32-11.32L116.69,136H24a8,8,0,0,1,0-16h92.69L90.34,93.66a8,8,0,0,1,11.32-11.32l40,40A8,8,0,0,1,141.66,133.66ZM200,32H136a8,8,0,0,0,0,16h56V208H136a8,8,0,0,0,0,16h64a8,8,0,0,0,8-8V40A8,8,0,0,0,200,32Z",
  sortir: "M120,216a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V40a8,8,0,0,1,8-8h64a8,8,0,0,1,0,16H56V208h56A8,8,0,0,1,120,216Zm109.66-93.66-40-40a8,8,0,0,0-11.32,11.32L204.69,120H112a8,8,0,0,0,0,16h92.69l-26.35,26.34a8,8,0,0,0,11.32,11.32l40-40A8,8,0,0,0,229.66,122.34Z",
  nom: "M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z",
  supprimer: "M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z",
  fiche: "M200,112a8,8,0,0,1-8,8H152a8,8,0,0,1,0-16h40A8,8,0,0,1,200,112Zm-8,24H152a8,8,0,0,0,0,16h40a8,8,0,0,0,0-16Zm40-80V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56ZM216,200V56H40V200H216Zm-80.26-34a8,8,0,1,1-15.5,4c-2.63-10.26-13.06-18-24.25-18s-21.61,7.74-24.25,18a8,8,0,1,1-15.5-4,39.84,39.84,0,0,1,17.19-23.34,32,32,0,1,1,45.12,0A39.76,39.76,0,0,1,135.75,166ZM96,136a16,16,0,1,0-16-16A16,16,0,0,0,96,136Z",
  retirer: "M256,136a8,8,0,0,1-8,8H200a8,8,0,0,1,0-16h48A8,8,0,0,1,256,136Zm-57.87,58.85a8,8,0,0,1-12.26,10.3C165.75,181.19,138.09,168,108,168s-57.75,13.19-77.87,37.15a8,8,0,0,1-12.25-10.3c14.94-17.78,33.52-30.41,54.17-37.17a68,68,0,1,1,71.9,0C164.6,164.44,183.18,177.07,198.13,194.85ZM108,152a52,52,0,1,0-52-52A52.06,52.06,0,0,0,108,152Z"
};
/* Les pictos des cartes, en aplat (Phosphor, graisse pleine), dans le carre
   arrondi des cartes de Jouer : meme boite que pictos_build.js. */
const CL_PICTO = {
  classe: "M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H53.39a8,8,0,0,0,7.23-4.57,48,48,0,0,1,86.76,0,8,8,0,0,0,7.23,4.57H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM104,168a32,32,0,1,1,32-32A32,32,0,0,1,104,168Zm112,32H159.43a63.93,63.93,0,0,0-13.12-16H192a8,8,0,0,0,8-8V80a8,8,0,0,0-8-8H64a8,8,0,0,0-8,8v96a8,8,0,0,0,6,7.73A64.14,64.14,0,0,0,48.57,200H40V56H216Z",
  club: "M64.12,147.8a4,4,0,0,1-4,4.2H16a8,8,0,0,1-7.8-6.17,8.35,8.35,0,0,1,1.62-6.93A67.79,67.79,0,0,1,37,117.51a40,40,0,1,1,66.46-35.8,3.94,3.94,0,0,1-2.27,4.18A64.08,64.08,0,0,0,64,144C64,145.28,64,146.54,64.12,147.8Zm182-8.91A67.76,67.76,0,0,0,219,117.51a40,40,0,1,0-66.46-35.8,3.94,3.94,0,0,0,2.27,4.18A64.08,64.08,0,0,1,192,144c0,1.28,0,2.54-.12,3.8a4,4,0,0,0,4,4.2H240a8,8,0,0,0,7.8-6.17A8.33,8.33,0,0,0,246.17,138.89Zm-89,43.18a48,48,0,1,0-58.37,0A72.13,72.13,0,0,0,65.07,212,8,8,0,0,0,72,224H184a8,8,0,0,0,6.93-12A72.15,72.15,0,0,0,157.19,182.07Z"
};
function clIco(k) { return '<svg class="tiroir-ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + CL_SVG[k] + '"/></svg>'; }
function clPicto(sorte) {
  return '<span class="picto" aria-hidden="true"><svg viewBox="-24 -24 48 48" focusable="false"><g transform="scale(.1875) translate(-128 -128)"><path fill="currentColor" d="' +
    CL_PICTO[sorte === 2 ? "club" : "classe"] + '"/></g></svg></span>';
}
const clE = s => echapper(t(s));
const clT = (s, v) => echapper(t(s, v));
/* Un texte au singulier et au pluriel : l'anglais n'a pas de formes plurielles
   dans le dictionnaire (la cle est la phrase), d'ou deux cles. */
const clN = (un, plusieurs, n, v) => clT(n === 1 ? un : plusieurs, Object.assign({ n: n }, v || {}));
const CL_JOUR = 86400000;
/* Un nombre lu du serveur ou d un attribut data- (texte) ; 0 sinon. */
function clNum(x) { const n = typeof x === "string" && x.trim() !== "" ? Number(x) : x; return typeof n === "number" && isFinite(n) ? n : 0; }

/* ---------- Le serveur ---------- */
async function clApi(methode, route, corps) {
  try {
    const o = { method: methode, credentials: "same-origin", cache: "no-store", headers: {} };
    if (corps !== undefined) { o.headers["Content-Type"] = "application/json"; o.body = JSON.stringify(corps); }
    const r = await fetch("/api/groupe/" + route, o);
    let j = null; try { j = await r.json(); } catch (e) {}
    return { s: r.status, j: j || {} };
  } catch (e) { return { s: 0, j: {} }; }
}
const CL_ERREURS = {
  code: "No class has this code. Check it with your teacher.",
  soi: "This is your own class.",
  ferme: "This class is not taking new members.",
  plein: "This class is full.",
  trop_groupes: "You are already in 3 classes or clubs. Leave one first.",
  trop: "Too many changes today. Try again tomorrow.",
  groupe: "This class no longer exists.",
  epreuve: "This challenge no longer exists.",
  deja: "You have already played this challenge.",
  fini: "This challenge is over.",
  indisponible: "Classes are not available right now. Try again later."
};
function clErreur(r, max) {
  if (r.s === 429 && r.j.erreur === "bloque") return typeof cpErreur === "function" ? cpErreur(r) : t("Something went wrong. Try again later.");
  if (r.s === 409 && r.j.erreur === "max") return t(max || "Something went wrong. Try again later.");
  if (CL_ERREURS[r.j.erreur]) return t(CL_ERREURS[r.j.erreur]);
  return typeof cpErreur === "function" ? cpErreur(r) : t("Something went wrong. Try again later.");
}

/* ---------- La liste (menu, Mon compte, Jouer) ---------- */
let clListe = null, clListeT = 0, clListeEnRoute = null;
/* Heure du serveur moins heure de l'appareil, a la derniere reponse : les
   comptes a rebours des tournois se calculent contre l'heure du serveur. */
let clH = 0;
function clEcart() { return clH; }
function clMaintenant() { return Date.now() + clH; }
function clHeureServeur(j) { if (j && typeof j.h === "number") clH = j.h - Date.now(); }
/* Les tournois de classe annonces ou en cours, d'apres la liste : ceux des
   classes rejointes (role « membre ») et ceux des classes creees (« prof »).
   nom : le nom que l'enseignant a donne a sa classe (lui seul le connait) ;
   chez : « la classe de M_Lefort ». */
function clTournois() {
  const out = [], l = clListe || {};
  if (!cp) return out;
  clPresent(l.rejoints).forEach(g => { const x = g && g.tournoi; if (x && x.id) out.push(Object.assign({}, x, { g: g.id, sorte: g.sorte, role: "membre", nom: "", chez: clChez(g) })); });
  clPresent(l.crees).forEach((g, i) => { const x = g && g.tournoi; if (x && x.id) out.push(Object.assign({}, x, { g: g.id, sorte: g.sorte, role: "prof", nom: clNom(g, i), chez: clNom(g, i) })); });
  return out;
}
function clPresent(l) { return cpListe(l); }
function clMaj() {
  if (!cp) return;
  const l = clListe || {}, rej = clPresent(l.rejoints), cre = clPresent(l.crees);
  const classe = rej.some(x => x && x.sorte === 1) ? 1 : 0;
  const aJouer = rej.reduce((s, x) => s + clPresent(x && x.epreuves).filter(e => e && !e.fait && clNum(e.fin) > Date.now()).length, 0);
  /* Tournoi de classe : annonce ou en cours (la carte de Jouer) ; le point du
     menu pour le tournoi d'une classe rejointe. */
  const tn = clTournois().filter(x => clMaintenant() < clNum(x.fin));
  const avant = [cp.classe, cp.groupes, cp.crees, cp.aJouer, cp.tnClasse, cp.tnPoint].join();
  cp.classe = classe; cp.groupes = rej.length; cp.crees = cre.length; cp.aJouer = aJouer;
  cp.tnClasse = tn.length ? 1 : 0; cp.tnPoint = tn.some(x => x.role === "membre") ? 1 : 0;
  if (avant !== [cp.classe, cp.groupes, cp.crees, cp.aJouer, cp.tnClasse, cp.tnPoint].join()) {
    cpSauver();
    if (typeof jouerRendre === "function" && typeof mode !== "undefined" && mode === "jouer") jouerRendre();
  }
  clLignes();
}
/* Les deux lignes du menu (template.html) : « Ma classe » pour un eleve,
   « Mes classes » pour tout membre, sauf un eleve de Classe qui n'en a cree
   aucune (il ne voit que la sienne). */
function clLignes() {
  const a = $("menuMaClasseLigne"), b = $("menuClassesLigne"), p = $("menuMaClassePoint"), d = $("menuClassesDetail");
  const c = cp || {};
  if (a) a.hidden = !(cp && clNum(c.groupes) > 0);
  if (b) b.hidden = !(cp && !(c.classe === 1 && !clNum(c.crees)));
  if (p) p.hidden = !(cp && (clNum(c.aJouer) > 0 || clNum(c.tnPoint) > 0));
  if (d) d.textContent = cp && clNum(c.crees) ? String(clNum(c.crees)) : "";
}
async function clListeCharger(force) {
  if (!cp) return null;
  if (!force && clListe && Date.now() - clListeT < 60000) return clListe;
  if (clListeEnRoute) return clListeEnRoute;
  clListeEnRoute = (async () => {
    const r = await clApi("GET", "liste");
    clListeEnRoute = null;
    if (r.s !== 200) return null;
    clListe = r.j; clListeT = Date.now();
    clHeureServeur(r.j);
    clMaj();
    return clListe;
  })();
  return clListeEnRoute;
}
function clOublier() { clListe = null; clListeT = 0; }

/* ---------- Petits outils d'affichage ---------- */
function clCode(c) { c = String(c || ""); return c.length === 6 ? c.slice(0, 3) + "-" + c.slice(3) : c; }
function clNoms() { return (typeof prog !== "undefined" && prog && prog.classesNoms && typeof prog.classesNoms === "object") ? prog.classesNoms : {}; }
function clNom(g, i) {
  const n = clNoms()[g.id];
  if (typeof n === "string" && n.trim()) return n.trim();
  return t(g.sorte === 2 ? "Club {n}" : "Class {n}", { n: (i || 0) + 1 });
}
function clNomPoser(id, nom) {
  if (typeof prog === "undefined" || !prog) return;
  if (!prog.classesNoms || typeof prog.classesNoms !== "object") prog.classesNoms = {};
  nom = String(nom || "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 30);
  if (nom) prog.classesNoms[id] = nom; else delete prog.classesNoms[id];
  if (typeof saveProg === "function") saveProg();
}
function clChez(g) { return t(g.sorte === 2 ? "{name}'s club" : "{name}'s class", { name: g.prof }); }
function clReste(fin) {
  const ms = clNum(fin) - Date.now();
  if (ms <= 0) return t("Finished");
  /* Arrondi : une epreuve lancee pour 3 jours affiche « encore 3 jours ». */
  const j = Math.round(ms / CL_JOUR), h = Math.round(ms / 3600000), m = Math.max(1, Math.round(ms / 60000));
  if (j >= 1) return t(j === 1 ? "1 day left" : "{n} days left", { n: j });
  if (h >= 1) return t(h === 1 ? "1 hour left" : "{n} hours left", { n: h });
  return t(m === 1 ? "1 minute left" : "{n} minutes left", { n: m });
}
function clMinuscule(s) { s = String(s); return s.charAt(0).toLocaleLowerCase(typeof LANG_INTL === "string" ? LANG_INTL : "en") + s.slice(1); }
function clDate(ms) {
  try { return new Intl.DateTimeFormat(typeof LANG_INTL === "string" ? LANG_INTL : "en", { day: "numeric", month: "long" }).format(new Date(clNum(ms))); } catch (e) { return ""; }
}
function clJoue(a, n) { if (!a) return t("Nobody has played yet."); return t(a === 1 ? "{a} of {n} has played" : "{a} of {n} have played", { a: a, n: n }); }
/* Un theme garde par le serveur, relu en nom du site : le serveur ne garde
   que des lettres minuscules, des chiffres et des tirets ; on compare sur la
   meme forme. Un theme inconnu n'est pas affiche. */
const clForme = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function clTheme(id) {
  const connus = typeof THEME_HINTS === "object" && THEME_HINTS ? Object.keys(THEME_HINTS).concat(["Deflection", "Quiet move"]) : [];
  const f = clForme(id), g = f.replace(/-/g, "");
  return connus.find(x => clForme(x) === f || clForme(x).replace(/-/g, "") === g) || null;
}
/* Ou en est l'eleve dans Apprendre : « ch. 7/21 », le chapitre le plus loin
   commence ou ouvert d'office, sur le plan du chemin (CHEMIN_PLAN,
   apprendre.js). Un identifiant inconnu du plan est ignore. */
function clChapitre(a, o) {
  if (typeof CHEMIN_PLAN === "undefined" || !Array.isArray(CHEMIN_PLAN) || !CHEMIN_PLAN.length) return "";
  let loin = -1;
  for (const x of clPresent(a)) { const i = Array.isArray(x) ? CHEMIN_PLAN.findIndex(c => c.id === x[0]) : -1; if (i > loin) loin = i; }
  for (const id of clPresent(o)) { const i = CHEMIN_PLAN.findIndex(c => c.id === id); if (i > loin) loin = i; }
  if (loin < 0) return "—";
  return t("ch. {n}/{m}", { n: loin + 1, m: CHEMIN_PLAN.length });
}
function clParties(pa, max) {
  if (!Array.isArray(pa)) return "—";
  const n = clNum(pa[0]);
  if (!n) return "0";
  return (n >= clNum(max || 30) ? t("{n}+", { n: clNum(max || 30) }) : String(n)) + " (" + clNum(pa[1]) + "-" + clNum(pa[2]) + "-" + clNum(pa[3]) + ")";
}
/* ---------- Tournoi de classe : outils et morceaux d'ecran ---------- */
const CL_TN_CADENCES = [9, 1, 10], CL_TN_DUREES = [20, 30, 45, 60];
/* Ce que l'enseignant a choisi dans « Nouveau tournoi » : debut « now » ou
   « plus » (jour : dans combien de jours ; heure : en quarts d'heure depuis
   minuit, a l'heure de l'appareil), cadence, duree. */
const clTn = { debut: "now", jour: 0, heure: -1, cad: 1, duree: 30 };
const CL_TN_ERREURS = {
  deja: "A tournament is already announced for this class.",
  trop: "Three tournaments in one day for this class. Try again tomorrow.",
  plein: "Too many class tournaments on the site today. Try again tomorrow.",
  requete: "Choose a time in the future.",
  ferme: "Tournaments are not available right now. Try again later.",
  indisponible: "Tournaments are not available right now. Try again later.",
  tournoi: "This tournament no longer exists."
};
function clTnErreur(rep) { const e = rep && rep.erreur; return t(CL_TN_ERREURS[e] || CL_ERREURS[e] || "Something went wrong. Try again later."); }
function clIntl(o, ms) { try { return new Intl.DateTimeFormat(typeof LANG_INTL === "string" ? LANG_INTL : "en", o).format(new Date(clNum(ms))); } catch (e) { return ""; } }
function clMajuscule(x) { x = String(x); return x.charAt(0).toLocaleUpperCase(typeof LANG_INTL === "string" ? LANG_INTL : "en") + x.slice(1); }
/* « Mercredi 2 décembre à 14:00 », dans la langue du site, a l'heure de l'appareil. */
function clQuand(ms) { return clMajuscule(clIntl({ weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }, ms)); }
function clHeure(ms) { return clIntl({ hour: "2-digit", minute: "2-digit" }, ms); }
function clDuree(ms) {
  const x = Math.max(0, Math.ceil(ms / 1000));
  if (x >= 3600) return t("{h} h {m} min", { h: Math.floor(x / 3600), m: Math.floor((x % 3600) / 60) });
  return Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0");
}
function clCadence(cad) { return cad === 9 ? "Blitz 3+2" : cad === 10 ? t("Rapid") + " 10+5" : "Blitz 5+3"; }
function clTnMeta(x) { const n = Math.round((clNum(x.fin) - clNum(x.debut)) / 60000); return (n > 0 ? t("{n} min", { n: n }) + " | " : "") + clCadence(x.cad); }
function clTnEtat(x) {
  const now = clMaintenant();
  if (now < clNum(x.debut)) return t("Starts in {time}", { time: clDuree(x.debut - now) });
  if (now < clNum(x.fin)) return t("In progress") + ", " + t("{time} left", { time: clDuree(x.fin - now) });
  return t("Last games in progress");
}
/* Le serveur des parties dit si les tournois sont ouverts (son interrupteur) :
   tant qu'il est eteint, l'enseignant ne voit pas « Nouveau tournoi ». */
let clTnOuvert = null, clTnOuvertT = 0;
async function clTnActif() {
  if (clTnOuvert !== null && Date.now() - clTnOuvertT < 300000) return clTnOuvert;
  if (typeof directAdresse !== "function") return false;
  try {
    const q = await fetch(directAdresse("tournoi-classe"), { credentials: "same-origin", headers: (typeof directEntetes !== "undefined" && directEntetes) || {} });
    const d = await q.json().catch(() => null);
    if (!q.ok || !d) return false;
    clTnOuvert = !!d.actif; clTnOuvertT = Date.now();
    return clTnOuvert;
  } catch (e) { return false; }
}
/* La carte du tournoi annonce ou en cours. L'enseignant : suivre, annuler
   (avant le debut) ou terminer ; un membre : entrer, des que l'entree ouvre. */
function clTnCarte(x, prof) {
  const now = clMaintenant(), fini = now >= clNum(x.fin), avant = now < clNum(x.debut), ouvert = now >= clNum(x.inscription);
  let b = "";
  if (prof) b = '<button type="button" class="btn primary" data-cl-tn-voir="' + echapper(String(x.id)) + '">' + clE("Follow") + "</button>" +
    (fini ? "" : '<button type="button" class="btn" data-cl-tn-fin="' + echapper(String(x.id)) + '" data-avant="' + (avant ? 1 : 0) + '">' + clE(avant ? "Cancel" : "End now") + "</button>");
  else if (ouvert) b = '<button type="button" class="btn primary" data-cl-tn-entrer="' + echapper(String(x.id)) + '">' + clE(fini ? "See the ranking" : "Join the tournament") + "</button>";
  return '<div class="cpd-carte mt-prochain"><p class="cpd-titre">' + echapper(clQuand(x.debut)) + '</p><p class="mt-meta">' + echapper(clTnMeta(x)) + "</p>" +
    clNote(echapper(clTnEtat(x))) + (!prof && !ouvert ? clNote(clT("Entry opens at {time}.", { time: clHeure(x.inscription) })) : "") +
    (b ? '<div class="cpd-boutons">' + b + "</div>" : "") + "</div>";
}
/* Les derniers tournois finis : une ligne chacun, vers son classement. */
function clTnPasses(l, g, prof) {
  return clPresent(l).map(x => '<button type="button" class="tiroir-lien" data-cl="tnClassement" data-cl-d="' + echapper(JSON.stringify({ id: x.id, g: g, prof: prof ? 1 : 0 })) + '"><span>' +
    clT("Tournament of {date}", { date: clDate(x.debut) }) + " | " + (clNum(x.rang) ? clT("Rank {n} of {m}", { n: clNum(x.rang), m: clNum(x.joueurs) }) : clN("{n} player", "{n} players", clNum(x.joueurs))) + "</span></button>").join("");
}
/* La rubrique « Tournoi » du tableau de l'enseignant. */
function clTnProf(j, g, actif, n) {
  const x = j.tournoi, finis = clPresent(j.tournois);
  if (!x && !finis.length && !(actif && n)) return "";
  let h = clSect("Tournament");
  if (x) h += clTnCarte(x, true);
  else if (actif && n) h += clNote(clE("An arena for the class: everyone plays game after game against classmates, and the ranking builds up live.")) +
    '<button type="button" class="btn primary cp-large" data-cl="tnNouveau" data-cl-d="' + g + '">' + clE("New tournament") + "</button>";
  return h + clTnPasses(finis, g, true);
}
/* Entrer dans l'arene (ou la suivre) : le lot des tournois vient, puis l'arene s'ouvre. */
async function clTnOuvrir(id, voir) {
  let x = clTournois().find(y => y.id === id);
  if (!x) { await clListeCharger(true); x = clTournois().find(y => y.id === id); }
  if (!x) { clMessage(t(CL_TN_ERREURS.tournoi)); return; }
  const ok = typeof lotCharger === "function" ? await lotCharger("tournoi") : false;
  if (!ok || typeof tnClasseOuvrir !== "function") { clMessage(t("No connection. Check your network and try again.")); return; }
  tnClasseOuvrir(x, voir);
}
function clInfobulle(id, texte) {
  return '<button type="button" class="info-tip" aria-expanded="false" aria-controls="' + id + '" aria-label="' + clE("More info") + '">i</button>' +
    '</p><p class="info-tip-pop cl-bulle hide" id="' + id + '">' + clE(texte) + "</p><p hidden>";
}

/* ---------- La vue du menu ---------- */
let clEcran = "", clDonnees = null;
const clVueEl = () => $("menuClassesVue");
function clMessage(texte, ok) { const m = $("clMsg"); if (m) { m.textContent = texte || ""; m.classList.toggle("cp-ok", !!ok); } }
function clOccupe(oui) { document.querySelectorAll("#menuClassesVue button").forEach(b => { if (!b.closest(".cl-tab")) b.disabled = !!oui; }); }
function clTitre(s) { const e = $("menuTitre"); if (e) e.textContent = s; }
const CL_MSG = '<p class="cp-msg" id="clMsg" role="status" aria-live="polite"></p>';
const clRetour = (vers, d, texte) => '<button type="button" class="linkbtn cp-lien" data-cl="' + vers + '"' + (d !== undefined ? ' data-cl-d="' + echapper(String(d)) + '"' : "") + ">" + clE(texte || "Back") + "</button>";
const clSect = s => '<p class="tiroir-section">' + clE(s) + "</p>";
const clNote = s => '<p class="cp-note">' + s + "</p>";

/* Dessine un ecran ; les donnees qui viennent du serveur sont lues avant. */
async function clVue(ecran, d) {
  const v = clVueEl(); if (!v) return;
  clEcran = ecran; clDonnees = d === undefined ? null : d;
  const poser = (titre, h) => { if (clEcran !== ecran) return; clTitre(titre); poserHtml(v, h); v.scrollTop = 0; };
  const charge = titre => poser(titre, '<p class="cp-note cp-centre">' + clE("Loading…") + "</p>");
  if (!cp) { poser(t("My classes"), clNote(clE("Create a free account to join a class.")) + '<button type="button" class="btn primary cp-large" data-vue-compte="1">' + clE("Create an account") + "</button>"); return; }
  const panne = (titre, r) => poser(titre, '<p class="cp-msg">' + echapper(clErreur(r)) + "</p>" + clRetour(ecran === "classes" || ecran === "maClasse" ? "accueilMenu" : "classes"));

  if (ecran === "classes") {
    charge(t("My classes"));
    const l = await clListeCharger(true);
    if (!l) { panne(t("My classes"), { s: 0, j: {} }); return; }
    const cre = clPresent(l.crees), max = clNum(l.max && l.max.crees) || 10;
    let h = cre.map((g, i) => {
      const ep = clPresent(g.epreuves);
      const ligne = (g.sorte === 2 ? clN("1 member", "{n} members", clNum(g.n)) : clN("1 student", "{n} students", clNum(g.n))) +
        " | " + (g.ouvert ? echapper(clCode(g.code)) : clE("closed"));
      return '<button type="button" class="cl-carte" data-cl="tableau" data-cl-d="' + g.id + '">' + clPicto(g.sorte) +
        '<span class="cl-texte"><b>' + echapper(clNom(g, i)) + '</b><small class="cl-ligne">' + ligne + "</small>" +
        (ep.length ? '<span class="cl-etat">' + clT("Challenge: {txt}", { txt: clJoue(clNum(ep[0].faits), clNum(g.n)) }) + "</span>" : "") + "</span></button>";
    }).join("");
    if (!cre.length) h = clNote(clE("Create a class for your pupils, or a club for your players. You get a code to give them; you then see their progress and can set them a challenge."));
    h += CL_MSG + (cre.length < max ? '<button type="button" class="btn primary cp-large" data-cl="creer">' + clE("Create a class or a club") + "</button>"
      : clNote(clT("You have {n} classes and clubs, the most allowed.", { n: max })));
    h += '<p class="cp-centre"><a class="cp-lien" href="' + echapper(clPageEnseignants()) + '">' + clE("For teachers and clubs") + "</a></p>";
    poser(t("My classes"), h);
    return;
  }
  if (ecran === "creer") {
    const sorte = d === 2 ? 2 : 1;
    const carte = (s, titre, texte) => '<button type="button" class="cl-carte' + (s === sorte ? " cl-choisi" : "") + '" aria-pressed="' + (s === sorte) + '" data-cl="creer" data-cl-d="' + s + '">' + clPicto(s) +
      '<span class="cl-texte"><b>' + clE(titre) + "</b><small>" + clE(texte) + "</small></span></button>";
    poser(t("Create"), '<div class="cl-choix">' + carte(1, "A class", "For children. Their profile becomes private: only their classmates and you can invite them.") +
      carte(2, "A club", "All ages. Nothing changes for the members' profiles.") + "</div>" +
      '<label class="cp-champ" for="clNom"><span>' + clE("Its name, for you only") + '</span><input id="clNom" type="text" maxlength="30" autocomplete="off" spellcheck="false"><small>' +
      clE(sorte === 2 ? "Members do not see it: they see “{name}'s club”." : "Pupils do not see it: they see “{name}'s class”.").replace("{name}", echapper(cp.pseudo)) + "</small></label>" + CL_MSG +
      '<button type="button" class="btn primary cp-large" id="clCreer" data-sorte="' + sorte + '">' + clE(sorte === 2 ? "Create the club" : "Create the class") + "</button>" + clRetour("classes"));
    return;
  }
  if (ecran === "tableau" || ecran === "tableauMsg") {
    const g = clNum(ecran === "tableau" ? d : d && d.g), msg = ecran === "tableauMsg" ? d : null;
    charge("");
    const [r, actif] = await Promise.all([clApi("GET", "tableau?g=" + g), clTnActif()]);
    if (r.s !== 200 || r.j.role !== "prof") { panne(t("My classes"), r); return; }
    clHeureServeur(r.j);
    const j = r.j, l = clListe ? clPresent(clListe.crees) : [], i = Math.max(0, l.findIndex(x => x.id === j.id));
    clDonnees = { g: g, j: j };
    const mem = clPresent(j.membres), club = j.sorte === 2;
    let h = "";
    if (msg && msg.retire) h += '<div class="cpd-carte"><p class="cpd-titre">' + clT("{name} has left the class", { name: msg.retire }) + "</p>" +
      clNote(clE("With the code, they can come back. Change the code to stop that.")) +
      '<div class="cpd-boutons"><button type="button" class="btn primary" data-cl-code="' + g + '">' + clE("New code") + '</button><button type="button" class="btn" data-cl="tableau" data-cl-d="' + g + '">' + clE("Keep") + "</button></div></div>";
    if (msg && msg.texte) h += '<p class="cp-msg cp-ok" role="status">' + echapper(msg.texte) + "</p>";
    h += '<p class="cp-secours cl-gros-code">' + echapper(clCode(j.code)) + "</p>" +
      '<div class="cl-boutons"><button type="button" class="btn" data-cl-grand-code="' + g + '">' + clE("Show it large") + '</button><button type="button" class="btn" data-cl-code="' + g + '">' + clE("Change the code") + "</button></div>" +
      (j.ouvert ? "" : clNote(clE("New members are closed: the code lets nobody in."))) + CL_MSG;
    h += '<p class="tiroir-section">' + (club ? clN("This week | 1 member", "This week | {n} members", mem.length) : clN("This week | 1 student", "This week | {n} students", mem.length)) + "</p>";
    if (!mem.length) h += clNote(clE(club ? "No member yet. Give them the code: they type it in Menu, My account, Join a class." : "No student yet. Give them the code: they type it in Menu, My account, Join a class."));
    else h += clTableHtml(j) + '<button type="button" class="btn cp-large" data-cl-grand="' + g + '">' + clE("Full table") + "</button>";
    const th = clPresent(j.themes).map(clTheme).filter(Boolean);
    if (th.length) h += clSect("To work on in the class") + '<div class="cl-themes">' + th.map(x => "<span>" + clE(x) + "</span>").join("") + "</div>";
    h += clTnProf(j, g, actif, mem.length);
    const eps = clPresent(j.epreuves), enCours = eps.filter(e => !e.finie && clNum(e.fin) > Date.now());
    if (eps.length || mem.length) h += clSect("Challenges of the class");
    h += eps.slice(0, 6).map(e => '<div class="cpd-carte"><p class="cpd-titre">' +
      (e.finie || clNum(e.fin) <= Date.now() ? clT("Finished on {date}", { date: clDate(e.fin) }) : clT("In progress | {left}", { left: clReste(e.fin) })) + "</p>" +
      clNote(echapper(clJoue(clNum(e.faits), mem.length))) +
      '<div class="cpd-boutons"><button type="button" class="btn" data-cl="epreuve" data-cl-d="' + e.id + '">' + clE("See the ranking") + "</button></div></div>").join("");
    if (!mem.length) h += "";
    else if (enCours.length < 3) h += '<button type="button" class="btn primary cp-large" data-cl="epreuveNouvelle" data-cl-d="' + g + '">' + clE("New challenge") + "</button>";
    else h += clNote(clE("Three challenges are already in progress. Wait for one to end."));
    h += clSect("Settings") +
      '<button type="button" class="adapte cp-prive" id="clOuvert" data-g="' + g + '" role="switch" aria-checked="' + (j.ouvert ? "true" : "false") + '" aria-describedby="clOuvertAide"><span class="adapte-pastille" aria-hidden="true"></span><span class="adapte-texte">' + clE("Open to new members") + "</span></button>" +
      '<p class="cp-note" id="clOuvertAide">' + clE("Turned off, the code lets nobody in. Those already here stay.") + "</p>" +
      '<button type="button" class="tiroir-lien" data-cl="renommer" data-cl-d="' + g + '">' + clIco("nom") + "<span>" + clE("Change the name") + "</span></button>" +
      '<button type="button" class="tiroir-lien" data-cl="supprimer" data-cl-d="' + g + '">' + clIco("supprimer") + "<span>" + clE(club ? "Delete the club" : "Delete the class") + "</span></button>";
    poser(clNom(Object.assign({ id: j.id, sorte: j.sorte }), i), h);
    return;
  }
  if (ecran === "eleve") {
    const g = clNum(d.g), j = d.j, m = clPresent(j && j.membres).find(x => x.p === d.p);
    if (!m) { clVue("tableau", g); return; }
    const club = j.sorte === 2;
    poser(m.p, '<div class="menu-tuiles">' +
      [["Puzzles this week", clNum(m.s)], ["Puzzle rating", clNum(m.n)], ["Streak", clNum(m.j)], ["Learn", clChapitre(m.a, m.o)]].map(([l, v]) => '<div class="menu-tuile">' + tuileChiffre(v) + "<span>" + clE(l) + "</span></div>").join("") + "</div>" +
      clNote(echapper(t("Games this week: {txt}", { txt: clParties(m.pa, j.parties_max) })) + " " + clE("(won-drawn-lost)")) +
      (m.venu ? "" : clNote(clN("Has not been here for 1 day.", "Has not been here for {n} days.", clNum(m.jours)))) +
      '<button type="button" class="tiroir-lien" data-cpp="' + echapper(m.p) + '">' + clIco("fiche") + "<span>" + clE("See the profile") + "</span></button>" +
      '<button type="button" class="tiroir-lien" data-cl="retirer" data-cl-d="' + echapper(JSON.stringify({ g: g, p: m.p })) + '">' + clIco("retirer") + "<span>" + clE(club ? "Remove from the club" : "Remove from the class") + "</span></button>" +
      clRetour("tableau", g));
    return;
  }
  if (ecran === "retirer" || ecran === "supprimer" || ecran === "quitter") {
    const x = ecran === "retirer" ? d : { g: clNum(d) };
    let titre, texte, bouton;
    if (ecran === "retirer") { titre = t("Remove {name}?", { name: x.p }); texte = "They no longer see the class, and you no longer see their progress. Their account stays theirs."; bouton = "Remove"; }
    else if (ecran === "supprimer") { titre = t("Delete?"); texte = "The members, their results and the challenges are deleted. The members' accounts stay theirs."; bouton = "Delete"; }
    else { titre = t("Leave?"); texte = "Your teacher no longer sees your progress. Your profile stays private: you can make it public in My account."; bouton = "Leave"; }
    poser(titre, clNote(clE(texte)) + CL_MSG +
      '<button type="button" class="btn primary cp-large" id="clConfirmer" data-action="' + ecran + '" data-cl-d="' + echapper(JSON.stringify(x)) + '">' + clE(bouton) + "</button>" +
      clRetour(ecran === "retirer" ? "tableau" : ecran === "supprimer" ? "tableau" : "maClasse", x.g));
    return;
  }
  if (ecran === "renommer") {
    const g = clNum(d), l = clListe ? clPresent(clListe.crees) : [], i = Math.max(0, l.findIndex(x => x.id === g)), gr = l[i] || { id: g, sorte: 1 };
    poser(t("Change the name"), '<label class="cp-champ" for="clNom"><span>' + clE("Its name, for you only") + '</span><input id="clNom" type="text" maxlength="30" autocomplete="off" spellcheck="false" value="' + echapper(clNoms()[g] || "") + '" placeholder="' + echapper(clNom(gr, i)) + '"></label>' +
      '<button type="button" class="btn primary cp-large" id="clRenommer" data-g="' + g + '">' + clE("Save") + "</button>" + clRetour("tableau", g));
    return;
  }
  if (ecran === "epreuveNouvelle") {
    const g = clNum(d);
    const niveaux = typeof LEVELS !== "undefined" && Array.isArray(LEVELS) ? LEVELS : [];
    const soir = clSoir(), choix = clFinChoix;
    poser(t("New challenge"),
      '<label class="cp-champ" for="clPalier"><span>' + clE("Level") + '</span><select id="clPalier">' +
      niveaux.map(x => '<option value="' + x.n + '"' + (x.n === clPalierChoix ? " selected" : "") + ">" + clT("Level {n} | {name}", { n: x.n, name: t(x.name) }) + "</option>").join("") + "</select></label>" +
      clSect("Ends") + '<div class="defile cl-fin"><div class="tc-cats" id="clFin">' +
      [["soir", "Tonight"], ["3", "In 3 days"], ["7", "In 7 days"]].map(([k, l]) => '<button type="button" data-fin="' + k + '" aria-pressed="' + (k === choix) + '"' + (k === "soir" && !soir ? " disabled" : "") + ">" + clE(l) + "</button>").join("") + "</div></div>" +
      '<p class="cp-note">' + clE("5 puzzles, the same for the whole class.") + " " + clInfobulle("clBulleEpreuve", "Played like a puzzle duel: neither the puzzle rating nor the level of the pupils moves. Each pupil sees the ranking after playing; you see it at once.") + "</p>" +
      CL_MSG + '<button type="button" class="btn primary cp-large" id="clLancer" data-g="' + g + '">' + clE("Start the challenge") + "</button>" + clRetour("tableau", g));
    return;
  }
  if (ecran === "tnNouveau") {
    const g = clNum(d), l = clListe ? clPresent(clListe.crees) : [], gr = l.find(x => x.id === g) || { sorte: 1 }, club = gr.sorte === 2;
    const puces = (id, liste, choisi) => '<div class="defile cl-fin"><div class="tc-cats" id="' + id + '">' +
      liste.map(([k, txt]) => '<button type="button" data-v="' + k + '" aria-pressed="' + (String(k) === String(choisi)) + '">' + echapper(String(txt)) + "</button>").join("") + "</div></div>";
    /* L'heure proposee d'abord : dans une heure, au quart d'heure suivant. */
    if (clTn.heure < 0) { const d0 = new Date(Date.now() + 3600000); clTn.heure = (d0.getHours() * 4 + Math.ceil(d0.getMinutes() / 15)) % 96; }
    const jours = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k, k === 0 ? t("Today") : k === 1 ? t("Tomorrow") : clMajuscule(clIntl({ weekday: "long", day: "numeric", month: "long" }, Date.now() + k * CL_JOUR))]);
    const heures = Array.from({ length: 96 }, (_, k) => [k, clHeure(new Date(2026, 0, 1, k >> 2, (k & 3) * 15).getTime())]);
    const choix = (id, liste, choisi) => '<select id="' + id + '">' + liste.map(([k, txt]) => '<option value="' + k + '"' + (k === choisi ? " selected" : "") + ">" + echapper(String(txt)) + "</option>").join("") + "</select>";
    poser(t("New tournament"),
      clSect("Starts") + puces("clTnDebut", [["now", t("Now")], ["plus", t("At a chosen time")]], clTn.debut) +
      (clTn.debut === "plus"
        ? '<label class="cp-champ" for="clTnJour"><span>' + clE("Day") + "</span>" + choix("clTnJour", jours, clTn.jour) + "</label>" +
          '<label class="cp-champ" for="clTnHeure"><span>' + clE("Start time") + "</span>" + choix("clTnHeure", heures, clTn.heure) + "<small>" + clE("At your local time. Entry opens 10 minutes before.") + "</small></label>"
        : clNote(clE("The first game starts 3 minutes later, so that everyone can come in."))) +
      clSect("Time control") + puces("clTnCad", CL_TN_CADENCES.map(k => [k, clCadence(k)]), clTn.cad) +
      clSect("Duration") + puces("clTnDuree", CL_TN_DUREES.map(k => [k, t("{n} min", { n: k })]), clTn.duree) +
      '<p class="cp-note">' + clE(club ? "Only the members of the club come in." : "Only the pupils of the class come in.") + " " +
      clInfobulle("clBulleTournoi", "Each game: a win is worth 2 points, a draw 1, a loss 0. A new game starts by itself after the last one. When the time is up, no new game starts; games in progress go on to their end.") + "</p>" +
      CL_MSG + '<button type="button" class="btn primary cp-large" id="clTnLancer" data-g="' + g + '">' + clE("Start the tournament") + "</button>" + clRetour("tableau", g));
    return;
  }
  if (ecran === "tnClassement") {
    let x = d;
    if (typeof d === "string") { try { x = JSON.parse(d); } catch (e) { x = {}; } }
    x = x && typeof x === "object" ? x : {};
    clDonnees = x;
    charge(t("Tournament"));
    const ok = typeof lotCharger === "function" ? await lotCharger("tournoi") : false;
    let q = { s: 0, j: {} };
    try { const rep = await fetch("/api/tournoi/classement?id=" + encodeURIComponent(String(x.id || "")), { credentials: "same-origin", cache: "no-store" }); q = { s: rep.status, j: (await rep.json().catch(() => null)) || {} }; } catch (e) {}
    const retour = clRetour(x.prof ? "tableau" : "maClasse", clNum(x.g));
    if (q.s !== 200 || !ok || typeof tnLigne !== "function") {
      poser(t("Tournament"), '<p class="cp-msg">' + clE(q.s === 404 ? CL_TN_ERREURS.tournoi : "Something went wrong. Try again later.") + "</p>" + retour);
      return;
    }
    const y = q.j, liste = clPresent(y.liste);
    poser(t("Tournament"), '<p class="cp-note cp-centre">' + echapper(clQuand(y.debut)) + '</p><p class="cp-note cp-centre">' + echapper(clCadence(y.cad) + " | " + tnJoueurs(clNum(y.joueurs))) + "</p>" +
      (liste.length ? '<ol class="cpj-liste tn-liste">' + liste.map(z => tnLigne(z.rang, z.p, z.points, clNum(z.v) + clNum(z.n) + clNum(z.d), 0, !!z.moi)).join("") + "</ol>" : clNote(clE("Nobody has played yet."))) + retour);
    return;
  }
  if (ecran === "epreuve") {
    const id = clNum(d);
    charge(t("Challenge"));
    const r = await clApi("GET", "epreuve?id=" + id);
    if (r.s !== 200) { panne(t("Challenge"), r); return; }
    const j = r.j, fini = j.finie || clNum(j.fin) <= Date.now();
    clDonnees = { id: id, j: j };
    const cl = clPresent(j.classement);
    poser(t("Challenge"), '<p class="cp-note">' + echapper(fini ? t("Finished on {date}", { date: clDate(j.fin) }) : t("In progress | {left}", { left: clReste(j.fin) })) + " | " + echapper(clJoue(clNum(j.faits), clNum(j.n))) + "</p>" +
      (cl.length ? '<ul class="duel-tableau cl-classement">' + cl.map(x => clLigneHtml(x)).join("") + "</ul>" : clNote(clE("Nobody has played yet."))) +
      (j.role === "prof" ? CL_MSG + '<button type="button" class="tiroir-lien" id="clEpreuveSupprimer" data-id="' + id + '">' + clIco("supprimer") + "<span>" + clE("Delete this challenge") + "</span></button>" + clRetour("tableau", j.g) : clRetour("maClasse", j.g)));
    return;
  }
  if (ecran === "rejoindre") {
    poser(t("Join"), clNote(clE("Type the code your teacher or your club gave you.")) +
      '<label class="cp-champ" for="clCodeSaisi"><span>' + clE("Class code") + '</span><input id="clCodeSaisi" class="cl-code-champ" type="text" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC-DEF" value="' + echapper(typeof d === "string" ? clCode(d) : "") + '"></label>' + CL_MSG +
      '<button type="button" class="btn primary cp-large" id="clApercu">' + clE("Continue") + "</button>" + clRetour("compte"));
    return;
  }
  if (ecran === "apercu") {
    const a = d.a, club = a.sorte === 2, g = { sorte: a.sorte, prof: a.prof };
    let bas;
    if (a.deja) bas = clNote(clE(club ? "You are already in this club." : "You are already in this class.")) + '<button type="button" class="btn primary cp-large" data-cl="maClasse">' + clE(club ? "See my club" : "See my class") + "</button>";
    else if (!a.ouvert) bas = '<p class="cp-msg">' + clE(CL_ERREURS.ferme) + "</p>";
    else if (a.plein) bas = '<p class="cp-msg">' + clE(CL_ERREURS.plein) + "</p>";
    else if (a.trop) bas = '<p class="cp-msg">' + clE(CL_ERREURS.trop_groupes) + "</p>";
    else bas = CL_MSG + '<button type="button" class="btn primary cp-large" id="clRejoindre" data-code="' + echapper(d.code) + '">' + clE("Join") + "</button>";
    poser(t("Join"), '<div class="cl-carte cl-fixe">' + clPicto(a.sorte) + '<span class="cl-texte"><b>' + echapper(clChez(g)) + "</b><small>" +
      (club ? clN("1 member", "{n} members", clNum(a.n)) : clN("1 student", "{n} students", clNum(a.n))) + "</small></span></div>" +
      clSect(club ? "The club leader will see" : "Your teacher will see") +
      '<ul class="app-avantages">' + ["your puzzles solved this week", "your puzzle rating and your streak", "where you are in Learn", "how many games you play and win", "your challenge results"].map(x => "<li>" + clE(x) + "</li>").join("") + "</ul>" +
      clNote(clE("Never your code, your moves or your opponents. You can leave whenever you like.")) +
      (club ? "" : '<p class="cp-note">' + clE("Your profile becomes private while you are in the class.") + " " + clInfobulle("clBullePrive", "Only your friends, your classmates and your teacher can see your profile and invite you. No random opponent.") + "</p>") +
      '<p class="cp-note cl-alerte">' + clE(club ? "Only join a club if its leader gave you this code." : "Only join a class if your teacher gave you this code.") + "</p>" +
      bas + clRetour("rejoindre", d.code, "Cancel"));
    return;
  }
  if (ecran === "maClasse") {
    charge(t("My class"));
    const l = await clListeCharger(true);
    if (!l) { panne(t("My class"), { s: 0, j: {} }); return; }
    const rej = clPresent(l.rejoints);
    if (!rej.length) {
      poser(t("My class"), clNote(clE("You are not in a class. Your teacher or your club gives you a code.")) + '<button type="button" class="btn primary cp-large" data-cl="rejoindre">' + clE("Join a class") + "</button>");
      return;
    }
    const g = rej.find(x => x.id === clNum(d)) || rej[0];
    const autres = rej.filter(x => x !== g).map(x => '<button type="button" class="cl-carte" data-cl="maClasse" data-cl-d="' + x.id + '">' + clPicto(x.sorte) + '<span class="cl-texte"><b>' + echapper(clChez(x)) + "</b><small>" +
      (x.sorte === 2 ? clN("1 member", "{n} members", clNum(x.n)) : clN("1 student", "{n} students", clNum(x.n))) + "</small></span></button>").join("");
    const r = await clApi("GET", "tableau?g=" + g.id);
    if (r.s !== 200) { panne(t("My class"), r); return; }
    clHeureServeur(r.j);
    const j = r.j, club = g.sorte === 2, mem = clPresent(j.membres).slice().sort((x, y) => clNum(y.s) - clNum(x.s));
    const eps = clPresent(j.epreuves), enCours = eps.filter(e => !e.finie && clNum(e.fin) > Date.now()), finies = eps.filter(e => !enCours.includes(e)).slice(0, 3);
    let h = '<div class="cl-carte cl-fixe">' + clPicto(g.sorte) + '<span class="cl-texte"><b>' + echapper(clChez(g)) + "</b><small>" +
      (club ? clN("1 member", "{n} members", clNum(g.n)) : clN("1 student", "{n} students", clNum(g.n))) + "</small></span></div>";
    /* Le tournoi de la classe, annonce ou en cours : au-dessus de tout. */
    if (j.tournoi && j.tournoi.id) h += clSect("Tournament") + CL_MSG + clTnCarte(j.tournoi, false);
    if (enCours.length) h += clSect(club ? "Club challenge" : "Class challenge") + enCours.map(e => '<div class="cpd-carte"><p class="cpd-titre">' +
      clE(e.fait ? "You have played it" : "5 puzzles, the same for everyone") + "</p>" + clNote(echapper(clReste(e.fin) + " | " + clJoue(clNum(e.faits), clNum(g.n)))) +
      '<div class="cpd-boutons"><button type="button" class="btn primary" data-cl-jouer="' + e.id + '">' + clE(e.fait ? "See the ranking" : "Play the challenge") + "</button></div></div>").join("");
    h += clSect("This week") + clNote(clE("Puzzles solved since Monday.")) + '<ol class="cpj-liste">' + mem.map((x, i) => {
      const moi = x.p === cp.pseudo;
      return "<li" + (moi ? ' class="cpj-moi"' : "") + '><span class="cpj-rang">' + (i + 1) + '</span><span class="cpj-nom"><button type="button" class="cpj-joueur" data-cpp="' + echapper(x.p) + '">' + echapper(x.p) + "</button>" +
        (moi ? " <em>(" + clE("You") + ")</em>" : "") + "</span><b>" + clNum(x.s) + "</b></li>";
    }).join("") + "</ol>";
    if (finies.length) h += clSect("Past challenges") + finies.map(e => '<button type="button" class="tiroir-lien" data-cl-jouer="' + e.id + '"><span>' + clT("Challenge of {date}", { date: clDate(e.cree) }) + "</span></button>").join("");
    if (clPresent(j.tournois).length) h += clSect("Past tournaments") + clTnPasses(j.tournois, g.id, false);
    if (autres) h += clSect("My other classes") + autres;
    if (!club) h += clSect("Your profile") + clNote(clE("Private while you are in the class."));
    h += '<button type="button" class="tiroir-lien" data-cl="quitter" data-cl-d="' + g.id + '">' + clIco("sortir") + "<span>" + clE(club ? "Leave the club" : "Leave the class") + "</span></button>";
    poser(t(club ? "My club" : "My class"), h);
    return;
  }
}
/* Le tableau de la semaine (enseignant) : une ligne qui defile, la colonne
   des pseudos fixe. Le meme tableau va dans la grande fenetre. */
function clTableHtml(j) {
  const mem = clPresent(j.membres);
  return '<div class="cl-tab"><table><thead><tr><th scope="col">' + clE(j.sorte === 2 ? "Member" : "Student") + '</th><th scope="col">' + clE("Puzzles") + '</th><th scope="col">' + clE("Rating") +
    '</th><th scope="col">' + clE("Streak") + '</th><th scope="col">' + clE("Learn") + '</th><th scope="col">' + clE("Games (W-D-L)") + "</th></tr></thead><tbody>" +
    mem.map(m => '<tr><th scope="row"><button type="button" class="cl-eleve" data-cl-eleve="' + echapper(m.p) + '"><i class="' + (m.venu ? "venu" : "") + '" title="' +
      echapper(m.venu ? t("Here this week") : t(clNum(m.jours) === 1 ? "Has not been here for 1 day." : "Has not been here for {n} days.", { n: clNum(m.jours) })) + '"></i>' + echapper(m.p) + "</button></th>" +
      "<td>" + clNum(m.s) + "</td><td>" + clNum(m.n) + "</td><td>" + (clNum(m.j) ? clT("{n} d", { n: clNum(m.j) }) : "—") + "</td><td>" + echapper(clChapitre(m.a, m.o)) + "</td><td>" + echapper(clParties(m.pa, j.parties_max)) + "</td></tr>").join("") +
    "</tbody></table></div>";
}
/* Une ligne de classement d'epreuve, comme celles des duels. */
function clLigneHtml(x) {
  const moi = x.moi === 1 || (cp && x.p === cp.pseudo);
  const r = /^[012]{5}$/.test(String(x.r)) ? String(x.r) : "00000";
  return '<li class="duel-ligne' + (moi ? " gagne" : "") + '"><span class="duel-qui cl-qui">' + clNum(x.rang) + ". " + echapper(moi ? t("You") : String(x.p)) + "</span>" +
    duelPoints(r) + "<b>" + duelPremiers(r) + "/" + DUEL_N + '</b><span class="duel-temps">' + duelTemps(clNum(x.t)) + "</span></li>";
}
/* Fin d'epreuve, chez l'eleve : la fenetre des duels, avec le classement de
   la classe (choix A d'Alexandre, 30/11). Les cinq premiers, et soi. */
function clFin(j) {
  const moi = j.moi, cl = clPresent(j.classement);
  const ligne = cl.find(x => x.moi === 1);
  const rang = ligne ? clNum(ligne.rang) : 0, faits = clNum(j.faits);
  const fini = j.finie || clNum(j.fin) <= Date.now();
  const titre = rang ? t("Rank {n} of {m}", { n: rang, m: faits }) : t("Challenge finished");
  const sous = moi ? t("{a} found out of 5, {b} of them first try.", { a: duelTrouves(moi.r), b: duelPremiers(moi.r) }) : "";
  const montre = cl.slice(0, 5); if (ligne && !montre.includes(ligne)) montre.push(ligne);
  duelOuvrir(duelMedaille(rang === 1 ? "duel_gagne" : "duel_lien") + '<p class="bilan-entete">' + clE(j.sorte === 2 ? "Club challenge" : "Class challenge") + '</p><h2 id="duelTitre">' + echapper(titre) + "</h2>" +
    (sous ? '<p class="bilan-sous">' + echapper(sous) + "</p>" : "") +
    (moi ? '<div class="bilan-tuiles"><div class="bilan-tuile" style="--i:0"><b>' + duelPremiers(moi.r) + "/" + DUEL_N + "</b><span>" + clE("First try") + '</span></div><div class="bilan-tuile" style="--i:1"><b>' + duelTemps(clNum(moi.t)) + "</b><span>" + clE("Time") + "</span></div></div>" : "") +
    (montre.length ? '<ul class="duel-tableau">' + montre.map(clLigneHtml).join("") + "</ul>" : "") +
    '<p class="cp-note cp-centre">' + echapper(clJoue(faits, clNum(j.n)) + "." + (fini ? "" : " " + t("The ranking can change until the end ({left}).", { left: clMinuscule(clReste(j.fin)) }))) + "</p>" +
    '<div class="duel-boutons"><button type="button" class="btn" data-duel-fermer data-cl-ma-classe="' + clNum(j.g) + '" data-duel-premier>' + clE(j.sorte === 2 ? "My club" : "My class") + '</button><button type="button" class="btn" data-duel-fermer>' + clE("Close") + "</button></div>");
}
/* La grande fenetre (comme « Toutes les stats » des Meilleurs joueurs,
   choix A d'Alexandre) : le tableau en entier, ou le code en grand. */
function clGrand(titre, corps) {
  const g = $("cpjGrand"); if (!g) return;
  poserHtml(g, '<div class="cpj-grand-tete"><h2>' + echapper(titre) + '</h2><button type="button" class="tiroir-bouton" data-cl-grand-fermer aria-label="' + clE("Close") + '">&times;</button></div><div class="cpj-grand-corps cl-grand">' + corps + "</div>");
  g.classList.add("ouvert");
  const f = g.querySelector("[data-cl-grand-fermer]"); if (f) f.focus();
}

/* ---------- L'epreuve, jouee comme un duel ---------- */
async function clJouer(id) {
  const r = await clApi("GET", "epreuve?id=" + id);
  if (r.s !== 200) { clMessage(clErreur(r)); return; }
  const j = r.j;
  if (j.moi || j.finie || clNum(j.fin) <= Date.now()) {
    if (!j.moi && !clPresent(j.classement).length) { clMessage(t(CL_ERREURS.fini)); return; }
    clFinSorte(j); return;
  }
  const ids = typeof duelDec === "function" ? duelDec(String(j.exos)) : null;
  if (!ids) { clMessage(t("Something went wrong. Try again later.")); return; }
  if (typeof menuFermer === "function") menuFermer();
  /* Le score a battre est hors d'atteinte (r « 22222 », temps 0) : aucun
     badge de duel gagne. duel.js ne montre pas de score a battre pour une
     epreuve (adv.epreuve). */
  duelDemarrer(ids, { epreuve: id, g: j.g, r: "22222", t: 0, n: "" });
}
function clFinSorte(j) {
  const g = clListe ? clPresent(clListe.rejoints).find(x => x.id === j.g) : null;
  clFin(Object.assign({ sorte: g ? g.sorte : 1 }, j));
}
/* Point « duel:reponse » : la fin d'une epreuve remplace la fin d'un duel. */
if (typeof abonner === "function") abonner("duel:reponse", "classes", {
  avant(e) {
    const adv = e.args[1], moi = e.args[2];
    if (!adv || !adv.epreuve) return;
    e.remplacer(undefined);
    (async () => {
      const r = await clApi("POST", "epreuve-repondre", { id: adv.epreuve, r: moi.r, t: moi.t });
      if (r.s === 201 || r.s === 200) { clOublier(); clListeCharger(true); clFinSorte(r.j); return; }
      if (r.s === 409 && r.j.erreur === "deja") { const v = await clApi("GET", "epreuve?id=" + adv.epreuve); if (v.s === 200) { clFinSorte(v.j); return; } }
      duelOuvrir(duelMedaille("duel_lien") + '<p class="bilan-entete">' + clE("Class challenge") + '</p><h2 id="duelTitre">' + clE("Result not sent") + '</h2><p class="bilan-sous">' + echapper(clErreur(r)) + "</p>" +
        '<div class="duel-boutons"><button type="button" class="btn" data-duel-fermer data-duel-premier>' + clE("Close") + "</button></div>");
    })();
  }
});

/* ---------- Les gestes ---------- */
let clPalierChoix = 1, clFinChoix = "3";
/* « Ce soir » : 23 h, heure du joueur ; pas proposee a moins d'une heure. */
function clSoir() { const d = new Date(); d.setHours(23, 0, 0, 0); return d.getTime() - Date.now() >= 3600000 ? d.getTime() : 0; }
function clFinCalculer() { if (clFinChoix === "soir") return clSoir() || Date.now() + 3 * CL_JOUR; return Date.now() + (clFinChoix === "7" ? 7 : 3) * CL_JOUR; }
/* Cinq exercices du palier choisi, un par cinquieme de difficulte, comme le
   duel d'exercices (duelCreer) ; tires sur tout le palier. */
function clTirer(lvl) {
  return new Promise(fini => {
    if (typeof loadLevel !== "function") { fini(null); return; }
    loadLevel(lvl, () => {
      const tri = (typeof LEVEL_CACHE !== "undefined" && LEVEL_CACHE[lvl] || []).filter(p => /^p\d+$/.test(p.id)).sort((a, b) => (a.diff || 0) - (b.diff || 0));
      if (tri.length < DUEL_N) { fini(null); return; }
      const part = tri.length / DUEL_N, ids = [];
      for (let k = 0; k < DUEL_N; k++) { const a = Math.floor(k * part), b = Math.max(a + 1, Math.floor((k + 1) * part)); ids.push(tri[a + Math.floor(Math.random() * (b - a))].id); }
      fini(ids);
    });
  });
}
async function clClic(e) {
  const v = clVueEl();
  const el = e.target && e.target.closest ? e.target : null; if (!el) return;
  /* Lignes du menu et de Mon compte. */
  if (el.closest("[data-vue-classes]")) { menuVue("classes"); return; }
  if (el.closest("[data-vue-ma-classe]")) { menuVue("maClasse"); return; }
  if (el.closest("[data-cl-rejoindre]")) { menuVue("classes"); clVue("rejoindre"); return; }
  const mc = el.closest("[data-cl-ma-classe]");
  if (mc) { if (typeof menuOuvrir === "function") menuOuvrir(); menuVue("maClasse"); clVue("maClasse", clNum(mc.dataset.clMaClasse)); return; }
  if (el.closest("[data-cl-grand-fermer]")) { const g = $("cpjGrand"); if (g) g.classList.remove("ouvert"); const b = v && v.querySelector("[data-cl-grand],[data-cl-grand-code]"); if (b) b.focus(); return; }
  if (!v || v.hidden || !v.contains(el)) return;
  const nav = el.closest("[data-cl]");
  if (nav) {
    const k = nav.dataset.cl, d = nav.dataset.clD;
    if (k === "accueilMenu") { menuVue("accueil"); return; }
    if (k === "compte") { menuVue("compte"); return; }
    if (k === "maClasse") { menuVue("maClasse"); if (d !== undefined) clVue("maClasse", clNum(d)); return; }
    if (k === "creer") { clVue("creer", clNum(d) === 2 ? 2 : 1); return; }
    if (k === "retirer") { try { clVue("retirer", JSON.parse(d)); } catch (x) {} return; }
    if (k === "tnClassement") { clVue("tnClassement", d); return; }
    if (k === "rejoindre") { clVue("rejoindre", d); return; }
    clVue(k, d === undefined ? undefined : /^\d+$/.test(d) ? clNum(d) : d);
    return;
  }
  const el2 = el.closest("[data-cl-eleve]");
  if (el2 && clDonnees && clDonnees.j) { clVue("eleve", { g: clDonnees.g, j: clDonnees.j, p: el2.dataset.clEleve }); return; }
  const jo = el.closest("[data-cl-jouer]");
  if (jo) { jo.disabled = true; await clJouer(clNum(jo.dataset.clJouer)); jo.disabled = false; return; }
  const gr = el.closest("[data-cl-grand]");
  if (gr && clDonnees && clDonnees.j) {
    const l = clListe ? clPresent(clListe.crees) : [], i = Math.max(0, l.findIndex(x => x.id === clDonnees.j.id));
    clGrand(t("{name} | this week", { name: clNom(clDonnees.j, i) }), clTableHtml(clDonnees.j) + '<p class="cp-note cp-centre">' + clE("The full dot: here this week. Games: played, then won, drawn and lost.") + "</p>");
    return;
  }
  const gc = el.closest("[data-cl-grand-code]");
  if (gc && clDonnees && clDonnees.j) {
    clGrand(t(clDonnees.j.sorte === 2 ? "Club code" : "Class code"), '<p class="cl-code-geant">' + echapper(clCode(clDonnees.j.code)) + '</p><p class="cp-note cp-centre cl-code-aide">' +
      clE("On chang64.com: Menu, My account, Join a class.") + "</p>");
    return;
  }
  const co = el.closest("[data-cl-code]");
  if (co) {
    const g = clNum(co.dataset.clCode);
    clOccupe(true);
    const r = await clApi("POST", "code", { g: g });
    clOccupe(false);
    if (r.s === 200) { clOublier(); clVue("tableauMsg", { g: g, texte: t("New code. The old one no longer works; members stay.") }); return; }
    clMessage(clErreur(r)); return;
  }
  const ou = el.closest("#clOuvert");
  if (ou) {
    const g = clNum(ou.dataset.g), ouvrir = ou.getAttribute("aria-checked") !== "true";
    ou.disabled = true;
    const r = await clApi("POST", ouvrir ? "ouvrir" : "fermer", { g: g });
    ou.disabled = false;
    if (r.s === 200) { clOublier(); ou.setAttribute("aria-checked", r.j.ouvert ? "true" : "false"); clMessage(t("Saved."), true); return; }
    clMessage(clErreur(r)); return;
  }
  /* Tournoi de classe : suivre, entrer, annuler ou terminer, et les choix de « Nouveau tournoi ». */
  const tv = el.closest("[data-cl-tn-voir], [data-cl-tn-entrer]");
  if (tv) { tv.disabled = true; await clTnOuvrir(tv.dataset.clTnVoir || tv.dataset.clTnEntrer, !!tv.dataset.clTnVoir); tv.disabled = false; return; }
  const tf = el.closest("[data-cl-tn-fin]");
  if (tf) {
    const avant = tf.dataset.avant === "1";
    if (tf.dataset.arme !== "1") { tf.dataset.arme = "1"; tf.textContent = t(avant ? "Tap again to cancel" : "Tap again to end"); return; }
    clOccupe(true);
    const rep = typeof directPoster === "function" ? await directPoster("tournoi-classe-fin", { id: tf.dataset.clTnFin }) : null;
    clOccupe(false);
    if (rep && rep.ok) { clOublier(); clVue("tableauMsg", { g: clDonnees ? clNum(clDonnees.g) : 0, texte: t(rep.fait === "annule" ? "Tournament cancelled." : "Tournament ended.") }); return; }
    clMessage(clTnErreur(rep)); return;
  }
  const pu = el.closest("#clTnDebut [data-v], #clTnCad [data-v], #clTnDuree [data-v]");
  if (pu) {
    const ou = pu.parentNode.id, val = pu.dataset.v;
    if (ou === "clTnDebut") { clTn.debut = val === "plus" ? "plus" : "now"; const b = $("clTnLancer"); clVue("tnNouveau", b ? clNum(b.dataset.g) : 0); return; }
    if (ou === "clTnCad") clTn.cad = clNum(val); else clTn.duree = clNum(val);
    pu.parentNode.querySelectorAll("[data-v]").forEach(x => x.setAttribute("aria-pressed", x === pu ? "true" : "false"));
    return;
  }
  const choixSorte = el.closest(".cl-choix [data-cl]");
  if (choixSorte) return;
  const fin = el.closest("#clFin [data-fin]");
  if (fin && !fin.disabled) { clFinChoix = fin.dataset.fin; document.querySelectorAll("#clFin [data-fin]").forEach(b => b.setAttribute("aria-pressed", b === fin ? "true" : "false")); return; }
  const b = el.closest("button[id]"); if (!b) return;
  const id = b.id;
  if (id === "clCreer") {
    const sorte = clNum(b.dataset.sorte) === 2 ? 2 : 1, nom = ($("clNom") || {}).value || "";
    clOccupe(true);
    const r = await clApi("POST", "creer", { sorte: sorte });
    clOccupe(false);
    if (r.s === 201 || r.s === 200) { clNomPoser(r.j.id, nom); clOublier(); await clListeCharger(true); clVue("tableau", r.j.id); return; }
    clMessage(clErreur(r, "You have reached the most classes and clubs allowed.")); return;
  }
  if (id === "clRenommer") { clNomPoser(clNum(b.dataset.g), ($("clNom") || {}).value || ""); clVue("tableauMsg", { g: clNum(b.dataset.g), texte: t("Saved.") }); return; }
  if (id === "clLancer") {
    const g = clNum(b.dataset.g), s = $("clPalier");
    clPalierChoix = s ? clNum(s.value) || 1 : 1;
    clOccupe(true); clMessage(t("Loading…"));
    const ids = await clTirer(clPalierChoix);
    if (!ids) { clOccupe(false); clMessage(t("Something went wrong. Try again later.")); return; }
    const r = await clApi("POST", "epreuve-creer", { g: g, exos: duelEnc(ids), fin: clFinCalculer() });
    clOccupe(false);
    if (r.s === 201 || r.s === 200) { clOublier(); clVue("tableauMsg", { g: g, texte: t("Challenge started. Your pupils find it in Menu, My class.") }); return; }
    clMessage(clErreur(r, "Three challenges are already in progress. Wait for one to end.")); return;
  }
  if (id === "clTnLancer") {
    const g = clNum(b.dataset.g);
    let quand = 0;
    if (clTn.debut === "plus") {
      const d0 = new Date(); d0.setDate(d0.getDate() + clTn.jour); d0.setHours(clTn.heure >> 2, (clTn.heure & 3) * 15, 0, 0);
      quand = d0.getTime();
      if (quand < Date.now() + 60000) { clMessage(t(CL_TN_ERREURS.requete)); return; }
    }
    clOccupe(true);
    const rep = typeof directPoster === "function" ? await directPoster("tournoi-classe", { g: g, quand: quand, cad: clTn.cad, duree: clTn.duree }) : null;
    clOccupe(false);
    if (rep && rep.id) { clOublier(); await clListeCharger(true); clVue("tableauMsg", { g: g, texte: t("Tournament started. Your pupils find it in Play, and in Menu, My class.") }); return; }
    clMessage(clTnErreur(rep)); return;
  }
  if (id === "clEpreuveSupprimer") {
    if (b.dataset.arme !== "1") { b.dataset.arme = "1"; b.querySelector("span").textContent = t("Tap again to delete"); return; }
    clOccupe(true);
    const r = await clApi("POST", "epreuve-supprimer", { id: clNum(b.dataset.id) });
    clOccupe(false);
    if (r.s === 200) { clOublier(); clVue("tableauMsg", { g: clDonnees && clDonnees.j ? clDonnees.j.g : 0, texte: t("Challenge deleted.") }); return; }
    clMessage(clErreur(r)); return;
  }
  if (id === "clConfirmer") {
    let x; try { x = JSON.parse(b.dataset.clD); } catch (y) { return; }
    const action = b.dataset.action;
    clOccupe(true);
    const r = await clApi("POST", action, action === "retirer" ? { g: x.g, pseudo: x.p } : { g: x.g });
    clOccupe(false);
    if (r.s !== 200) { clMessage(clErreur(r)); return; }
    clOublier();
    if (action === "retirer") { clVue("tableauMsg", { g: x.g, retire: x.p }); return; }
    if (action === "supprimer") { if (prog && prog.classesNoms) clNomPoser(x.g, ""); await clListeCharger(true); clVue("classes"); return; }
    await clListeCharger(true);
    if (typeof cppCache !== "undefined") cppCache = {};
    menuVue("compte");
    if (typeof cpMessage === "function") cpMessage(t("You have left the class."), true);
    return;
  }
  if (id === "clApercu") {
    const c = String(($("clCodeSaisi") || {}).value || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (c.length !== 6) { clMessage(t("The code has 6 letters and digits.")); return; }
    clOccupe(true);
    const r = await clApi("POST", "apercu", { code: c });
    clOccupe(false);
    if (r.s === 200) { clVue("apercu", { code: c, a: r.j }); return; }
    clMessage(clErreur(r)); return;
  }
  if (id === "clRejoindre") {
    clOccupe(true);
    const r = await clApi("POST", "rejoindre", { code: b.dataset.code });
    clOccupe(false);
    if (r.s === 201 || r.s === 200) {
      if (r.j.prive === 1 && cp) { cp.prive = 1; if (typeof cppCache !== "undefined") cppCache = {}; }
      clOublier(); await clListeCharger(true);
      menuVue("maClasse"); clVue("maClasse", r.j.id);
      return;
    }
    clMessage(clErreur(r)); return;
  }
}
document.addEventListener("click", e => { clClic(e); });
/* « Nouveau tournoi » : le jour et l'heure choisis. */
document.addEventListener("change", e => {
  const c = e.target;
  if (c && c.id === "clTnJour") clTn.jour = Math.max(0, Math.min(7, clNum(c.value)));
  if (c && c.id === "clTnHeure") clTn.heure = Math.max(0, Math.min(95, clNum(c.value)));
});
document.addEventListener("keydown", e => {
  const g = $("cpjGrand");
  if (e.key === "Escape" && g && g.classList.contains("ouvert") && g.querySelector("[data-cl-grand-fermer]")) { e.preventDefault(); e.stopPropagation(); g.classList.remove("ouvert"); }
}, true);
/* Le code tape s'ecrit en majuscules, avec son tiret. */
document.addEventListener("input", e => {
  if (!e.target || e.target.id !== "clCodeSaisi") return;
  const c = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 6);
  e.target.value = c.length > 3 ? c.slice(0, 3) + "-" + c.slice(3) : c;
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target && e.target.id === "clCodeSaisi") { const b = $("clApercu"); if (b) b.click(); } });
/* La page « Pour les enseignants et les clubs » de chaque langue (content.js ;
   tests/check_classes_ecrans.js verifie qu elles existent). */
const CL_PAGES_ENSEIGNANTS = { en: "/learn/for-teachers-and-clubs", fr: "/fr/apprendre/pour-les-enseignants-et-les-clubs", es: "/es/aprender/para-profesores-y-clubes",
  pt: "/pt/aprender/para-professores-e-clubes", de: "/de/regeln/fuer-lehrkraefte-und-vereine", ru: "/ru/learn/for-teachers-and-clubs", it: "/it/regole/per-insegnanti-e-circoli",
  tr: "/tr/kurallar/ogretmenler-ve-kulupler-icin", pl: "/pl/zasady/dla-nauczycieli-i-klubow", id: "/id/aturan/untuk-guru-dan-klub" };
function clPageEnseignants() {
  const l = typeof LANG === "string" ? LANG : "en";
  return CL_PAGES_ENSEIGNANTS[l] || CL_PAGES_ENSEIGNANTS.en;
}

/* ---------- Branchements ---------- */
/* Point « menu:vue » : « Mes classes » et « Ma classe », meme forme que les
   vues du compte (compte_ecrans.js). */
if (typeof abonner === "function") abonner("menu:vue", "classes", {
  avant(ev) {
    const nom = ev.args[0], v = clVueEl();
    if (nom !== "classes" && nom !== "maClasse") { if (v) v.hidden = true; return; }
    ev.args = ["accueil"];
    return { nom: nom, v: v };
  },
  apres(ev, g) {
    if (!g) return;
    const v = g.v;
    for (const e of document.querySelectorAll("#menuTiroir .tiroir-vue")) e.hidden = e !== v;
    $("menuRetour").hidden = false;
    clVue(g.nom);
    if (v && !mouvementCalme() && v.animate) v.animate([{ opacity: 0, transform: "translateX(18px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.22,.7,.3,1)" });
    ev.resultat = undefined;
  }
});
if (typeof abonner === "function") abonner("menu:ouvrir", "classes", () => { clLignes(); if (cp) clListeCharger(); });
if (typeof abonner === "function") abonner("menu:fermer", "classes", { avant() { const g = $("cpjGrand"); if (g && g.querySelector("[data-cl-grand-fermer]")) g.classList.remove("ouvert"); } });
/* Point « menu:point » : une epreuve a jouer allume le point du menu. */
if (typeof abonner === "function") abonner("menu:point", "classes", () => { const p = $("btnMenuPoint"); if (p && cp && (clNum(cp.aJouer) > 0 || clNum(cp.tnPoint) > 0)) p.hidden = false; });
/* Point « compte:vue » : dans Mon compte (ecran « connecte »), la rubrique
   « Classes et clubs » sous la fiche, et le verrou de la fiche privee d'un
   eleve de Classe (le serveur refuse de l'eteindre : 409 classe). */
function clCompte() {
  const aide = $("cpPriveAide"); if (!aide || !cp) return;
  const b = $("cpPrive");
  if (b && cp.classe === 1) {
    b.disabled = true; b.setAttribute("aria-checked", "true"); b.classList.add("cl-verrou");
    aide.textContent = t("Private while you are in a class. Your friends, your classmates and your teacher still see it.");
  }
  if ($("clCompteBloc")) return;
  const n = clNum(cp.groupes);
  aide.insertAdjacentHTML("afterend", '<div id="clCompteBloc">' + clSect("Classes and clubs") +
    (n ? '<button type="button" class="tiroir-lien" data-cl-ma-classe="0">' + clIco("classe") + "<span>" + clE("My class") + "</span></button>" : "") +
    (n < 3 ? '<button type="button" class="tiroir-lien" data-cl-rejoindre="1">' + clIco("entrer") + "<span>" + clE("Join a class") + "</span></button>" +
      '<p class="cp-note">' + clE("Your teacher or your club gives you a 6-character code.") + "</p>" : "") + "</div>");
}
if (typeof abonner === "function") abonner("compte:vue", "classes", e => {
  if (e.args[0] !== "connecte" || !cp) return;
  clCompte();
  const avant = [cp.classe, cp.groupes].join();
  clListeCharger().then(() => {
    if (!cp || [cp.classe, cp.groupes].join() === avant) return;
    if (typeof cpEcran !== "undefined" && cpEcran === "connecte" && typeof cpVueOuverte === "function" && cpVueOuverte()) cpVue("connecte");
  });
});
/* Le lot arrive : les lignes du menu et la liste, pour un membre connecte. */
clLignes();
if (cp) clListeCharger();
