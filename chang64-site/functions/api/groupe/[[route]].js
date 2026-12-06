/* chang64 - classes et clubs (2026-11-30, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Un enseignant (ou un responsable de club) cree un groupe et recoit un code
 * de 6 signes ; chaque eleve le tape depuis son propre compte ; l'enseignant
 * voit alors des chiffres de progres et peut lancer une epreuve (5 exercices,
 * les memes pour tous, un classement a la fin). Tables : groupes,
 * groupes_membres, epreuves, epreuves_resultats (compte-schema.sql).
 *
 * Ce qui protege les eleves (decisions d'Alexandre, QCM du 28/11 et du 30/11) :
 * - AUCUN TEXTE LIBRE. Le serveur ne recoit ni nom de classe, ni message, ni
 *   prenom : un code, des numeros, des chiffres. Le nom « CM2 B » reste dans
 *   la progression privee de l'enseignant.
 * - Rejoindre est un geste de l'eleve : personne n'ajoute quelqu'un a sa
 *   place. L'enseignant n'a aucun pouvoir sur les comptes : il peut retirer un
 *   eleve de SA classe, rien d'autre.
 * - Dans une Classe (sorte 1), la fiche privee de l'eleve s'allume en entrant
 *   et reste verrouillee tant qu'il y est ; camarades et enseignant comptent
 *   comme des amis ; pas d'adversaire au hasard (regles.js, lu aussi par le
 *   serveur du compte et par celui des parties). Dans un Club (sorte 2), rien
 *   d'automatique.
 * - Le code ne se devine pas : 6 signes sur 31 (pres d'un milliard), essais
 *   comptes dans la table essais, comme pour le code d'un compte. Pas
 *   d'annuaire, pas de recherche de classes.
 * - L'enseignant ne voit que le tableau de SES groupes : la semaine de chacun
 *   (colonnes de comptes) et le releve (regles.js), jamais la progression.
 * - Un eleve ne voit de ses camarades qu'un pseudo et les exercices de la
 *   semaine ; le classement d'une epreuve, seulement apres avoir joue la sienne.
 *
 * Routes, toutes sous /api/groupe/, toutes avec une session :
 *   GET  liste                           -> {crees:[...], rejoints:[...], max}
 *   POST apercu            {code}        -> {prof, sorte, n, max, ouvert, deja, plein, trop}
 *   POST creer             {sorte}       -> {id, sorte, code}
 *   POST rejoindre         {code}        -> {ok, id, sorte, prof, prive}
 *   POST quitter           {g}           -> {ok}
 *   POST retirer           {g, pseudo}   -> {ok}          (l'enseignant)
 *   POST code              {g}           -> {code}        (l'enseignant ; l'ancien ne marche plus)
 *   POST ouvrir / fermer   {g}           -> {ok, ouvert}  (l'enseignant ; les inscriptions)
 *   POST supprimer         {g}           -> {ok}          (l'enseignant)
 *   GET  tableau?g=                      -> l'enseignant : tout le tableau ;
 *                                           un membre : pseudos et semaine
 *   POST epreuve-creer     {g, exos, fin} -> {id}         (l'enseignant)
 *   POST epreuve-supprimer {id}          -> {ok}          (l'enseignant)
 *   GET  epreuve?id=                     -> l'epreuve, et son classement si on y a droit
 *   POST epreuve-repondre  {id, r, t}    -> l'epreuve et son classement
 * (« apercu » est un POST et non un GET : le code ne passe pas dans l'adresse.)
 *
 * Les plafonds sont dans l'instruction d'insertion elle-meme : deux envois
 * simultanes ne passent pas entre les mailles.
 *
 * Tournoi de classe (2026-12) : il se lance, se joue et se termine dans le
 * serveur des parties (worker-parties/arene.js, routes /api/partie/tournoi-
 * classe). Ici, seulement ce qui se LIT : « liste » et « tableau » disent le
 * tournoi annonce ou en cours de chaque classe, « tableau » les derniers
 * tournois finis. Quitter une classe, en etre retire ou la supprimer emporte
 * les resultats de ses tournois (regles.js). */
import { _commun } from "../compte/[[route]].js";
import {
  SORTE_CLASSE, SORTE_CLUB, GROUPES_PAR_PROF, MEMBRES_CLASSE, MEMBRES_CLUB, GROUPES_PAR_MEMBRE, EPREUVES_EN_COURS,
  releveCalculer, releveLire, groupesEffacerSql, membreSortirSql, tournoisGroupesEffacer, tournoisMembreEffacer
} from "./regles.js";
import { tournoisClasseListe } from "../tournoi/regles.js";
const { JOUR, ESSAIS_CODE, BLOCAGE, BLOCAGE_MAX, ALPHA_LIEN, json, erreur, corps, memeOrigine, sessionLire, hmac, tirer, adresseReseaux, lundi, pseudoValider, compteParPseudo, duelComparer, defiExos, defiScore, defiTemps, ficheOublier } = _commun;

const ESSAIS_CONNEXION_JOUR = 200;   /* faux codes de classe par connexion Internet et par jour (une ecole entiere peut se tromper) */
const GESTES_PAR_JOUR = 30;          /* creer, changer le code, ouvrir ou fermer, lancer une epreuve : par enseignant et par jour */
const ENTREES_PAR_JOUR = 10;         /* classes rejointes par un meme compte en un jour */
const EPREUVE_MIN = 10 * 60e3;       /* une epreuve dure au moins dix minutes... */
const EPREUVE_MAX = 8 * JOUR;        /* ...et au plus huit jours (« dans une semaine », quel que soit le fuseau) */
const EPREUVES_LISTE = 20;
const TOURNOIS_LISTE = 5;            /* derniers tournois finis d'une classe, dans son tableau */
const THEMES_ELEVES_MIN = 3;         /* « a retravailler dans la classe » : seulement si au moins 3 eleves ont des erreurs recentes */
const THEMES_MONTRES = 3;
const PARTIES_GARDEES = 30;          /* « Tes parties » garde 30 parties : a 30, le tableau dit « 30 ou plus » */

const entier = x => Number.isInteger(x) && x > 0 && x <= 9e15;
const entierTexte = x => (typeof x === "string" && /^[1-9]\d{0,15}$/.test(x) ? +x : 0);
const plafond = sorte => (sorte === SORTE_CLASSE ? MEMBRES_CLASSE : MEMBRES_CLUB);

/* ---------- Le code d'un groupe ---------- */
/* 6 signes de l'alphabet des liens d'appareil (sans I, L, O, 0, 1), affiches
   « K7Q-M3P ». La saisie est ramenee en majuscules, tirets et espaces otes. */
const CODE = new RegExp("^[" + ALPHA_LIEN + "]{6}$");
const codePropre = c => (typeof c === "string" && c.length <= 20 ? c.toUpperCase().replace(/[^A-Z0-9]/g, "") : "");
/* Le code s'ecrit au tableau devant des enfants : un tirage qui formerait un
   gros mot (memes listes que les pseudos, chiffres lus comme des lettres) est
   refait. */
function codeTirer() {
  for (let i = 0; i < 50; i++) { const c = tirer(ALPHA_LIEN, 6); if (pseudoValider(c).ok) return c; }
  return tirer(ALPHA_LIEN, 6);
}

/* ---------- Compteurs du jour (table essais) ---------- */
/* Meme principe que les faux codes du compte : une empreinte calculee avec le
   secret du serveur et la date du jour (illisible, differente chaque jour),
   un compteur, efface le lendemain. Ni adresse ni numero de compte en clair. */
const jourDe = now => new Date(now).toISOString().slice(0, 10);
const empreinte = async (env, now, quoi) => (await hmac("chang64-classe-v1:" + ((env && env.POIVRE) || "") + ":" + jourDe(now), quoi)).slice(0, 22);
/* Compte un geste ; false quand le plafond du jour est atteint. Sans la table,
   on laisse passer : ce garde-fou ne doit rien empecher par sa propre panne. */
async function compter(env, now, quoi, max) {
  try {
    return !!(await env.DB.prepare(
      "INSERT INTO essais (empreinte, jour, n, jusqu) VALUES (?1, ?2, 1, 0) ON CONFLICT(empreinte, jour) DO UPDATE SET n = n + 1 WHERE n < ?3 RETURNING n"
    ).bind(await empreinte(env, now, quoi), jourDe(now), max).first());
  } catch (e) { return true; }
}
const geste = (env, s, now) => compter(env, now, "geste:" + s.id, GESTES_PAR_JOUR);

/* Cherche le groupe d'un code, en comptant l'essai AVANT de regarder, dans la
   meme instruction (cent requetes simultanees ne donnent pas cent essais) :
   - par compte : 5 faux codes, puis 15 minutes d'attente, doublees a chaque
     nouvel echec (un jour au plus) ; un bon code remet le compteur a zero ;
   - par connexion Internet : 200 faux codes par jour (une classe entiere
     derriere la meme connexion peut se tromper sans se bloquer, un script non).
   Un groupe dont l'enseignant a bloque ce membre (ou l'inverse) repond comme
   un code inconnu, essai compte : rien ne denonce le blocage.
   Rend { g } ou { rep } (la reponse d'erreur a renvoyer). */
async function codeChercher(env, s, brut, now, request) {
  const code = codePropre(brut);
  if (!CODE.test(code)) return { rep: erreur("requete", 400) };
  const jour = jourDe(now), demain = Date.parse(jour + "T00:00:00Z") + JOUR;
  const bloque = jusqu => ({ rep: erreur("bloque", 429, { attendre: Math.max(1, Math.ceil((jusqu - now) / 1000)) }) });
  let eCompte = "", eAdresse = "";
  try {
    const reseaux = adresseReseaux(request);
    eCompte = await empreinte(env, now, "code:" + s.id);
    if (reseaux) {
      eAdresse = await empreinte(env, now, "adresse:" + reseaux.proche);
      const plein = await env.DB.prepare("SELECT n FROM essais WHERE empreinte = ?1 AND jour = ?2").bind(eAdresse, jour).first();
      if (plein && plein.n >= ESSAIS_CONNEXION_JOUR) return bloque(demain);
    }
    const passe = await env.DB.prepare(
      "INSERT INTO essais (empreinte, jour, n, jusqu) VALUES (?1, ?2, 1, 0) ON CONFLICT(empreinte, jour) DO UPDATE SET n = n + 1, " +
      "jusqu = CASE WHEN n + 1 >= ?4 THEN ?3 + MIN(?6, ?5 * (1 << MIN(n + 1 - ?4, 10))) ELSE 0 END WHERE jusqu <= ?3 RETURNING n"
    ).bind(eCompte, jour, now, ESSAIS_CODE, BLOCAGE, BLOCAGE_MAX).first();
    if (!passe) {
      const b = await env.DB.prepare("SELECT jusqu FROM essais WHERE empreinte = ?1 AND jour = ?2").bind(eCompte, jour).first();
      return bloque(b ? b.jusqu : now + BLOCAGE);
    }
  } catch (e) { eCompte = eAdresse = ""; }   /* sans la table essais : pas de limite, mais on repond */
  const g = await env.DB.prepare(
    "SELECT g.id, g.prof, g.sorte, g.ouvert, g.code, c.pseudo AS profP, " +
    "(SELECT COUNT(*) FROM groupes_membres WHERE groupe_id = g.id) AS n, " +
    "EXISTS (SELECT 1 FROM groupes_membres WHERE groupe_id = g.id AND compte_id = ?2) AS dedans, " +
    "(SELECT COUNT(*) FROM groupes_membres WHERE compte_id = ?2) AS miens " +
    "FROM groupes g JOIN comptes c ON c.id = g.prof WHERE g.code = ?1 " +
    "AND NOT EXISTS (SELECT 1 FROM blocages b WHERE (b.compte_id = g.prof AND b.bloque_id = ?2) OR (b.compte_id = ?2 AND b.bloque_id = g.prof))"
  ).bind(code, s.id).first();
  if (!g) {
    if (eAdresse) { try { await env.DB.prepare("INSERT INTO essais (empreinte, jour, n, jusqu) VALUES (?1, ?2, 1, 0) ON CONFLICT(empreinte, jour) DO UPDATE SET n = n + 1").bind(eAdresse, jour).run(); } catch (e) {} }
    return { rep: erreur("code", 404) };
  }
  if (eCompte) { try { await env.DB.prepare("DELETE FROM essais WHERE empreinte = ?1 AND jour = ?2").bind(eCompte, jour).run(); } catch (e) {} }
  return { g };
}

/* Le groupe « id », s'il appartient a ce compte ; sinon null. */
async function groupeDuProf(env, s, id) {
  if (!entier(id)) return null;
  return env.DB.prepare("SELECT id, sorte, code, ouvert FROM groupes WHERE id = ?1 AND prof = ?2").bind(id, s.id).first();
}
/* Derniere activite du groupe, avancee au plus une fois par jour. */
async function groupeVu(env, id, now) {
  try { await env.DB.prepare("UPDATE groupes SET vu = ?2 WHERE id = ?1 AND vu < ?3").bind(id, now, now - JOUR).run(); } catch (e) {}
}

/* ---------- Avant de rejoindre : qui, et ce que ca change ---------- */
/* L'ecran montre a l'eleve qui il rejoint (le pseudo de l'enseignant) et ce
   que celui-ci verra, avant qu'il valide. Rien n'est ecrit en dehors du
   compteur d'essais. */
async function rApercu(s, d, env, now, request) {
  const r = await codeChercher(env, s, d.code, now, request);
  if (r.rep) return r.rep;
  const g = r.g;
  if (g.prof === s.id) return erreur("soi", 400);
  return json({
    prof: g.profP, sorte: g.sorte, n: g.n, max: plafond(g.sorte), ouvert: g.ouvert === 1 ? 1 : 0,
    deja: g.dedans ? 1 : 0, plein: g.n >= plafond(g.sorte) ? 1 : 0, trop: !g.dedans && g.miens >= GROUPES_PAR_MEMBRE ? 1 : 0
  });
}

async function rRejoindre(s, d, env, now, request) {
  const r = await codeChercher(env, s, d.code, now, request);
  if (r.rep) return r.rep;
  const g = r.g;
  if (g.prof === s.id) return erreur("soi", 400);
  const fait = () => json({ ok: true, id: g.id, sorte: g.sorte, prof: g.profP, prive: g.sorte === SORTE_CLASSE ? 1 : 0 }, 201);
  if (g.dedans) return fait();
  /* Refus qui ne coutent rien, dits clairement a celui qui a le bon code. */
  if (g.ouvert !== 1) return erreur("ferme", 403);
  if (g.n >= plafond(g.sorte)) return erreur("plein", 409);
  if (g.miens >= GROUPES_PAR_MEMBRE) return erreur("trop_groupes", 409);
  if (!(await compter(env, now, "entree:" + s.id, ENTREES_PAR_JOUR))) return erreur("trop", 429);
  /* Le releve de depart, d'apres la progression deja gardee : l'enseignant
     n'attend pas la prochaine synchronisation de l'eleve. */
  let releve = "";
  try {
    const l = await env.DB.prepare("SELECT donnees FROM comptes WHERE id = ?1").bind(s.id).first();
    if (l && l.donnees) releve = releveCalculer(JSON.parse(l.donnees), now);
  } catch (e) {}
  /* Un seul lot : l'entree (avec tous les plafonds, reverifies dans
     l'insertion elle-meme) et, pour une Classe, la fiche privee. L'eleve n'est
     jamais dans une Classe avec une fiche publique, meme un instant. */
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO groupes_membres (groupe_id, compte_id, cree, releve) SELECT g.id, ?2, ?3, ?4 FROM groupes g " +
      "WHERE g.id = ?1 AND g.code = ?8 AND g.ouvert = 1 AND g.prof <> ?2 " +
      "AND (SELECT COUNT(*) FROM groupes_membres WHERE groupe_id = g.id) < CASE g.sorte WHEN 1 THEN ?5 ELSE ?6 END " +
      "AND (SELECT COUNT(*) FROM groupes_membres WHERE compte_id = ?2) < ?7 " +
      "AND NOT EXISTS (SELECT 1 FROM blocages b WHERE (b.compte_id = g.prof AND b.bloque_id = ?2) OR (b.compte_id = ?2 AND b.bloque_id = g.prof)) " +
      "ON CONFLICT(groupe_id, compte_id) DO NOTHING"
    ).bind(g.id, s.id, now, releve, MEMBRES_CLASSE, MEMBRES_CLUB, GROUPES_PAR_MEMBRE, g.code),
    env.DB.prepare(
      "UPDATE comptes SET prive = 1 WHERE id = ?2 AND prive = 0 AND EXISTS (SELECT 1 FROM groupes_membres m JOIN groupes x ON x.id = m.groupe_id WHERE m.groupe_id = ?1 AND m.compte_id = ?2 AND x.sorte = 1)"
    ).bind(g.id, s.id),
    env.DB.prepare("UPDATE groupes SET vu = ?3 WHERE id = ?1 AND EXISTS (SELECT 1 FROM groupes_membres WHERE groupe_id = ?1 AND compte_id = ?2)").bind(g.id, s.id, now)
  ]);
  if (!(await env.DB.prepare("SELECT 1 AS x FROM groupes_membres WHERE groupe_id = ?1 AND compte_id = ?2").bind(g.id, s.id).first())) {
    /* Quelque chose a change entre la lecture et l'ecriture (dernier arrive
       dans une classe pleine, code change, inscriptions fermees) : on redit
       pourquoi. */
    const x = await env.DB.prepare("SELECT ouvert, code, sorte, (SELECT COUNT(*) FROM groupes_membres WHERE groupe_id = ?1) AS n, (SELECT COUNT(*) FROM groupes_membres WHERE compte_id = ?2) AS miens FROM groupes WHERE id = ?1").bind(g.id, s.id).first();
    if (!x || x.code !== g.code) return erreur("code", 404);
    if (x.ouvert !== 1) return erreur("ferme", 403);
    if (x.n >= plafond(x.sorte)) return erreur("plein", 409);
    if (x.miens >= GROUPES_PAR_MEMBRE) return erreur("trop_groupes", 409);
    return erreur("code", 404);
  }
  /* La fiche vient de se fermer : sa copie publique quitte le cache. */
  if (g.sorte === SORTE_CLASSE) await ficheOublier(request, s.cle);
  return fait();
}

/* Quitter : un geste, sans condition. La fiche privee reste allumee ; elle
   n'est plus verrouillee que par le code du compte (rPrive, serveur du compte). */
async function rQuitter(s, d, env) {
  if (!entier(d.g)) return erreur("requete", 400);
  await tournoisMembreEffacer(env, d.g, s.id);
  await env.DB.batch(membreSortirSql(env, d.g, s.id));
  return json({ ok: true });
}

/* ---------- Ce que fait l'enseignant ---------- */
async function rCreer(s, d, env, now) {
  if (d.sorte !== SORTE_CLASSE && d.sorte !== SORTE_CLUB) return erreur("requete", 400);
  if (!(await geste(env, s, now))) return erreur("trop", 429);
  for (let i = 0; i < 5; i++) {
    try {
      const r = await env.DB.prepare(
        "INSERT INTO groupes (prof, sorte, code, ouvert, cree, vu) SELECT ?1, ?2, ?3, 1, ?4, ?4 WHERE (SELECT COUNT(*) FROM groupes WHERE prof = ?1) < ?5 RETURNING id, sorte, code"
      ).bind(s.id, d.sorte, codeTirer(), now, GROUPES_PAR_PROF).first();
      return r ? json({ id: r.id, sorte: r.sorte, code: r.code }, 201) : erreur("max", 409);
    } catch (e) {
      /* Le code tire existe deja (une chance sur un million) : on en tire un autre. */
      if (!/UNIQUE/i.test(String(e && e.message))) throw e;
    }
  }
  return erreur("indisponible", 503);
}
async function rCode(s, d, env, now) {
  if (!(await groupeDuProf(env, s, d.g))) return erreur("groupe", 404);
  if (!(await geste(env, s, now))) return erreur("trop", 429);
  for (let i = 0; i < 5; i++) {
    try {
      const r = await env.DB.prepare("UPDATE groupes SET code = ?3 WHERE id = ?1 AND prof = ?2 RETURNING code").bind(d.g, s.id, codeTirer()).first();
      return r ? json({ code: r.code }) : erreur("groupe", 404);
    } catch (e) { if (!/UNIQUE/i.test(String(e && e.message))) throw e; }
  }
  return erreur("indisponible", 503);
}
async function rOuvrir(s, d, env, now, ouvert) {
  const g = await groupeDuProf(env, s, d.g);
  if (!g) return erreur("groupe", 404);
  if (g.ouvert !== ouvert) {
    if (!(await geste(env, s, now))) return erreur("trop", 429);
    await env.DB.prepare("UPDATE groupes SET ouvert = ?3 WHERE id = ?1 AND prof = ?2").bind(d.g, s.id, ouvert).run();
  }
  return json({ ok: true, ouvert });
}
/* Retirer un eleve de SA classe : c'est le seul pouvoir de l'enseignant sur
   un eleve. L'eleve peut revenir en retapant le code (choix d'Alexandre du
   30/11) ; pour l'empecher, l'enseignant change le code. */
async function rRetirer(s, d, env) {
  if (!(await groupeDuProf(env, s, d.g))) return erreur("groupe", 404);
  const c = await compteParPseudo(env, d.pseudo);
  if (c) { await tournoisMembreEffacer(env, d.g, c.id); await env.DB.batch(membreSortirSql(env, d.g, c.id)); }
  return json({ ok: true });
}
async function rSupprimer(s, d, env) {
  if (!(await groupeDuProf(env, s, d.g))) return erreur("groupe", 404);
  await tournoisGroupesEffacer(env, "id = ?1 AND prof = ?2", d.g, s.id);
  await env.DB.batch(groupesEffacerSql(env, "id = ?1 AND prof = ?2", d.g, s.id));
  return json({ ok: true });
}

/* ---------- Mes groupes ---------- */
/* Pour le menu : les groupes que j'ai crees (avec leur code) et ceux que j'ai
   rejoints (avec le pseudo de l'enseignant, jamais le code), et pour chacun
   les epreuves en cours. */
async function rListe(s, env, now) {
  const tout = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const crees = await tout("SELECT g.id, g.sorte, g.code, g.ouvert, g.cree, (SELECT COUNT(*) FROM groupes_membres WHERE groupe_id = g.id) AS n FROM groupes g WHERE g.prof = ?1 ORDER BY g.cree, g.id LIMIT ?2", s.id, GROUPES_PAR_PROF);
  const rejoints = await tout("SELECT g.id, g.sorte, c.pseudo AS prof, m.cree AS depuis, (SELECT COUNT(*) FROM groupes_membres WHERE groupe_id = g.id) AS n FROM groupes_membres m JOIN groupes g ON g.id = m.groupe_id JOIN comptes c ON c.id = g.prof WHERE m.compte_id = ?1 ORDER BY m.cree, g.id LIMIT ?2", s.id, GROUPES_PAR_MEMBRE);
  const aMoi = await tout("SELECT e.id, e.groupe_id AS g, e.fin, (SELECT COUNT(*) FROM epreuves_resultats WHERE epreuve_id = e.id) AS faits FROM epreuves e WHERE e.fin > ?2 AND e.groupe_id IN (SELECT id FROM groupes WHERE prof = ?1) ORDER BY e.fin", s.id, now);
  const pourMoi = await tout("SELECT e.id, e.groupe_id AS g, e.fin, EXISTS (SELECT 1 FROM epreuves_resultats WHERE epreuve_id = e.id AND compte_id = ?1) AS fait FROM epreuves e WHERE e.fin > ?2 AND e.groupe_id IN (SELECT groupe_id FROM groupes_membres WHERE compte_id = ?1) ORDER BY e.fin", s.id, now);
  /* Tournoi de classe : celui qui est annonce ou en cours, pour chaque classe
     (null sinon). h : l'heure du serveur, contre laquelle la page compte. */
  const tn = await tournoisClasseListe(env, crees.concat(rejoints).map(g => g.id), s.id, now, 0);
  const tournoi = g => (tn[g.id] && tn[g.id].cours) || null;
  return json({
    h: now,
    crees: crees.map(g => ({ id: g.id, sorte: g.sorte, code: g.code, ouvert: g.ouvert === 1 ? 1 : 0, n: g.n, max: plafond(g.sorte), cree: g.cree, epreuves: aMoi.filter(e => e.g === g.id).map(e => ({ id: e.id, fin: e.fin, faits: e.faits })), tournoi: tournoi(g) })),
    rejoints: rejoints.map(g => ({ id: g.id, sorte: g.sorte, prof: g.prof, n: g.n, depuis: g.depuis, epreuves: pourMoi.filter(e => e.g === g.id).map(e => ({ id: e.id, fin: e.fin, fait: e.fait ? 1 : 0 })), tournoi: tournoi(g) })),
    max: { crees: GROUPES_PAR_PROF, rejoints: GROUPES_PAR_MEMBRE, epreuves: EPREUVES_EN_COURS }
  });
}

/* ---------- Le tableau ---------- */
/* L'enseignant : pour chaque eleve, sa semaine (colonnes de comptes : exercices
   de la semaine, niveau exercices, serie, dernier passage) et son releve
   (Apprendre, parties de la semaine) ; pour la classe, les themes les plus
   rates, sans dire par qui, et seulement si au moins trois eleves ont des
   erreurs recentes. Jamais le code d'un eleve, ses coups, ses adversaires, sa
   liste d'amis, ni sa progression.
   Un membre : le pseudo et les exercices de la semaine de chacun, rien d'autre. */
async function rTableau(s, request, env, now) {
  const id = entierTexte(new URL(request.url).searchParams.get("g"));
  if (!id) return erreur("requete", 400);
  const g = await env.DB.prepare(
    "SELECT g.id, g.prof, g.sorte, g.code, g.ouvert, g.cree, c.pseudo AS profP, EXISTS (SELECT 1 FROM groupes_membres WHERE groupe_id = g.id AND compte_id = ?2) AS dedans " +
    "FROM groupes g JOIN comptes c ON c.id = g.prof WHERE g.id = ?1"
  ).bind(id, s.id).first();
  const prof = !!g && g.prof === s.id;
  /* Ni enseignant ni membre : le groupe n'existe pas pour lui. */
  if (!g || (!prof && !g.dedans)) return erreur("groupe", 404);
  const semaine = lundi(now), debutSem = Date.parse(semaine + "T00:00:00Z");
  const lignes = (await env.DB.prepare(
    "SELECT c.pseudo AS p, CASE WHEN c.sem = ?2 THEN c.sem_resolus ELSE 0 END AS s, c.note AS n, c.serie AS j, c.vu, m.cree AS depuis, m.releve " +
    "FROM groupes_membres m JOIN comptes c ON c.id = m.compte_id WHERE m.groupe_id = ?1 ORDER BY s DESC, c.cle ASC LIMIT ?3"
  ).bind(id, semaine, MEMBRES_CLUB).all()).results || [];
  const epreuves = ((await env.DB.prepare(
    "SELECT e.id, e.cree, e.fin, (SELECT COUNT(*) FROM epreuves_resultats WHERE epreuve_id = e.id) AS faits, " +
    "EXISTS (SELECT 1 FROM epreuves_resultats WHERE epreuve_id = e.id AND compte_id = ?2) AS fait FROM epreuves e WHERE e.groupe_id = ?1 ORDER BY e.fin DESC, e.id DESC LIMIT ?3"
  ).bind(id, s.id, EPREUVES_LISTE).all()).results || []).map(e => Object.assign({ id: e.id, cree: e.cree, fin: e.fin, finie: e.fin <= now ? 1 : 0, faits: e.faits }, prof ? {} : { fait: e.fait ? 1 : 0 }));
  /* Tournoi de classe : celui qui est annonce ou en cours, et les derniers
     finis (avec le rang du membre s'il y a joue). */
  const tn = (await tournoisClasseListe(env, [id], s.id, now, TOURNOIS_LISTE))[id] || { cours: null, finis: [] };
  if (!prof) {
    return json({ role: "membre", h: now, id: g.id, sorte: g.sorte, prof: g.profP, semaine, membres: lignes.map(l => ({ p: l.p, s: l.s })), epreuves, tournoi: tn.cours, tournois: tn.finis });
  }
  await groupeVu(env, id, now);
  const themes = new Map();
  let avecErreurs = 0;
  const membres = lignes.map(l => {
    const r = releveLire(l.releve);
    if (r && r.t.length) {
      avecErreurs++;
      for (const x of r.t) {
        if (!Array.isArray(x) || typeof x[0] !== "string") continue;
        const t = themes.get(x[0]) || [0, 0];
        t[0]++; t[1] += Number.isFinite(x[1]) ? x[1] : 0;
        themes.set(x[0], t);
      }
    }
    return {
      p: l.p, s: l.s, n: l.n, j: l.j,
      /* Pas la date exacte du dernier passage : venu cette semaine ou non, et depuis combien de jours. */
      venu: l.vu >= debutSem ? 1 : 0, jours: Math.max(0, Math.floor((now - l.vu) / JOUR)),
      depuis: l.depuis,
      /* Apprendre : a = [[chapitre, etapes reussies, parties perdues contre le boss]], o = chapitres ouverts d'office ; null tant qu'aucun releve. */
      a: r ? r.a : null, o: r ? r.o : null,
      /* Parties de la semaine : [jouees, gagnees, nulles, perdues] ; un releve d'une autre semaine vaut zero. */
      pa: r ? (r.s === semaine ? r.p : [0, 0, 0, 0]) : null
    };
  });
  return json({
    role: "prof", h: now, id: g.id, sorte: g.sorte, code: g.code, ouvert: g.ouvert === 1 ? 1 : 0, cree: g.cree, semaine, max: plafond(g.sorte), parties_max: PARTIES_GARDEES,
    membres,
    /* Les themes les plus rates de la classe : par nombre d'eleves, puis d'exercices. */
    themes: avecErreurs >= THEMES_ELEVES_MIN ? Array.from(themes).sort((x, y) => y[1][0] - x[1][0] || y[1][1] - x[1][1] || (x[0] < y[0] ? -1 : 1)).slice(0, THEMES_MONTRES).map(x => x[0]) : [],
    epreuves, tournoi: tn.cours, tournois: tn.finis
  });
}

/* ---------- Epreuves ---------- */
/* Cinq exercices, les memes pour tout le groupe, une date de fin. Memes
   formats et meme classement que les duels d'exercices (duelComparer : plus
   d'exercices trouves du premier coup, puis plus d'exercices trouves, puis le
   moins de secondes). Pendant l'epreuve, ni la note ni le palier ne bougent :
   c'est la page qui le garantit (duelSansEchelle), comme pour un duel.
   L'enseignant ne la joue pas : il a vu les exercices en la lancant. */
async function rEpreuveCreer(s, d, env, now) {
  if (!defiExos(d.exos) || !Number.isInteger(d.fin) || d.fin < now + EPREUVE_MIN || d.fin > now + EPREUVE_MAX) return erreur("requete", 400);
  if (!(await groupeDuProf(env, s, d.g))) return erreur("groupe", 404);
  if (!(await geste(env, s, now))) return erreur("trop", 429);
  const r = await env.DB.prepare(
    "INSERT INTO epreuves (groupe_id, exos, cree, fin) SELECT ?1, ?3, ?4, ?5 WHERE EXISTS (SELECT 1 FROM groupes WHERE id = ?1 AND prof = ?2) " +
    "AND (SELECT COUNT(*) FROM epreuves WHERE groupe_id = ?1 AND fin > ?4) < ?6 RETURNING id"
  ).bind(d.g, s.id, d.exos, now, d.fin, EPREUVES_EN_COURS).first();
  if (!r) return erreur("max", 409);
  await groupeVu(env, d.g, now);
  return json({ id: r.id, fin: d.fin }, 201);
}
async function rEpreuveSupprimer(s, d, env) {
  if (!entier(d.id)) return erreur("requete", 400);
  const miennes = "(SELECT e.id FROM epreuves e JOIN groupes g ON g.id = e.groupe_id WHERE e.id = ?1 AND g.prof = ?2)";
  if (!(await env.DB.prepare("SELECT 1 AS x WHERE EXISTS " + miennes).bind(d.id, s.id).first())) return erreur("epreuve", 404);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM epreuves_resultats WHERE epreuve_id IN " + miennes).bind(d.id, s.id),
    env.DB.prepare("DELETE FROM epreuves WHERE id IN " + miennes).bind(d.id, s.id)
  ]);
  return json({ ok: true });
}
/* L'epreuve vue par ce compte. Le classement n'est montre a un eleve qu'apres
   son propre resultat, ou une fois l'epreuve finie (regle du site : les
   recompenses en fin d'exercice seulement) ; l'enseignant le voit toujours. */
async function epreuveVue(env, s, id, now) {
  const e = await env.DB.prepare(
    "SELECT e.id, e.groupe_id AS g, e.exos, e.cree, e.fin, g.prof, " +
    "(SELECT COUNT(*) FROM groupes_membres WHERE groupe_id = e.groupe_id) AS n, " +
    "EXISTS (SELECT 1 FROM groupes_membres WHERE groupe_id = e.groupe_id AND compte_id = ?2) AS dedans " +
    "FROM epreuves e JOIN groupes g ON g.id = e.groupe_id WHERE e.id = ?1"
  ).bind(id, s.id).first();
  const prof = !!e && e.prof === s.id;
  if (!e || (!prof && !e.dedans)) return null;
  const resultats = (await env.DB.prepare(
    "SELECT r.compte_id AS c, c.pseudo AS p, r.r, r.t, r.cree FROM epreuves_resultats r JOIN comptes c ON c.id = r.compte_id WHERE r.epreuve_id = ?1 LIMIT ?2"
  ).bind(id, MEMBRES_CLUB + 20).all()).results || [];
  resultats.sort((a, b) => duelComparer(b, a) || a.cree - b.cree || a.c - b.c);
  const mien = resultats.find(x => x.c === s.id) || null, finie = e.fin <= now;
  let rang = 0;
  const classement = resultats.map((x, i) => {
    if (!i || duelComparer(resultats[i - 1], x) !== 0) rang = i + 1;
    return Object.assign({ rang, p: x.p, r: x.r, t: x.t }, x.c === s.id ? { moi: 1 } : {});
  });
  return {
    id: e.id, g: e.g, role: prof ? "prof" : "membre", exos: e.exos, cree: e.cree, fin: e.fin, finie: finie ? 1 : 0,
    n: e.n, faits: resultats.length,
    moi: mien ? { r: mien.r, t: mien.t } : null,
    classement: prof || mien || finie ? classement : null
  };
}
async function rEpreuve(s, request, env, now) {
  const id = entierTexte(new URL(request.url).searchParams.get("id"));
  if (!id) return erreur("requete", 400);
  const v = await epreuveVue(env, s, id, now);
  return v ? json(v) : erreur("epreuve", 404);
}
async function rEpreuveRepondre(s, d, env, now) {
  if (!entier(d.id) || !defiScore(d.r) || !defiTemps(d.t)) return erreur("requete", 400);
  /* Seul un membre du groupe repond, une seule fois, et avant la fin : les
     trois conditions sont dans l'insertion. */
  const r = await env.DB.prepare(
    "INSERT INTO epreuves_resultats (epreuve_id, compte_id, r, t, cree) SELECT e.id, ?2, ?3, ?4, ?5 FROM epreuves e " +
    "JOIN groupes_membres m ON m.groupe_id = e.groupe_id AND m.compte_id = ?2 WHERE e.id = ?1 AND e.fin > ?5 " +
    "ON CONFLICT(epreuve_id, compte_id) DO NOTHING RETURNING epreuve_id"
  ).bind(d.id, s.id, d.r, d.t, now).first();
  const v = await epreuveVue(env, s, d.id, now);
  if (!r) {
    if (!v || v.role !== "membre") return erreur("epreuve", 404);
    return v.moi ? erreur("deja", 409) : erreur("fini", 410);
  }
  if (v) await groupeVu(env, v.g, now);
  return v ? json(v, 201) : erreur("epreuve", 404);
}

export async function onRequest({ request, env, params }) {
  try {
    if (!env.DB) return erreur("indisponible", 503);
    const route = [].concat(params && params.route || []).join("/"), m = request.method, now = Date.now();
    if (m !== "GET" && m !== "HEAD" && !memeOrigine(request)) return erreur("origine", 403);
    const connues = { GET: ["liste", "tableau", "epreuve"], POST: ["apercu", "creer", "rejoindre", "quitter", "retirer", "code", "ouvrir", "fermer", "supprimer", "epreuve-creer", "epreuve-supprimer", "epreuve-repondre"] };
    if (!(connues[m] || []).includes(route)) return erreur("inconnu", 404);
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    if (m === "GET") {
      if (route === "liste") return await rListe(s, env, now);
      if (route === "tableau") return await rTableau(s, request, env, now);
      return await rEpreuve(s, request, env, now);
    }
    const d = await corps(request);
    if (!d) return erreur("requete", 400);
    if (route === "apercu") return await rApercu(s, d, env, now, request);
    if (route === "creer") return await rCreer(s, d, env, now);
    if (route === "rejoindre") return await rRejoindre(s, d, env, now, request);
    if (route === "quitter") return await rQuitter(s, d, env);
    if (route === "retirer") return await rRetirer(s, d, env);
    if (route === "code") return await rCode(s, d, env, now);
    if (route === "ouvrir") return await rOuvrir(s, d, env, now, 1);
    if (route === "fermer") return await rOuvrir(s, d, env, now, 0);
    if (route === "supprimer") return await rSupprimer(s, d, env);
    if (route === "epreuve-creer") return await rEpreuveCreer(s, d, env, now);
    if (route === "epreuve-supprimer") return await rEpreuveSupprimer(s, d, env);
    return await rEpreuveRepondre(s, d, env, now);
  } catch (e) {
    /* Jamais de detail d'erreur dans la reponse. Tables pas encore creees : « indisponible ». */
    return /no such table/i.test(String(e && e.message)) ? erreur("indisponible", 503) : erreur("serveur", 500);
  }
}

/* Pour les tests seulement. */
export const _essai = { ESSAIS_CONNEXION_JOUR, GESTES_PAR_JOUR, ENTREES_PAR_JOUR, EPREUVE_MIN, EPREUVE_MAX, THEMES_ELEVES_MIN, CODE, codePropre, codeTirer };
