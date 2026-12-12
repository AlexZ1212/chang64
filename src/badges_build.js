/* Badges illustres (2026-11-15) : preparation par build_site.js.
   - code()   : badges.js avec la liste des identifiants et familles injectee ;
   - ecrire() : data/badges-medailles.json (metal + symbole SVG) et
                data/badges-<langue>.json ({id: [nom, condition, anecdote]},
                plus _ui : libelles de la collection et noms des familles).
   Le francais vient de badges-catalogue.js (source unique) ; les autres
   langues de badges-textes/<code>.json. Une langue incomplete retombe, badge
   par badge, sur l'anglais : le build le signale sans s'arreter. */
const fs = require("fs"), path = require("path");
const CATALOGUE = require("./badges-catalogue.js");
const { CODES, PAR_CODE } = require("./langues/registre.js");
const DOSSIER = path.join(__dirname, "badges-textes");

function lireLangue(code) {
  const f = path.join(DOSSIER, code + ".json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
}
/* Le menu (menu.js, 2026-11-15) suit les badges dans le meme script : il
   s'en sert pour sa grille et ses statistiques. */
/* Une entree marquee « attend » (2026-11-30 : « tournois ») annonce une
   fonction livree mais encore fermee par un interrupteur du serveur : elle
   n'est pas publiee. Le jour ou la fonction ouvre, retirer ce champ. */
const NOUVEAUTES = JSON.parse(fs.readFileSync(path.join(__dirname, "nouveautes.json"), "utf8"))
  .filter(n => !n.attend)
  .sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
const COMPTE_SLUGS = JSON.parse(fs.readFileSync(path.join(__dirname, "compte-pages.json"), "utf8"));
const COMPTE_PAGES = Object.fromEntries(CODES.map(c => [c, "/" + PAR_CODE[c].dirs.learn + "/" + (COMPTE_SLUGS[c] || COMPTE_SLUGS.en)]));
/* Ordre des familles dans la collection (2026-11-28, choix d'Alexandre :
   « Par importance ») : ce qu'un debutant fait d'abord, puis le jeu, puis le
   reste, les curiosites, et le Makruk, accessoire, en dernier. Dans une
   famille, l'ordre du catalogue. Une famille absente de la liste ferait
   echouer le build. */
const ORDRE_FAMILLES = ["apprendre", "debut", "resolus", "serie", "ordinateur", "classement", "themes", "erreurs", "du_jour",
  "finales", "ouvertures", "lecons", "ami", "membres", "parties_membres", "tournois", "ligues", "defis", "sprint", "coordonnees",
  "jours", "semaine", "saisons", "jours_speciaux", "exploits", "makruk"];
function listeOrdonnee() {
  const rang = f => { const i = ORDRE_FAMILLES.indexOf(f); if (i < 0) throw new Error("Famille de badges sans rang : " + f); return i; };
  return CATALOGUE.map((b, i) => [b[0], b[1], i]).sort((a, b) => rang(a[1]) - rang(b[1]) || a[2] - b[2]).map(([id, f]) => [id, f]);
}
/* Le lot colle apres ui3.js, morceau par morceau et dans l'ordre de chargement
   (2026-11-28) : [nom, source]. Depuis que le programme sort de la page,
   build_site.js regroupe ces morceaux en fichiers a part. L'ordre reste
   celui-ci : il fait encore partie du comportement, par les fonctions
   qu'un morceau remplace apres un autre (tests/cliquet_enveloppes.json en
   tient le compte). setMode et finishPuzzle n'en dependent plus depuis
   l'aiguillage central (aiguillage.js, 2026-11-28) : l'ordre de leurs
   abonnes est ecrit dans AIG_ORDRE. */
function morceaux() {
  const liste = listeOrdonnee();
  return [
    ["badges", fs.readFileSync(path.join(__dirname, "badges.js"), "utf8").replace("__BADGES_LISTE__", JSON.stringify(liste))],
    ["menu", fs.readFileSync(path.join(__dirname, "menu.js"), "utf8").replace("__NOUVEAUTES_NOMBRE__", String(NOUVEAUTES.length))],
    ["objectif", fs.readFileSync(path.join(__dirname, "objectif.js"), "utf8")],
    ["defis", fs.readFileSync(path.join(__dirname, "defis.js"), "utf8")],
    ["sprint", fs.readFileSync(path.join(__dirname, "sprint.js"), "utf8")],   /* Chang Sprint, l'apparence (2026-12-02) */
    ["coord_bandeau", fs.readFileSync(path.join(__dirname, "coord_bandeau.js"), "utf8")],   /* Coordonnees, le bandeau du Sprint (2026-12-09) */
    ["bilan", fs.readFileSync(path.join(__dirname, "bilan.js"), "utf8").replace("__ELEPHANT_SIGNE__", fs.readFileSync(path.join(__dirname, "ds/signe.svg"), "utf8").match(/ d="([^"]+)"/)[1])],
    ["duel", fs.readFileSync(path.join(__dirname, "duel.js"), "utf8").replace("__ELEPHANT_SIGNE__", fs.readFileSync(path.join(__dirname, "ds/signe.svg"), "utf8").match(/ d="([^"]+)"/)[1])],
    /* Duel de Sprint et de Coordonnees (2026-12-12), apres le duel d'exercices dont il reprend la fenetre. */
    ["duel_jeux", fs.readFileSync(path.join(__dirname, "duel_jeux.js"), "utf8")],
    ["themes", fs.readFileSync(path.join(__dirname, "themes.js"), "utf8")],
    ["webapp", fs.readFileSync(path.join(__dirname, "webapp.js"), "utf8")],
    /* Finales a jouer jusqu'au bout (2026-12-06) : Resoudre > Finales, textes dans data/finales-<langue>.json. */
    ["finales_jouables", fs.readFileSync(path.join(__dirname, "finales_jouables.js"), "utf8").replace("__FJ_TOTAL__", String(require("./finales_jouables_build.js").total()))],
    /* Provision hors ligne (2026-12-05) : exercices et textes d'Apprendre ranges d'avance. */
    ["provision", fs.readFileSync(path.join(__dirname, "provision.js"), "utf8")],
    /* Resultats d'exercices envoyes en un lot a la sortie (2026-11-29, lot 5A). */
    ["resultats_lot", fs.readFileSync(path.join(__dirname, "resultats_lot.js"), "utf8")],
    /* Compte (2026-11-16) : l'adresse de la page "Ton compte" par langue. */
    ["compte", fs.readFileSync(path.join(__dirname, "compte.js"), "utf8").replace("__COMPTE_PAGES__", JSON.stringify(COMPTE_PAGES))],
    /* Elo du joueur contre l'ordinateur (2026-11-21). */
    ["elo", fs.readFileSync(path.join(__dirname, "elo.js"), "utf8")],
    /* Partie en direct (2026-11-19) : le fil, puis l'ecran. Le fil sert aussi
       aux tests dans node, d'ou son export final, sans effet dans une page. */
    ["direct", fs.readFileSync(path.join(__dirname, "direct.js"), "utf8")],
    ["direct_ecran", fs.readFileSync(path.join(__dirname, "direct_ecran.js"), "utf8")],
    /* Parties par correspondance (2026-11-21) : la liste et la pastille. */
    ["corr", fs.readFileSync(path.join(__dirname, "corr.js"), "utf8")],
    /* Notifications de la correspondance (2026-11-28) : l'interrupteur et la carte. */
    ["notifs", fs.readFileSync(path.join(__dirname, "notifs.js"), "utf8")],
    ["rappel_jour", fs.readFileSync(path.join(__dirname, "rappel_jour.js"), "utf8")],
    ["notifs_reglages", fs.readFileSync(path.join(__dirname, "notifs_reglages.js"), "utf8")],
    /* Le rythme des invitations (2026-11-29, lot 5A) : apres direct_ecran et corr. */
    ["guet", fs.readFileSync(path.join(__dirname, "guet.js"), "utf8")],
    /* Coups prepares a l'avance et fleches au clic droit (2026-11-21). */
    ["premove", fs.readFileSync(path.join(__dirname, "premove.js"), "utf8")],
    /* Badges des parties entre membres et des nouvelles fonctions (2026-11-22). */
    ["badges_membres", fs.readFileSync(path.join(__dirname, "badges_membres.js"), "utf8")],
    /* Le coach de relecture (coach.js, 2026-11-22) n'est plus ici depuis le
       2026-11-29 : il forme avec pourquoi.js le lot « coach », charge a la
       demande (lots_build.js, lots.js). */
    /* Onglet Jouer et pictogrammes des cartes (2026-11-19). */
    ["pictos", require("./pictos_build.js").pictosSource()],
    ["jouer", fs.readFileSync(path.join(__dirname, "jouer.js"), "utf8")],
    /* Tournois du week-end (2026-11-30) : la porte d'entree ; le reste est le lot « tournoi ». */
    ["tournoi", fs.readFileSync(path.join(__dirname, "tournoi.js"), "utf8")],
    /* Onglet Apprendre : chemin de chapitres, test de placement (2026-11-22). */
    ["apprendre", fs.readFileSync(path.join(__dirname, "apprendre.js"), "utf8").replace("__CHEMIN_PLAN__", require("./chemin_build.js").plan())
      .replace("__CHEMIN_TEST__", String(require("./chemin_build.js").positionsTest()))],
    /* Les sections du chemin (2026-12-01) : titres, repli des sections finies. */
    ["chemin_sections", fs.readFileSync(path.join(__dirname, "chemin_sections.js"), "utf8")],
    /* Les autres coups releves au milieu d'une suite (Combinaisons, 2026-12-05). */
    ["chemin_aussi", fs.readFileSync(path.join(__dirname, "chemin_aussi.js"), "utf8")],
    /* « Tes parties » dans Analyser, et le raccourci de Jouer (2026-11-29). */
    ["parties", fs.readFileSync(path.join(__dirname, "parties.js"), "utf8")],
    /* « Tes erreurs a revoir » dans Analyser (2026-12-02). */
    ["analyser_erreurs", fs.readFileSync(path.join(__dirname, "analyser_erreurs.js"), "utf8")],
    /* Entraineur d'ouvertures (2026-12-06) : la porte d'entree ; l'ecran est le lot « ouvertures ». */
    ["ouvertures", fs.readFileSync(path.join(__dirname, "ouvertures.js"), "utf8").replace("__OUV_LIGNES__", require("./entraineur_build.js").compte())],
    /* Signaler un exercice une fois fini (2026-11-24). */
    ["signaler", fs.readFileSync(path.join(__dirname, "signaler.js"), "utf8")],
    /* Bouton Retour du navigateur et repere de la partie en cours (2026-11-21). */
    ["navigation", fs.readFileSync(path.join(__dirname, "navigation.js"), "utf8")],
    /* Reglages rapides pendant une partie (2026-11-21). */
    ["reglages_rapides", fs.readFileSync(path.join(__dirname, "reglages_rapides.js"), "utf8")],
    /* Jouer sans voir l'echiquier, au clavier et au lecteur d'ecran (2026-12-06). */
    ["sansvoir", fs.readFileSync(path.join(__dirname, "sansvoir.js"), "utf8")]
  ];
}
function code() { return morceaux().map(m => m[1]).join("\n"); }
/* Conditions qui citent un nom deja traduit ailleurs dans le site (motif,
   niveau, finale, etape de Je debute) : elles sont recomposees ici a partir
   du dictionnaire de la langue, pour reprendre exactement les memes mots que
   le reste de l'interface. Gabarits dans _ui (cond:*), anglais par defaut. */
const MOTIFS = { winning_capture: "Winning capture", double_attack: "Double attack", skewer: "Skewer",
  mate_in_two: "Mate in two", winning_move: "Winning move", knight_fork: "Knight fork", mate_in_one: "Mate in one",
  back_rank_mate: "Back-rank mate", pin: "Pin", pawn_fork: "Pawn fork", deflection: "Deflection",
  quiet_move: "Quiet move", mate_in_three: "Mate in three" };
/* jeu_niv<botLevel> : 6 est « Tout doux » (2026-11-28). */
const NIVEAUX = { 1: "Beginner", 2: "Casual", 3: "Solid", 4: "Tough", 6: "Gentle" }, NIVEAUX_MK = { mk_facile: "Easy", mk_moyen: "Medium", mk_difficile: "Hard" };
const FINALES = { eg_kq: "Queen vs King", eg_kr: "Rook vs King", eg_krr: "Two rooks vs King", eg_kbn: "Bishop and knight", eg_kp: "King and pawn" };
const ETAPES = ["How the pieces move", "Taking a piece", "Checkmate", "Back-rank mate", "The fork", "The pin", "Your first game"];
const GABARITS = { "cond:theme": "{theme}: {n}", "cond:niveau": "Win at {niveau} level", "cond:mk": "Makruk win, {niveau} level",
  "cond:eg": "{finale} endgame won", "cond:etape": "Step {n}: {titre}", "cond:fete": "Play on {date}", "cond:ligue": "Reach the {ligue} league",
  "cond:chapitre": "Finish the lessons of chapter {n}: {titre}" };
/* Ligues (2026-11-22) : le nom de la ligue est celui de l'ecran « Ma ligue » (CPL, compte_ecrans.js). */
const LIGUES = { ligue_tour: "Rook", ligue_dame: "Queen" };
function dictionnaire(code) {
  if (code === "en") return {};
  try { return require("./langues/" + code + "/app.js"); } catch (e) { return {}; }
}
function conditions(code, t) {
  const D = dictionnaire(code), tr = k => (typeof D[k] === "string" ? D[k] : k);
  /* Chemin d'Apprendre (2026-11-23) : le badge ch_<chapitre> cite le titre du
     chapitre tel qu'il est ecrit dans le chemin (chemin/<chapitre>.json). */
  const chapitres = require("./chemin_build.js").titres(code);
  const g = k => (t._ui && t._ui[k]) || GABARITS[k];
  const f = (gab, v) => Object.keys(v).reduce((s, k) => s.split("{" + k + "}").join(v[k]), gab);
  for (const b of CATALOGUE) {
    const id = b[0], e = t[id]; if (!e) continue;
    let r;
    if ((r = id.match(/^theme_([a-z_]+?)(?:_(10|100))?$/))) e[1] = f(g("cond:theme"), { theme: tr(MOTIFS[r[1]]), n: r[2] || "25" });
    else if ((r = id.match(/^jeu_niv(\d)$/))) e[1] = f(g("cond:niveau"), { niveau: tr(NIVEAUX[r[1]]) });
    else if (NIVEAUX_MK[id]) e[1] = f(g("cond:mk"), { niveau: tr(NIVEAUX_MK[id]) });
    else if (FINALES[id]) e[1] = f(g("cond:eg"), { finale: tr(FINALES[id]) });
    else if ((r = id.match(/^debut_(\d)$/))) e[1] = f(g("cond:etape"), { n: r[1], titre: tr(ETAPES[r[1] - 1]) });
    else if (LIGUES[id]) e[1] = f(g("cond:ligue"), { ligue: tr(LIGUES[id]) });
    else if ((r = id.match(/^ch_([a-z0-9]+)$/))) {
      const ch = chapitres.find(c => c.id === r[1]);
      if (!ch) throw new Error("Badge " + id + " : aucun chapitre « " + r[1] + " » dans chemin/plan.json");
      e[1] = f(g("cond:chapitre"), { n: String(ch.n), titre: ch.titre });
    }
    /* Jour special sans condition ecrite : la date, au format de la langue
       ("6 janvier", "6. Januar", "6 января"). */
    else if ((r = id.match(/^fete_(\d\d)(\d\d)$/)) && !e[1]) {
      const loc = code === "en" ? "en-GB" : (PAR_CODE[code] && PAR_CODE[code].intl) || "en-GB";
      const date = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, +r[1] - 1, +r[2])));
      e[1] = f(g("cond:fete"), { date });
    }
  }
  return t;
}
function textes(code) {
  const propre = lireLangue(code);
  if (code === "fr") for (const b of CATALOGUE) propre[b[0]] = [b[3], b[2], b[5]];
  return conditions(code, propre);
}
function ecrire(OUT) {
  fs.mkdirSync(OUT + "/data", { recursive: true });
  fs.copyFileSync(path.join(__dirname, "badges-medailles.json"), OUT + "/data/badges-medailles.json");
  /* Ponctuation haute en francais (2026-11-21, regle d Alexandre) : espace
     insecable avant « : ; ! ? » » et apres « « », comme lier() dans i18n.js :
     ces textes ne passent pas par t(). */
  const ponct = (c, x) => c !== "fr" ? x : typeof x === "string" ? x.replace(/ ([:;!?»])/g, " $1").replace(/« /g, "« ") :
    Array.isArray(x) ? x.map(y => ponct(c, y)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, ponct(c, y)])) : x;
  /* Chemin d'apprentissage : data/chemin-<langue>.json (chemin_build.js),
     avec la meme ponctuation francaise que les badges. */
  require("./chemin_build.js").ecrire(OUT, (c, x) => ponct(c, x));
  /* Finales a jouer jusqu'au bout (2026-12-06) : data/finales-<langue>.json, meme ponctuation. */
  require("./finales_jouables_build.js").ecrire(OUT, (c, x) => ponct(c, x));
  /* Entraineur d'ouvertures : data/entraineur-<langue>.json (entraineur_build.js). */
  require("./entraineur_build.js").ecrire(OUT, (c, x) => ponct(c, x));
  const en = textes("en"), manques = [];
  for (const c of CODES) {
    const t = c === "en" ? en : textes(c), sortie = { _ui: Object.assign({}, en._ui || {}, t._ui || {}) };
    let absents = 0;
    for (const b of CATALOGUE) {
      const v = t[b[0]] || en[b[0]];
      if (!t[b[0]]) absents++;
      sortie[b[0]] = v || [b[3], b[2], b[5]];
    }
    if (absents) manques.push(c + " (" + absents + ")");
    fs.writeFileSync(OUT + "/data/badges-" + c + ".json", JSON.stringify(ponct(c, sortie)));
  }
  /* Nouveautes du menu, de la plus recente a la plus ancienne, par langue
     (repli sur l'anglais). */
  for (const c of CODES) fs.writeFileSync(OUT + "/data/nouveautes-" + c + ".json",
    JSON.stringify(ponct(c, NOUVEAUTES.map(n => { const v = n[c] || n.en; return { d: n.d, t: v[0], x: v[1] }; }))));
  console.log("Badges illustres  : " + CATALOGUE.length + " badges, " + CODES.length + " langues" +
    (manques.length ? " ; textes manquants : " + manques.join(", ") : ", textes complets"));
}
module.exports = { code, morceaux, ecrire, listeOrdonnee, ORDRE_FAMILLES };
