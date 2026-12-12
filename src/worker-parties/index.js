/* chang64 - parties en direct entre deux membres (2026-11-19)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Un Worker a part du projet Pages, parce qu'un projet Pages ne peut pas
 * definir de Durable Object. Il n'a AUCUNE adresse workers.dev : il n'est
 * servi que par la route chang64.com/api/partie/* (voir wrangler.toml), donc
 * sous le meme domaine que le site, et il recoit le cookie de session du
 * compte (Path=/api/).
 *
 * Routes :
 *   POST /api/partie/creer   {cad: numero dans CADENCES, adv?: pseudo}  ->  {id}
 *        (20 creations par heure et par membre, sinon 429 « trop »)
 *   GET  /api/partie/ws?id=  (WebSocket)                  la partie elle-meme
 *   GET  /api/partie/invitations                          ->  {liste:[{id, p, cad, coul, cree}]}
 *   POST /api/partie/refuser {id}                         l'invite decline ; celui qui
 *        a invite le voit (fin "refusee"), sans autre detail
 *
 * Par correspondance (2026-11-21) : cadences 6, 7 et 8 = 1, 3 ou 7 jours PAR
 * COUP. Meme objet, memes messages, meme ecran ; seules changent les durees
 * (voir echeance()) et la facon de compter le temps (le delai repart a
 * chaque coup). L'objet dort des jours entiers : son alarme le reveille a
 * l'echeance, que quelqu'un soit la ou non. Une table de la base du site,
 * correspondances (compte-schema.sql), tient l'annuaire de ces parties :
 * c'est elle qui donne a un membre la liste de ses parties et lui dit quand
 * c'est a lui de jouer. L'objet reste seul juge ; la table le suit (suivre()).
 *   POST /api/partie/creer {cad: 6|7|8, adv: pseudo}      invitation, valable 7 jours
 *   POST /api/partie/chercher {cad: 6|7|8}                adversaire au hasard : rejoint
 *        une recherche ouverte, sinon en ouvre une (7 jours)
 *   POST /api/partie/accepter {id}                        l'invite s'assoit
 *   POST /api/partie/retirer {id}                         le createur retire son invitation
 *        ou sa recherche, tant que personne n'est venu
 *   GET  /api/partie/invitations                          rend aussi corr:[...], les
 *        parties par correspondance du membre (voir corrListe)
 *   10 parties par correspondance en cours au plus par membre (erreur « plein »).
 *   Une fois par heure, balayer() retire des parties tout ce qui reste d'un
 *   compte supprime et reveille une partie dont l'alarme n'aurait pas sonne.
 *
 * Inviter un membre par son pseudo (adv) lui reserve la partie et pose une
 * ligne dans la table invitations de la base du site (compte-schema.sql),
 * gardee 30 minutes au plus : c'est ce que sa page vient lire. Elle part des
 * qu'il rejoint ou refuse. Le code tolere l'absence de la table.
 *
 * Un objet Partie par partie. Il verifie chaque coup avec le moteur du site
 * (src/engine.js), tient la pendule, et dort entre deux messages (API
 * d'hibernation des WebSockets) : seul le temps de traitement compte.
 *
 * Economie des ecritures (100 000 lignes par jour en offre gratuite) :
 * - tout l'etat tient dans UNE ligne, reecrite a chaque coup ;
 * - l'alarme n'est reposee que si elle doit sonner plus TOT que prevu ; une
 *   alarme qui sonne trop tot se repose toute seule. Une partie coute ainsi
 *   une ligne par coup et une poignee d'alarmes, au lieu de deux par coup.
 *
 * Notifications (2026-11-28, notifs.js) : un membre peut demander a etre
 * prevenu sur son appareil quand c'est a lui de jouer par correspondance.
 *   POST /api/partie/notifs {abonner: {...}} ou {retirer: adresse}
 *   GET  /api/partie/invitations rend aussi push: la cle publique du site,
 *        quand les notifications sont en place (sinon le champ manque et la
 *        page ne propose rien).
 *   L'objet envoie « a toi de jouer » et « partie terminee » (avis), le
 *   balayage de chaque heure les rappels et ce qui a attendu la fin de la nuit.
 *
 * Tournois du week-end (2026-11-30, arene.js) :
 *   GET  /api/partie/tournoi            la carte du prochain tournoi
 *   GET  /api/partie/tournoi-ws?id=     (WebSocket) entrer dans l'arene
 *   L'arene est un objet « arene-<id> » ; elle cree elle-meme ses parties
 *   (deux joueurs deja assis, champ ar), qui la previennent a leur fin.
 *   Dans une partie de tournoi : premier coup en 30 secondes sinon defaite
 *   (fin "absence"), abandonner est toujours une defaite, pas de revanche.
 * Tournoi de classe (2026-12, arene.js) : la meme arene, pour une classe.
 *   GET  /api/partie/tournoi-classe[?id=]   ouvert ou non ; ou en est ce tournoi
 *   POST /api/partie/tournoi-classe         {g, quand, cad, duree} -> {id, debut, fin}
 *   POST /api/partie/tournoi-classe-fin     {id} -> {ok, fait}
 *   Rien ne change dans une partie : c'est une partie de tournoi.
 *
 * Parties gardees 30 jours (2026-12-03, decision d'Alexandre : design/triche/) :
 *   a la fin d'une partie classee en direct, UNE ligne dans la table
 *   parties_gardees (les coups, le temps de chaque coup, les deux joueurs, le
 *   resultat), pour verifier plus tard, hors du serveur, que personne ne se
 *   fait aider par un programme. Voir garder(). Jamais la correspondance,
 *   jamais un eleve d'une Classe. Effacee au bout de 30 jours par le passage
 *   de chaque heure, et avec le compte de l'un des deux (serveur du compte).
 *   Rien ici ne juge ni ne punit ; sans la table, rien n'est garde.
 *
 * Messages recus (JSON) : {t:"coup", c:"e2e4"} {t:"abandon"} {t:"nulle"}
 *   {t:"nulle-non"} {t:"revanche"} {t:"revanche-non"} {t:"loin"} {t:"la"} (la page est cachee, ou
 *   revenue : sert seulement a savoir s'il faut prevenir) ; le texte "ping" recoit "pong" sans
 *   reveiller l'objet.
 * Message envoye : {t:"etat", ...} a chaque changement (voir vue()), ou
 *   {t:"erreur", e:"limite"|"coup"}.
 */
import moteur from "../engine.js";
import { prevenir, rattraper, cleSiPret, notifsEcrire, jourPresent, sorteDefi, defisPresent } from "./notifs.js";
/* Classes (2026-11-30) : qui est protege, qui compte comme un ami. Les memes
   regles que le serveur du compte, lues dans le meme fichier. */
import { protege, lies, horsDeSaClasse } from "../functions/api/groupe/regles.js";
/* Parties gardees (2026-12-03) : la sorte « Classe », pour ne rien garder d'un eleve. */
import { SORTE_CLASSE } from "../functions/api/groupe/regles.js";
/* Tournois du week-end (2026-11-30) : l'arene vit dans un fichier a part. Ici,
   seulement ce qu'une partie de tournoi a de particulier (cherchez « p.ar »). */
import { Arene, areneRepondre, nomArene, PREMIER_COUP_TOURNOI, ouvertA } from "./arene.js";
/* Rappel des tournois (2026-12-01) : a 16 h 50 a Paris, l'entree ouvre (rappels.js). */
import { rappelsLancer, rappelsDebut, rappelsEnCours, rappelsAlarme, CRONS_RAPPEL } from "./rappels.js";
/* Rappel de l'exercice du jour (2026-12-06) : a 19 h a l'heure de l'appareil, s'il n'est pas fait (jour.js). */
import { jourLancer, jourDebut, jourEnCours, jourAlarme } from "./jour.js";
const { Game, pType, pColor, K } = moteur;

const COOKIE = "__Secure-c64";
const JOUR = 864e5;
const DUREE_JETON = 180 * JOUR;          /* comme le serveur du compte */
/* Secondes + secondes par coup. Les trois premieres sont les cadences rapides
   d'origine ; les classiques (2026-11-21) s'ajoutent A LA SUITE : le numero
   d'une cadence voyage dans les liens et les invitations, il ne doit jamais
   changer. */
const CADENCES = [[600, 0], [300, 3], [900, 10], [1800, 0], [1800, 20], [3600, 0],
  /* Correspondance (2026-11-21) : un delai PAR COUP, en secondes (1, 3, 7 jours). */
  [86400, 0], [259200, 0], [604800, 0],
  /* Blitz (2026-11-21, decision d'Alexandre : 3+2 seulement, jamais sans
     increment, qui absorbe le temps de trajet des coups). A la suite, numero 9. */
  [180, 2],
  /* Rapide 10+5 (2026-11-22, decision d'Alexandre : les cadences entre membres
     suivent celles de l'ordinateur, increment compris). A la suite, numero 10. */
  [600, 5]];
const CORR = 6, CORR_FIN = 8;            /* cadences par correspondance : 6, 7, 8 */
const corr = cad => cad >= CORR && cad <= CORR_FIN;
/* Un Elo entre membres par FAMILLE de cadences (2026-11-21 au soir, decision
   d'Alexandre) : r = Rapide, c = Classique, k = Correspondance, b = Blitz.
   Une lettre par cadence, dans l'ordre de CADENCES : toute nouvelle cadence
   doit y recevoir sa famille. Les colonnes elo et elo_n, les premieres, sont
   restees celles du Rapide. */
/* 2026-11-22 : le 5+3 (numero 1) passe de Rapide a Blitz, comme contre
   l'ordinateur et comme partout ailleurs ; le 10+5 (numero 10) est un Rapide.
   Les Elo deja acquis ne bougent pas : seules les parties a venir comptent
   dans la nouvelle famille. */
const FAMILLES = "rbrccckkkbr";
const ELO_COLONNES = { r: ["elo", "elo_n"], b: ["elo_blitz", "elo_blitz_n"], c: ["elo_classique", "elo_classique_n"], k: ["elo_corr", "elo_corr_n"] };
/* Parties gagnees, nulles, perdues de chaque famille (2026-11-23) : trois
   colonnes par famille, dans l'ordre gagnees, nulles, perdues. Comme pour
   l'Elo, les noms viennent de cette table, jamais de la requete. */
const DIRECT_COLONNES = {
  b: ["direct_b_v", "direct_b_n", "direct_b_d"], r: ["direct_r_v", "direct_r_n", "direct_r_d"],
  c: ["direct_c_v", "direct_c_n", "direct_c_d"], k: ["direct_k_v", "direct_k_n", "direct_k_d"]
};
const famille = cad => FAMILLES[cad] || "r";
/* Une invitation garde aussi la couleur de l'invite, dans la meme colonne que
   la cadence, pour ne pas ajouter de colonne a la table : cad + 16 s'il joue
   les Blancs, cad + 32 s'il joue les Noirs. Une ancienne ligne (sans couleur)
   se lit comme avant. */
const COULEUR_INVITE = { b: 16, n: 32 };
const PREMIER_COUP = 60e3;               /* sinon la partie est annulee */
const GARDE = 30 * 60e3;                 /* attente d'un adversaire, puis d'une revanche */
const CREATIONS_PAR_HEURE = 20;          /* par membre : un script ne vide pas le quota du jour */
const HEURE = 3600e3;
const INVITATIONS_MEME_MEMBRE = 3;       /* en attente, d'un meme membre vers un meme invite */
const SALLE_ATTENTE = 40e3;              /* sans nouvelles d'un membre qui cherche, il sort de la salle */
const INVITATIONS_BOITE = 10;            /* en attente chez un invite */
const CORR_ATTENTE = 7 * JOUR;           /* invitation ou recherche restee sans reponse */
const CORR_GARDE = 14 * JOUR;            /* partie finie gardee, le temps que chacun voie la fin */
const CORR_MAX = 10;                     /* parties par correspondance en cours, par membre */
/* Parties gardees (2026-12-03, voir garder) : pendant 30 jours ; pas en dessous
   de 20 demi-coups (10 coups chacun), dont le controle ne pourrait rien tirer ;
   le temps d'un coup est note en dixiemes de seconde, borne a 99 999. */
const PARTIES_GARDE = 30 * JOUR;
const PARTIES_COUPS_MIN = 20;
const TEMPS_COUP_MAX = 99999;
const ID = /^[a-z2-9]{12}$/;
const ALPHA_ID = "abcdefghjkmnpqrstuvwxyz23456789";   /* sans i, l, o, 0, 1 */

/* ---------- Outils ---------- */
const enc = new TextEncoder();
function b64u(octets) {
  let s = "";
  for (const o of new Uint8Array(octets)) s += String.fromCharCode(o);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(texte) { return b64u(await crypto.subtle.digest("SHA-256", enc.encode(texte))); }
function json(corps, statut) {
  return new Response(JSON.stringify(corps), {
    status: statut || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  });
}
const erreur = (code, statut) => json({ erreur: code }, statut);
function memeOrigine(request, exigee) {
  const o = request.headers.get("Origin");
  if (!o) return !exigee;
  try { return new URL(o).host === new URL(request.url).host; } catch (e) { return false; }
}
function idTirer() {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  let s = "";
  for (const o of a) s += ALPHA_ID[o % ALPHA_ID.length];
  return s;
}
/* Le membre de la session en cours, ou null. Lecture seule : c'est le serveur
   du compte qui fait avancer la date de derniere activite. */
async function sessionLire(request, env, now) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([A-Za-z0-9_-]{43})(?:;|$)"));
  if (!m) return null;
  const c = await env.DB.prepare(
    "SELECT c.id, c.pseudo, j.vu AS jvu, j.hash AS jeton FROM jetons j JOIN comptes c ON c.id = j.compte_id WHERE j.hash = ?1"
  ).bind(await sha256(m[1])).first();
  return c && c.jvu >= now - DUREE_JETON ? c : null;
}
/* Vrai si l'un des deux a bloque l'autre. Sans la table, personne n'est bloque. */
/* Fiche privee (2026-11-24, colonne comptes.prive) : vrai si la cible a une
   fiche privee et ne compte pas le demandeur parmi ses amis. Une base sans la
   colonne : personne n'est prive.
   Classes (2026-11-30, choix d'Alexandre) : les camarades et l'enseignant
   d'un eleve comptent comme ses amis (regles.js, lies) ; un Club ne relie
   personne. */
async function fermePourInconnus(env, cible, demandeur) {
  try {
    const l = await env.DB.prepare("SELECT prive FROM comptes WHERE id = ?1").bind(cible).first();
    if (!l || l.prive !== 1) return false;
  } catch (e) { return false; }
  if (await env.DB.prepare("SELECT 1 AS x FROM amis WHERE compte_id = ?1 AND ami_id = ?2").bind(cible, demandeur).first()) return false;
  return !(await lies(env, cible, demandeur));
}
async function bloques(env, a, b) {
  try {
    return !!(await env.DB.prepare(
      "SELECT 1 AS x FROM blocages WHERE (compte_id = ?1 AND bloque_id = ?2) OR (compte_id = ?2 AND bloque_id = ?1) LIMIT 1"
    ).bind(a, b).first());
  } catch (e) { return false; }
}

/* Niveau d'un membre, pour rapprocher les adversaires tires au hasard : son
   Elo dans la famille de la cadence des qu'il en a un, sinon son Elo Rapide,
   sinon sa note aux exercices. */
async function niveau(env, id, cad) {
  let note = 800;
  try { const c = await env.DB.prepare("SELECT note FROM comptes WHERE id = ?1").bind(id).first(); if (c && c.note > 0) note = c.note; } catch (e) {}
  /* Requete a part : la base peut ne pas encore avoir la colonne. */
  try { const c = await env.DB.prepare("SELECT elo FROM comptes WHERE id = ?1").bind(id).first(); if (c && c.elo > 0) note = c.elo; } catch (e) {}
  const col = ELO_COLONNES[famille(cad)][0];
  if (col !== "elo") { try { const c = await env.DB.prepare("SELECT " + col + " AS f FROM comptes WHERE id = ?1").bind(id).first(); if (c && c.f > 0) note = c.f; } catch (e) {} }
  return note;
}

/* ---------- Correspondance : l'annuaire ---------- */
/* Parties en cours d'un membre (invitations envoyees et recherches comprises). */
async function corrCompte(env, id) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM correspondances WHERE etat < 2 AND (b = ?1 OR n = ?1)").bind(id).first();
  return r ? r.n : 0;
}
/* Les parties par correspondance d'un membre, pour sa liste et sa pastille :
     s : "invite" (on m'invite), "envoyee" (j'attends sa reponse), "cherche"
         (j'attends un adversaire au hasard), "jeu", "fin" (finie, pas encore vue)
     adv : pseudo de l'autre (null tant qu'il n'y a personne), cad, coul : ma couleur,
     atoi : c'est a moi de jouer, ech : date limite, r : win | loss | draw |
     annulee | refus (quand s vaut "fin"), h : l'heure du serveur.
   Une ligne en retard sur son echeance fait reveiller sa partie, qui se remet
   d'accord avec l'annuaire (l'alarme l'aurait fait ; ceinture et bretelles). */
async function corrListe(env, moi, now, objet) {
  const lire = async () => (await env.DB.prepare(
    "SELECT x.partie AS id, x.b, x.n, x.pour, x.cad, x.etat, x.trait, x.echeance AS ech, x.res, x.vu, cb.pseudo AS pb, cn.pseudo AS pn, cp.pseudo AS pp " +
    "FROM correspondances x LEFT JOIN comptes cb ON cb.id = x.b LEFT JOIN comptes cn ON cn.id = x.n LEFT JOIN comptes cp ON cp.id = x.pour " +
    "WHERE x.b = ?1 OR x.n = ?1 OR (x.pour = ?1 AND x.etat = 0) ORDER BY x.echeance LIMIT 40"
  ).bind(moi).all()).results || [];
  let l;
  try { l = await lire(); } catch (e) { return []; }
  /* Rattrapage : echeance depassee, ou adversaire dont le compte a disparu
     (le balayage de chaque heure l'aurait fait aussi : voir balayer). */
  let reveils = 0;
  for (const x of l) {
    if (reveils >= 4) break;
    const adv = x.b === moi ? x.n : x.b, parti = x.etat >= 1 && adv && !(x.b === moi ? x.pn : x.pb);
    if (!(x.etat < 2 && x.ech < now - 5000) && !parti) continue;
    reveils++;
    try {
      const r = await objet(x.id).fetch("https://partie/annuaire?id=" + x.id + (parti ? "&parti=" + adv : ""));
      if (r.status === 404) await env.DB.prepare("DELETE FROM correspondances WHERE partie = ?1").bind(x.id).run();
    } catch (e) {}
  }
  if (reveils) { try { l = await lire(); } catch (e) {} }
  let bloques = null, eleve = null;
  const out = [];
  for (const x of l) {
    const assis = x.b === moi || x.n === moi, coul = x.b === moi ? "b" : x.n === moi ? "n" : x.b ? "n" : "b";
    const o = { id: x.id, cad: x.cad, coul, ech: x.ech, h: now };
    if (!assis) {
      /* Invitation recue : pas celle d'un membre bloque (dans un sens ou dans l'autre). */
      if (x.ech <= now) continue;
      if (!bloques) {
        try { bloques = ((await env.DB.prepare("SELECT bloque_id AS x FROM blocages WHERE compte_id = ?1 UNION SELECT compte_id AS x FROM blocages WHERE bloque_id = ?1").bind(moi).all()).results || []).map(y => y.x); }
        catch (e) { bloques = []; }
      }
      if (bloques.includes(x.b || x.n)) continue;
      /* Eleve d'une Classe : pas celle d'un inconnu non plus (elle attend qu'il sorte de la classe). */
      if (eleve === null) eleve = await protege(env, moi);
      if (eleve && await horsDeSaClasse(env, moi, x.b || x.n)) continue;
      o.s = "invite"; o.adv = x.pb || x.pn || null;
    } else if (x.etat === 0) {
      if (x.ech <= now) continue;
      o.s = x.pour ? "envoyee" : "cherche"; o.adv = x.pp || null;
    } else if (x.etat === 1) {
      o.s = "jeu"; o.adv = (coul === "b" ? x.pn : x.pb) || null; o.atoi = x.trait === moi;
    } else {
      if (x.vu & (coul === "b" ? 1 : 2)) continue;
      o.s = "fin"; o.adv = (coul === "b" ? x.pn : x.pb) || x.pp || null;
      o.r = x.res === "refus" ? "refus" : x.res === "1/2" ? "draw" : !x.res ? "annulee" : (x.res === "1-0") === (coul === "b") ? "win" : "loss";
    }
    out.push(o);
  }
  return out;
}

/* Une fois par heure (declencheur de wrangler.toml), sans attendre qu'un
   joueur revienne : les parties dont un joueur a supprime son compte n'en
   gardent plus rien (la suppression d'un compte doit tout emporter, pseudo
   compris), et celles dont l'echeance est passee sans que leur alarme ait
   sonne sont reveillees. Une lecture de la base par passage, rien d'autre
   quand tout est en ordre. */
async function balayer(env, now) {
  if (!env.DB || !env.PARTIES) return 0;
  const l = (await env.DB.prepare(
    "SELECT x.partie AS id, x.b, x.n, cb.id AS ib, cn.id AS ic FROM correspondances x LEFT JOIN comptes cb ON cb.id = x.b LEFT JOIN comptes cn ON cn.id = x.n " +
    "WHERE (x.etat >= 1 AND ((x.b <> 0 AND cb.id IS NULL) OR (x.n <> 0 AND cn.id IS NULL))) OR (x.etat < 2 AND x.echeance < ?1) LIMIT 25"
  ).bind(now - 60000).all()).results || [];
  for (const x of l) {
    const partis = [x.b && !x.ib ? x.b : 0, x.n && !x.ic ? x.n : 0].filter(Boolean);
    try {
      const r = await env.PARTIES.get(env.PARTIES.idFromName(x.id)).fetch("https://partie/annuaire?id=" + x.id + (partis.length ? "&parti=" + partis.join(",") : ""));
      if (r.status === 404) await env.DB.prepare("DELETE FROM correspondances WHERE partie = ?1").bind(x.id).run();
    } catch (e) {}
  }
  return l.length;
}

/* Parties gardees : ce qui a plus de 30 jours part. Sans la table, rien. */
async function partiesPurger(env, now) {
  if (!env.DB) return;
  try { await env.DB.prepare("DELETE FROM parties_gardees WHERE fin < ?1").bind(now - PARTIES_GARDE).run(); } catch (e) {}
}

/* ---------- Entree du Worker ---------- */
async function repondre(request, env, ctx) {
  /* Un avis part sans retenir la reponse (waitUntil) ; sans lui (essais), on l'attend. */
  const apres = p => (ctx && typeof ctx.waitUntil === "function" ? ctx.waitUntil(p) : p);
  const url = new URL(request.url);
  const route = url.pathname.replace(/^\/api\/partie\/?/, "").replace(/\/$/, "");
  if (!env.DB || !env.PARTIES) return erreur("indisponible", 503);
  const now = Date.now(), m = request.method;
  const objet = id => env.PARTIES.get(env.PARTIES.idFromName(id));

  if (m === "POST" && route === "creer") {
    if (!memeOrigine(request)) return erreur("origine", 403);
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    let d = null;
    try { d = JSON.parse((await request.text()).slice(0, 500)); } catch (e) {}
    if (!d || !CADENCES[d.cad]) return erreur("requete", 400);
    /* Couleur du createur (2026-11-21) : "b" Blancs, "n" Noirs, sinon au
       hasard. Tiree ici, pour que l'invitation puisse dire la sienne a l'invite. */
    if (d.coul !== undefined && d.coul !== "b" && d.coul !== "n" && d.coul !== "h") return erreur("requete", 400);
    const blancs = d.coul === "b" ? true : d.coul === "n" ? false : !!(crypto.getRandomValues(new Uint8Array(1))[0] & 1);
    let adv = null;
    if (d.adv !== undefined) {
      if (typeof d.adv !== "string" || d.adv.length > 40) return erreur("requete", 400);
      adv = await env.DB.prepare("SELECT id, pseudo FROM comptes WHERE pseudo = ?1 COLLATE NOCASE").bind(d.adv).first();
      /* Un membre qui m'a bloque repond comme un pseudo inconnu : il n'est pas denonce. */
      if (!adv || adv.id === s.id || await bloques(env, s.id, adv.id)) return erreur("adversaire", 404);
      /* Fiche privee (2026-11-24) : seuls ses amis l'invitent ; pour les
         autres, il repond comme un pseudo inconnu. */
      if (await fermePourInconnus(env, adv.id, s.id)) return erreur("adversaire", 404);
      /* Eleve d'une Classe (2026-11-30, choix d'Alexandre) : il n'invite que
         ses amis deja faits, ses camarades et son enseignant. Apres le
         controle de la fiche privee, qui reste « pseudo inconnu ». */
      if (await horsDeSaClasse(env, s.id, adv.id)) return erreur("classe", 403);
    }
    /* Le compteur du membre vit dans un objet a son nom ("membre-12"), qui ne
       peut pas se confondre avec une partie (12 signes sans tiret). */
    if ((await objet("membre-" + s.id).fetch("https://partie/quota")).status === 429) return erreur("trop", 429);
    const id = idTirer();
    if (corr(d.cad)) {
      /* Par correspondance : toujours une invitation (l'adversaire au hasard
         passe par « chercher »). L'annuaire remplace la table invitations :
         l'invitation y reste 7 jours, et la ligne suit ensuite la partie. */
      if (!adv) return erreur("requete", 400);
      let pose;
      try {
        if (await corrCompte(env, s.id) >= CORR_MAX) return erreur("plein", 429);
        await env.DB.prepare("DELETE FROM correspondances WHERE echeance < ?1 AND etat <> 1").bind(now - JOUR).run();
        pose = await env.DB.prepare(
          "INSERT INTO correspondances (partie, b, n, pour, cad, etat, trait, echeance, note, cree) SELECT ?1, ?2, ?3, ?4, ?5, 0, 0, ?6, 0, ?7 " +
          "WHERE (SELECT COUNT(*) FROM correspondances WHERE etat = 0 AND pour = ?4 AND (b = ?8 OR n = ?8)) < ?9 AND (SELECT COUNT(*) FROM correspondances WHERE etat = 0 AND pour = ?4) < ?10"
        ).bind(id, blancs ? s.id : 0, blancs ? 0 : s.id, adv.id, d.cad, now + CORR_ATTENTE, now, s.id, INVITATIONS_MEME_MEMBRE, INVITATIONS_BOITE).run();
      } catch (e) { return erreur("indisponible", 503); }   /* sans la table, pas de correspondance */
      if (pose && pose.meta && pose.meta.changes === 0) return erreur("invitations", 429);
    } else if (adv) {
      let pose = null;
      try {
        await env.DB.prepare("DELETE FROM invitations WHERE cree < ?1").bind(now - GARDE).run();
        pose = await env.DB.prepare(
          "INSERT INTO invitations (partie, de, a, cad, cree) SELECT ?1, ?2, ?3, ?4, ?5 " +
          "WHERE (SELECT COUNT(*) FROM invitations WHERE de = ?2 AND a = ?3) < ?6 AND (SELECT COUNT(*) FROM invitations WHERE a = ?3) < ?7"
        ).bind(id, s.id, adv.id, d.cad + COULEUR_INVITE[blancs ? "n" : "b"], now, INVITATIONS_MEME_MEMBRE, INVITATIONS_BOITE).run();
      } catch (e) {}
      /* Sans la table, la partie reste reservee : il suffira d'envoyer le lien. */
      if (pose && pose.meta && pose.meta.changes === 0) return erreur("invitations", 429);
    }
    const r = await objet(id).fetch("https://partie/creer", {
      method: "POST",
      body: JSON.stringify({ id, cad: d.cad, blancs, de: { id: s.id, p: s.pseudo }, pour: adv ? adv.id : null, pourP: adv ? adv.pseudo : null })
    });
    if (!r.ok) {
      if (corr(d.cad)) { try { await env.DB.prepare("DELETE FROM correspondances WHERE partie = ?1").bind(id).run(); } catch (e) {} }
      return erreur("indisponible", 503);
    }
    /* Invitation par correspondance : l'invite est prevenu sur ses appareils,
       une fois toutes les trois heures au plus pour un meme membre qui invite
       (retirer puis renvoyer une invitation ne fait pas sonner en boucle). */
    if (adv && corr(d.cad)) {
      await apres((async () => {
        try {
          if (!(await cleSiPret(env, now))) return;
          if ((await objet("membre-" + s.id).fetch("https://partie/avis-invite?a=" + adv.id)).status !== 204) return;
          await prevenir(env, adv.id, "invite", { adv: s.pseudo, cad: d.cad, partie: id, ech: now + CORR_ATTENTE }, now);
        } catch (e) {}
      })());
    } else if (adv) {
      /* Invitation a une partie en direct (2026-12-12, choix A d'Alexandre) :
         l'invite est prevenu s'il veut les defis et invitations sur son
         appareil. L'avis ne vit que le temps de l'invitation (GARDE) ; un
         meme membre ne fait sonner qu'une fois en dix minutes. */
      await apres((async () => {
        try {
          if (!(await cleSiPret(env, now))) return;
          if ((await objet("membre-" + s.id).fetch("https://partie/avis?k=v" + adv.id + "&m=10")).status !== 204) return;
          await prevenir(env, adv.id, "direct", { adv: s.pseudo, cad: d.cad, partie: id, ech: now + GARDE }, now);
        } catch (e) {}
      })());
    }
    return json(adv ? { id, adv: adv.pseudo } : { id });
  }

  /* Adversaire au hasard (2026-11-19) : une salle d'attente, tenue par un objet
     a part ("salle-attente"). Le premier qui cherche cree une partie ordinaire
     et s'y assoit ; le suivant, a la meme cadence, la rejoint. S'il y a
     plusieurs membres en attente, on prend celui dont le niveau est le plus
     proche. Le navigateur redemande toutes les 15 secondes tant qu'il attend. */
  if (m === "POST" && (route === "chercher" || route === "chercher-fin")) {
    if (!memeOrigine(request)) return erreur("origine", 403);
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    /* Eleve d'une Classe (2026-11-30, choix d'Alexandre) : pas d'adversaire
       au hasard, en direct comme par correspondance. Refuse ici, par le
       serveur, avant la salle d'attente et avant toute ecriture ; en sortir
       (chercher-fin) reste permis. */
    if (route === "chercher" && await protege(env, s.id)) return erreur("protege", 403);
    const salle = objet("salle-attente");
    if (route === "chercher-fin") {
      await salle.fetch("https://partie/salle-fin", { method: "POST", body: JSON.stringify({ j: s.id }) });
      return json({ ok: true });
    }
    let d = null;
    try { d = JSON.parse((await request.text()).slice(0, 200)); } catch (e) {}
    if (!d || !CADENCES[d.cad]) return erreur("requete", 400);
    const note = await niveau(env, s.id, d.cad);
    let exclus = [];
    if (corr(d.cad)) {
      /* Par correspondance, pas de salle d'attente a tenir eveillee : les
         recherches ouvertes sont des lignes de l'annuaire (pour = 0, etat = 0),
         gardees 7 jours. Je rejoins la plus proche de mon niveau ; s'il n'y en
         a pas, j'ouvre la mienne (une seule par cadence). */
      try {
        const ouvertes = (await env.DB.prepare(
          "SELECT x.partie AS id, x.b + x.n AS de FROM correspondances x WHERE x.etat = 0 AND x.pour = 0 AND x.cad = ?1 AND x.b <> ?2 AND x.n <> ?2 AND x.echeance > ?3 " +
          "AND NOT EXISTS (SELECT 1 FROM blocages k WHERE (k.compte_id = ?2 AND k.bloque_id IN (x.b, x.n)) OR (k.bloque_id = ?2 AND k.compte_id IN (x.b, x.n))) " +
          "ORDER BY ABS(x.note - ?4), x.cree LIMIT 3"
        ).bind(d.cad, s.id, now, note).all()).results || [];
        const mienne = await env.DB.prepare("SELECT partie AS id FROM correspondances WHERE etat = 0 AND pour = 0 AND cad = ?1 AND (b = ?2 OR n = ?2) AND echeance > ?3 LIMIT 1").bind(d.cad, s.id, now).first();
        /* Ma propre recherche ne compte pas deux fois : en rejoindre une autre la remplace. */
        if (await corrCompte(env, s.id) - (mienne ? 1 : 0) >= CORR_MAX) return erreur("plein", 429);
        for (const x of ouvertes) {
          /* Une recherche ouverte par un membre devenu eleve d'une Classe
             depuis : personne ne la rejoint (une seule place est prise dans
             une recherche, « de » est donc le compte de celui qui l'a ouverte). */
          if (await protege(env, x.de)) continue;
          const r = await objet(x.id).fetch("https://partie/rejoindre", { method: "POST", body: JSON.stringify({ j: s.id, p: s.pseudo }) });
          if (r.status !== 204) continue;
          if (mienne) { try { await objet(mienne.id).fetch("https://partie/retrait?j=" + s.id); } catch (e) {} }
          return json({ id: x.id, attente: false });
        }
        if (mienne) return json({ id: mienne.id, attente: true });
        if ((await objet("membre-" + s.id).fetch("https://partie/quota")).status === 429) return erreur("trop", 429);
        const id = idTirer(), blancs = !!(crypto.getRandomValues(new Uint8Array(1))[0] & 1);
        await env.DB.prepare("INSERT INTO correspondances (partie, b, n, pour, cad, etat, trait, echeance, note, cree) VALUES (?1, ?2, ?3, 0, ?4, 0, 0, ?5, ?6, ?7)")
          .bind(id, blancs ? s.id : 0, blancs ? 0 : s.id, d.cad, now + CORR_ATTENTE, note, now).run();
        const cree = await objet(id).fetch("https://partie/creer", { method: "POST", body: JSON.stringify({ id, cad: d.cad, blancs, de: { id: s.id, p: s.pseudo }, pour: null, pourP: null }) });
        if (!cree.ok) { await env.DB.prepare("DELETE FROM correspondances WHERE partie = ?1").bind(id).run(); return erreur("indisponible", 503); }
        /* Deux membres qui cherchent au meme instant ouvrent chacun une
           recherche sans se voir : celui dont la ligne est arrivee en second
           rejoint l'autre et retire la sienne. */
        const avant = await env.DB.prepare(
          "SELECT x.partie AS id, x.b + x.n AS de FROM correspondances x WHERE x.etat = 0 AND x.pour = 0 AND x.cad = ?1 AND x.b <> ?2 AND x.n <> ?2 AND x.echeance > ?3 AND x.rowid < (SELECT rowid FROM correspondances WHERE partie = ?4) " +
          "AND NOT EXISTS (SELECT 1 FROM blocages k WHERE (k.compte_id = ?2 AND k.bloque_id IN (x.b, x.n)) OR (k.bloque_id = ?2 AND k.compte_id IN (x.b, x.n))) " +
          "ORDER BY x.rowid LIMIT 1"
        ).bind(d.cad, s.id, now, id).first();
        if (avant && !(await protege(env, avant.de)) && (await objet(avant.id).fetch("https://partie/rejoindre", { method: "POST", body: JSON.stringify({ j: s.id, p: s.pseudo }) })).status === 204) {
          try { await objet(id).fetch("https://partie/retrait?j=" + s.id); } catch (e) {}
          return json({ id: avant.id, attente: false });
        }
        return json({ id, attente: true });
      } catch (e) { return erreur("indisponible", 503); }
    }
    try {
      exclus = ((await env.DB.prepare("SELECT bloque_id AS x FROM blocages WHERE compte_id = ?1 UNION SELECT compte_id AS x FROM blocages WHERE bloque_id = ?1").bind(s.id).all()).results || []).map(x => x.x);
    } catch (e) {}
    const r = await (await salle.fetch("https://partie/salle", { method: "POST", body: JSON.stringify({ cad: d.cad, j: s.id, note, id: idTirer(), exclus }) })).json();
    if (r.neuf) {
      const lacher = () => salle.fetch("https://partie/salle-fin", { method: "POST", body: JSON.stringify({ j: s.id }) });
      if ((await objet("membre-" + s.id).fetch("https://partie/quota")).status === 429) { await lacher(); return erreur("trop", 429); }
      const cree = await objet(r.id).fetch("https://partie/creer", { method: "POST", body: JSON.stringify({ id: r.id, cad: d.cad, de: { id: s.id, p: s.pseudo }, pour: null, pourP: null }) });
      if (!cree.ok) { await lacher(); return erreur("indisponible", 503); }
    }
    return json({ id: r.id, attente: !r.trouve });
  }

  if (m === "GET" && route === "invitations") {
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    let liste = [];
    try {
      liste = (await env.DB.prepare(
        "SELECT i.partie AS id, c.pseudo AS p, i.cad, i.cree, i.de FROM invitations i JOIN comptes c ON c.id = i.de WHERE i.a = ?1 AND i.cree > ?2 " +
        "AND NOT EXISTS (SELECT 1 FROM blocages b WHERE (b.compte_id = i.a AND b.bloque_id = i.de) OR (b.compte_id = i.de AND b.bloque_id = i.a)) " +
        "ORDER BY i.cree DESC LIMIT 5"
      ).bind(s.id, now - GARDE).all()).results || [];
    } catch (e) {}
    /* Eleve d'une Classe (2026-11-30) : une invitation d'un inconnu, arrivee
       avant qu'il n'entre dans la classe, ne lui est pas montree. */
    if (liste.length && await protege(env, s.id)) {
      const gardees = [];
      for (const x of liste) if (!(await horsDeSaClasse(env, s.id, x.de))) gardees.push(x);
      liste = gardees;
    }
    /* La colonne cad porte aussi la couleur de l'invite : on les separe. */
    liste = liste.map(x => ({ id: x.id, p: x.p, cad: x.cad % 16, coul: x.cad >= 32 ? "n" : x.cad >= 16 ? "b" : null, cree: x.cree }));
    /* Dans la meme reponse, pour ne pas doubler les requetes de la page : les
       parties par correspondance du membre (liste et pastille « a toi »). */
    const rep = { liste, corr: await corrListe(env, s.id, now, objet) };
    /* Notifications en place : la cle publique du site, pour l'interrupteur. */
    const cle = await cleSiPret(env, now);
    if (cle) rep.push = cle;
    /* Le rappel de l'exercice du jour peut etre propose (colonne en place). */
    if (cle && await jourPresent(env, now)) rep.pushJour = 1;
    /* Les defis et invitations en direct peuvent etre proposes (2026-12-12). */
    if (cle && await defisPresent(env, now)) rep.pushDefis = 1;
    return json(rep);
  }

  /* Notifications : cet appareil s'abonne, ou se retire (notifs.js). */
  if (m === "POST" && route === "notifs") {
    if (!memeOrigine(request)) return erreur("origine", 403);
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    let d = null;
    try { d = JSON.parse((await request.text()).slice(0, 2000)); } catch (e) {}
    /* Le rappel des tournois (2026-12-01) : rien tant que l interrupteur TOURNOIS est eteint pour ce membre. */
    if (d && typeof d === "object" && d.rappel !== undefined && !ouvertA(env, s.pseudo)) return erreur("ferme", 404);
    /* Avis entre membres (2026-12-12) : la page vient d'envoyer un defi
       (avis "defi") ou de relever celui qu'on lui a lance (avis "defiFini") ;
       le serveur du compte (functions/api/compte, table defis) n'a pas de
       lien vers celui-ci, c'est donc la page qui sonne. Le serveur relit la
       ligne : seul l'auteur annonce son defi et seul le destinataire sa
       reponse, dans les dix minutes. Un meme membre ne fait sonner un autre
       qu'une fois toutes les trois heures, et une reponse une seule fois. */
    if (d && typeof d === "object" && (d.avis === "defi" || d.avis === "defiFini")) {
      if (!Number.isInteger(d.id) || d.id <= 0) return erreur("requete", 400);
      const fini = d.avis === "defiFini";
      let x = null;
      try {
        x = await env.DB.prepare("SELECT id, de, a, exos, cree, repondu, r2 FROM defis WHERE id = ?1 AND " + (fini ? "a" : "de") + " = ?2").bind(d.id, s.id).first();
      } catch (e) {}
      const quand = x ? (fini ? x.repondu : x.cree) : 0;
      if (!x || !quand || now - quand > 10 * 60e3 || (fini ? x.r2 === null : x.r2 !== null)) return erreur("defi", 404);
      const pour = fini ? x.de : x.a;
      apres((async () => {
        try {
          if (!(await cleSiPret(env, now))) return;
          const cle = fini ? "f" + x.id : "d" + pour;
          if ((await objet("membre-" + s.id).fetch("https://partie/avis?k=" + cle + "&m=" + (fini ? 1440 : 180))).status !== 204) return;
          await prevenir(env, pour, d.avis, { adv: s.pseudo, sorte: sorteDefi(x.exos), defi: x.id }, now);
        } catch (e) {}
      })());
      return json({ ok: true });
    }
    const r = await notifsEcrire(env, s, d, now);
    return r.ok ? json({ ok: true }) : erreur(r.erreur, r.statut);
  }

  /* Correspondance : l'invite accepte. Il s'assoit sans ouvrir de fil, la
     partie commence et le delai du premier coup part. */
  if (m === "POST" && (route === "accepter" || route === "retirer")) {
    if (!memeOrigine(request)) return erreur("origine", 403);
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    let d = null;
    try { d = JSON.parse((await request.text()).slice(0, 200)); } catch (e) {}
    if (!d || typeof d.id !== "string" || !ID.test(d.id)) return erreur("requete", 400);
    if (route === "retirer") {
      /* Le createur retire son invitation ou sa recherche, tant que personne n'est venu. */
      const r = await objet(d.id).fetch("https://partie/retrait?j=" + s.id);
      return r.status === 204 ? json({ ok: true }) : erreur("partie", 404);
    }
    /* Eleve d'une Classe : il n'accepte que l'invitation d'un ami, d'un
       camarade ou de son enseignant. Celle d'un inconnu, recue avant d'entrer
       dans la classe, attend qu'il en sorte (ou son echeance). */
    try {
      if (await protege(env, s.id)) {
        const inv = await env.DB.prepare("SELECT b + n AS de FROM correspondances WHERE partie = ?1 AND pour = ?2 AND etat = 0").bind(d.id, s.id).first();
        if (!inv || await horsDeSaClasse(env, s.id, inv.de)) return erreur("classe", 403);
      }
    } catch (e) {}
    try { if (await corrCompte(env, s.id) >= CORR_MAX) return erreur("plein", 429); } catch (e) { return erreur("indisponible", 503); }
    const r = await objet(d.id).fetch("https://partie/rejoindre", { method: "POST", body: JSON.stringify({ j: s.id, p: s.pseudo }) });
    if (r.status === 204) return json({ ok: true, id: d.id });
    return r.status === 404 ? erreur("partie", 404) : erreur("pleine", 403);
  }

  if (m === "POST" && route === "refuser") {
    if (!memeOrigine(request)) return erreur("origine", 403);
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    let d = null;
    try { d = JSON.parse((await request.text()).slice(0, 200)); } catch (e) {}
    if (!d || typeof d.id !== "string" || !ID.test(d.id)) return erreur("requete", 400);
    try { await env.DB.prepare("DELETE FROM invitations WHERE partie = ?1 AND a = ?2").bind(d.id, s.id).run(); } catch (e) {}
    /* Celui qui a invite est prevenu, pour ne pas attendre en vain. La partie
       ne reagit que si elle etait bien reservee a ce membre. */
    try { await objet(d.id).fetch("https://partie/refus?j=" + s.id); } catch (e) {}
    return json({ ok: true });
  }

  if (m === "GET" && route === "ws") {
    if ((request.headers.get("Upgrade") || "").toLowerCase() !== "websocket") return erreur("requete", 426);
    if (!memeOrigine(request, true)) return erreur("origine", 403);
    const id = url.searchParams.get("id") || "";
    if (!ID.test(id)) return erreur("requete", 400);
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    const o = objet(id);
    const siege = await (await o.fetch("https://partie/siege?j=" + s.id)).json();
    if (siege.etat === "absente") return erreur("partie", 404);
    if (siege.etat === "pleine") return erreur("pleine", 403);
    if (siege.etat === "libre") {
      if (await bloques(env, s.id, siege.de)) return erreur("partie", 404);
      /* Par correspondance, s'asseoir compte dans les 10 parties en cours. */
      if (siege.corr) { try { if (await corrCompte(env, s.id) >= CORR_MAX) return erreur("plein", 403); } catch (e) { return erreur("indisponible", 503); } }
      /* L'invite arrive : son invitation a fait son office. */
      if (siege.pour) { try { await env.DB.prepare("DELETE FROM invitations WHERE partie = ?1").bind(id).run(); } catch (e) {} }
    }
    const h = new Headers(request.headers);
    h.set("X-Joueur", String(s.id));
    h.set("X-Pseudo", encodeURIComponent(s.pseudo));
    return o.fetch(new Request("https://partie/ws", { headers: h }));
  }
  /* Tournois du week-end (2026-11-30) : la carte et l'entree dans l'arene (arene.js). */
  /* Tournoi de classe (2026-12) : lancer, annuler ou terminer, ou il en est (arene.js). */
  if (route === "tournoi" || route === "tournoi-ws" || route === "tournoi-classe" || route === "tournoi-classe-fin") return areneRepondre(request, env, url, route, now, { sessionLire, memeOrigine, json, erreur, niveau, objet, idTirer });
  return erreur("inconnu", 404);
}

export default {
  async fetch(request, env, ctx) {
    try { return await repondre(request, env, ctx); }
    catch (e) {
      /* Limite du jour atteinte, ou panne : la partie en direct s'arrete, le
         reste du site (pages statiques, compte) n'en depend pas. */
      return erreur("limite", 503);
    }
  },
  /* Le balayage de chaque heure (voir balayer). */
  async scheduled(evenement, env) {
    /* Le samedi et le dimanche a 14 h 50 et 15 h 50 UTC : le rappel des
       tournois, et rien d'autre (rappels.js choisit le bon des deux passages). */
    if (evenement && CRONS_RAPPEL.includes(evenement.cron)) { await rappelsLancer(env, Date.now()); return; }
    let traitees = 0;
    try { traitees = await balayer(env, Date.now()); } catch (e) {}
    /* Parties gardees (2026-12-03) : effacees au bout de 30 jours. La table est
       rangee par date de fin : seules les lignes a effacer sont lues. */
    await partiesPurger(env, Date.now());
    /* Notifications (2026-11-28) : les rappels et les avis qui ont attendu la
       fin de la nuit, pour ce qui est tombe depuis le passage precedent
       (lu AVANT que le temoin ci-dessous soit reecrit ; une heure sinon). */
    try {
      const now = Date.now();
      let dernier = now - HEURE;
      try { const l = await env.DB.prepare("SELECT dernier FROM balayages WHERE id = 1").first(); if (l && l.dernier > 0) dernier = l.dernier; } catch (e) {}
      await rattraper(env, dernier, now);
    } catch (e) {}
    /* Rappel de l'exercice du jour (2026-12-06) : les appareils chez qui il
       est 19 h, si l'exercice n'est pas fait. Ne leve jamais d'erreur. */
    await jourLancer(env, Date.now());
    /* Temoin (2026-11-22) : l'heure du dernier passage, dans la table
       balayages (une seule ligne). Cloudflare n'affichait aucune execution du
       declencheur : c'est le moyen de savoir s'il tourne. Rien de personnel.
       Une base sans la table ne gene pas le balayage. */
    try {
      await env.DB.prepare("INSERT INTO balayages (id, dernier, traitees) VALUES (1, ?1, ?2) ON CONFLICT(id) DO UPDATE SET dernier = ?1, traitees = ?2")
        .bind(Date.now(), traitees || 0).run();
    } catch (e) {}
  }
};

/* ---------- Une partie ---------- */
const autre = c => (c === "b" ? "n" : "b");
function seulRoi(g, couleur) {
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = g.board[sq];
    if (p && pType(p) !== K && pColor(p) === (couleur === "b" ? 0 : 1)) return false;
  }
  return true;
}

/* Elo entre membres : fonctions pures (testees dans check_elo_membres.js). */
const ELO_DEPART = 800, ELO_DEPART_MIN = 600, ELO_DEPART_MAX = 1400, ELO_PROVISOIRE = 20;
function eloDepart(declare) {
  return Number.isFinite(declare) ? Math.max(ELO_DEPART_MIN, Math.min(ELO_DEPART_MAX, Math.round(declare))) : ELO_DEPART;
}
function eloApres(joueur, adversaire, resultat, parties) {
  const k = parties < ELO_PROVISOIRE ? 40 : 20, attendu = 1 / (1 + Math.pow(10, (adversaire - joueur) / 400));
  return Math.max(100, Math.min(3000, joueur + Math.round(k * (resultat - attendu))));
}

export class Partie {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.aCompter = false;   /* une partie vient de finir avec un resultat */
    this.p = undefined;      /* l'etat, relu apres un sommeil */
    this.jeu = null;         /* la position, rejouee depuis les coups */
    this.ar = null;          /* l'arene, quand cet objet en est une (arene.js) */
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); } catch (e) {}
  }

  async lire() {
    if (this.p === undefined) this.p = (await this.ctx.storage.get("p")) || null;
    return this.p;
  }
  async ecrire() { await this.ctx.storage.put("p", this.p); }
  /* Tournois : cet objet est une arene (nom « arene-<id> »), pas une partie. */
  arene() { return this.ar || (this.ar = new Arene(this.ctx, this.env, { idTirer })); }
  /* Delai du premier coup de chacun : le delai de la partie par
     correspondance, 30 secondes en tournoi, une minute sinon. */
  premierCoup() { return corr(this.p.cad) ? this.delai() : this.p.ar ? PREMIER_COUP_TOURNOI : PREMIER_COUP; }
  /* Partie de tournoi finie : l'arene est prevenue (resultat, motif, Elo des
     deux joueurs une fois compte). Elle ne compte une partie qu'une fois ;
     tant qu'elle n'a pas repondu « recu », la partie rappelle (six fois au
     plus, toutes les dix secondes, par son reveil). */
  async direArene(now) {
    const p = this.p;
    if (!p || !p.ar || p.arDit || p.phase !== "fin") return;
    try {
      const r = await this.env.PARTIES.get(this.env.PARTIES.idFromName(nomArene(p.ar))).fetch("https://partie/arene-resultat", {
        method: "POST",
        body: JSON.stringify({ partie: p.id, r: p.fin.r, m: p.fin.m, coups: p.coups.length, b: p.j.b.id, n: p.j.n.id, elo: p.elo ? { b: p.elo.b.r, n: p.elo.n.r } : null })
      });
      if (r.status === 204) p.arDit = 1;
    } catch (e) {}
    if (!p.arDit) { p.arN = (p.arN || 0) + 1; if (p.arN < 6) await this.planifier(now + 10e3, now); }
    await this.ecrire();
  }
  position() {
    if (!this.jeu) {
      this.jeu = new Game();
      for (const c of this.p.coups) this.jeu.makeMove(this.jeu.moveFromUci(c));
    }
    return this.jeu;
  }
  couleur(compte) {
    const j = this.p.j;
    return j.b && j.b.id === compte ? "b" : j.n && j.n.id === compte ? "n" : null;
  }
  /* L'alarme n'est reposee que si elle doit sonner plus tot. A appeler AVANT
     ecrire() : la date retenue part dans la meme ligne. */
  async planifier(quand, now) {
    const p = this.p;
    if (p.alarme && p.alarme > now && p.alarme <= quand) return;
    p.alarme = quand;
    await this.ctx.storage.setAlarm(quand);
  }
  /* Par correspondance, tout dure plus longtemps : l'attente d'un adversaire
     (7 jours), le premier coup de chacun (le delai de la partie, au lieu d'une
     minute), la partie finie (14 jours, le temps que chacun voie la fin). */
  echeance() {
    const p = this.p, c = corr(p.cad);
    if (p.phase === "attente") return p.cree + (c ? CORR_ATTENTE : GARDE);
    if (p.phase === "debut") return p.maj + this.premierCoup();
    if (p.phase === "jeu") return p.maj + p.t[this.trait()];
    return p.finA + (c ? CORR_GARDE : GARDE);
  }
  delai() { return CADENCES[this.p.cad][0] * 1000; }
  /* Un membre s'assoit a la place libre : par le fil (partie en direct, lien
     ouvert) ou par la route « rejoindre » (correspondance, sans fil). */
  async asseoir(j, pseudo, now) {
    const p = this.p;
    p.j[p.j.b ? "n" : "b"] = { id: j, p: pseudo };
    p.phase = "debut"; p.maj = now;
    await this.planifier(this.echeance(), now);
    await this.ecrire();
  }
  /* Qui a la partie sous les yeux en ce moment : 1 = Blancs, 2 = Noirs. */
  presents() {
    let v = 0;
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === this.sortant || ws.readyState > 1) continue;
      const c = this.couleur((ws.deserializeAttachment() || {}).j);
      if (c) v |= c === "b" ? 1 : 2;
    }
    return v;
  }
  /* Qui regarde vraiment la partie, pour ne pas le deranger par une
     notification : comme presents(), sans les pages cachees (message "loin")
     ni les fils qui ne donnent plus signe de vie (une page envoie "ping"
     toutes les 25 secondes ; un telephone verrouille se tait). */
  attentifs(now) {
    let v = 0;
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === this.sortant || ws.readyState > 1) continue;
      const a = ws.deserializeAttachment() || {};
      if (a.loin) continue;
      if (a.t) {
        let signe = a.t;
        try { const d = this.ctx.getWebSocketAutoResponseTimestamp && this.ctx.getWebSocketAutoResponseTimestamp(ws); if (d && +d > signe) signe = +d; } catch (e) {}
        if (now - signe > 150e3) continue;
      }
      const c = this.couleur(a.j);
      if (c) v |= c === "b" ? 1 : 2;
    }
    return v;
  }
  /* Notifications de la correspondance (notifs.js). genre : "tour" (un coup
     vient d'etre joue), "debut" (l'adversaire vient de s'asseoir), "fin".
     acteur : la couleur de celui qui vient d'agir, jamais prevenu. On ne
     previent pas non plus celui qui a la partie sous les yeux. Jamais
     d'erreur vers la partie ; l'envoi ne retient pas la reponse au joueur. */
  avis(genre, now, acteur) {
    const p = this.p, env = this.env;
    if (!p || !env || !env.DB || !corr(p.cad)) return;
    const enJeu = p.phase === "debut" || p.phase === "jeu";
    if (genre === "fin" ? p.phase !== "fin" || p.fin.m === "refusee" : !enJeu) return;
    const vus = this.attentifs(now), ech = this.echeance();
    const taches = [];
    for (const c of genre === "fin" ? ["b", "n"] : [this.trait()]) {
      const moi = p.j[c], lui = p.j[autre(c)];
      if (c === acteur || !moi || !moi.id || !lui || !lui.p || (vus & (c === "b" ? 1 : 2))) continue;
      taches.push(prevenir(env, moi.id, genre, { adv: lui.p, cad: p.cad, partie: p.id, ech: genre === "fin" ? 0 : ech }, now));
    }
    try { console.log("notif avis", genre, "envois", taches.length, "regardent", vus); } catch (x) {}
    if (!taches.length) return;
    const tout = Promise.all(taches).catch(() => {});
    if (typeof this.ctx.waitUntil === "function") { try { this.ctx.waitUntil(tout); return; } catch (e) {} }
    return tout;
  }
  /* Correspondance : la ligne de l'annuaire suit la partie (qui joue, a qui le
     tour, jusqu'a quand, resultat, qui a vu la fin). Ecrite seulement quand
     elle change ; une ligne disparue est reposee. Un echec de la base ne gene
     pas la partie : la liste se rattrape au coup suivant, ou a la lecture. */
  async suivre(force) {
    const p = this.p, db = this.env && this.env.DB;
    if (!p || !db || !corr(p.cad)) return;
    const enJeu = p.phase === "debut" || p.phase === "jeu", etat = p.phase === "attente" ? 0 : enJeu ? 1 : 2;
    const v = [p.id, p.j.b ? p.j.b.id : 0, p.j.n ? p.j.n.id : 0, p.j.b && p.j.n ? 0 : p.pour || 0, p.cad, etat,
      enJeu ? p.j[this.trait()].id : 0, this.echeance(), p.phase === "fin" ? (p.fin.m === "refusee" ? "refus" : p.fin.r) : "", p.vu || 0, p.cree];
    const sig = v.join("|");
    if (!force && sig === this.suivi) return;
    try {
      await db.prepare(
        "INSERT INTO correspondances (partie, b, n, pour, cad, etat, trait, echeance, res, vu, cree) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11) " +
        "ON CONFLICT(partie) DO UPDATE SET b = ?2, n = ?3, pour = ?4, etat = ?6, trait = ?7, echeance = ?8, res = ?9, vu = ?10"
      ).bind(...v).run();
      this.suivi = sig;
    } catch (e) {}
  }
  /* La partie s'efface : sa ligne de l'annuaire aussi. */
  async effacer() {
    const p = this.p, db = this.env && this.env.DB;
    for (const ws of this.ctx.getWebSockets()) { try { ws.close(1000, "fin"); } catch (e) {} }
    if (p && db && corr(p.cad)) { try { await db.prepare("DELETE FROM correspondances WHERE partie = ?1").bind(p.id).run(); } catch (e) {} }
    await this.ctx.storage.deleteAll();
    this.p = null; this.jeu = null; this.suivi = "";
  }
  trait() { return this.p.coups.length % 2 ? "n" : "b"; }

  nouvelle(now) {
    const p = this.p, base = CADENCES[p.cad][0] * 1000;
    p.coups = []; p.tc = []; p.t = { b: base, n: base }; p.maj = now; p.phase = "debut";
    p.fin = null; p.finA = 0; p.nulle = null; p.nulleA = { b: -1, n: -1 }; p.rev = { b: false, n: false }; p.revNon = null;
    p.elo = null; p.cpt = null; p.vu = 0;
    this.jeu = null;
  }
  finir(r, motif, now) {
    const p = this.p;
    /* La pendule s'arrete a l'instant de la fin : le temps du joueur au trait
       est arrete ici (abandon, nulle par accord). Apres un coup, il l'est deja. */
    if (p.phase === "jeu") { const c = this.trait(); p.t[c] = Math.max(0, p.t[c] - (now - p.maj)); p.maj = now; }
    p.phase = "fin"; p.fin = { r, m: motif }; p.finA = now; p.nulle = null;
    /* Correspondance : celui qui a la partie sous les yeux a vu la fin ; l'autre
       la trouvera dans sa liste jusqu'a ce qu'il l'ouvre. */
    p.vu = this.presents();
    this.aCompter = !!r && p.coups.length >= 2 && !!p.j.b && !!p.j.n;
  }

  /* Victoires, nulles et defaites : comptees ICI, par le serveur, dans la
     table des comptes (colonnes direct_v, direct_n, direct_d), jamais d'apres
     ce qu'un navigateur declare. Une fois par partie finie ; une partie
     annulee ou refusee ne compte pas. Un echec de la base ne gene pas la partie.
     Depuis le 2026-11-23 le meme resultat est aussi range dans la famille de
     la cadence (Blitz, Rapide, Classique, Correspondance : DIRECT_COLONNES),
     dans la MEME ecriture que le total : la somme des familles ne peut pas
     s'ecarter du total pour les parties comptees depuis. Une base qui n'a pas
     encore ces colonnes refuse l'ecriture en entier : on recommence alors
     avec le total seul, comme avant. */
  async compter() {
    if (!this.aCompter) return;
    this.aCompter = false;
    const p = this.p, r = p.fin && p.fin.r, db = this.env && this.env.DB;
    if (!db || !r) return;
    const rang = c => (r === "1/2" ? 1 : (r === "1-0") === (c === "b") ? 0 : 2);
    const col = c => ["direct_v", "direct_n", "direct_d"][rang(c)], colF = c => DIRECT_COLONNES[famille(p.cad)][rang(c)];
    /* D1 annule toute l'ecriture groupee quand une instruction echoue. Sa
       documentation ne dit pas si l'erreur est levee ou rendue dans les
       resultats (success: false) : les deux valent refus. */
    const ecrire = async parFamille => {
      const res = await db.batch(["b", "n"].map(c => db.prepare("UPDATE comptes SET " + col(c) + " = " + col(c) + " + 1" +
        (parFamille ? ", " + colF(c) + " = " + colF(c) + " + 1" : "") + " WHERE id = ?1").bind(p.j[c].id)));
      if (Array.isArray(res) && res.some(x => x && x.success === false)) throw new Error("ecriture refusee");
    };
    try { await ecrire(true); } catch (e) {
      try { await ecrire(false); } catch (e2) {}
    }
    /* Elo entre membres : a part, pour qu'une base sans les colonnes elo
       continue de compter les resultats ci-dessus. La variation est ensuite
       montree aux deux joueurs. */
    let change = false;
    try {
      const elo = await this.compterElo(db, p, r);
      if (elo) { p.elo = elo; change = true; }
    } catch (e) {}
    /* Compteurs de chaque joueur, pour ses badges (2026-11-22) : relus une fois
       les ecritures ci-dessus faites, et envoyes avec l'etat final, chacun ne
       recevant que les siens (vue). A part : une panne ici ne gene ni le
       resultat ni l'Elo. */
    try {
      const cpt = await this.compteurs(db, p);
      if (cpt) { p.cpt = cpt; change = true; }
    } catch (e) {}
    if (change) { try { await this.ecrire(); this.diffuser(Date.now()); } catch (e) {} }
    /* Parties gardees (2026-12-03) : en dernier, une fois les joueurs servis.
       L'ecriture ne retient pas la suite (waitUntil) ; sans lui (essais), on
       l'attend. Jamais d'erreur vers la partie. */
    const garde = this.garder(db, p);
    if (garde) {
      if (typeof this.ctx.waitUntil === "function") { try { this.ctx.waitUntil(garde); return; } catch (e) {} }
      await garde;
    }
  }
  /* Parties gardees 30 jours (2026-12-03, decisions d'Alexandre, QCM de
     design/triche/qcm.md) : la partie classee en direct qui vient de finir est
     ecrite dans la table parties_gardees, en UNE ligne et UNE instruction. Un
     controle la relira plus tard sur le PC d'Alexandre (aucun moteur ne tient
     ici) ; rien n'est juge ni puni par le serveur.
     Ne sont PAS gardees : la correspondance ; une partie sans resultat
     (annulee, refusee) ou trop courte ; une partie dont un joueur est eleve
     d'une Classe (la meme regle que protege(), regles.js : membre d'un groupe
     de sorte 1), ou dont un compte n'existe plus. Ces deux dernieres
     conditions sont verifiees DANS l'instruction qui ecrit : si la base ne
     peut pas repondre (table des classes absente, panne), rien n'est ecrit,
     plutot que de garder la partie d'un eleve.
     Les valeurs sont prises ICI, avant toute attente : une revanche peut
     remettre la partie a zero pendant que l'ecriture est en route.
     Rend la promesse de l'ecriture (jamais rejetee), ou null s'il n'y a rien
     a garder. La meme partie n'est jamais ecrite deux fois (cle fin + partie). */
  garder(db, p) {
    if (!db || !p || corr(p.cad) || p.phase !== "fin" || !p.fin || !p.fin.r || !p.finA) return null;
    if (!Array.isArray(p.coups) || p.coups.length < PARTIES_COUPS_MIN) return null;
    const b = p.j.b && p.j.b.id, n = p.j.n && p.j.n.id;
    if (!b || !n || b === n) return null;
    /* Un temps par coup, sinon rien : une partie commencee avant la mise en
       ligne n'a pas tous les siens. */
    const temps = Array.isArray(p.tc) && p.tc.length === p.coups.length ? p.tc.join(" ") : "";
    let ecriture;
    try {
      ecriture = db.prepare(
        "INSERT OR IGNORE INTO parties_gardees (fin, partie, b, n, cad, res, motif, coups, temps, elo_b, elo_n) " +
        "SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11 " +
        "WHERE (SELECT COUNT(*) FROM comptes WHERE id IN (?3, ?4)) = 2 " +
        "AND NOT EXISTS (SELECT 1 FROM groupes_membres m JOIN groupes g ON g.id = m.groupe_id WHERE m.compte_id IN (?3, ?4) AND g.sorte = ?12)"
      ).bind(p.finA, p.id, b, n, p.cad, p.fin.r, String(p.fin.m || ""), p.coups.join(" "), temps,
        p.elo && p.elo.b ? p.elo.b.r : 0, p.elo && p.elo.n ? p.elo.n.r : 0, SORTE_CLASSE).run();
    } catch (e) { return null; }
    return Promise.resolve(ecriture).then(() => {}, () => {});
  }
  /* Parties gagnees, nulles et perdues (v, n, d) et parties classees par
     famille (f : Blitz, Rapide, Classique, Correspondance) des deux joueurs.
     Le navigateur s'en sert pour donner un badge de palier au bon moment,
     sans rien compter lui-meme. */
  async compteurs(db, p) {
    const ids = { b: p.j.b.id, n: p.j.n.id };
    if (ids.b === ids.n) return null;
    const lire = id => db.prepare("SELECT direct_v AS v, direct_n AS n, direct_d AS d, elo_blitz_n AS fb, elo_n AS fr, elo_classique_n AS fc, elo_corr_n AS fk FROM comptes WHERE id = ?1").bind(id).first();
    const l = { b: await lire(ids.b), n: await lire(ids.n) };
    if (!l.b || !l.n) return null;
    const un = x => ({ v: x.v, n: x.n, d: x.d, f: [x.fb, x.fr, x.fc, x.fk] });
    return { b: un(l.b), n: un(l.n) };
  }
  /* Elo entre membres (2026-11-21, decision d'Alexandre) : toutes les parties
     en direct comptent, entre amis comme au hasard. Formule habituelle :
     attendu = 1 / (1 + 10^((adversaire - joueur) / 400)), K = 40 pendant les
     20 premieres parties du joueur, 20 ensuite. Depart : l'Elo contre
     l'ordinateur que son navigateur a declare, ramene entre 600 et 1400 pour
     qu'une valeur gonflee ne donne pas d'avance ; 800 sinon.
     Rend { b: { d, r }, n: { d, r } } (variation et nouveau classement). */
  async compterElo(db, p, r) {
    const ids = { b: p.j.b.id, n: p.j.n.id };
    if (ids.b === ids.n) return null;
    /* L'Elo de la FAMILLE de la cadence (f, fn). Un joueur qui n'en a pas
       encore part de son Elo Rapide s'il en a un, sinon comme avant de son
       Elo contre l'ordinateur, borne. Les noms de colonnes viennent de la
       table ELO_COLONNES, jamais de la requete. */
    const fam = famille(p.cad), col = ELO_COLONNES[fam];
    const lire = id => db.prepare("SELECT elo, " + col[0] + " AS f, " + col[1] + " AS fn, CASE WHEN elo = 0 AND json_valid(donnees) THEN json_extract(donnees, '$.progress.eloOrdi.r') END AS eo FROM comptes WHERE id = ?1").bind(id).first();
    const l = { b: await lire(ids.b), n: await lire(ids.n) };
    if (!l.b || !l.n) return null;
    const depart = x => x.f > 0 ? x.f : x.elo > 0 ? x.elo : eloDepart(x.eo);
    const avant = { b: depart(l.b), n: depart(l.n) }, sb = r === "1-0" ? 1 : r === "1/2" ? 0.5 : 0;
    const apres = {
      b: eloApres(avant.b, avant.n, sb, l.b.fn),
      n: eloApres(avant.n, avant.b, 1 - sb, l.n.fn)
    };
    await db.batch(["b", "n"].map(c => db.prepare("UPDATE comptes SET " + col[0] + " = ?2, " + col[1] + " = " + col[1] + " + 1 WHERE id = ?1").bind(ids[c], apres[c])));
    return { f: fam, b: { d: apres.b - avant.b, r: apres.b }, n: { d: apres.n - avant.n, r: apres.n } };
  }

  vue(moi, now) {
    const p = this.p, la = { b: false, n: false };
    for (const ws of this.ctx.getWebSockets()) {
      /* Le fil qui se ferme compte deja comme parti : sinon l'adversaire
         n'apprenait le depart qu'au message suivant. */
      if (ws === this.sortant || ws.readyState > 1) continue;
      const c = this.couleur((ws.deserializeAttachment() || {}).j);
      if (c) la[c] = true;
    }
    return {
      t: "etat", id: p.id, n: p.n, cad: CADENCES[p.cad], moi,
      b: p.j.b ? p.j.b.p : null, nr: p.j.n ? p.j.n.p : null,
      coups: p.coups, tb: p.t.b, tn: p.t.n, maj: p.maj, h: now,
      phase: p.phase, fin: p.fin, nulle: p.nulle, rev: p.rev, revNon: p.revNon || null, la,
      /* Partie de tournoi : l'identifiant du tournoi (pas de revanche, retour a l'arene). */
      ar: p.ar || null,
      /* Elo entre membres : la variation de chacun, une fois la partie comptee. */
      elo: p.phase === "fin" && p.elo ? p.elo : null,
      /* Les compteurs de celui qui regarde, pour ses badges (voir compteurs). */
      cpt: p.phase === "fin" && p.cpt && moi ? p.cpt[moi] || null : null,
      inv: p.phase === "attente" || (p.fin && p.fin.m === "refusee") ? p.pourP || null : null
    };
  }
  diffuser(now) {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === this.sortant || ws.readyState > 1) continue;
      const c = this.couleur((ws.deserializeAttachment() || {}).j);
      try { ws.send(JSON.stringify(this.vue(c, now))); } catch (e) {}
    }
  }

  async fetch(request) {
    const url = new URL(request.url), now = Date.now();
    /* Tournois : tout ce qui commence par « /arene- » est pour l'arene (arene.js). */
    if (url.pathname.startsWith("/arene-")) return this.arene().fetch(request, url, now);
    /* Rappel des tournois : cet objet est « rappels-<id> » (rappels.js). */
    if (url.pathname === "/rappels-lancer") return rappelsDebut(this.ctx, this.env, now, url.searchParams.get("id") || "");
    /* Rappel de l'exercice du jour : cet objet est « jour-<heure> » (jour.js). */
    if (url.pathname === "/jour-lancer") return jourDebut(this.ctx, this.env, now, url.searchParams.get("h") || "");
    const p = await this.lire();

    /* Tournois : l'arene cree une partie, ses deux joueurs deja assis. Le
       delai du premier coup part tout de suite. Aucune route du Worker ne
       mene ici : un joueur ne peut pas creer lui-meme une partie de tournoi. */
    if (url.pathname === "/tournoi-creer") {
      if (p) return new Response(null, { status: 409 });
      const d = await request.json();
      this.p = { id: d.id, n: 1, cad: d.cad, de: 0, pour: null, pourP: null, cree: now, j: { b: d.b, n: d.n }, alarme: 0, ar: d.ar };
      this.nouvelle(now);
      await this.planifier(this.echeance(), now);
      await this.ecrire();
      return new Response(null, { status: 204 });
    }
    /* Tournois : l'arene demande des nouvelles d'une partie qui traine. */
    if (url.pathname === "/tournoi-partie") {
      if (!p || !p.ar) return new Response(null, { status: 404 });
      return json({ partie: p.id, fin: p.phase === "fin" ? 1 : 0, r: p.fin ? p.fin.r : "", m: p.fin ? p.fin.m : "", coups: p.coups.length, b: p.j.b.id, n: p.j.n.id, elo: p.elo ? { b: p.elo.b.r, n: p.elo.n.r } : null });
    }

    /* La salle d'attente : cet objet-la ne porte aucune partie, seulement la
       liste de ceux qui cherchent (membre, cadence, niveau, partie ouverte). */
    if (url.pathname === "/salle" || url.pathname === "/salle-fin") {
      const d = await request.json();
      let liste = ((await this.ctx.storage.get("salle")) || []).filter(x => now - x.t < SALLE_ATTENTE);
      if (url.pathname === "/salle-fin") {
        await this.ctx.storage.put("salle", liste.filter(x => x.j !== d.j));
        return new Response("{}");
      }
      const exclus = Array.isArray(d.exclus) ? d.exclus : [];
      const autres = liste.filter(x => x.cad === d.cad && x.j !== d.j && !exclus.includes(x.j));
      autres.sort((a, b) => Math.abs(a.note - d.note) - Math.abs(b.note - d.note) || a.t - b.t);
      const mien = liste.find(x => x.j === d.j && x.cad === d.cad);
      let rep;
      if (autres.length) {
        liste = liste.filter(x => x.j !== d.j && x !== autres[0]);
        rep = { id: autres[0].id, trouve: true };
      } else if (mien) { mien.t = now; rep = { id: mien.id }; }
      else {
        /* Un membre n'attend que dans une cadence a la fois. */
        liste = liste.filter(x => x.j !== d.j);
        liste.push({ cad: d.cad, j: d.j, note: d.note, id: d.id, t: now });
        rep = { id: d.id, neuf: true };
      }
      await this.ctx.storage.put("salle", liste);
      return new Response(JSON.stringify(rep));
    }

    if (url.pathname === "/creer") {
      if (p) return new Response(null, { status: 409 });
      const d = await request.json();
      /* Le createur a pu choisir sa couleur ; sinon (adversaire au hasard), tirage. */
      const blancs = typeof d.blancs === "boolean" ? d.blancs : !!(crypto.getRandomValues(new Uint8Array(1))[0] & 1);
      this.p = { id: d.id, n: 1, cad: d.cad, de: d.de.id, pour: d.pour, pourP: d.pourP || null, cree: now, j: { b: blancs ? d.de : null, n: blancs ? null : d.de }, alarme: 0 };
      this.nouvelle(now);
      this.p.phase = "attente";
      await this.planifier(this.echeance(), now);
      await this.ecrire();
      return new Response(null, { status: 204 });
    }

    /* Objet d'un membre : une invitation par correspondance vers un meme
       membre ne le fait prevenir qu'une fois toutes les trois heures. */
    /* Le meme garde-fou, pour les autres avis (2026-12-12) : une cle (k) ne
       fait sonner qu'une fois en m minutes. */
    if (url.pathname === "/avis") {
      const k = String(url.searchParams.get("k") || "").slice(0, 24), m = Math.min(1440, Math.max(1, +url.searchParams.get("m") || 180));
      if (!/^[a-z][0-9]{1,12}$/.test(k)) return new Response(null, { status: 400 });
      const vus = (await this.ctx.storage.get("av")) || {};
      for (const c of Object.keys(vus)) if (vus[c] < now) delete vus[c];
      if (vus[k]) return new Response(null, { status: 429 });
      vus[k] = now + m * 60e3;
      await this.ctx.storage.put("av", vus);
      return new Response(null, { status: 204 });
    }
    if (url.pathname === "/avis-invite") {
      const a = String(+url.searchParams.get("a") || 0);
      const vus = (await this.ctx.storage.get("ai")) || {};
      for (const k of Object.keys(vus)) if (vus[k] < now - 3 * HEURE) delete vus[k];
      if (vus[a]) return new Response(null, { status: 429 });
      vus[a] = now;
      await this.ctx.storage.put("ai", vus);
      return new Response(null, { status: 204 });
    }

    if (url.pathname === "/quota") {
      const q = ((await this.ctx.storage.get("q")) || []).filter(x => x > now - HEURE);
      if (q.length >= CREATIONS_PAR_HEURE) return new Response(null, { status: 429 });
      q.push(now);
      await this.ctx.storage.put("q", q);
      return new Response(null, { status: 204 });
    }

    if (url.pathname === "/refus") {
      if (p && p.phase === "attente" && p.pour && p.pour === +url.searchParams.get("j")) {
        this.finir("", "refusee", now);
        await this.planifier(this.echeance(), now);
        await this.ecrire();
        this.diffuser(now);
        await this.suivre();
      }
      return new Response(null, { status: 204 });
    }

    /* Correspondance : s'asseoir sans fil (invitation acceptee, adversaire au hasard). */
    if (url.pathname === "/rejoindre") {
      if (!p) return new Response(null, { status: 404 });
      /* Seulement par correspondance : en direct on s'assoit en ouvrant le fil,
         sinon la minute du premier coup partirait sans le joueur. */
      if (!corr(p.cad)) return new Response(null, { status: 403 });
      const d = await request.json();
      if (!this.couleur(d.j)) {
        if (p.phase !== "attente" || (p.pour && p.pour !== d.j)) return new Response(null, { status: 403 });
        await this.asseoir(d.j, d.p, now);
        this.diffuser(now);
        await this.suivre();
        await this.avis("debut", now, this.couleur(d.j));
      }
      return new Response(null, { status: 204 });
    }
    /* Le createur retire son invitation ou sa recherche : la partie disparait. */
    if (url.pathname === "/retrait") {
      if (!p || p.phase !== "attente" || p.de !== +url.searchParams.get("j")) return new Response(null, { status: 404 });
      await this.effacer();
      return new Response(null, { status: 204 });
    }
    /* L'annuaire demande des nouvelles : echeance depassee sans que l'alarme
       ait encore sonne, ou adversaire dont le compte a ete supprime (la
       partie est alors gagnee par celui qui reste). */
    if (url.pathname === "/annuaire") {
      if (!p) return new Response(null, { status: 404 });
      /* parti : les comptes supprimes (un ou deux numeros). La partie n'en
         garde plus rien, ni numero ni pseudo ; en cours, elle est gagnee par
         celui qui reste (annulee si personne ne reste, ou avant le premier
         coup de chacun). */
      const partis = (url.searchParams.get("parti") || "").split(",").map(Number).filter(Boolean).map(j => this.couleur(j)).filter(Boolean);
      if (partis.length) {
        const enCours = p.phase === "debut" || p.phase === "jeu", c = partis[0];
        if (enCours) {
          const nul = p.phase === "debut" || partis.length > 1;
          this.finir(nul ? "" : c === "b" ? "0-1" : "1-0", nul ? "annulee" : "abandon", now);
        }
        for (const x of partis) {
          const id = p.j[x].id;
          if (p.pour === id) { p.pour = 0; p.pourP = null; }
          if (p.de === id) p.de = 0;
          p.j[x] = { id: 0, p: "" };
        }
        await this.planifier(this.echeance(), now);
        await this.ecrire();
        this.diffuser(now);
        await this.suivre(true);
        await this.compter();
      } else if (now >= this.echeance()) { await this.alarm(); if (!this.p) return new Response(null, { status: 404 }); }
      else await this.suivre(true);
      return new Response(null, { status: 204 });
    }

    if (url.pathname === "/siege") {
      const j = +url.searchParams.get("j");
      if (!p) return json({ etat: "absente" });
      if (this.couleur(j)) return json({ etat: "joueur" });
      if (p.phase !== "attente" || (p.pour && p.pour !== j)) return json({ etat: "pleine" });
      return json({ etat: "libre", de: p.de, pour: !!p.pour, corr: corr(p.cad) });
    }

    if (url.pathname === "/ws") {
      if (!p) return new Response(null, { status: 404 });
      const j = +request.headers.get("X-Joueur"), pseudo = decodeURIComponent(request.headers.get("X-Pseudo") || "");
      let change = false;   /* l'annuaire de la correspondance est a mettre a jour */
      let assis = false;    /* il vient de s'asseoir : la partie commence */
      if (!this.couleur(j)) {
        if (p.phase !== "attente" || (p.pour && p.pour !== j)) return new Response(null, { status: 403 });
        await this.asseoir(j, pseudo, now);
        change = true; assis = true;
      }
      const paire = new WebSocketPair();
      this.ctx.acceptWebSocket(paire[1]);
      paire[1].serializeAttachment({ j, t: now });
      /* Correspondance : ouvrir une partie finie, c'est en avoir vu la fin. */
      if (corr(p.cad) && p.phase === "fin") {
        const bit = this.couleur(j) === "b" ? 1 : 2;
        if (!((p.vu || 0) & bit)) { p.vu = (p.vu || 0) | bit; await this.ecrire(); change = true; }
      }
      if (change) await this.suivre(true);
      this.diffuser(now);
      if (assis) await this.avis("debut", now, this.couleur(j));
      return new Response(null, { status: 101, webSocket: paire[0] });
    }
    return new Response(null, { status: 404 });
  }

  async webSocketMessage(ws, texte) {
    const now = Date.now();
    try {
      /* Tournois : un fil de l'arene (marque a: 1) va a l'arene. */
      const att = ws.deserializeAttachment() || {};
      if (att.a) return await this.arene().message(ws, texte, att);
      if (typeof texte !== "string" || texte.length > 200) return;
      let d;
      try { d = JSON.parse(texte); } catch (e) { return; }
      const p = await this.lire();
      if (!p || !d) return;
      const moi = this.couleur((ws.deserializeAttachment() || {}).j);
      if (!moi) return;
      /* La page se cache ou revient : note sur le fil, rien d'autre (aucune
         ecriture, personne n'est prevenu de quoi que ce soit). */
      if (d.t === "loin" || d.t === "la") {
        const a = ws.deserializeAttachment() || {};
        a.loin = d.t === "loin"; a.t = now;
        ws.serializeAttachment(a);
        return;
      }
      const enCours = p.phase === "debut" || p.phase === "jeu";

      if (d.t === "coup") {
        if (!enCours || this.trait() !== moi || typeof d.c !== "string") return;
        const g = this.position(), coup = g.moveFromUci(d.c);
        if (!coup) { ws.send(JSON.stringify({ t: "erreur", e: "coup" })); return; }
        if (p.phase === "debut") {
          if (now - p.maj > this.premierCoup()) return this.tomber(now);
        } else {
          p.t[moi] -= now - p.maj;
          if (p.t[moi] <= 0) return this.tomber(now);
          /* Par correspondance le delai repart entier a chaque coup ; en
             direct, la pendule garde son reste et gagne l'increment. */
          if (corr(p.cad)) p.t[moi] = this.delai();
          else p.t[moi] += CADENCES[p.cad][1] * 1000;
        }
        g.makeMove(coup);
        /* Le temps mis pour ce coup, en dixiemes de seconde (parties gardees,
           2026-12-03). Dans la meme ligne que le reste : aucune ecriture de
           plus. Jamais envoye aux joueurs (vue), jamais par correspondance. */
        if (!corr(p.cad)) { if (!Array.isArray(p.tc)) p.tc = []; p.tc.push(Math.max(0, Math.min(TEMPS_COUP_MAX, Math.round((now - p.maj) / 100)))); }
        p.coups.push(d.c); p.maj = now; p.nulle = null;
        if (p.coups.length >= 2) p.phase = "jeu";
        if (g.isCheckmate()) this.finir(moi === "b" ? "1-0" : "0-1", "mat", now);
        else if (g.isStalemate()) this.finir("1/2", "pat", now);
        else if (g.isInsufficient()) this.finir("1/2", "materiel", now);
        else if (g.isRepetition()) this.finir("1/2", "repetition", now);
        else if (g.half >= 100) this.finir("1/2", "50", now);
      } else if (d.t === "abandon") {
        if (!enCours) return;
        /* Avant que chacun ait joue, quitter annule la partie : personne ne perd.
           En tournoi, abandonner est toujours une defaite (l'Elo, lui, ne
           bouge pas avant le deuxieme coup : voir finir). */
        if (p.phase === "debut" && !p.ar) this.finir("", "annulee", now);
        else this.finir(moi === "b" ? "0-1" : "1-0", "abandon", now);
      } else if (d.t === "nulle") {
        if (p.phase !== "jeu") return;
        if (p.nulle === autre(moi)) this.finir("1/2", "accord", now);
        /* Une proposition par coup joue : on ne harcele pas. */
        else if (!p.nulle && p.nulleA[moi] !== p.coups.length) { p.nulle = moi; p.nulleA[moi] = p.coups.length; }
        else return;
      } else if (d.t === "nulle-non") {
        if (p.nulle !== autre(moi)) return;
        p.nulle = null;
      } else if (d.t === "revanche") {
        /* Par correspondance, pas de revanche dans le meme objet : l'autre n'est
           pas la pour repondre. Une nouvelle invitation la remplace. */
        /* En tournoi non plus : c'est l'arene qui apparie. */
        /* Refusee (revanche-non) : on ne redemande pas. Celui qui a refuse
           peut, lui, changer d'avis et la proposer. */
        if (p.phase !== "fin" || p.rev[moi] || p.revNon === autre(moi) || corr(p.cad) || p.ar) return;
        p.rev[moi] = true; p.revNon = null;
        if (p.rev.b && p.rev.n) {
          p.j = { b: p.j.n, n: p.j.b };
          p.n++;
          this.nouvelle(now);
        }
      } else if (d.t === "revanche-non") {
        if (p.phase !== "fin" || !p.rev[autre(moi)] || p.rev[moi]) return;
        p.rev[autre(moi)] = false; p.revNon = moi;
      } else return;

      await this.planifier(this.echeance(), now);
      await this.ecrire();
      this.diffuser(now);
      await this.suivre();
      await this.compter();
      await this.direArene(now);
      if (p.phase === "fin") { if (enCours) await this.avis("fin", now, moi); }
      else if (d.t === "coup") await this.avis("tour", now, moi);
    } catch (e) {
      /* Ecriture refusee (limite du jour) : l'etat en memoire n'est plus sur. */
      this.p = undefined; this.jeu = null;
      try { ws.send(JSON.stringify({ t: "erreur", e: "limite" })); } catch (x) {}
    }
  }

  /* Le temps du joueur au trait est ecoule (ou le premier coup n'est pas venu). */
  async tomber(now) {
    const p = this.p, c = this.trait();
    /* En tournoi, celui qui ne joue pas son premier coup a temps perd (les
       points vont a l'adversaire ; l'Elo ne bouge pas, voir finir). */
    if (p.phase === "debut" && p.ar) this.finir(c === "b" ? "0-1" : "1-0", "absence", now);
    else if (p.phase === "debut") this.finir("", "annulee", now);
    else {
      p.t[c] = 0;
      /* Un roi seul ne peut pas mater : nulle, comme a la pendule d'un club. */
      this.finir(seulRoi(this.position(), autre(c)) ? "1/2" : c === "b" ? "0-1" : "1-0", "temps", now);
    }
    await this.planifier(this.echeance(), now);
    await this.ecrire();
    this.diffuser(now);
    await this.suivre();
    await this.compter();
    await this.direArene(now);
    await this.avis("fin", now, null);
  }

  async alarm() {
    const now = Date.now(), p = await this.lire();
    /* Pas de partie ici : c'est peut-etre le reveil d'une arene (arene.js). */
    if (!p) {
      if (await rappelsEnCours(this.ctx)) return rappelsAlarme(this.ctx, this.env, now);
      if (await jourEnCours(this.ctx)) return jourAlarme(this.ctx, this.env, now);
      return this.arene().alarme(now);
    }
    p.alarme = 0;
    /* Partie de tournoi finie dont l'arene n'a pas encore accuse reception : on rappelle. */
    if (p.ar && p.phase === "fin" && !p.arDit && (p.arN || 0) < 6 && now < this.echeance()) {
      await this.direArene(now);
      if (!p.alarme) { await this.planifier(this.echeance(), now); await this.ecrire(); }
      return;
    }
    if (now >= this.echeance()) {
      if (p.phase === "debut" || p.phase === "jeu") return this.tomber(now);
      /* Personne n'est venu, ou la partie finie a attendu assez : on efface tout. */
      await this.effacer();
      return;
    }
    await this.planifier(this.echeance(), now);
    await this.ecrire();
  }

  async webSocketClose(ws, code) {
    if ((ws.deserializeAttachment() || {}).a) return this.arene().fermeture(ws, code);
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, ""); } catch (e) {}
    this.sortant = ws;
    try { if (await this.lire()) this.diffuser(Date.now()); } finally { this.sortant = null; }
  }
  async webSocketError(ws) {
    if (ws && (ws.deserializeAttachment() || {}).a) return;
    if (await this.lire()) this.diffuser(Date.now());
  }
}

/* Pour les tests : les fonctions pures de l'Elo, sans export de plus. */
Partie._elo = { eloDepart, eloApres, famille, ELO_COLONNES, DIRECT_COLONNES };
Partie._garde = { PARTIES_GARDE, PARTIES_COUPS_MIN, TEMPS_COUP_MAX };
